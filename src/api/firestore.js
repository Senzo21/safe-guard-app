import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/api/firebase";

const toRecord = (snapshot) => ({ id: snapshot.id, ...snapshot.data() });

const logFirestoreFailure = async ({ operation, collectionPath, queryConstraints, error, user, adminClaim }) => {
  if (!import.meta.env.DEV) return;
  let claimState = typeof adminClaim === "boolean" ? adminClaim : "unavailable";
  if (user && claimState === "unavailable") {
    try {
      const tokenResult = await user.getIdTokenResult();
      claimState = tokenResult.claims.admin === true;
    } catch {
      // Keep diagnostics useful without exposing authentication credentials.
    }
  }
  console.error("[SafeGuard Firestore diagnostic]", {
    operation,
    collectionPath,
    queryConstraints,
    projectId: db.app.options.projectId || "unknown",
    errorCode: error?.code || "unknown",
    authState: user ? "signed-in" : "signed-out",
    adminClaim: claimState,
  });
};

const list = async (collectionName, maxItems = 50) => {
  const snapshot = await getDocs(query(collection(db, collectionName), orderBy("created_date", "desc"), limit(maxItems)));
  return snapshot.docs.map(toRecord);
};

const create = async (collectionName, data) => {
  const reference = await addDoc(collection(db, collectionName), {
    ...data,
    created_date: new Date().toISOString(),
    created_at: serverTimestamp(),
  });
  return { id: reference.id, ...data };
};

export const CRIME_CATEGORIES = ["assault", "burglary", "hijacking", "kidnapping", "robbery", "theft", "vandalism", "other"];
export const SOUTH_AFRICAN_PROVINCES = ["Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo", "Mpumalanga", "North West", "Northern Cape", "Western Cape"];
export const CRIME_SEVERITIES = ["Low", "Medium", "High", "Critical"];
export const CRIME_VERIFICATION_STATUSES = ["Pending", "Verified", "Rejected"];

const validateCrimeReport = (report) => {
  const requiredText = ["category", "description", "province", "city", "suburbOrArea"];
  for (const field of requiredText) {
    if (typeof report[field] !== "string" || !report[field].trim()) throw new Error(`${field} is required.`);
  }
  if (!CRIME_CATEGORIES.includes(report.category)) throw new Error("Choose a valid crime category.");
  if (!SOUTH_AFRICAN_PROVINCES.includes(report.province)) throw new Error("Choose a South African province.");
  if (!CRIME_SEVERITIES.includes(report.severity)) throw new Error("Choose a valid severity.");
  if (report.description.trim().length > 5000) throw new Error("Description must be 5,000 characters or fewer.");
  for (const field of ["city", "suburbOrArea"]) {
    if (report[field].trim().length > 120) throw new Error(`${field} must be 120 characters or fewer.`);
  }
  const hasLatitude = report.latitude !== "" && report.latitude != null;
  const hasLongitude = report.longitude !== "" && report.longitude != null;
  if (hasLatitude !== hasLongitude) throw new Error("Enter both coordinates or leave both blank.");
  const coordinates = {};
  if (hasLatitude) {
    const latitude = Number(report.latitude);
    const longitude = Number(report.longitude);
    if (!Number.isFinite(latitude) || latitude < -35.3 || latitude > -22 || !Number.isFinite(longitude) || longitude < 16 || longitude > 33.5) {
      throw new Error("Enter coordinates within South Africa.");
    }
    coordinates.latitude = latitude;
    coordinates.longitude = longitude;
  }
  return { category: report.category, description: report.description.trim(), province: report.province, city: report.city.trim(), suburbOrArea: report.suburbOrArea.trim(), ...coordinates, severity: report.severity };
};

const listCrimeReports = async (maxItems = 500) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to load crime reports.");
  const token = await user.getIdTokenResult();
  const isAdmin = token.claims.admin === true;
  const queryConstraints = isAdmin
    ? ["orderBy(createdAt desc)", `limit(${maxItems})`]
    : ["where(ownerUid == current user)", "where(verificationStatus == Pending)", "orderBy(createdAt desc)", `limit(${maxItems})`];
  const reportsQuery = isAdmin
    ? query(collection(db, "crimeReports"), orderBy("createdAt", "desc"), limit(maxItems))
    : query(collection(db, "crimeReports"), where("ownerUid", "==", user.uid), where("verificationStatus", "==", "Pending"), limit(maxItems));
  try {
    const snapshot = await getDocs(reportsQuery);
    const reports = snapshot.docs.map(toRecord);
    // Keep reporter reads independent of a composite owner/status/timestamp index.
    return isAdmin ? reports : reports.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    await logFirestoreFailure({ operation: "getDocs", collectionPath: "crimeReports", queryConstraints, error, user, adminClaim: isAdmin });
    throw error;
  }
};

const subscribeCrimeReportMap = (onReports, onError) => {
  const reportsQuery = query(collection(db, "crimeReportMap"), where("verificationStatus", "==", "Verified"));
  return onSnapshot(reportsQuery, (snapshot) => onReports(snapshot.docs.map(toRecord)), (error) => {
    void logFirestoreFailure({
      operation: "onSnapshot",
      collectionPath: "crimeReportMap",
      queryConstraints: ["where(verificationStatus == Verified)"],
      error,
      user: auth.currentUser,
    });
    onError?.(error);
  });
};

// Combine the public, privacy-reduced verified reports with records the current
// user is permitted to read. The same live feed powers the dashboard, trends,
// alerts context and map; pending reports stay visible only to their reporter
// and administrators.
const subscribeCrimeInsights = (onReports, onError) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to load crime reports.");
  let mapReports = [];
  let privateReports = [];
  let mapReady = false;
  let privateReady = false;
  let stopped = false;
  const publish = () => {
    if (mapReady && privateReady && !stopped) {
      const merged = new Map(mapReports.map((report) => [report.id, report]));
      privateReports.forEach((report) => merged.set(report.id, report));
      onReports([...merged.values()]);
    }
  };
  let unsubMap;
  let unsubPrivate;
  const start = async () => {
    try {
      const token = await user.getIdTokenResult();
      if (stopped) return;
      const privateQuery = token.claims.admin === true
        ? query(collection(db, "crimeReports"), orderBy("createdAt", "desc"), limit(500))
        : query(collection(db, "crimeReports"), where("ownerUid", "==", user.uid), where("verificationStatus", "==", "Pending"), limit(500));
      unsubMap = onSnapshot(query(collection(db, "crimeReportMap"), where("verificationStatus", "==", "Verified")), (snapshot) => {
        mapReports = snapshot.docs.map(toRecord);
        mapReady = true;
        publish();
      }, onError);
      unsubPrivate = onSnapshot(privateQuery, (snapshot) => {
        privateReports = snapshot.docs.map(toRecord);
        privateReady = true;
        publish();
      }, onError);
    } catch (error) {
      onError?.(error);
    }
  };
  void start();
  return () => { stopped = true; unsubMap?.(); unsubPrivate?.(); };
};

const listThreatReports = async (maxItems = 10) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to load threat scan history.");
  const token = await user.getIdTokenResult();
  const reportsQuery = token.claims.admin === true
    ? query(collection(db, "threatReports"), orderBy("created_date", "desc"), limit(maxItems))
    : query(collection(db, "threatReports"), where("ownerUid", "==", user.uid), orderBy("created_date", "desc"), limit(maxItems));
  const snapshot = await getDocs(reportsQuery);
  return snapshot.docs.map(toRecord);
};

const createSafetyAlert = async (data) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before submitting a safety alert.");
  return create("safetyAlerts", {
    title: String(data.title || "").trim(),
    description: String(data.description || "").trim(),
    category: data.category,
    urgency: data.urgency,
    location: String(data.location || "").trim(),
    verified: false,
    upvotes: 0,
    ownerUid: user.uid,
  });
};

const createThreatReport = async (data) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before saving a threat scan.");
  const indicators = Array.isArray(data.threat_indicators)
    ? data.threat_indicators.filter((item) => typeof item === "string").slice(0, 20).map((item) => item.slice(0, 300))
    : [];
  return create("threatReports", {
    content_type: data.content_type,
    content: String(data.content || "").slice(0, 500),
    threat_level: data.threat_level,
    analysis: String(data.analysis || "").slice(0, 1000),
    threat_indicators: indicators,
    recommendation: String(data.recommendation || "").slice(0, 1000),
    ownerUid: user.uid,
  });
};

const createCrimeReport = async (input) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before submitting a crime report.");
  const report = validateCrimeReport(input);
  const reference = await addDoc(collection(db, "crimeReports"), {
    ...report,
    verificationStatus: "Pending",
    reportSource: "Community",
    ownerUid: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: reference.id, duplicate: false };
};

const reviewCrimeReport = async (reportId, verificationStatus) => {
  if (!CRIME_VERIFICATION_STATUSES.slice(1).includes(verificationStatus)) throw new Error("Review status must be Verified or Rejected.");
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in as an administrator to review reports.");
  const token = await user.getIdTokenResult(true);
  if (token.claims.admin !== true) throw new Error("Only an authorized administrator can review crime reports.");
  await updateDoc(doc(db, "crimeReports", reportId), { verificationStatus, reviewedBy: user.uid, updatedAt: serverTimestamp() });
  if (verificationStatus === "Verified") {
    const reviewedReport = await getDoc(doc(db, "crimeReports", reportId));
    const data = reviewedReport.data();
    if (Number.isFinite(data?.latitude) && Number.isFinite(data?.longitude)) await publishCrimeReportToMap(reportId);
  }
};

const publishCrimeReportToMap = async (reportId) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in as an administrator to publish map reports.");
  const token = await user.getIdTokenResult(true);
  if (token.claims.admin !== true) throw new Error("Only an authorized administrator can publish map reports.");
  const snapshot = await getDoc(doc(db, "crimeReports", reportId));
  if (!snapshot.exists()) throw new Error("Crime report not found.");
  const report = snapshot.data();
  if (report.verificationStatus !== "Verified") throw new Error("Only verified crime reports can be published to the map.");
  if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)) throw new Error("This report has no coordinates. It can still be reviewed, but cannot be published as a map marker.");
  await setDoc(doc(db, "crimeReportMap", reportId), {
    category: report.category,
    severity: report.severity,
    province: report.province,
    city: report.city,
    latitude: Math.round(report.latitude * 10) / 10,
    longitude: Math.round(report.longitude * 10) / 10,
    verificationStatus: "Verified",
    createdAt: report.createdAt,
  });
};

export const firestoreApi = {
  safetyAlerts: {
    list: (maxItems = 50) => list("safetyAlerts", maxItems),
    create: createSafetyAlert,
    upvote: async (id) => {
      await updateDoc(doc(db, "safetyAlerts", id), { upvotes: increment(1) });
    },
  },
  crimeTrends: {
    list: (maxItems = 50) => list("crimeTrends", maxItems),
    create: (data) => create("crimeTrends", data),
  },
  threatReports: {
    list: listThreatReports,
    create: createThreatReport,
  },
  crimeReports: {
    list: listCrimeReports,
    subscribeMap: subscribeCrimeReportMap,
    subscribeInsights: subscribeCrimeInsights,
    create: createCrimeReport,
    review: reviewCrimeReport,
    publishMap: publishCrimeReportToMap,
  },
};

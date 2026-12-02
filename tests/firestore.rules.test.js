import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const projectId = "demo-safeguard-rules";
let testEnv;

const validCrimeReport = (ownerUid = "alice") => ({
  category: "robbery",
  description: "A witnessed street robbery incident.",
  province: "Western Cape",
  city: "Cape Town",
  suburbOrArea: "Observatory",
  latitude: -33.925,
  longitude: 18.424,
  severity: "High",
  verificationStatus: "Pending",
  reportSource: "Community",
  ownerUid,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const validThreatReport = (ownerUid = "alice") => ({
  content_type: "sms",
  content: "Your account is locked. Verify your details now.",
  threat_level: "dangerous",
  analysis: "This message uses urgency and asks for account verification.",
  threat_indicators: ["Requests account verification.", "Uses urgent pressure."],
  recommendation: "Contact the organisation through its official channel.",
  ownerUid,
  created_date: "2026-11-13T12:00:00.000Z",
  created_at: serverTimestamp(),
});

const validAlert = (ownerUid = "alice") => ({
  title: "Suspicious activity reported",
  description: "Several residents reported a suspicious approach near the station.",
  category: "general",
  urgency: "warning",
  location: "Cape Town",
  verified: false,
  upvotes: 0,
  ownerUid,
  created_date: "2026-11-13T12:00:00.000Z",
  created_at: serverTimestamp(),
});

const validToken = () => ({
  token: "fcm-token-for-this-test-device-1234567890",
  platform: "web",
  updated_at: "2026-11-13T12:00:00.000Z",
});

async function seed(path, value) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), value);
  });
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});

beforeEach(async () => testEnv.clearFirestore());
after(async () => testEnv?.cleanup());

test("authenticated users can create valid reports; unauthenticated and invalid submissions are rejected", async () => {
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const anonymousDb = testEnv.unauthenticatedContext().firestore();

  await assertSucceeds(setDoc(doc(aliceDb, "crimeReports", "alice-report"), validCrimeReport()));
  await assertFails(setDoc(doc(anonymousDb, "crimeReports", "anonymous-report"), validCrimeReport("anonymous")));
  await assertFails(setDoc(doc(aliceDb, "crimeReports", "invalid-report"), {
    ...validCrimeReport(),
    latitude: 0,
  }));
});

test("reporters can read only their own pending reports; administrators can read all", async () => {
  await seed("crimeReports/alice-pending", { ...validCrimeReport("alice"), createdAt: new Date(), updatedAt: new Date() });
  await seed("crimeReports/bob-pending", { ...validCrimeReport("bob"), createdAt: new Date(), updatedAt: new Date() });
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const bobDb = testEnv.authenticatedContext("bob").firestore();
  const adminDb = testEnv.authenticatedContext("admin", { admin: true }).firestore();

  await assertSucceeds(getDoc(doc(aliceDb, "crimeReports", "alice-pending")));
  await assertFails(getDoc(doc(aliceDb, "crimeReports", "bob-pending")));
  await assertSucceeds(getDocs(query(collection(aliceDb, "crimeReports"), where("ownerUid", "==", "alice"), where("verificationStatus", "==", "Pending"))));
  await assertFails(getDocs(collection(aliceDb, "crimeReports")));
  await assertSucceeds(getDocs(collection(adminDb, "crimeReports")));
  await assertFails(getDoc(doc(bobDb, "crimeReports", "alice-pending")));
});

test("report ownership cannot be forged or changed by a user", async () => {
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  await assertFails(setDoc(doc(aliceDb, "crimeReports", "forged-owner"), validCrimeReport("bob")));
  await seed("crimeReports/alice-pending", { ...validCrimeReport("alice"), createdAt: new Date(), updatedAt: new Date() });
  await assertFails(updateDoc(doc(aliceDb, "crimeReports", "alice-pending"), { ownerUid: "bob" }));
});

test("only admins can verify reports, and verified map reads contain only coarse projection data", async () => {
  await seed("crimeReports/review-me", { ...validCrimeReport("alice"), createdAt: new Date(), updatedAt: new Date() });
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const adminDb = testEnv.authenticatedContext("admin", { admin: true }).firestore();
  const reportRef = doc(aliceDb, "crimeReports", "review-me");
  await assertFails(updateDoc(reportRef, { verificationStatus: "Verified", reviewedBy: "alice", updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(adminDb, "crimeReports", "review-me"), { ownerUid: "admin" }));
  const projection = {
    category: "robbery",
    severity: "High",
    province: "Western Cape",
    city: "Cape Town",
    latitude: -33.9,
    longitude: 18.4,
    verificationStatus: "Verified",
    createdAt: new Date(),
  };
  await assertFails(setDoc(doc(aliceDb, "crimeReportMap", "review-me"), projection));
  await assertSucceeds(updateDoc(doc(adminDb, "crimeReports", "review-me"), {
    verificationStatus: "Verified",
    reviewedBy: "admin",
    updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(setDoc(doc(adminDb, "crimeReportMap", "review-me"), projection));

  await assertSucceeds(getDoc(doc(aliceDb, "crimeReportMap", "review-me")));
  await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), "crimeReportMap", "review-me")));
  await assertFails(getDoc(doc(aliceDb, "crimeReports", "review-me")));
  await assertSucceeds(getDoc(doc(adminDb, "crimeReports", "review-me")));

  await assertFails(setDoc(doc(adminDb, "crimeReportMap", "unsafe"), {
    category: "robbery", severity: "High", province: "Western Cape", city: "Cape Town",
    latitude: -33.925, longitude: 18.424, verificationStatus: "Verified", createdAt: new Date(),
  }));
});

test("threat scans are owner/admin-readable, validated on create, and immutable to clients", async () => {
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const bobDb = testEnv.authenticatedContext("bob").firestore();
  const adminDb = testEnv.authenticatedContext("admin", { admin: true }).firestore();
  await assertSucceeds(setDoc(doc(aliceDb, "threatReports", "alice-scan"), validThreatReport()));
  await assertSucceeds(getDoc(doc(aliceDb, "threatReports", "alice-scan")));
  await assertFails(getDoc(doc(bobDb, "threatReports", "alice-scan")));
  await assertSucceeds(getDoc(doc(adminDb, "threatReports", "alice-scan")));
  await assertFails(updateDoc(doc(aliceDb, "threatReports", "alice-scan"), { ownerUid: "bob" }));
  await assertFails(setDoc(doc(aliceDb, "threatReports", "bad-scan"), {
    ...validThreatReport(), threat_indicators: [42],
  }));
  await assertFails(setDoc(doc(aliceDb, "threatReports", "forged-owner"), validThreatReport("bob")));
  await assertFails(setDoc(doc(aliceDb, "threatReports", "extra-field"), {
    ...validThreatReport(), internalNote: "should not be accepted",
  }));
});

test("safety alerts reject verified user creates and non-owner/admin moderation", async () => {
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const bobDb = testEnv.authenticatedContext("bob").firestore();
  const adminDb = testEnv.authenticatedContext("admin", { admin: true }).firestore();
  await assertSucceeds(setDoc(doc(aliceDb, "safetyAlerts", "community-alert"), validAlert()));
  await assertFails(setDoc(doc(aliceDb, "safetyAlerts", "forged-owner"), validAlert("bob")));
  await assertFails(setDoc(doc(aliceDb, "safetyAlerts", "forged-alert"), { ...validAlert(), verified: true }));
  await assertFails(setDoc(doc(aliceDb, "safetyAlerts", "extra-field"), { ...validAlert(), source_url: "https://example.test" }));
  await assertSucceeds(updateDoc(doc(bobDb, "safetyAlerts", "community-alert"), { upvotes: increment(1) }));
  await assertFails(updateDoc(doc(aliceDb, "safetyAlerts", "community-alert"), { verified: true }));
  await assertFails(updateDoc(doc(aliceDb, "safetyAlerts", "community-alert"), { ownerUid: "bob" }));
  await assertSucceeds(updateDoc(doc(adminDb, "safetyAlerts", "community-alert"), {
    verified: true, moderatedBy: "admin", moderatedAt: serverTimestamp(),
  }));
});

test("notification tokens are private to their path owner and schema-checked", async () => {
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const bobDb = testEnv.authenticatedContext("bob").firestore();
  await assertSucceeds(setDoc(doc(aliceDb, "users/alice/notificationTokens/device"), validToken()));
  await assertSucceeds(getDoc(doc(aliceDb, "users/alice/notificationTokens/device")));
  await assertFails(getDoc(doc(bobDb, "users/alice/notificationTokens/device")));
  await assertFails(setDoc(doc(bobDb, "users/alice/notificationTokens/forged"), validToken()));
  await assertFails(setDoc(doc(aliceDb, "users/alice/notificationTokens/bad"), { ...validToken(), platform: "android" }));
});

test("crime trends remain authenticated-read-only for clients", async () => {
  await seed("crimeTrends/trend-1", { title: "Test trend" });
  const aliceDb = testEnv.authenticatedContext("alice").firestore();
  const anonymousDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(aliceDb, "crimeTrends", "trend-1")));
  await assertFails(getDoc(doc(anonymousDb, "crimeTrends", "trend-1")));
  await assertFails(setDoc(doc(aliceDb, "crimeTrends", "client-write"), { title: "Not allowed" }));
});

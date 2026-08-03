import {
  addDoc,
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/api/firebase";

const toRecord = (snapshot) => ({ id: snapshot.id, ...snapshot.data() });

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

export const firestoreApi = {
  safetyAlerts: {
    list: (maxItems = 50) => list("safetyAlerts", maxItems),
    create: (data) => create("safetyAlerts", data),
    upvote: async (id) => {
      await updateDoc(doc(db, "safetyAlerts", id), { upvotes: increment(1) });
    },
  },
  crimeTrends: {
    list: (maxItems = 50) => list("crimeTrends", maxItems),
    create: (data) => create("crimeTrends", data),
  },
  threatReports: {
    list: (maxItems = 10) => list("threatReports", maxItems),
    create: (data) => create("threatReports", data),
  },
};

const { initializeApp, getApps } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
if (!projectId) throw new Error("Set GOOGLE_CLOUD_PROJECT to the intended Firebase project before running this backfill.");
if (!getApps().length) initializeApp({ projectId });
const db = getFirestore();

async function main() {
  const snapshot = await db.collection("crimeReports")
    .where("verificationStatus", "==", "Verified")
    .get();
  let batch = db.batch();
  let writes = 0;
  let migrated = 0;
  let skipped = 0;

  for (const reportSnapshot of snapshot.docs) {
    const report = reportSnapshot.data();
    if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)
      || report.latitude < -35.3 || report.latitude > -22
      || report.longitude < 16 || report.longitude > 33.5
      || !report.city || !report.province || !report.category || !report.severity
      || !report.createdAt || typeof report.createdAt.toDate !== "function") {
      skipped += 1;
      continue;
    }

    batch.set(db.collection("crimeReportMap").doc(reportSnapshot.id), {
      category: report.category,
      severity: report.severity,
      province: report.province,
      city: report.city,
      latitude: Math.round(report.latitude * 10) / 10,
      longitude: Math.round(report.longitude * 10) / 10,
      verificationStatus: "Verified",
      ...(report.createdAt ? { createdAt: report.createdAt } : {}),
    });
    writes += 1;
    migrated += 1;

    if (writes === 400) {
      await batch.commit();
      batch = db.batch();
      writes = 0;
    }
  }

  if (writes) await batch.commit();
  console.log(`Created or refreshed ${migrated} verified map projections; skipped ${skipped} invalid reports.`);
}

main().catch((error) => {
  console.error("Crime report map backfill failed:", error);
  process.exitCode = 1;
});

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp, getApps } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

if (!getApps().length) initializeApp();
const db = getFirestore();
const feeds = [
  { category: "human_trafficking", query: 'domainis:enca.com AND ("South Africa" AND ("human trafficking" OR "job offer" OR scam))' },
  { category: "scam", query: '"South Africa" AND (scam OR phishing OR fraud OR "job scam")' },
  { category: "hijacking", query: '"South Africa" AND (hijacking OR carjacking OR robbery)' },
];
const keyFor = (value) => Buffer.from(value).toString("base64url").slice(0, 100);

async function getArticles(feed) {
  const params = new URLSearchParams({ query: feed.query, mode: "artlist", format: "json", maxrecords: "10", timespan: "1d", sort: "datedesc" });
  const response = await fetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`);
  if (!response.ok) throw new Error(`GDELT returned ${response.status}`);
  const data = await response.json();
  return (data.articles || []).map((article) => ({ ...article, category: feed.category }));
}

exports.refreshCrimeAlerts = onSchedule({ schedule: "every 30 minutes", timeZone: "Africa/Johannesburg", region: "africa-south1" }, async () => {
  const results = await Promise.allSettled(feeds.map(getArticles));
  const articles = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const tokenSnapshot = await db.collectionGroup("notificationTokens").get();
  const tokens = tokenSnapshot.docs.map((snapshot) => snapshot.get("token")).filter(Boolean);

  for (const article of articles) {
    if (!article.url || !article.title) continue;
    const id = keyFor(article.url);
    const alertRef = db.collection("safetyAlerts").doc(`news-${id}`);
    if ((await alertRef.get()).exists) continue;
    const highRisk = ["human_trafficking", "hijacking"].includes(article.category);
    const description = `New monitored report: ${article.title}. Verify details through the linked source before acting.`;
    const alert = { title: article.title, description, category: article.category, urgency: highRisk ? "urgent" : "warning", location: "South Africa", verified: true, upvotes: 0, source: article.domain || "Open-source monitoring", source_url: article.url, published_at: article.seendate || null, created_date: new Date().toISOString() };
    await Promise.all([alertRef.set(alert), db.collection("crimeTrends").doc(`news-${id}`).set({ ...alert, severity: highRisk ? "high" : "medium", is_active: true, reported_count: 1 })]);
    if (tokens.length) await getMessaging().sendEachForMulticast({ tokens, notification: { title: "SafeGuard safety update", body: article.title }, data: { alertId: `news-${id}`, category: article.category } });
  }
});

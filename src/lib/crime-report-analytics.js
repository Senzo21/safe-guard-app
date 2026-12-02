export const CRIME_PERIODS = [
  { key: "24h", label: "24 hours", hours: 24 },
  { key: "7d", label: "7 days", hours: 24 * 7 },
  { key: "30d", label: "30 days", hours: 24 * 30 },
];

export const timestampMillis = (value) => {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.getTime() : null;
};

const makeBreakdown = (currentReports, previousReports, field) => {
  const counts = new Map();
  for (const report of currentReports) {
    const key = report[field] || "Unspecified";
    const entry = counts.get(key) || { key, current: 0, previous: 0 };
    entry.current += 1;
    counts.set(key, entry);
  }
  for (const report of previousReports) {
    const key = report[field] || "Unspecified";
    const entry = counts.get(key) || { key, current: 0, previous: 0 };
    entry.previous += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.current - a.current || a.key.localeCompare(b.key));
};

export const getCrimeReportAnalytics = (reports, hours, now = Date.now()) => {
  const duration = hours * 60 * 60 * 1000;
  const currentStart = now - duration;
  const previousStart = now - duration * 2;
  const currentRecords = [];
  const previousRecords = [];

  for (const report of reports) {
    if (report.verificationStatus === "Rejected") continue;
    if (report.verificationStatus !== "Verified" && report.verificationStatus !== "Pending") continue;
    const createdAt = timestampMillis(report.createdAt);
    if (createdAt == null) continue;
    if (createdAt >= currentStart && createdAt <= now) currentRecords.push(report);
    else if (createdAt >= previousStart && createdAt < currentStart) previousRecords.push(report);
  }

  const currentVerified = currentRecords.filter((report) => report.verificationStatus === "Verified");
  const previousVerified = previousRecords.filter((report) => report.verificationStatus === "Verified");
  const currentPending = currentRecords.filter((report) => report.verificationStatus === "Pending");
  const previousPending = previousRecords.filter((report) => report.verificationStatus === "Pending");

  return {
    hours,
    currentVerified,
    previousVerified,
    currentPending,
    previousPending,
    confirmedCount: currentVerified.length,
    previousConfirmedCount: previousVerified.length,
    pendingCount: currentPending.length,
    previousPendingCount: previousPending.length,
    comparisons: {
      province: makeBreakdown(currentVerified, previousVerified, "province"),
      category: makeBreakdown(currentVerified, previousVerified, "category"),
      severity: makeBreakdown(currentVerified, previousVerified, "severity"),
    },
  };
};

export const comparisonLabel = (current, previous) => {
  if (previous === 0) return current === 0 ? "No change" : "New reports";
  const difference = current - previous;
  const percentage = Math.round((Math.abs(difference) / previous) * 100);
  return `${difference > 0 ? "+" : difference < 0 ? "-" : ""}${percentage}%`;
};

import { useMemo, useState } from "react";
import { AlertTriangle, Clock3, MapPin, Search, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import CrimeComparisonChart from "@/components/crime/CrimeComparisonChart";
import useCrimeReports from "@/hooks/useCrimeReports";
import { CRIME_CATEGORIES } from "@/api/firestore";
import { CRIME_PERIODS, comparisonLabel, getCrimeReportAnalytics, timestampMillis } from "@/lib/crime-report-analytics";
import { cn } from "@/lib/utils";

const dateLabel = (value) => {
  const timestamp = timestampMillis(value);
  return timestamp == null ? "Time unavailable" : new Date(timestamp).toLocaleString();
};
const periodFor = (key) => CRIME_PERIODS.find((period) => period.key === key) || CRIME_PERIODS[1];

export default function CrimeTrends() {
  const { reports, isLoading, error, now } = useCrimeReports();
  const [periodKey, setPeriodKey] = useState("7d");
  const [category, setCategory] = useState("all");
  const [province, setProvince] = useState("all");
  const [search, setSearch] = useState("");
  const [dimension, setDimension] = useState("category");
  const period = periodFor(periodKey);

  const eligibleReports = useMemo(() => reports.filter((report) => report.verificationStatus === "Verified" || report.verificationStatus === "Pending"), [reports]);
  const categories = useMemo(() => [...new Set(eligibleReports.map((report) => report.category).filter(Boolean))].sort(), [eligibleReports]);
  const provinces = useMemo(() => [...new Set(eligibleReports.map((report) => report.province).filter(Boolean))].sort(), [eligibleReports]);
  const scopedReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reports.filter((report) => report.verificationStatus !== "Rejected"
      && (category === "all" || report.category === category)
      && (province === "all" || report.province === province)
      && (!query || `${report.category} ${report.description} ${report.province} ${report.city} ${report.suburbOrArea}`.toLowerCase().includes(query)));
  }, [reports, category, province, search]);
  const analytics = getCrimeReportAnalytics(scopedReports, period.hours, now);
  const verifiedRecords = [...analytics.currentVerified].sort((a, b) => (timestampMillis(b.createdAt) || 0) - (timestampMillis(a.createdAt) || 0));
  const pendingRecords = [...analytics.currentPending].sort((a, b) => (timestampMillis(b.createdAt) || 0) - (timestampMillis(a.createdAt) || 0));

  return <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><h1 className="text-2xl font-bold font-heading md:text-3xl">Crime <span className="text-primary">Trends</span></h1><p className="mt-1 text-sm text-muted-foreground">Verified incident patterns from live community crime reports.</p></div>
      <span className={cn("flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium", error ? "border-warning/30 bg-warning/10 text-warning" : "border-success/25 bg-success/10 text-success")}><span className={cn("h-2 w-2 rounded-full", error ? "bg-warning" : "animate-pulse bg-success")}/>{isLoading ? "Connecting to reports" : error ? "Live connection unavailable" : "Live Firestore reports"}</span>
    </header>

    {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">Unable to load live crime reports: {error.message || "Check your sign-in and Firestore access."}</div>}

    <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1.5 text-xs font-medium text-muted-foreground">Reporting period<select aria-label="Reporting period" value={periodKey} onChange={(event) => setPeriodKey(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground">{CRIME_PERIODS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
      <label className="space-y-1.5 text-xs font-medium text-muted-foreground">Crime category<select aria-label="Crime category" value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"><option value="all">All categories</option>{CRIME_CATEGORIES.map((item) => <option key={item} value={item}>{item.replace(/_/g, " ")}</option>)}</select></label>
      <label className="space-y-1.5 text-xs font-medium text-muted-foreground">Province<select aria-label="Province" value={province} onChange={(event) => setProvince(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"><option value="all">All provinces</option>{provinces.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="space-y-1.5 text-xs font-medium text-muted-foreground">Search reports<span className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"/><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="City, area or details" className="pl-9 bg-background text-foreground"/></span></label>
    </section>

    <section className="grid gap-3 sm:grid-cols-3">
      <article className="rounded-xl border border-success/25 bg-card p-4"><div className="flex items-center justify-between text-sm text-muted-foreground"><span>Verified incidents · {period.label}</span><ShieldCheck size={18} className="text-success"/></div><strong className="mt-2 block text-3xl font-bold">{isLoading || error ? "—" : analytics.confirmedCount}</strong><p className="mt-2 text-xs text-muted-foreground">{comparisonLabel(analytics.confirmedCount, analytics.previousConfirmedCount)} vs previous {period.label.toLowerCase()}</p></article>
      <article className="rounded-xl border border-warning/25 bg-card p-4"><div className="flex items-center justify-between text-sm text-muted-foreground"><span>Pending review · {period.label}</span><Clock3 size={18} className="text-warning"/></div><strong className="mt-2 block text-3xl font-bold">{isLoading || error ? "—" : analytics.pendingCount}</strong><p className="mt-2 text-xs text-muted-foreground">Shown separately; excluded from verified statistics.</p></article>
      <article className="rounded-xl border border-border bg-card p-4"><div className="flex items-center justify-between text-sm text-muted-foreground"><span>Verified in prior period</span><AlertTriangle size={18} className="text-primary"/></div><strong className="mt-2 block text-3xl font-bold">{isLoading || error ? "—" : analytics.previousConfirmedCount}</strong><p className="mt-2 text-xs text-muted-foreground">Same duration immediately before this period.</p></article>
    </section>

    <section className="rounded-xl border border-border bg-card p-4 md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-semibold">Verified incidents by dimension</h2><p className="mt-1 text-sm text-muted-foreground">Selected period compared with the previous equal-length period.</p></div><div className="flex flex-wrap gap-2">{[["province", "Province"], ["category", "Category"], ["severity", "Severity"]].map(([key, label]) => <Button key={key} size="sm" variant={dimension === key ? "default" : "outline"} onClick={() => setDimension(key)}>{label}</Button>)}</div></div>
      {isLoading ? <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">Loading Firestore reports…</div> : error ? <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">Crime breakdown unavailable.</div> : <CrimeComparisonChart analytics={analytics} dimension={dimension}/>}
      <p className="mt-2 text-xs text-muted-foreground">Rejected reports are excluded. All displayed counts are computed from the filtered Firestore reports.</p>
    </section>

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-success/20 bg-card p-4 md:p-5"><header className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Verified incident feed</h2><p className="mt-1 text-xs text-muted-foreground">{period.label} · {analytics.confirmedCount} matching reports</p></div><ShieldCheck className="text-success" size={20}/></header>
        {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading verified reports…</p> : error ? <p className="py-8 text-center text-sm text-muted-foreground">Reports unavailable.</p> : verifiedRecords.length ? <div className="divide-y divide-border">{verifiedRecords.slice(0, 30).map((report) => <article key={report.id} className="py-3 first:pt-1"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold capitalize">{report.category}</h3><p className="mt-1 text-xs text-muted-foreground">{report.description || "Verified incident. Detailed descriptions are restricted to the reporter and authorised administrators."}</p><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={13}/>{report.suburbOrArea ? `${report.suburbOrArea}, ` : ""}{report.city}, {report.province}</p><p className="mt-1 text-[10px] text-muted-foreground">{dateLabel(report.createdAt)}</p></div><span className={cn("risk-pill", report.severity.toLowerCase())}>{report.severity}</span></div></article>)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">No verified incidents match these filters and dates.</p>}
        {verifiedRecords.length > 30 && <p className="pt-2 text-xs text-muted-foreground">Showing the latest 30 of {verifiedRecords.length} matching verified reports.</p>}
      </section>
      <section className="rounded-xl border border-warning/25 bg-card p-4 md:p-5"><header className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Pending reports</h2><p className="mt-1 text-xs text-muted-foreground">{period.label} · {analytics.pendingCount} awaiting review</p></div><Clock3 className="text-warning" size={20}/></header>
        {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading pending reports…</p> : error ? <p className="py-8 text-center text-sm text-muted-foreground">Reports unavailable.</p> : pendingRecords.length ? <div className="divide-y divide-border">{pendingRecords.slice(0, 30).map((report) => <article key={report.id} className="py-3 first:pt-1"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold capitalize">{report.category}</h3><p className="mt-1 text-xs text-muted-foreground">{report.description}</p><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={13}/>{report.suburbOrArea}, {report.city}, {report.province}</p><p className="mt-1 text-[10px] text-muted-foreground">{dateLabel(report.createdAt)}</p></div><span className="risk-pill medium">Pending</span></div></article>)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">No pending reports match these filters and dates.</p>}
      </section>
    </div>
  </div>;
}

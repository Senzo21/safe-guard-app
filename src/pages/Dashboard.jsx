import { useState } from "react";
import { Clock3, MapPin, ShieldCheck, Siren, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import CrimeComparisonChart from "@/components/crime/CrimeComparisonChart";
import QuickActions from "@/components/dashboard/QuickActions";
import useCrimeReports from "@/hooks/useCrimeReports";
import { CRIME_PERIODS, comparisonLabel, getCrimeReportAnalytics, timestampMillis } from "@/lib/crime-report-analytics";
import { cn } from "@/lib/utils";

const periodFor = (key) => CRIME_PERIODS.find((period) => period.key === key) || CRIME_PERIODS[1];
const shortDate = (value) => {
  const millis = timestampMillis(value);
  return millis == null ? "Time unavailable" : new Date(millis).toLocaleString();
};

export default function Dashboard() {
  const { reports, isLoading, error, now } = useCrimeReports();
  const [selectedPeriod, setSelectedPeriod] = useState("7d");
  const [dimension, setDimension] = useState("province");
  const selected = periodFor(selectedPeriod);
  const selectedAnalytics = getCrimeReportAnalytics(reports, selected.hours, now);
  const periodAnalytics = CRIME_PERIODS.map((period) => ({ period, analytics: getCrimeReportAnalytics(reports, period.hours, now) }));
  const highRiskProvinceCount = new Set(selectedAnalytics.currentVerified.filter((report) => ["High", "Critical"].includes(report.severity)).map((report) => report.province)).size;
  const recentVerified = [...selectedAnalytics.currentVerified].sort((a, b) => (timestampMillis(b.createdAt) || 0) - (timestampMillis(a.createdAt) || 0)).slice(0, 5);
  const recentPending = [...selectedAnalytics.currentPending].sort((a, b) => (timestampMillis(b.createdAt) || 0) - (timestampMillis(a.createdAt) || 0)).slice(0, 5);

  return <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-2xl font-bold font-heading md:text-3xl">Crime <span className="text-primary">Dashboard</span></h1>
        <p className="mt-1 text-sm text-muted-foreground">Verified crime reporting activity from Firestore.</p>
      </div>
      <div className={cn("flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium", error ? "border-warning/30 bg-warning/10 text-warning" : "border-success/25 bg-success/10 text-success")}>
        <span className={cn("h-2 w-2 rounded-full", error ? "bg-warning" : "animate-pulse bg-success")} />
        {isLoading ? "Connecting to reports" : error ? "Live connection unavailable" : "Live Firestore reports"}
      </div>
    </header>

    {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">Unable to load live crime reports: {error.message || "Check your sign-in and Firestore access."}</div>}

    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Verified report period comparisons">
      {periodAnalytics.map(({ period, analytics }) => <article key={period.key} className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Verified · {period.label}</p>
        <strong className="mt-2 block text-3xl font-bold">{isLoading || error ? "—" : analytics.confirmedCount}</strong>
        <p className={cn("mt-2 flex items-center gap-1 text-xs", analytics.confirmedCount > analytics.previousConfirmedCount ? "text-warning" : "text-muted-foreground")}><TrendingUp size={14}/>{comparisonLabel(analytics.confirmedCount, analytics.previousConfirmedCount)} vs previous {period.label.toLowerCase()}</p>
      </article>)}
      <article className="rounded-xl border border-warning/25 bg-card p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pending · {selected.label}</p>
        <strong className="mt-2 block text-3xl font-bold">{isLoading || error ? "—" : selectedAnalytics.pendingCount}</strong>
        <p className="mt-2 flex items-center gap-1 text-xs text-warning"><Clock3 size={14}/>Awaiting review; excluded from confirmed totals</p>
      </article>
    </section>

    <section className="rounded-xl border border-border bg-card p-4 md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h2 className="text-lg font-semibold">Verified incident breakdown</h2><p className="mt-1 text-sm text-muted-foreground">Counts use the selected period and the same reports as each table.</p></div>
        <div className="flex flex-wrap gap-2" aria-label="Crime report chart filters">
          <select aria-label="Reporting period" value={selectedPeriod} onChange={(event) => setSelectedPeriod(event.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">{CRIME_PERIODS.map((period) => <option key={period.key} value={period.key}>{period.label}</option>)}</select>
          {[["province", "Province"], ["category", "Category"], ["severity", "Severity"]].map(([value, label]) => <Button key={value} size="sm" variant={dimension === value ? "default" : "outline"} onClick={() => setDimension(value)}>{label}</Button>)}
        </div>
      </div>
      {isLoading ? <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">Loading Firestore reports…</div> : error ? <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">Report breakdown unavailable.</div> : <CrimeComparisonChart analytics={selectedAnalytics} dimension={dimension} />}
      {!isLoading && !error && <p className="mt-2 text-xs text-muted-foreground">High-risk verified provinces in this period: {highRiskProvinceCount}. Rejected reports are excluded.</p>}
    </section>

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-border bg-card p-4 md:p-5">
        <header className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Recent verified incidents</h2><p className="mt-1 text-xs text-muted-foreground">{selected.label} · confirmed reports only</p></div><ShieldCheck className="text-success" size={20}/></header>
        {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading incidents…</p> : error ? <p className="py-8 text-center text-sm text-muted-foreground">Incidents unavailable.</p> : recentVerified.length ? <div className="divide-y divide-border">{recentVerified.map((report) => <article key={report.id} className="py-3 first:pt-1"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-medium capitalize">{report.category}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{report.description || "Verified incident. Detailed descriptions are restricted to the reporter and authorised administrators."}</p><p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin size={12}/>{report.suburbOrArea ? `${report.suburbOrArea}, ` : ""}{report.city}, {report.province}</p></div><div className="shrink-0 text-right"><span className={cn("risk-pill", report.severity.toLowerCase())}>{report.severity}</span><p className="mt-2 text-[10px] text-muted-foreground">{shortDate(report.createdAt)}</p></div></div></article>)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">No verified incidents in this period.</p>}
      </section>

      <section className="rounded-xl border border-warning/25 bg-card p-4 md:p-5">
        <header className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Pending reports</h2><p className="mt-1 text-xs text-muted-foreground">Displayed separately; not counted as confirmed crime.</p></div><Clock3 className="text-warning" size={20}/></header>
        {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading pending reports…</p> : error ? <p className="py-8 text-center text-sm text-muted-foreground">Pending reports unavailable.</p> : recentPending.length ? <div className="divide-y divide-border">{recentPending.map((report) => <article key={report.id} className="py-3 first:pt-1"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-medium capitalize">{report.category}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{report.description}</p><p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin size={12}/>{report.suburbOrArea}, {report.city}, {report.province}</p></div><span className="risk-pill medium">Pending</span></div></article>)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">No pending reports in this period.</p>}
      </section>
    </div>

    <section className="rounded-xl border border-border bg-card p-4 md:p-5"><div className="mb-3 flex items-center gap-2"><Siren size={18} className="text-primary"/><h2 className="font-semibold">SafeGuard tools</h2></div><QuickActions /></section>
  </div>;
}

import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ShieldAlert, Bug, Zap, Eye, Bell } from "lucide-react";
import StatCard from "@/components/dashboard/StatCard";
import ThreatLevelGauge from "@/components/dashboard/ThreatLevelGauge";
import CrimeTrendChart from "@/components/dashboard/CrimeTrendChart";
import RecentAlertsList from "@/components/dashboard/RecentAlertsList";
import QuickActions from "@/components/dashboard/QuickActions";
import { motion } from "framer-motion";
import { demoAlerts, demoTrends } from "@/lib/demo-data";
import { fetchRealTimeIntel } from "@/lib/intel-sources";
import { appParams } from "@/lib/app-params";

const urgencyBySeverity = {
  low: "info",
  medium: "warning",
  high: "urgent",
  critical: "emergency",
};

const trendToAlert = (trend) => ({
  id: `live-alert-${trend.id}`,
  title: trend.title,
  description: trend.description,
  category: trend.category,
  urgency: urgencyBySeverity[trend.severity] || "warning",
  location: trend.location,
  verified: true,
  upvotes: trend.reported_count || 0,
  created_date: trend.fetched_at || new Date().toISOString(),
  source: trend.source,
  source_url: trend.source_url,
});

const getThreatLevel = (trends = [], alerts = []) => {
  const activeTrends = trends.filter((trend) => trend.is_active !== false);
  const severityScore = activeTrends.reduce((score, trend) => {
    if (trend.severity === "critical") return score + 22;
    if (trend.severity === "high") return score + 14;
    if (trend.severity === "medium") return score + 8;
    return score + 4;
  }, 0);
  const alertScore = alerts.filter((alert) => alert.urgency === "emergency" || alert.urgency === "urgent").length * 6;

  return Math.max(15, Math.min(96, Math.round(28 + severityScore + alertScore)));
};

const getCategoryRate = (trends = [], categories = []) => {
  if (!trends.length) return 0;

  const matchingCount = trends.filter((trend) => categories.includes(trend.category)).length;
  return Math.round((matchingCount / trends.length) * 100);
};

export default function Dashboard() {
  const { data: alerts = [] } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => base44.entities.SafetyAlert.list("-created_date", 10),
    initialData: [],
    enabled: Boolean(appParams.appId),
  });

  const { data: trends = [] } = useQuery({
    queryKey: ["trends"],
    queryFn: () => base44.entities.CrimeTrend.list("-created_date", 50),
    initialData: [],
    enabled: Boolean(appParams.appId),
  });

  const {
    data: liveIntel,
    isFetching: isFetchingLiveIntel,
    isError: liveIntelFailed,
  } = useQuery({
    queryKey: ["live-intel"],
    queryFn: fetchRealTimeIntel,
    refetchInterval: 1000 * 60 * 5,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const liveTrends = liveIntel?.trends || [];
  const displayTrends = liveTrends.length ? liveTrends : trends.length ? trends : demoTrends;
  const liveAlerts = liveTrends.slice(0, 5).map(trendToAlert);
  const displayAlerts = liveAlerts.length ? [...liveAlerts, ...alerts].slice(0, 10) : alerts.length ? alerts : demoAlerts;
  const activeThreats = displayTrends.filter(t => t.is_active !== false).length;
  const criticalAlerts = displayAlerts.filter(a => a.urgency === "emergency" || a.urgency === "urgent").length;
  const totalReports = displayTrends.reduce((sum, t) => sum + (t.reported_count || 0), 0);
  const threatLevel = getThreatLevel(displayTrends, displayAlerts);
  const scamRate = getCategoryRate(displayTrends, ["scam", "fraud", "phishing", "identity_theft"]);
  const cyberRate = getCategoryRate(displayTrends, ["cyber_attack"]);
  const liveIntelLabel = liveTrends.length
    ? `${liveTrends.length} LIVE OSINT ITEMS`
    : liveIntelFailed
      ? "LIVE SOURCES DEGRADED"
      : "LIVE MONITORING";

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-heading">
            Security <span className="text-primary">Dashboard</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time crime intelligence & threat monitoring
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/20">
          <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
          <span className="text-xs font-medium text-destructive">{liveIntelLabel}</span>
        </div>
      </motion.div>

      {/* Quick Actions (mobile-friendly) */}
      <div className="md:hidden">
        <QuickActions />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatCard title="Active Threats" value={activeThreats} icon={ShieldAlert} color="destructive" trend="23%" trendUp delay={0} />
        <StatCard title="Intel Reports" value={totalReports.toLocaleString()} icon={Bug} color="primary" trend="15%" trendUp delay={0.1} />
        <StatCard title="Critical Alerts" value={criticalAlerts} icon={Zap} color="warning" trend="8%" trendUp={false} delay={0.2} />
        <StatCard title="Areas Monitored" value={156} icon={Eye} color="success" trend="12%" trendUp delay={0.3} />
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
        {/* Crime Trends Chart */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold font-heading">Crime Trends</h2>
            <div className="flex flex-wrap items-center justify-end gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-0.5 rounded-full bg-primary" />
                <span className="text-muted-foreground">Scams</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-0.5 rounded-full bg-destructive" />
                <span className="text-muted-foreground">Hijacking</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-0.5 rounded-full bg-accent" />
                <span className="text-muted-foreground">Cyber</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-0.5 rounded-full bg-warning" />
                <span className="text-muted-foreground">Trafficking</span>
              </div>
            </div>
          </div>
          <CrimeTrendChart trends={displayTrends} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {liveTrends.length
                ? `Live intel refreshed ${new Date(liveIntel.fetchedAt).toLocaleTimeString()}`
                : "Showing stored or demo intelligence until live sources respond"}
            </span>
            {isFetchingLiveIntel && <span>Refreshing live feeds...</span>}
          </div>
        </div>

        {/* Threat Level Gauge */}
        <div className="rounded-xl border border-border bg-card p-4 md:p-6 flex flex-col items-center justify-center">
          <h2 className="text-base font-semibold font-heading mb-4">Threat Level</h2>
          <ThreatLevelGauge level={threatLevel} />
          <div className="grid grid-cols-2 gap-3 mt-6 w-full">
            <div className="text-center p-2 rounded-lg bg-secondary/50">
              <p className="text-lg font-bold text-destructive">{scamRate}%</p>
              <p className="text-[10px] text-muted-foreground">Scam Rate</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-secondary/50">
              <p className="text-lg font-bold text-warning">{cyberRate}%</p>
              <p className="text-[10px] text-muted-foreground">Cyber Attacks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Alerts & Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold font-heading flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Recent Alerts
            </h2>
            <span className="text-xs text-muted-foreground">{displayAlerts.length} alerts</span>
          </div>
          <RecentAlertsList alerts={displayAlerts} />
        </div>
        <div className="hidden md:block rounded-xl border border-border bg-card p-4 md:p-6">
          <h2 className="text-base font-semibold font-heading mb-4">Quick Actions</h2>
          <QuickActions />
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { firestoreApi } from "@/api/firestore";
import {
  ShieldAlert, Bug, Zap, Eye, Bell, ShieldCheck, X,
  TrendingUp, Map, BookOpen, Bot, Siren, Layers, Target
} from "lucide-react";
import StatCard from "@/components/dashboard/StatCard";
import ThreatLevelGauge from "@/components/dashboard/ThreatLevelGauge";
import CrimeTrendChart from "@/components/dashboard/CrimeTrendChart";
import RecentAlertsList from "@/components/dashboard/RecentAlertsList";
import QuickActions from "@/components/dashboard/QuickActions";
import { motion } from "framer-motion";
import { demoAlerts, demoTrends } from "@/lib/demo-data";
import { fetchRealTimeIntel } from "@/lib/intel-sources";
import { enablePushNotifications, listenForForegroundMessages } from "@/lib/push-notifications";
import { toast } from "@/components/ui/use-toast";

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
  created_date: trend.published_at || trend.fetched_at || new Date().toISOString(),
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

const FEATURED_ALERT_STORAGE_KEY = "safeguard-last-safety-news-alert";

const isFeaturedAlert = (alert = {}) => {
  const title = (alert.title || "").toLowerCase();
  return title.includes("fake overseas job offers") || title.includes("government warns south africans");
};

const trustComparisons = [
  { traditional: "Emergency numbers only", safeguard: "AI-powered Threat Detection", icon: ShieldCheck },
  { traditional: "No crime intelligence", safeguard: "Real-time Crime Trends", icon: TrendingUp },
  { traditional: "No hotspot visualization", safeguard: "Interactive Threat Map", icon: Map },
  { traditional: "No public education", safeguard: "Safety Guides", icon: BookOpen },
  { traditional: "No scam detection", safeguard: "AI Scam Detection for emails, SMS, URLs, and WhatsApp", icon: Bot },
  { traditional: "Separate services", safeguard: "All-in-one Safety Platform", icon: Layers },
  { traditional: "Reactive after an incident", safeguard: "Proactive prevention before an incident", icon: Target },
];

export default function Dashboard() {
  const [notificationPermission, setNotificationPermission] = useState("default");
  const { data: alerts = [] } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => firestoreApi.safetyAlerts.list(10),
    initialData: [],
    refetchInterval: 1000 * 60 * 5,
    staleTime: 1000 * 60,
  });

  const { data: trends = [] } = useQuery({
    queryKey: ["trends"],
    queryFn: () => firestoreApi.crimeTrends.list(50),
    initialData: [],
    refetchInterval: 1000 * 60 * 5,
    staleTime: 1000 * 60,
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
  const featuredAlert = displayTrends.map(trendToAlert).find(isFeaturedAlert) || displayAlerts.find(isFeaturedAlert);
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

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    let unsubscribe = () => {};
    listenForForegroundMessages((payload) => {
      toast({ title: payload.notification?.title || "SafeGuard safety update", description: payload.notification?.body || "A new crime alert is available." });
    }).then((stopListening) => { unsubscribe = stopListening; }).catch(() => {});
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!featuredAlert) {
      return;
    }

    const alertKey = featuredAlert.source_url || featuredAlert.id || featuredAlert.title;
    if (window.localStorage.getItem(FEATURED_ALERT_STORAGE_KEY) === alertKey) {
      return;
    }

    window.localStorage.setItem(FEATURED_ALERT_STORAGE_KEY, alertKey);

    toast({
      title: "Safety update",
      description: featuredAlert.title,
      duration: 8000,
    });

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification("SafeGuard safety update", {
        body: featuredAlert.title,
      });
    }
  }, [featuredAlert]);

  const enableSafetyNotifications = async () => {
    try {
      const permission = await enablePushNotifications();
      setNotificationPermission(permission);
      if (permission === "granted") toast({ title: "Safety notifications enabled", description: "You will receive new monitored crime alerts, even when SafeGuard is closed." });
    } catch (error) {
      toast({ title: "Could not enable notifications", description: error.message, variant: "destructive" });
    }
  };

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
        <div className="flex w-fit items-center gap-2 rounded-full border border-destructive/20 bg-destructive/10 px-3 py-1.5">
          <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
          <span className="text-xs font-medium text-destructive">{liveIntelLabel}</span>
        </div>
      </motion.div>

      {featuredAlert && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-warning/30 bg-warning/10 p-4"
        >
          <div className="flex flex-wrap items-start gap-2">
            <Bell className="w-5 h-5 text-warning mt-0.5" />
            <div className="min-w-[190px] flex-1">
              <p className="text-sm font-semibold text-warning">New safety update</p>
              <p className="text-sm text-muted-foreground mt-1">{featuredAlert.title}</p>
              <p className="text-xs text-muted-foreground mt-2">Verify overseas job offers independently. Never pay upfront fees or travel before confirming the employer and contract.</p>
              {featuredAlert.source_url && (
                <a href={featuredAlert.source_url} target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs font-medium text-primary hover:underline">
                  Read the verified source
                </a>
              )}
            </div>
            {notificationPermission === "default" && (
              <button onClick={enableSafetyNotifications} className="ml-7 shrink-0 rounded-md border border-warning/40 px-3 py-1.5 text-xs font-medium text-warning hover:bg-warning/10 sm:ml-0">
                Enable alerts
              </button>
            )}
          </div>
        </motion.div>
      )}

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

      {/* Trust Slide */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-xl border border-primary/25 bg-card overflow-hidden"
      >
        <div className="grid lg:grid-cols-[0.95fr_1.45fr]">
          <div className="p-5 md:p-6 border-b lg:border-b-0 lg:border-r border-border bg-primary/5">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold font-heading">Why Choose SafeGuard?</h2>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              SafeGuard is more than an emergency application. It is an intelligent public safety
              platform that combines artificial intelligence, crime intelligence, safety education,
              and emergency support to help individuals make informed decisions before they become
              victims of crime.
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3 mt-5">
              <div className="rounded-lg border border-primary/20 bg-background/50 p-3">
                <p className="text-xs font-semibold uppercase text-primary">Mission</p>
                <p className="text-sm mt-1 text-muted-foreground">
                  Empower communities through technology-driven public safety.
                </p>
              </div>
              <div className="rounded-lg border border-primary/20 bg-background/50 p-3">
                <p className="text-xs font-semibold uppercase text-primary">Vision</p>
                <p className="text-sm mt-1 text-muted-foreground">
                  A safer South Africa where every citizen has access to intelligent crime prevention tools.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 md:p-5">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              SafeGuard combines AI-powered threat detection, real-time crime intelligence,
              interactive threat mapping, emergency support, and public safety education into one
              intelligent platform designed to help people stay informed and protected.
            </p>
            <div className="hidden md:grid grid-cols-[1fr_1fr] gap-3 text-xs font-semibold text-muted-foreground mb-3 px-3">
              <span>Existing Safety Solutions</span>
              <span className="text-primary">SafeGuard</span>
            </div>
            <div className="space-y-2">
              {trustComparisons.map(({ traditional, safeguard, icon: FeatureIcon }) => {
                const isEmergency = safeguard === "All-in-one Safety Platform";
                const Icon = isEmergency ? Siren : FeatureIcon;

                return (
                  <div
                    key={safeguard}
                    className="grid md:grid-cols-[1fr_1fr] gap-2 md:gap-3 rounded-lg border border-border bg-background/45 p-3"
                  >
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <X className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                      <span>{traditional}</span>
                    </div>
                    <div className="flex items-start gap-2 text-sm font-medium">
                      <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-success/10">
                        <Icon className="w-3.5 h-3.5 text-success" />
                      </span>
                      <span>{safeguard}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-center text-sm font-medium text-primary">
              Stay informed. Stay alert. Stay safe with SafeGuard.
            </p>
          </div>
        </div>
      </motion.section>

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

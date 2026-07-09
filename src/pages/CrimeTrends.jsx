import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, Search, ShieldAlert, Zap, Bug, Eye, TrendingUp,
  MapPin, AlertCircle, ChevronRight, Loader2, RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { demoTrends } from "@/lib/demo-data";
import { appParams } from "@/lib/app-params";
import { fetchRealTimeIntel } from "@/lib/intel-sources";

const categories = [
  { value: "all", label: "All" },
  { value: "scam", label: "Scams" },
  { value: "hijacking", label: "Hijacking" },
  { value: "robbery", label: "Robbery" },
  { value: "human_trafficking", label: "Trafficking" },
  { value: "cyber_attack", label: "Cyber" },
  { value: "phishing", label: "Phishing" },
  { value: "identity_theft", label: "ID Theft" },
  { value: "fraud", label: "Fraud" },
];

const severityColors = {
  low: "bg-success/10 text-success border-success/30",
  medium: "bg-warning/10 text-warning border-warning/30",
  high: "bg-destructive/10 text-destructive border-destructive/30",
  critical: "bg-destructive/20 text-destructive border-destructive/50",
};

const categoryIcons = {
  scam: ShieldAlert,
  hijacking: Zap,
  human_trafficking: Eye,
  cyber_attack: Bug,
  phishing: ShieldAlert,
  identity_theft: AlertCircle,
  fraud: AlertCircle,
  robbery: AlertCircle,
};

const toPersistedTrend = (trend) => ({
  title: trend.title,
  category: trend.category,
  description: trend.description,
  severity: trend.severity,
  location: trend.location,
  reported_count: trend.reported_count,
  source: trend.source,
  is_active: trend.is_active !== false,
});

export default function CrimeTrends() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTrend, setSelectedTrend] = useState(null);
  const [localTrends, setLocalTrends] = useState(demoTrends);
  const [latestIntelMessage, setLatestIntelMessage] = useState("");
  const queryClient = useQueryClient();

  const { data: trends = [], isLoading } = useQuery({
    queryKey: ["crime-trends"],
    queryFn: () => base44.entities.CrimeTrend.list("-created_date", 50),
    initialData: [],
    enabled: Boolean(appParams.appId),
  });

  const fetchLatestMutation = useMutation({
    mutationFn: async () => {
      const realTimeIntel = await fetchRealTimeIntel();

      if (!appParams.appId) {
        return { ...realTimeIntel, mode: "open-source" };
      }

      if (realTimeIntel.trends.length) {
        await base44.entities.CrimeTrend.bulkCreate(realTimeIntel.trends.map(toPersistedTrend));
      }

      return {
        trends: realTimeIntel.trends,
        errors: realTimeIntel.errors,
        fetchedAt: realTimeIntel.fetchedAt,
        mode: "connected",
      };
    },
    onSuccess: (result) => {
      const generatedTrends = typeof result === "object" && result && Array.isArray(result.trends) ? result.trends : [];

      if (!appParams.appId) {
        setLocalTrends(generatedTrends);
        setLatestIntelMessage(
          result.sourceMode === "fallback"
            ? `Live sources are unavailable, so ${generatedTrends.length} validated baseline trend briefs were loaded.`
            : result.sourceMode === "mixed"
              ? `Fetched live source signals and filled missing categories with validated baseline briefs.`
            : `Fetched ${generatedTrends.length} live open-source trend briefs. Validate field reports before public action.`
        );
      } else {
        queryClient.invalidateQueries({ queryKey: ["crime-trends"] });
        setLatestIntelMessage(
          result.sourceMode === "fallback"
            ? "Live sources are unavailable, so validated baseline trend briefs were saved."
            : result.sourceMode === "mixed"
              ? "Live source signals were saved with baseline briefs for missing categories."
            : generatedTrends.length
              ? "Latest verified trend briefs were fetched and saved."
              : "Fetch completed, but no trends were returned."
        );
      }
    },
    onError: (error) => {
      setLatestIntelMessage(error?.message || "Latest intel fetch failed. Check your internet connection, source availability, and Base44 settings.");
    },
  });

  const displayTrends = appParams.appId && trends.length ? trends : localTrends;
  const filteredTrends = displayTrends.filter(trend => {
    const matchCategory = activeCategory === "all" || trend.category === activeCategory;
    const matchSearch = !searchQuery || 
      trend.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trend.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-heading">
            Crime <span className="text-primary">Trends</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Latest crime methods, patterns, and intelligence reports
          </p>
        </div>
        <Button
          onClick={() => fetchLatestMutation.mutate()}
          disabled={fetchLatestMutation.isPending}
          className="bg-primary hover:bg-primary/90"
        >
          {fetchLatestMutation.isPending ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Fetch Latest Intel
        </Button>
      </motion.div>

      {latestIntelMessage && (
        <div className={cn(
          "rounded-lg border px-4 py-3 text-sm",
          fetchLatestMutation.isError
            ? "border-destructive/30 bg-destructive/10 text-destructive"
            : "border-primary/25 bg-primary/10 text-primary"
        )}>
          {latestIntelMessage}
        </div>
      )}

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crime trends..."
            className="pl-10 bg-card border-border"
          />
        </div>
        <div className="overflow-x-auto pb-1">
          <Tabs value={activeCategory} onValueChange={setActiveCategory}>
            <TabsList className="bg-card border border-border inline-flex w-auto">
              {categories.map(cat => (
                <TabsTrigger key={cat.value} value={cat.value} className="text-xs whitespace-nowrap">
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </motion.div>

      {/* Trends Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-3" />
                <div className="h-3 bg-muted rounded w-full mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))
          ) : filteredTrends.length === 0 ? (
            <div className="col-span-2 text-center py-16">
              <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No trends found. Click "Fetch Latest Intel" to load fresh data.</p>
            </div>
          ) : filteredTrends.map((trend, i) => {
            const Icon = categoryIcons[trend.category] || Activity;
            return (
              <motion.div
                key={trend.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedTrend(selectedTrend?.id === trend.id ? null : trend)}
                className={cn(
                  "rounded-xl border bg-card p-5 cursor-pointer transition-all hover:border-primary/30",
                  selectedTrend?.id === trend.id && "border-primary/50 glow-cyan"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={cn("p-2 rounded-lg flex-shrink-0", severityColors[trend.severity])}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm">{trend.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{trend.description}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        <Badge variant="outline" className="text-[10px]">
                          {trend.category?.replace(/_/g, " ")}
                        </Badge>
                        <Badge className={cn("text-[10px] border", severityColors[trend.severity])}>
                          {trend.severity}
                        </Badge>
                        {trend.location && (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <MapPin className="w-3 h-3" />{trend.location}
                          </span>
                        )}
                        {trend.reported_count > 0 && (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <TrendingUp className="w-3 h-3" />{trend.reported_count} reports
                          </span>
                        )}
                        {trend.fetched_at && (
                          <span className="text-[10px] text-muted-foreground">
                            fetched {new Date(trend.fetched_at).toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className={cn(
                    "w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 mt-1",
                    selectedTrend?.id === trend.id && "rotate-90"
                  )} />
                </div>

                <AnimatePresence>
                  {selectedTrend?.id === trend.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-sm text-muted-foreground leading-relaxed">{trend.description}</p>
                        {trend.source && (
                          <p className="text-xs text-muted-foreground mt-2">Source: {trend.source}</p>
                        )}
                        {Array.isArray(trend.evidence) && trend.evidence.length > 0 && (
                          <div className="mt-3 space-y-1">
                            <p className="text-xs font-medium text-foreground">Recent signals</p>
                            {trend.evidence.slice(0, 3).map((item, evidenceIndex) => (
                              <a
                                key={`${trend.id}-evidence-${evidenceIndex}`}
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="block text-xs text-muted-foreground hover:text-primary hover:underline"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {item.title}
                              </a>
                            ))}
                          </div>
                        )}
                        {trend.source_url && (
                          <a
                            href={trend.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-primary hover:underline mt-2 inline-block"
                            onClick={(event) => event.stopPropagation()}
                          >
                            Open source report
                          </a>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

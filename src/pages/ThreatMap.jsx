import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, AlertTriangle, Bug, Eye, Info, MapPin, ShieldAlert, Zap } from "lucide-react";
import { firestoreApi } from "@/api/firestore";
import { demoTrends } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const PLACES = [
  [/johannesburg|gauteng|sandton|soweto|midrand|m1|pretoria/i, [-26.2041, 28.0473], "Gauteng"], [/cape town|western cape/i, [-33.9249, 18.4241], "Western Cape"],
  [/durban|kwazulu|kzn/i, [-29.8587, 31.0218], "KwaZulu-Natal"], [/gqeberha|port elizabeth|eastern cape|east london/i, [-33.9608, 25.6022], "Eastern Cape"],
  [/bloemfontein|free state/i, [-29.0852, 26.1596], "Free State"], [/polokwane|limpopo/i, [-23.9045, 29.4689], "Limpopo"],
  [/nelspruit|mbombela|mpumalanga/i, [-25.4753, 30.9694], "Mpumalanga"], [/rustenburg|north west/i, [-25.6715, 27.2426], "North West"],
];
const PROVINCES = [
  ["Eastern Cape", [-32.3, 26.5]], ["Free State", [-28.6, 26.7]], ["Gauteng", [-26.1, 28.1]], ["KwaZulu-Natal", [-28.7, 30.6]], ["Limpopo", [-23.8, 29.8]],
  ["Mpumalanga", [-25.4, 30.7]], ["North West", [-25.8, 25.8]], ["Northern Cape", [-29.5, 21.0]], ["Western Cape", [-33.3, 19.5]],
];
const typeConfig = { hijacking: { icon: Zap, color: "#ef4444" }, scam: { icon: ShieldAlert, color: "#f59e0b" }, robbery: { icon: AlertTriangle, color: "#ef4444" }, human_trafficking: { icon: Eye, color: "#a855f7" }, cyber_attack: { icon: Bug, color: "#06b6d4" }, phishing: { icon: ShieldAlert, color: "#f59e0b" }, identity_theft: { icon: ShieldAlert, color: "#f59e0b" }, fraud: { icon: AlertTriangle, color: "#f59e0b" } };
const severityStyles = { low: "bg-success/10 text-success border-success/30", medium: "bg-warning/10 text-warning border-warning/30", high: "bg-destructive/10 text-destructive border-destructive/30", critical: "bg-destructive/20 text-destructive border-destructive/50" };

const locate = (trend) => {
  if (Number.isFinite(trend.latitude) && Number.isFinite(trend.longitude)) return { ...trend, coordinates: [trend.latitude, trend.longitude], mapLabel: trend.location || "Reported location", province: null };
  const match = PLACES.find(([pattern]) => pattern.test(`${trend.location || ""} ${trend.title || ""}`));
  return match ? { ...trend, coordinates: match[1], mapLabel: match[2], province: match[2] } : null;
};

export default function ThreatMap() {
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const { data: storedTrends = [], isLoading, isError } = useQuery({ queryKey: ["crime-trends"], queryFn: () => firestoreApi.crimeTrends.list(100), initialData: [], refetchInterval: 1000 * 60 * 5, staleTime: 1000 * 60 });
  const sourceTrends = storedTrends.length ? storedTrends : demoTrends;
  const visibleTrends = useMemo(() => activeFilter === "all" ? sourceTrends : sourceTrends.filter((trend) => trend.category === activeFilter), [sourceTrends, activeFilter]);
  const mappedTrends = useMemo(() => visibleTrends.map(locate).filter(Boolean), [visibleTrends]);
  const unlocatedTrends = useMemo(() => visibleTrends.filter((trend) => !locate(trend)), [visibleTrends]);
  const nationalSpot = unlocatedTrends.length ? { id: `national-${activeFilter}`, title: `${unlocatedTrends.length} trend${unlocatedTrends.length === 1 ? "" : "s"} with no province supplied`, category: "national", severity: "medium", reported_count: unlocatedTrends.reduce((sum, trend) => sum + (Number(trend.reported_count) || 0), 0), coordinates: [-29.2, 24], mapLabel: "National / province not specified" } : null;
  const hotspots = nationalSpot ? [...mappedTrends, nationalSpot] : mappedTrends;
  const categories = ["all", ...new Set(sourceTrends.map((trend) => trend.category).filter(Boolean))];
  const provinceCoverage = PROVINCES.map(([name, coordinates]) => ({ name, coordinates, reports: mappedTrends.filter((trend) => trend.province === name).reduce((sum, trend) => sum + (Number(trend.reported_count) || 0), 0) }));

  return <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}><h1 className="text-2xl md:text-3xl font-bold font-heading">Threat <span className="text-primary">Map</span></h1><p className="text-sm text-muted-foreground mt-1">Geographic view of monitored crime trends and province coverage</p></motion.div>
    <div className="flex flex-wrap gap-2">{categories.map((category) => <Button key={category} size="sm" variant={activeFilter === category ? "default" : "outline"} onClick={() => setActiveFilter(category)} className={cn("text-xs capitalize", activeFilter === category && "bg-primary")}>{category.replace(/_/g, " ")}</Button>)}</div>
    {isError && <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">Live map data could not be loaded. Showing baseline intelligence.</div>}
    <div className="grid lg:grid-cols-4 gap-6"><motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="lg:col-span-3 rounded-xl border border-border overflow-hidden bg-card" style={{ minHeight: "540px" }}>
      <MapContainer center={[-29, 24]} zoom={5} scrollWheelZoom className="h-[540px] w-full" aria-label="South Africa crime trend map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {provinceCoverage.map((province) => <CircleMarker key={`province-${province.name}`} center={province.coordinates} radius={Math.min(13, 5 + Math.sqrt(province.reports || 0) / 2)} pathOptions={{ color: "#94a3b8", fillColor: "#94a3b8", fillOpacity: province.reports ? 0.35 : 0.08, weight: 1 }} eventHandlers={{ click: () => setSelectedSpot({ id: `province-${province.name}`, title: `${province.name} mapped coverage`, mapLabel: province.name, category: "province", severity: "low", reported_count: province.reports }) }}><Popup><strong>{province.name}</strong><p>{province.reports} location-tagged reports</p></Popup></CircleMarker>)}
        {hotspots.map((spot) => { const color = typeConfig[spot.category]?.color || "#06b6d4"; const radius = Math.min(24, Math.max(8, Math.sqrt(Number(spot.reported_count) || 1) * 1.6)); return <CircleMarker key={spot.id} center={spot.coordinates} radius={radius} pathOptions={{ color, fillColor: color, fillOpacity: 0.5, weight: selectedSpot?.id === spot.id ? 4 : 2 }} eventHandlers={{ click: () => setSelectedSpot(spot) }}><Popup><strong>{spot.title}</strong><p>{spot.mapLabel}</p><p>{spot.reported_count || 0} reports</p></Popup></CircleMarker>; })}
      </MapContainer><div className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Grey markers show all nine provinces; coloured markers show mapped trends. Trends without a province are grouped as national monitoring.</div></motion.div>
      <div className="space-y-4">{selectedSpot ? <div className="rounded-xl border border-border bg-card p-4"><div className="flex items-center gap-2 mb-3">{(() => { const Icon = typeConfig[selectedSpot.category]?.icon || Activity; return <Icon className="w-5 h-5 text-primary" />; })()}<h3 className="font-semibold">{selectedSpot.mapLabel}</h3></div><p className="text-sm font-medium">{selectedSpot.title}</p><div className="space-y-2 text-sm mt-3"><div className="flex justify-between gap-2"><span className="text-muted-foreground">Category</span><Badge variant="outline" className="text-[10px]">{selectedSpot.category?.replace(/_/g, " ")}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Severity</span><Badge className={cn("text-[10px] border", severityStyles[selectedSpot.severity] || severityStyles.medium)}>{selectedSpot.severity || "medium"}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Reports</span><span className="font-semibold">{selectedSpot.reported_count || 0}</span></div></div></div> : <div className="rounded-xl border border-border bg-card p-4 text-center"><MapPin className="w-8 h-8 text-muted-foreground mx-auto mb-2" /><p className="text-xs text-muted-foreground">Select a province or trend marker to view details.</p></div>}<div className="rounded-xl border border-border bg-card p-4"><h3 className="text-sm font-semibold mb-3">Trend coverage</h3><p className="text-2xl font-bold text-primary">{visibleTrends.length}</p><p className="text-xs text-muted-foreground mt-1">{isLoading ? "Loading Firebase intelligence…" : `${mappedTrends.length} mapped · ${unlocatedTrends.length} national/unassigned`}</p></div></div>
    </div>
  </div>;
}

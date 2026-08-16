import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, AlertTriangle, Bug, Eye, Info, LocateFixed, MapPin, ShieldAlert, Zap } from "lucide-react";
import { firestoreApi } from "@/api/firestore";
import { demoTrends } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const PLACES = [
  [/johannesburg|gauteng|sandton|soweto|midrand|m1|pretoria/i, [-26.2041, 28.0473], "Gauteng"], [/cape town|western cape/i, [-33.9249, 18.4241], "Western Cape"],
  [/durban|kwazulu|kzn/i, [-29.8587, 31.0218], "KwaZulu-Natal"], [/gqeberha|port elizabeth|eastern cape|east london/i, [-33.9608, 25.6022], "Eastern Cape"],
  [/bloemfontein|free state/i, [-29.0852, 26.1596], "Free State"], [/polokwane|limpopo/i, [-23.9045, 29.4689], "Limpopo"],
  [/nelspruit|mbombela|mpumalanga/i, [-25.4753, 30.9694], "Mpumalanga"], [/rustenburg|north west/i, [-25.6715, 27.2426], "North West"],
];
const PROVINCES = [["Eastern Cape", [-32.3, 26.5]], ["Free State", [-28.6, 26.7]], ["Gauteng", [-26.1, 28.1]], ["KwaZulu-Natal", [-28.7, 30.6]], ["Limpopo", [-23.8, 29.8]], ["Mpumalanga", [-25.4, 30.7]], ["North West", [-25.8, 25.8]], ["Northern Cape", [-29.5, 21]], ["Western Cape", [-33.3, 19.5]]];
const typeConfig = { hijacking: { icon: Zap, color: "#ef4444" }, scam: { icon: ShieldAlert, color: "#f59e0b" }, robbery: { icon: AlertTriangle, color: "#ef4444" }, human_trafficking: { icon: Eye, color: "#a855f7" }, cyber_attack: { icon: Bug, color: "#06b6d4" }, phishing: { icon: ShieldAlert, color: "#f59e0b" }, identity_theft: { icon: ShieldAlert, color: "#f59e0b" }, fraud: { icon: AlertTriangle, color: "#f59e0b" } };
const severityStyles = { low: "bg-success/10 text-success border-success/30", medium: "bg-warning/10 text-warning border-warning/30", high: "bg-destructive/10 text-destructive border-destructive/30", critical: "bg-destructive/20 text-destructive border-destructive/50" };

const locate = (trend) => {
  if (Number.isFinite(trend.latitude) && Number.isFinite(trend.longitude)) return { ...trend, coordinates: [trend.latitude, trend.longitude], mapLabel: trend.location || "Reported location", province: null };
  const match = PLACES.find(([pattern]) => pattern.test(`${trend.location || ""} ${trend.title || ""}`));
  return match ? { ...trend, coordinates: match[1], mapLabel: match[2], province: match[2] } : null;
};

function MapViewport({ spots, selectedSpot }) {
  const map = useMap();
  useEffect(() => {
    const refresh = () => map.invalidateSize({ animate: false });
    refresh();
    window.addEventListener("resize", refresh);
    return () => window.removeEventListener("resize", refresh);
  }, [map]);
  useEffect(() => {
    if (selectedSpot?.coordinates) {
      map.flyTo(selectedSpot.coordinates, Math.max(map.getZoom(), 7), { duration: 0.45 });
    } else if (spots.length > 1) {
      map.fitBounds(spots.map((spot) => spot.coordinates), { padding: [36, 36], maxZoom: 6, animate: true });
    }
  }, [map, selectedSpot, spots]);
  return null;
}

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
  const viewportSpots = hotspots.length ? hotspots : PROVINCES.map(([name, coordinates]) => ({ id: name, coordinates }));

  return <div className="mx-auto max-w-7xl space-y-5 p-4 md:space-y-6 md:p-8">
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}><h1 className="text-2xl font-bold font-heading md:text-3xl">Threat <span className="text-primary">Map</span></h1><p className="mt-1 text-sm text-muted-foreground">Geographic view of monitored crime trends and province coverage</p></motion.div>
    <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" aria-label="Filter threat map by category"><div className="flex w-max gap-2">{categories.map((category) => <Button key={category} size="sm" variant={activeFilter === category ? "default" : "outline"} onClick={() => { setActiveFilter(category); setSelectedSpot(null); }} aria-pressed={activeFilter === category} className={cn("shrink-0 text-xs capitalize", activeFilter === category && "bg-primary")}>{category.replace(/_/g, " ")}</Button>)}</div></div>
    {isError && <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">Live map data could not be loaded. Showing baseline intelligence.</div>}
    <div className="grid gap-4 lg:grid-cols-4 lg:gap-6"><motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-xl border border-border bg-card lg:col-span-3">
      <MapContainer center={[-29, 24]} zoom={5} scrollWheelZoom={false} preferCanvas className="h-[420px] w-full sm:h-[500px] lg:h-[560px]" aria-label="South Africa crime trend map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapViewport spots={viewportSpots} selectedSpot={selectedSpot} />
        {provinceCoverage.map((province) => <CircleMarker key={`province-${province.name}`} center={province.coordinates} radius={Math.min(13, 5 + Math.sqrt(province.reports || 0) / 2)} pathOptions={{ color: "#94a3b8", fillColor: "#94a3b8", fillOpacity: province.reports ? 0.35 : 0.08, weight: 1 }} eventHandlers={{ click: () => setSelectedSpot({ id: `province-${province.name}`, title: `${province.name} mapped coverage`, mapLabel: province.name, category: "province", severity: "low", reported_count: province.reports, coordinates: province.coordinates }) }}><Popup><strong>{province.name}</strong><p>{province.reports} location-tagged reports</p></Popup></CircleMarker>)}
        {hotspots.map((spot) => { const color = typeConfig[spot.category]?.color || "#06b6d4"; const radius = Math.min(24, Math.max(8, Math.sqrt(Number(spot.reported_count) || 1) * 1.6)); return <CircleMarker key={spot.id} center={spot.coordinates} radius={radius} pathOptions={{ color, fillColor: color, fillOpacity: 0.5, weight: selectedSpot?.id === spot.id ? 4 : 2 }} eventHandlers={{ click: () => setSelectedSpot(spot) }}><Popup><strong>{spot.title}</strong><p>{spot.mapLabel}</p><p>{spot.reported_count || 0} reports</p></Popup></CircleMarker>; })}
      </MapContainer><div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-border/70 bg-card/90 px-3 py-2 text-[11px] text-muted-foreground shadow-lg backdrop-blur"><div className="flex items-center gap-1.5 font-medium text-foreground"><LocateFixed className="h-3.5 w-3.5 text-primary" /> Threat intelligence</div><p className="mt-0.5">Tap a marker for details</p></div><div className="flex items-start gap-1.5 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Grey markers show province coverage; coloured markers show active trends. Unassigned trends are grouped nationally.</div></motion.div>
      <div className="space-y-4">{selectedSpot ? <div className="rounded-xl border border-primary/25 bg-card p-4"><div className="mb-3 flex items-start justify-between gap-3"><div className="flex items-center gap-2">{(() => { const Icon = typeConfig[selectedSpot.category]?.icon || Activity; return <Icon className="h-5 w-5 text-primary" />; })()}<h3 className="font-semibold">{selectedSpot.mapLabel}</h3></div><button type="button" onClick={() => setSelectedSpot(null)} className="text-xs font-medium text-primary hover:underline">Reset</button></div><p className="text-sm font-medium">{selectedSpot.title}</p><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between gap-2"><span className="text-muted-foreground">Category</span><Badge variant="outline" className="text-[10px]">{selectedSpot.category?.replace(/_/g, " ")}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Severity</span><Badge className={cn("border text-[10px]", severityStyles[selectedSpot.severity] || severityStyles.medium)}>{selectedSpot.severity || "medium"}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Reports</span><span className="font-semibold">{selectedSpot.reported_count || 0}</span></div></div></div> : <div className="rounded-xl border border-border bg-card p-5 text-center"><MapPin className="mx-auto mb-2 h-8 w-8 text-muted-foreground" /><p className="text-xs text-muted-foreground">Select a province or coloured marker to explore local intelligence.</p></div>}<div className="rounded-xl border border-border bg-card p-4"><h3 className="mb-3 text-sm font-semibold">Trend coverage</h3><p className="text-2xl font-bold text-primary">{visibleTrends.length}</p><p className="mt-1 text-xs text-muted-foreground">{isLoading ? "Loading Firebase intelligence…" : `${mappedTrends.length} mapped · ${unlocatedTrends.length} national/unassigned`}</p></div></div>
    </div>
  </div>;
}

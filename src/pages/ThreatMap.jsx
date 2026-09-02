import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, Bug, Eye, Info, LocateFixed, MapPin, Minus, Plus, ShieldAlert, X, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { firestoreApi } from "@/api/firestore";
import { demoTrends } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const SOUTH_AFRICA_CENTER = [-29.2, 24];
const SOUTH_AFRICA_BOUNDS = { south: -35.3, north: -22, west: 16.2, east: 33.2 };
const PROVINCES = [["Eastern Cape", [-32.3, 26.5]], ["Free State", [-28.6, 26.7]], ["Gauteng", [-26.1, 28.1]], ["KwaZulu-Natal", [-28.7, 30.6]], ["Limpopo", [-23.8, 29.8]], ["Mpumalanga", [-25.4, 30.7]], ["North West", [-25.8, 25.8]], ["Northern Cape", [-29.5, 21]], ["Western Cape", [-33.3, 19.5]]];
const PLACE_MATCHES = [
  [/johannesburg|sandton|soweto|midrand|m1|pretoria|gauteng/i, [-26.2041, 28.0473], "Gauteng"], [/cape town|western cape/i, [-33.9249, 18.4241], "Western Cape"],
  [/durban|kwazulu|kzn/i, [-29.8587, 31.0218], "KwaZulu-Natal"], [/gqeberha|port elizabeth|eastern cape|east london/i, [-33.9608, 25.6022], "Eastern Cape"],
  [/bloemfontein|free state/i, [-29.0852, 26.1596], "Free State"], [/polokwane|limpopo/i, [-23.9045, 29.4689], "Limpopo"],
  [/nelspruit|mbombela|mpumalanga/i, [-25.4753, 30.9694], "Mpumalanga"], [/rustenburg|north west/i, [-25.6715, 27.2426], "North West"],
];
const typeConfig = { hijacking: { icon: Zap, color: "#b91c1c" }, robbery: { icon: AlertTriangle, color: "#b91c1c" }, scam: { icon: ShieldAlert, color: "#ca8a04" }, phishing: { icon: ShieldAlert, color: "#ca8a04" }, identity_theft: { icon: ShieldAlert, color: "#ca8a04" }, fraud: { icon: AlertTriangle, color: "#ca8a04" }, human_trafficking: { icon: Eye, color: "#7e22ce" }, cyber_attack: { icon: Bug, color: "#0f766e" } };
const severityStyles = { low: "border-success/30 bg-success/10 text-success", medium: "border-warning/30 bg-warning/10 text-warning", high: "border-destructive/30 bg-destructive/10 text-destructive", critical: "border-destructive/50 bg-destructive/20 text-destructive" };

const asNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : null;
const isSouthAfricanPoint = ([latitude, longitude]) => latitude >= SOUTH_AFRICA_BOUNDS.south && latitude <= SOUTH_AFRICA_BOUNDS.north && longitude >= SOUTH_AFRICA_BOUNDS.west && longitude <= SOUTH_AFRICA_BOUNDS.east;
const foreignLocationPattern = /myanmar|zimbabwe|mozambique|botswana|namibia|lesotho|eswatini|swaziland|south africa\s*\/|international|overseas/i;
const offsetFor = (id) => { const hash = String(id || "spot").split("").reduce((total, char) => ((total * 31) + char.charCodeAt(0)) >>> 0, 7); return [((hash % 19) - 9) * 0.018, (((Math.floor(hash / 19)) % 19) - 9) * 0.018]; };
const coordinatePair = (trend) => {
  const latitude = asNumber(trend.latitude ?? trend.lat ?? trend.coordinates?.[0] ?? trend.coordinates?.lat ?? trend.geo?.latitude);
  const longitude = asNumber(trend.longitude ?? trend.lng ?? trend.coordinates?.[1] ?? trend.coordinates?.lng ?? trend.geo?.longitude);
  return latitude !== null && longitude !== null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? [latitude, longitude] : null;
};
const locate = (trend) => {
  const directCoordinates = coordinatePair(trend);
  if (directCoordinates && isSouthAfricanPoint(directCoordinates)) return { ...trend, coordinates: directCoordinates, mapLabel: trend.location || "Reported location", province: null, isApproximate: false };
  const place = PLACE_MATCHES.find(([pattern]) => pattern.test(`${trend.location || ""} ${trend.title || ""}`));
  if (!place) return null;
  const [latitudeOffset, longitudeOffset] = offsetFor(trend.id);
  return { ...trend, coordinates: [place[1][0] + latitudeOffset, place[1][1] + longitudeOffset], mapLabel: place[2], province: place[2], isApproximate: true };
};
const isSouthAfricanTrend = (trend) => {
  const directCoordinates = coordinatePair(trend);
  if (directCoordinates) return isSouthAfricanPoint(directCoordinates);
  return !foreignLocationPattern.test(`${trend.location || ""} ${trend.title || ""} ${trend.description || ""}`);
};
const severityForProvince = (reports, nationalSignals) => reports >= 250 ? "critical" : reports >= 100 ? "high" : reports > 0 || nationalSignals > 0 ? "medium" : "low";
const severityWeight = { low: 1, medium: 2, high: 3, critical: 4 };

function MapViewport({ spots, selectedSpot, viewportKey }) {
  const map = useMap();
  useEffect(() => { const refresh = () => map.invalidateSize({ animate: false }); const timer = window.setTimeout(refresh, 80); window.addEventListener("resize", refresh); return () => { window.clearTimeout(timer); window.removeEventListener("resize", refresh); }; }, [map]);
  useEffect(() => { if (selectedSpot?.coordinates) map.flyTo(selectedSpot.coordinates, Math.max(map.getZoom(), 8), { duration: 0.45 }); else if (spots.length > 1) map.fitBounds(spots.map((spot) => spot.coordinates), { padding: [28, 28], maxZoom: 6, animate: true }); else map.setView(SOUTH_AFRICA_CENTER, 5); }, [map, selectedSpot, spots, viewportKey]);
  return null;
}
function MapControls() { const map = useMap(); return <div className="absolute bottom-4 right-3 z-[500] flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-lg"><button type="button" aria-label="Zoom in" onClick={() => map.zoomIn()} className="grid h-9 w-9 place-items-center border-b border-border text-primary hover:bg-primary hover:text-primary-foreground"><Plus className="h-4 w-4" /></button><button type="button" aria-label="Zoom out" onClick={() => map.zoomOut()} className="grid h-9 w-9 place-items-center text-primary hover:bg-primary hover:text-primary-foreground"><Minus className="h-4 w-4" /></button></div>; }

export default function ThreatMap() {
  const [selectedSpot, setSelectedSpot] = useState(null); const [activeFilter, setActiveFilter] = useState("all");
  const { data: storedTrends = [], isLoading, isError } = useQuery({ queryKey: ["crime-trends"], queryFn: () => firestoreApi.crimeTrends.list(100), initialData: [], refetchInterval: 300000, staleTime: 60000 });
  const sourceTrends = storedTrends.length ? storedTrends : demoTrends;
  const southAfricanTrends = useMemo(() => sourceTrends.filter(isSouthAfricanTrend), [sourceTrends]);
  const categories = useMemo(() => ["all", ...new Set(southAfricanTrends.map((trend) => trend.category).filter(Boolean))], [southAfricanTrends]);
  const visibleTrends = useMemo(() => activeFilter === "all" ? southAfricanTrends : southAfricanTrends.filter((trend) => trend.category === activeFilter), [activeFilter, southAfricanTrends]);
  const mappedTrends = useMemo(() => visibleTrends.map(locate).filter(Boolean), [visibleTrends]);
  const unlocatedTrends = useMemo(() => visibleTrends.filter((trend) => !locate(trend)), [visibleTrends]);
  const nationalThreatMarkers = useMemo(() => {
    if (!unlocatedTrends.length) return [];
    const leadingTrend = [...unlocatedTrends].sort((first, second) => (severityWeight[second.severity] || 0) - (severityWeight[first.severity] || 0))[0];
    return PROVINCES.map(([name, coordinates]) => ({
      id: `national-signal-${name}`,
      title: `${leadingTrend.title} - national signal`,
      category: leadingTrend.category,
      severity: leadingTrend.severity || "medium",
      reported_count: 0,
      nationalSignals: unlocatedTrends.length,
      coordinates: [coordinates[0] + 0.18, coordinates[1] + 0.18],
      mapLabel: name,
      isNationalSignal: true,
      isApproximate: true,
    }));
  }, [unlocatedTrends]);
  const provinceCoverage = useMemo(() => PROVINCES.map(([name, coordinates]) => {
    const reports = mappedTrends.filter((trend) => trend.province === name).reduce((sum, trend) => sum + (Number(trend.reported_count) || 0), 0);
    return { name, coordinates, reports, nationalSignals: unlocatedTrends.length, severity: severityForProvince(reports, unlocatedTrends.length) };
  }), [mappedTrends, unlocatedTrends.length]);
  const viewportSpots = useMemo(() => mappedTrends.length ? [...mappedTrends, ...nationalThreatMarkers] : PROVINCES.map(([name, coordinates]) => ({ id: name, coordinates })), [mappedTrends, nationalThreatMarkers]);
  const viewportKey = useMemo(() => `${activeFilter}:${viewportSpots.map((spot) => spot.id).join(",")}`, [activeFilter, viewportSpots]);
  return <div className="mx-auto max-w-7xl space-y-5 p-4 md:space-y-6 md:p-8">
    <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}><h1 className="text-2xl font-bold font-heading md:text-3xl">Threat <span className="text-primary">Map</span></h1><p className="mt-1 text-sm text-muted-foreground">Location-aware crime intelligence across South Africa</p></motion.div>
    <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" aria-label="Filter threat map by category"><div className="flex w-max gap-2">{categories.map((category) => <Button key={category} size="sm" variant={activeFilter === category ? "default" : "outline"} onClick={() => { setActiveFilter(category); setSelectedSpot(null); }} aria-pressed={activeFilter === category} className="shrink-0 text-xs capitalize">{category.replace(/_/g, " ")}</Button>)}</div></div>
    {isError && <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">Live map data could not be loaded. Showing baseline intelligence.</div>}
    <div className="grid gap-4 lg:grid-cols-4 lg:gap-6"><motion.section initial={{ opacity: 0, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-xl border border-border bg-card lg:col-span-3"><MapContainer center={SOUTH_AFRICA_CENTER} zoom={5} zoomControl={false} scrollWheelZoom={false} preferCanvas className="h-[360px] w-full sm:h-[480px] lg:h-[560px]" aria-label="South Africa crime trend map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><MapViewport spots={viewportSpots} selectedSpot={selectedSpot} viewportKey={viewportKey} /><MapControls />
      {provinceCoverage.map((province) => { const color = province.severity === "critical" || province.severity === "high" ? "#b91c1c" : province.severity === "medium" ? "#ca8a04" : "#15803d"; return <CircleMarker key={province.name} center={province.coordinates} radius={Math.min(14, 6 + Math.sqrt(province.reports || 0) / 2)} pathOptions={{ color, fillColor: color, fillOpacity: province.reports ? 0.46 : 0.22, weight: selectedSpot?.id === `province-${province.name}` ? 4 : 2 }} eventHandlers={{ click: () => setSelectedSpot({ id: `province-${province.name}`, title: `${province.name} provincial monitoring`, mapLabel: province.name, category: "province", severity: province.severity, reported_count: province.reports, nationalSignals: province.nationalSignals, coordinates: province.coordinates }) }}><Popup><strong>{province.name}</strong><p>{province.reports} local reports</p><p>{province.nationalSignals} national signals monitored</p></Popup></CircleMarker>; })}
      {[...nationalThreatMarkers, ...mappedTrends].map((spot) => { const color = typeConfig[spot.category]?.color || "#0f766e"; const radius = spot.isNationalSignal ? 7 : Math.min(24, Math.max(8, Math.sqrt(Number(spot.reported_count) || 1) * 1.6)); return <CircleMarker key={spot.id} center={spot.coordinates} radius={radius} pathOptions={{ color, fillColor: color, fillOpacity: spot.isNationalSignal ? 0.72 : 0.56, weight: selectedSpot?.id === spot.id ? 4 : 2 }} eventHandlers={{ click: () => setSelectedSpot(spot) }}><Popup><strong>{spot.title}</strong><p>{spot.mapLabel}{spot.isNationalSignal ? " (province monitoring)" : spot.isApproximate ? " (approximate)" : ""}</p><p>{spot.isNationalSignal ? `${spot.nationalSignals} national signals monitored` : `${spot.reported_count || 0} reports`}</p></Popup></CircleMarker>; })}</MapContainer><div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-border/70 bg-card/90 px-3 py-2 text-[11px] text-muted-foreground shadow-lg backdrop-blur"><div className="flex items-center gap-1.5 font-medium text-foreground"><LocateFixed className="h-3.5 w-3.5 text-primary" /> South Africa monitoring</div><p className="mt-0.5">Select a marker for details</p></div><div className="flex items-start gap-1.5 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Each province shows an active national-threat signal when national intelligence is present. Larger markers are local, location-tagged reports.</div></motion.section>
      <aside className="space-y-4">{selectedSpot ? <section className="rounded-xl border border-primary/25 bg-card p-4"><div className="mb-3 flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-2">{(() => { const Icon = typeConfig[selectedSpot.category]?.icon || Activity; return <Icon className="h-5 w-5 shrink-0 text-primary" />; })()}<h2 className="truncate font-semibold">{selectedSpot.mapLabel}</h2></div><button type="button" aria-label="Clear selected marker" onClick={() => setSelectedSpot(null)} className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button></div><p className="text-sm font-medium">{selectedSpot.title}</p><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between gap-2"><span className="text-muted-foreground">Category</span><Badge variant="outline" className="text-[10px]">{selectedSpot.category?.replace(/_/g, " ")}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Severity</span><Badge className={cn("border text-[10px]", severityStyles[selectedSpot.severity] || severityStyles.medium)}>{selectedSpot.severity || "medium"}</Badge></div><div className="flex justify-between gap-2"><span className="text-muted-foreground">Local reports</span><span className="font-semibold">{selectedSpot.reported_count || 0}</span></div>{selectedSpot.nationalSignals !== undefined && <div className="flex justify-between gap-2"><span className="text-muted-foreground">National signals</span><span className="font-semibold">{selectedSpot.nationalSignals}</span></div>}</div></section> : <section className="rounded-xl border border-border bg-card p-5 text-center"><MapPin className="mx-auto mb-2 h-8 w-8 text-muted-foreground" /><p className="text-xs text-muted-foreground">Every South African province is monitored. Select a marker to inspect its current status.</p></section>}<section className="rounded-xl border border-border bg-card p-4"><h2 className="mb-3 text-sm font-semibold">South Africa coverage</h2><p className="text-2xl font-bold text-primary">9 provinces</p><p className="mt-1 text-xs text-muted-foreground">{isLoading ? "Loading intelligence..." : `${mappedTrends.length} local markers, ${unlocatedTrends.length} national signals`}</p><div className="mt-4 grid grid-cols-2 gap-2">{provinceCoverage.map((province) => <button type="button" key={`coverage-${province.name}`} onClick={() => setSelectedSpot({ id: `province-${province.name}`, title: `${province.name} provincial monitoring`, mapLabel: province.name, category: "province", severity: province.severity, reported_count: province.reports, nationalSignals: province.nationalSignals, coordinates: province.coordinates })} className="rounded-lg border border-border bg-secondary/40 px-2 py-2 text-left text-[10px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"><span className="block truncate">{province.name}</span><span className={cn("mt-1 block capitalize", severityStyles[province.severity]?.split(" ").find((style) => style.startsWith("text-")))}>{province.severity}</span></button>)}</div></section></aside>
    </div>
  </div>;
}

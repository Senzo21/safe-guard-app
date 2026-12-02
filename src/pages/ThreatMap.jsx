import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Pane, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Activity, AlertTriangle, BarChart3, CalendarDays, Check, ChevronDown, Clock3, Crosshair, MapPin, MapPinned, Minus, Plus, Radar, Search, Shield, ShieldAlert, X } from "lucide-react";
import { CRIME_CATEGORIES } from "@/api/firestore";
import useCrimeReports from "@/hooks/useCrimeReports";
import { getCrimeReportsErrorMessage } from "@/lib/firestore-errors";
import { cn } from "@/lib/utils";

const SOUTH_AFRICA_BOUNDS = L.latLngBounds([-34.9, 16.45], [-22.1, 32.9]);
const KNOWN_CITY_CENTERS = {
  bloemfontein: [-29.118, 26.229],
  "cape town": [-33.9249, 18.4241],
  durban: [-29.8587, 31.0218],
  gqeberha: [-33.9608, 25.6022],
  johannesburg: [-26.2041, 28.0473],
  kimberley: [-28.7282, 24.7499],
  mbombela: [-25.4753, 30.9694],
  pietermaritzburg: [-29.6006, 30.3794],
  polokwane: [-23.9045, 29.4689],
  pretoria: [-25.7479, 28.2293],
  rustenburg: [-25.66555, 27.24222],
};
const SEVERITY_COLORS = { Low: "#25d366", Medium: "#ffc326", High: "#ff9f0a", Critical: "#ff3939" };
const REPORT_STATUSES = ["Verified"];
const SEVERITY_RANK = { Low: 1, Medium: 2, High: 3, Critical: 4 };
const HEAT_SIZES = { Low: 132, Medium: 166, High: 198, Critical: 228 };
const validCoordinates = (report) => Number.isFinite(report.latitude) && report.latitude >= -35.3 && report.latitude <= -22 && Number.isFinite(report.longitude) && report.longitude >= 16 && report.longitude <= 33.5;
const mapCoordinates = (report) => {
  const knownCenter = KNOWN_CITY_CENTERS[String(report.city || "").trim().toLowerCase()];
  const coordinates = [report.latitude, report.longitude];
  if (!knownCenter) return coordinates;
  const closeToReportedCity = validCoordinates(report) && L.latLng(coordinates).distanceTo(L.latLng(knownCenter)) <= 45_000;
  return closeToReportedCity ? coordinates : knownCenter;
};
const reportForMap = (report) => {
  const [latitude, longitude] = mapCoordinates(report);
  return { ...report, latitude, longitude };
};
const dateOf = (value) => value?.toDate ? value.toDate() : value ? new Date(value) : null;
const ageHours = (report) => {
  const date = dateOf(report.createdAt);
  return date && !Number.isNaN(date.getTime()) ? (Date.now() - date.getTime()) / 3600000 : null;
};
const ageLabel = (report) => {
  const age = ageHours(report);
  if (age == null) return "Time unavailable";
  if (age < 1) return "Less than 1h ago";
  if (age < 24) return `${Math.floor(age)}h ago`;
  return `${Math.floor(age / 24)}d ago`;
};
const fullDateLabel = (value) => { const date = dateOf(value); return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : "Time unavailable"; };
const displayCategory = (value) => String(value || "Unknown incident").replace(/_/g, " ");

function MapActions() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let resizeFrame = 0;
    const handleResize = () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        const frameHeight = container.parentElement?.clientHeight || 0;
        if (frameHeight > 0 && Math.abs(container.clientHeight - frameHeight) > 1) {
          container.style.flex = `0 0 ${frameHeight}px`;
          container.style.height = `${frameHeight}px`;
        }
        map.invalidateSize({ pan: false });
      });
    };
    const timer = window.setTimeout(handleResize, 80);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(handleResize);
    observer?.observe(container);
    if (container.parentElement) observer?.observe(container.parentElement);
    window.addEventListener("resize", handleResize);
    return () => { window.clearTimeout(timer); window.cancelAnimationFrame(resizeFrame); observer?.disconnect(); window.removeEventListener("resize", handleResize); };
  }, [map]);
  const stopMapEvent = (event) => { event.preventDefault(); event.stopPropagation(); };
  return <div onMouseDown={stopMapEvent} onDoubleClick={stopMapEvent} className="threat-map-actions absolute bottom-4 right-3 z-[500] flex flex-col overflow-hidden rounded-lg shadow-lg">
    <button type="button" aria-label="Zoom in" onClick={(event) => { stopMapEvent(event); map.zoomIn(); }} className="grid h-9 w-9 place-items-center border-b border-border hover:bg-secondary"><Plus size={17}/></button>
    <button type="button" aria-label="Zoom out" onClick={(event) => { stopMapEvent(event); map.zoomOut(); }} className="grid h-9 w-9 place-items-center border-b border-border hover:bg-secondary"><Minus size={17}/></button>
    <button type="button" aria-label="Reset map view to South Africa" onClick={(event) => { stopMapEvent(event); map.fitBounds(SOUTH_AFRICA_BOUNDS, { padding: [18, 18] }); }} className="grid h-9 w-9 place-items-center hover:bg-secondary"><Crosshair size={16}/></button>
  </div>;
}

function FocusSelected({ report }) {
  const map = useMap();
  useEffect(() => {
    if (report) map.flyTo([report.latitude, report.longitude], Math.max(map.getZoom(), 8), { duration: 0.45 });
  }, [map, report?.id]);
  return null;
}

function FitToReports({ reports, mode, focusReport }) {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
      if (reports.length === 0) {
        map.fitBounds(SOUTH_AFRICA_BOUNDS, { padding: [18, 18], animate: true });
        return;
      }
      // A regional extent makes incident data hard to read. Start at street
      // level around one report; selecting another item in the feed switches
      // the map and the detail panel to that incident.
      const latest = focusReport || [...reports].sort((a, b) => (ageHours(a) ?? Infinity) - (ageHours(b) ?? Infinity))[0];
      map.flyTo([latest.latitude, latest.longitude], 13, { duration: 0.5 });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [map, reports, mode, focusReport]);
  return null;
}

const createHeatIcon = (report) => {
  const size = HEAT_SIZES[report.severity] || HEAT_SIZES.Medium;
  const icon = L.divIcon({
    className: "hotspot-heat-icon",
    html: `<span class="hotspot-heat-blob hotspot-heat-${String(report.severity || "medium").toLowerCase()}" style="--heat-size:${size}px"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  return icon;
};

function IncidentLayers({ reports, selectedId, onSelect, mode }) {
  const map = useMap();
  const [viewRevision, setViewRevision] = useState(0);
  useEffect(() => {
    const updateView = () => setViewRevision((revision) => revision + 1);
    map.on("zoomend moveend resize", updateView);
    return () => map.off("zoomend moveend resize", updateView);
  }, [map]);

  const displayGroups = useMemo(() => {
    const points = reports.map((report) => ({ report, point: map.latLngToContainerPoint([report.latitude, report.longitude]) }));
    const radius = 48;
    const radiusSquared = radius * radius;
    const parents = points.map((_, index) => index);
    const find = (index) => {
      while (parents[index] !== index) {
        parents[index] = parents[parents[index]];
        index = parents[index];
      }
      return index;
    };
    const join = (first, second) => {
      const firstRoot = find(first);
      const secondRoot = find(second);
      if (firstRoot !== secondRoot) parents[secondRoot] = firstRoot;
    };
    const cells = new Map();
    points.forEach(({ point }, index) => {
      const cellX = Math.floor(point.x / radius);
      const cellY = Math.floor(point.y / radius);
      for (let x = cellX - 1; x <= cellX + 1; x += 1) {
        for (let y = cellY - 1; y <= cellY + 1; y += 1) {
          for (const nearbyIndex of cells.get(`${x}:${y}`) || []) {
            const other = points[nearbyIndex].point;
            const dx = point.x - other.x;
            const dy = point.y - other.y;
            if (dx * dx + dy * dy <= radiusSquared) join(index, nearbyIndex);
          }
        }
      }
      const key = `${cellX}:${cellY}`;
      cells.set(key, [...(cells.get(key) || []), index]);
    });

    const grouped = new Map();
    points.forEach((item, index) => {
      const root = find(index);
      grouped.set(root, [...(grouped.get(root) || []), item.report]);
    });
    return [...grouped.values()].map((items) => {
      const severity = items.reduce((highest, report) => (SEVERITY_RANK[report.severity] || 0) > (SEVERITY_RANK[highest] || 0) ? report.severity : highest, "Low");
      const latitude = items.reduce((sum, report) => sum + report.latitude, 0) / items.length;
      const longitude = items.reduce((sum, report) => sum + report.longitude, 0) / items.length;
      if (items.length === 1) return { type: "incident", report: items[0] };
      const statusCounts = items.reduce((counts, report) => ({ ...counts, [report.verificationStatus]: (counts[report.verificationStatus] || 0) + 1 }), {});
      const bounds = L.latLngBounds(items.map((report) => [report.latitude, report.longitude]));
      return { type: "cluster", items, severity, latitude, longitude, statusCounts, bounds };
    });
  }, [map, reports, viewRevision]);

  const openCluster = (cluster) => {
    const bounds = cluster.bounds;
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
      map.setView(bounds.getCenter(), Math.min(map.getZoom() + 2, 18));
      return;
    }
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16, animate: true });
  };

  return <>
    {mode === "operations" && reports.map((report) => {
      const color = SEVERITY_COLORS[report.severity] || SEVERITY_COLORS.Medium;
      return <CircleMarker key={`operations-halo-${report.id}`} center={[report.latitude, report.longitude]} radius={24} interactive={false} pathOptions={{ className: "threat-ops-halo", color, fillColor: color, fillOpacity: 0.24, weight: 0 }} />;
    })}
    {mode === "hotspots" && <Pane name="hotspot-heat-layer" style={{ zIndex: 350 }}>
      {reports.filter((report) => report.verificationStatus === "Verified").map((report) => <Marker key={`heat-${report.id}`} position={[report.latitude, report.longitude]} icon={createHeatIcon(report)} pane="hotspot-heat-layer" eventHandlers={{ click: () => onSelect(report) }} />)}
    </Pane>}
    {mode === "standard" && reports.filter((report) => report.verificationStatus === "Verified").map((report) => {
      const color = SEVERITY_COLORS[report.severity] || SEVERITY_COLORS.Medium;
      const severityRadius = { Low: 21, Medium: 27, High: 34, Critical: 42 }[report.severity] || 27;
      return <CircleMarker key={`density-${report.id}`} center={[report.latitude, report.longitude]} radius={severityRadius} interactive={false} pathOptions={{ className: `threat-heat threat-heat-${report.severity.toLowerCase()}`, color, fillColor: color, fillOpacity: 0.34, weight: 0 }} />;
    })}
    {mode !== "hotspots" && displayGroups.map((group) => {
      if (group.type === "incident") {
        const { report } = group;
        const color = SEVERITY_COLORS[report.severity] || SEVERITY_COLORS.Medium;
        const isRejected = report.verificationStatus === "Rejected";
        const markerColor = isRejected ? "#707b8d" : report.verificationStatus === "Pending" ? "#ffd166" : "#f8fbff";
        return <CircleMarker key={report.id} center={[report.latitude, report.longitude]} radius={selectedId === report.id ? 12 : 8} pathOptions={{ className: "threat-marker", color: markerColor, fillColor: color, fillOpacity: report.verificationStatus === "Verified" ? 0.98 : report.verificationStatus === "Pending" ? 0.78 : 0.42, weight: 2, dashArray: isRejected ? "3 4" : undefined }} eventHandlers={{ click: () => onSelect(report) }}>
          <Tooltip direction="top" offset={[0, -8]}>{report.category} · {report.severity} · {report.verificationStatus}</Tooltip>
        </CircleMarker>;
      }
      const icon = L.divIcon({ className: `crime-cluster-icon crime-cluster-${group.severity.toLowerCase()}`, html: `<span>${group.items.length}</span>`, iconSize: [46, 46], iconAnchor: [23, 23] });
      const statusSummary = REPORT_STATUSES.filter((status) => group.statusCounts[status]).map((status) => `${group.statusCounts[status]} ${status.toLowerCase()}`).join(" · ");
      return <Marker key={`cluster-${group.items.map((item) => item.id).sort().join("-")}`} position={[group.latitude, group.longitude]} icon={icon} eventHandlers={{ click: () => openCluster(group) }}>
        <Tooltip direction="top" offset={[0, -18]}>{group.items.length} nearby reports · {statusSummary} · Click to zoom</Tooltip>
      </Marker>;
    })}
  </>;
}

export default function ThreatMap() {
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("operations");
  const [severity, setSeverity] = useState("all");
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("all");
  const [city, setCity] = useState("all");
  const [period, setPeriod] = useState("720");
  const [category, setCategory] = useState("all");
  const { reports, isLoading, error } = useCrimeReports();

  const positionedReports = useMemo(() => reports.map(reportForMap), [reports]);
  const cities = useMemo(() => [...new Set(positionedReports.filter((report) => {
    const age = ageHours(report);
    return validCoordinates(report)
      && REPORT_STATUSES.includes(report.verificationStatus)
      && (province === "all" || report.province === province)
      && (category === "all" || report.category === category)
      && (period === "all" || (age != null && age >= 0 && age <= Number(period)));
  }).map((report) => report.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [positionedReports, province, category, period]);

  const filtered = useMemo(() => positionedReports.filter((report) => {
    const age = ageHours(report);
    const query = search.trim().toLowerCase();
    return validCoordinates(report)
      && REPORT_STATUSES.includes(report.verificationStatus)
      && (province === "all" || report.province === province)
      && (city === "all" || report.city === city)
      && (category === "all" || report.category === category)
      && (severity === "all" || report.severity === severity)
      && (period === "all" || (age != null && age >= 0 && age <= Number(period)))
      && (!query || `${report.category} ${report.province} ${report.city}`.toLowerCase().includes(query));
  }), [positionedReports, province, city, category, period, search, severity]);

  const recent = [...filtered].sort((a, b) => (ageHours(a) ?? Infinity) - (ageHours(b) ?? Infinity)).slice(0, 5);
  const latestIncident = recent[0] || null;
  const active = filtered.find((report) => report.id === selected?.id) || latestIncident || filtered[0] || null;
  const verifiedReports = filtered.filter((report) => report.verificationStatus === "Verified");
  const highRiskCount = verifiedReports.filter((report) => ["High", "Critical"].includes(report.severity)).length;
  const cityCount = new Set(filtered.map((report) => report.city)).size;
  const activeCityReports = active ? verifiedReports.filter((report) => report.city?.toLowerCase() === active.city?.toLowerCase() && report.province === active.province) : [];
  const activeCityCategories = CRIME_CATEGORIES.map((name) => ({ name, count: activeCityReports.filter((report) => report.category === name).length })).filter((item) => item.count).sort((a, b) => b.count - a.count);
  const activeCityRecent = [...activeCityReports].sort((a, b) => (ageHours(a) ?? Infinity) - (ageHours(b) ?? Infinity)).slice(0, 4);
  const activeCityRiskCount = activeCityReports.filter((report) => ["High", "Critical"].includes(report.severity)).length;
  const last24HourCount = verifiedReports.filter((report) => { const age = ageHours(report); return age != null && age >= 0 && age <= 24; }).length;
  const invalidLocationCount = positionedReports.filter((report) => !validCoordinates(report) || !SOUTH_AFRICA_BOUNDS.contains(mapCoordinates(report))).length;
  const focusReport = filtered.find((report) => report.id === selected?.id) || latestIncident;

  const activity = Array.from({ length: 24 }, (_, index) => verifiedReports.filter((report) => {
    const age = ageHours(report);
    return age != null && Math.floor(age) === 23 - index;
  }).length);
  const activityMaximum = Math.max(1, ...activity);
  const activityPoints = activity.map((count, index) => `${index * (720 / 23)},${108 - (count / activityMaximum) * 84}`);
  const categoryFrequencies = CRIME_CATEGORIES.map((name) => ({ name, count: verifiedReports.filter((report) => report.category === name).length })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 6);
  const highestFrequency = Math.max(1, ...categoryFrequencies.map((item) => item.count));
  const tileUrl = mode === "standard"
    ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
    : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  return <div className={cn("threat-dashboard mx-auto max-w-[1600px] space-y-4 p-3 md:p-5", `mode-${mode}`)}>
    <header className="threat-page-heading">
      <div><p className="threat-eyebrow"><span className="threat-live-dot"/>{error ? "Connection issue" : isLoading ? "Connecting to live reports" : "Verified community intelligence"}</p><h1>Threat <span>Map</span></h1><p className="threat-page-subtitle">Explore verified physical crime reports across South Africa. Filters, incident context and map layers update together.</p></div>
      <div className="threat-page-period"><span>Selected period</span><strong>{period === "all" ? "All available history" : period === "24" ? "Last 24 hours" : period === "168" ? "Last 7 days" : "Last 30 days"}</strong><small>{filtered.length} matching reports</small></div>
    </header>
    <div className="grid gap-2 xl:grid-cols-[minmax(180px,1fr)_minmax(155px,.8fr)_minmax(160px,.85fr)_minmax(135px,.7fr)_minmax(165px,.8fr)]">
      <label className="threat-control flex min-w-0 items-center gap-2 px-3"><Search size={18}/><input aria-label="Search crime reports" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search location or crime..."/></label>
      <label className="threat-control flex items-center gap-2 px-3"><CalendarDays size={18}/><select aria-label="Time range" value={period} onChange={(event) => { setPeriod(event.target.value); setCity("all"); }}><option value="24">Last 24 hours</option><option value="168">Last 7 days</option><option value="720">Last 30 days</option><option value="all">All history</option></select><ChevronDown size={15}/></label>
      <label className="threat-control flex items-center gap-2 px-3"><MapPin size={18}/><select aria-label="Province" value={province} onChange={(event) => { setProvince(event.target.value); setCity("all"); }}><option value="all">All Provinces</option>{["Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo", "Mpumalanga", "North West", "Northern Cape", "Western Cape"].map((name) => <option key={name} value={name}>{name}</option>)}</select><ChevronDown size={15}/></label>
      <label className="threat-control flex items-center gap-2 px-3"><MapPin size={18}/><select aria-label="City" value={city} onChange={(event) => setCity(event.target.value)}><option value="all">All Cities</option>{cities.map((name) => <option key={name} value={name}>{name}</option>)}</select><ChevronDown size={15}/></label>
      <label className="threat-control flex items-center gap-2 px-3"><Shield size={18}/><select aria-label="Crime category" value={category} onChange={(event) => { setCategory(event.target.value); setCity("all"); }}><option value="all">All Categories</option>{CRIME_CATEGORIES.map((value) => <option key={value} value={value}>{value.replace(/_/g, " ")}</option>)}</select><ChevronDown size={15}/></label>
    </div>
    <section className="threat-mode-switch" aria-label="Threat map display mode">
      <div className="threat-mode-heading"><div><h2>Map mode</h2><p>{mode === "standard" ? "Explore verified incidents on the satellite map." : mode === "hotspots" ? "See incident density and frequency at a glance." : "Review incidents on a street map with severity filters."}</p></div>
        <div className="threat-mode-options">
          {[{ id: "standard", label: "Standard", Icon: MapPinned }, { id: "hotspots", label: "Hotspot analytics", Icon: Radar }, { id: "operations", label: "Operations", Icon: Activity }].map(({ id, label, Icon }) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}><Icon size={16}/><span>{label}</span></button>)}
        </div>
      </div>
      {mode === "operations" && <div className="threat-severity-filters" aria-label="Filter incidents by severity">{["all", "Low", "Medium", "High", "Critical"].map((value) => <button type="button" key={value} aria-pressed={severity === value} onClick={() => setSeverity(value)}>{value === "all" ? "All severity levels" : value}</button>)}</div>}
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">Physical crime reports only</span><span className="text-xs text-muted-foreground">{isLoading ? "Connecting to live reports…" : `${filtered.length} reports shown · ${verifiedReports.length} verified`}{filtered.length > 1 && " · Select a feed item to focus that incident"}</span></div>
    {error && <p role="alert" className="text-sm text-amber-300">{getCrimeReportsErrorMessage(error)}</p>}
    {invalidLocationCount > 0 && <p role="status" className="text-xs text-amber-300">{invalidLocationCount} report(s) with missing or out-of-range coordinates are excluded from the map and statistics.</p>}

    <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">{[[ShieldAlert, verifiedReports.length, "Verified incidents", "cyan"], [AlertTriangle, highRiskCount, "High / critical", "red"], [MapPin, cityCount, "Cities represented", "amber"], [Activity, last24HourCount, "Reported in last 24h", "green"]].map(([Icon, value, title, color]) => <div key={title} className={`threat-stat ${color}`}><span className="threat-stat-icon"><Icon size={23}/></span><div><strong>{isLoading || error ? "—" : value}</strong><span>{title}</span></div></div>)}</div>

    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_290px]">
      <section className="relative flex min-h-[490px] flex-col overflow-hidden rounded-xl border border-border shadow-xl">
        <MapContainer bounds={SOUTH_AFRICA_BOUNDS} maxBounds={SOUTH_AFRICA_BOUNDS} maxBoundsViscosity={1} minZoom={4.5} maxZoom={16} zoomControl={false} scrollWheelZoom className="threat-leaflet min-h-[490px] w-full flex-1" aria-label="Physical crime reports in South Africa">
          {mode !== "standard" && <TileLayer attribution="Esri, HERE, Garmin, FAO, NOAA, USGS" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}" keepBuffer={3}/>}
          <TileLayer key={mode} attribution={mode === "standard" ? "Esri, Maxar, Earthstar Geographics" : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'} url={tileUrl}/>
          {mode === "standard" && <TileLayer attribution='Esri Reference Layer' url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" opacity={0.9}/>}
          <FocusSelected report={selected && filtered.some((report) => report.id === selected.id) ? selected : null}/>
          <FitToReports reports={filtered} mode={mode} focusReport={selected ? focusReport : null}/>
          <IncidentLayers reports={filtered} selectedId={selected?.id} onSelect={setSelected} mode={mode}/>
          <MapActions/>
        </MapContainer>
        <div className="threat-legend"><strong>{mode === "hotspots" ? "Incident heat · severity" : mode === "operations" ? "Severity key" : "Map key"}</strong><hr/>{mode === "hotspots" ? <><div className="heat-legend-bar"/><div className="heat-legend-labels"><span>Low · green</span><span>Medium · yellow</span><span>High · red</span></div></> : <><div><i className="dot red"/>Critical severity</div><div><i className="dot amber"/>High / Medium</div><div><i className="dot green"/>Low severity</div></>}<hr/><div className="text-[10px] text-muted-foreground">Verified reports · approximate locations</div></div>
        {!isLoading && !error && filtered.length === 0 && <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[400] mx-auto w-fit -translate-y-1/2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-card-foreground">{reports.length ? "No crime reports match these filters." : "No crime reports available yet."}</div>}
      </section>

      <aside className="threat-detail rounded-xl border border-border p-4">
        <header className="flex items-center justify-between border-b border-border pb-3"><div><p className="threat-panel-kicker">Selected intelligence</p><h2 className="mt-1 flex items-center gap-2 text-lg font-bold"><ShieldAlert className="text-red-500"/>Incident context</h2></div>{selected && <button type="button" aria-label="Clear selected incident" onClick={() => setSelected(null)}><X size={19}/></button>}</header>
        {active ? <div className="mt-4 space-y-4">
          <section className="threat-selected-incident"><div className="flex items-start justify-between gap-3"><div><span className={`risk-pill ${active.severity.toLowerCase()}`}>{active.severity} severity</span><h3 className="mt-3 text-xl font-bold capitalize">{displayCategory(active.category)}</h3></div><span className="threat-verified-badge"><Check size={14}/>Verified</span></div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{active.description || "Verified physical crime report. Public map data shows the category, severity, time and approximate location; the reporter’s narrative is not included in this map view."}</p>
            <div className="threat-incident-facts"><div><MapPin size={16}/><span><b>{active.city}</b><small>{active.province}, South Africa</small></span></div><div><Clock3 size={16}/><span><b>{ageLabel(active)}</b><small>{fullDateLabel(active.createdAt)}</small></span></div></div>
            <p className="threat-coordinate-note">Approximate map point · {Number(active.latitude).toFixed(1)}, {Number(active.longitude).toFixed(1)}</p>
          </section>

          <section className="threat-context-card"><div className="flex items-start justify-between gap-2"><div><p className="threat-panel-kicker">Area activity</p><h3>{active.city} overview</h3></div><span className="threat-period-tag">{period === "24" ? "24h" : period === "168" ? "7d" : period === "720" ? "30d" : "All time"}</span></div>
            <div className="threat-context-metrics"><div><strong>{activeCityReports.length}</strong><span>reports match filters</span></div><div><strong>{activeCityRiskCount}</strong><span>high / critical</span></div><div><strong>{activeCityCategories[0] ? displayCategory(activeCityCategories[0].name) : "—"}</strong><span>top category</span></div></div>
            <div className="threat-severity-breakdown"><p className="threat-panel-kicker">Severity profile · selected area</p>{activeCityReports.length ? ["Critical", "High", "Medium", "Low"].map((level) => { const count = activeCityReports.filter((report) => report.severity === level).length; return <div className="threat-severity-line" key={level}><span>{level}</span><div><i className={`severity-fill ${level.toLowerCase()}`} style={{ width: `${Math.max(count ? 7 : 0, (count / Math.max(1, activeCityReports.length)) * 100)}%` }}/></div><b>{count}</b></div>; }) : <p className="mt-2 text-xs text-muted-foreground">No reports in this location match the current filters.</p>}</div>
          </section>

          {activeCityRecent.length > 1 && <section><p className="threat-panel-kicker mb-2">Related incidents · {active.city}</p><div className="threat-related-list">{activeCityRecent.filter((report) => report.id !== active.id).slice(0, 3).map((report) => <button type="button" key={report.id} onClick={() => setSelected(report)}><span className={`related-severity ${report.severity.toLowerCase()}`}/><span><b className="capitalize">{displayCategory(report.category)}</b><small>{ageLabel(report)} · {report.severity}</small></span><MapPin size={14}/></button>)}</div></section>}
        </div> : <div className="threat-empty-context"><span><MapPinned size={24}/></span><h3>{isLoading ? "Loading area intelligence" : "No incident selected"}</h3><p>{isLoading ? "Verified reports and map context are being synchronized." : error ? getCrimeReportsErrorMessage(error) : "Adjust the filters or choose a verified incident from the feed to see its location, severity and area context."}</p></div>}
      </aside>
    </div>

    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section className="threat-bottom rounded-xl border border-border"><header><h2>☷ &nbsp;Live Incident Feed</h2><span>{isLoading || error ? "—" : `${filtered.length} reports`}</span></header>{recent.length ? recent.map((report) => <button type="button" className="threat-row" key={report.id} onClick={() => setSelected(report)}><span className="text-primary"><AlertTriangle size={18}/></span><span className="min-w-0 flex-1 truncate text-left capitalize">{report.category} – {report.city}, {report.province}</span><time>{ageLabel(report)}</time><b className={`risk-pill ${report.severity.toLowerCase()}`}>{report.severity}</b></button>) : <p className="p-4 text-sm text-muted-foreground">{isLoading ? "Loading reports…" : error ? "Crime reports are unavailable." : reports.length ? "No incidents match these filters." : "No crime reports available yet."}</p>}</section>
      <section className="threat-bottom rounded-xl border border-border"><header><h2>{mode === "hotspots" ? <><BarChart3 className="mr-2 inline" size={18}/>Incident Frequency</> : "▥ 24h Activity"}</h2><span>Verified crime reports</span></header>{mode === "hotspots" ? <div className="threat-frequency-chart">{categoryFrequencies.length ? categoryFrequencies.map(({ name, count }) => <div className="threat-frequency-item" key={name}><span>{name}</span><div><i style={{ width: `${Math.max(8, (count / highestFrequency) * 100)}%` }}/></div><b>{count}</b></div>) : <p className="text-sm text-muted-foreground">No verified incidents match these filters.</p>}</div> : <><div className="activity-line"><svg viewBox="0 0 720 120" preserveAspectRatio="none" role="img" aria-label="Verified crime reports by hour"><defs><linearGradient id="activityFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#15c8e8" stopOpacity=".35"/><stop offset="100%" stopColor="#15c8e8" stopOpacity=".02"/></linearGradient></defs>{[20,55,90].map((y) => <line key={y} x1="0" x2="720" y1={y} y2={y} stroke="hsl(var(--border))"/>)}<polygon points={`0,120 ${activityPoints.join(" ")} 720,120`} fill="url(#activityFill)"/><polyline points={activityPoints.join(" ")} fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>{activityPoints.map((point, index) => { const [x, y] = point.split(","); return <circle key={index} cx={x} cy={y} r="3.5" fill="hsl(var(--primary))"/>; })}</svg></div><div className="chart-hours"><span>24h ago</span><span>18h</span><span>12h</span><span>6h</span><span>Now</span></div></>}</section>
    </div>
  </div>;
}

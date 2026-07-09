import { useState } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  MapPin, AlertTriangle, ShieldAlert, Zap, Bug, Eye, 
  Layers, Info
} from "lucide-react";
import { cn } from "@/lib/utils";

// Simulated hotspot data (in real app, this would come from the database)
const hotspots = [
  { id: 1, name: "Johannesburg CBD", lat: -26.2041, lng: 28.0473, type: "hijacking", severity: "critical", incidents: 156 },
  { id: 2, name: "Sandton", lat: -26.1076, lng: 28.0567, type: "scam", severity: "high", incidents: 89 },
  { id: 3, name: "Cape Town CBD", lat: -33.9249, lng: 18.4241, type: "robbery", severity: "high", incidents: 124 },
  { id: 4, name: "Durban Beachfront", lat: -29.8587, lng: 31.0218, type: "scam", severity: "medium", incidents: 67 },
  { id: 5, name: "Pretoria East", lat: -25.7479, lng: 28.2293, type: "hijacking", severity: "high", incidents: 98 },
  { id: 6, name: "Soweto", lat: -26.2485, lng: 27.8540, type: "robbery", severity: "critical", incidents: 178 },
  { id: 7, name: "Polokwane", lat: -23.9045, lng: 29.4689, type: "human_trafficking", severity: "medium", incidents: 34 },
  { id: 8, name: "Bloemfontein", lat: -29.0852, lng: 26.1596, type: "cyber_attack", severity: "low", incidents: 23 },
  { id: 9, name: "Port Elizabeth", lat: -33.9608, lng: 25.6022, type: "phishing", severity: "medium", incidents: 45 },
  { id: 10, name: "East London", lat: -33.0153, lng: 27.9116, type: "scam", severity: "high", incidents: 72 },
  { id: 11, name: "Rustenburg", lat: -25.6715, lng: 27.2426, type: "hijacking", severity: "high", incidents: 85 },
  { id: 12, name: "Nelspruit", lat: -25.4753, lng: 30.9694, type: "human_trafficking", severity: "critical", incidents: 56 },
];

const typeConfig = {
  hijacking: { icon: Zap, color: "text-destructive", bg: "bg-destructive/20" },
  scam: { icon: ShieldAlert, color: "text-warning", bg: "bg-warning/20" },
  robbery: { icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/20" },
  human_trafficking: { icon: Eye, color: "text-accent", bg: "bg-accent/20" },
  cyber_attack: { icon: Bug, color: "text-primary", bg: "bg-primary/20" },
  phishing: { icon: ShieldAlert, color: "text-warning", bg: "bg-warning/20" },
};

const severitySize = {
  low: "w-3 h-3",
  medium: "w-4 h-4",
  high: "w-5 h-5",
  critical: "w-6 h-6",
};

export default function ThreatMap() {
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  const filteredSpots = activeFilter === "all" ? hotspots : hotspots.filter(h => h.type === activeFilter);

  // Position hotspots on a relative map visualization
  const getPosition = (spot) => {
    // Map South African coordinates to relative positions
    const minLat = -34.5, maxLat = -22.5;
    const minLng = 16.0, maxLng = 33.0;
    const x = ((spot.lng - minLng) / (maxLng - minLng)) * 85 + 5;
    const y = ((spot.lat - minLat) / (maxLat - minLat)) * 85 + 5;
    return { x: `${x}%`, y: `${100 - y}%` };
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl md:text-3xl font-bold font-heading">
          Threat <span className="text-primary">Map</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Interactive crime hotspot visualization across the region
        </p>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {["all", "hijacking", "scam", "robbery", "human_trafficking", "cyber_attack"].map((f) => (
          <Button
            key={f}
            size="sm"
            variant={activeFilter === f ? "default" : "outline"}
            onClick={() => setActiveFilter(f)}
            className={cn("text-xs capitalize", activeFilter === f && "bg-primary")}
          >
            {f.replace(/_/g, " ")}
          </Button>
        ))}
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Map Visualization */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-3 rounded-xl border border-border bg-card overflow-hidden relative"
          style={{ minHeight: "500px" }}
        >
          {/* Grid background */}
          <div className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: "radial-gradient(circle, hsl(195, 100%, 50%) 1px, transparent 1px)",
              backgroundSize: "24px 24px"
            }}
          />

          {/* Country outline hint */}
          <div className="absolute inset-0 flex items-center justify-center opacity-5">
            <MapPin className="w-64 h-64" />
          </div>

          {/* Hotspot dots */}
          {filteredSpots.map((spot) => {
            const pos = getPosition(spot);
            const config = typeConfig[spot.type] || typeConfig.scam;
            const Icon = config.icon;
            const isSelected = selectedSpot?.id === spot.id;

            return (
              <motion.button
                key={spot.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: spot.id * 0.05, type: "spring" }}
                onClick={() => setSelectedSpot(isSelected ? null : spot)}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
                style={{ left: pos.x, top: pos.y }}
              >
                {/* Pulse ring */}
                {spot.severity === "critical" && (
                  <div className={cn("absolute inset-0 rounded-full animate-ping", config.bg)} />
                )}
                <div className={cn(
                  "relative rounded-full flex items-center justify-center transition-all duration-300",
                  config.bg,
                  severitySize[spot.severity],
                  isSelected && "ring-2 ring-primary scale-150"
                )}>
                  <div className={cn("w-1.5 h-1.5 rounded-full", config.color.replace("text-", "bg-"))} />
                </div>

                {/* Tooltip on hover */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10">
                  <div className="glass rounded-lg px-3 py-2 text-xs whitespace-nowrap">
                    <p className="font-medium">{spot.name}</p>
                    <p className="text-muted-foreground">{spot.incidents} incidents</p>
                  </div>
                </div>
              </motion.button>
            );
          })}

          {/* Map Attribution */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1 text-[10px] text-muted-foreground">
            <Layers className="w-3 h-3" /> Crime Hotspot Visualization
          </div>
        </motion.div>

        {/* Sidebar Stats */}
        <div className="space-y-4">
          {/* Selected spot detail */}
          {selectedSpot ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                {(() => {
                  const cfg = typeConfig[selectedSpot.type] || typeConfig.scam;
                  const SpotIcon = cfg.icon;
                  return <SpotIcon className={cn("w-5 h-5", cfg.color)} />;
                })()}
                <h3 className="font-semibold">{selectedSpot.name}</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <Badge variant="outline" className="text-[10px]">
                    {selectedSpot.type.replace(/_/g, " ")}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Severity</span>
                  <Badge className={cn("text-[10px]",
                    selectedSpot.severity === "critical" ? "bg-destructive/20 text-destructive" :
                    selectedSpot.severity === "high" ? "bg-destructive/10 text-destructive" :
                    selectedSpot.severity === "medium" ? "bg-warning/10 text-warning" :
                    "bg-success/10 text-success"
                  )}>
                    {selectedSpot.severity}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Incidents</span>
                  <span className="font-semibold">{selectedSpot.incidents}</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <Info className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">Click a hotspot to view details</p>
            </div>
          )}

          {/* Top Hotspots */}
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Top Crime Areas</h3>
            <div className="space-y-2">
              {hotspots
                .sort((a, b) => b.incidents - a.incidents)
                .slice(0, 6)
                .map((spot, i) => (
                  <div key={spot.id} className="flex items-center gap-2 text-xs">
                    <span className="w-4 text-muted-foreground">{i + 1}.</span>
                    <span className="flex-1 truncate">{spot.name}</span>
                    <span className="font-mono font-medium">{spot.incidents}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Legend */}
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Legend</h3>
            <div className="space-y-2">
              {Object.entries(typeConfig).map(([type, cfg]) => {
                const LegendIcon = cfg.icon;
                return (
                  <div key={type} className="flex items-center gap-2 text-xs">
                    <LegendIcon className={cn("w-3.5 h-3.5", cfg.color)} />
                    <span className="capitalize text-muted-foreground">{type.replace(/_/g, " ")}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
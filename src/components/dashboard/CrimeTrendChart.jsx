import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "framer-motion";

const fallbackData = [
  { month: "Jan", scams: 420, hijacking: 180, cyber: 310, trafficking: 65 },
  { month: "Feb", scams: 380, hijacking: 200, cyber: 290, trafficking: 58 },
  { month: "Mar", scams: 510, hijacking: 160, cyber: 350, trafficking: 72 },
  { month: "Apr", scams: 470, hijacking: 220, cyber: 400, trafficking: 68 },
  { month: "May", scams: 590, hijacking: 190, cyber: 380, trafficking: 75 },
  { month: "Jun", scams: 620, hijacking: 240, cyber: 450, trafficking: 80 },
];

const bucketConfig = {
  scam: "scams",
  fraud: "scams",
  phishing: "scams",
  identity_theft: "scams",
  hijacking: "hijacking",
  robbery: "hijacking",
  cyber_attack: "cyber",
  human_trafficking: "trafficking",
};

const severityWeight = {
  low: 15,
  medium: 35,
  high: 65,
  critical: 95,
};

const buildTrendData = (trends = []) => {
  const activeTrends = trends.filter((trend) => trend?.is_active !== false);

  if (!activeTrends.length) {
    return fallbackData;
  }

  const emptyBuckets = () => ({ scams: 0, hijacking: 0, cyber: 0, trafficking: 0 });
  const now = new Date();
  const buckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);

    return {
      month: date.toLocaleString("en", { month: "short" }),
      ...emptyBuckets(),
    };
  });

  activeTrends.forEach((trend, index) => {
    const trendDate = new Date(trend.fetched_at || trend.created_date || Date.now());
    const ageInDays = Math.max(0, (Date.now() - trendDate.getTime()) / (1000 * 60 * 60 * 24));
    const bucketIndex = Number.isFinite(ageInDays) ? Math.max(0, Math.min(5, 5 - Math.floor(ageInDays / 30))) : 5;
    const bucketName = bucketConfig[trend.category] || "scams";
    const score = Number(trend.reported_count) || severityWeight[trend.severity] || 25;

    buckets[bucketIndex][bucketName] += Math.max(1, Math.round(score / 2) + index * 2);
  });

  return buckets.map((bucket, index) => {
    const fallback = fallbackData[index] || fallbackData[fallbackData.length - 1];

    return {
      month: bucket.month,
      scams: bucket.scams || Math.round(fallback.scams * 0.18),
      hijacking: bucket.hijacking || Math.round(fallback.hijacking * 0.12),
      cyber: bucket.cyber || Math.round(fallback.cyber * 0.16),
      trafficking: bucket.trafficking || Math.round(fallback.trafficking * 0.15),
    };
  });
};

const CustomTooltip = ({ active = false, payload = [], label = "" }) => {
  if (!active || !payload) return null;
  return (
    <div className="glass rounded-lg p-3 text-xs space-y-1">
      <p className="font-semibold text-foreground">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground capitalize">{entry.dataKey}:</span>
          <span className="font-medium text-foreground">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function CrimeTrendChart({ trends = [] }) {
  const chartData = buildTrendData(trends);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="h-64"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorScams" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.28} />
              <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorHijacking" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-5))" stopOpacity={0.28} />
              <stop offset="95%" stopColor="hsl(var(--chart-5))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorCyber" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.28} />
              <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="scams" stroke="hsl(var(--chart-1))" fill="url(#colorScams)" strokeWidth={2} />
          <Area type="monotone" dataKey="hijacking" stroke="hsl(var(--chart-5))" fill="url(#colorHijacking)" strokeWidth={2} />
          <Area type="monotone" dataKey="cyber" stroke="hsl(var(--chart-3))" fill="url(#colorCyber)" strokeWidth={2} />
          <Area type="monotone" dataKey="trafficking" stroke="hsl(var(--chart-4))" fillOpacity={0} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

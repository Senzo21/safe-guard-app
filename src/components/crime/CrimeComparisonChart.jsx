import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const labels = { province: "Province", category: "Category", severity: "Severity" };

export default function CrimeComparisonChart({ analytics, dimension }) {
  const data = analytics.comparisons[dimension];
  if (!data.length) return <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">No verified crime reports in these comparison periods.</div>;

  return <div className="h-72 w-full" aria-label={`Verified incidents by ${labels[dimension].toLowerCase()}, current and previous period`}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 18, bottom: 4, left: 8 }} barCategoryGap={10}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis type="number" allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
        <YAxis type="category" dataKey="key" width={112} stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} />
        <Tooltip cursor={{ fill: "hsl(var(--muted) / .35)" }} contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--popover-foreground))" }} />
        <Legend />
        <Bar dataKey="current" name="Selected period" fill="#17c9e8" radius={[0, 4, 4, 0]} maxBarSize={18} />
        <Bar dataKey="previous" name="Previous period" fill="#f97316" radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}

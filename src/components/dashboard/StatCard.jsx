import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function StatCard({ title, value, icon: Icon, trend, trendUp = true, color = "primary", delay = 0 }) {
  const colorMap = {
    primary: "text-primary border-primary/25 before:bg-primary",
    destructive: "text-destructive border-destructive/25 before:bg-destructive",
    warning: "text-warning border-warning/25 before:bg-warning",
    success: "text-success border-success/25 before:bg-success",
    accent: "text-accent border-accent/25 before:bg-accent",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={cn(
        "relative overflow-hidden rounded-lg border bg-card p-5 pl-6 before:absolute before:inset-y-0 before:left-0 before:w-1",
        colorMap[color]
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold font-heading mt-2 text-foreground">{value}</p>
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              <span className={cn("text-xs font-semibold", trendUp ? "text-success" : "text-destructive")}>
                {trendUp ? "+" : "-"} {trend}
              </span>
              <span className="text-xs text-muted-foreground">vs last month</span>
            </div>
          )}
        </div>
        <div className="rounded-md bg-current p-3 shadow-sm">
          <Icon className="w-6 h-6 text-card" />
        </div>
      </div>
    </motion.div>
  );
}

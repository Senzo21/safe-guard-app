import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function StatCard({ title, value, icon: Icon, trend, trendUp = true, color = "primary", delay = 0 }) {
  const colorMap = {
    primary: "from-primary/20 to-primary/5 text-primary border-primary/20",
    destructive: "from-destructive/20 to-destructive/5 text-destructive border-destructive/20",
    warning: "from-warning/20 to-warning/5 text-warning border-warning/20",
    success: "from-success/20 to-success/5 text-success border-success/20",
    accent: "from-accent/20 to-accent/5 text-accent border-accent/20",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={cn(
        "relative overflow-hidden rounded-xl border bg-gradient-to-br p-5",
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
        <div className="p-3 rounded-xl bg-background/50">
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-current opacity-5" />
    </motion.div>
  );
}

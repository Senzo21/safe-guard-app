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
        "relative min-w-0 overflow-hidden rounded-lg border bg-card p-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 sm:p-5 sm:pl-6",
        colorMap[color]
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs sm:tracking-wider">{title}</p>
          <p className="mt-1.5 text-2xl font-bold font-heading text-foreground sm:mt-2 sm:text-3xl">{value}</p>
          {trend && (
            <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-0.5">
              <span className={cn("text-[10px] font-semibold sm:text-xs", trendUp ? "text-success" : "text-destructive")}>
                {trendUp ? "+" : "-"} {trend}
              </span>
              <span className="text-[10px] text-muted-foreground sm:text-xs">vs month</span>
            </div>
          )}
        </div>
        <div className="shrink-0 rounded-md bg-current p-2.5 shadow-sm sm:p-3">
          <Icon className="h-5 w-5 text-card sm:h-6 sm:w-6" />
        </div>
      </div>
    </motion.div>
  );
}

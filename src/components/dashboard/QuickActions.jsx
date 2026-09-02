import { Link } from "react-router-dom";
import { Scan, AlertTriangle, Map, BookOpen, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const actions = [
  { path: "/threat-detector", label: "Scan Threat", icon: Scan, color: "border-primary/25 text-primary hover:border-primary/50", iconColor: "bg-primary/10" },
  { path: "/alerts", label: "Report Alert", icon: AlertTriangle, color: "border-warning/25 text-warning hover:border-warning/50", iconColor: "bg-warning/10" },
  { path: "/threat-map", label: "View Map", icon: Map, color: "border-accent/25 text-accent hover:border-accent/50", iconColor: "bg-accent/10" },
  { path: "/safety-guides", label: "Guides", icon: BookOpen, color: "border-success/25 text-success hover:border-success/50", iconColor: "bg-success/10" },
  { path: "/emergency", label: "Emergency", icon: Phone, color: "border-destructive/25 text-destructive hover:border-destructive/50", iconColor: "bg-destructive/10" },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
      {actions.map((action, i) => (
        <motion.div
          key={action.path}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
        >
          <Link
            to={action.path}
            className={cn(
              "flex min-w-0 flex-col items-center gap-1.5 rounded-lg border bg-card p-2 shadow-sm transition-colors duration-200 sm:gap-2 sm:p-3",
              action.color
            )}
          >
            <span className={cn("grid h-8 w-8 place-items-center rounded-md border border-current/15 sm:h-9 sm:w-9", action.iconColor)}><action.icon className="h-4 w-4" /></span>
            <span className="text-center text-[9px] font-semibold leading-tight sm:text-[10px]">{action.label}</span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

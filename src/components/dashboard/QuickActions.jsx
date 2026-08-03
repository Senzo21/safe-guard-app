import { Link } from "react-router-dom";
import { Scan, AlertTriangle, Map, BookOpen, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const actions = [
  { path: "/threat-detector", label: "Scan Threat", icon: Scan, color: "bg-primary/10 text-primary hover:bg-primary/20" },
  { path: "/alerts", label: "Report Alert", icon: AlertTriangle, color: "bg-warning/10 text-warning hover:bg-warning/20" },
  { path: "/threat-map", label: "View Map", icon: Map, color: "bg-accent/10 text-accent hover:bg-accent/20" },
  { path: "/safety-guides", label: "Guides", icon: BookOpen, color: "bg-success/10 text-success hover:bg-success/20" },
  { path: "/emergency", label: "Emergency", icon: Phone, color: "bg-destructive/10 text-destructive hover:bg-destructive/20" },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-5 gap-2">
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
              "flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-200",
              action.color
            )}
          >
            <action.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium text-center">{action.label}</span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

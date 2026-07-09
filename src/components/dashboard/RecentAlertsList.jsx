import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ShieldAlert, Bug, Eye, ExternalLink, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const categoryIcons = {
  scam: ShieldAlert,
  hijacking: Zap,
  human_trafficking: Eye,
  cyber_attack: Bug,
  phishing: ShieldAlert,
  general: AlertTriangle,
  robbery: AlertTriangle,
};

const urgencyStyles = {
  info: "bg-primary/10 text-primary border-primary/30",
  warning: "bg-warning/10 text-warning border-warning/30",
  urgent: "bg-destructive/10 text-destructive border-destructive/30",
  emergency: "bg-destructive/20 text-destructive border-destructive/50",
};

export default function RecentAlertsList({ alerts = [] }) {
  if (alerts.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No recent alerts
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.slice(0, 5).map((alert, index) => {
        const Icon = categoryIcons[alert.category] || AlertTriangle;
        return (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
          >
            <div className={cn("p-2 rounded-lg", urgencyStyles[alert.urgency])}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{alert.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{alert.description}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {alert.category?.replace(/_/g, " ")}
                </Badge>
                {alert.location && (
                  <span className="text-[10px] text-muted-foreground">{alert.location}</span>
                )}
                {alert.source_url && (
                  <a
                    href={alert.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                  >
                    Source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
            {alert.verified && (
              <div className="w-2 h-2 rounded-full bg-success flex-shrink-0 mt-2" />
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

import { Link, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, Scan, AlertTriangle, Activity, ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const mobileItems = [
  { path: "/", label: "Home", icon: LayoutDashboard },
  { path: "/threat-detector", label: "Detect", icon: Scan },
  { path: "/crime-trends", label: "Trends", icon: Activity },
  { path: "/alerts", label: "Alerts", icon: AlertTriangle },
  { path: "/emergency", label: "SOS", icon: ShieldCheck },
];

export default function MobileNav() {
  const location = useLocation();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border/50">
      <div className="flex items-center justify-around py-2 px-1">
        {mobileItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg transition-all",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className={cn("w-5 h-5", isActive && "drop-shadow-[0_0_8px_hsl(195,100%,50%)]")} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
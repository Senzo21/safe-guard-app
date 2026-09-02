import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Scan, AlertTriangle, Map, 
  BookOpen, Phone, Activity, ChevronLeft, ChevronRight,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useSidebar } from "./SidebarContext";
import ThemeToggle from "@/components/ThemeToggle";
import { NetworkIndicator } from "@/components/NetworkStatus";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/threat-detector", label: "Threat Detector", icon: Scan },
  { path: "/crime-trends", label: "Crime Trends", icon: Activity },
  { path: "/alerts", label: "Safety Alerts", icon: AlertTriangle },
  { path: "/threat-map", label: "Threat Map", icon: Map },
  { path: "/safety-guides", label: "Safety Guides", icon: BookOpen },
  { path: "/emergency", label: "Emergency", icon: Phone },
];

export default function Sidebar() {
  const location = useLocation();
  const { collapsed, setCollapsed } = useSidebar();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="hidden lg:flex flex-col h-screen bg-card border-r border-border fixed left-0 top-0 z-40"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary shadow-sm shadow-primary/25">
          <ShieldCheck className="h-5 w-5 text-primary-foreground" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden"
            >
              <h1 className="text-lg font-bold font-heading tracking-tight whitespace-nowrap">
                Safe<span className="text-primary">Guard</span>
              </h1>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "text-primary-foreground")} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="whitespace-nowrap overflow-hidden"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {isActive && !collapsed && <div className="ml-auto h-4 w-0.5 rounded-full bg-primary-foreground/70" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className={cn("mb-2 flex items-center", collapsed ? "justify-center" : "justify-between px-1")}>
          <NetworkIndicator compact={collapsed} />
          {!collapsed && <ThemeToggle />}
          {collapsed && <ThemeToggle />}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </motion.aside>
  );
}

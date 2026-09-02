import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  Scan,
  AlertTriangle,
  Activity,
  Map,
  BookOpen,
  Phone,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import ThemeToggle from "@/components/ThemeToggle";
import { NetworkIndicator } from "@/components/NetworkStatus";

const primaryItems = [
  { path: "/", label: "Home", icon: LayoutDashboard },
  { path: "/threat-detector", label: "Detect", icon: Scan },
  { path: "/threat-map", label: "Map", icon: Map },
  { path: "/emergency", label: "SOS", icon: Phone },
];

const moreItems = [
  { path: "/crime-trends", label: "Crime Trends", icon: Activity },
  { path: "/alerts", label: "Safety Alerts", icon: AlertTriangle },
  { path: "/safety-guides", label: "Safety Guides", icon: BookOpen },
];

export default function MobileNav() {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const isMoreActive = moreItems.some((item) => item.path === location.pathname);

  return (
    <nav
      className="lg:hidden fixed inset-x-0 bottom-0 z-50 glass border-t border-border/50"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0)" }}
    >
      <div className="grid grid-cols-5 items-center gap-1 px-2 py-2">
        {primaryItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-2 transition-all text-[10px] font-medium",
                isActive ? "border border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "border border-transparent text-muted-foreground"
              )}
            >
              <item.icon
                className={cn(
                  "w-5 h-5",
                  isActive && "stroke-[2.25]"
                )}
              />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open more navigation options"
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium transition-all",
                isMoreActive ? "border border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "border border-transparent text-muted-foreground"
              )}
            >
              <Menu className={cn("h-5 w-5", isMoreActive && "stroke-[2.25]")} />
              <span>More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl border-border bg-card px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <SheetHeader className="mb-4 text-left">
              <div className="flex items-center justify-between pr-8">
                <SheetTitle>Explore SafeGuard</SheetTitle>
                <div className="flex items-center gap-2"><NetworkIndicator /><ThemeToggle /></div>
              </div>
            </SheetHeader>
            <div className="grid gap-2">
              {moreItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.path} to={item.path} onClick={() => setMoreOpen(false)} className={cn("flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium", isActive ? "bg-primary/10 text-primary" : "bg-secondary/50 text-foreground")}>
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}

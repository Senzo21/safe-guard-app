import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import { SidebarContext } from "./SidebarContext";
import OfflineNotice from "@/components/NetworkStatus";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Keep touch-first navigation through tablet widths. A permanent sidebar at
    // 768px leaves too little usable space for maps, forms, and data cards.
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return (
    <SidebarContext.Provider value={{ collapsed, setCollapsed }}>
      <div className="min-h-screen bg-background">
        <Sidebar />
        <MobileNav />
        <main
          className="min-w-0 min-h-screen overflow-x-hidden pb-[calc(7.5rem+env(safe-area-inset-bottom))] transition-all duration-300 lg:pb-0"
          style={{
            marginLeft: isMobile ? 0 : (collapsed ? 72 : 260),
          }}
        >
          <OfflineNotice />
          <Outlet />
        </main>
      </div>
    </SidebarContext.Provider>
  );
}

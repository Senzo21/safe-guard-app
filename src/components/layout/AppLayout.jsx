import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import { SidebarContext } from "./SidebarContext";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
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
          className="min-w-0 min-h-screen overflow-x-hidden pb-28 transition-all duration-300 md:pb-0"
          style={{
            marginLeft: isMobile ? 0 : (collapsed ? 72 : 260),
          }}
        >
          <Outlet />
        </main>
      </div>
    </SidebarContext.Provider>
  );
}

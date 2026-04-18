import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Sidebar from "./Sidebar";
import CUIBanner from "./CUIBanner";
import TopBar from "./TopBar";
import JTRChatPanel from "@/components/shared/JTRChatPanel";

export default function AppLayout({ pageTitle }) {
  const [user, setUser] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <CUIBanner />
      <div className="flex flex-1 overflow-hidden">
        {/* Mobile sidebar overlay */}
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        
        <div className={`${isMobile && !sidebarOpen ? "-translate-x-full" : "translate-x-0"} transition-transform duration-300 fixed md:static z-40 md:z-auto w-64 md:w-auto h-full md:h-auto`}>
          <Sidebar
            user={user}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            pendingCount={2}
            notifCount={3}
            onClose={() => setSidebarOpen(false)}
            isMobile={isMobile}
          />
        </div>

        <main className="flex-1 flex flex-col overflow-auto w-full">
          <TopBar 
            user={user} 
            title={pageTitle} 
            notifCount={3} 
            onMobileMenuClick={() => setSidebarOpen(!sidebarOpen)}
            isMobile={isMobile}
          />
          <div className="flex-1 p-4 sm:p-6 animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
      <JTRChatPanel />
    </div>
  );
}
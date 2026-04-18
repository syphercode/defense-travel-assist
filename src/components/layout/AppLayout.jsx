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

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <CUIBanner />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          user={user}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          pendingCount={2}
          notifCount={3}
        />
        <main className="flex-1 flex flex-col overflow-auto">
          <TopBar user={user} title={pageTitle} notifCount={3} />
          <div className="flex-1 p-6 animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
      <JTRChatPanel />
    </div>
  );
}
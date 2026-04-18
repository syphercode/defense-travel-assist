import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard, FileText, Receipt, UserCircle, CheckSquare,
  Bell, ChevronLeft, ChevronRight, Shield,
  Plane, BarChart3, Bot, Users, LogOut, Car, CalendarDays, Briefcase
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";

const navItems = [
  { group: "MAIN", items: [
    { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/authorizations", icon: FileText, label: "Authorizations" },
    { path: "/vouchers", icon: Receipt, label: "Vouchers" },
  ]},
  { group: "WORKFLOW", items: [
    { path: "/approvals", icon: CheckSquare, label: "Approvals", badge: true },
    { path: "/notifications", icon: Bell, label: "Notifications", badge: true },
  ]},
  { group: "TOOLS", items: [
    { path: "/ai-assistant", icon: Bot, label: "AI Assistant" },
    { path: "/reports", icon: BarChart3, label: "Reports" },
    { path: "/per-diem", icon: Plane, label: "Per Diem Lookup" },
    { path: "/mileage", icon: Car, label: "Mileage Calculator" },
    { path: "/calendar", icon: CalendarDays, label: "Travel Calendar" },
    { path: "/missions", icon: Briefcase, label: "Mission Profiles" },
  ]},
  { group: "ACCOUNT", items: [
    { path: "/profile", icon: UserCircle, label: "My Profile" },
    { path: "/admin", icon: Users, label: "Admin Panel", adminOnly: true },
  ]},
];

export default function Sidebar({ user, pendingCount = 0, notifCount = 0, collapsed, setCollapsed, onClose, isMobile }) {
  const location = useLocation();

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <aside
      className={`h-screen sticky top-0 flex flex-col transition-all duration-300 z-40 border-r border-sidebar-border
        ${collapsed ? "w-16" : "w-64"} ${isMobile ? "shadow-lg" : ""}`}
      style={{ background: "hsl(var(--sidebar-background))" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
        <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
          <Shield className="w-5 h-5 text-accent-foreground" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-xs font-bold tracking-widest text-sidebar-primary uppercase">DTS</div>
            <div className="text-[10px] text-sidebar-foreground/60 leading-tight">Defense Travel System</div>
          </div>
        )}
      </div>

      {/* User pill */}
      {!collapsed && user && (
        <div className="mx-3 mt-3 p-2.5 rounded-lg" style={{ background: "hsl(var(--sidebar-accent))" }}>
          <div className="text-xs font-semibold text-sidebar-accent-foreground truncate">{user.full_name}</div>
          <div className="text-[10px] text-sidebar-foreground/60 truncate">{user.role === "admin" ? "DTA / Administrator" : user.role === "ao" ? "Approving Official" : "Traveler"}</div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {navItems.map((group) => (
          <div key={group.group}>
            {!collapsed && (
              <div className="text-[9px] font-bold tracking-widest px-2 mb-1" style={{ color: "hsl(var(--sidebar-foreground) / 0.4)" }}>
                {group.group}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.filter(i => !i.adminOnly || user?.role === "admin").map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => isMobile && onClose?.()}
                    className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 group relative
                      ${active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.badge && (
                      <>
                        {item.path === "/approvals" && pendingCount > 0 && (
                          <Badge className="ml-auto bg-destructive text-destructive-foreground text-[10px] px-1.5 py-0 min-w-[18px]">{pendingCount}</Badge>
                        )}
                        {item.path === "/notifications" && notifCount > 0 && (
                          <Badge className="ml-auto bg-accent text-accent-foreground text-[10px] px-1.5 py-0 min-w-[18px]">{notifCount}</Badge>
                        )}
                      </>
                    )}
                    {collapsed && item.badge && (pendingCount > 0 || notifCount > 0) && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Collapse + Logout */}
      <div className="p-2 border-t space-y-1" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
        <button
          onClick={() => base44.auth.logout()}
          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm text-sidebar-foreground/70 hover:text-destructive hover:bg-sidebar-accent transition-all"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center px-2.5 py-1.5 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
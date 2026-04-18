import { Bell, Search, Bot } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function TopBar({ user, title, notifCount = 0 }) {
  return (
    <header className="h-14 flex items-center justify-between px-6 border-b bg-card sticky top-6 z-30">
      <div>
        <h1 className="text-sm font-semibold text-foreground">{title}</h1>
        <p className="text-[10px] text-muted-foreground">Defense Travel System — {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>
      <div className="flex items-center gap-2">
        <Link to="/ai-assistant">
          <Button variant="outline" size="sm" className="gap-2 text-xs border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground">
            <Bot className="w-3.5 h-3.5" />
            AI Assistant
          </Button>
        </Link>
        <Link to="/notifications" className="relative">
          <Button variant="ghost" size="icon" className="w-9 h-9">
            <Bell className="w-4 h-4" />
            {notifCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
            )}
          </Button>
        </Link>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <span className="text-[11px] font-bold text-primary-foreground">
            {user?.full_name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "??"}
          </span>
        </div>
      </div>
    </header>
  );
}
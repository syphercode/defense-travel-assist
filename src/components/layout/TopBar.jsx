import { Bell, Search, Bot, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function TopBar({ user, title, notifCount = 0, onMobileMenuClick, isMobile }) {
  return (
    <header className="h-14 md:h-16 flex items-center justify-between px-3 sm:px-6 border-b bg-card fixed top-14 md:top-7 left-0 right-0 z-20">
      <div className="flex items-center gap-2 min-w-0">
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onMobileMenuClick}
          >
            <Menu className="w-4 h-4" />
          </Button>
        )}
        <div className="min-w-0">
          <h1 className="text-xs sm:text-sm font-semibold text-foreground truncate">{title}</h1>
          <p className="text-[10px] text-muted-foreground hidden sm:block">Defense Travel System — {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <Link to="/ai-assistant" className="hidden sm:block">
          <Button variant="outline" size="sm" className="gap-2 text-xs border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground">
            <Bot className="w-3.5 h-3.5" />
            AI Assistant
          </Button>
        </Link>
        <Link to="/ai-assistant" className="sm:hidden">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Bot className="w-4 h-4 text-primary" />
          </Button>
        </Link>
        <Link to="/notifications" className="relative">
          <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9">
            <Bell className="w-4 h-4" />
            {notifCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
            )}
          </Button>
        </Link>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-primary-foreground">
            {user?.full_name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "??"}
          </span>
        </div>
      </div>
    </header>
  );
}
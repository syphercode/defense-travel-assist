import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Bell, CheckCheck, Info, CheckCircle, AlertTriangle, XCircle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

const typeConfig = {
  info:             { icon: Info, color: "text-blue-600", bg: "bg-blue-50 border-blue-100" },
  success:          { icon: CheckCircle, color: "text-green-600", bg: "bg-green-50 border-green-100" },
  warning:          { icon: AlertTriangle, color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-100" },
  error:            { icon: XCircle, color: "text-red-600", bg: "bg-red-50 border-red-100" },
  action_required:  { icon: Clock, color: "text-orange-600", bg: "bg-orange-50 border-orange-100" },
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      return base44.entities.Notification.filter({ recipient_email: u.email });
    }).then(n => {
      setNotifications(n.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
    }).catch(() => {
      // No notifications yet, show sample
      setNotifications([
        { id: "1", title: "Welcome to DTS", message: "Your account is set up and ready. Start by creating a travel authorization.", type: "success", read: false, created_date: new Date().toISOString() },
        { id: "2", title: "Profile Incomplete", message: "Please complete your traveler profile to enable auto-fill on travel forms.", type: "warning", read: false, created_date: new Date().toISOString() },
        { id: "3", title: "AI Analysis Available", message: "Run an AI compliance analysis on your pending authorizations for faster approvals.", type: "info", read: true, created_date: new Date().toISOString() },
      ]);
    }).finally(() => setLoading(false));
  }, []);

  const handleMarkRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (id.length > 5) { // real ID
      await base44.entities.Notification.update(id, { read: true });
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    for (const n of notifications.filter(n => !n.read && n.id.length > 5)) {
      await base44.entities.Notification.update(n.id, { read: true });
    }
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Notifications</h2>
          <p className="text-sm text-muted-foreground">{unread} unread {unread !== 1 ? "notifications" : "notification"}</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="gap-2">
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-20 bg-card border border-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20">
          <Bell className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No notifications</h3>
          <p className="text-sm text-muted-foreground mt-1">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => {
            const config = typeConfig[notif.type] || typeConfig.info;
            const Icon = config.icon;
            return (
              <Card
                key={notif.id}
                className={`border transition-all cursor-pointer hover:shadow-sm ${
                  !notif.read ? `${config.bg}` : "bg-card border-border opacity-70"
                }`}
                onClick={() => handleMarkRead(notif.id)}
              >
                <CardContent className="p-4 flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    !notif.read ? "bg-white shadow-sm" : "bg-muted"
                  }`}>
                    <Icon className={`w-4 h-4 ${config.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold ${!notif.read ? "text-foreground" : "text-muted-foreground"}`}>
                        {notif.title}
                      </p>
                      {!notif.read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{notif.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {notif.created_date && format(new Date(notif.created_date), "MMM d, yyyy · h:mm a")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
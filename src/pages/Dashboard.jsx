import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import {
  FileText, Receipt, CheckSquare, DollarSign, Clock, AlertTriangle,
  Plus, ArrowRight, TrendingUp, MapPin, Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatsCard from "@/components/shared/StatsCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [auths, setAuths] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.auth.me(),
      base44.entities.TravelAuthorization.list("-created_date", 20),
      base44.entities.Voucher.list("-created_date", 10),
    ]).then(([u, a, v]) => {
      setUser(u);
      setAuths(a);
      setVouchers(v);
    }).finally(() => setLoading(false));
  }, []);

  const pendingApprovals = auths.filter(a => a.status === "Pending AO" || a.status === "Submitted").length;
  const totalReimbursed = vouchers.filter(v => v.status === "Paid").reduce((s, v) => s + (v.amount_due_traveler || 0), 0);
  const activeTrips = auths.filter(a => a.status === "Approved").length;
  const draftDocs = auths.filter(a => a.status === "Draft").length + vouchers.filter(v => v.status === "Draft").length;

  const spendData = [
    { month: "Jan", amount: 4200 }, { month: "Feb", amount: 3800 },
    { month: "Mar", amount: 5100 }, { month: "Apr", amount: 2900 },
    { month: "May", amount: 6200 }, { month: "Jun", amount: 4500 },
  ];

  const recentDocs = [...auths.slice(0, 5)].sort((a, b) =>
    new Date(b.created_date) - new Date(a.created_date)
  );

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            Welcome back, {user?.full_name?.split(" ")[0] || "Traveler"}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Here's your travel activity overview — {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/authorizations/new">
            <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="w-4 h-4" />
              New Authorization
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Pending Approvals"
          value={pendingApprovals}
          subtitle="Awaiting action"
          icon={Clock}
          color={pendingApprovals > 0 ? "warning" : "success"}
          trend="neutral"
          trendValue="Requires attention"
        />
        <StatsCard
          title="Active Trips"
          value={activeTrips}
          subtitle="Currently approved"
          icon={MapPin}
          color="primary"
        />
        <StatsCard
          title="Total Reimbursed"
          value={`$${totalReimbursed.toLocaleString()}`}
          subtitle="FY2025 to date"
          icon={DollarSign}
          color="success"
          trend="up"
          trendValue="12% vs last quarter"
        />
        <StatsCard
          title="Draft Documents"
          value={draftDocs}
          subtitle="Incomplete"
          icon={FileText}
          color={draftDocs > 0 ? "warning" : "success"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spend Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Travel Expenditure — FY2025
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={spendData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }}
                  formatter={(v) => [`$${v.toLocaleString()}`, "Amount"]}
                />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: "New Travel Authorization", path: "/authorizations/new", icon: Plus, color: "text-primary" },
              { label: "Create Voucher", path: "/vouchers/new", icon: Receipt, color: "text-green-600" },
              { label: "View Pending Approvals", path: "/approvals", icon: CheckSquare, color: "text-yellow-600", badge: pendingApprovals },
              { label: "AI Travel Assistant", path: "/ai-assistant", icon: AlertTriangle, color: "text-accent" },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.path} to={action.path}>
                  <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group">
                    <Icon className={`w-4 h-4 ${action.color}`} />
                    <span className="text-sm text-foreground flex-1">{action.label}</span>
                    {action.badge > 0 && (
                      <span className="text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full px-1.5 py-0.5">{action.badge}</span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Recent Documents */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Recent Travel Documents
            </span>
            <Link to="/authorizations">
              <Button variant="ghost" size="sm" className="text-xs h-7 gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentDocs.length === 0 ? (
            <div className="text-center py-10">
              <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No travel documents yet.</p>
              <Link to="/authorizations/new">
                <Button variant="outline" size="sm" className="mt-3 gap-2">
                  <Plus className="w-3.5 h-3.5" /> Create First Authorization
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentDocs.map((auth) => (
                <Link key={auth.id} to={`/authorizations/${auth.id}`}>
                  <div className="flex items-center gap-4 py-3 hover:bg-muted/50 -mx-2 px-2 rounded-lg transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">
                        {auth.destination_city || "TBD"} — {auth.trip_type}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {auth.departure_date && format(new Date(auth.departure_date), "MMM d")} – {auth.return_date && format(new Date(auth.return_date), "MMM d, yyyy")} • {auth.document_number || "Draft"}
                      </div>
                    </div>
                    <StatusBadge status={auth.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
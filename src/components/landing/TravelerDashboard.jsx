import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plane, Receipt, Clock, CheckCircle, XCircle, Plus, ArrowRight, FileText, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { base44 } from "@/api/base44Client";
import StatusBadge from "@/components/shared/StatusBadge";

export default function TravelerDashboard({ user }) {
  const [auths, setAuths] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [a, v] = await Promise.all([
        base44.entities.TravelAuthorization.filter({ traveler_email: user.email }, "-created_date", 10),
        base44.entities.Voucher.filter({ traveler_email: user.email }, "-created_date", 5),
      ]);
      setAuths(a);
      setVouchers(v);
      setLoading(false);
    };
    load();
  }, [user.email]);

  const active = auths.filter(a => ["Submitted", "Pending AO", "Approved"].includes(a.status));
  const drafts = auths.filter(a => a.status === "Draft");
  const pendingVouchers = vouchers.filter(v => v.status === "Draft");

  const QUICK_ACTIONS = [
    { icon: Plus, label: "New Authorization", to: "/authorizations/new", primary: true },
    { icon: Receipt, label: "My Vouchers", to: "/vouchers" },
    { icon: Bot, label: "Ask ARIA", to: "/ai-assistant" },
    { icon: FileText, label: "Per Diem Lookup", to: "/per-diem" },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Welcome back, {user.full_name?.split(" ")[0] || "Traveler"}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Traveler Dashboard · Defense Travel System</p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/authorizations/new"><Plus className="w-4 h-4" /> New Authorization</Link>
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Requests", value: active.length, icon: Plane, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Drafts", value: drafts.length, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50" },
          { label: "Pending Vouchers", value: pendingVouchers.length, icon: Receipt, color: "text-orange-600", bg: "bg-orange-50" },
          { label: "Total Trips", value: auths.length, icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center flex-shrink-0`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">{loading ? "—" : s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Requests */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Active Travel Requests</CardTitle>
              <Link to="/authorizations" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="px-6 py-8 text-center text-sm text-muted-foreground">Loading...</div>
              ) : active.length === 0 ? (
                <div className="px-6 py-8 text-center">
                  <Plane className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No active travel requests.</p>
                  <Button asChild size="sm" className="mt-3 gap-1">
                    <Link to="/authorizations/new"><Plus className="w-3.5 h-3.5" /> Create One</Link>
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {active.map(a => (
                    <Link key={a.id} to={`/authorizations/${a.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                          <Plane className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{a.destination_city || "TBD"}</p>
                          <p className="text-xs text-muted-foreground">{a.departure_date} · {a.trip_type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <StatusBadge status={a.status} />
                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Drafts */}
          {drafts.length > 0 && (
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-yellow-500" /> Draft Authorizations
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {drafts.map(a => (
                    <Link key={a.id} to={`/authorizations/${a.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors group">
                      <div>
                        <p className="text-sm font-medium">{a.destination_city || "Untitled"}</p>
                        <p className="text-xs text-muted-foreground">{a.departure_date} · {a.trip_type}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status="Draft" />
                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pb-4">
              {QUICK_ACTIONS.map(qa => (
                <Button key={qa.label} asChild variant={qa.primary ? "default" : "outline"} className="w-full justify-start gap-2">
                  <Link to={qa.to}><qa.icon className="w-4 h-4" />{qa.label}</Link>
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* Pending Vouchers */}
          {pendingVouchers.length > 0 && (
            <Card className="border-orange-200 bg-orange-50/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-orange-500" /> Vouchers Awaiting Submission
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4 space-y-2">
                {pendingVouchers.map(v => (
                  <Link key={v.id} to={`/vouchers/${v.id}`} className="flex items-center justify-between text-xs hover:underline">
                    <span className="text-foreground font-medium">{v.destination_city || "Trip"}</span>
                    <span className="text-muted-foreground">{v.departure_date}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, XCircle, Clock, Users, ArrowRight, AlertTriangle, ShieldCheck, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { base44 } from "@/api/base44Client";
import StatusBadge from "@/components/shared/StatusBadge";

export default function AODashboard({ user }) {
  const [pending, setPending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [allAuths, auditActions] = await Promise.all([
        base44.entities.TravelAuthorization.list("-updated_date", 50),
        base44.entities.ApprovalAction.filter({ actor_email: user.email }, "-action_date", 10),
      ]);

      setPending(allAuths.filter(a => ["Submitted", "Pending AO"].includes(a.status)));
      setRecent(allAuths.filter(a => ["Approved", "Rejected"].includes(a.status)).slice(0, 5));
      setActions(auditActions);
      setLoading(false);
    };
    load();
  }, [user.email]);

  const flagged = pending.filter(a => a.jtr_tag === "Flagged");
  const highCost = pending.filter(a => a.estimated_cost > 5000);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Approving Official Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Welcome, {user.full_name || "AO"} · Pending reviews and workflow status</p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/approvals"><Inbox className="w-4 h-4" /> Open Approval Queue</Link>
        </Button>
      </div>

      {/* Alert Banner for urgent items */}
      {(flagged.length > 0 || highCost.length > 0) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0" />
          <p className="text-sm text-yellow-800">
            {flagged.length > 0 && <span><strong>{flagged.length} JTR-flagged</strong> request{flagged.length > 1 ? "s" : ""} require manual review. </span>}
            {highCost.length > 0 && <span><strong>{highCost.length} high-cost</strong> trip{highCost.length > 1 ? "s" : ""} (≥$5,000) await your approval.</span>}
          </p>
          <Link to="/approvals" className="ml-auto text-xs font-medium text-yellow-700 hover:underline flex-shrink-0">Review Now →</Link>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Pending Approval", value: pending.length, icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "JTR Flagged", value: flagged.length, icon: AlertTriangle, color: "text-yellow-600", bg: "bg-yellow-50" },
          { label: "High-Cost Trips", value: highCost.length, icon: ShieldCheck, color: "text-orange-600", bg: "bg-orange-50" },
          { label: "Recent Actions", value: actions.length, icon: Users, color: "text-green-600", bg: "bg-green-50" },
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
        {/* Pending Queue */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" /> Pending Approval Queue
              </CardTitle>
              <Link to="/approvals" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="px-6 py-8 text-center text-sm text-muted-foreground">Loading...</div>
              ) : pending.length === 0 ? (
                <div className="px-6 py-8 text-center">
                  <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground font-medium">All caught up!</p>
                  <p className="text-xs text-muted-foreground mt-1">No pending approvals at this time.</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {pending.slice(0, 8).map(a => (
                    <Link key={a.id} to={`/authorizations/${a.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground truncate">{a.traveler_name}</p>
                            {a.jtr_tag === "Flagged" && (
                              <span className="inline-flex items-center gap-0.5 bg-yellow-100 text-yellow-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border border-yellow-200">
                                <AlertTriangle className="w-2.5 h-2.5" /> JTR
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{a.destination_city} · {a.departure_date} · {a.trip_type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {a.estimated_cost && (
                          <span className="text-xs font-medium text-foreground">${a.estimated_cost.toLocaleString()}</span>
                        )}
                        <StatusBadge status={a.status} />
                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pb-4">
              <Button asChild className="w-full justify-start gap-2">
                <Link to="/approvals"><Inbox className="w-4 h-4" /> Approval Queue</Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start gap-2">
                <Link to="/reports"><ShieldCheck className="w-4 h-4" /> Reports</Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start gap-2">
                <Link to="/admin"><Users className="w-4 h-4" /> Admin Panel</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Actions */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Your Recent Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pb-2">
              {loading ? (
                <p className="px-6 py-4 text-xs text-muted-foreground">Loading...</p>
              ) : actions.length === 0 ? (
                <p className="px-6 py-4 text-xs text-muted-foreground">No recent actions found.</p>
              ) : (
                <div className="divide-y divide-border">
                  {actions.map(a => (
                    <div key={a.id} className="px-4 py-2.5 flex items-center gap-2">
                      {a.action === "Approved" ? (
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                      ) : a.action === "Rejected" ? (
                        <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{a.document_number || "Document"}</p>
                        <p className="text-[10px] text-muted-foreground">{a.action} · {a.action_date ? new Date(a.action_date).toLocaleDateString() : "—"}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recently Processed */}
          {recent.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Recently Processed</CardTitle>
              </CardHeader>
              <CardContent className="p-0 pb-2">
                <div className="divide-y divide-border">
                  {recent.map(a => (
                    <Link key={a.id} to={`/authorizations/${a.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-muted/30 transition-colors">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{a.traveler_name}</p>
                        <p className="text-[10px] text-muted-foreground">{a.destination_city}</p>
                      </div>
                      <StatusBadge status={a.status} />
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
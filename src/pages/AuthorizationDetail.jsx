import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import StatusBadge from "@/components/shared/StatusBadge";
import { ArrowLeft, FileText, Edit, CheckCircle, XCircle, Send, Loader2, Bot, MapPin, Calendar, DollarSign, AlertTriangle, RefreshCw } from "lucide-react";
import JTRRulesPanel, { JTRTagBadge } from "@/components/shared/JTRRulesPanel";
import { ExportAuthorizationButton } from "@/components/shared/PDFExport";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AuthorizationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [auth, setAuth] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionComment, setActionComment] = useState("");
  const [actioning, setActioning] = useState(false);
  const [jtrResult, setJtrResult] = useState(null);
  const [jtrLoading, setJtrLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      base44.entities.TravelAuthorization.filter({ id }),
      base44.auth.me(),
    ]).then(([docs, u]) => {
      setAuth(docs[0] || null);
      setUser(u);
    }).finally(() => setLoading(false));
  }, [id]);

  const handleAction = async (action) => {
    setActioning(true);
    const statusMap = {
      approve: "Approved",
      reject: "Rejected",
      submit: "Submitted",
      recall: "Draft",
    };
    await base44.entities.TravelAuthorization.update(id, {
      status: statusMap[action],
      rejection_reason: action === "reject" ? actionComment : undefined,
      approval_date: action === "approve" ? new Date().toISOString().split("T")[0] : undefined,
    });
    await base44.entities.ApprovalAction.create({
      document_id: id,
      document_type: "Authorization",
      document_number: auth.document_number,
      action: action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Submitted",
      actor_name: user?.full_name || "",
      actor_email: user?.email || "",
      actor_role: user?.role === "admin" ? "AO" : "Traveler",
      comments: actionComment,
      action_date: new Date().toISOString(),
      previous_status: auth.status,
      new_status: statusMap[action],
    });
    toast({ title: `Authorization ${statusMap[action]}`, description: actionComment || `Action completed.` });
    setAuth(a => ({ ...a, status: statusMap[action] }));
    setActioning(false);
    setActionComment("");
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  if (!auth) return <div className="text-center py-20"><p className="text-muted-foreground">Authorization not found.</p></div>;

  const nights = auth.departure_date && auth.return_date
    ? Math.max(1, Math.ceil((new Date(auth.return_date) - new Date(auth.departure_date)) / 86400000))
    : 0;

  const isAO = user?.role === "admin" || user?.role === "ao";

  const rerunJTR = async () => {
    setJtrLoading(true);
    const res = await base44.functions.invoke("jtrRulesEngine", { authorization_id: id });
    setJtrResult(res.data);
    setAuth(a => ({ ...a, jtr_tag: res.data?.jtr_tag, jtr_flags: res.data ? [...(res.data.failures||[]), ...(res.data.warnings||[])].map(f=>f.flag) : a.jtr_flags }));
    setJtrLoading(false);
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-foreground truncate">
              {auth.destination_city || "Travel Authorization"}
            </h2>
            <StatusBadge status={auth.status} size="md" />
            {auth.jtr_tag && <JTRTagBadge tag={auth.jtr_tag} size="md" />}
          </div>
          <p className="text-xs text-muted-foreground font-mono">{auth.document_number || "Draft Document"}</p>
        </div>
        <ExportAuthorizationButton auth={auth} />
        {auth.status === "Draft" && (
          <Link to={`/authorizations/${id}/edit`}>
            <Button variant="outline" size="sm" className="gap-2">
              <Edit className="w-4 h-4" /> Edit
            </Button>
          </Link>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">Trip Type</p>
          <p className="text-sm font-bold text-foreground mt-1">{auth.trip_type}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">Duration</p>
          <p className="text-sm font-bold text-foreground mt-1">{nights} {nights === 1 ? "night" : "nights"}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">Est. Cost</p>
          <p className="text-sm font-bold text-foreground mt-1">{auth.estimated_cost ? `$${auth.estimated_cost.toLocaleString()}` : "—"}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">Transport</p>
          <p className="text-sm font-bold text-foreground mt-1">{auth.transportation_mode || "—"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 space-y-5">
          {/* Trip Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> Trip Details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-xs text-muted-foreground">Traveler</p><p className="font-medium">{auth.traveler_name}</p></div>
              <div><p className="text-xs text-muted-foreground">Unit</p><p className="font-medium">{auth.traveler_unit || "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Departure</p><p className="font-medium">{auth.departure_location || "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Destination</p><p className="font-medium">{[auth.destination_city, auth.destination_state, auth.destination_country].filter(Boolean).join(", ")}</p></div>
              <div><p className="text-xs text-muted-foreground">Departure Date</p><p className="font-medium">{auth.departure_date && format(new Date(auth.departure_date), "MMMM d, yyyy")}</p></div>
              <div><p className="text-xs text-muted-foreground">Return Date</p><p className="font-medium">{auth.return_date && format(new Date(auth.return_date), "MMMM d, yyyy")}</p></div>
              <div className="col-span-2"><p className="text-xs text-muted-foreground">Official Purpose</p><p className="font-medium">{auth.purpose || "—"}</p></div>
            </CardContent>
          </Card>

          {/* Cost Breakdown */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-600" /> Cost Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                ["Lodging (per night)", auth.lodging_rate],
                ["Per Diem (per day)", auth.per_diem_rate],
                ["M&IE (per day)", auth.mie_rate],
                ["Transportation", auth.transportation_cost],
                ["Advance Pay", auth.advance_pay],
              ].filter(([, v]) => v).map(([label, val]) => (
                <div key={label} className="flex justify-between items-center py-1.5 border-b border-border/50 last:border-0">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">${parseFloat(val || 0).toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between items-center py-2 font-bold text-base border-t border-border">
                <span>Total Estimated</span>
                <span className="text-primary">${(auth.estimated_cost || 0).toLocaleString()}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">GTCC: {auth.gtcc_used ? "Will be used" : "Not required"}</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Approval Chain */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Approval Chain</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { role: "Traveler", name: auth.traveler_name, email: auth.traveler_email, done: true },
                { role: "Approving Official", email: auth.ao_email, done: auth.status === "Approved" || auth.status === "Completed" },
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5 ${
                    step.done ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"
                  }`}>{i + 1}</div>
                  <div>
                    <p className="text-xs font-medium text-foreground">{step.role}</p>
                    <p className="text-[11px] text-muted-foreground">{step.name || step.email || "—"}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* JTR Rules Panel */}
          <div className="space-y-2">
            <JTRRulesPanel
              result={jtrResult || (auth.jtr_tag ? {
                jtr_tag: auth.jtr_tag,
                failures: [],
                warnings: (auth.jtr_flags || []).map(f => ({ flag: f, detail: "", severity: "warn" })),
                rules_checked: 11,
                summary: auth.jtr_tag === "Green"
                  ? "All JTR rules passed. This authorization meets auto-approval criteria."
                  : `${(auth.jtr_flags || []).length} rule(s) flagged — manual AO review required.`,
              } : null)}
              loading={jtrLoading}
              onRerun={rerunJTR}
            />
            {!auth.jtr_tag && !jtrResult && !jtrLoading && (
              <button onClick={rerunJTR} className="text-xs text-primary hover:underline flex items-center gap-1">
                <RefreshCw className="w-3 h-3" /> Run JTR compliance check
              </button>
            )}
          </div>

          {/* AI Notes */}
          {auth.ai_notes && (
            <Card className="border-accent/20 bg-accent/3">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5 text-accent" /> AI Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground leading-relaxed">{auth.ai_notes}</p>
                {auth.risk_score !== undefined && (
                  <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    auth.risk_score < 30 ? "bg-green-100 text-green-800" :
                    auth.risk_score < 60 ? "bg-yellow-100 text-yellow-800" :
                    "bg-red-100 text-red-800"
                  }`}>
                    <AlertTriangle className="w-3 h-3" />
                    Risk Score: {auth.risk_score}/100
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Actions for AO */}
          {isAO && (auth.status === "Submitted" || auth.status === "Pending AO") && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-semibold text-yellow-900">AO Action Required</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="Comments (required for rejection)..."
                  value={actionComment}
                  onChange={e => setActionComment(e.target.value)}
                  className="text-xs h-16 resize-none bg-white"
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleAction("approve")}
                    disabled={actioning}
                    size="sm"
                    className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve
                  </Button>
                  <Button
                    onClick={() => handleAction("reject")}
                    disabled={actioning || !actionComment}
                    size="sm"
                    variant="destructive"
                    className="flex-1 gap-1.5 text-xs"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit for traveler */}
          {auth.status === "Draft" && (
            <Button
              onClick={() => handleAction("submit")}
              disabled={actioning}
              className="w-full gap-2"
            >
              {actioning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Submit for Approval
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
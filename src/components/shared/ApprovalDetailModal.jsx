import { useState } from "react";
import { X, MapPin, DollarSign, AlertTriangle, Zap, FileText, Download, ExternalLink, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "./StatusBadge";
import JTRRulesPanel from "./JTRRulesPanel";
import { format } from "date-fns";

export default function ApprovalDetailModal({ item, type, onClose, onApprove, onReject, isActioning }) {
  const [comments, setComments] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const handleApprove = async () => {
    await onApprove(comments);
    setComments("");
  };

  const handleReject = async () => {
    if (!comments.trim()) {
      alert("Comments required for rejection");
      return;
    }
    setIsRejecting(true);
    await onReject(comments);
    setComments("");
    setIsRejecting(false);
  };

  const isAuth = type === "auth";
  const nights = isAuth && item.departure_date && item.return_date
    ? Math.max(1, Math.ceil((new Date(item.return_date) - new Date(item.departure_date)) / 86400000))
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4 animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">
            {isAuth ? "Authorization" : "Voucher"} Review — {item.document_number}
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Header Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Status</p>
              <StatusBadge status={item.status} size="lg" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
                {isAuth ? "Est. Cost" : "Total Claimed"}
              </p>
              <p className="text-2xl font-bold text-foreground">
                ${(isAuth ? item.estimated_cost : item.total_claimed)?.toLocaleString() || "0"}
              </p>
            </div>
          </div>

          {/* Traveler & Trip Details */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" /> Trip Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Traveler:</span>
                <span className="font-medium">{item.traveler_name}</span>
              </div>
              {isAuth && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type:</span>
                    <span className="font-medium">{item.trip_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Purpose:</span>
                    <span className="font-medium text-right flex-1 ml-2">{item.purpose}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Destination:</span>
                <span className="font-medium">{item.destination_city}, {item.destination_state}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dates:</span>
                <span className="font-medium">
                  {format(new Date(item.departure_date), "MMM d")} – {format(new Date(item.return_date), "MMM d, yyyy")}
                  {isAuth && ` (${nights} nights)`}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Cost Details */}
          {isAuth ? (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5" /> Authorization Cost Estimate
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lodging Rate:</span>
                  <span className="font-medium">${item.lodging_rate?.toFixed(2) || "0.00"}/night</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">M&IE Rate:</span>
                  <span className="font-medium">${item.mie_rate?.toFixed(2) || "0.00"}/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transportation:</span>
                  <span className="font-medium">${item.transportation_cost?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Advance Pay:</span>
                  <span className="font-medium">${item.advance_pay?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span>Total Estimated:</span>
                  <span>${item.estimated_cost?.toLocaleString() || "0"}</span>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5" /> Voucher Expense Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lodging Claimed:</span>
                  <span className="font-medium">${item.lodging_claimed?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">M&IE Claimed:</span>
                  <span className="font-medium">${item.mie_claimed?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transportation Claimed:</span>
                  <span className="font-medium">${item.transportation_claimed?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Other Expenses:</span>
                  <span className="font-medium">${item.other_expenses?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span>Total Claimed:</span>
                  <span>${item.total_claimed?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between text-xs mt-2">
                  <span className="text-muted-foreground">Less Advance:</span>
                  <span>-${item.total_advance?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span>{item.amount_due_traveler > 0 ? "Amount Due Traveler" : "Amount Due Government"}</span>
                  <span className={item.amount_due_traveler > 0 ? "text-green-700" : "text-destructive"}>
                    ${Math.abs(item.amount_due_traveler || item.amount_due_government || 0).toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Funding & Orders (Auth only) */}
          {isAuth && (item.fund_cite || item.orders_number) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Funding & Military Orders</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {item.fund_cite && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fund Cite:</span>
                    <span className="font-mono">{item.fund_cite}</span>
                  </div>
                )}
                {item.orders_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Orders Number:</span>
                    <span className="font-mono font-bold text-foreground">{item.orders_number}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Risk & AI Analysis */}
          {(item.risk_score !== undefined || item.ai_notes) && (
            <Card className={`border-0 ${item.risk_score > 70 ? "bg-red-50" : item.risk_score > 40 ? "bg-yellow-50" : "bg-green-50"}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5" /> AI Risk Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {item.risk_score !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Risk Score:</span>
                    <span className={`text-lg font-bold ${
                      item.risk_score > 70 ? "text-red-700" : 
                      item.risk_score > 40 ? "text-yellow-700" : 
                      "text-green-700"
                    }`}>{item.risk_score}/100</span>
                  </div>
                )}
                {item.ai_notes && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Notes:</span>
                    <p className="text-foreground">{item.ai_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* JTR Rules (Auth only) */}
          {isAuth && item.jtr_tag && (
            <Card className="border-0 bg-muted/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5" /> JTR Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <JTRRulesPanel result={{
                  jtr_tag: item.jtr_tag,
                  failures: item.jtr_flags?.map(f => ({ flag: f })) || []
                }} />
              </CardContent>
            </Card>
          )}

          {/* Anomaly Flags (Voucher only) */}
          {!isAuth && item.anomaly_flags?.length > 0 && (
            <Card className="bg-red-50 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2 text-destructive">
                  <AlertTriangle className="w-3.5 h-3.5" /> Detected Anomalies
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5">
                  {item.anomaly_flags.map((flag, i) => (
                    <li key={i} className="text-sm text-foreground flex gap-2">
                      <span className="text-destructive">•</span>
                      {flag}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Receipts / Attachments (Voucher only) */}
          {!isAuth && item.receipts?.length > 0 && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Receipts ({item.receipts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {item.receipts.map((r, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-background rounded border border-border text-xs">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{r.description || "Receipt"}</p>
                        <p className="text-muted-foreground">{r.amount ? `$${r.amount.toFixed(2)}` : ""} · {r.date}</p>
                      </div>
                      {r.receipt_url && (
                        <a href={r.receipt_url} target="_blank" rel="noopener noreferrer" className="ml-2 text-primary hover:underline flex items-center gap-1 flex-shrink-0">
                          <Download className="w-3 h-3" />
                          View
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          {item.comments && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Traveler Comments</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{item.comments}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Action Footer */}
        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-2">
              Approval Comment {isRejecting ? "(Required for rejection)" : "(Optional)"}
            </label>
            <Textarea
              placeholder={isRejecting ? "Provide reason for rejection..." : "Add approval comments..."}
              value={comments}
              onChange={e => setComments(e.target.value)}
              className="text-xs h-20 resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              className="gap-2 bg-green-600 hover:bg-green-700 text-white"
              disabled={isActioning}
              onClick={handleApprove}
            >
              <CheckCircle className="w-4 h-4" /> Approve
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              disabled={isActioning || isRejecting || !comments.trim()}
              onClick={handleReject}
            >
              <XCircle className="w-4 h-4" /> Reject
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
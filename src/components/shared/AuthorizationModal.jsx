import { X, MapPin, Calendar, DollarSign, AlertTriangle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatusBadge from "./StatusBadge";
import JTRRulesPanel from "./JTRRulesPanel";
import { format } from "date-fns";

export default function AuthorizationModal({ auth, onClose }) {
  const nights = auth.departure_date && auth.return_date
    ? Math.max(1, Math.ceil((new Date(auth.return_date) - new Date(auth.departure_date)) / 86400000))
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4 animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">{auth.document_number}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Status & Cost Overview */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Status</p>
              <StatusBadge status={auth.status} size="lg" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Est. Cost</p>
              <p className="text-2xl font-bold text-foreground">${auth.estimated_cost?.toLocaleString() || "0"}</p>
            </div>
          </div>

          {/* Trip Details */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" /> Trip Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Traveler:</span>
                <span className="font-medium">{auth.traveler_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium">{auth.trip_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Destination:</span>
                <span className="font-medium">{auth.destination_city}, {auth.destination_state} {auth.destination_country}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dates:</span>
                <span className="font-medium">
                  {format(new Date(auth.departure_date), "MMM d")} – {format(new Date(auth.return_date), "MMM d, yyyy")} ({nights} nights)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Purpose:</span>
                <span className="font-medium text-right flex-1 ml-2">{auth.purpose}</span>
              </div>
            </CardContent>
          </Card>

          {/* Cost Breakdown */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <DollarSign className="w-3.5 h-3.5" /> Cost Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lodging Rate:</span>
                <span className="font-medium">${auth.lodging_rate?.toFixed(2) || "0.00"}/night</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">M&IE Rate:</span>
                <span className="font-medium">${auth.mie_rate?.toFixed(2) || "0.00"}/day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transportation:</span>
                <span className="font-medium">${auth.transportation_cost?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Advance Pay:</span>
                <span className="font-medium">${auth.advance_pay?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between font-bold">
                <span>Total Estimated:</span>
                <span>${auth.estimated_cost?.toLocaleString() || "0"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Funding & Approvals */}
          {(auth.fund_cite || auth.orders_number || auth.ao_email) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Funding & Approval Chain</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {auth.fund_cite && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fund Cite:</span>
                    <span className="font-mono">{auth.fund_cite}</span>
                  </div>
                )}
                {auth.orders_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Orders #:</span>
                    <span className="font-mono">{auth.orders_number}</span>
                  </div>
                )}
                {auth.ao_email && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Approving Official:</span>
                    <span className="font-medium">{auth.ao_email}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Risk & AI Analysis */}
          {(auth.risk_score !== undefined || auth.ai_notes) && (
            <Card className={`border-0 ${auth.risk_score > 70 ? "bg-red-50" : auth.risk_score > 40 ? "bg-yellow-50" : "bg-green-50"}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5" /> AI Risk Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {auth.risk_score !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Risk Score:</span>
                    <span className={`text-lg font-bold ${
                      auth.risk_score > 70 ? "text-red-700" : 
                      auth.risk_score > 40 ? "text-yellow-700" : 
                      "text-green-700"
                    }`}>{auth.risk_score}/100</span>
                  </div>
                )}
                {auth.ai_notes && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Notes:</span>
                    <p className="text-foreground">{auth.ai_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* JTR Rules Result */}
          {auth.jtr_tag && (
            <Card className="border-0 bg-muted/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5" /> JTR Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <JTRRulesPanel result={{
                  jtr_tag: auth.jtr_tag,
                  failures: auth.jtr_flags?.map(f => ({ flag: f })) || []
                }} />
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          {auth.comments && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Comments</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{auth.comments}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button asChild>
            <a href={`/authorizations/${auth.id}`}>View Full Details</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
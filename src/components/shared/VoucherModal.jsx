import { X, MapPin, DollarSign, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatusBadge from "./StatusBadge";
import { format } from "date-fns";

export default function VoucherModal({ voucher, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4 animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">{voucher.document_number}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Status & Key Amounts */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Status</p>
              <StatusBadge status={voucher.status} size="lg" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Amount Due Traveler</p>
              <p className={`text-2xl font-bold ${voucher.amount_due_traveler > 0 ? "text-green-700" : "text-muted-foreground"}`}>
                ${voucher.amount_due_traveler?.toFixed(2) || "0.00"}
              </p>
            </div>
          </div>

          {/* Trip Details */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" /> Trip Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Traveler:</span>
                <span className="font-medium">{voucher.traveler_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium">{voucher.trip_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Destination:</span>
                <span className="font-medium">{voucher.destination_city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Travel Dates:</span>
                <span className="font-medium">
                  {format(new Date(voucher.departure_date), "MMM d")} – {format(new Date(voucher.return_date), "MMM d, yyyy")}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Expense Summary */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <DollarSign className="w-3.5 h-3.5" /> Expense Claims
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lodging Claimed:</span>
                <span className="font-medium">${voucher.lodging_claimed?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">M&IE Claimed:</span>
                <span className="font-medium">${voucher.mie_claimed?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transportation Claimed:</span>
                <span className="font-medium">${voucher.transportation_claimed?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Other Expenses:</span>
                <span className="font-medium">${voucher.other_expenses?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between font-bold">
                <span>Total Claimed:</span>
                <span>${voucher.total_claimed?.toFixed(2) || "0.00"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Reimbursement Calculation */}
          <Card className="bg-primary/10 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide">Reimbursement Calculation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Claimed:</span>
                <span className="font-medium">${voucher.total_claimed?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Less Advance:</span>
                <span className="font-medium">-${voucher.total_advance?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between font-bold">
                <span>{voucher.amount_due_traveler > 0 ? "Amount Due Traveler" : "Amount Due Government"}</span>
                <span className={voucher.amount_due_traveler > 0 ? "text-green-700" : "text-destructive"}>
                  ${Math.abs(voucher.amount_due_traveler || voucher.amount_due_government || 0).toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* GTCC & Payment Info */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide">Payment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">GTCC Charges:</span>
                <span className="font-medium">${voucher.gtcc_charges?.toFixed(2) || "0.00"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Reimbursement Method:</span>
                <span className="font-medium">{voucher.reimbursement_method || "—"}</span>
              </div>
            </CardContent>
          </Card>

          {/* AI Compliance */}
          {(voucher.compliance_score !== undefined || voucher.ai_analysis) && (
            <Card className={`border-0 ${voucher.compliance_score >= 80 ? "bg-green-50" : voucher.compliance_score >= 50 ? "bg-yellow-50" : "bg-red-50"}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">AI Compliance Score</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {voucher.compliance_score !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Score:</span>
                    <span className={`text-lg font-bold ${
                      voucher.compliance_score >= 80 ? "text-green-700" :
                      voucher.compliance_score >= 50 ? "text-yellow-700" :
                      "text-red-700"
                    }`}>{voucher.compliance_score}/100</span>
                  </div>
                )}
                {voucher.ai_analysis && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Analysis:</span>
                    <p className="text-foreground">{voucher.ai_analysis}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          {voucher.comments && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Comments</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{voucher.comments}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button asChild>
            <a href={`/vouchers/${voucher.id}`}>View Full Details</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
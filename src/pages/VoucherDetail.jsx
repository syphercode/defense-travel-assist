import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatusBadge from "@/components/shared/StatusBadge";
import ReceiptAttachments from "@/components/vouchers/ReceiptAttachments";
import { ExportVoucherButton } from "@/components/shared/PDFExport";
import { ArrowLeft, Receipt, DollarSign, Calendar, MapPin, AlertTriangle, CheckCircle } from "lucide-react";
import { format } from "date-fns";

export default function VoucherDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Voucher.filter({ id }).then(([v]) => {
      setVoucher(v || null);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!voucher) return (
    <div className="text-center py-20">
      <Receipt className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
      <p className="text-muted-foreground">Voucher not found.</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/vouchers")}>Back to Vouchers</Button>
    </div>
  );

  const fields = [
    { label: "Document #", value: voucher.document_number, mono: true },
    { label: "Traveler", value: voucher.traveler_name },
    { label: "Unit", value: voucher.traveler_unit },
    { label: "Destination", value: voucher.destination_city },
    { label: "Trip Type", value: voucher.trip_type },
    { label: "Reimbursement Method", value: voucher.reimbursement_method },
  ];

  const costFields = [
    { label: "Lodging", value: voucher.lodging_claimed },
    { label: "M&IE", value: voucher.mie_claimed },
    { label: "Transportation", value: voucher.transportation_claimed },
    { label: "Other Expenses", value: voucher.other_expenses },
    { label: "Total Claimed", value: voucher.total_claimed, bold: true },
    { label: "Advance Received", value: voucher.total_advance },
    { label: "Amount Due Traveler", value: voucher.amount_due_traveler, positive: true },
    { label: "Amount Due Government", value: voucher.amount_due_government, negative: true },
  ];

  return (
    <div className="max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate("/vouchers")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              Voucher {voucher.document_number || "Draft"}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <StatusBadge status={voucher.status} />
              {voucher.departure_date && voucher.return_date && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(voucher.departure_date), "MMM d")} – {format(new Date(voucher.return_date), "MMM d, yyyy")}
                </span>
              )}
              {voucher.destination_city && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {voucher.destination_city}
                </span>
              )}
            </div>
          </div>
        </div>
        <ExportVoucherButton voucher={voucher} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Trip info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Trip Information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
                {fields.map(({ label, value, mono }) => (
                  <div key={label}>
                    <dt className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{label}</dt>
                    <dd className={`text-sm mt-0.5 ${mono ? "font-mono text-primary" : "font-medium"}`}>{value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {/* Expense breakdown */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" /> Expense Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {costFields.map(({ label, value, bold, positive, negative }) => {
                  if (!value && value !== 0) return null;
                  return (
                    <div key={label} className={`flex justify-between text-sm ${bold ? "border-t border-border pt-2 mt-2 font-bold" : ""}`}>
                      <span className={bold ? "" : "text-muted-foreground"}>{label}</span>
                      <span className={positive && value > 0 ? "text-green-700 font-semibold" : negative && value > 0 ? "text-destructive font-semibold" : bold ? "" : ""}>
                        ${(value || 0).toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Expense line items */}
          {voucher.expense_items?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Expense Line Items</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Description</th>
                      <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Date</th>
                      <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Category</th>
                      <th className="text-right px-4 py-2 font-semibold text-muted-foreground">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {voucher.expense_items.map((item, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-4 py-2 font-medium">{item.description}</td>
                        <td className="px-4 py-2 text-muted-foreground">{item.date}</td>
                        <td className="px-4 py-2">
                          <span className="inline-flex items-center rounded-full bg-accent/10 text-accent-foreground px-2 py-0.5 text-[10px] font-medium">{item.category}</span>
                        </td>
                        <td className="px-4 py-2 text-right font-semibold">${(item.amount || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* AI Analysis */}
          {voucher.ai_analysis && (
            <Card className="border-accent/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  {voucher.compliance_score >= 80
                    ? <CheckCircle className="w-4 h-4 text-green-600" />
                    : <AlertTriangle className="w-4 h-4 text-yellow-600" />
                  }
                  AI Compliance Analysis
                  {voucher.compliance_score != null && (
                    <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${
                      voucher.compliance_score >= 80 ? "bg-green-100 text-green-800" :
                      voucher.compliance_score >= 50 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800"
                    }`}>{voucher.compliance_score}/100</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-muted-foreground">{voucher.ai_analysis}</p>
                {voucher.anomaly_flags?.map((flag, i) => (
                  <p key={i} className="text-xs text-destructive flex items-start gap-1.5">
                    <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" /> {flag}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column — receipts */}
        <div className="space-y-5">
          <ReceiptAttachments voucherId={voucher.id} travelerEmail={voucher.traveler_email} />

          {/* Comments */}
          {(voucher.comments || voucher.reviewer_comments) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Comments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {voucher.comments && (
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Traveler</p>
                    <p className="text-xs text-foreground">{voucher.comments}</p>
                  </div>
                )}
                {voucher.reviewer_comments && (
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Reviewer</p>
                    <p className="text-xs text-foreground">{voucher.reviewer_comments}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
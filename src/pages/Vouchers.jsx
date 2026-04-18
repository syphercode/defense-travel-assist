import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, Receipt, Bot, Loader2, Sparkles, ArrowLeft, Save, Send, AlertTriangle, Trash2 } from "lucide-react";
import PerDiemLookup from "@/components/shared/PerDiemLookup";
import { ExportVoucherButton } from "@/components/shared/PDFExport";
import ReceiptScanner from "@/components/vouchers/ReceiptScanner";
import MobileFileUpload from "@/components/shared/MobileFileUpload";
import VoucherModal from "@/components/shared/VoucherModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "@/components/shared/StatusBadge";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import { base44 as b44 } from "@/api/base44Client";

export default function Vouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // New voucher form state
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    departure_date: "",
    return_date: "",
    destination_city: "",
    trip_type: "TDY",
    lodging_claimed: "",
    mie_claimed: "",
    transportation_claimed: "",
    other_expenses: "",
    total_advance: "",
    reimbursement_method: "EFT - Personal Account",
    comments: "",
    expense_items: [],
  });
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Voucher.list("-created_date", 50),
      base44.auth.me(),
    ]).then(([v, u]) => {
      setVouchers(v);
      setUser(u);
    }).finally(() => setLoading(false));
  }, []);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const totalClaimed = [form.lodging_claimed, form.mie_claimed, form.transportation_claimed, form.other_expenses]
    .reduce((s, v) => s + (parseFloat(v) || 0), 0);

  const amountDue = totalClaimed - (parseFloat(form.total_advance) || 0);

  const handleAiAnalyze = async () => {
    setAiAnalyzing(true);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD travel voucher compliance AI. Analyze this voucher:
      Destination: ${form.destination_city}
      Dates: ${form.departure_date} to ${form.return_date}
      Lodging claimed: $${form.lodging_claimed || 0}
      M&IE claimed: $${form.mie_claimed || 0}
      Transportation claimed: $${form.transportation_claimed || 0}
      Other: $${form.other_expenses || 0}
      Total: $${totalClaimed.toFixed(2)}
      Advance received: $${form.total_advance || 0}
      
      Identify any compliance issues, anomalies, or red flags vs JTR regulations. 
      Rate compliance 0-100 (100 = fully compliant).`,
      response_json_schema: {
        type: "object",
        properties: {
          compliance_score: { type: "number" },
          anomalies: { type: "array", items: { type: "string" } },
          recommendations: { type: "array", items: { type: "string" } },
          summary: { type: "string" }
        }
      }
    });
    setAiResult(result);
    setAiAnalyzing(false);
  };

  const handleSave = async (submit = false) => {
    setCreating(true);
    const docNum = `V-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`;
    const data = {
      ...form,
      document_number: docNum,
      traveler_name: user?.full_name || "",
      traveler_email: user?.email || "",
      lodging_claimed: parseFloat(form.lodging_claimed) || 0,
      mie_claimed: parseFloat(form.mie_claimed) || 0,
      transportation_claimed: parseFloat(form.transportation_claimed) || 0,
      other_expenses: parseFloat(form.other_expenses) || 0,
      total_claimed: totalClaimed,
      total_advance: parseFloat(form.total_advance) || 0,
      amount_due_traveler: amountDue > 0 ? amountDue : 0,
      amount_due_government: amountDue < 0 ? Math.abs(amountDue) : 0,
      status: submit ? "Submitted" : "Draft",
      compliance_score: aiResult?.compliance_score,
      ai_analysis: aiResult?.summary,
      anomaly_flags: aiResult?.anomalies || [],
    };
    const created = await base44.entities.Voucher.create(data);
    toast({ title: submit ? "Voucher Submitted" : "Draft Saved", description: `Document ${docNum} saved.` });
    setVouchers(prev => [created, ...prev]);
    setShowForm(false);
    setCreating(false);
  };

  const filtered = vouchers.filter(v =>
    !search ||
    (v.destination_city || "").toLowerCase().includes(search.toLowerCase()) ||
    (v.document_number || "").toLowerCase().includes(search.toLowerCase())
  );

  if (showForm) return (
    <div className="max-w-4xl space-y-4 sm:space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setShowForm(false)} className="h-8 w-8 shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold">New Travel Voucher</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">Post-travel expense claim for reimbursement</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Trip Information</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {[
            { key: "destination_city", label: "Destination", placeholder: "City, State" },
            { key: "trip_type", label: "Trip Type", type: "select", options: ["TDY","PCS","Local","Training","Conference","Medical"] },
            { key: "departure_date", label: "Actual Departure", type: "date" },
            { key: "return_date", label: "Actual Return", type: "date" },
          ].map(({ key, label, type, options, placeholder }) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs font-medium">{label}</Label>
              {type === "select" ? (
                <Select value={form[key]} onValueChange={v => setField(key, v)}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Input type={type || "text"} value={form[key]} onChange={e => setField(key, e.target.value)} placeholder={placeholder} className="h-9 text-sm" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Expense Claims</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {/* Per Diem Lookup Widget */}
          <PerDiemLookup
            compact
            city={form.destination_city}
            date={form.departure_date}
            nights={
              form.departure_date && form.return_date
                ? Math.max(1, Math.ceil((new Date(form.return_date) - new Date(form.departure_date)) / 86400000))
                : 1
            }
            onApply={(rates) => {
              const nights = form.departure_date && form.return_date
                ? Math.max(1, Math.ceil((new Date(form.return_date) - new Date(form.departure_date)) / 86400000))
                : 1;
              const totalLodging = rates.lodging_rate * nights;
              const totalMIE = (rates.mie_rate * 0.75 * 2) + (rates.mie_rate * Math.max(0, nights - 1));
              setForm(f => ({
                ...f,
                lodging_claimed: f.lodging_claimed || String(totalLodging.toFixed(2)),
                mie_claimed: f.mie_claimed || String(totalMIE.toFixed(2)),
              }));
              toast({ title: "Per Diem Rates Applied", description: `Lodging $${rates.lodging_rate}/night · M&IE $${rates.mie_rate}/day` });
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
             {[
               { key: "lodging_claimed", label: "Lodging Total" },
               { key: "mie_claimed", label: "M&IE Total" },
               { key: "transportation_claimed", label: "Transportation" },
               { key: "other_expenses", label: "Other Expenses" },
               { key: "total_advance", label: "Advance Received" },
             ].map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-xs font-medium">{label}</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                  <Input type="number" value={form[key]} onChange={e => setField(key, e.target.value)} className="pl-6 h-9 text-sm" placeholder="0.00" />
                </div>
              </div>
            ))}
          </div>
          <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Total Claimed</span><span className="font-semibold">${totalClaimed.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Less Advance</span><span className="font-semibold">-${parseFloat(form.total_advance || 0).toFixed(2)}</span></div>
            <Separator />
            <div className="flex justify-between font-bold">
              <span>{amountDue >= 0 ? "Amount Due Traveler" : "Amount Due Government"}</span>
              <span className={amountDue >= 0 ? "text-green-700" : "text-destructive"}>${Math.abs(amountDue).toFixed(2)}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Reimbursement Method</Label>
            <Select value={form.reimbursement_method} onValueChange={v => setField("reimbursement_method", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["EFT - Personal Account","GTCC","Check","Split"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Receipt className="w-4 h-4 text-accent" /> Upload Receipts & Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <MobileFileUpload
            label="Upload Receipt or Document"
            onFileUploaded={(file) => {
              toast({ title: "File Uploaded", description: `${file.file_name} uploaded successfully.` });
            }}
            acceptedTypes={["image/jpeg", "image/png", "image/webp", "application/pdf"]}
            multiple={true}
          />

          <div className="border-t pt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">AI Receipt Scanner</p>
            <ReceiptScanner onReceiptParsed={(parsed) => {
            const newItem = {
              date: parsed.date || "",
              description: parsed.description || parsed.vendor || "",
              amount: parsed.amount || 0,
              category: parsed.category || "Other",
              receipt_attached: true,
              receipt_url: parsed.receipt_url || "",
              vendor: parsed.vendor || "",
            };
            // Auto-update the other_expenses total from scanned items
            const scannedTotal = [...(form.expense_items || []), newItem]
              .filter(i => !["Lodging","Meals","Transportation"].includes(i.category))
              .reduce((s, i) => s + (i.amount || 0), 0);
            const lodgingTotal = [...(form.expense_items || []), newItem]
              .filter(i => i.category === "Lodging")
              .reduce((s, i) => s + (i.amount || 0), 0);
            const mealsTotal = [...(form.expense_items || []), newItem]
              .filter(i => i.category === "Meals")
              .reduce((s, i) => s + (i.amount || 0), 0);
            const transTotal = [...(form.expense_items || []), newItem]
              .filter(i => i.category === "Transportation")
              .reduce((s, i) => s + (i.amount || 0), 0);
            setForm(f => ({
              ...f,
              expense_items: [...(f.expense_items || []), newItem],
              lodging_claimed: lodgingTotal || f.lodging_claimed,
              mie_claimed: mealsTotal || f.mie_claimed,
              transportation_claimed: transTotal || f.transportation_claimed,
              other_expenses: scannedTotal || f.other_expenses,
            }));
          }} />

          {form.expense_items?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Expense Items ({form.expense_items.length})</p>
              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-muted/40 border-b">
                      <th className="text-left px-2 sm:px-3 py-2 font-semibold text-muted-foreground">Vendor / Description</th>
                      <th className="text-left px-2 sm:px-3 py-2 font-semibold text-muted-foreground hidden sm:table-cell">Date</th>
                      <th className="text-left px-2 sm:px-3 py-2 font-semibold text-muted-foreground">Category</th>
                      <th className="text-right px-2 sm:px-3 py-2 font-semibold text-muted-foreground">Amount</th>
                      <th className="px-1 sm:px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.expense_items.map((item, idx) => (
                      <tr key={idx} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="px-2 sm:px-3 py-2 font-medium text-xs truncate">{item.vendor ? <><span className="font-semibold">{item.vendor}</span></> : item.description}</td>
                        <td className="px-2 sm:px-3 py-2 text-muted-foreground hidden sm:table-cell text-xs">{item.date}</td>
                        <td className="px-2 sm:px-3 py-2">
                          <span className="inline-flex items-center rounded-full bg-accent/10 text-accent-foreground px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap">{item.category}</span>
                        </td>
                        <td className="px-2 sm:px-3 py-2 text-right font-semibold text-xs">${(item.amount || 0).toFixed(2)}</td>
                        <td className="px-1 sm:px-2 py-2">
                          <button onClick={() => setField("expense_items", form.expense_items.filter((_, i) => i !== idx))}
                            className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}
            </div>
            </CardContent>
            </Card>

      <Card className="border-accent/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2"><Bot className="w-4 h-4 text-accent" />AI Compliance Check</span>
            <Button onClick={handleAiAnalyze} disabled={aiAnalyzing} variant="outline" size="sm" className="gap-1.5 h-7 text-xs border-accent/30 text-accent">
              {aiAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              Analyze
            </Button>
          </CardTitle>
        </CardHeader>
        {aiResult && (
          <CardContent className="space-y-2">
            <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              aiResult.compliance_score >= 80 ? "bg-green-100 text-green-800" :
              aiResult.compliance_score >= 50 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800"
            }`}>
              Compliance: {aiResult.compliance_score}/100
            </div>
            <p className="text-xs text-muted-foreground">{aiResult.summary}</p>
            {aiResult.anomalies?.map((a, i) => (
              <p key={i} className="text-xs text-destructive flex gap-1.5"><AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />{a}</p>
            ))}
          </CardContent>
        )}
      </Card>

      <div className="flex items-center justify-between gap-2 pb-8 flex-col-reverse sm:flex-row">
        <Button variant="outline" onClick={() => setShowForm(false)} className="w-full sm:w-auto">Cancel</Button>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => handleSave(false)} disabled={creating} className="gap-2 flex-1 sm:flex-none">
            <Save className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Save Draft</span>
          </Button>
          <Button onClick={() => handleSave(true)} disabled={creating} className="gap-2 flex-1 sm:flex-none">
            {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Submit</span><span className="sm:hidden">Submit</span>
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-5 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold">Travel Vouchers</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">{vouchers.length} total vouchers</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2 w-full sm:w-auto">
          <Plus className="w-4 h-4" /> <span className="sm:inline">New Voucher</span>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input placeholder="Search vouchers..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Document #</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Destination</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Travel Dates</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Claimed</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Due Traveler</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(4).fill(0).map((_, i) => (
                    <tr key={i} className="border-b"><td colSpan={6} className="px-4 py-3"><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-16">
                    <Receipt className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No vouchers found</p>
                    <Button variant="outline" size="sm" className="mt-3 gap-2" onClick={() => setShowForm(true)}>
                      <Plus className="w-3.5 h-3.5" /> Create Voucher
                    </Button>
                  </td></tr>
                ) : filtered.map((v) => (
                  <tr key={v.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedVoucher(v)}>
                    <td className="px-4 py-3 font-mono text-xs text-primary font-medium">{v.document_number || "DRAFT"}</td>
                    <td className="px-4 py-3 font-medium">{v.destination_city || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {v.departure_date && format(new Date(v.departure_date), "MMM d")} – {v.return_date && format(new Date(v.return_date), "MMM d, yy")}
                    </td>
                    <td className="px-4 py-3 font-medium">{v.total_claimed ? `$${v.total_claimed.toLocaleString()}` : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={v.amount_due_traveler > 0 ? "text-green-700 font-semibold" : "text-muted-foreground"}>
                        {v.amount_due_traveler ? `$${v.amount_due_traveler.toFixed(2)}` : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                    <td className="px-4 py-3 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => navigate(`/vouchers/${v.id}`)}>View</Button>
                      <ExportVoucherButton voucher={v} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {selectedVoucher && <VoucherModal voucher={selectedVoucher} onClose={() => setSelectedVoucher(null)} />}
    </div>
  );
}

function Separator() {
  return <div className="border-t border-border my-1" />;
}

export function VouchersWithModal() {
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  return (
    <>
      <Vouchers />
      {selectedVoucher && <VoucherModal voucher={selectedVoucher} onClose={() => setSelectedVoucher(null)} />}
    </>
  );
}
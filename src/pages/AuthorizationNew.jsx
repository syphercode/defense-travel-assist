import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Bot, Loader2, Sparkles, CheckCircle, AlertTriangle, ArrowLeft, Save, Send, RefreshCw } from "lucide-react";
import JTRRulesPanel from "@/components/shared/JTRRulesPanel";
import PerDiemLookup from "@/components/shared/PerDiemLookup";
import { useToast } from "@/components/ui/use-toast";

const TRIP_TYPES = ["TDY", "PCS", "Local", "Training", "Conference", "Medical"];
const TRANSPORT_MODES = ["Commercial Air", "POV", "Rental Car", "Government Vehicle", "Rail", "Bus"];

export default function AuthorizationNew() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [naturalInput, setNaturalInput] = useState("");
  const [aiParsing, setAiParsing] = useState(false);
  const [jtrResult, setJtrResult] = useState(null);
  const [jtrLoading, setJtrLoading] = useState(false);

  const [form, setForm] = useState({
    trip_type: "TDY",
    transportation_mode: "Commercial Air",
    destination_city: "",
    destination_state: "",
    destination_country: "USA",
    departure_date: "",
    return_date: "",
    departure_location: "",
    purpose: "",
    fund_cite: "",
    orders_number: "",
    conference_name: "",
    estimated_cost: "",
    lodging_rate: "",
    per_diem_rate: "",
    transportation_cost: "",
    mie_rate: "",
    advance_pay: "",
    gtcc_used: true,
    ao_email: "",
    comments: "",
  });

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setForm(f => ({ ...f, ao_email: "" }));
    });
  }, []);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleNaturalLanguageParse = async () => {
    if (!naturalInput.trim()) return;
    setAiParsing(true);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a Defense Travel System assistant. Parse this travel request and extract structured data:
      
      "${naturalInput}"
      
      Extract as much as possible. Return JSON with these fields:
      trip_type (one of: TDY, PCS, Local, Training, Conference, Medical),
      destination_city, destination_state, destination_country,
      departure_date (YYYY-MM-DD), return_date (YYYY-MM-DD),
      departure_location, purpose, transportation_mode (one of: Commercial Air, POV, Rental Car, Government Vehicle, Rail, Bus),
      estimated_cost (number), conference_name.`,
      response_json_schema: {
        type: "object",
        properties: {
          trip_type: { type: "string" },
          destination_city: { type: "string" },
          destination_state: { type: "string" },
          destination_country: { type: "string" },
          departure_date: { type: "string" },
          return_date: { type: "string" },
          departure_location: { type: "string" },
          purpose: { type: "string" },
          transportation_mode: { type: "string" },
          estimated_cost: { type: "number" },
          conference_name: { type: "string" },
        }
      }
    });
    if (result) {
      setForm(f => ({ ...f, ...Object.fromEntries(Object.entries(result).filter(([, v]) => v)) }));
      toast({ title: "AI Parsed", description: "Form auto-filled from your description." });
    }
    setAiParsing(false);
  };

  const handleAiAnalyze = async () => {
    setAiAnalyzing(true);
    const nights = form.departure_date && form.return_date
      ? Math.max(1, Math.ceil((new Date(form.return_date) - new Date(form.departure_date)) / 86400000))
      : 0;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD travel compliance AI. Analyze this travel authorization:
      
      Destination: ${form.destination_city}, ${form.destination_state}
      Trip Type: ${form.trip_type}
      Dates: ${form.departure_date} to ${form.return_date} (${nights} nights)
      Transportation: ${form.transportation_mode}
      Estimated Cost: $${form.estimated_cost || 0}
      Purpose: ${form.purpose}
      
      Provide: 1) Compliance assessment per JTR, 2) Risk score (0-100, 0=low risk), 
      3) Suggested per diem rate for ${form.destination_city || "destination"}, 
      4) Any anomalies or concerns, 5) Recommendations.`,
      response_json_schema: {
        type: "object",
        properties: {
          compliance_status: { type: "string" },
          risk_score: { type: "number" },
          suggested_per_diem: { type: "number" },
          suggested_lodging: { type: "number" },
          anomalies: { type: "array", items: { type: "string" } },
          recommendations: { type: "array", items: { type: "string" } },
          summary: { type: "string" }
        }
      }
    });
    setAiResult(result);
    setAiAnalyzing(false);
  };

  const runJTR = async (authData) => {
    setJtrLoading(true);
    const res = await base44.functions.invoke("jtrRulesEngine", { auth_data: authData });
    setJtrResult(res.data);
    setJtrLoading(false);
    return res.data;
  };

  const handleSave = async (submit = false) => {
    setSaving(true);
    const docNum = `TA-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`;
    const baseData = {
      ...form,
      document_number: docNum,
      traveler_name: user?.full_name || "",
      traveler_email: user?.email || "",
      estimated_cost: parseFloat(form.estimated_cost) || 0,
      status: submit ? "Submitted" : "Draft",
      risk_score: aiResult?.risk_score,
      ai_notes: aiResult?.summary,
    };

    // Run JTR rules before saving
    let jtr = jtrResult;
    if (!jtr) {
      jtr = await runJTR(baseData);
    }

    const data = {
      ...baseData,
      jtr_tag: jtr?.jtr_tag,
      jtr_flags: [...(jtr?.failures || []), ...(jtr?.warnings || [])].map(f => f.flag),
    };

    const created = await base44.entities.TravelAuthorization.create(data);

    // If submitting, trigger the approval workflow engine
    if (submit) {
      try {
        await base44.functions.invoke("approvalWorkflowEngine", { authorization_id: created.id });
      } catch (e) {
        // Non-fatal — routing fails gracefully, status already set to Submitted
        console.warn("Workflow engine error:", e.message);
      }
    }

    toast({
      title: submit ? "Authorization Submitted" : "Draft Saved",
      description: `Document ${docNum} has been ${submit ? "submitted and routed for approval" : "saved as draft"}.`,
    });
    navigate(`/authorizations/${created.id}`);
    setSaving(false);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h2 className="text-xl font-bold">New Travel Authorization</h2>
          <p className="text-sm text-muted-foreground">Complete all required fields. Use AI assist to auto-fill.</p>
        </div>
      </div>

      {/* AI Natural Language Input */}
      <Card className="border-primary/20 bg-primary/3">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" />
            AI Auto-Fill — Describe Your Trip
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            placeholder='e.g. "I need to fly from Fort Bragg to Washington DC next Tuesday for a 3-day training conference at the Pentagon starting May 6th"'
            value={naturalInput}
            onChange={e => setNaturalInput(e.target.value)}
            className="text-sm resize-none h-16"
          />
          <Button
            onClick={handleNaturalLanguageParse}
            disabled={aiParsing || !naturalInput.trim()}
            size="sm"
            className="gap-2"
          >
            {aiParsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {aiParsing ? "Parsing..." : "Auto-Fill Form"}
          </Button>
        </CardContent>
      </Card>

      {/* Trip Information */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Trip Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Trip Type *</Label>
            <Select value={form.trip_type} onValueChange={v => setField("trip_type", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{TRIP_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Transportation Mode</Label>
            <Select value={form.transportation_mode} onValueChange={v => setField("transportation_mode", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{TRANSPORT_MODES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Departure Location *</Label>
            <Input value={form.departure_location} onChange={e => setField("departure_location", e.target.value)} placeholder="e.g. Fort Bragg, NC" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Destination City *</Label>
            <Input value={form.destination_city} onChange={e => setField("destination_city", e.target.value)} placeholder="e.g. Washington" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">State</Label>
            <Input value={form.destination_state} onChange={e => setField("destination_state", e.target.value)} placeholder="e.g. DC" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Country</Label>
            <Input value={form.destination_country} onChange={e => setField("destination_country", e.target.value)} placeholder="USA" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Departure Date *</Label>
            <Input type="date" value={form.departure_date} onChange={e => setField("departure_date", e.target.value)} className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Return Date *</Label>
            <Input type="date" value={form.return_date} onChange={e => setField("return_date", e.target.value)} className="h-9 text-sm" />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <Label className="text-xs font-medium">Official Purpose *</Label>
            <Textarea value={form.purpose} onChange={e => setField("purpose", e.target.value)} placeholder="Describe the official purpose of this travel..." className="text-sm resize-none h-20" />
          </div>
          {form.trip_type === "Conference" && (
            <div className="md:col-span-2 space-y-1.5">
              <Label className="text-xs font-medium">Conference Name</Label>
              <Input value={form.conference_name} onChange={e => setField("conference_name", e.target.value)} placeholder="Official conference/event name" className="h-9 text-sm" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cost Estimates */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Cost Estimates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Per Diem Lookup Widget */}
          <PerDiemLookup
            compact
            city={form.destination_city}
            state={form.destination_state}
            date={form.departure_date}
            nights={
              form.departure_date && form.return_date
                ? Math.max(1, Math.ceil((new Date(form.return_date) - new Date(form.departure_date)) / 86400000))
                : 1
            }
            onApply={(rates) => {
              setForm(f => ({
                ...f,
                lodging_rate: String(rates.lodging_rate),
                mie_rate: String(rates.mie_rate),
                per_diem_rate: String(rates.per_diem_rate),
                estimated_cost: f.estimated_cost || String(rates.estimated_per_diem_total),
              }));
              toast({ title: "Per Diem Rates Applied", description: `Lodging $${rates.lodging_rate}/night · M&IE $${rates.mie_rate}/day` });
            }}
          />

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { key: "estimated_cost", label: "Total Estimated Cost" },
            { key: "lodging_rate", label: "Lodging (per night)" },
            { key: "per_diem_rate", label: "Per Diem (per day)" },
            { key: "mie_rate", label: "M&IE (per day)" },
            { key: "transportation_cost", label: "Transportation" },
            { key: "advance_pay", label: "Advance Pay Requested" },
          ].map(({ key, label }) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs font-medium">{label}</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                <Input
                  type="number"
                  value={form[key]}
                  onChange={e => setField(key, e.target.value)}
                  className="pl-6 h-9 text-sm"
                  placeholder="0.00"
                />
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3 md:col-span-3 mt-2">
            <Switch
              checked={form.gtcc_used}
              onCheckedChange={v => setField("gtcc_used", v)}
            />
            <Label className="text-sm">Government Travel Charge Card (GTCC) will be used</Label>
          </div>
          </div>{/* end grid */}
        </CardContent>
      </Card>

      {/* Funding & Approvals */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Funding & Approval Chain</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Fund Cite / Line of Accounting</Label>
            <Input value={form.fund_cite} onChange={e => setField("fund_cite", e.target.value)} placeholder="Budget line of accounting" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Orders Number</Label>
            <Input value={form.orders_number} onChange={e => setField("orders_number", e.target.value)} placeholder="Optional orders/directive #" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Approving Official Email *</Label>
            <Input type="email" value={form.ao_email} onChange={e => setField("ao_email", e.target.value)} placeholder="ao@mil.us" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Additional Comments</Label>
            <Input value={form.comments} onChange={e => setField("comments", e.target.value)} placeholder="Any special requirements..." className="h-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      {/* AI Analysis */}
      <Card className="border-accent/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-accent" />
              AI Compliance Review
            </span>
            <Button onClick={handleAiAnalyze} disabled={aiAnalyzing} variant="outline" size="sm" className="gap-2 h-7 text-xs border-accent/30 text-accent hover:bg-accent hover:text-accent-foreground">
              {aiAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              {aiAnalyzing ? "Analyzing..." : "Run AI Analysis"}
            </Button>
          </CardTitle>
        </CardHeader>
        {aiResult && (
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold border-2 ${
                aiResult.risk_score < 30 ? "border-green-400 text-green-700 bg-green-50" :
                aiResult.risk_score < 60 ? "border-yellow-400 text-yellow-700 bg-yellow-50" :
                "border-red-400 text-red-700 bg-red-50"
              }`}>
                {aiResult.risk_score}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Risk Score: {aiResult.compliance_status}</p>
                <p className="text-xs text-muted-foreground">{aiResult.summary}</p>
              </div>
            </div>
            {aiResult.suggested_per_diem && (
              <div className="bg-muted/50 rounded-lg p-3 text-xs space-y-1">
                <p className="font-medium text-foreground">Suggested Rates:</p>
                <p>Per Diem: <span className="font-semibold">${aiResult.suggested_per_diem}/day</span></p>
                <p>Lodging: <span className="font-semibold">${aiResult.suggested_lodging}/night</span></p>
              </div>
            )}
            {aiResult.anomalies?.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-destructive flex items-center gap-1.5"><AlertTriangle className="w-3 h-3" />Flags</p>
                {aiResult.anomalies.map((a, i) => <p key={i} className="text-xs text-muted-foreground ml-4">• {a}</p>)}
              </div>
            )}
            {aiResult.recommendations?.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-primary flex items-center gap-1.5"><CheckCircle className="w-3 h-3" />Recommendations</p>
                {aiResult.recommendations.map((r, i) => <p key={i} className="text-xs text-muted-foreground ml-4">• {r}</p>)}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* JTR Rules Engine */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary inline-block" />
            JTR Compliance Check
          </p>
          <button
            type="button"
            onClick={() => runJTR({ ...form, estimated_cost: parseFloat(form.estimated_cost) || 0 })}
            disabled={jtrLoading}
            className="text-xs text-primary hover:underline flex items-center gap-1 disabled:opacity-50"
          >
            {jtrLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Run Check
          </button>
        </div>
        <JTRRulesPanel result={jtrResult} loading={jtrLoading} />
        {!jtrResult && !jtrLoading && (
          <p className="text-xs text-muted-foreground">Click "Run Check" or submit to auto-evaluate against JTR regulations.</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pb-8">
        <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
        <Button variant="outline" onClick={() => handleSave(false)} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" /> Save Draft
        </Button>
        <Button onClick={() => handleSave(true)} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Submit for Approval
        </Button>
      </div>
    </div>
  );
}
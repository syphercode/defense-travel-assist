import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Search, Loader2, MapPin, DollarSign, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Reusable Per Diem Lookup widget.
 *
 * Props:
 *  - city / state / date: optional pre-fill values
 *  - nights: optional pre-fill for number of nights
 *  - onApply(rates): called when user clicks "Apply to Form"
 *                   rates = { lodging_rate, mie_rate, per_diem_rate, estimated_per_diem_total }
 *  - compact: if true, renders in a smaller collapsed-by-default card
 */
export default function PerDiemLookup({ city = "", state = "", date = "", nights = 1, onApply, compact = false }) {
  const [localCity, setLocalCity] = useState(city);
  const [localState, setLocalState] = useState(state);
  const [localDate, setLocalDate] = useState(date || new Date().toISOString().split("T")[0]);
  const [localNights, setLocalNights] = useState(nights || 1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState(!compact);

  const handleLookup = async () => {
    if (!localCity) return;
    setLoading(true);
    const data = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD per diem rate authority. Provide the current GSA/DoD per diem rates for:
      City: ${localCity}
      State/Country: ${localState || "USA"}
      Travel Date: ${localDate}
      
      Return the OFFICIAL GSA/DoD rates for this location. For CONUS (Continental US), use the current FY GSA per diem rates.
      For OCONUS, use DoD rates if available, otherwise GSA international rates.
      Always include the specific city rate if available; if not, use the state/country standard rate.
      For military installations, use the official DoD per diem rate for that location.
      Be precise with amounts — do not round or estimate.`,
      response_json_schema: {
        type: "object",
        properties: {
          city: { type: "string" },
          state: { type: "string" },
          lodging_rate: { type: "number", description: "Max lodging per night in USD" },
          mie_rate: { type: "number", description: "M&IE per day in USD" },
          first_last_day_mie: { type: "number", description: "75% of M&IE for first/last day" },
          breakdown: {
            type: "object",
            properties: {
              breakfast: { type: "number" },
              lunch: { type: "number" },
              dinner: { type: "number" },
              incidentals: { type: "number" }
            }
          },
          is_high_cost_area: { type: "boolean" },
          effective_date: { type: "string" },
          notes: { type: "string" }
        }
      }
    });
    setResult(data);
    setLoading(false);
  };

  const totalLodging = result ? result.lodging_rate * localNights : 0;
  const totalMIE = result ? (result.first_last_day_mie * 2) + (result.mie_rate * Math.max(0, localNights - 1)) : 0;
  const grandTotal = totalLodging + totalMIE;

  const handleApply = () => {
    if (!result || !onApply) return;
    onApply({
      lodging_rate: result.lodging_rate,
      mie_rate: result.mie_rate,
      per_diem_rate: result.mie_rate,
      estimated_per_diem_total: grandTotal,
    });
  };

  if (compact) {
    return (
      <div className="border border-border rounded-lg bg-muted/20 overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded(e => !e)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-primary hover:bg-muted/30 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            Look up Per Diem Rates for this Trip
          </span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {expanded && (
          <div className="px-4 pb-4 space-y-3 border-t border-border">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-[11px] font-medium">City / Installation</Label>
                <Input value={localCity} onChange={e => setLocalCity(e.target.value)} placeholder="e.g. San Diego" className="h-8 text-xs" onKeyDown={e => e.key === "Enter" && handleLookup()} />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-medium">State</Label>
                <Input value={localState} onChange={e => setLocalState(e.target.value)} placeholder="e.g. CA" className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-medium">Nights</Label>
                <Input type="number" value={localNights} onChange={e => setLocalNights(parseInt(e.target.value) || 1)} min={1} className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-medium">Travel Date</Label>
                <Input type="date" value={localDate} onChange={e => setLocalDate(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>

            <Button onClick={handleLookup} disabled={loading || !localCity} size="sm" variant="outline" className="gap-1.5 h-8 text-xs">
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
              {loading ? "Looking up..." : "Get Rates"}
            </Button>

            {result && (
              <div className="bg-card border border-border rounded-lg p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-green-600" />
                    GSA Rates — {result.city}, {result.state}
                    {result.is_high_cost_area && (
                      <span className="text-[10px] bg-accent/10 text-accent border border-accent/20 rounded-full px-1.5 py-0.5 font-medium">High Cost</span>
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Lodging/Night", value: `$${result.lodging_rate}` },
                    { label: "M&IE/Day", value: `$${result.mie_rate}` },
                    { label: `Est. Total (${localNights}n)`, value: `$${grandTotal.toFixed(0)}` },
                  ].map((item, i) => (
                    <div key={i} className="bg-muted/50 rounded-md p-2">
                      <p className="text-[10px] text-muted-foreground">{item.label}</p>
                      <p className="text-sm font-bold text-foreground">{item.value}</p>
                    </div>
                  ))}
                </div>
                {onApply && (
                  <Button onClick={handleApply} size="sm" className="w-full gap-1.5 h-8 text-xs">
                    <CheckCircle className="w-3 h-3" /> Apply Rates to Form
                  </Button>
                )}
                {result.notes && <p className="text-[10px] text-muted-foreground">{result.notes} · Eff. {result.effective_date || "Current FY"}</p>}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Full (standalone) mode
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 space-y-1.5">
          <Label className="text-xs font-medium">City / Installation *</Label>
          <Input value={localCity} onChange={e => setLocalCity(e.target.value)} placeholder="e.g. San Diego, Pentagon, Fort Bragg" className="h-9 text-sm" onKeyDown={e => e.key === "Enter" && handleLookup()} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">State / Country</Label>
          <Input value={localState} onChange={e => setLocalState(e.target.value)} placeholder="e.g. CA, DC, Germany" className="h-9 text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Number of Nights</Label>
          <Input type="number" value={localNights} onChange={e => setLocalNights(parseInt(e.target.value) || 1)} min={1} className="h-9 text-sm" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Travel Date</Label>
          <Input type="date" value={localDate} onChange={e => setLocalDate(e.target.value)} className="h-9 text-sm" />
        </div>
      </div>

      <Button onClick={handleLookup} disabled={loading || !localCity} className="gap-2">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        {loading ? "Looking up rates..." : "Get Per Diem Rates"}
      </Button>

      {result && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">AI-sourced GSA rates for {result.city}, {result.state}</span>
            {result.is_high_cost_area && (
              <span className="text-[10px] bg-accent/10 text-accent border border-accent/20 rounded-full px-2 py-0.5 font-medium">High Cost Area</span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Lodging/Night", value: `$${result.lodging_rate}`, color: "text-primary", sub: "Max reimbursable" },
              { label: "M&IE/Day", value: `$${result.mie_rate}`, color: "text-green-700", sub: "Full day" },
              { label: "First/Last Day", value: `$${result.first_last_day_mie}`, color: "text-yellow-700", sub: "75% of M&IE" },
              { label: "Incidentals", value: `$${result.breakdown?.incidentals || 0}`, color: "text-muted-foreground", sub: "Per day" },
            ].map((item, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">{item.label}</p>
                  <p className={`text-xl font-bold mt-1 ${item.color}`}>{item.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{item.sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <p className="text-xs font-semibold flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-green-600" /> Trip Cost Estimate — {localNights} Nights</p>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-muted-foreground">Lodging ({localNights} nights × ${result.lodging_rate})</span>
                <span className="font-medium">${totalLodging.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-muted-foreground">M&IE (2 partial + {Math.max(0, localNights - 1)} full days)</span>
                <span className="font-medium">${totalMIE.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 font-bold">
                <span>Total Per Diem Estimate</span>
                <span className="text-primary">${grandTotal.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {result.breakdown && (
            <Card>
              <CardContent className="p-4 grid grid-cols-4 gap-3 text-center">
                {[
                  { label: "Breakfast", value: result.breakdown.breakfast },
                  { label: "Lunch", value: result.breakdown.lunch },
                  { label: "Dinner", value: result.breakdown.dinner },
                  { label: "Incidentals", value: result.breakdown.incidentals },
                ].map((item, i) => (
                  <div key={i} className="bg-muted/50 rounded-lg p-3">
                    <p className="text-[10px] text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-bold text-foreground mt-1">${item.value || 0}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {onApply && (
            <Button onClick={handleApply} className="gap-2 w-full">
              <CheckCircle className="w-4 h-4" /> Apply Rates to Form
            </Button>
          )}

          {result.notes && (
            <p className="text-[11px] text-muted-foreground">{result.notes} · Effective: {result.effective_date || "Current FY"}</p>
          )}
        </div>
      )}
    </div>
  );
}
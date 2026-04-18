import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plane, Search, Loader2, MapPin, DollarSign, Calendar, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PerDiem() {
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [nights, setNights] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleLookup = async () => {
    if (!city) return;
    setLoading(true);
    const data = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD per diem rate authority. Provide the current GSA/DoD per diem rates for:
      City: ${city}
      State/Country: ${state || "USA"}
      Travel Date: ${date}
      
      Provide accurate GSA rates based on your knowledge. For CONUS, use current GSA per diem rates.
      Include the standard rate if the specific city is not listed.`,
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
          notes: { type: "string" },
          total_estimated: { type: "number" }
        }
      }
    });
    setResult(data);
    setLoading(false);
  };

  const totalLodging = result ? result.lodging_rate * nights : 0;
  const totalMIE = result ? (result.first_last_day_mie * 2) + (result.mie_rate * Math.max(0, nights - 1)) : 0;
  const grandTotal = totalLodging + totalMIE;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold">Per Diem Rate Lookup</h2>
        <p className="text-sm text-muted-foreground mt-0.5">GSA/DoD per diem rates powered by AI · JTR-compliant calculations</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" /> Travel Location
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-xs font-medium">City / Installation *</Label>
              <Input
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="e.g. San Diego, Pentagon, Fort Bragg"
                className="h-9 text-sm"
                onKeyDown={e => e.key === "Enter" && handleLookup()}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">State / Country</Label>
              <Input
                value={state}
                onChange={e => setState(e.target.value)}
                placeholder="e.g. CA, DC, Germany"
                className="h-9 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Travel Date</Label>
              <Input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Number of Nights</Label>
              <Input
                type="number"
                value={nights}
                onChange={e => setNights(parseInt(e.target.value) || 1)}
                min={1}
                className="h-9 text-sm"
              />
            </div>
          </div>
          <Button onClick={handleLookup} disabled={loading || !city} className="gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? "Looking up rates..." : "Get Per Diem Rates"}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <>
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-accent" />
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
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-600" /> Trip Cost Estimate — {nights} Nights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-muted-foreground">Lodging ({nights} nights × ${result.lodging_rate})</span>
                <span className="font-medium">${totalLodging.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-muted-foreground">M&IE (2 partial + {Math.max(0, nights - 1)} full days)</span>
                <span className="font-medium">${totalMIE.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-base">
                <span>Total Per Diem Estimate</span>
                <span className="text-primary">${grandTotal.toFixed(2)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground pt-1">
                {result.notes} · Effective: {result.effective_date || "Current FY"}
              </p>
            </CardContent>
          </Card>

          {result.breakdown && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">M&IE Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-4 gap-3 text-center">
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
        </>
      )}
    </div>
  );
}
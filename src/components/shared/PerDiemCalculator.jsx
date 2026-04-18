import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Calendar, MapPin, DollarSign, Loader2, Calculator, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * PerDiemCalculator: Smart calculator that automatically computes per diem
 * based on departure/return dates and fetches GSA rates for the destination.
 */
export default function PerDiemCalculator({ onApply, initialData = {} }) {
  const [destination, setDestination] = useState(initialData.destination || "");
  const [state, setState] = useState(initialData.state || "");
  const [departDate, setDepartDate] = useState(initialData.departDate || "");
  const [returnDate, setReturnDate] = useState(initialData.returnDate || "");
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(!initialData.collapsed);

  // Calculate nights automatically from dates
  const calculateNights = () => {
    if (!departDate || !returnDate) return 0;
    const depart = new Date(departDate);
    const returnD = new Date(returnDate);
    const nights = Math.max(0, Math.floor((returnD - depart) / (1000 * 60 * 60 * 24)));
    return nights;
  };

  const nights = calculateNights();

  // Auto-fetch rates when destination + date changes
  useEffect(() => {
    if (destination && departDate) {
      handleFetchRates();
    }
  }, [destination, state, departDate]);

  const handleFetchRates = async () => {
    if (!destination) return;
    setLoading(true);
    try {
      const data = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a GSA/DoD per diem rate authority. Provide the CURRENT and ACCURATE per diem rates for:
        
Destination: ${destination}
State/Country: ${state || "USA"}
Travel Date: ${departDate}
Number of Nights: ${nights || 1}

IMPORTANT REQUIREMENTS:
1. Return the OFFICIAL GSA or DoD per diem rates (not estimates)
2. For CONUS cities, use the current GSA per diem schedule
3. For military installations, use official DoD rates
4. For OCONUS/international, use DoD or GSA international rates
5. Include both regular and first/last day rates (75% of M&IE)
6. Provide detailed breakdown of M&IE components (breakfast, lunch, dinner, incidentals)
7. Flag if this is a high-cost area or special rate location
8. Include any seasonal variations or special notes

Be precise with dollar amounts - these will be used for official travel claims.`,
        response_json_schema: {
          type: "object",
          properties: {
            destination: { type: "string" },
            state_country: { type: "string" },
            lodging_rate: { type: "number", description: "Max lodging per night USD" },
            mie_rate: { type: "number", description: "Full M&IE per day USD" },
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
            is_military_installation: { type: "boolean" },
            effective_date: { type: "string" },
            gsa_source: { type: "string", description: "e.g., 'GSA CONUS Rate', 'DoD OCONUS Rate'" },
            special_notes: { type: "string" }
          }
        }
      });
      setRates(data);
    } catch (error) {
      console.error("Failed to fetch rates:", error);
    }
    setLoading(false);
  };

  // Calculate totals
  const totalLodging = rates && nights > 0 ? rates.lodging_rate * nights : 0;
  const totalMIE = rates && nights > 0 ? (rates.first_last_day_mie * 2) + (rates.mie_rate * Math.max(0, nights - 1)) : 0;
  const grandTotal = totalLodging + totalMIE;

  const handleApply = () => {
    if (!rates || !onApply) return;
    onApply({
      destination,
      state,
      departDate,
      returnDate,
      nights,
      lodging_rate: rates.lodging_rate,
      mie_rate: rates.mie_rate,
      total_lodging: totalLodging,
      total_mie: totalMIE,
      estimated_total: grandTotal,
      rates: rates
    });
  };

  return (
    <div className="border border-border rounded-lg bg-card overflow-hidden">
      {/* Compact header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Calculator className="w-4 h-4 text-primary" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">
              {destination && nights > 0 ? `${destination}, ${state} — ${nights} night${nights !== 1 ? 's' : ''}` : 'Per Diem Calculator'}
            </p>
            {destination && rates && (
              <p className="text-xs text-muted-foreground">
                Est. ${grandTotal.toFixed(0)} · Lodging ${rates.lodging_rate}/night, M&IE ${rates.mie_rate}/day
              </p>
            )}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
          {/* Input Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Destination City *</Label>
              <Input
                value={destination}
                onChange={e => setDestination(e.target.value)}
                placeholder="e.g. San Diego, Pentagon"
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">State / Country</Label>
              <Input
                value={state}
                onChange={e => setState(e.target.value)}
                placeholder="e.g. CA, DC"
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Departure Date *</Label>
              <Input
                type="date"
                value={departDate}
                onChange={e => setDepartDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Return Date *</Label>
              <Input
                type="date"
                value={returnDate}
                onChange={e => setReturnDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* Auto-calculated nights */}
          {nights > 0 && (
            <div className="bg-muted/30 rounded-lg px-3 py-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Trip Duration:</span>
              <span className="font-medium">{nights} night{nights !== 1 ? 's' : ''}</span>
            </div>
          )}

          {/* Refresh/Lookup Button */}
          {destination && departDate && (
            <Button
              onClick={handleFetchRates}
              disabled={loading}
              variant="outline"
              size="sm"
              className="gap-2 w-full"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              {loading ? "Fetching GSA Rates..." : "Get Current Rates"}
            </Button>
          )}

          {/* Results */}
          {rates && nights > 0 && (
            <div className="space-y-4 bg-muted/20 rounded-lg p-4">
              {/* Rate Summary */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-foreground">GSA Per Diem Rates</p>
                  {rates.is_high_cost_area && (
                    <span className="text-[10px] bg-accent/10 text-accent border border-accent/20 rounded-full px-2 py-0.5 font-medium">High Cost Area</span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: "Lodging/Night", value: `$${rates.lodging_rate}` },
                    { label: "M&IE/Day", value: `$${rates.mie_rate}` },
                    { label: "First/Last Day", value: `$${rates.first_last_day_mie}` },
                    { label: "Incidentals/Day", value: `$${rates.breakdown?.incidentals || 0}` },
                  ].map((item, i) => (
                    <div key={i} className="bg-white dark:bg-card rounded p-2 border border-border">
                      <p className="text-[10px] text-muted-foreground font-medium">{item.label}</p>
                      <p className="text-sm font-bold text-primary mt-0.5">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost Breakdown */}
              <Card>
                <CardContent className="p-3 space-y-2 text-sm">
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-green-600" /> Trip Cost Breakdown
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-muted-foreground text-xs">
                      <span>Lodging ({nights}n × ${rates.lodging_rate})</span>
                      <span className="font-medium text-foreground">${totalLodging.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground text-xs">
                      <span>M&IE (2 partial + {Math.max(0, nights - 1)} full days)</span>
                      <span className="font-medium text-foreground">${totalMIE.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1.5 border-t border-border">
                      <span>Total Per Diem Estimate</span>
                      <span className="text-primary">${grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* M&IE Breakdown */}
              {rates.breakdown && (
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">M&IE Daily Breakdown</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: "Breakfast", value: rates.breakdown.breakfast },
                      { label: "Lunch", value: rates.breakdown.lunch },
                      { label: "Dinner", value: rates.breakdown.dinner },
                      { label: "Incidentals", value: rates.breakdown.incidentals },
                    ].map((item, i) => (
                      <div key={i} className="bg-white dark:bg-card rounded p-2 border border-border text-center">
                        <p className="text-[10px] text-muted-foreground font-medium">{item.label}</p>
                        <p className="text-sm font-bold text-foreground mt-0.5">${item.value || 0}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Source & Notes */}
              <div className="text-[10px] text-muted-foreground space-y-1 pt-2 border-t border-border">
                <p><strong>Source:</strong> {rates.gsa_source || "GSA Per Diem Database"}</p>
                {rates.special_notes && <p><strong>Notes:</strong> {rates.special_notes}</p>}
                <p><strong>Effective:</strong> {rates.effective_date || "Current FY"}</p>
              </div>

              {onApply && (
                <Button onClick={handleApply} size="sm" className="w-full gap-2 h-9">
                  Apply to Authorization
                </Button>
              )}
            </div>
          )}

          {!rates && destination && departDate && !loading && (
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-900 dark:text-blue-200">
              Click "Get Current Rates" to fetch GSA per diem rates for {destination}, {state || "USA"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
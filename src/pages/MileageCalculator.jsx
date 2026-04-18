import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { MapPin, Loader2, Navigation, DollarSign, Car, RotateCcw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

// Current DoD/IRS POV mileage rates (JTR cents per mile)
const RATES = {
  pov_car:        0.67,   // IRS standard business rate FY2024/2025
  pov_motorcycle: 0.21,
  pov_airplane:   1.32,
};

const RATE_LABELS = {
  pov_car:        "POV – Automobile",
  pov_motorcycle: "POV – Motorcycle",
  pov_airplane:   "POV – Airplane",
};

export default function MileageCalculator() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [roundTrip, setRoundTrip] = useState(false);
  const [vehicleType, setVehicleType] = useState("pov_car");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleCalculate = async () => {
    if (!origin || !destination) return;
    setLoading(true);
    setResult(null);

    const data = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD travel distance estimator. Estimate the driving distance between these two locations using your knowledge of US and international geography.

Origin: ${origin}
Destination: ${destination}

Provide realistic driving distances (not straight-line/as-the-crow-flies). If one or both locations are military installations, use their approximate location.

Respond with:
- distance_miles: estimated driving distance one-way in miles (number)
- distance_km: estimated driving distance in kilometers (number)
- estimated_drive_time_hours: realistic driving time in hours (number, e.g. 2.5)
- route_notes: brief note about the route or major highways (string)
- origin_resolved: the resolved location name (string)
- destination_resolved: the resolved location name (string)
- confidence: "high", "medium", or "low" based on how well-known these locations are`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          distance_miles:          { type: "number" },
          distance_km:             { type: "number" },
          estimated_drive_time_hours: { type: "number" },
          route_notes:             { type: "string" },
          origin_resolved:         { type: "string" },
          destination_resolved:    { type: "string" },
          confidence:              { type: "string" },
        }
      }
    });

    setResult(data);
    setLoading(false);
  };

  const miles = result ? (roundTrip ? result.distance_miles * 2 : result.distance_miles) : 0;
  const rate  = RATES[vehicleType];
  const reimbursement = miles * rate;
  const driveHours = result ? (roundTrip ? result.estimated_drive_time_hours * 2 : result.estimated_drive_time_hours) : 0;

  const confidenceColor = {
    high:   "text-green-700 bg-green-50 border-green-200",
    medium: "text-yellow-700 bg-yellow-50 border-yellow-200",
    low:    "text-red-700 bg-red-50 border-red-200",
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold">Mileage Reimbursement Calculator</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          POV mileage calculator · JTR-compliant rates · AI-powered distance estimation
        </p>
      </div>

      {/* Input Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Navigation className="w-4 h-4 text-primary" /> Trip Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Starting Location *</Label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  value={origin}
                  onChange={e => setOrigin(e.target.value)}
                  placeholder="e.g. Fort Bragg, NC or Raleigh, NC"
                  className="h-9 text-sm pl-8"
                  onKeyDown={e => e.key === "Enter" && handleCalculate()}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Destination *</Label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-accent" />
                <Input
                  value={destination}
                  onChange={e => setDestination(e.target.value)}
                  placeholder="e.g. Pentagon, Arlington, VA"
                  className="h-9 text-sm pl-8"
                  onKeyDown={e => e.key === "Enter" && handleCalculate()}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Vehicle Type</Label>
              <select
                value={vehicleType}
                onChange={e => setVehicleType(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {Object.entries(RATE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v} (${RATES[k].toFixed(2)}/mi)</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="roundtrip"
                checked={roundTrip}
                onCheckedChange={setRoundTrip}
              />
              <Label htmlFor="roundtrip" className="text-sm cursor-pointer">Round Trip</Label>
            </div>
          </div>

          <Button
            onClick={handleCalculate}
            disabled={loading || !origin || !destination}
            className="gap-2 w-full sm:w-auto"
          >
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Estimating distance...</>
              : <><Car className="w-4 h-4" /> Calculate Reimbursement</>
            }
          </Button>
        </CardContent>
      </Card>

      {/* Current Rates Info */}
      <Card className="border-primary/10 bg-primary/5">
        <CardContent className="py-3 px-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">JTR Mileage Rates (FY2025): </span>
              POV Automobile — $0.67/mi · POV Motorcycle — $0.21/mi · POV Airplane — $1.32/mi.
              Rates per Joint Travel Regulations and IRS Rev. Proc. 2024-25.
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <>
          {/* Route Summary */}
          <div className="flex items-center gap-3 text-sm">
            <span className="font-medium text-foreground">{result.origin_resolved}</span>
            <div className="flex items-center gap-1 text-muted-foreground">
              <div className="h-px w-6 bg-border" />
              {roundTrip && <RotateCcw className="w-3 h-3" />}
              <Navigation className="w-3.5 h-3.5 text-primary" />
              <div className="h-px w-6 bg-border" />
            </div>
            <span className="font-medium text-foreground">{result.destination_resolved}</span>
            {result.confidence && (
              <span className={`text-[10px] border rounded-full px-2 py-0.5 font-medium ml-auto ${confidenceColor[result.confidence] || confidenceColor.medium}`}>
                {result.confidence} confidence
              </span>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: roundTrip ? "Total Miles (RT)" : "One-Way Miles", value: `${miles.toFixed(1)} mi`, sub: `${(miles * 1.609).toFixed(1)} km`, color: "text-primary" },
              { label: "Drive Time", value: `${Math.floor(driveHours)}h ${Math.round((driveHours % 1) * 60)}m`, sub: roundTrip ? "round trip" : "one-way", color: "text-blue-700" },
              { label: "Rate", value: `$${rate.toFixed(2)}/mi`, sub: RATE_LABELS[vehicleType], color: "text-yellow-700" },
              { label: "Total Reimbursement", value: `$${reimbursement.toFixed(2)}`, sub: "JTR-authorized", color: "text-green-700" },
            ].map((item, i) => (
              <Card key={i} className={i === 3 ? "border-green-200 bg-green-50/50" : ""}>
                <CardContent className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">{item.label}</p>
                  <p className={`text-xl font-bold mt-1 ${item.color}`}>{item.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{item.sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Detailed Breakdown */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-600" /> Reimbursement Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-muted-foreground">Distance ({roundTrip ? "round trip" : "one-way"})</span>
                <span className="font-medium">{miles.toFixed(1)} miles</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-muted-foreground">Mileage Rate ({RATE_LABELS[vehicleType]})</span>
                <span className="font-medium">${rate.toFixed(2)} / mile</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-muted-foreground">Calculation</span>
                <span className="font-medium">{miles.toFixed(1)} × ${rate.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-base">
                <span>Total POV Reimbursement</span>
                <span className="text-green-700">${reimbursement.toFixed(2)}</span>
              </div>
              {result.route_notes && (
                <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                  <span className="font-medium">Route notes:</span> {result.route_notes}
                </p>
              )}
            </CardContent>
          </Card>

          <p className="text-[11px] text-muted-foreground">
            * Distance is AI-estimated and may vary from actual odometer readings. Always record actual miles driven on your travel voucher per JTR Ch. 3.
          </p>
        </>
      )}
    </div>
  );
}
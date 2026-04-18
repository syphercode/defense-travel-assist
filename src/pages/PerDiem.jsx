import { MapPin, Bot, Calculator, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PerDiemLookup from "@/components/shared/PerDiemLookup";
import PerDiemCalculator from "@/components/shared/PerDiemCalculator";
import PolicyValidator from "@/components/shared/PolicyValidator";
import { useState } from "react";

export default function PerDiem() {
  const [calculatorResult, setCalculatorResult] = useState(null);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold">Per Diem & Travel Rate Tools</h2>
        <p className="text-sm text-muted-foreground mt-0.5">AI-powered GSA/DoD rate lookups with automatic calculations · JTR-compliant</p>
      </div>

      {/* Smart Calculator */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Calculator className="w-4 h-4 text-primary" /> Smart Per Diem Calculator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PerDiemCalculator 
            onApply={setCalculatorResult}
            initialData={{ collapsed: false }}
          />
        </CardContent>
      </Card>

      {/* Policy Validator */}
      {calculatorResult && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Policy Compliance Check
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PolicyValidator
              rateData={calculatorResult.rates}
              calculationData={{
                nights: calculatorResult.nights,
                total_lodging: calculatorResult.total_lodging,
                total_mie: calculatorResult.total_mie,
                estimated_total: calculatorResult.estimated_total,
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Manual Lookup */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" /> Manual Rate Lookup
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PerDiemLookup />
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Bot className="w-3.5 h-3.5 text-accent" />
        All rates are AI-sourced from current GSA/DoD per diem schedules. Always verify against official GSA.gov before submitting reimbursement claims.
      </div>
    </div>
  );
}
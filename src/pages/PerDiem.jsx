import { MapPin, Bot } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PerDiemLookup from "@/components/shared/PerDiemLookup";

export default function PerDiem() {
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
        <CardContent>
          <PerDiemLookup />
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Bot className="w-3.5 h-3.5 text-accent" />
        Rates are AI-sourced from GSA/DoD per diem schedules. Always verify against official GSA.gov for reimbursement claims.
      </div>
    </div>
  );
}
import { AlertCircle, AlertTriangle, CheckCircle, Info, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/**
 * PolicyValidator: Analyzes per diem claims against GSA/JTR policies
 * and flags potential violations or overages.
 * 
 * Props:
 *  - rateData: { destination, lodging_rate, mie_rate, is_high_cost_area, ... }
 *  - calculationData: { nights, total_lodging, total_mie, estimated_total, ... }
 *  - claimData: { actual_lodging, actual_mie, actual_total } (optional, for voucher validation)
 */

const GSA_THRESHOLDS = {
  // CONUS standard rates (FY2026)
  max_lodging_standard: 140,
  max_mie_standard: 64,
  max_mie_first_last: 48, // 75% of standard
  
  // OCONUS standard rates
  max_lodging_oconus: 200,
  max_mie_oconus: 80,
  
  // High-cost area premium (up to)
  high_cost_lodging_premium: 80, // Can go up to 220 in high-cost areas
  high_cost_mie_premium: 20,
  
  // Trip duration flags
  max_consecutive_days_no_approval: 30,
  max_annual_travel_days: 365,
  
  // Single day maximum (entire trip)
  max_per_diem_per_day: 500,
  
  // Anomaly detection
  flagged_expense_ratio: 1.5, // Flag if expenses are 150% above estimate
};

export default function PolicyValidator({ rateData, calculationData, claimData }) {
  if (!rateData || !calculationData) return null;

  const violations = [];
  const warnings = [];
  const compliant = [];

  // Extract data
  const { lodging_rate, mie_rate, is_high_cost_area, is_military_installation, gsa_source } = rateData;
  const { nights, total_lodging, total_mie, estimated_total } = calculationData;
  const isOCONUS = gsa_source?.includes("OCONUS") || gsa_source?.includes("International");

  // ============ LODGING RATE CHECKS ============
  const lodgingThreshold = isOCONUS 
    ? GSA_THRESHOLDS.max_lodging_oconus 
    : is_high_cost_area 
      ? GSA_THRESHOLDS.max_lodging_standard + GSA_THRESHOLDS.high_cost_lodging_premium
      : GSA_THRESHOLDS.max_lodging_standard;

  if (lodging_rate > lodgingThreshold) {
    violations.push({
      type: "critical",
      title: "Lodging Rate Exceeds GSA Maximum",
      desc: `Rate of $${lodging_rate}/night exceeds ${is_high_cost_area ? "high-cost area" : "standard"} GSA threshold of $${lodgingThreshold}/night. Excess may not be reimbursed.`,
      icon: AlertCircle,
    });
  } else if (lodging_rate > lodgingThreshold * 0.9) {
    warnings.push({
      type: "warning",
      title: "Lodging Rate Near GSA Maximum",
      desc: `Rate of $${lodging_rate}/night is approaching GSA threshold ($${lodgingThreshold}/night). Plan for potential partial reimbursement.`,
      icon: AlertTriangle,
    });
  } else {
    compliant.push({
      type: "compliant",
      title: "Lodging Rate Compliant",
      desc: `$${lodging_rate}/night is within GSA limits ($${lodgingThreshold} max).`,
      icon: CheckCircle,
    });
  }

  // ============ M&IE RATE CHECKS ============
  const mieThreshold = isOCONUS 
    ? GSA_THRESHOLDS.max_mie_oconus 
    : is_high_cost_area 
      ? GSA_THRESHOLDS.max_mie_standard + GSA_THRESHOLDS.high_cost_mie_premium
      : GSA_THRESHOLDS.max_mie_standard;

  if (mie_rate > mieThreshold) {
    violations.push({
      type: "critical",
      title: "M&IE Rate Exceeds GSA Maximum",
      desc: `Rate of $${mie_rate}/day exceeds GSA threshold of $${mieThreshold}/day. Overage will not be reimbursed.`,
      icon: AlertCircle,
    });
  } else if (mie_rate > mieThreshold * 0.95) {
    warnings.push({
      type: "warning",
      title: "M&IE Rate at GSA Ceiling",
      desc: `Rate of $${mie_rate}/day is at or very near GSA maximum ($${mieThreshold}/day).`,
      icon: AlertTriangle,
    });
  } else {
    compliant.push({
      type: "compliant",
      title: "M&IE Rate Compliant",
      desc: `$${mie_rate}/day is within GSA limits ($${mieThreshold} max).`,
      icon: CheckCircle,
    });
  }

  // ============ TRIP DURATION CHECKS ============
  if (nights > GSA_THRESHOLDS.max_consecutive_days_no_approval) {
    warnings.push({
      type: "warning",
      title: "Extended Trip Duration",
      desc: `Trip exceeds ${GSA_THRESHOLDS.max_consecutive_days_no_approval} consecutive days. Extended travel may require additional commander or finance approval.`,
      icon: AlertTriangle,
    });
  } else {
    compliant.push({
      type: "compliant",
      title: "Trip Duration Within Policy",
      desc: `${nights} nights is within standard approval limits.`,
      icon: CheckCircle,
    });
  }

  // ============ DAILY PER DIEM AGGREGATE CHECK ============
  const dailyAverage = estimated_total / Math.max(nights, 1);
  if (dailyAverage > GSA_THRESHOLDS.max_per_diem_per_day) {
    violations.push({
      type: "critical",
      title: "Daily Per Diem Exceeds Maximum",
      desc: `Average daily per diem of $${dailyAverage.toFixed(2)} exceeds $${GSA_THRESHOLDS.max_per_diem_per_day} limit.`,
      icon: AlertCircle,
    });
  }

  // ============ CLAIMED VS ESTIMATED (Voucher Validation) ============
  if (claimData && claimData.actual_total) {
    const overage = claimData.actual_total - estimated_total;
    const overagePercent = (overage / estimated_total) * 100;

    if (overage > 0) {
      if (overagePercent > 25) {
        violations.push({
          type: "critical",
          title: "Claimed Amount Significantly Exceeds Authorization",
          desc: `Actual claim of $${claimData.actual_total.toFixed(2)} exceeds authorized estimate of $${estimated_total.toFixed(2)} by ${overagePercent.toFixed(1)}%. Overage will require AO justification.`,
          icon: AlertCircle,
        });
      } else if (overagePercent > 10) {
        warnings.push({
          type: "warning",
          title: "Claimed Amount Exceeds Authorization",
          desc: `Actual claim of $${claimData.actual_total.toFixed(2)} exceeds estimate by ${overagePercent.toFixed(1)}%. Be prepared to justify the difference.`,
          icon: AlertTriangle,
        });
      } else {
        compliant.push({
          type: "compliant",
          title: "Claim Within Estimate",
          desc: `Claimed amount is only ${overagePercent.toFixed(1)}% above estimate—within normal variance.`,
          icon: CheckCircle,
        });
      }
    } else if (overage < 0) {
      compliant.push({
        type: "compliant",
        title: "Claim Under Estimate",
        desc: `Actual claim is $${Math.abs(overage).toFixed(2)} below estimate. No overage concerns.`,
        icon: CheckCircle,
      });
    }
  }

  // ============ HIGH-COST AREA & SPECIAL LOCATION RULES ============
  if (is_high_cost_area) {
    compliant.push({
      type: "info",
      title: "High-Cost Area Rate Applied",
      desc: "Enhanced GSA rates are authorized for this high-cost destination. Keep receipts for all lodging claims.",
      icon: Info,
    });
  }

  if (is_military_installation) {
    compliant.push({
      type: "info",
      title: "Military Installation Rates",
      desc: "DoD rates apply to this military installation. Use official military lodging when available per policy.",
      icon: Info,
    });
  }

  // ============ RENDER ============
  const all_flags = [...violations, ...warnings, ...compliant];
  const hasViolations = violations.length > 0;
  const hasWarnings = warnings.length > 0;

  const summaryColor = hasViolations ? "border-destructive/50 bg-destructive/5" : hasWarnings ? "border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950/20" : "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/20";
  const summaryTextColor = hasViolations ? "text-destructive" : hasWarnings ? "text-yellow-800 dark:text-yellow-200" : "text-green-800 dark:text-green-200";

  return (
    <div className="space-y-3">
      {/* Summary Banner */}
      <div className={`border rounded-lg p-3 ${summaryColor}`}>
        <p className={`text-sm font-semibold ${summaryTextColor} flex items-center gap-2`}>
          {hasViolations ? (
            <>
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              Policy Violations Detected
            </>
          ) : hasWarnings ? (
            <>
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              Compliance Warnings
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              All Policies Compliant
            </>
          )}
        </p>
        {all_flags.length > 0 && (
          <p className={`text-xs mt-1 ${hasViolations ? "text-destructive/80" : hasWarnings ? "text-yellow-700 dark:text-yellow-300" : "text-green-700 dark:text-green-300"}`}>
            {violations.length > 0 && `${violations.length} violation${violations.length !== 1 ? 's' : ''}`}
            {violations.length > 0 && warnings.length > 0 && ", "}
            {warnings.length > 0 && `${warnings.length} warning${warnings.length !== 1 ? 's' : ''}`}
            {(violations.length > 0 || warnings.length > 0) && compliant.length > 0 && ", "}
            {compliant.length > 0 && `${compliant.length} compliant`}
          </p>
        )}
      </div>

      {/* Detail Cards */}
      <div className="space-y-2">
        {violations.map((flag, i) => (
          <FlagCard key={`v-${i}`} flag={flag} />
        ))}
        {warnings.map((flag, i) => (
          <FlagCard key={`w-${i}`} flag={flag} />
        ))}
        {compliant.filter(c => c.type !== "info").map((flag, i) => (
          <FlagCard key={`c-${i}`} flag={flag} />
        ))}
        {compliant.filter(c => c.type === "info").map((flag, i) => (
          <FlagCard key={`i-${i}`} flag={flag} />
        ))}
      </div>
    </div>
  );
}

function FlagCard({ flag }) {
  const Icon = flag.icon;
  const bgColor = flag.type === "critical"
    ? "bg-destructive/5 border-destructive/20"
    : flag.type === "warning"
    ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800"
    : flag.type === "info"
    ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
    : "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800";

  const textColor = flag.type === "critical"
    ? "text-destructive"
    : flag.type === "warning"
    ? "text-yellow-800 dark:text-yellow-200"
    : flag.type === "info"
    ? "text-blue-800 dark:text-blue-200"
    : "text-green-800 dark:text-green-200";

  return (
    <Card className={`border ${bgColor}`}>
      <CardContent className="p-3">
        <div className="flex gap-3">
          <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${textColor}`} />
          <div className="flex-1">
            <p className={`text-sm font-semibold ${textColor}`}>{flag.title}</p>
            <p className="text-xs text-foreground/70 mt-1">{flag.desc}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
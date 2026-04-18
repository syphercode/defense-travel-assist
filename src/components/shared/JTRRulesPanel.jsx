import { ShieldCheck, ShieldAlert, AlertTriangle, XCircle, CheckCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// ── Tag Badge ──────────────────────────────────────────────────────────────────
export function JTRTagBadge({ tag, size = "sm" }) {
  if (!tag) return null;
  const isGreen = tag === "Green";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium
      ${size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"}
      ${isGreen
        ? "bg-green-100 text-green-800 border-green-200"
        : "bg-yellow-100 text-yellow-800 border-yellow-200"}`}
    >
      {isGreen
        ? <ShieldCheck className="w-3 h-3" />
        : <ShieldAlert className="w-3 h-3" />
      }
      JTR: {tag}
    </span>
  );
}

// ── Full Panel ─────────────────────────────────────────────────────────────────
export default function JTRRulesPanel({ result, loading, onRerun }) {
  if (loading) {
    return (
      <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl border border-border">
        <Loader2 className="w-4 h-4 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Running JTR rules engine…</p>
      </div>
    );
  }

  if (!result) return null;

  const isGreen = result.jtr_tag === "Green";

  return (
    <div className={`rounded-xl border p-4 space-y-3
      ${isGreen ? "border-green-200 bg-green-50/60" : "border-yellow-200 bg-yellow-50/60"}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {isGreen
            ? <ShieldCheck className="w-5 h-5 text-green-600" />
            : <ShieldAlert className="w-5 h-5 text-yellow-600" />
          }
          <div>
            <p className={`text-sm font-bold ${isGreen ? "text-green-800" : "text-yellow-800"}`}>
              {isGreen ? "Auto-Approval Eligible" : "Manual Review Required"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {result.rules_checked} JTR rules checked
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <JTRTagBadge tag={result.jtr_tag} size="md" />
          {onRerun && (
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onRerun}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Summary */}
      <p className="text-xs text-muted-foreground leading-relaxed">{result.summary}</p>

      {/* Violations */}
      {result.failures?.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-destructive uppercase tracking-wide flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" /> Violations ({result.failures.length})
          </p>
          {result.failures.map((f, i) => (
            <div key={i} className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold text-red-700 font-mono">{f.flag}</p>
                <p className="text-xs text-red-800">{f.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Warnings */}
      {result.warnings?.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-yellow-700 uppercase tracking-wide flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Warnings ({result.warnings.length})
          </p>
          {result.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 bg-yellow-50 border border-yellow-100 rounded-lg px-3 py-2">
              <AlertTriangle className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold text-yellow-700 font-mono">{w.flag}</p>
                <p className="text-xs text-yellow-800">{w.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Green pass */}
      {isGreen && (
        <div className="flex items-center gap-2 bg-green-100 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
          <p className="text-xs text-green-800">No violations found. This authorization qualifies for streamlined approval.</p>
        </div>
      )}
    </div>
  );
}
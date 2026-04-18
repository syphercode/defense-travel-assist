import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function StatsCard({ title, value, subtitle, icon: Icon, trend, trendValue, color = "primary", onClick }) {
  const colorMap = {
    primary: "bg-primary/8 text-primary border-primary/15",
    success: "bg-green-50 text-green-700 border-green-100",
    warning: "bg-yellow-50 text-yellow-700 border-yellow-100",
    danger: "bg-red-50 text-red-700 border-red-100",
    accent: "bg-accent/10 text-accent border-accent/20",
  };

  const iconColor = colorMap[color] || colorMap.primary;

  return (
    <div
      className={`bg-card rounded-xl border border-border p-5 hover:shadow-md transition-all duration-200 ${onClick ? "cursor-pointer" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1 font-inter">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 border ${iconColor}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(trend || trendValue) && (
        <div className="flex items-center gap-1 mt-3">
          {trend === "up" && <TrendingUp className="w-3.5 h-3.5 text-green-600" />}
          {trend === "down" && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
          {trend === "neutral" && <Minus className="w-3.5 h-3.5 text-muted-foreground" />}
          <span className={`text-[11px] font-medium ${trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-muted-foreground"}`}>
            {trendValue}
          </span>
        </div>
      )}
    </div>
  );
}
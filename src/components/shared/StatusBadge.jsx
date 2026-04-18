const statusConfig = {
  "Draft":        { classes: "bg-gray-100 text-gray-800 border-gray-200", dot: "bg-gray-400" },
  "Submitted":    { classes: "bg-blue-100 text-blue-800 border-blue-200", dot: "bg-blue-500" },
  "Pending AO":   { classes: "bg-yellow-100 text-yellow-800 border-yellow-200", dot: "bg-yellow-500" },
  "Under Review": { classes: "bg-orange-100 text-orange-800 border-orange-200", dot: "bg-orange-500" },
  "Approved":     { classes: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-500" },
  "Rejected":     { classes: "bg-red-100 text-red-800 border-red-200", dot: "bg-red-500" },
  "Cancelled":    { classes: "bg-gray-100 text-gray-600 border-gray-200", dot: "bg-gray-400" },
  "Completed":    { classes: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-600" },
  "Paid":         { classes: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-600" },
  "action_required": { classes: "bg-red-100 text-red-800 border-red-200", dot: "bg-red-500" },
  "info":         { classes: "bg-blue-100 text-blue-800 border-blue-200", dot: "bg-blue-500" },
  "success":      { classes: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-500" },
  "warning":      { classes: "bg-yellow-100 text-yellow-800 border-yellow-200", dot: "bg-yellow-500" },
};

export default function StatusBadge({ status, size = "sm" }) {
  const config = statusConfig[status] || { classes: "bg-gray-100 text-gray-800 border-gray-200", dot: "bg-gray-400" };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${size === "sm" ? "text-[11px]" : "text-xs"} ${config.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />
      {status}
    </span>
  );
}
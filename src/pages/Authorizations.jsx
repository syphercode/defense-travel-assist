import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Plus, Search, Filter, FileText, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import StatusBadge from "@/components/shared/StatusBadge";
import AuthorizationModal from "@/components/shared/AuthorizationModal";
import { format } from "date-fns";

const STATUSES = ["All", "Draft", "Submitted", "Pending AO", "Approved", "Rejected", "Completed"];
const TYPES = ["All", "TDY", "PCS", "Local", "Training", "Conference", "Medical"];

export default function Authorizations() {
  const [auths, setAuths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedAuth, setSelectedAuth] = useState(null);

  useEffect(() => {
    base44.entities.TravelAuthorization.list("-created_date", 50)
      .then(setAuths).finally(() => setLoading(false));
  }, []);

  const filtered = auths.filter(a => {
    const matchSearch = !search ||
      (a.destination_city || "").toLowerCase().includes(search.toLowerCase()) ||
      (a.purpose || "").toLowerCase().includes(search.toLowerCase()) ||
      (a.document_number || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "All" || a.status === statusFilter;
    const matchType = typeFilter === "All" || a.trip_type === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Travel Authorizations</h2>
          <p className="text-sm text-muted-foreground">{auths.length} total documents</p>
        </div>
        <Link to="/authorizations/new">
          <Button className="gap-2">
            <Plus className="w-4 h-4" /> New Authorization
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by destination, purpose, or doc #..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 h-9 text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36 h-9 text-sm">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Document #</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Destination</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Dates</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Est. Cost</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array(7).fill(0).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-muted rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">No authorizations found</p>
                      <Link to="/authorizations/new">
                        <Button variant="outline" size="sm" className="mt-3 gap-2">
                          <Plus className="w-3.5 h-3.5" /> Create One
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ) : filtered.map((auth) => (
                  <tr key={auth.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedAuth(auth)}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-primary font-medium">
                        {auth.document_number || `DRAFT-${auth.id?.slice(-6).toUpperCase()}`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium text-foreground">{auth.destination_city || "—"}</span>
                        {auth.destination_state && <span className="text-muted-foreground">{auth.destination_state}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-secondary text-secondary-foreground rounded px-2 py-0.5 font-medium">
                        {auth.trip_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {auth.departure_date && format(new Date(auth.departure_date), "MMM d")} –{" "}
                      {auth.return_date && format(new Date(auth.return_date), "MMM d, yy")}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {auth.estimated_cost ? `$${auth.estimated_cost.toLocaleString()}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={auth.status} />
                    </td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <Link to={`/authorizations/${auth.id}`}>
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-primary">View</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {selectedAuth && <AuthorizationModal auth={selectedAuth} onClose={() => setSelectedAuth(null)} />}
    </div>
  );
}
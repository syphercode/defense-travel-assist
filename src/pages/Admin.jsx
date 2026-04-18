import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Users, Shield, FileText, Receipt, Settings, AlertTriangle, CheckCircle, UserCheck, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "@/components/shared/StatusBadge";
import StatsCard from "@/components/shared/StatsCard";
import ApprovalRulesConfig from "@/components/admin/ApprovalRulesConfig";
import TravelerModal from "@/components/shared/TravelerModal";
import AuthorizationModal from "@/components/shared/AuthorizationModal";
import { useToast } from "@/components/ui/use-toast";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [auths, setAuths] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedTraveler, setSelectedTraveler] = useState(null);
  const [selectedAuth, setSelectedAuth] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([
      base44.entities.TravelAuthorization.list("-created_date", 20),
      base44.entities.Voucher.list("-created_date", 20),
    ]).then(([a, v]) => {
      setUsers([]); // Demo mode - no users list available
      setAuths(a);
      setVouchers(v);
      setCurrentUser({ email: 'demo@dts.mil', full_name: 'Demo User', role: 'admin' });
    }).catch(err => {
      console.error('Error loading data:', err);
      setUsers([]);
    }).finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    await base44.entities.User.update(userId, { role: newRole });
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    toast({ title: "Role Updated", description: `User role updated to ${newRole}.` });
  };

  const totalSpend = vouchers.filter(v => v.status === "Paid").reduce((s, v) => s + (v.total_claimed || 0), 0);
  const highRisk = auths.filter(a => (a.risk_score || 0) > 70).length;
  const pendingDocs = auths.filter(a => a.status === "Submitted" || a.status === "Pending AO").length + vouchers.filter(v => v.status === "Submitted").length;

  if (currentUser?.role !== "admin") {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-foreground">Access Restricted</h3>
          <p className="text-sm text-muted-foreground mt-1">Admin access required to view this panel.</p>
        </div>
      </div>
    );
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h2 className="text-xl font-bold">DTA Admin Panel</h2>
            <p className="text-sm text-muted-foreground">Defense Travel Administrator — System Management</p>
          </div>
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {[{ id: "overview", label: "Overview", icon: Shield }, { id: "workflow", label: "Workflow Rules", icon: Zap }].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${activeTab === tab.id ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <tab.icon className="w-3.5 h-3.5" />{tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "workflow" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" /> Automated Approval Workflow Engine
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ApprovalRulesConfig />
          </CardContent>
        </Card>
      )}

      {activeTab === "overview" && <>

      {/* System Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Users" value={users.length} icon={Users} color="primary" />
        <StatsCard title="Pending Docs" value={pendingDocs} icon={FileText} color={pendingDocs > 0 ? "warning" : "success"} />
        <StatsCard title="High Risk Auths" value={highRisk} icon={AlertTriangle} color={highRisk > 0 ? "danger" : "success"} />
        <StatsCard title="Total Paid" value={`$${totalSpend.toLocaleString()}`} icon={CheckCircle} color="success" />
      </div>

      {/* User Management */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary" /> User Role Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Name</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Email</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Current Role</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setSelectedTraveler(u)}>
                    <td className="px-4 py-3 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        u.role === "admin" ? "bg-destructive/10 text-destructive" :
                        u.role === "ao" ? "bg-yellow-100 text-yellow-800" :
                        "bg-secondary text-secondary-foreground"
                      }`}>{u.role || "user"}</span>
                    </td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <Select
                        value={u.role || "user"}
                        onValueChange={v => handleRoleChange(u.id, v)}
                        disabled={u.id === currentUser?.id}
                      >
                        <SelectTrigger className="w-36 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">Traveler</SelectItem>
                          <SelectItem value="ao">Approving Official</SelectItem>
                          <SelectItem value="finance">Finance</SelectItem>
                          <SelectItem value="admin">DTA / Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Recent High-Risk */}
      {highRisk > 0 && (
        <Card className="border-red-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> High-Risk Authorizations (AI Flagged)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {auths.filter(a => (a.risk_score || 0) > 70).map(a => (
                <div key={a.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                  <div>
                    <p className="text-sm font-medium">{a.traveler_name} → {a.destination_city}</p>
                    <p className="text-xs text-muted-foreground">{a.document_number} · {a.ai_notes}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-destructive">Risk: {a.risk_score}</span>
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent All Authorizations */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" /> All Recent Authorizations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Traveler</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Destination</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Type</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cost</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Risk</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
               {auths.slice(0, 10).map(a => (
                 <tr key={a.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setSelectedAuth(a)}>
                   <td className="px-4 py-3 font-medium">{a.traveler_name || "—"}</td>
                   <td className="px-4 py-3">{a.destination_city || "—"}</td>
                   <td className="px-4 py-3 text-xs"><span className="bg-secondary px-1.5 py-0.5 rounded">{a.trip_type}</span></td>
                   <td className="px-4 py-3">{a.estimated_cost ? `$${a.estimated_cost.toLocaleString()}` : "—"}</td>
                   <td className="px-4 py-3">
                     {a.risk_score !== undefined ? (
                       <span className={`text-xs font-medium ${a.risk_score > 70 ? "text-destructive" : a.risk_score > 40 ? "text-yellow-700" : "text-green-700"}`}>
                         {a.risk_score}
                       </span>
                     ) : "—"}
                   </td>
                   <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                 </tr>
               ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      </>}

      {selectedTraveler && <TravelerModal traveler={selectedTraveler} onClose={() => setSelectedTraveler(null)} />}
      {selectedAuth && <AuthorizationModal auth={selectedAuth} onClose={() => setSelectedAuth(null)} />}
      </div>
      );
      }
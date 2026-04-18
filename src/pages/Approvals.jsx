import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { CheckSquare, Clock, CheckCircle, XCircle, FileText, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "@/components/shared/StatusBadge";
import ApprovalDetailModal from "@/components/shared/ApprovalDetailModal";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function Approvals() {
  const [auths, setAuths] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState({});
  const [actioning, setActioning] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([
      base44.entities.TravelAuthorization.filter({ status: "Submitted" }),
      base44.entities.TravelAuthorization.filter({ status: "Pending AO" }),
      base44.entities.Voucher.filter({ status: "Submitted" }),
    ]).then(([a1, a2, v]) => {
      setAuths([...a1, ...a2]);
      setVouchers(v);
      setUser({ email: 'demo@dts.mil', full_name: 'Demo User', role: 'admin' });
    }).catch(err => {
      console.error('Error loading data:', err);
    }).finally(() => setLoading(false));
  }, []);

  const handleAction = async (type, id, action, currentStatus, commentText = "") => {
    setActioning(a => ({ ...a, [`${type}-${id}`]: true }));
    const newStatus = action === "approve" ? "Approved" : "Rejected";

    if (type === "auth") {
      await base44.entities.TravelAuthorization.update(id, {
        status: newStatus,
        rejection_reason: action === "reject" ? commentText : undefined,
        approval_date: action === "approve" ? new Date().toISOString().split("T")[0] : undefined,
      });
      setAuths(prev => prev.filter(a => a.id !== id));
    } else {
      await base44.entities.Voucher.update(id, { status: newStatus });
      setVouchers(prev => prev.filter(v => v.id !== id));
    }

    await base44.entities.ApprovalAction.create({
      document_id: id,
      document_type: type === "auth" ? "Authorization" : "Voucher",
      action: newStatus,
      actor_name: user?.full_name || "",
      actor_email: user?.email || "",
      actor_role: "AO",
      comments: commentText || "",
      action_date: new Date().toISOString(),
      previous_status: currentStatus,
      new_status: newStatus,
    });

    toast({ title: `${type === "auth" ? "Authorization" : "Voucher"} ${newStatus}`, description: `Action completed successfully.` });
    setSelectedItem(null);
    setSelectedType(null);
    setActioning(a => ({ ...a, [`${type}-${id}`]: false }));
  };

  const pendingTotal = auths.length + vouchers.length;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Pending Approvals</h2>
          <p className="text-sm text-muted-foreground">
            {pendingTotal} item{pendingTotal !== 1 ? "s" : ""} awaiting your action
          </p>
        </div>
        {pendingTotal > 0 && (
          <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-1.5">
            <Clock className="w-4 h-4 text-yellow-600" />
            <span className="text-sm font-medium text-yellow-700">{pendingTotal} pending</span>
          </div>
        )}
      </div>

      {pendingTotal === 0 && (
        <div className="text-center py-20">
          <CheckCircle className="w-14 h-14 text-green-500/40 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">All caught up!</h3>
          <p className="text-sm text-muted-foreground mt-1">No items pending approval at this time.</p>
        </div>
      )}

      {auths.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <FileText className="w-4 h-4" /> Travel Authorizations ({auths.length})
          </h3>
          {auths.map(auth => (
           <Card key={auth.id} className="border-yellow-200/70 cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setSelectedItem(auth); setSelectedType("auth"); }}>
             <CardContent className="p-4">
               <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                 <div className="flex-1 min-w-0">
                   <div className="flex items-center gap-2 mb-1">
                     <span className="font-semibold text-foreground">{auth.traveler_name}</span>
                     <span className="text-muted-foreground">→</span>
                     <span className="font-medium">{auth.destination_city}, {auth.destination_state}</span>
                     <StatusBadge status={auth.status} />
                   </div>
                   <div className="text-xs text-muted-foreground space-x-3">
                     <span>Doc: <span className="font-mono text-primary">{auth.document_number || "DRAFT"}</span></span>
                     <span>Type: {auth.trip_type}</span>
                     <span>
                       {auth.departure_date && format(new Date(auth.departure_date), "MMM d")} – {auth.return_date && format(new Date(auth.return_date), "MMM d, yyyy")}
                     </span>
                     {auth.estimated_cost && <span>Est: <strong>${auth.estimated_cost.toLocaleString()}</strong></span>}
                   </div>
                   {auth.purpose && <p className="text-xs text-muted-foreground mt-1 italic">"{auth.purpose}"</p>}
                   {auth.ai_notes && (
                     <div className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground bg-muted/50 rounded px-2 py-1">
                       <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5 text-accent" />
                       AI: {auth.ai_notes}
                     </div>
                   )}
                 </div>
                 <div className="flex flex-col gap-2 min-w-[240px]">
                   <Textarea
                     placeholder="Comments (required for rejection)..."
                     value={comments[`auth-${auth.id}`] || ""}
                     onChange={e => { e.stopPropagation(); setComments(c => ({ ...c, [`auth-${auth.id}`]: e.target.value })); }}
                     className="text-xs h-14 resize-none"
                     onClick={e => e.stopPropagation()}
                   />
                   <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                     <Button
                       size="sm"
                       className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs"
                       disabled={actioning[`auth-${auth.id}`]}
                       onClick={() => handleAction("auth", auth.id, "approve", auth.status, comments[`auth-${auth.id}`])}
                     >
                       <CheckCircle className="w-3.5 h-3.5" /> Approve
                     </Button>
                     <Button
                       size="sm"
                       variant="destructive"
                       className="flex-1 gap-1.5 text-xs"
                       disabled={actioning[`auth-${auth.id}`] || !comments[`auth-${auth.id}`]}
                       onClick={() => handleAction("auth", auth.id, "reject", auth.status, comments[`auth-${auth.id}`])}
                     >
                       <XCircle className="w-3.5 h-3.5" /> Reject
                     </Button>
                     <Link to={`/authorizations/${auth.id}`} onClick={e => e.stopPropagation()}>
                       <Button size="sm" variant="outline" className="text-xs">View</Button>
                     </Link>
                   </div>
                 </div>
               </div>
             </CardContent>
           </Card>
          ))}
        </div>
      )}

      {vouchers.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <CheckSquare className="w-4 h-4" /> Vouchers ({vouchers.length})
          </h3>
          {vouchers.map(v => (
           <Card key={v.id} className="border-blue-200/70 cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setSelectedItem(v); setSelectedType("voucher"); }}>
             <CardContent className="p-4">
               <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                 <div className="flex-1 min-w-0">
                   <div className="flex items-center gap-2 mb-1">
                     <span className="font-semibold text-foreground">{v.traveler_name}</span>
                     <span className="text-muted-foreground">→</span>
                     <span className="font-medium">{v.destination_city || "—"}</span>
                     <StatusBadge status={v.status} />
                   </div>
                   <div className="text-xs text-muted-foreground space-x-3">
                     <span>Doc: <span className="font-mono text-primary">{v.document_number || "DRAFT"}</span></span>
                     <span>Claimed: <strong>${(v.total_claimed || 0).toLocaleString()}</strong></span>
                     <span>Due: <strong className="text-green-700">${(v.amount_due_traveler || 0).toFixed(2)}</strong></span>
                   </div>
                   {v.anomaly_flags?.length > 0 && (
                     <div className="mt-2 flex items-start gap-1.5 text-[11px] text-destructive bg-red-50 rounded px-2 py-1">
                       <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                       {v.anomaly_flags[0]}
                     </div>
                   )}
                 </div>
                 <div className="flex flex-col gap-2 min-w-[240px]" onClick={e => e.stopPropagation()}>
                   <Textarea
                     placeholder="Comments..."
                     value={comments[`voucher-${v.id}`] || ""}
                     onChange={e => setComments(c => ({ ...c, [`voucher-${v.id}`]: e.target.value }))}
                     className="text-xs h-14 resize-none"
                   />
                   <div className="flex gap-2">
                     <Button size="sm" className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs" disabled={actioning[`voucher-${v.id}`]} onClick={() => handleAction("voucher", v.id, "approve", v.status, comments[`voucher-${v.id}`])}>
                       <CheckCircle className="w-3.5 h-3.5" /> Approve
                     </Button>
                     <Button size="sm" variant="destructive" className="flex-1 gap-1.5 text-xs" disabled={actioning[`voucher-${v.id}`] || !comments[`voucher-${v.id}`]} onClick={() => handleAction("voucher", v.id, "reject", v.status, comments[`voucher-${v.id}`])}>
                       <XCircle className="w-3.5 h-3.5" /> Reject
                     </Button>
                   </div>
                 </div>
               </div>
             </CardContent>
           </Card>
          ))}
        </div>
      )}

      {selectedItem && selectedType && (
        <ApprovalDetailModal
          item={selectedItem}
          type={selectedType}
          onClose={() => { setSelectedItem(null); setSelectedType(null); }}
          onApprove={async (comments) => await handleAction(selectedType, selectedItem.id, "approve", selectedItem.status, comments)}
          onReject={async (comments) => await handleAction(selectedType, selectedItem.id, "reject", selectedItem.status, comments)}
          isActioning={actioning[`${selectedType}-${selectedItem.id}`]}
        />
      )}
    </div>
  );
}
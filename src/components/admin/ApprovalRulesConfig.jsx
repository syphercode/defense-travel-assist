import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, CheckCircle, Zap, ArrowUpCircle, DollarSign, Loader2, ToggleLeft, ToggleRight, Pencil } from "lucide-react";

const FIELD_OPTIONS = [
  { value: "estimated_cost", label: "Estimated Cost ($)" },
  { value: "trip_duration_days", label: "Trip Duration (days)" },
  { value: "trip_type", label: "Trip Type" },
  { value: "destination_country", label: "Destination Country" },
  { value: "traveler_rank", label: "Traveler Rank" },
  { value: "jtr_tag", label: "JTR Tag" },
  { value: "transportation_mode", label: "Transportation Mode" },
];

const OPERATOR_OPTIONS = [
  { value: "gt", label: "> greater than" },
  { value: "gte", label: "≥ at least" },
  { value: "lt", label: "< less than" },
  { value: "lte", label: "≤ at most" },
  { value: "eq", label: "= equals" },
  { value: "neq", label: "≠ not equals" },
  { value: "contains", label: "contains" },
];

const ACTION_OPTIONS = [
  { value: "route_to_ao", label: "Route to AO", icon: ArrowUpCircle, color: "text-blue-600" },
  { value: "auto_approve", label: "Auto-Approve", icon: CheckCircle, color: "text-green-600" },
  { value: "escalate", label: "Escalate to Senior AO", icon: Zap, color: "text-orange-600" },
  { value: "require_finance", label: "Require Finance Review", icon: DollarSign, color: "text-purple-600" },
];

const BLANK_RULE = {
  name: "", description: "", is_active: true, priority: 100,
  conditions: [], action: "route_to_ao", ao_name: "", ao_email: "", notify_emails: [],
};

const BLANK_CONDITION = { field: "estimated_cost", operator: "gt", value: "" };

export default function ApprovalRulesConfig() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = list view, "new" = new form, id = edit form
  const [form, setForm] = useState(BLANK_RULE);
  const [ccInput, setCcInput] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    base44.entities.ApprovalRule.list("priority")
      .then(setRules)
      .finally(() => setLoading(false));
  }, []);

  const startNew = () => { setForm({ ...BLANK_RULE }); setCcInput(""); setEditingId("new"); };
  const startEdit = (rule) => { setForm({ ...rule }); setCcInput(""); setEditingId(rule.id); };
  const cancelEdit = () => { setEditingId(null); setForm(BLANK_RULE); };

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addCondition = () => setForm(f => ({ ...f, conditions: [...(f.conditions || []), { ...BLANK_CONDITION }] }));
  const removeCondition = (i) => setForm(f => ({ ...f, conditions: f.conditions.filter((_, idx) => idx !== i) }));
  const updateCondition = (i, k, v) => setForm(f => ({
    ...f,
    conditions: f.conditions.map((c, idx) => idx === i ? { ...c, [k]: v } : c),
  }));

  const addCcEmail = () => {
    const email = ccInput.trim();
    if (!email || !(form.notify_emails || []).includes(email) === false) return;
    setForm(f => ({ ...f, notify_emails: [...(f.notify_emails || []), email] }));
    setCcInput("");
  };
  const removeCcEmail = (email) => setForm(f => ({ ...f, notify_emails: (f.notify_emails || []).filter(e => e !== email) }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast({ title: "Name required", variant: "destructive" }); return; }
    setSaving(true);
    let saved;
    if (editingId === "new") {
      saved = await base44.entities.ApprovalRule.create(form);
      setRules(prev => [...prev, saved].sort((a, b) => (a.priority || 0) - (b.priority || 0)));
    } else {
      saved = await base44.entities.ApprovalRule.update(editingId, form);
      setRules(prev => prev.map(r => r.id === editingId ? saved : r).sort((a, b) => (a.priority || 0) - (b.priority || 0)));
    }
    toast({ title: editingId === "new" ? "Rule created" : "Rule updated" });
    setSaving(false);
    cancelEdit();
  };

  const handleDelete = async (id) => {
    await base44.entities.ApprovalRule.delete(id);
    setRules(prev => prev.filter(r => r.id !== id));
    toast({ title: "Rule deleted" });
  };

  const handleToggle = async (rule) => {
    const updated = await base44.entities.ApprovalRule.update(rule.id, { is_active: !rule.is_active });
    setRules(prev => prev.map(r => r.id === rule.id ? updated : r));
  };

  const actionConfig = (action) => ACTION_OPTIONS.find(a => a.value === action) || ACTION_OPTIONS[0];

  if (loading) return <div className="flex items-center justify-center h-32"><div className="w-6 h-6 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  // ---- FORM VIEW ----
  if (editingId !== null) return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={cancelEdit} className="h-7 text-xs">← Back</Button>
        <h3 className="text-sm font-semibold">{editingId === "new" ? "New Approval Rule" : "Edit Rule"}</h3>
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 col-span-2">
              <Label className="text-xs">Rule Name *</Label>
              <Input value={form.name} onChange={e => setField("name", e.target.value)} placeholder="e.g. High-Cost International Travel" className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Priority (lower = first)</Label>
              <Input type="number" value={form.priority} onChange={e => setField("priority", parseInt(e.target.value) || 100)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Action</Label>
              <Select value={form.action} onValueChange={v => setField("action", v)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ACTION_OPTIONS.map(a => (
                    <SelectItem key={a.value} value={a.value} className="text-xs">{a.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 col-span-2">
              <Label className="text-xs">Description (optional)</Label>
              <Input value={form.description} onChange={e => setField("description", e.target.value)} placeholder="What does this rule do?" className="h-8 text-sm" />
            </div>
          </div>

          {/* AO assignment (for route/escalate) */}
          {(form.action === "route_to_ao" || form.action === "escalate") && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg">
              <p className="text-xs font-semibold col-span-2 text-muted-foreground uppercase tracking-wide">Assigned Approving Official</p>
              <div className="space-y-1">
                <Label className="text-xs">AO Name</Label>
                <Input value={form.ao_name} onChange={e => setField("ao_name", e.target.value)} placeholder="Maj. Jane Smith" className="h-8 text-sm" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">AO Email</Label>
                <Input type="email" value={form.ao_email} onChange={e => setField("ao_email", e.target.value)} placeholder="ao@mil.us" className="h-8 text-sm" />
              </div>
            </div>
          )}

          {/* Conditions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Conditions (all must match)</Label>
              <Button variant="outline" size="sm" onClick={addCondition} className="h-6 text-[11px] gap-1 px-2">
                <Plus className="w-3 h-3" /> Add
              </Button>
            </div>
            {form.conditions?.length === 0 && (
              <p className="text-xs text-muted-foreground bg-muted/30 rounded p-2 text-center">No conditions — rule matches ALL authorizations</p>
            )}
            {form.conditions?.map((cond, i) => (
              <div key={i} className="flex items-center gap-2 bg-muted/30 rounded-lg p-2">
                <Select value={cond.field} onValueChange={v => updateCondition(i, "field", v)}>
                  <SelectTrigger className="h-7 text-xs w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>{FIELD_OPTIONS.map(f => <SelectItem key={f.value} value={f.value} className="text-xs">{f.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={cond.operator} onValueChange={v => updateCondition(i, "operator", v)}>
                  <SelectTrigger className="h-7 text-xs w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>{OPERATOR_OPTIONS.map(o => <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>)}</SelectContent>
                </Select>
                <Input value={cond.value} onChange={e => updateCondition(i, "value", e.target.value)} placeholder="value" className="h-7 text-xs flex-1" />
                <button onClick={() => removeCondition(i)} className="text-muted-foreground hover:text-destructive flex-shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* CC Emails */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">CC Notification Emails</Label>
            <div className="flex gap-2">
              <Input value={ccInput} onChange={e => setCcInput(e.target.value)} placeholder="add@email.com" className="h-7 text-xs" onKeyDown={e => e.key === "Enter" && addCcEmail()} />
              <Button variant="outline" size="sm" onClick={addCcEmail} className="h-7 text-xs px-2">Add</Button>
            </div>
            {(form.notify_emails || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.notify_emails.map(email => (
                  <span key={email} className="inline-flex items-center gap-1 bg-secondary text-secondary-foreground text-[11px] px-2 py-0.5 rounded-full">
                    {email}
                    <button onClick={() => removeCcEmail(email)} className="hover:text-destructive"><Trash2 className="w-2.5 h-2.5" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={cancelEdit}>Cancel</Button>
        <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
          {editingId === "new" ? "Create Rule" : "Save Changes"}
        </Button>
      </div>
    </div>
  );

  // ---- LIST VIEW ----
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Approval Routing Rules</p>
          <p className="text-xs text-muted-foreground mt-0.5">Rules are evaluated in priority order. First match wins.</p>
        </div>
        <Button size="sm" onClick={startNew} className="gap-1.5 h-8 text-xs">
          <Plus className="w-3.5 h-3.5" /> New Rule
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="text-center py-10 border-2 border-dashed border-border rounded-lg">
          <Zap className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No rules configured</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Submitted authorizations will route to their assigned AO</p>
          <Button variant="outline" size="sm" className="mt-3 gap-1.5 text-xs" onClick={startNew}>
            <Plus className="w-3 h-3" /> Create First Rule
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map((rule, idx) => {
            const ac = actionConfig(rule.action);
            const ActionIcon = ac.icon;
            return (
              <div key={rule.id} className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${rule.is_active ? "bg-card border-border" : "bg-muted/30 border-border/50 opacity-60"}`}>
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground mt-0.5">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{rule.name}</span>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted ${ac.color}`}>
                      <ActionIcon className="w-2.5 h-2.5" />{ac.label}
                    </span>
                    {rule.ao_email && <span className="text-[10px] text-muted-foreground">→ {rule.ao_name || rule.ao_email}</span>}
                  </div>
                  {rule.description && <p className="text-xs text-muted-foreground mt-0.5">{rule.description}</p>}
                  {rule.conditions?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {rule.conditions.map((c, i) => (
                        <span key={i} className="text-[10px] bg-primary/8 text-primary px-1.5 py-0.5 rounded font-mono border border-primary/10">
                          {c.field} {c.operator} {c.value}
                        </span>
                      ))}
                    </div>
                  )}
                  {rule.conditions?.length === 0 && <p className="text-[10px] text-muted-foreground mt-1 italic">Matches all authorizations (default/fallback)</p>}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => handleToggle(rule)} className="p-1 rounded hover:bg-muted" title={rule.is_active ? "Disable" : "Enable"}>
                    {rule.is_active ? <ToggleRight className="w-4 h-4 text-green-600" /> : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  <button onClick={() => startEdit(rule)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(rule.id)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
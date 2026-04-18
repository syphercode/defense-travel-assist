import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Plus, Briefcase, ChevronRight, X, Search, Users, DollarSign, Calendar, FileText, Loader2, Save, Trash2, CheckSquare, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import StatusBadge from "@/components/shared/StatusBadge";
import { useToast } from "@/components/ui/use-toast";
import { format, parseISO } from "date-fns";

const MISSION_STATUS_COLORS = {
  "Planning":  "bg-blue-100 text-blue-800 border-blue-200",
  "Active":    "bg-green-100 text-green-800 border-green-200",
  "Completed": "bg-gray-100 text-gray-700 border-gray-200",
  "Cancelled": "bg-red-100 text-red-700 border-red-200",
};

const MISSION_TYPES = ["Exercise", "Deployment", "Conference", "Training Package", "Contingency", "Other"];
const MISSION_STATUSES = ["Planning", "Active", "Completed", "Cancelled"];

function MissionStatusBadge({ status }) {
  const cls = MISSION_STATUS_COLORS[status] || "bg-gray-100 text-gray-700 border-gray-200";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

export default function MissionProfiles() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [profiles, setProfiles] = useState([]);
  const [authorizations, setAuthorizations] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Panel state
  const [view, setView] = useState("list"); // "list" | "create" | "detail"
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const emptyForm = {
    name: "", description: "", mission_type: "Exercise", status: "Planning",
    primary_destination: "", start_date: "", end_date: "",
    fund_cite: "", orders_number: "", unit: "", notes: "",
    authorization_ids: [],
  };
  const [form, setForm] = useState(emptyForm);
  const [authSearch, setAuthSearch] = useState("");

  useEffect(() => {
    Promise.all([
      base44.entities.MissionProfile.list("-created_date", 50),
      base44.entities.TravelAuthorization.list("-created_date", 100),
      base44.auth.me(),
    ]).then(([p, a, u]) => {
      setProfiles(p);
      setAuthorizations(a);
      setUser(u);
    }).finally(() => setLoading(false));
  }, []);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const toggleAuth = (authId) => {
    setForm(f => ({
      ...f,
      authorization_ids: f.authorization_ids.includes(authId)
        ? f.authorization_ids.filter(id => id !== authId)
        : [...f.authorization_ids, authId],
    }));
  };

  const getLinkedAuths = (ids = []) => authorizations.filter(a => ids.includes(a.id));

  const recalcCost = (ids) => {
    const linked = authorizations.filter(a => ids.includes(a.id));
    return linked.reduce((s, a) => s + (a.estimated_cost || 0), 0);
  };

  const handleCreate = () => {
    setForm(emptyForm);
    setAuthSearch("");
    setView("create");
  };

  const handleEdit = (profile) => {
    setForm({
      name: profile.name || "",
      description: profile.description || "",
      mission_type: profile.mission_type || "Exercise",
      status: profile.status || "Planning",
      primary_destination: profile.primary_destination || "",
      start_date: profile.start_date || "",
      end_date: profile.end_date || "",
      fund_cite: profile.fund_cite || "",
      orders_number: profile.orders_number || "",
      unit: profile.unit || "",
      notes: profile.notes || "",
      authorization_ids: profile.authorization_ids || [],
    });
    setSelectedProfile(profile);
    setAuthSearch("");
    setView("create");
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast({ title: "Name required", variant: "destructive" }); return; }
    setSaving(true);
    const totalEst = recalcCost(form.authorization_ids);
    const data = {
      ...form,
      total_estimated_cost: totalEst,
      owner_email: user?.email || "",
      owner_name: user?.full_name || "",
    };

    if (selectedProfile) {
      const updated = await base44.entities.MissionProfile.update(selectedProfile.id, data);
      setProfiles(prev => prev.map(p => p.id === selectedProfile.id ? { ...p, ...data } : p));
      toast({ title: "Mission Profile Updated" });
      setSelectedProfile({ ...selectedProfile, ...data });
      setView("detail");
    } else {
      const profileNumber = `MP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`;
      const created = await base44.entities.MissionProfile.create({ ...data, profile_number: profileNumber });
      setProfiles(prev => [created, ...prev]);
      toast({ title: "Mission Profile Created", description: profileNumber });
      setSelectedProfile(created);
      setView("detail");
    }
    setSaving(false);
  };

  const handleDelete = async (profile) => {
    await base44.entities.MissionProfile.delete(profile.id);
    setProfiles(prev => prev.filter(p => p.id !== profile.id));
    setView("list");
    setSelectedProfile(null);
    toast({ title: "Profile Deleted" });
  };

  const handleViewDetail = (profile) => {
    setSelectedProfile(profile);
    setView("detail");
  };

  const filteredProfiles = profiles.filter(p =>
    !search ||
    (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.primary_destination || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.profile_number || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredAvailableAuths = authorizations.filter(a =>
    !authSearch ||
    (a.traveler_name || "").toLowerCase().includes(authSearch.toLowerCase()) ||
    (a.destination_city || "").toLowerCase().includes(authSearch.toLowerCase()) ||
    (a.document_number || "").toLowerCase().includes(authSearch.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  // ── Create / Edit Form ─────────────────────────────────────────────────────
  if (view === "create") return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setView(selectedProfile ? "detail" : "list"); }}>
          <X className="w-4 h-4" />
        </Button>
        <div>
          <h2 className="text-xl font-bold">{selectedProfile ? "Edit Mission Profile" : "New Mission Profile"}</h2>
          <p className="text-sm text-muted-foreground">Group related travel authorizations into a single deployment package</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left: Profile Details */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Mission Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Mission / Package Name *</Label>
                <Input value={form.name} onChange={e => setField("name", e.target.value)} placeholder="e.g. Exercise Iron Eagle 2026" className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Description</Label>
                <Textarea value={form.description} onChange={e => setField("description", e.target.value)} placeholder="Brief mission description..." className="text-sm resize-none h-16" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Mission Type</Label>
                  <Select value={form.mission_type} onValueChange={v => setField("mission_type", v)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{MISSION_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Status</Label>
                  <Select value={form.status} onValueChange={v => setField("status", v)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{MISSION_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Primary Destination</Label>
                <Input value={form.primary_destination} onChange={e => setField("primary_destination", e.target.value)} placeholder="City, State / Country" className="h-9 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Start Date</Label>
                  <Input type="date" value={form.start_date} onChange={e => setField("start_date", e.target.value)} className="h-9 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">End Date</Label>
                  <Input type="date" value={form.end_date} onChange={e => setField("end_date", e.target.value)} className="h-9 text-sm" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Administrative</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Unit / Organization</Label>
                <Input value={form.unit} onChange={e => setField("unit", e.target.value)} className="h-9 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Fund Cite</Label>
                  <Input value={form.fund_cite} onChange={e => setField("fund_cite", e.target.value)} className="h-9 text-sm font-mono" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Orders Number</Label>
                  <Input value={form.orders_number} onChange={e => setField("orders_number", e.target.value)} className="h-9 text-sm font-mono" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Notes</Label>
                <Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} className="text-sm resize-none h-16" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Link Authorizations */}
        <div className="space-y-4">
          <Card className="flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-primary" />Link Authorizations</span>
                <Badge variant="secondary">{form.authorization_ids.length} selected</Badge>
              </CardTitle>
              <div className="relative mt-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input value={authSearch} onChange={e => setAuthSearch(e.target.value)} placeholder="Search traveler, destination..." className="pl-8 h-8 text-xs" />
              </div>
            </CardHeader>
            <CardContent className="pt-0 flex-1 overflow-y-auto max-h-96">
              <div className="space-y-1.5">
                {filteredAvailableAuths.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-8">No authorizations found</p>
                )}
                {filteredAvailableAuths.map(auth => {
                  const selected = form.authorization_ids.includes(auth.id);
                  return (
                    <button
                      key={auth.id}
                      onClick={() => toggleAuth(auth.id)}
                      className={`w-full text-left rounded-lg border px-3 py-2.5 flex items-start gap-3 transition-all
                        ${selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/30"}`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {selected
                          ? <CheckSquare className="w-4 h-4 text-primary" />
                          : <Square className="w-4 h-4 text-muted-foreground" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold">{auth.traveler_name || "Unknown"}</span>
                          <StatusBadge status={auth.status} />
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">{auth.destination_city || "—"} · {auth.trip_type}</p>
                        <p className="text-[10px] font-mono text-muted-foreground">{auth.document_number || "DRAFT"}</p>
                      </div>
                      {auth.estimated_cost && (
                        <span className="text-xs font-semibold text-foreground flex-shrink-0">${auth.estimated_cost.toLocaleString()}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Cost Summary */}
          <Card className="bg-muted/30">
            <CardContent className="py-3 space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Authorizations linked</span>
                <span className="font-semibold text-foreground">{form.authorization_ids.length}</span>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <span>Total Estimated Cost</span>
                <span className="text-primary">${recalcCost(form.authorization_ids).toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex justify-end gap-3 pb-8">
        <Button variant="outline" onClick={() => { setView(selectedProfile ? "detail" : "list"); }}>Cancel</Button>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {selectedProfile ? "Save Changes" : "Create Profile"}
        </Button>
      </div>
    </div>
  );

  // ── Detail View ────────────────────────────────────────────────────────────
  if (view === "detail" && selectedProfile) {
    const linked = getLinkedAuths(selectedProfile.authorization_ids || []);
    const uniqueTravelers = [...new Set(linked.map(a => a.traveler_name).filter(Boolean))];
    const totalEst = linked.reduce((s, a) => s + (a.estimated_cost || 0), 0);

    return (
      <div className="max-w-4xl space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setView("list")}>
            <ChevronRight className="w-4 h-4 rotate-180" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold truncate">{selectedProfile.name}</h2>
              <MissionStatusBadge status={selectedProfile.status} />
            </div>
            <p className="text-xs text-muted-foreground font-mono">{selectedProfile.profile_number}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleEdit(selectedProfile)}>
              Edit Profile
            </Button>
            <Button variant="destructive" size="sm" className="gap-2" onClick={() => handleDelete(selectedProfile)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Mission Type", value: selectedProfile.mission_type },
            { label: "Travelers", value: uniqueTravelers.length || "—" },
            { label: "Authorizations", value: linked.length },
            { label: "Total Est. Cost", value: `$${totalEst.toLocaleString()}` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-4">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">{label}</p>
              <p className="text-sm font-bold text-foreground mt-1">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 space-y-5">
            {/* Linked Authorizations */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Linked Authorizations ({linked.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {linked.length === 0 ? (
                  <div className="text-center py-10">
                    <FileText className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No authorizations linked</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => handleEdit(selectedProfile)}>
                      Link Authorizations
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {linked.map(auth => (
                      <div key={auth.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">{auth.traveler_name || "—"}</span>
                            <StatusBadge status={auth.status} />
                          </div>
                          <p className="text-xs text-muted-foreground">{auth.destination_city || "—"} · {auth.trip_type} · {auth.document_number}</p>
                          {auth.departure_date && (
                            <p className="text-[11px] text-muted-foreground">
                              {format(parseISO(auth.departure_date), "MMM d")} – {auth.return_date ? format(parseISO(auth.return_date), "MMM d, yyyy") : "?"}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          {auth.estimated_cost && <span className="text-sm font-semibold">${auth.estimated_cost.toLocaleString()}</span>}
                          <Button variant="ghost" size="sm" className="text-xs h-7 gap-1" onClick={() => navigate(`/authorizations/${auth.id}`)}>
                            View <ChevronRight className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Traveler Roster */}
            {uniqueTravelers.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" /> Traveler Roster
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {uniqueTravelers.map(name => (
                      <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-secondary text-secondary-foreground px-3 py-1 text-xs font-medium">
                        {name}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right panel: metadata */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Mission Info</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  ["Primary Destination", selectedProfile.primary_destination],
                  ["Start Date", selectedProfile.start_date ? format(parseISO(selectedProfile.start_date), "MMMM d, yyyy") : null],
                  ["End Date", selectedProfile.end_date ? format(parseISO(selectedProfile.end_date), "MMMM d, yyyy") : null],
                  ["Unit", selectedProfile.unit],
                  ["Fund Cite", selectedProfile.fund_cite],
                  ["Orders Number", selectedProfile.orders_number],
                  ["Owner", selectedProfile.owner_name],
                ].filter(([, v]) => v).map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="font-medium text-sm">{value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Cost Summary */}
            <Card className="border-primary/20 bg-primary/3">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" /> Cost Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {linked.filter(a => a.estimated_cost).map(a => (
                  <div key={a.id} className="flex justify-between text-xs">
                    <span className="text-muted-foreground truncate mr-2">{a.traveler_name}</span>
                    <span className="font-medium flex-shrink-0">${(a.estimated_cost || 0).toLocaleString()}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span>Total Estimated</span>
                  <span className="text-primary">${totalEst.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            {selectedProfile.description && (
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Description</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{selectedProfile.description}</p>
                </CardContent>
              </Card>
            )}

            {selectedProfile.notes && (
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Notes</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{selectedProfile.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── List View ──────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Mission Profiles</h2>
          <p className="text-sm text-muted-foreground">Group related travel authorizations into deployment packages</p>
        </div>
        <Button onClick={handleCreate} className="gap-2">
          <Plus className="w-4 h-4" /> New Mission Profile
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search profiles..." className="pl-9 h-9 text-sm" />
      </div>

      {filteredProfiles.length === 0 ? (
        <Card>
          <CardContent className="py-20 text-center">
            <Briefcase className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No Mission Profiles</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Create a mission profile to group related travel authorizations</p>
            <Button onClick={handleCreate} className="gap-2">
              <Plus className="w-4 h-4" /> Create First Profile
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredProfiles.map(profile => {
            const linked = getLinkedAuths(profile.authorization_ids || []);
            const travelers = [...new Set(linked.map(a => a.traveler_name).filter(Boolean))];
            const totalEst = linked.reduce((s, a) => s + (a.estimated_cost || 0), 0);
            return (
              <Card
                key={profile.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleViewDetail(profile)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Briefcase className="w-5 h-5 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <h3 className="text-base font-bold truncate">{profile.name}</h3>
                        <MissionStatusBadge status={profile.status} />
                        <span className="text-xs bg-secondary text-secondary-foreground rounded px-1.5 py-0.5">{profile.mission_type}</span>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground mb-2">{profile.profile_number}</p>

                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                        {profile.primary_destination && (
                          <span className="flex items-center gap-1">📍 {profile.primary_destination}</span>
                        )}
                        {profile.start_date && profile.end_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(parseISO(profile.start_date), "MMM d")} – {format(parseISO(profile.end_date), "MMM d, yyyy")}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {linked.length} authorization{linked.length !== 1 ? "s" : ""}
                        </span>
                        {travelers.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" /> {travelers.length} traveler{travelers.length !== 1 ? "s" : ""}
                          </span>
                        )}
                        {totalEst > 0 && (
                          <span className="flex items-center gap-1 font-semibold text-foreground">
                            <DollarSign className="w-3 h-3" /> ${totalEst.toLocaleString()} est.
                          </span>
                        )}
                      </div>

                      {travelers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {travelers.slice(0, 4).map(name => (
                            <span key={name} className="text-[10px] bg-muted text-muted-foreground rounded-full px-2 py-0.5">{name}</span>
                          ))}
                          {travelers.length > 4 && <span className="text-[10px] text-muted-foreground px-1">+{travelers.length - 4} more</span>}
                        </div>
                      )}
                    </div>

                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-2" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
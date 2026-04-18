import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { UserCircle, CreditCard, Shield, Plane, Save, Loader2, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const BRANCHES = ["Army","Navy","Air Force","Marine Corps","Coast Guard","Space Force","DoD Civilian","Contractor"];
const RANKS_ENLISTED = ["E-1","E-2","E-3","E-4","E-5","E-6","E-7","E-8","E-9"];
const RANKS_WARRANT = ["W-1","W-2","W-3","W-4","W-5"];
const RANKS_OFFICER = ["O-1","O-2","O-3","O-4","O-5","O-6","O-7","O-8","O-9","O-10"];
const RANKS_CIV = ["GS-5","GS-7","GS-9","GS-11","GS-12","GS-13","GS-14","GS-15","SES","Contractor"];

export default function Profile() {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([base44.auth.me()]).then(([u]) => {
      setUser(u);
      base44.entities.TravelerProfile.filter({ user_email: u.email }).then(profiles => {
        const p = profiles[0] || {};
        setProfile(p);
        setForm({
          user_email: u.email,
          dod_id: p.dod_id || "",
          rank: p.rank || "",
          branch: p.branch || "",
          unit_name: p.unit_name || "",
          uic: p.uic || "",
          duty_station: p.duty_station || "",
          duty_station_city: p.duty_station_city || "",
          duty_station_state: p.duty_station_state || "",
          phone: p.phone || "",
          supervisor_name: p.supervisor_name || "",
          supervisor_email: p.supervisor_email || "",
          approving_official_name: p.approving_official_name || "",
          approving_official_email: p.approving_official_email || "",
          dta_name: p.dta_name || "",
          dta_email: p.dta_email || "",
          eft_account_last4: p.eft_account_last4 || "",
          eft_routing: p.eft_routing || "",
          eft_bank_name: p.eft_bank_name || "",
          gtcc_last4: p.gtcc_last4 || "",
          gtcc_expiry: p.gtcc_expiry || "",
          tsa_precheck: p.tsa_precheck || false,
          known_traveler_number: p.known_traveler_number || "",
          passport_number: p.passport_number || "",
          passport_expiry: p.passport_expiry || "",
          emergency_contact_name: p.emergency_contact_name || "",
          emergency_contact_phone: p.emergency_contact_phone || "",
        });
      });
    }).finally(() => setLoading(false));
  }, []);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    if (profile?.id) {
      await base44.entities.TravelerProfile.update(profile.id, form);
    } else {
      const p = await base44.entities.TravelerProfile.create(form);
      setProfile(p);
    }
    setSaved(true);
    setSaving(false);
    toast({ title: "Profile Saved", description: "Your traveler profile has been updated." });
    setTimeout(() => setSaved(false), 3000);
  };

  const allRanks = [...RANKS_ENLISTED, ...RANKS_WARRANT, ...RANKS_OFFICER, ...RANKS_CIV];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Traveler Profile</h2>
          <p className="text-sm text-muted-foreground">Manage your DTS profile, banking, and travel preferences</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Saved!" : "Save Profile"}
        </Button>
      </div>

      {/* Identity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <UserCircle className="w-4 h-4 text-primary" /> Military / Civilian Identity
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Full Name</Label>
            <Input value={user?.full_name || ""} disabled className="h-9 text-sm bg-muted/50" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">DoD ID / EDIPI</Label>
            <Input value={form.dod_id} onChange={e => setField("dod_id", e.target.value)} placeholder="10-digit DoD ID" className="h-9 text-sm font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Branch of Service</Label>
            <Select value={form.branch} onValueChange={v => setField("branch", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select branch" /></SelectTrigger>
              <SelectContent>{BRANCHES.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Rank / Grade</Label>
            <Select value={form.rank} onValueChange={v => setField("rank", v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select rank" /></SelectTrigger>
              <SelectContent>{allRanks.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Unit Name</Label>
            <Input value={form.unit_name} onChange={e => setField("unit_name", e.target.value)} placeholder="e.g. 82nd Airborne Division" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">UIC (Unit ID Code)</Label>
            <Input value={form.uic} onChange={e => setField("uic", e.target.value)} placeholder="6-character UIC" className="h-9 text-sm font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Duty Station</Label>
            <Input value={form.duty_station} onChange={e => setField("duty_station", e.target.value)} placeholder="e.g. Fort Liberty, NC" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Phone</Label>
            <Input value={form.phone} onChange={e => setField("phone", e.target.value)} placeholder="DSN or commercial" className="h-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      {/* Approval Chain */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" /> Approval Chain
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { k: "supervisor_name", l: "Supervisor Name" },
            { k: "supervisor_email", l: "Supervisor Email", t: "email" },
            { k: "approving_official_name", l: "Approving Official (AO)" },
            { k: "approving_official_email", l: "AO Email", t: "email" },
            { k: "dta_name", l: "DTA Name" },
            { k: "dta_email", l: "DTA Email", t: "email" },
          ].map(({ k, l, t }) => (
            <div key={k} className="space-y-1.5">
              <Label className="text-xs font-medium">{l}</Label>
              <Input type={t || "text"} value={form[k]} onChange={e => setField(k, e.target.value)} className="h-9 text-sm" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Banking */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" /> Banking & Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Bank Name</Label>
            <Input value={form.eft_bank_name} onChange={e => setField("eft_bank_name", e.target.value)} placeholder="e.g. USAA Federal Savings" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Routing Number</Label>
            <Input value={form.eft_routing} onChange={e => setField("eft_routing", e.target.value)} placeholder="9-digit routing" className="h-9 text-sm font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Account Last 4 Digits</Label>
            <Input value={form.eft_account_last4} onChange={e => setField("eft_account_last4", e.target.value)} placeholder="####" maxLength={4} className="h-9 text-sm font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">GTCC Last 4</Label>
            <Input value={form.gtcc_last4} onChange={e => setField("gtcc_last4", e.target.value)} placeholder="####" maxLength={4} className="h-9 text-sm font-mono" />
          </div>
        </CardContent>
      </Card>

      {/* Travel Preferences */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Plane className="w-4 h-4 text-primary" /> Travel Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">TSA PreCheck</p>
              <p className="text-xs text-muted-foreground">Enrolled in TSA PreCheck program</p>
            </div>
            <Switch checked={form.tsa_precheck} onCheckedChange={v => setField("tsa_precheck", v)} />
          </div>
          {form.tsa_precheck && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Known Traveler Number (KTN)</Label>
              <Input value={form.known_traveler_number} onChange={e => setField("known_traveler_number", e.target.value)} placeholder="KTN from TSA PreCheck" className="h-9 text-sm font-mono" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Emergency Contact Name</Label>
              <Input value={form.emergency_contact_name} onChange={e => setField("emergency_contact_name", e.target.value)} className="h-9 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Emergency Contact Phone</Label>
              <Input value={form.emergency_contact_phone} onChange={e => setField("emergency_contact_phone", e.target.value)} className="h-9 text-sm" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
import { X, User, Mail, Shield, MapPin, CreditCard, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TravelerModal({ traveler, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4 animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-foreground">{traveler.full_name}</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Contact Info */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" /> Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">Email:</span>
                <a href={`mailto:${traveler.email}`} className="font-medium text-primary hover:underline">{traveler.email}</a>
              </div>
              {traveler.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground">Phone:</span>
                  <a href={`tel:${traveler.phone}`} className="font-medium">{traveler.phone}</a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Military / Personnel Info */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" /> Military / Personnel Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {traveler.rank && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rank:</span>
                  <span className="font-medium">{traveler.rank}</span>
                </div>
              )}
              {traveler.branch && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Branch:</span>
                  <span className="font-medium">{traveler.branch}</span>
                </div>
              )}
              {traveler.dod_id && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">DoD ID:</span>
                  <span className="font-mono text-xs">{traveler.dod_id}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Unit & Duty Station */}
          <Card className="bg-muted/40 border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" /> Unit & Duty Station
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {traveler.unit_name && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unit:</span>
                  <span className="font-medium">{traveler.unit_name}</span>
                </div>
              )}
              {traveler.uic && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">UIC:</span>
                  <span className="font-mono text-xs">{traveler.uic}</span>
                </div>
              )}
              {traveler.duty_station && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duty Station:</span>
                  <span className="font-medium">
                    {traveler.duty_station} {traveler.duty_station_city && `(${traveler.duty_station_city}, ${traveler.duty_station_state})`}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Supervisor & AO */}
          {(traveler.supervisor_name || traveler.approving_official_name) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Supervisory Chain</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {traveler.supervisor_name && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Supervisor:</span>
                    <p className="font-medium">{traveler.supervisor_name}</p>
                    {traveler.supervisor_email && <p className="text-xs text-muted-foreground">{traveler.supervisor_email}</p>}
                  </div>
                )}
                {traveler.approving_official_name && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Approving Official:</span>
                    <p className="font-medium">{traveler.approving_official_name}</p>
                    {traveler.approving_official_email && <p className="text-xs text-muted-foreground">{traveler.approving_official_email}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Payment & Card Info */}
          {(traveler.eft_account_last4 || traveler.gtcc_last4) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5" /> Payment Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {traveler.eft_account_last4 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">EFT Account (Last 4):</span>
                    <span className="font-mono">****{traveler.eft_account_last4}</span>
                  </div>
                )}
                {traveler.eft_bank_name && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bank:</span>
                    <span className="font-medium">{traveler.eft_bank_name}</span>
                  </div>
                )}
                {traveler.gtcc_last4 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GTCC (Last 4):</span>
                    <span className="font-mono">****{traveler.gtcc_last4}</span>
                  </div>
                )}
                {traveler.gtcc_expiry && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GTCC Expiry:</span>
                    <span className="font-mono">{traveler.gtcc_expiry}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Travel Preferences */}
          {(traveler.tsa_precheck || traveler.known_traveler_number || traveler.passport_number) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Travel Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {traveler.tsa_precheck && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">TSA PreCheck:</span>
                    <span className="font-medium text-green-700">✓ Yes</span>
                  </div>
                )}
                {traveler.known_traveler_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Known Traveler #:</span>
                    <span className="font-mono text-xs">{traveler.known_traveler_number}</span>
                  </div>
                )}
                {traveler.passport_number && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Passport:</span>
                    <p className="font-mono text-xs">{traveler.passport_number}</p>
                    {traveler.passport_expiry && <p className="text-xs text-muted-foreground">Expires: {traveler.passport_expiry}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Special Needs */}
          {(traveler.dietary_restrictions || traveler.special_needs) && (
            <Card className="bg-yellow-50 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Special Needs & Restrictions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {traveler.dietary_restrictions && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Dietary Restrictions:</span>
                    <p className="font-medium">{traveler.dietary_restrictions}</p>
                  </div>
                )}
                {traveler.special_needs && (
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Special Needs:</span>
                    <p className="font-medium">{traveler.special_needs}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Travel Statistics */}
          {(traveler.total_trips || traveler.total_reimbursed) && (
            <Card className="bg-muted/40 border-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide">Travel Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Trips:</span>
                  <span className="font-medium">{traveler.total_trips || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Reimbursed:</span>
                  <span className="font-medium">${(traveler.total_reimbursed || 0).toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
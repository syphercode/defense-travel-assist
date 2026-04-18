import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import StatusBadge from "@/components/shared/StatusBadge";
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, X, Receipt, FileText } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay, isWithinInterval, parseISO } from "date-fns";

const STATUS_COLORS = {
  "Draft":      "bg-gray-400",
  "Submitted":  "bg-blue-500",
  "Pending AO": "bg-yellow-500",
  "Approved":   "bg-green-500",
  "Completed":  "bg-green-700",
  "Rejected":   "bg-red-500",
  "Cancelled":  "bg-gray-400",
};

const ACTIVE_STATUSES = ["Submitted", "Pending AO", "Approved", "Completed", "Draft"];

function getTripsForDay(trips, day) {
  return trips.filter(trip => {
    if (!trip.departure_date || !trip.return_date) return false;
    const start = parseISO(trip.departure_date);
    const end = parseISO(trip.return_date);
    return isWithinInterval(day, { start, end });
  });
}

export default function TravelCalendar() {
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [authorizations, setAuthorizations] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedTrips, setSelectedTrips] = useState([]);

  useEffect(() => {
    Promise.all([
      base44.entities.TravelAuthorization.list("-departure_date", 100),
      base44.entities.Voucher.list("-departure_date", 100),
    ]).then(([auths, v]) => {
      setAuthorizations(auths.filter(a => ACTIVE_STATUSES.includes(a.status)));
      setVouchers(v);
    }).finally(() => setLoading(false));
  }, []);

  const handleDayClick = (day) => {
    const trips = getTripsForDay(authorizations, day);
    setSelectedDay(day);
    setSelectedTrips(trips);
  };

  const findVoucher = (authId) => vouchers.find(v => v.authorization_id === authId);

  // Build calendar grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);

  const days = [];
  let d = calStart;
  while (d <= calEnd) {
    days.push(d);
    d = addDays(d, 1);
  }

  const today = new Date();

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Travel Calendar</h2>
          <p className="text-sm text-muted-foreground">Active and upcoming travel authorizations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-semibold w-32 text-center">{format(currentMonth, "MMMM yyyy")}</span>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date())} className="ml-2 text-xs">Today</Button>
        </div>
      </div>

      <div className="flex gap-5">
        {/* Calendar Grid */}
        <div className="flex-1 min-w-0">
          <Card>
            <CardContent className="p-0">
              {/* Day-of-week headers */}
              <div className="grid grid-cols-7 border-b border-border">
                {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
                  <div key={d} className="text-center text-[11px] font-semibold text-muted-foreground py-2.5 uppercase tracking-wide">
                    {d}
                  </div>
                ))}
              </div>

              {/* Days */}
              <div className="grid grid-cols-7">
                {days.map((day, i) => {
                  const trips = getTripsForDay(authorizations, day);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isToday = isSameDay(day, today);
                  const isSelected = selectedDay && isSameDay(day, selectedDay);
                  const hasTrips = trips.length > 0;

                  return (
                    <div
                      key={i}
                      onClick={() => handleDayClick(day)}
                      className={`min-h-[80px] p-1.5 border-b border-r border-border/50 cursor-pointer transition-colors
                        ${!isCurrentMonth ? "bg-muted/20" : "bg-card"}
                        ${isSelected ? "ring-2 ring-inset ring-primary" : ""}
                        ${hasTrips && isCurrentMonth ? "hover:bg-primary/5" : "hover:bg-muted/40"}
                      `}
                    >
                      {/* Day number */}
                      <div className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-semibold mb-1
                        ${isToday ? "bg-primary text-primary-foreground" : isCurrentMonth ? "text-foreground" : "text-muted-foreground/40"}
                      `}>
                        {format(day, "d")}
                      </div>

                      {/* Trip chips */}
                      <div className="space-y-0.5">
                        {trips.slice(0, 2).map((trip, ti) => {
                          const isStart = isSameDay(parseISO(trip.departure_date), day);
                          const color = STATUS_COLORS[trip.status] || "bg-blue-500";
                          return (
                            <div key={ti} className={`text-[9px] font-semibold text-white rounded px-1 py-0.5 truncate leading-tight ${color} ${isStart ? "rounded-l-full" : ""}`}>
                              {isStart ? `✈ ${trip.destination_city || "TDY"}` : trip.destination_city || "TDY"}
                            </div>
                          );
                        })}
                        {trips.length > 2 && (
                          <div className="text-[9px] text-muted-foreground font-medium px-1">+{trips.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-3 px-1">
            {Object.entries(STATUS_COLORS).filter(([s]) => ACTIVE_STATUSES.includes(s)).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`w-2.5 h-2.5 rounded-sm ${color}`} />
                {status}
              </div>
            ))}
          </div>
        </div>

        {/* Side Panel */}
        <div className="w-72 flex-shrink-0">
          {selectedDay && selectedTrips.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-primary" />
                    {format(selectedDay, "MMMM d, yyyy")}
                  </CardTitle>
                  <button onClick={() => { setSelectedDay(null); setSelectedTrips([]); }}
                    className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">{selectedTrips.length} trip{selectedTrips.length > 1 ? "s" : ""} active</p>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedTrips.map((trip) => {
                  const voucher = findVoucher(trip.id);
                  const nights = trip.departure_date && trip.return_date
                    ? Math.ceil((parseISO(trip.return_date) - parseISO(trip.departure_date)) / 86400000)
                    : 0;
                  return (
                    <div key={trip.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{trip.destination_city || "Unknown Destination"}{trip.destination_state ? `, ${trip.destination_state}` : ""}</p>
                          <p className="text-[10px] font-mono text-muted-foreground">{trip.document_number || "DRAFT"}</p>
                        </div>
                        <StatusBadge status={trip.status} />
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        {trip.trip_type} · {nights} night{nights !== 1 ? "s" : ""}
                      </div>

                      <div className="text-xs text-muted-foreground">
                        {format(parseISO(trip.departure_date), "MMM d")} → {format(parseISO(trip.return_date), "MMM d, yyyy")}
                      </div>

                      {trip.purpose && (
                        <p className="text-xs text-muted-foreground italic leading-snug line-clamp-2">{trip.purpose}</p>
                      )}

                      {trip.estimated_cost && (
                        <p className="text-xs font-semibold text-foreground">Est. Cost: ${trip.estimated_cost.toLocaleString()}</p>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs gap-1.5 h-7"
                          onClick={() => navigate(`/authorizations/${trip.id}`)}
                        >
                          <FileText className="w-3 h-3" /> View Auth
                        </Button>
                        {voucher ? (
                          <Button
                            size="sm"
                            className="flex-1 text-xs gap-1.5 h-7"
                            onClick={() => navigate(`/vouchers`)}
                          >
                            <Receipt className="w-3 h-3" /> View Voucher
                          </Button>
                        ) : trip.status === "Approved" || trip.status === "Completed" ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="flex-1 text-xs gap-1.5 h-7"
                            onClick={() => navigate("/vouchers")}
                          >
                            <Receipt className="w-3 h-3" /> File Voucher
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : selectedDay ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CalendarDays className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm font-medium text-muted-foreground">{format(selectedDay, "MMMM d")}</p>
                <p className="text-xs text-muted-foreground mt-1">No trips on this date</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <CalendarDays className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm font-medium text-muted-foreground">Select a date</p>
                <p className="text-xs text-muted-foreground mt-1">Click any day to see trip details</p>
              </CardContent>
            </Card>
          )}

          {/* Upcoming trips this month */}
          {!loading && (
            <Card className="mt-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  This Month
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-0">
                {authorizations.filter(a => {
                  if (!a.departure_date) return false;
                  const dep = parseISO(a.departure_date);
                  return isSameMonth(dep, currentMonth) || (a.return_date && isSameMonth(parseISO(a.return_date), currentMonth));
                }).length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2 text-center">No trips this month</p>
                ) : (
                  authorizations
                    .filter(a => {
                      if (!a.departure_date) return false;
                      const dep = parseISO(a.departure_date);
                      return isSameMonth(dep, currentMonth) || (a.return_date && isSameMonth(parseISO(a.return_date), currentMonth));
                    })
                    .map(trip => (
                      <button
                        key={trip.id}
                        onClick={() => navigate(`/authorizations/${trip.id}`)}
                        className="w-full text-left rounded-lg p-2 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_COLORS[trip.status] || "bg-gray-400"}`} />
                          <span className="text-xs font-medium truncate">{trip.destination_city || "Unknown"}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground ml-4">
                          {trip.departure_date && format(parseISO(trip.departure_date), "MMM d")}
                          {trip.return_date && ` – ${format(parseISO(trip.return_date), "MMM d")}`}
                        </p>
                      </button>
                    ))
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
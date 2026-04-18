import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp, DollarSign, Globe, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatsCard from "@/components/shared/StatsCard";

const COLORS = ["hsl(215,65%,23%)", "hsl(42,87%,52%)", "hsl(142,72%,29%)", "hsl(0,76%,55%)", "hsl(280,60%,50%)"];

export default function Reports() {
  const [auths, setAuths] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.TravelAuthorization.list("-created_date", 100),
      base44.entities.Voucher.list("-created_date", 100),
    ]).then(([a, v]) => {
      setAuths(a);
      setVouchers(v);
    }).finally(() => setLoading(false));
  }, []);

  const totalSpend = vouchers.filter(v => v.status === "Paid").reduce((s, v) => s + (v.total_claimed || 0), 0);
  const avgTrip = vouchers.length > 0 ? totalSpend / Math.max(vouchers.filter(v => v.status === "Paid").length, 1) : 0;
  const approvalRate = auths.length > 0 ? Math.round((auths.filter(a => a.status === "Approved").length / auths.length) * 100) : 0;

  const byType = auths.reduce((acc, a) => {
    acc[a.trip_type] = (acc[a.trip_type] || 0) + 1;
    return acc;
  }, {});
  const typeData = Object.entries(byType).map(([name, value]) => ({ name, value }));

  const byStatus = auths.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  const statusData = Object.entries(byStatus).map(([name, value]) => ({ name, value }));

  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    const month = d.toLocaleString("default", { month: "short" });
    const monthAuths = auths.filter(a => a.created_date && new Date(a.created_date).getMonth() === d.getMonth()).length;
    const monthSpend = vouchers.filter(v => v.created_date && new Date(v.created_date).getMonth() === d.getMonth()).reduce((s, v) => s + (v.total_claimed || 0), 0);
    return { month, authorizations: monthAuths, spend: monthSpend };
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Travel Analytics & Reports</h2>
          <p className="text-sm text-muted-foreground">FY2025 travel data and spending analysis</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="w-4 h-4" /> Export Report
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Authorizations" value={auths.length} icon={BarChart3} color="primary" />
        <StatsCard title="Total Travel Spend" value={`$${totalSpend.toLocaleString()}`} icon={DollarSign} color="success" trend="up" trendValue="vs. prior quarter" />
        <StatsCard title="Avg Trip Cost" value={`$${Math.round(avgTrip).toLocaleString()}`} icon={TrendingUp} color="warning" />
        <StatsCard title="Approval Rate" value={`${approvalRate}%`} icon={Globe} color={approvalRate >= 80 ? "success" : "warning"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Authorizations */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Monthly Authorization Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                <Bar dataKey="authorizations" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Authorizations" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Spend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Monthly Travel Spend ($)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} formatter={(v) => [`$${v.toLocaleString()}`, "Spend"]} />
                <Line type="monotone" dataKey="spend" stroke="hsl(var(--chart-2))" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Trip Types */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Travel by Trip Type</CardTitle>
          </CardHeader>
          <CardContent>
            {typeData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={typeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${Math.round(percent * 100)}%`} labelLine={false} fontSize={11}>
                    {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Status breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Authorization Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={statusData} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={80} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
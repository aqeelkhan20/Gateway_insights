import { useEffect } from "react";
import { useGetDashboardSummary, useGetTransactionTrend, useGetPayoutBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from "recharts";
import { Loader2, ArrowUpRight, ArrowDownRight, CreditCard, Activity, DollarSign, Store, Server } from "lucide-react";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: trend, isLoading: isTrendLoading } = useGetTransactionTrend();
  const { data: breakdown, isLoading: isBreakdownLoading } = useGetPayoutBreakdown();

  if (isSummaryLoading || isTrendLoading || isBreakdownLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!summary || !trend || !breakdown) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Unable to load dashboard data. Please refresh.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Volume</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(summary.totalVolume, summary.currency)}</div>
            <p className="text-xs text-muted-foreground mt-1">Processed today</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Transactions</CardTitle>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{summary.totalTransactions.toLocaleString()}</div>
            <div className="flex items-center gap-2 mt-1 text-xs">
              <span className="text-success flex items-center"><ArrowUpRight className="w-3 h-3"/> {summary.approvedCount}</span>
              <span className="text-destructive flex items-center"><ArrowDownRight className="w-3 h-3"/> {summary.declinedCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Payouts</CardTitle>
            <CreditCard className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{summary.pendingPayouts}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting settlement</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Network Status</CardTitle>
            <Server className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div>
                <div className="text-xl font-bold font-mono text-success">{summary.activeTerminals}</div>
                <div className="text-xs text-muted-foreground">Active Terminals</div>
              </div>
              <div className="w-px bg-border"></div>
              <div>
                <div className="text-xl font-bold font-mono">{summary.totalMerchants}</div>
                <div className="text-xs text-muted-foreground">Total Merchants</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Transaction Volume (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                    tick={{fontSize: 12}}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis 
                    tickFormatter={(val) => `$${(val/1000)}k`} 
                    tick={{fontSize: 12}}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                    labelFormatter={(val) => new Date(val).toLocaleDateString()}
                    formatter={(val: number) => [formatCurrency(val), "Volume"]}
                  />
                  <Area type="monotone" dataKey="volume" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorVolume)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Payout Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full flex flex-col">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdown} margin={{ top: 10, right: 0, left: 0, bottom: 0 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="status" type="category" tick={{fontSize: 12, fill: "hsl(var(--foreground))"}} width={80} />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                    formatter={(val: number) => [formatCurrency(val), "Amount"]}
                  />
                  <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                    {breakdown.map((entry, index) => {
                      let color = "hsl(var(--primary))";
                      if (entry.status === 'paid') color = "hsl(var(--success))";
                      if (entry.status === 'failed') color = "hsl(var(--destructive))";
                      if (entry.status === 'processing') color = "hsl(var(--warning))";
                      if (entry.status === 'on_hold') color = "hsl(var(--info))";
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 pt-4 border-t flex flex-col gap-2">
                {breakdown.map((b) => (
                  <div key={b.status} className="flex justify-between items-center text-sm">
                    <span className="capitalize text-muted-foreground">{b.status.replace('_', ' ')}</span>
                    <span className="font-mono font-medium">{formatCurrency(b.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

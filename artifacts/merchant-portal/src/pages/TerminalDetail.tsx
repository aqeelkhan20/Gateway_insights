import { useRoute } from "wouter";
import { useGetTerminal, getGetTerminalQueryKey, useListTransactions, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2, ArrowLeft, Terminal as TerminalIcon, Cpu, MapPin, Building, Activity, Wifi } from "lucide-react";
import { Link } from "wouter";
import { formatDateTime } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";

export default function TerminalDetail() {
  const [, params] = useRoute("/terminals/:terminalId");
  const terminalId = params?.terminalId;

  const { data: terminal, isLoading } = useGetTerminal(terminalId!, {
    query: { enabled: !!terminalId, queryKey: getGetTerminalQueryKey(terminalId!) }
  });

  const { data: txPage, isLoading: isTxLoading } = useListTransactions(
    { terminalId: terminal?.terminalId, pageSize: 5 },
    { query: { enabled: !!terminal?.terminalId, queryKey: getListTransactionsQueryKey({ terminalId: terminal?.terminalId, pageSize: 5 }) } }
  );

  if (isLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!terminal) return <div>Terminal not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/terminals" className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            TID: {terminal.terminalId}
            <StatusBadge status={terminal.status} />
          </h2>
          <p className="text-muted-foreground text-sm mt-1">Managed by {terminal.merchantName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Hardware Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><TerminalIcon className="w-3 h-3"/> Model</span>
                <div className="font-medium text-sm">{terminal.model}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><Activity className="w-3 h-3"/> Serial Number</span>
                <div className="font-mono text-sm">{terminal.serialNumber || "-"}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><Cpu className="w-3 h-3"/> Software Version</span>
                <div className="font-mono text-sm">{terminal.softwareVersion || "-"}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><Wifi className="w-3 h-3"/> Last Seen Network</span>
                <div className="text-sm">{formatDateTime(terminal.lastSeenAt)}</div>
              </div>
            </div>
            
            <div className="pt-4 border-t">
              <span className="text-muted-foreground block text-xs mb-2">Supported Payment Methods</span>
              <div className="flex gap-2 flex-wrap">
                {terminal.supportedPaymentMethods?.map(method => (
                  <div key={method} className="text-xs bg-muted px-2 py-1 rounded capitalize border">
                    {method.replace("_", " ")}
                  </div>
                )) || <span className="text-sm">-</span>}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Deployment Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex flex-col gap-4">
                 <div>
                  <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><Building className="w-3 h-3"/> Merchant</span>
                  <Link href={`/merchants/${terminal.merchantId}`} className="text-primary hover:underline text-sm font-medium">
                    {terminal.merchantName}
                  </Link>
                 </div>
                 <div>
                  <span className="text-muted-foreground block text-xs mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> Location</span>
                  <div className="text-sm">{terminal.location || "Location unassigned"}</div>
                 </div>
               </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Terminal Activity</CardTitle>
          <Link href={`/transactions?terminalId=${terminal.terminalId}`} className="text-sm text-primary hover:underline">
            View All
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isTxLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center h-24"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></TableCell></TableRow>
              ) : txPage?.data.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center h-24 text-muted-foreground">No recent transactions recorded by this terminal.</TableCell></TableRow>
              ) : txPage?.data.map(tx => (
                <TableRow key={tx.id} className="relative group cursor-pointer">
                  <TableCell className="font-mono">
                    <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                    {tx.referenceId}
                  </TableCell>
                  <TableCell className="font-mono font-medium">
                    {formatCurrency(tx.amount, tx.currency)}
                  </TableCell>
                  <TableCell><StatusBadge status={tx.status} /></TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(tx.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

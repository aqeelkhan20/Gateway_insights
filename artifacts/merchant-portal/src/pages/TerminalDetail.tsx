import { useRoute, Link } from "wouter";
import { useGetTerminal, getGetTerminalQueryKey, useListTransactions, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader2, ArrowLeft, MapPin, Calendar, Cpu, Hash, ChevronRight, Store } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

const MANUFACTURER_COLORS: Record<string, { bg: string; text: string }> = {
  OMA:  { bg: "rgba(164,0,70,0.12)",  text: "#A40046" },
  AMP:  { bg: "rgba(0,60,120,0.10)",  text: "#003C78" },
  VPOS: { bg: "rgba(0,130,80,0.10)",  text: "#008250" },
};

export default function TerminalDetail() {
  const [, params] = useRoute("/terminals/:terminalId");
  const terminalId = params?.terminalId;

  const { data: terminal, isLoading } = useGetTerminal(terminalId!, {
    query: { enabled: !!terminalId, queryKey: getGetTerminalQueryKey(terminalId!) },
  });

  const { data: txPage, isLoading: isTxLoading } = useListTransactions(
    { terminalId: terminal?.terminalId, pageSize: 10 },
    { query: { enabled: !!terminal?.terminalId, queryKey: getListTransactionsQueryKey({ terminalId: terminal?.terminalId, pageSize: 10 }) } },
  );

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!terminal) return <div>Terminal not found</div>;

  const mfg = MANUFACTURER_COLORS[terminal.manufacturer] ?? MANUFACTURER_COLORS.OMA;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
        <Link href="/merchants" className="hover:text-foreground flex items-center gap-1 transition-colors">
          <Store className="w-3.5 h-3.5" /> Merchants
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/merchants/${terminal.merchantId}`} className="hover:text-foreground transition-colors">
          {terminal.merchantName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{terminal.terminalId}</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/merchants/${terminal.merchantId}`} className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <span
            className="px-3 py-1 rounded-lg text-sm font-bold"
            style={{ background: mfg.bg, color: mfg.text }}
          >
            {terminal.manufacturer}
          </span>
          <div>
            <h2 className="text-2xl font-bold font-mono tracking-tight">{terminal.terminalId}</h2>
            <p className="text-muted-foreground text-sm">{terminal.merchantName}</p>
          </div>
        </div>
      </div>

      {/* Detail cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Hardware Details</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<Cpu className="w-4 h-4" />} label="Manufacturer" value={terminal.manufacturer} />
            <Row icon={<Cpu className="w-4 h-4" />} label="Model" value={terminal.model} />
            <Row icon={<Hash className="w-4 h-4" />} label="Serial Number" value={terminal.serialNumber} />
            <Row icon={<Hash className="w-4 h-4" />} label="TID" value={terminal.terminalId} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Deployment Details</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<MapPin className="w-4 h-4" />} label="Location" value={terminal.location} />
            <Row
              icon={<Calendar className="w-4 h-4" />}
              label="Installation Date"
              value={terminal.installedAt ? formatDateTime(terminal.installedAt).split(",")[0] : null}
            />
            <Row icon={<Store className="w-4 h-4" />} label="Merchant" value={terminal.merchantName} />
            <Row
              icon={<Calendar className="w-4 h-4" />}
              label="Registered"
              value={formatDateTime(terminal.createdAt).split(",")[0]}
            />
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Link
            href={`/transactions?terminalId=${terminal.terminalId}`}
            className="text-sm text-primary hover:underline"
          >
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
                <TableRow><TableCell colSpan={4} className="text-center h-24 text-muted-foreground">No transactions recorded by this terminal.</TableCell></TableRow>
              ) : txPage?.data.map((tx) => (
                <TableRow key={tx.id} className="relative group cursor-pointer">
                  <TableCell className="font-mono">
                    <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                    {tx.referenceId}
                  </TableCell>
                  <TableCell className="font-mono font-medium">{formatCurrency(tx.amount, tx.currency)}</TableCell>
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

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[20px_1fr] items-start gap-2.5 text-sm">
      <span className="text-muted-foreground mt-0.5">{icon}</span>
      <div>
        <span className="text-muted-foreground block text-xs mb-0.5">{label}</span>
        <span>{value || "—"}</span>
      </div>
    </div>
  );
}

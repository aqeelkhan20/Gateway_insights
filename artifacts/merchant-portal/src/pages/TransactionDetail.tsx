import { useRoute } from "wouter";
import { useGetTransaction, getGetTransactionQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2, ArrowLeft, Receipt, CreditCard, CalendarClock, Hash, Network, Terminal, DollarSign, Store } from "lucide-react";
import { Link } from "wouter";
import { formatDateTime, formatCurrency } from "@/lib/utils";

export default function TransactionDetail() {
  const [, params] = useRoute("/transactions/:transactionId");
  const transactionId = params?.transactionId;

  const { data: tx, isLoading } = useGetTransaction(transactionId!, {
    query: { enabled: !!transactionId, queryKey: getGetTransactionQueryKey(transactionId!) }
  });

  if (isLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!tx) return <div>Transaction not found</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/transactions" className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Transaction Details</h2>
          <p className="text-muted-foreground font-mono text-sm mt-1">{tx.referenceId}</p>
        </div>
      </div>

      {/* Main Ledger Card */}
      <Card className="border-t-4 border-t-primary">
        <CardContent className="p-0">
          <div className="grid grid-cols-1 md:grid-cols-3 border-b">
            <div className="p-6 border-r flex flex-col justify-center">
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Total Amount</span>
              <div className="text-4xl font-mono font-bold">{formatCurrency(tx.amount, tx.currency)}</div>
            </div>
            <div className="p-6 border-r flex flex-col gap-4">
              <div>
                <span className="text-xs text-muted-foreground block mb-1 uppercase tracking-wider">Transaction Status</span>
                <StatusBadge status={tx.status} />
              </div>
              <div>
                <span className="text-xs text-muted-foreground block mb-1 uppercase tracking-wider">Payout Status</span>
                <StatusBadge status={tx.payoutStatus} />
                {tx.payoutDate && <div className="text-xs mt-1 text-muted-foreground">Expected: {formatDateTime(tx.payoutDate)}</div>}
              </div>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div>
                <span className="text-xs text-muted-foreground block mb-1 uppercase tracking-wider">Created At</span>
                <div className="font-mono text-sm">{formatDateTime(tx.createdAt)}</div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block mb-1 uppercase tracking-wider">System ID</span>
                <div className="font-mono text-xs truncate" title={tx.id}>{tx.id}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Details */}
        <Card>
          <CardHeader className="bg-muted/30">
            <CardTitle className="text-lg flex items-center gap-2"><CreditCard className="w-5 h-5"/> Payment Instrument</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-[140px_1fr] border-b pb-3">
              <span className="text-sm text-muted-foreground">Method</span>
              <span className="text-sm font-medium capitalize">{tx.paymentMethod.replace("_", " ")}</span>
            </div>
            {tx.cardScheme && (
              <div className="grid grid-cols-[140px_1fr] border-b pb-3">
                <span className="text-sm text-muted-foreground">Card Scheme</span>
                <span className="text-sm font-medium uppercase">{tx.cardScheme}</span>
              </div>
            )}
            {tx.maskedPan && (
              <div className="grid grid-cols-[140px_1fr] border-b pb-3">
                <span className="text-sm text-muted-foreground">PAN</span>
                <span className="font-mono text-sm">{tx.maskedPan}</span>
              </div>
            )}
            <div className="grid grid-cols-[140px_1fr] border-b pb-3">
              <span className="text-sm text-muted-foreground">Auth Code</span>
              <span className="font-mono text-sm">{tx.authCode || "-"}</span>
            </div>
            <div className="grid grid-cols-[140px_1fr]">
              <span className="text-sm text-muted-foreground">Response Code</span>
              <span className="font-mono text-sm">{tx.responseCode || "-"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Source Details */}
        <Card>
          <CardHeader className="bg-muted/30">
            <CardTitle className="text-lg flex items-center gap-2"><Network className="w-5 h-5"/> Origin</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-[140px_1fr] border-b pb-3">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Store className="w-4 h-4"/> Merchant</span>
              <Link href={`/merchants/${tx.merchantId}`} className="text-sm font-medium text-primary hover:underline">
                {tx.merchantName}
              </Link>
            </div>
            <div className="grid grid-cols-[140px_1fr] border-b pb-3">
              <span className="text-sm text-muted-foreground">Merchant ID</span>
              <span className="font-mono text-sm">{tx.merchantId}</span>
            </div>
            <div className="grid grid-cols-[140px_1fr] border-b pb-3">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Terminal className="w-4 h-4"/> Terminal TID</span>
              <span className="font-mono text-sm">{tx.terminalTid || "-"}</span>
            </div>
            <div className="grid grid-cols-[140px_1fr]">
              <span className="text-sm text-muted-foreground">Terminal Node</span>
              {tx.terminalId ? (
                 <Link href={`/terminals/${tx.terminalId}`} className="text-sm font-mono text-primary hover:underline truncate">
                  {tx.terminalId}
                </Link>
              ) : (
                <span className="font-mono text-sm">-</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useListTransactions, getListTransactionsQueryKey, ListTransactionsStatus, ListTransactionsPayoutStatus } from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2, Filter } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function Transactions() {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const defaultMerchantId = searchParams.get("merchantId") || "";
  const defaultTerminalId = searchParams.get("terminalId") || "";

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ListTransactionsStatus | "">("");
  const [payoutFilter, setPayoutFilter] = useState<ListTransactionsPayoutStatus | "">("");
  const [merchantIdFilter, setMerchantIdFilter] = useState(defaultMerchantId);
  const [terminalIdFilter, setTerminalIdFilter] = useState(defaultTerminalId);
  
  const { data: txPage, isLoading, isPlaceholderData } = useListTransactions(
    { 
      page, 
      pageSize: 20,
      status: statusFilter ? statusFilter : undefined,
      payoutStatus: payoutFilter ? payoutFilter : undefined,
      merchantId: merchantIdFilter ? merchantIdFilter : undefined,
      terminalId: terminalIdFilter ? terminalIdFilter : undefined,
    },
    { query: { 
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey({ 
          page, 
          pageSize: 20,
          status: statusFilter ? statusFilter : undefined,
          payoutStatus: payoutFilter ? payoutFilter : undefined,
          merchantId: merchantIdFilter ? merchantIdFilter : undefined,
          terminalId: terminalIdFilter ? terminalIdFilter : undefined,
        })
      } 
    }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between items-start gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Transactions Ledger</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Merchant ID</label>
            <input 
              type="text"
              placeholder="Filter by Merchant ID"
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={merchantIdFilter}
              onChange={(e) => { setMerchantIdFilter(e.target.value); setPage(1); }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Terminal TID</label>
            <input 
              type="text"
              placeholder="Filter by Terminal TID"
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={terminalIdFilter}
              onChange={(e) => { setTerminalIdFilter(e.target.value); setPage(1); }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Status</label>
            <select 
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1); }}
            >
              <option value="">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="declined">Declined</option>
              <option value="pending">Pending</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Payout Status</label>
            <select 
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={payoutFilter}
              onChange={(e) => { setPayoutFilter(e.target.value as any); setPage(1); }}
            >
              <option value="">All Payouts</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className={`${isPlaceholderData ? 'opacity-50' : ''} transition-opacity duration-200`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Txn Date</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Terminal</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payout</TableHead>
                  <TableHead>Payout Ref</TableHead>
                  <TableHead>Payout Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && !txPage ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : !txPage?.data || txPage.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                      No transactions match the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  txPage.data.map((tx) => (
                    <TableRow key={tx.id} className="cursor-pointer group relative">
                      <TableCell className="font-mono text-xs">
                        <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                        {tx.referenceId}
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap text-xs">
                        {formatDateTime(tx.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium max-w-[140px] truncate" title={tx.merchantName}>{tx.merchantName}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {tx.terminalTid || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="capitalize text-sm">{tx.paymentMethod.replace("_", " ")}</div>
                        {tx.cardScheme && <div className="text-xs text-muted-foreground uppercase">{tx.cardScheme} {tx.maskedPan}</div>}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatCurrency(tx.amount, tx.currency)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.payoutStatus} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {tx.payoutReference ?? <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {tx.payoutDate ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          
          {txPage && txPage.total > 0 && (
            <div className="p-4 border-t flex items-center justify-between text-sm">
              <div className="text-muted-foreground">
                Showing {((page - 1) * txPage.pageSize) + 1} to {Math.min(page * txPage.pageSize, txPage.total)} of {txPage.total}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  disabled={page * txPage.pageSize >= txPage.total}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

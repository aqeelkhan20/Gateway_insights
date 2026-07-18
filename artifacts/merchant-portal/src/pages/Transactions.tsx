import { useState, useMemo } from "react";
import { useListTransactions, getListTransactionsQueryKey, ListTransactionsStatus, ListTransactionsPayoutStatus } from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2 } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function ColFilter({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1.5 text-[11px] font-normal text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

function ColSelectFilter({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { label: string; value: string }[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1 text-[11px] font-normal text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
    >
      <option value="">All</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export default function Transactions() {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);

  const [page, setPage] = useState(1);
  // Top-level server-side filters
  const [statusFilter, setStatusFilter] = useState<ListTransactionsStatus | "">(searchParams.get("status") as ListTransactionsStatus || "");
  const [payoutFilter, setPayoutFilter] = useState<ListTransactionsPayoutStatus | "">(searchParams.get("payoutStatus") as ListTransactionsPayoutStatus || "");
  const [merchantIdFilter, setMerchantIdFilter] = useState(searchParams.get("merchantId") || "");
  const [terminalIdFilter, setTerminalIdFilter] = useState(searchParams.get("terminalId") || "");

  // Column-level client-side filters (applied to current page)
  const [colRef, setColRef] = useState("");
  const [colMerchant, setColMerchant] = useState("");
  const [colTerminal, setColTerminal] = useState("");
  const [colMethod, setColMethod] = useState("");
  const [colStatus, setColStatus] = useState("");
  const [colPayout, setColPayout] = useState("");
  const [colPayoutRef, setColPayoutRef] = useState("");
  const [colPayoutDate, setColPayoutDate] = useState("");

  const { data: txPage, isLoading, isPlaceholderData } = useListTransactions(
    {
      page,
      pageSize: 20,
      status: statusFilter || undefined,
      payoutStatus: payoutFilter || undefined,
      merchantId: merchantIdFilter || undefined,
      terminalId: terminalIdFilter || undefined,
    },
    {
      query: {
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey({
          page,
          pageSize: 20,
          status: statusFilter || undefined,
          payoutStatus: payoutFilter || undefined,
          merchantId: merchantIdFilter || undefined,
          terminalId: terminalIdFilter || undefined,
        }),
      },
    }
  );

  const filtered = useMemo(() => {
    if (!txPage?.data) return [];
    return txPage.data.filter((tx) => {
      if (colRef && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase())) return false;
      if (colMerchant && !(tx.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colTerminal && !(tx.terminalTid ?? "").toLowerCase().includes(colTerminal.toLowerCase())) return false;
      if (colMethod && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase())) return false;
      if (colStatus && !tx.status.toLowerCase().includes(colStatus.toLowerCase())) return false;
      if (colPayout && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase())) return false;
      if (colPayoutRef && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase())) return false;
      if (colPayoutDate && !(tx.payoutDate ?? "").toLowerCase().includes(colPayoutDate.toLowerCase())) return false;
      return true;
    });
  }, [txPage, colRef, colMerchant, colTerminal, colMethod, colStatus, colPayout, colPayoutRef, colPayoutDate]);

  const statusOptions = [
    { value: "approved", label: "Approved" },
    { value: "declined", label: "Declined" },
    { value: "pending", label: "Pending" },
    { value: "reversed", label: "Reversed" },
  ];
  const payoutOptions = [
    { value: "pending", label: "Pending" },
    { value: "processing", label: "Processing" },
    { value: "paid", label: "Paid" },
    { value: "failed", label: "Failed" },
    { value: "on_hold", label: "On Hold" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between items-start gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Transactions Ledger</h2>

        {/* Top-level server-side filters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full">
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
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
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
              {payoutOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className={`${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}>
            <Table>
              <TableHeader>
                <TableRow className="align-top">
                  <TableHead>
                    Reference
                    <ColFilter value={colRef} onChange={setColRef} placeholder="Filter ref…" />
                  </TableHead>
                  <TableHead>Txn Date</TableHead>
                  <TableHead>
                    Merchant
                    <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter merchant…" />
                  </TableHead>
                  <TableHead>
                    Terminal
                    <ColFilter value={colTerminal} onChange={setColTerminal} placeholder="Filter TID…" />
                  </TableHead>
                  <TableHead>
                    Method
                    <ColFilter value={colMethod} onChange={setColMethod} placeholder="Filter method…" />
                  </TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>
                    Status
                    <ColSelectFilter value={colStatus} onChange={setColStatus} options={statusOptions} />
                  </TableHead>
                  <TableHead>
                    Payout
                    <ColSelectFilter value={colPayout} onChange={setColPayout} options={payoutOptions} />
                  </TableHead>
                  <TableHead>
                    Payout Ref
                    <ColFilter value={colPayoutRef} onChange={setColPayoutRef} placeholder="Filter ref…" />
                  </TableHead>
                  <TableHead>
                    Payout Date
                    <ColFilter value={colPayoutDate} onChange={setColPayoutDate} placeholder="YYYY-MM…" />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && !txPage ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : !txPage?.data || filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                      No transactions match the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((tx) => (
                    <TableRow key={tx.id} className="cursor-pointer group relative">
                      <TableCell className="font-mono text-xs">
                        <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                        {tx.referenceId}
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap text-xs">
                        {formatDateTime(tx.createdAt)}
                      </TableCell>
                      <TableCell className="text-xs truncate max-w-[130px]" title={tx.merchantName ?? ""}>
                        {tx.merchantName}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {tx.terminalTid || "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="capitalize">{tx.paymentMethod.replace("_", " ")}</div>
                        {tx.cardScheme && <div className="text-[11px] text-muted-foreground uppercase">{tx.cardScheme} {tx.maskedPan}</div>}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-medium">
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
                {filtered.length < txPage.data.length
                  ? `${filtered.length} of ${txPage.data.length} on page (${txPage.total} total)`
                  : `Showing ${((page - 1) * txPage.pageSize) + 1}–${Math.min(page * txPage.pageSize, txPage.total)} of ${txPage.total}`}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page * txPage.pageSize >= txPage.total} onClick={() => setPage(p => p + 1)}>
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

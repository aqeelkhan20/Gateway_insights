import { useState, useMemo } from "react";
import {
  useListTransactions,
  getListTransactionsQueryKey,
  ListTransactionsStatus,
  ListTransactionsPayoutStatus,
} from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2 } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ── constants ─────────────────────────────────────────────────────────────────
const ROW_H = 38; // px — 1 cm

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  token: "Token",
  manual_entry: "Manual Entry",
};

const SCHEME_STYLES: Record<string, { bg: string; color: string }> = {
  VISA:          { bg: "#1A1F71", color: "#fff" },
  Master:        { bg: "#EB001B", color: "#fff" },
  AMEX:          { bg: "#007BC1", color: "#fff" },
  CUP:           { bg: "#D0021B", color: "#fff" },
  Himyan:        { bg: "#2E7D32", color: "#fff" },
};

const STATUS_OPTS = [
  { value: "approved",  label: "Approved"  },
  { value: "declined",  label: "Declined"  },
  { value: "pending",   label: "Pending"   },
  { value: "reversed",  label: "Reversed"  },
];
const PAYOUT_OPTS = [
  { value: "pending",    label: "Pending"    },
  { value: "processing", label: "Processing" },
  { value: "paid",       label: "Paid"       },
  { value: "failed",     label: "Failed"     },
  { value: "on_hold",    label: "On Hold"    },
];

// ── helpers ───────────────────────────────────────────────────────────────────

/** Wraps content in a fixed-height div so the table row stays exactly 1 cm */
function Cell({
  children,
  className = "",
  right = false,
}: {
  children: React.ReactNode;
  className?: string;
  right?: boolean;
}) {
  return (
    <div
      style={{ height: ROW_H }}
      className={`flex items-center overflow-hidden px-3 ${right ? "justify-end" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

function ColFilter({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1.5 text-[11px] font-normal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

function ColSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1 text-[11px] font-normal focus:outline-none focus:ring-1 focus:ring-ring"
    >
      <option value="">All</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function SchemeBadge({ scheme }: { scheme: string | null }) {
  if (!scheme) return <span className="text-muted-foreground text-xs">—</span>;
  const s = SCHEME_STYLES[scheme];
  if (!s) return <span className="text-xs font-mono">{scheme}</span>;
  return (
    <span
      className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase"
      style={{ background: s.bg, color: s.color }}
    >
      {scheme}
    </span>
  );
}

// ── component ─────────────────────────────────────────────────────────────────
export default function Transactions() {
  const searchString = useSearch();
  const sp = new URLSearchParams(searchString);

  const [page, setPage]                 = useState(1);
  const [statusFilter,    setStatusFilter]    = useState<ListTransactionsStatus | "">(sp.get("status") as ListTransactionsStatus || "");
  const [payoutFilter,    setPayoutFilter]    = useState<ListTransactionsPayoutStatus | "">(sp.get("payoutStatus") as ListTransactionsPayoutStatus || "");
  const [merchantIdFilter, setMerchantIdFilter] = useState(sp.get("merchantId") || "");
  const [terminalIdFilter, setTerminalIdFilter] = useState(sp.get("terminalId") || "");

  // column-level client-side filters
  const [colRef,        setColRef]        = useState("");
  const [colMerchant,   setColMerchant]   = useState("");
  const [colTerminal,   setColTerminal]   = useState("");
  const [colMethod,     setColMethod]     = useState("");
  const [colScheme,     setColScheme]     = useState("");
  const [colIssuer,     setColIssuer]     = useState("");
  const [colStatus,     setColStatus]     = useState("");
  const [colPayout,     setColPayout]     = useState("");
  const [colPayoutRef,  setColPayoutRef]  = useState("");
  const [colPayoutDate, setColPayoutDate] = useState("");

  const { data: txPage, isLoading, isPlaceholderData } = useListTransactions(
    {
      page,
      pageSize: 100,
      status:       statusFilter   || undefined,
      payoutStatus: payoutFilter   || undefined,
      merchantId:   merchantIdFilter || undefined,
      terminalId:   terminalIdFilter || undefined,
    },
    {
      query: {
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey({
          page,
          pageSize: 100,
          status:       statusFilter   || undefined,
          payoutStatus: payoutFilter   || undefined,
          merchantId:   merchantIdFilter || undefined,
          terminalId:   terminalIdFilter || undefined,
        }),
      },
    }
  );

  const filtered = useMemo(() => {
    if (!txPage?.data) return [];
    return txPage.data.filter((tx) => {
      if (colRef       && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase()))                            return false;
      if (colMerchant  && !(tx.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase()))              return false;
      if (colTerminal  && !(tx.terminalTid  ?? "").toLowerCase().includes(colTerminal.toLowerCase()))              return false;
      if (colMethod    && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase()))                       return false;
      if (colScheme    && !(tx.cardScheme   ?? "").toLowerCase().includes(colScheme.toLowerCase()))                return false;
      if (colIssuer    && !(tx.issuingBank  ?? "").toLowerCase().includes(colIssuer.toLowerCase()))               return false;
      if (colStatus    && !tx.status.toLowerCase().includes(colStatus.toLowerCase()))                              return false;
      if (colPayout    && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase()))                        return false;
      if (colPayoutRef && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase()))          return false;
      if (colPayoutDate && !(tx.payoutDate  ?? "").toLowerCase().includes(colPayoutDate.toLowerCase()))            return false;
      return true;
    });
  }, [txPage, colRef, colMerchant, colTerminal, colMethod, colScheme, colIssuer, colStatus, colPayout, colPayoutRef, colPayoutDate]);

  return (
    <div className="space-y-4">
      {/* ── page header + top filters ── */}
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Transactions Ledger</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full">
          {[
            { label: "Merchant ID",  value: merchantIdFilter, set: setMerchantIdFilter, ph: "Filter by Merchant ID" },
            { label: "Terminal TID", value: terminalIdFilter, set: setTerminalIdFilter, ph: "Filter by Terminal TID" },
          ].map(({ label, value, set, ph }) => (
            <div key={label} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{label}</label>
              <input
                type="text"
                placeholder={ph}
                className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={value}
                onChange={(e) => { set(e.target.value); setPage(1); }}
              />
            </div>
          ))}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Status</label>
            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1); }}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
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
              {PAYOUT_OPTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* ── table ── */}
      <Card>
        <CardContent className="p-0">
          <div className={`${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}>
            <Table>
              <TableHeader>
                {/* column headers + inline filters */}
                <TableRow className="align-top">
                  <TableHead className="w-[120px]">
                    Reference
                    <ColFilter value={colRef} onChange={setColRef} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[130px]">Txn Date</TableHead>
                  <TableHead>
                    Merchant
                    <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[100px]">
                    Terminal
                    <ColFilter value={colTerminal} onChange={setColTerminal} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[100px]">
                    Method
                    <ColSelect value={colMethod} onChange={setColMethod} options={[
                      { value: "card",         label: "Card"         },
                      { value: "token",        label: "Token"        },
                      { value: "manual_entry", label: "Manual Entry" },
                    ]} />
                  </TableHead>
                  <TableHead className="w-[76px]">
                    Scheme
                    <ColSelect value={colScheme} onChange={setColScheme} options={[
                      { value: "VISA",   label: "VISA"   },
                      { value: "Master", label: "Master" },
                      { value: "AMEX",   label: "AMEX"   },
                      { value: "CUP",    label: "CUP"    },
                      { value: "Himyan", label: "Himyan" },
                    ]} />
                  </TableHead>
                  <TableHead className="w-[120px]">
                    Issuing Bank
                    <ColFilter value={colIssuer} onChange={setColIssuer} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="text-right w-[110px]">Amount</TableHead>
                  <TableHead className="w-[90px]">
                    Status
                    <ColSelect value={colStatus} onChange={setColStatus} options={STATUS_OPTS} />
                  </TableHead>
                  <TableHead className="w-[100px]">
                    Payout
                    <ColSelect value={colPayout} onChange={setColPayout} options={PAYOUT_OPTS} />
                  </TableHead>
                  <TableHead className="w-[150px]">
                    Payout Ref
                    <ColFilter value={colPayoutRef} onChange={setColPayoutRef} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[90px]">
                    Payout Date
                    <ColFilter value={colPayoutDate} onChange={setColPayoutDate} placeholder="YYYY-MM…" />
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading && !txPage ? (
                  <TableRow>
                    <TableCell colSpan={12} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : !txPage?.data || filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="h-32 text-center text-muted-foreground">
                      No transactions match the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((tx) => (
                    <TableRow
                      key={tx.id}
                      className="cursor-pointer group relative"
                      style={{ height: ROW_H, maxHeight: ROW_H }}
                    >
                      {/* Reference */}
                      <TableCell className="p-0">
                        <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                        <Cell className="font-mono text-xs">{tx.referenceId}</Cell>
                      </TableCell>

                      {/* Txn Date */}
                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </Cell>
                      </TableCell>

                      {/* Merchant */}
                      <TableCell className="p-0">
                        <Cell>
                          <span className="truncate text-xs max-w-[160px]" title={tx.merchantName ?? ""}>
                            {tx.merchantName}
                          </span>
                        </Cell>
                      </TableCell>

                      {/* Terminal */}
                      <TableCell className="p-0">
                        <Cell className="font-mono text-xs text-muted-foreground">
                          {tx.terminalTid || "—"}
                        </Cell>
                      </TableCell>

                      {/* Method */}
                      <TableCell className="p-0">
                        <Cell className="text-xs">
                          {METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod}
                        </Cell>
                      </TableCell>

                      {/* Scheme */}
                      <TableCell className="p-0">
                        <Cell>
                          <SchemeBadge scheme={tx.cardScheme} />
                        </Cell>
                      </TableCell>

                      {/* Issuing Bank */}
                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground truncate max-w-[120px]">
                          {tx.issuingBank ?? <span className="opacity-40">—</span>}
                        </Cell>
                      </TableCell>

                      {/* Amount */}
                      <TableCell className="p-0">
                        <Cell right className="font-mono text-xs font-semibold">
                          {formatCurrency(tx.amount, tx.currency)}
                        </Cell>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="p-0">
                        <Cell><StatusBadge status={tx.status} /></Cell>
                      </TableCell>

                      {/* Payout */}
                      <TableCell className="p-0">
                        <Cell><StatusBadge status={tx.payoutStatus} /></Cell>
                      </TableCell>

                      {/* Payout Ref */}
                      <TableCell className="p-0">
                        <Cell className="font-mono text-xs truncate">
                          {tx.payoutReference ?? <span className="text-muted-foreground opacity-40">—</span>}
                        </Cell>
                      </TableCell>

                      {/* Payout Date */}
                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground whitespace-nowrap">
                          {tx.payoutDate ?? "—"}
                        </Cell>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* ── pagination ── */}
          {txPage && txPage.total > 0 && (
            <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
              <div className="text-muted-foreground">
                {filtered.length < (txPage.data?.length ?? 0)
                  ? `${filtered.length} of ${txPage.data?.length ?? 0} on page — ${txPage.total} total`
                  : `Showing ${((page - 1) * 100) + 1}–${Math.min(page * 100, txPage.total)} of ${txPage.total}`}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page * 100 >= txPage.total} onClick={() => setPage((p) => p + 1)}>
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

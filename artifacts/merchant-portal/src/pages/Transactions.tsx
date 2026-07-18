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
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2 } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ── constants ──────────────────────────────────────────────────────────────────
const ROW_H = 38; // px ≈ 1 cm

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  token: "Token",
  manual_entry: "Manual Entry",
};

const SCHEME_STYLES: Record<string, { bg: string; fg: string }> = {
  VISA:   { bg: "#1A1F71", fg: "#fff" },
  Master: { bg: "#EB001B", fg: "#fff" },
  AMEX:   { bg: "#007BC1", fg: "#fff" },
  CUP:    { bg: "#D0021B", fg: "#fff" },
  Himyan: { bg: "#2E7D32", fg: "#fff" },
  NAPS:   { bg: "#7B5EA7", fg: "#fff" },
};

const STATUS_OPTS = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
  { value: "pending",  label: "Pending"  },
  { value: "reversed", label: "Reversed" },
];
const PAYOUT_OPTS = [
  { value: "pending", label: "Pending" },
  { value: "paid",    label: "Paid"    },
];
const SCHEME_OPTS = ["VISA","Master","AMEX","CUP","Himyan","NAPS"].map(v => ({ value: v, label: v }));
const METHOD_OPTS = [
  { value: "card",         label: "Card"         },
  { value: "token",        label: "Token"        },
  { value: "manual_entry", label: "Manual Entry" },
];

// ── tiny helpers ───────────────────────────────────────────────────────────────

function formatAmount(amount: number | string) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

/** Inner div enforcing exactly ROW_H regardless of cell content */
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
      className={`flex items-center overflow-hidden px-3 shrink-0 ${right ? "justify-end" : ""}${className ? ` ${className}` : ""}`}
    >
      {children}
    </div>
  );
}

function ColFilter({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1.5 text-[11px] font-normal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

function ColDateFilter({ value, onChange }: {
  value: string; onChange: (v: string) => void;
}) {
  return (
    <input
      type="date"
      value={value}
      onChange={e => onChange(e.target.value)}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1 text-[11px] font-normal focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

function ColSelect({ value, onChange, options }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1 text-[11px] font-normal focus:outline-none focus:ring-1 focus:ring-ring"
    >
      <option value="">All</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function SchemeBadge({ scheme }: { scheme: string | null }) {
  if (!scheme) return <span className="text-muted-foreground text-xs">—</span>;
  const s = SCHEME_STYLES[scheme];
  return s ? (
    <span
      className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide"
      style={{ background: s.bg, color: s.fg }}
    >
      {scheme}
    </span>
  ) : (
    <span className="text-xs font-mono">{scheme}</span>
  );
}

// ── component ──────────────────────────────────────────────────────────────────
export default function Transactions() {
  const searchString = useSearch();
  const sp = new URLSearchParams(searchString);

  const [page, setPage] = useState(1);

  // server-side filters
  const [statusFilter,     setStatusFilter]     = useState<ListTransactionsStatus | "">(sp.get("status") as ListTransactionsStatus || "");
  const [payoutFilter,     setPayoutFilter]     = useState<ListTransactionsPayoutStatus | "">(sp.get("payoutStatus") as ListTransactionsPayoutStatus || "");
  const [merchantIdFilter, setMerchantIdFilter] = useState(sp.get("merchantId") || "");
  const [terminalIdFilter, setTerminalIdFilter] = useState(sp.get("terminalId") || "");

  // column-level client-side filters
  const [colRef,        setColRef]        = useState("");
  const [colDate,       setColDate]       = useState("");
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
      status:       statusFilter    || undefined,
      payoutStatus: payoutFilter    || undefined,
      merchantId:   merchantIdFilter || undefined,
      terminalId:   terminalIdFilter || undefined,
    },
    {
      query: {
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey({
          page, pageSize: 100,
          status:       statusFilter    || undefined,
          payoutStatus: payoutFilter    || undefined,
          merchantId:   merchantIdFilter || undefined,
          terminalId:   terminalIdFilter || undefined,
        }),
      },
    }
  );

  const filtered = useMemo(() => {
    if (!txPage?.data) return [];
    return txPage.data.filter(tx => {
      if (colRef    && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase()))                 return false;
      if (colDate) {
        const txDate = tx.createdAt ? tx.createdAt.slice(0, 10) : "";
        if (txDate !== colDate) return false;
      }
      if (colMerchant  && !(tx.merchantName  ?? "").toLowerCase().includes(colMerchant.toLowerCase()))  return false;
      if (colTerminal  && !(tx.terminalTid   ?? "").toLowerCase().includes(colTerminal.toLowerCase()))   return false;
      if (colMethod    && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase()))             return false;
      if (colScheme    && !(tx.cardScheme    ?? "").toLowerCase().includes(colScheme.toLowerCase()))     return false;
      if (colIssuer    && !(tx.issuingBank   ?? "").toLowerCase().includes(colIssuer.toLowerCase()))    return false;
      if (colStatus    && !tx.status.toLowerCase().includes(colStatus.toLowerCase()))                    return false;
      if (colPayout    && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase()))              return false;
      if (colPayoutRef && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase())) return false;
      if (colPayoutDate && !(tx.payoutDate ?? "").toLowerCase().includes(colPayoutDate.toLowerCase()))   return false;
      return true;
    });
  }, [txPage, colRef, colDate, colMerchant, colTerminal, colMethod, colScheme, colIssuer, colStatus, colPayout, colPayoutRef, colPayoutDate]);

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* ── page header ── */}
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-2xl font-bold tracking-tight">Transactions Ledger</h2>
      </div>

      {/* ── top server-side filters ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
        {[
          { label: "Merchant ID",  value: merchantIdFilter, set: setMerchantIdFilter, ph: "Filter by Merchant ID"  },
          { label: "Terminal TID", value: terminalIdFilter, set: setTerminalIdFilter, ph: "Filter by Terminal TID" },
        ].map(({ label, value, set, ph }) => (
          <div key={label} className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <input
              type="text" placeholder={ph} value={value}
              onChange={e => { set(e.target.value); setPage(1); }}
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        ))}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Status</label>
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value as any); setPage(1); }}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Payout Status</label>
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={payoutFilter}
            onChange={e => { setPayoutFilter(e.target.value as any); setPage(1); }}
          >
            <option value="">All</option>
            {PAYOUT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* ── table card ── */}
      <Card className="flex flex-col min-h-0 flex-1">
        <CardContent className="p-0 flex flex-col min-h-0 flex-1">

          {/* Scrollable table — horizontal scrollbar always visible because container height is bounded */}
          <div
            className={`overflow-auto flex-1 min-h-0 ${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}
            style={{ maxHeight: "calc(100vh - 320px)" }}
          >
            <Table style={{ minWidth: 1580 }}>
              <TableHeader className="sticky top-0 z-20 bg-background shadow-[0_1px_0_0_hsl(var(--border))]">
                <TableRow className="align-top hover:bg-transparent">
                  <TableHead className="w-[130px] min-w-[130px]">
                    Reference
                    <ColFilter value={colRef} onChange={setColRef} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[130px] min-w-[130px]">
                    Txn Date
                    <ColDateFilter value={colDate} onChange={setColDate} />
                  </TableHead>
                  <TableHead className="min-w-[160px]">
                    Merchant
                    <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[110px] min-w-[110px]">
                    Terminal
                    <ColFilter value={colTerminal} onChange={setColTerminal} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[110px] min-w-[110px]">
                    Method
                    <ColSelect value={colMethod} onChange={setColMethod} options={METHOD_OPTS} />
                  </TableHead>
                  <TableHead className="w-[82px] min-w-[82px]">
                    Scheme
                    <ColSelect value={colScheme} onChange={setColScheme} options={SCHEME_OPTS} />
                  </TableHead>
                  <TableHead className="w-[130px] min-w-[130px]">
                    Issuing Bank
                    <ColFilter value={colIssuer} onChange={setColIssuer} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[110px] min-w-[110px] text-right">Amount</TableHead>
                  <TableHead className="w-[62px] min-w-[62px]">CCY</TableHead>
                  <TableHead className="w-[90px] min-w-[90px]">
                    Status
                    <ColSelect value={colStatus} onChange={setColStatus} options={STATUS_OPTS} />
                  </TableHead>
                  <TableHead className="w-[90px] min-w-[90px]">
                    Payout
                    <ColSelect value={colPayout} onChange={setColPayout} options={PAYOUT_OPTS} />
                  </TableHead>
                  <TableHead className="w-[160px] min-w-[160px]">
                    Payout Ref
                    <ColFilter value={colPayoutRef} onChange={setColPayoutRef} placeholder="Filter…" />
                  </TableHead>
                  <TableHead className="w-[100px] min-w-[100px]">
                    Payout Date
                    <ColFilter value={colPayoutDate} onChange={setColPayoutDate} placeholder="YYYY-MM…" />
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading && !txPage ? (
                  <TableRow>
                    <TableCell colSpan={13} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={13} className="h-32 text-center text-muted-foreground">
                      No transactions match the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map(tx => (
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
                          <span className="truncate text-xs" title={tx.merchantName ?? ""}>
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
                        <Cell><SchemeBadge scheme={tx.cardScheme} /></Cell>
                      </TableCell>

                      {/* Issuing Bank */}
                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground">
                          <span className="truncate">{tx.issuingBank ?? <span className="opacity-40">—</span>}</span>
                        </Cell>
                      </TableCell>

                      {/* Amount */}
                      <TableCell className="p-0">
                        <Cell right className="font-mono text-xs font-semibold">
                          {formatAmount(tx.amount)}
                        </Cell>
                      </TableCell>

                      {/* Currency */}
                      <TableCell className="p-0">
                        <Cell className="text-xs font-medium text-muted-foreground">
                          {tx.currency}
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
                        <Cell className="font-mono text-xs">
                          <span className="truncate">
                            {tx.payoutReference ?? <span className="text-muted-foreground opacity-40">—</span>}
                          </span>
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

          {/* ── pagination (outside scroll area — always visible) ── */}
          {txPage && txPage.total > 0 && (
            <div className="px-4 py-3 border-t shrink-0 flex items-center justify-between text-sm">
              <div className="text-muted-foreground">
                {filtered.length < (txPage.data?.length ?? 0)
                  ? `${filtered.length} filtered · ${txPage.data?.length ?? 0} on page · ${txPage.total} total`
                  : `${((page - 1) * 100) + 1}–${Math.min(page * 100, txPage.total)} of ${txPage.total}`}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page * 100 >= txPage.total} onClick={() => setPage(p => p + 1)}>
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

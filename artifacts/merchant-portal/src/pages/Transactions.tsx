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
const ROW_H = 38;

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  token: "Token",
  manual_entry: "Manual Entry",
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

// ── Scheme logo SVGs ───────────────────────────────────────────────────────────
function SchemeLogo({ scheme }: { scheme: string | null }) {
  if (!scheme) return <span className="text-muted-foreground text-xs opacity-40">—</span>;

  const logos: Record<string, React.ReactNode> = {
    VISA: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="VISA">
        <rect width="58" height="36" rx="5" fill="#fff" stroke="#d1d5db" strokeWidth="1"/>
        <text
          x="29" y="25"
          textAnchor="middle"
          fill="#1A1F71"
          fontSize="20"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="'Times New Roman',Georgia,serif"
          letterSpacing="-0.5"
        >VISA</text>
      </svg>
    ),

    Master: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="Mastercard">
        <rect width="58" height="36" rx="5" fill="#fff" stroke="#d1d5db" strokeWidth="1"/>
        <circle cx="22" cy="18" r="11" fill="#EB001B"/>
        <circle cx="36" cy="18" r="11" fill="#F79E1B"/>
        {/* intersection approximated with semi-transparent orange overlay */}
        <path
          d="M29 8.6a11 11 0 0 1 0 18.8A11 11 0 0 1 29 8.6z"
          fill="#FF5F00"
        />
      </svg>
    ),

    AMEX: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="AMEX">
        <rect width="58" height="36" rx="5" fill="#2E77BC"/>
        <text
          x="29" y="23"
          textAnchor="middle"
          fill="#fff"
          fontSize="13"
          fontWeight="800"
          fontFamily="Arial,Helvetica,sans-serif"
          letterSpacing="1.5"
        >AMEX</text>
      </svg>
    ),

    CUP: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="UnionPay">
        <rect width="58" height="36" rx="5" fill="#C0001D"/>
        {/* white stripe accent */}
        <rect x="38" y="0" width="20" height="36" rx="5" fill="#006633"/>
        <rect x="38" y="0" width="4" height="36" fill="#C0001D"/>
        <text
          x="20" y="23"
          textAnchor="middle"
          fill="#fff"
          fontSize="8"
          fontWeight="700"
          fontFamily="Arial,sans-serif"
          letterSpacing="0"
        >UnionPay</text>
      </svg>
    ),

    Himyan: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="Himyan">
        {/* Himyan - Qatar national domestic card scheme */}
        <rect width="58" height="36" rx="5" fill="#8B1A1A"/>
        <rect x="0" y="24" width="58" height="12" rx="0" fill="#6B0F0F"/>
        <rect x="0" y="30" width="58" height="6" rx="0" fill="#5A0D0D" style={{borderBottomLeftRadius:5, borderBottomRightRadius:5}}/>
        {/* crescent-like accent */}
        <circle cx="44" cy="14" r="7" fill="#C8102E"/>
        <circle cx="46" cy="11" r="6" fill="#8B1A1A"/>
        <text
          x="24" y="21"
          textAnchor="middle"
          fill="#fff"
          fontSize="9"
          fontWeight="800"
          fontFamily="Arial,sans-serif"
          letterSpacing="0.3"
        >HIMYAN</text>
      </svg>
    ),

    NAPS: (
      <svg viewBox="0 0 58 36" width="52" height="32" aria-label="NAPS">
        {/* NAPS - National Payment System Qatar */}
        <rect width="58" height="36" rx="5" fill="#1B3A6B"/>
        <rect x="0" y="26" width="58" height="10" rx="0" fill="#122A52"/>
        {/* Qatar flag-inspired accent strip */}
        <rect x="0" y="0" width="10" height="36" rx="4" fill="#8D153A"/>
        <text
          x="33" y="22"
          textAnchor="middle"
          fill="#fff"
          fontSize="12"
          fontWeight="900"
          fontFamily="Arial,sans-serif"
          letterSpacing="1"
        >NAPS</text>
      </svg>
    ),
  };

  return logos[scheme] ?? (
    <span className="text-xs font-mono font-semibold">{scheme}</span>
  );
}

// ── cell + filter helpers ──────────────────────────────────────────────────────

/** Fixed-height inner div so the <tr> stays exactly ROW_H regardless of content */
function Cell({ children, className = "", right = false }: {
  children: React.ReactNode; className?: string; right?: boolean;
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

/** TableHead that is always sticky inside a scrollable container */
function TH({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <TableHead
      className={`sticky top-0 z-20 bg-background border-b shadow-[0_1px_0_0_hsl(var(--border))] align-top ${className}`}
    >
      {children}
    </TableHead>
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

function ColDateRange({ from, to, onFrom, onTo }: {
  from: string; to: string;
  onFrom: (v: string) => void; onTo: (v: string) => void;
}) {
  return (
    <div className="mt-1 flex flex-col gap-0.5">
      <input
        type="date"
        value={from}
        onChange={e => onFrom(e.target.value)}
        title="From date"
        className="w-full h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <input
        type="date"
        value={to}
        onChange={e => onTo(e.target.value)}
        title="To date"
        className="w-full h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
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

function formatAmount(amount: number | string) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

// ── component ──────────────────────────────────────────────────────────────────
export default function Transactions() {
  const searchString = useSearch();
  const sp = new URLSearchParams(searchString);

  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState<25 | 50 | 100>(50);

  // server-side filters
  const [statusFilter,      setStatusFilter]      = useState<ListTransactionsStatus | "">(sp.get("status") as ListTransactionsStatus || "");
  const [payoutFilter,      setPayoutFilter]      = useState<ListTransactionsPayoutStatus | "">(sp.get("payoutStatus") as ListTransactionsPayoutStatus || "");
  const [merchantIdFilter,  setMerchantIdFilter]  = useState(sp.get("merchantId") || "");
  const [terminalIdFilter,  setTerminalIdFilter]  = useState(sp.get("terminalId") || "");

  // column-level client-side filters
  const [colRef,        setColRef]        = useState("");
  const [colDateFrom,   setColDateFrom]   = useState("");
  const [colDateTo,     setColDateTo]     = useState("");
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
      pageSize,
      status:       statusFilter    || undefined,
      payoutStatus: payoutFilter    || undefined,
      merchantId:   merchantIdFilter || undefined,
      terminalId:   terminalIdFilter || undefined,
    },
    {
      query: {
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey({
          page, pageSize,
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
      if (colRef && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase())) return false;
      if (colDateFrom || colDateTo) {
        // compare only the date portion (YYYY-MM-DD), ignoring time
        const d = (tx.createdAt ?? "").slice(0, 10);
        if (colDateFrom && d < colDateFrom) return false;
        if (colDateTo   && d > colDateTo)   return false;
      }
      if (colMerchant && !(tx.merchantName  ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colTerminal && !(tx.terminalTid   ?? "").toLowerCase().includes(colTerminal.toLowerCase()))  return false;
      if (colMethod   && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase()))            return false;
      if (colScheme   && !(tx.cardScheme    ?? "").toLowerCase().includes(colScheme.toLowerCase()))    return false;
      if (colIssuer   && !(tx.issuingBank   ?? "").toLowerCase().includes(colIssuer.toLowerCase()))   return false;
      if (colStatus   && !tx.status.toLowerCase().includes(colStatus.toLowerCase()))                   return false;
      if (colPayout   && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase()))             return false;
      if (colPayoutRef && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase())) return false;
      if (colPayoutDate && !(tx.payoutDate ?? "").toLowerCase().includes(colPayoutDate.toLowerCase())) return false;
      return true;
    });
  }, [txPage, colRef, colDateFrom, colDateTo, colMerchant, colTerminal,
      colMethod, colScheme, colIssuer, colStatus, colPayout, colPayoutRef, colPayoutDate]);

  return (
    <div className="flex flex-col gap-4">
      {/* ── page header ── */}
      <h2 className="text-2xl font-bold tracking-tight">Transactions Ledger</h2>

      {/* ── top server-side filters ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([
          { label: "Merchant ID",  value: merchantIdFilter, set: setMerchantIdFilter, ph: "Filter by Merchant ID"  },
          { label: "Terminal TID", value: terminalIdFilter, set: setTerminalIdFilter, ph: "Filter by Terminal TID" },
        ] as const).map(({ label, value, set, ph }: any) => (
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
      <Card>
        <CardContent className="p-0 flex flex-col">

          {/*
            Key scroll architecture:
            - This div is the ONLY scroll container (both x and y).
            - max-height bounds it so it never exceeds viewport height.
            - The horizontal scrollbar therefore always appears at the bottom
              of this box — never requires page scrolling to reach.
            - Sticky <th> elements stay fixed at the top of THIS container.
          */}
          <div
            className={`overflow-auto rounded-t-md ${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}
            style={{ maxHeight: "calc(100vh - 310px)" }}
          >
            <Table style={{ minWidth: 1600, borderCollapse: "separate", borderSpacing: 0 }}>

              {/* sticky header — each <th> must be sticky individually */}
              <TableHeader>
                <TableRow className="hover:bg-transparent align-top">

                  <TH className="w-[130px] min-w-[130px]">
                    Reference
                    <ColFilter value={colRef} onChange={setColRef} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[150px] min-w-[150px]">
                    Txn Date
                    <ColDateRange
                      from={colDateFrom} to={colDateTo}
                      onFrom={setColDateFrom} onTo={setColDateTo}
                    />
                  </TH>

                  <TH className="min-w-[160px]">
                    Merchant
                    <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[100px] min-w-[100px]">
                    Terminal
                    <ColFilter value={colTerminal} onChange={setColTerminal} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[110px] min-w-[110px]">
                    Method
                    <ColSelect value={colMethod} onChange={setColMethod} options={METHOD_OPTS} />
                  </TH>

                  <TH className="w-[80px] min-w-[80px]">
                    Scheme
                    <ColSelect value={colScheme} onChange={setColScheme} options={SCHEME_OPTS} />
                  </TH>

                  <TH className="w-[130px] min-w-[130px]">
                    Issuing Bank
                    <ColFilter value={colIssuer} onChange={setColIssuer} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[110px] min-w-[110px] text-right">Amount</TH>

                  <TH className="w-[58px] min-w-[58px]">CCY</TH>

                  <TH className="w-[90px] min-w-[90px]">
                    Status
                    <ColSelect value={colStatus} onChange={setColStatus} options={STATUS_OPTS} />
                  </TH>

                  <TH className="w-[90px] min-w-[90px]">
                    Payout
                    <ColSelect value={colPayout} onChange={setColPayout} options={PAYOUT_OPTS} />
                  </TH>

                  <TH className="w-[160px] min-w-[160px]">
                    Payout Ref
                    <ColFilter value={colPayoutRef} onChange={setColPayoutRef} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[100px] min-w-[100px]">
                    Payout Date
                    <ColFilter value={colPayoutDate} onChange={setColPayoutDate} placeholder="YYYY-MM…" />
                  </TH>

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
                      <TableCell className="p-0">
                        <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                        <Cell className="font-mono text-xs">{tx.referenceId}</Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell>
                          <span className="truncate text-xs" title={tx.merchantName ?? ""}>
                            {tx.merchantName}
                          </span>
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="font-mono text-xs text-muted-foreground">
                          {tx.terminalTid || "—"}
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="text-xs">
                          {METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod}
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="py-1">
                          <SchemeLogo scheme={tx.cardScheme} />
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="text-xs text-muted-foreground">
                          <span className="truncate">{tx.issuingBank ?? <span className="opacity-40">—</span>}</span>
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell right className="font-mono text-xs font-semibold">
                          {formatAmount(tx.amount)}
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="text-xs font-medium text-muted-foreground">
                          {tx.currency}
                        </Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell><StatusBadge status={tx.status} /></Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell><StatusBadge status={tx.payoutStatus} /></Cell>
                      </TableCell>

                      <TableCell className="p-0">
                        <Cell className="font-mono text-xs">
                          <span className="truncate">
                            {tx.payoutReference ?? <span className="text-muted-foreground opacity-40">—</span>}
                          </span>
                        </Cell>
                      </TableCell>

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

          {/* ── pagination bar — outside scroll container, always visible ── */}
          <div className="px-4 py-3 border-t flex items-center justify-between text-sm flex-wrap gap-2">

            {/* left: record count info */}
            <div className="text-muted-foreground text-xs">
              {txPage
                ? filtered.length < (txPage.data?.length ?? 0)
                  ? `${filtered.length} filtered · ${txPage.data?.length ?? 0} on page · ${txPage.total} total`
                  : `${((page - 1) * pageSize) + 1}–${Math.min(page * pageSize, txPage.total)} of ${txPage.total}`
                : "Loading…"}
            </div>

            {/* centre: rows per page */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Rows per page</span>
              <select
                value={pageSize}
                onChange={e => { setPageSize(Number(e.target.value) as 25 | 50 | 100); setPage(1); }}
                className="h-8 rounded border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            {/* right: prev / next */}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1}
                onClick={() => setPage(p => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm"
                disabled={!txPage || page * pageSize >= txPage.total}
                onClick={() => setPage(p => p + 1)}>
                Next
              </Button>
            </div>

          </div>
        </CardContent>
      </Card>
    </div>
  );
}

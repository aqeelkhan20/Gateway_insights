import { useState, useMemo } from "react";
import * as XLSX from "xlsx";
import visaLogo   from "@/assets/scheme-logos/visa.jpg";
import masterLogo from "@/assets/scheme-logos/master.jpg";
import amexLogo   from "@/assets/scheme-logos/amex.png";
import cupLogo    from "@/assets/scheme-logos/cup.png";
import himyanLogo from "@/assets/scheme-logos/himyan.png";
import napsLogo   from "@/assets/scheme-logos/naps.png";
import {
  useListTransactions,
  listTransactions,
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
import { Loader2, FileDown } from "lucide-react";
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

// ── Scheme logos — real image files served from /scheme-logos/ ────────────────
const SCHEME_LOGO_SRC: Record<string, string> = {
  VISA:   visaLogo,
  Master: masterLogo,
  AMEX:   amexLogo,
  CUP:    cupLogo,
  Himyan: himyanLogo,
  NAPS:   napsLogo,
};

function SchemeLogo({ scheme }: { scheme: string | null }) {
  if (!scheme) return <span className="text-muted-foreground text-xs opacity-40">—</span>;
  const src = SCHEME_LOGO_SRC[scheme];
  if (!src) return <span className="text-xs font-mono font-semibold">{scheme}</span>;
  return (
    <img
      src={src}
      alt={scheme}
      className="h-5 w-auto object-contain"
      style={{ maxWidth: 54 }}
    />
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
      className={`sticky top-0 z-20 bg-background border-b shadow-[0_1px_0_0_hsl(var(--border))] align-top pt-2 ${className}`}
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
    <div className="mt-1 flex flex-row gap-1">
      <input
        type="date"
        value={from}
        onChange={e => onFrom(e.target.value)}
        title="From date"
        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <input
        type="date"
        value={to}
        onChange={e => onTo(e.target.value)}
        title="To date"
        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring"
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
  // date range — server-side (applied as WHERE conditions on all pages)
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo,   setDateTo]   = useState("");

  // column-level client-side filters (non-date columns only)
  const [colRef,        setColRef]        = useState("");
  const [colMerchant,   setColMerchant]   = useState("");
  const [colTerminal,   setColTerminal]   = useState("");
  const [colMethod,     setColMethod]     = useState("");
  const [colScheme,     setColScheme]     = useState("");
  const [colIssuer,     setColIssuer]     = useState("");
  const [colAmountMin,  setColAmountMin]  = useState("");
  const [colAmountMax,  setColAmountMax]  = useState("");
  const [colCurrency,   setColCurrency]   = useState("");
  const [colStatus,     setColStatus]     = useState("");
  const [colPayout,     setColPayout]     = useState("");
  const [colPayoutRef,  setColPayoutRef]  = useState("");
  const [colPayoutDate, setColPayoutDate] = useState("");
  const [isExporting,   setIsExporting]   = useState(false);

  const apiParams = {
    page,
    pageSize,
    status:       statusFilter    || undefined,
    payoutStatus: payoutFilter    || undefined,
    merchantId:   merchantIdFilter || undefined,
    terminalId:   terminalIdFilter || undefined,
    dateFrom:     dateFrom        || undefined,
    dateTo:       dateTo          || undefined,
  };

  const { data: txPage, isLoading, isPlaceholderData } = useListTransactions(
    apiParams,
    {
      query: {
        placeholderData: keepPreviousData,
        queryKey: getListTransactionsQueryKey(apiParams),
      },
    }
  );

  const filtered = useMemo(() => {
    if (!txPage?.data) return [];
    return txPage.data.filter(tx => {
      if (colRef && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase())) return false;
      if (colMerchant && !(tx.merchantName  ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colTerminal && !(tx.terminalTid   ?? "").toLowerCase().includes(colTerminal.toLowerCase()))  return false;
      if (colMethod   && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase()))            return false;
      if (colScheme   && !(tx.cardScheme    ?? "").toLowerCase().includes(colScheme.toLowerCase()))    return false;
      if (colIssuer   && !(tx.issuingBank   ?? "").toLowerCase().includes(colIssuer.toLowerCase()))   return false;
      if (colAmountMin && Number(tx.amount) < Number(colAmountMin)) return false;
      if (colAmountMax && Number(tx.amount) > Number(colAmountMax)) return false;
      if (colCurrency && !tx.currency.toLowerCase().includes(colCurrency.toLowerCase())) return false;
      if (colStatus   && !tx.status.toLowerCase().includes(colStatus.toLowerCase()))                   return false;
      if (colPayout   && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase()))             return false;
      if (colPayoutRef && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase())) return false;
      if (colPayoutDate && !(tx.payoutDate ?? "").toLowerCase().includes(colPayoutDate.toLowerCase())) return false;
      return true;
    });
  }, [txPage, colRef, colMerchant, colTerminal,
      colMethod, colScheme, colIssuer, colAmountMin, colAmountMax, colCurrency,
      colStatus, colPayout, colPayoutRef, colPayoutDate]);

  // ── export — fetches ALL matching pages then applies client-side filters ──────
  async function exportToExcel() {
    setIsExporting(true);
    try {
      const serverParams = {
        status:       statusFilter     || undefined,
        payoutStatus: payoutFilter     || undefined,
        merchantId:   merchantIdFilter || undefined,
        terminalId:   terminalIdFilter || undefined,
        dateFrom:     dateFrom         || undefined,
        dateTo:       dateTo           || undefined,
        pageSize:     100,
      };

      // Fetch page 1 to get total, then fetch remaining pages in parallel
      const first = await listTransactions({ ...serverParams, page: 1 });
      const totalPages = Math.ceil(first.total / 100);
      const rest = totalPages > 1
        ? await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              listTransactions({ ...serverParams, page: i + 2 })
            )
          )
        : [];

      const allRows = [first, ...rest].flatMap(p => p.data ?? []);

      // Re-apply client-side filters
      const rows = allRows.filter(tx => {
        if (colRef       && !tx.referenceId.toLowerCase().includes(colRef.toLowerCase()))       return false;
        if (colMerchant  && !(tx.merchantName  ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
        if (colTerminal  && !(tx.terminalTid   ?? "").toLowerCase().includes(colTerminal.toLowerCase()))  return false;
        if (colMethod    && !tx.paymentMethod.toLowerCase().includes(colMethod.toLowerCase()))            return false;
        if (colScheme    && !(tx.cardScheme    ?? "").toLowerCase().includes(colScheme.toLowerCase()))    return false;
        if (colIssuer    && !(tx.issuingBank   ?? "").toLowerCase().includes(colIssuer.toLowerCase()))   return false;
        if (colAmountMin && Number(tx.amount) < Number(colAmountMin)) return false;
        if (colAmountMax && Number(tx.amount) > Number(colAmountMax)) return false;
        if (colCurrency  && !tx.currency.toLowerCase().includes(colCurrency.toLowerCase()))              return false;
        if (colStatus    && !tx.status.toLowerCase().includes(colStatus.toLowerCase()))                  return false;
        if (colPayout    && !tx.payoutStatus.toLowerCase().includes(colPayout.toLowerCase()))            return false;
        if (colPayoutRef  && !(tx.payoutReference ?? "").toLowerCase().includes(colPayoutRef.toLowerCase()))  return false;
        if (colPayoutDate && !(tx.payoutDate ?? "").toLowerCase().includes(colPayoutDate.toLowerCase())) return false;
        return true;
      });

      // Map to flat objects with friendly column names
      const sheetData = rows.map(tx => ({
        "Reference ID":     tx.referenceId,
        "Txn Date":         tx.createdAt ? tx.createdAt.replace("T", " ").slice(0, 19) : "",
        "Merchant":         tx.merchantName ?? "",
        "Terminal TID":     tx.terminalTid  ?? "",
        "Method":           METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod,
        "Scheme":           tx.cardScheme   ?? "",
        "Issuing Bank":     tx.issuingBank  ?? "",
        "Amount":           Number(tx.amount),
        "Currency":         tx.currency,
        "Status":           tx.status,
        "Payout Status":    tx.payoutStatus,
        "Payout Reference": tx.payoutReference ?? "",
        "Payout Date":      tx.payoutDate ?? "",
      }));

      const ws = XLSX.utils.json_to_sheet(sheetData);
      // Widen columns automatically
      ws["!cols"] = Object.keys(sheetData[0] ?? {}).map(k => ({
        wch: Math.max(k.length, 14),
      }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Transactions");
      XLSX.writeFile(wb, `transactions-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setIsExporting(false);
    }
  }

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
            className={`overflow-auto rounded-t-md px-3 ${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}
            style={{ maxHeight: "calc(100vh - 310px)" }}
          >
            {/*
              wrapperClassName overrides Table's built-in overflow-auto div so THIS
              outer div is the sole scroll context — required for sticky <th> to work.
            */}
            <Table
              wrapperClassName="overflow-visible border-0 rounded-none"
              style={{ minWidth: 1600, borderCollapse: "separate", borderSpacing: 0 }}
            >

              {/* sticky header — each <th> must be sticky individually */}
              <TableHeader>
                <TableRow className="hover:bg-transparent align-top">

                  <TH className="w-[130px] min-w-[130px]">
                    Reference
                    <ColFilter value={colRef} onChange={setColRef} placeholder="Filter…" />
                  </TH>

                  <TH className="w-[150px] min-w-[150px]">
                    <span className="inline-flex items-center gap-1">
                      Txn Date
                      <svg viewBox="0 0 10 12" width="8" height="10" fill="currentColor" className="text-primary" aria-label="sorted descending">
                        <path d="M5 12 L0 5 L10 5 Z"/>
                        <rect x="4" y="0" width="2" height="5"/>
                      </svg>
                    </span>
                    <ColDateRange
                      from={dateFrom} to={dateTo}
                      onFrom={v => { setDateFrom(v); setPage(1); }}
                      onTo={v   => { setDateTo(v);   setPage(1); }}
                    />
                  </TH>

                  <TH className="w-[80px] min-w-[80px]">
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

                  <TH className="w-[140px] min-w-[140px] text-right">
                    Amount
                    <div className="mt-1 flex flex-row gap-1">
                      <input
                        type="number" min="0" placeholder="Min"
                        value={colAmountMin} onChange={e => setColAmountMin(e.target.value)}
                        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] text-right focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                      <input
                        type="number" min="0" placeholder="Max"
                        value={colAmountMax} onChange={e => setColAmountMax(e.target.value)}
                        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] text-right focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                  </TH>

                  <TH className="w-[68px] min-w-[68px]">
                    CCY
                    <ColFilter value={colCurrency} onChange={setColCurrency} placeholder="Filter…" />
                  </TH>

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

            {/* right: export + prev / next */}
            <div className="flex gap-2">
              <Button
                variant="outline" size="sm"
                onClick={exportToExcel}
                disabled={isExporting || isLoading}
                className="gap-1.5"
              >
                {isExporting
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <FileDown className="h-3.5 w-3.5" />}
                {isExporting ? "Exporting…" : "Export to Excel"}
              </Button>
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

import { useState, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  useListPayouts,
  listPayouts,
  getListPayoutsQueryKey,
} from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Loader2, FileDown, ExternalLink, TrendingUp, Minus, TrendingDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

// ── helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  n.toLocaleString("en-QA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Sticky column header */
function TH({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <TableHead
      className={`sticky top-0 z-20 bg-muted border-b border-border shadow-[0_1px_0_0_hsl(var(--border))] align-top pt-2 text-xs font-semibold uppercase tracking-wide text-foreground ${className}`}
    >
      {children}
    </TableHead>
  );
}

function Cell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <TableCell className={`p-0 ${className}`}>
      <div style={{ height: 38 }} className="flex items-center px-3 text-sm">
        {children}
      </div>
    </TableCell>
  );
}

/** Small text filter input shown under the column label */
function ColFilter({
  value, onChange, placeholder = "Filter…",
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="text" placeholder={placeholder} value={value}
      onChange={e => onChange(e.target.value)}
      className="mt-1 w-full h-6 rounded border border-input bg-background px-1.5 text-[11px] font-normal normal-case tracking-normal focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}

/** From / To date picker pair (server-side range filter) */
function ColDateRange({ from, to, onFrom, onTo }: {
  from: string; to: string;
  onFrom: (v: string) => void; onTo: (v: string) => void;
}) {
  return (
    <div className="mt-1 flex flex-row gap-1">
      <input type="date" value={from} onChange={e => onFrom(e.target.value)} title="From date"
        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring" />
      <input type="date" value={to} onChange={e => onTo(e.target.value)} title="To date"
        className="w-0 flex-1 h-6 rounded border border-input bg-background px-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring" />
    </div>
  );
}

// ── page ─────────────────────────────────────────────────────────────────────

export default function Payouts() {
  const { user } = useAuth();

  const [page, setPage]           = useState(1);
  const [pageSize, setPageSize]   = useState<25 | 50 | 100>(25);
  const [isExporting, setIsExporting] = useState(false);

  // server-side date range
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo,   setDateTo]   = useState("");

  // column filters
  const [colRef,      setColRef]      = useState("");
  const [colMerchant, setColMerchant] = useState("");
  const [colCurrency, setColCurrency] = useState("");

  const apiParams = { page, pageSize, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined };

  const { data: batchPage, isLoading, isPlaceholderData } = useListPayouts(
    apiParams,
    { query: { placeholderData: keepPreviousData, queryKey: getListPayoutsQueryKey(apiParams) } },
  );

  // client-side column filtering (date range is server-side)
  const filtered = useMemo(() => {
    if (!batchPage?.data) return [];
    return batchPage.data.filter(b => {
      if (colRef      && !b.payoutReference.toLowerCase().includes(colRef.toLowerCase()))           return false;
      if (colMerchant && !(b.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colCurrency && !b.currency.toLowerCase().includes(colCurrency.toLowerCase()))             return false;
      return true;
    });
  }, [batchPage, colRef, colMerchant, colCurrency]);

  // ── export ──────────────────────────────────────────────────────────────────
  async function exportToExcel() {
    setIsExporting(true);
    try {
      const exportParams = { pageSize: 100, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined };
      const first = await listPayouts({ ...exportParams, page: 1 });
      const totalPages = Math.ceil(first.total / 100);
      const rest = totalPages > 1
        ? await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              listPayouts({ ...exportParams, page: i + 2 })
            )
          )
        : [];

      const allRows = [first, ...rest].flatMap(p => p.data ?? []);

      const rows = allRows.filter(b => {
        if (colRef      && !b.payoutReference.toLowerCase().includes(colRef.toLowerCase()))           return false;
        if (colMerchant && !(b.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
        if (colCurrency && !b.currency.toLowerCase().includes(colCurrency.toLowerCase()))             return false;
        return true;
      });

      const sheetData = rows.map(b => ({
        "Payout Reference":     b.payoutReference,
        "Statement Date":       b.payoutDate ?? "",
        "Merchant":             b.merchantName,
        "Financial Account":    b.financialAccountNumber ?? "",
        "# Transactions":       b.transactionCount,
        "Gross Amount":         b.grossAmount,
        "Commission (1.5%)":    b.commission,
        "Net Amount":           b.netAmount,
        "Currency":             b.currency,
      }));

      const ws = XLSX.utils.json_to_sheet(sheetData);
      ws["!cols"] = Object.keys(sheetData[0] ?? {}).map(k => ({ wch: Math.max(k.length, 14) }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payouts");
      XLSX.writeFile(wb, `payouts-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setIsExporting(false);
    }
  }

  // ── totals: fetch all rows with the same date filter, then apply column filters ──
  const allParams = { page: 1, pageSize: 500, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined };
  const { data: allData } = useListPayouts(
    allParams,
    { query: { placeholderData: keepPreviousData, queryKey: getListPayoutsQueryKey(allParams) } },
  );

  const totals = useMemo(() => {
    const rows = (allData?.data ?? []).filter(b => {
      if (colRef      && !b.payoutReference.toLowerCase().includes(colRef.toLowerCase()))           return false;
      if (colMerchant && !(b.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colCurrency && !b.currency.toLowerCase().includes(colCurrency.toLowerCase()))             return false;
      return true;
    });
    return rows.reduce(
      (acc, b) => ({
        gross:      acc.gross      + b.grossAmount,
        commission: acc.commission + b.commission,
        net:        acc.net        + b.netAmount,
      }),
      { gross: 0, commission: 0, net: 0 },
    );
  }, [allData, colRef, colMerchant, colCurrency]);

  const showMerchantCol = user?.role !== "merchant";

  const currency = allData?.data?.[0]?.currency ?? "QAR";

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold tracking-tight">Payouts</h2>

      {/* ── summary KPI cards ── */}
      <div className="grid grid-cols-3 gap-4">
        {/* Gross */}
        <Card>
          <CardContent className="pt-5 pb-4 px-5 flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Gross Amount</span>
              <span className="text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {fmt(totals.gross)}
              </span>
              <span className="text-xs text-muted-foreground">{currency} · all paid batches</span>
            </div>
          </CardContent>
        </Card>

        {/* Commission */}
        <Card>
          <CardContent className="pt-5 pb-4 px-5 flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Commission (1.5%)</span>
              <span className="text-2xl font-bold tabular-nums tracking-tight text-red-600 dark:text-red-400">
                {fmt(totals.commission)}
              </span>
              <span className="text-xs text-muted-foreground">{currency} · bank charges</span>
            </div>
          </CardContent>
        </Card>

        {/* Net */}
        <Card>
          <CardContent className="pt-5 pb-4 px-5 flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <Minus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Net Amount</span>
              <span className="text-2xl font-bold tabular-nums tracking-tight text-emerald-700 dark:text-emerald-400">
                {fmt(totals.net)}
              </span>
              <span className="text-xs text-muted-foreground">{currency} · after commission</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0 flex flex-col">
          <div
            className={`overflow-auto rounded-t-md px-3 ${isPlaceholderData ? "opacity-50" : ""} transition-opacity duration-200`}
            style={{ maxHeight: "calc(100vh - 250px)" }}
          >
            <Table wrapperClassName="overflow-visible border-0 rounded-none">
              <TableHeader>
                <TableRow>
                  <TH className="w-[190px] min-w-[190px]">
                    Payout Reference
                    <ColFilter value={colRef} onChange={v => { setColRef(v); setPage(1); }} />
                  </TH>

                  <TH className="w-[200px] min-w-[200px]">
                    <span className="inline-flex items-center gap-1">
                      Statement Date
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

                  {showMerchantCol && (
                    <TH className="w-[160px] min-w-[160px]">
                      Merchant
                      <ColFilter value={colMerchant} onChange={v => { setColMerchant(v); setPage(1); }} />
                    </TH>
                  )}

                  <TH className="w-[160px] min-w-[160px]">
                    Financial Account
                  </TH>

                  <TH className="w-[90px] min-w-[90px] text-right"># Txns</TH>

                  <TH className="w-[140px] min-w-[140px] text-right">Gross Amount</TH>

                  <TH className="w-[140px] min-w-[140px] text-right">
                    Commission
                    <span className="ml-1 text-[10px] font-normal normal-case tracking-normal text-muted-foreground">(1.5%)</span>
                  </TH>

                  <TH className="w-[140px] min-w-[140px] text-right">Net Amount</TH>

                  <TH className="w-[70px] min-w-[70px]">
                    CCY
                    <ColFilter value={colCurrency} onChange={v => { setColCurrency(v); setPage(1); }} />
                  </TH>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={showMerchantCol ? 9 : 8} className="text-center py-16">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={showMerchantCol ? 9 : 8} className="text-center py-16 text-muted-foreground text-sm">
                      No payout batches found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((b) => (
                    <TableRow key={`${b.payoutReference}-${b.merchantId}`} className="hover:bg-muted/40">
                      {/* Payout Reference — links to transactions filtered by this batch */}
                      <Cell>
                        <Link
                          href={`/transactions?payoutRef=${encodeURIComponent(b.payoutReference)}`}
                          className="flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                        >
                          {b.payoutReference}
                          <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                        </Link>
                      </Cell>

                      {/* Statement Date */}
                      <Cell>
                        <span className="text-sm tabular-nums">
                          {b.payoutDate
                            ? new Date(b.payoutDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                            : "—"}
                        </span>
                      </Cell>

                      {/* Merchant */}
                      {showMerchantCol && (
                        <Cell>
                          <span className="truncate max-w-[140px]" title={b.merchantName}>{b.merchantName}</span>
                        </Cell>
                      )}

                      {/* Financial Account */}
                      <Cell>
                        <span className="font-mono text-xs text-muted-foreground">
                          {b.financialAccountNumber ?? "—"}
                        </span>
                      </Cell>

                      {/* # Txns */}
                      <Cell className="text-right">
                        <span className="w-full text-right tabular-nums font-medium">
                          {b.transactionCount}
                        </span>
                      </Cell>

                      {/* Gross Amount */}
                      <Cell className="text-right">
                        <span className="w-full text-right tabular-nums">{fmt(b.grossAmount)}</span>
                      </Cell>

                      {/* Commission */}
                      <Cell className="text-right">
                        <span className="w-full text-right tabular-nums text-destructive/80">{fmt(b.commission)}</span>
                      </Cell>

                      {/* Net Amount */}
                      <Cell className="text-right">
                        <span className="w-full text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          {fmt(b.netAmount)}
                        </span>
                      </Cell>

                      {/* Currency */}
                      <Cell>
                        <span className="text-xs font-medium text-muted-foreground">{b.currency}</span>
                      </Cell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* ── pagination bar ── */}
          <div className="px-4 py-3 border-t flex items-center justify-between text-sm flex-wrap gap-2">

            <div className="text-muted-foreground text-xs">
              {batchPage
                ? filtered.length < (batchPage.data?.length ?? 0)
                  ? `${filtered.length} filtered · ${batchPage.data?.length ?? 0} on page · ${batchPage.total} total`
                  : `${((page - 1) * pageSize) + 1}–${Math.min(page * pageSize, batchPage.total)} of ${batchPage.total}`
                : "Loading…"}
            </div>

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
                onClick={() => setPage(p => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm"
                disabled={!batchPage || page * pageSize >= batchPage.total}
                onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>

          </div>
        </CardContent>
      </Card>
    </div>
  );
}

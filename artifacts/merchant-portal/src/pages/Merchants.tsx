import { useListMerchants, getListMerchantsQueryKey } from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Store } from "lucide-react";
import { useState, useMemo } from "react";

const MCC_LABELS: Record<string, string> = {
  "5732": "Electronics",
  "4814": "Telecom",
  "5411": "Grocery",
  "5511": "Auto Dealer",
  "7011": "Hospitality",
  "5065": "Electronic Parts",
};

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

export default function Merchants() {
  const [search, setSearch] = useState("");
  const [colMerchant, setColMerchant] = useState("");
  const [colMid, setColMid] = useState("");
  const [colMcc, setColMcc] = useState("");
  const [colStatus, setColStatus] = useState("");

  const { data: merchants, isLoading } = useListMerchants(
    { search: search.length > 2 ? search : undefined },
    { query: { placeholderData: keepPreviousData, queryKey: getListMerchantsQueryKey({ search: search.length > 2 ? search : undefined }) } },
  );

  const filtered = useMemo(() => {
    if (!merchants) return [];
    return merchants.filter((m) => {
      if (colMerchant && !m.commercialName.toLowerCase().includes(colMerchant.toLowerCase()) && !m.legalName.toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colMid && !m.mid.toLowerCase().includes(colMid.toLowerCase())) return false;
      if (colMcc && !m.mcc.includes(colMcc) && !(MCC_LABELS[m.mcc] ?? "").toLowerCase().includes(colMcc.toLowerCase())) return false;
      if (colStatus && !m.status.toLowerCase().includes(colStatus.toLowerCase())) return false;
      return true;
    });
  }, [merchants, colMerchant, colMid, colMcc, colStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Merchant Directory</h2>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or MID…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="align-top">
                <TableHead>
                  Merchant
                  <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter name…" />
                </TableHead>
                <TableHead>
                  MID
                  <ColFilter value={colMid} onChange={setColMid} placeholder="Filter MID…" />
                </TableHead>
                <TableHead>
                  MCC
                  <ColFilter value={colMcc} onChange={setColMcc} placeholder="Filter MCC…" />
                </TableHead>
                <TableHead>Terminals</TableHead>
                <TableHead>
                  Status
                  <ColFilter value={colStatus} onChange={setColStatus} placeholder="Filter status…" />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : !filtered || filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No merchants found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((m) => (
                  <TableRow key={m.id} className="cursor-pointer group relative">
                    <TableCell className="font-medium">
                      <Link href={`/merchants/${m.id}`} className="absolute inset-0 z-10" />
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded shrink-0 flex items-center justify-center" style={{ background: "rgba(164,0,70,0.1)" }}>
                          <Store className="w-3.5 h-3.5" style={{ color: "#A40046" }} />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate max-w-[160px]" title={m.commercialName}>{m.commercialName}</div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-[160px]">{m.legalName}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{m.mid}</TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">{m.mcc}</span>
                      <span className="text-[11px] text-muted-foreground ml-1">{MCC_LABELS[m.mcc] ?? ""}</span>
                    </TableCell>
                    <TableCell className="text-sm">{m.terminalCount ?? 0}</TableCell>
                    <TableCell>
                      <StatusBadge status={m.status} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

import { useListMerchants, getListMerchantsQueryKey } from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Store } from "lucide-react";
import { useState } from "react";

const MCC_LABELS: Record<string, string> = {
  "5732": "Electronics",
  "4814": "Telecom",
  "5411": "Grocery",
  "5511": "Auto Dealer",
  "7011": "Hospitality",
};

export default function Merchants() {
  const [search, setSearch] = useState("");
  const { data: merchants, isLoading } = useListMerchants(
    { search: search.length > 2 ? search : undefined },
    { query: { placeholderData: keepPreviousData, queryKey: getListMerchantsQueryKey({ search: search.length > 2 ? search : undefined }) } },
  );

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
              <TableRow>
                <TableHead>Merchant</TableHead>
                <TableHead>MID</TableHead>
                <TableHead>MCC</TableHead>
                <TableHead>Terminals</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : !merchants || merchants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No merchants found.
                  </TableCell>
                </TableRow>
              ) : (
                merchants.map((m) => (
                  <TableRow key={m.id} className="cursor-pointer group relative">
                    <TableCell className="font-medium">
                      <Link href={`/merchants/${m.id}`} className="absolute inset-0 z-10" />
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded shrink-0 flex items-center justify-center" style={{ background: "rgba(164,0,70,0.1)" }}>
                          <Store className="w-4 h-4" style={{ color: "#A40046" }} />
                        </div>
                        <div>
                          <div>{m.commercialName}</div>
                          <div className="text-xs text-muted-foreground">{m.legalName}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground">{m.mid}</TableCell>
                    <TableCell>
                      <span className="font-mono">{m.mcc}</span>
                      <div className="text-xs text-muted-foreground">{MCC_LABELS[m.mcc] ?? ""}</div>
                    </TableCell>
                    <TableCell>{m.terminalCount ?? 0}</TableCell>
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

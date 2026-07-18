import { useListTerminals } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, TerminalSquare } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { useState, useMemo } from "react";

const MFG_COLORS: Record<string, { bg: string; text: string }> = {
  OMA:  { bg: "rgba(164,0,70,0.12)",  text: "#A40046" },
  AMP:  { bg: "rgba(0,60,120,0.10)",  text: "#003C78" },
  VPOS: { bg: "rgba(0,130,80,0.10)",  text: "#008250" },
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

export default function Terminals() {
  const { data: terminals, isLoading } = useListTerminals();

  const [colTid, setColTid] = useState("");
  const [colMfg, setColMfg] = useState("");
  const [colModel, setColModel] = useState("");
  const [colMerchant, setColMerchant] = useState("");
  const [colLocation, setColLocation] = useState("");

  const filtered = useMemo(() => {
    if (!terminals) return [];
    return terminals.filter((t) => {
      if (colTid && !t.terminalId.toLowerCase().includes(colTid.toLowerCase())) return false;
      if (colMfg && !t.manufacturer.toLowerCase().includes(colMfg.toLowerCase())) return false;
      if (colModel && !t.model.toLowerCase().includes(colModel.toLowerCase()) && !(t.serialNumber ?? "").toLowerCase().includes(colModel.toLowerCase())) return false;
      if (colMerchant && !(t.merchantName ?? "").toLowerCase().includes(colMerchant.toLowerCase())) return false;
      if (colLocation && !(t.location ?? "").toLowerCase().includes(colLocation.toLowerCase())) return false;
      return true;
    });
  }, [terminals, colTid, colMfg, colModel, colMerchant, colLocation]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between items-start gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Terminal Fleet</h2>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="align-top">
                <TableHead>
                  TID
                  <ColFilter value={colTid} onChange={setColTid} placeholder="Filter TID…" />
                </TableHead>
                <TableHead>
                  Manufacturer
                  <ColFilter value={colMfg} onChange={setColMfg} placeholder="Filter mfg…" />
                </TableHead>
                <TableHead>
                  Model
                  <ColFilter value={colModel} onChange={setColModel} placeholder="Filter model…" />
                </TableHead>
                <TableHead>
                  Merchant
                  <ColFilter value={colMerchant} onChange={setColMerchant} placeholder="Filter merchant…" />
                </TableHead>
                <TableHead>
                  Location
                  <ColFilter value={colLocation} onChange={setColLocation} placeholder="Filter location…" />
                </TableHead>
                <TableHead>Installed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : !filtered || filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No terminals found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((t) => {
                  const mfg = MFG_COLORS[t.manufacturer] ?? MFG_COLORS.OMA;
                  return (
                    <TableRow key={t.id} className="cursor-pointer group relative">
                      <TableCell className="font-mono text-xs font-medium">
                        <Link href={`/terminals/${t.id}`} className="absolute inset-0 z-10" />
                        <div className="flex items-center gap-1.5">
                          <TerminalSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          {t.terminalId}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className="px-1.5 py-0.5 rounded text-[11px] font-bold"
                          style={{ background: mfg.bg, color: mfg.text }}
                        >
                          {t.manufacturer}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        {t.model}
                        <span className="text-muted-foreground font-mono ml-1">{t.serialNumber || ""}</span>
                      </TableCell>
                      <TableCell className="text-xs">{t.merchantName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-[140px]">{t.location || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {t.installedAt ? formatDateTime(t.installedAt).split(",")[0] : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

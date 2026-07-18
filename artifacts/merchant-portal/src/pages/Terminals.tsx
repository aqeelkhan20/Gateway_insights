import { useListTerminals } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, TerminalSquare } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

const MFG_COLORS: Record<string, { bg: string; text: string }> = {
  OMA:  { bg: "rgba(164,0,70,0.12)",  text: "#A40046" },
  AMP:  { bg: "rgba(0,60,120,0.10)",  text: "#003C78" },
  VPOS: { bg: "rgba(0,130,80,0.10)",  text: "#008250" },
};

export default function Terminals() {
  const { data: terminals, isLoading } = useListTerminals();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between items-start gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Terminal Fleet</h2>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>TID</TableHead>
                <TableHead>Manufacturer</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Merchant</TableHead>
                <TableHead>Location</TableHead>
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
              ) : !terminals || terminals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No terminals found.
                  </TableCell>
                </TableRow>
              ) : (
                terminals.map((t) => {
                  const mfg = MFG_COLORS[t.manufacturer] ?? MFG_COLORS.OMA;
                  return (
                    <TableRow key={t.id} className="cursor-pointer group relative">
                      <TableCell className="font-mono font-medium">
                        <Link href={`/terminals/${t.id}`} className="absolute inset-0 z-10" />
                        <div className="flex items-center gap-2">
                          <TerminalSquare className="w-4 h-4 text-muted-foreground shrink-0" />
                          {t.terminalId}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold"
                          style={{ background: mfg.bg, color: mfg.text }}
                        >
                          {t.manufacturer}
                        </span>
                      </TableCell>
                      <TableCell>
                        {t.model}
                        <div className="text-xs text-muted-foreground font-mono">{t.serialNumber || "—"}</div>
                      </TableCell>
                      <TableCell>{t.merchantName}</TableCell>
                      <TableCell className="text-muted-foreground">{t.location || "—"}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">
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

import { useListTerminals } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2, Terminal as TerminalIcon } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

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
                <TableHead>Model</TableHead>
                <TableHead>Merchant</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Software</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Seen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : !terminals || terminals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    No terminals found.
                  </TableCell>
                </TableRow>
              ) : (
                terminals.map((t) => (
                  <TableRow key={t.id} className="cursor-pointer group relative">
                    <TableCell className="font-mono font-medium">
                      <Link href={`/terminals/${t.id}`} className="absolute inset-0 z-10" />
                      <div className="flex items-center gap-2">
                        <TerminalIcon className="w-4 h-4 text-muted-foreground" />
                        {t.terminalId}
                      </div>
                    </TableCell>
                    <TableCell>
                      {t.model}
                      <div className="text-xs text-muted-foreground font-mono">{t.serialNumber || 'N/A'}</div>
                    </TableCell>
                    <TableCell>{t.merchantName}</TableCell>
                    <TableCell>{t.location || "-"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{t.softwareVersion || "-"}</TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {formatDateTime(t.lastSeenAt)}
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

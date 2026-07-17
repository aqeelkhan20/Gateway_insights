import { useRoute } from "wouter";
import { 
  useGetMerchant, 
  getGetMerchantQueryKey,
  useListTerminals, 
  getListTerminalsQueryKey,
  useListTransactions,
  getListTransactionsQueryKey
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Loader2, ArrowLeft, Mail, Phone, MapPin, Building, CreditCard, Terminal as TerminalIcon } from "lucide-react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function MerchantDetail() {
  const [, params] = useRoute("/merchants/:merchantId");
  const merchantId = params?.merchantId;
  const [activeTab, setActiveTab] = useState<"terminals" | "transactions">("terminals");

  const { data: merchant, isLoading: isMerchantLoading } = useGetMerchant(merchantId!, {
    query: { enabled: !!merchantId, queryKey: getGetMerchantQueryKey(merchantId!) }
  });

  const { data: terminals, isLoading: isTerminalsLoading } = useListTerminals(
    { merchantId },
    { query: { enabled: !!merchantId && activeTab === "terminals", queryKey: getListTerminalsQueryKey({ merchantId }) } }
  );

  const { data: txPage, isLoading: isTxLoading } = useListTransactions(
    { merchantId, pageSize: 10 },
    { query: { enabled: !!merchantId && activeTab === "transactions", queryKey: getListTransactionsQueryKey({ merchantId, pageSize: 10 }) } }
  );

  if (isMerchantLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!merchant) return <div>Merchant not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/merchants" className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            {merchant.name}
            <StatusBadge status={merchant.status} />
          </h2>
          <p className="text-muted-foreground font-mono mt-1 text-sm">MID: {merchant.mid}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Business Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[24px_1fr] items-start gap-2 text-sm">
              <Building className="w-4 h-4 text-muted-foreground mt-0.5" />
              <div>
                <span className="text-muted-foreground block text-xs">Category</span>
                {merchant.category}
              </div>
            </div>
            <div className="grid grid-cols-[24px_1fr] items-start gap-2 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground mt-0.5" />
              <div>
                <span className="text-muted-foreground block text-xs">Email</span>
                {merchant.contactEmail || "-"}
              </div>
            </div>
            <div className="grid grid-cols-[24px_1fr] items-start gap-2 text-sm">
              <Phone className="w-4 h-4 text-muted-foreground mt-0.5" />
              <div>
                <span className="text-muted-foreground block text-xs">Phone</span>
                {merchant.contactPhone || "-"}
              </div>
            </div>
            <div className="grid grid-cols-[24px_1fr] items-start gap-2 text-sm">
              <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
              <div>
                <span className="text-muted-foreground block text-xs">Address</span>
                {merchant.address || "-"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Settlement & Limits</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-muted-foreground block text-xs mb-1">Currency</span>
                <div className="font-mono text-sm">{merchant.settlementCurrency}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1">Account Name</span>
                <div className="font-medium text-sm">{merchant.settlementAccountName || "-"}</div>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground block text-xs mb-1">Account Number</span>
                <div className="font-mono text-sm">{merchant.settlementAccountNumber || "-"}</div>
              </div>
              <div className="pt-2 border-t col-span-2 grid grid-cols-2">
                <div>
                  <span className="text-muted-foreground block text-xs mb-1">Daily Limit</span>
                  <div className="font-mono text-sm">{merchant.dailyTransactionLimit ? formatCurrency(merchant.dailyTransactionLimit, merchant.settlementCurrency) : "Unlimited"}</div>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs mb-1">Monthly Limit</span>
                  <div className="font-mono text-sm">{merchant.monthlyTransactionLimit ? formatCurrency(merchant.monthlyTransactionLimit, merchant.settlementCurrency) : "Unlimited"}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="border-b flex gap-6">
        <button 
          onClick={() => setActiveTab("terminals")}
          className={`pb-2 border-b-2 font-medium text-sm transition-colors ${activeTab === "terminals" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Active Terminals ({merchant.terminalCount || 0})
        </button>
        <button 
          onClick={() => setActiveTab("transactions")}
          className={`pb-2 border-b-2 font-medium text-sm transition-colors ${activeTab === "transactions" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Recent Transactions
        </button>
      </div>

      <div>
        {activeTab === "terminals" && (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>TID</TableHead>
                  <TableHead>Model / S.N.</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isTerminalsLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></TableCell></TableRow>
                ) : terminals?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-muted-foreground">No terminals registered.</TableCell></TableRow>
                ) : terminals?.map(t => (
                  <TableRow key={t.id} className="relative group cursor-pointer">
                    <TableCell className="font-mono">
                      <Link href={`/terminals/${t.id}`} className="absolute inset-0 z-10" />
                      {t.terminalId}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{t.model}</div>
                      <div className="text-xs text-muted-foreground font-mono">{t.serialNumber}</div>
                    </TableCell>
                    <TableCell>{t.location || "-"}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(t.lastSeenAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {activeTab === "transactions" && (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isTxLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></TableCell></TableRow>
                ) : txPage?.data.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-muted-foreground">No recent transactions.</TableCell></TableRow>
                ) : txPage?.data.map(tx => (
                  <TableRow key={tx.id} className="relative group cursor-pointer">
                    <TableCell className="font-mono">
                      <Link href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                      {tx.referenceId}
                    </TableCell>
                    <TableCell className="font-mono font-medium">
                      {formatCurrency(tx.amount, tx.currency)}
                    </TableCell>
                    <TableCell>
                      <div className="capitalize">{tx.paymentMethod.replace("_", " ")}</div>
                      {tx.cardScheme && <div className="text-xs text-muted-foreground uppercase">{tx.cardScheme} {tx.maskedPan}</div>}
                    </TableCell>
                    <TableCell><StatusBadge status={tx.status} /></TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(tx.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-4 border-t flex justify-end">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactions?merchantId=${merchantId}`}>View All Transactions</Link>
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

import { useRoute, Link } from "wouter";
import {
  useGetMerchant, getGetMerchantQueryKey,
  useListTerminals, getListTerminalsQueryKey,
  useListTransactions, getListTransactionsQueryKey,
  useGetFinancialAccount, getGetFinancialAccountQueryKey,
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Loader2, ArrowLeft, Mail, Phone, Building2, CreditCard,
  TerminalSquare, ChevronRight, Wallet, Hash,
} from "lucide-react";
import { Link as WouterLink } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const MCC_LABELS: Record<string, string> = {
  "5732": "Electronics Stores",
  "4814": "Telecommunication Services",
  "5411": "Grocery Stores / Supermarkets",
  "5511": "Car Dealers – New & Used",
  "7011": "Hotels & Motels",
};

export default function MerchantDetail() {
  const [, params] = useRoute("/merchants/:merchantId");
  const merchantId = params?.merchantId;
  const [activeTab, setActiveTab] = useState<"terminals" | "transactions">("terminals");
  const { user } = useAuth();
  const isBackoffice = user?.role === "backoffice";

  const { data: merchant, isLoading } = useGetMerchant(merchantId!, {
    query: { enabled: !!merchantId, queryKey: getGetMerchantQueryKey(merchantId!) },
  });

  const { data: fa } = useGetFinancialAccount(merchant?.financialAccountId ?? "", {
    query: {
      enabled: !!merchant?.financialAccountId && isBackoffice,
      queryKey: getGetFinancialAccountQueryKey(merchant?.financialAccountId ?? ""),
    },
  });

  const { data: terminals, isLoading: isTerminalsLoading } = useListTerminals(
    { merchantId },
    { query: { enabled: !!merchantId && activeTab === "terminals", queryKey: getListTerminalsQueryKey({ merchantId }) } },
  );

  const { data: txPage, isLoading: isTxLoading } = useListTransactions(
    { merchantId, pageSize: 10 },
    { query: { enabled: !!merchantId && activeTab === "transactions", queryKey: getListTransactionsQueryKey({ merchantId, pageSize: 10 }) } },
  );

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!merchant) return <div>Merchant not found</div>;

  return (
    <div className="space-y-6">
      {/* Breadcrumb — backoffice only */}
      {isBackoffice && fa && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          <WouterLink href="/customers" className="hover:text-foreground flex items-center gap-1 transition-colors">
            <Building2 className="w-3.5 h-3.5" /> Customers
          </WouterLink>
          <ChevronRight className="w-3.5 h-3.5" />
          <WouterLink href={`/customers/${fa.customerId}`} className="hover:text-foreground transition-colors">
            {fa.customerName}
          </WouterLink>
          <ChevronRight className="w-3.5 h-3.5" />
          <WouterLink href={`/financial-accounts/${merchant.financialAccountId}`} className="hover:text-foreground transition-colors">
            {fa.name}
          </WouterLink>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-foreground font-medium">{merchant.commercialName}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-4">
        <WouterLink href="/merchants" className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </WouterLink>
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            {merchant.commercialName}
            <StatusBadge status={merchant.status} />
          </h2>
          <p className="text-muted-foreground text-sm mt-0.5">{merchant.legalName}</p>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">MID</p>
          <p className="font-mono font-bold mt-1">{merchant.mid}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">MCC</p>
          <p className="font-mono font-bold mt-1">{merchant.mcc}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{MCC_LABELS[merchant.mcc] ?? "—"}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Terminals</p>
          <p className="font-bold text-lg mt-1">{merchant.terminalCount}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Since</p>
          <p className="font-bold mt-1 text-sm">{formatDateTime(merchant.createdAt).split(",")[0]}</p>
        </CardContent></Card>
      </div>

      {/* Contact cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Legal Contact</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<Building2 className="w-4 h-4" />} label="Legal Name" value={merchant.legalName} />
            <Row icon={<Mail className="w-4 h-4" />} label="Email" value={merchant.legalContactEmail} />
            <Row icon={<Phone className="w-4 h-4" />} label="Phone" value={merchant.legalContactPhone} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Commercial Contact</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<Building2 className="w-4 h-4" />} label="Commercial Name" value={merchant.commercialName} />
            <Row icon={<Mail className="w-4 h-4" />} label="Email" value={merchant.commercialContactEmail} />
            <Row icon={<Phone className="w-4 h-4" />} label="Phone" value={merchant.commercialContactPhone} />
          </CardContent>
        </Card>
      </div>

      {/* Tab: Terminals / Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-0">
          <div className="flex gap-1 border-b border-border w-full">
            {(["terminals", "transactions"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize border-b-2 transition-colors -mb-px ${
                  activeTab === tab
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activeTab === "terminals" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>TID</TableHead>
                  <TableHead>Manufacturer</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Installed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isTerminalsLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></TableCell></TableRow>
                ) : terminals?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-muted-foreground">No terminals found.</TableCell></TableRow>
                ) : terminals?.map((t) => (
                  <TableRow key={t.id} className="relative group cursor-pointer">
                    <TableCell className="font-mono font-semibold">
                      <WouterLink href={`/terminals/${t.id}`} className="absolute inset-0 z-10" />
                      {t.terminalId}
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-0.5 rounded text-xs font-bold"
                        style={{ background: "rgba(164,0,70,0.1)", color: "#A40046" }}>
                        {t.manufacturer}
                      </span>
                    </TableCell>
                    <TableCell>{t.model}</TableCell>
                    <TableCell className="text-muted-foreground">{t.location || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {t.installedAt ? formatDateTime(t.installedAt).split(",")[0] : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {activeTab === "transactions" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Terminal</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Txn Date</TableHead>
                  <TableHead>Payout Ref</TableHead>
                  <TableHead>Payout Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isTxLoading ? (
                  <TableRow><TableCell colSpan={7} className="text-center h-24"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></TableCell></TableRow>
                ) : txPage?.data.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center h-24 text-muted-foreground">No transactions.</TableCell></TableRow>
                ) : txPage?.data.map((tx) => (
                  <TableRow key={tx.id} className="relative group cursor-pointer">
                    <TableCell className="font-mono text-xs">
                      <WouterLink href={`/transactions/${tx.id}`} className="absolute inset-0 z-10" />
                      {tx.referenceId}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {tx.terminalTid || "—"}
                    </TableCell>
                    <TableCell className="font-mono font-medium text-right">{formatCurrency(tx.amount, tx.currency)}</TableCell>
                    <TableCell><StatusBadge status={tx.status} /></TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap text-xs">
                      {formatDateTime(tx.createdAt)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {tx.payoutReference ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {tx.payoutDate ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[20px_1fr] items-start gap-2.5 text-sm">
      <span className="text-muted-foreground mt-0.5">{icon}</span>
      <div>
        <span className="text-muted-foreground block text-xs mb-0.5">{label}</span>
        <span>{value || "—"}</span>
      </div>
    </div>
  );
}

import { useRoute, Link } from "wouter";
import { useGetFinancialAccount, getGetFinancialAccountQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Loader2, ArrowLeft, Building2, Mail, Phone, MapPin,
  ChevronRight, Wallet, Store, CreditCard,
} from "lucide-react";
import { formatDateTime, formatCurrency } from "@/lib/utils";

const MCC_LABELS: Record<string, string> = {
  "5732": "Electronics Stores",
  "4814": "Telecommunication Services",
  "5411": "Grocery Stores / Supermarkets",
  "5511": "Car Dealers – New & Used",
  "7011": "Hotels & Motels",
};

export default function FinancialAccountDetail() {
  const [, params] = useRoute("/financial-accounts/:accountId");
  const accountId = params?.accountId;

  const { data: fa, isLoading } = useGetFinancialAccount(accountId!, {
    query: { enabled: !!accountId, queryKey: getGetFinancialAccountQueryKey(accountId!) },
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!fa) return <div>Financial account not found</div>;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
        <Link href="/customers" className="hover:text-foreground flex items-center gap-1 transition-colors">
          <Building2 className="w-3.5 h-3.5" /> Customers
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/customers/${fa.customerId}`} className="hover:text-foreground transition-colors">
          {fa.customerName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{fa.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/customers/${fa.customerId}`} className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: "rgba(164,0,70,0.1)" }}>
            <Wallet className="w-6 h-6" style={{ color: "#A40046" }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight">{fa.name}</h2>
              <StatusBadge status={fa.status} />
            </div>
            <p className="text-muted-foreground text-sm">{fa.customerName}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Balance", value: formatCurrency(fa.balance, fa.currency), mono: true },
          { label: "Currency", value: fa.currency, mono: true },
          { label: "Merchants", value: String(fa.merchants.length) },
          { label: "Since", value: formatDateTime(fa.createdAt).split(",")[0] },
        ].map(({ label, value, mono }) => (
          <Card key={label}>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-lg font-bold mt-1 ${mono ? "font-mono" : ""}`}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Legal & Commercial contact */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Legal Contact</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<MapPin className="w-4 h-4" />} label="Address" value={fa.legalAddress} />
            <Row icon={<Mail className="w-4 h-4" />} label="Email" value={fa.legalContactEmail} />
            <Row icon={<Phone className="w-4 h-4" />} label="Phone" value={fa.legalContactPhone} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Commercial Contact</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<MapPin className="w-4 h-4" />} label="Address" value={fa.commercialAddress} />
            <Row icon={<Mail className="w-4 h-4" />} label="Email" value={fa.commercialContactEmail} />
            <Row icon={<Phone className="w-4 h-4" />} label="Phone" value={fa.commercialContactPhone} />
          </CardContent>
        </Card>
      </div>

      {/* Merchants */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Merchants ({fa.merchants.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fa.merchants.map((m) => (
            <Link key={m.id} href={`/merchants/${m.id}`}>
              <Card className="hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg shrink-0" style={{ background: "rgba(164,0,70,0.08)" }}>
                        <Store className="w-4 h-4" style={{ color: "#A40046" }} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{m.commercialName}</p>
                        <p className="text-xs text-muted-foreground truncate">{m.legalName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={m.status} />
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">MID</span>
                    <span className="font-mono font-semibold">{m.mid}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">MCC</span>
                    <span className="font-mono">{m.mcc} – {MCC_LABELS[m.mcc] ?? m.mcc}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Terminals</span>
                    <span className="font-semibold">{m.terminalCount}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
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

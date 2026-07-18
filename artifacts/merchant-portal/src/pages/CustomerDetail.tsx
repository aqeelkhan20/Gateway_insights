import { useRoute, Link } from "wouter";
import { useGetCustomer, getGetCustomerQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Loader2, ArrowLeft, Building2, Mail, Phone, MapPin,
  CreditCard, ChevronRight, Wallet,
} from "lucide-react";
import { formatDateTime, formatCurrency } from "@/lib/utils";

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:customerId");
  const customerId = params?.customerId;

  const { data: customer, isLoading } = useGetCustomer(customerId!, {
    query: { enabled: !!customerId, queryKey: getGetCustomerQueryKey(customerId!) },
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!customer) return <div>Customer not found</div>;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/customers" className="hover:text-foreground flex items-center gap-1 transition-colors">
          <Building2 className="w-3.5 h-3.5" /> Customers
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{customer.commercialName}</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/customers" className="p-2 hover:bg-muted rounded-md transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: "rgba(164,0,70,0.1)" }}>
            <Building2 className="w-6 h-6" style={{ color: "#A40046" }} />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{customer.commercialName}</h2>
            <p className="text-muted-foreground text-sm">{customer.legalName}</p>
          </div>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Contact Information</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<Mail className="w-4 h-4" />} label="Email" value={customer.contactEmail} />
            <Row icon={<Phone className="w-4 h-4" />} label="Phone" value={customer.contactPhone} />
            <Row icon={<MapPin className="w-4 h-4" />} label="Address" value={customer.address} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Account Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row icon={<Wallet className="w-4 h-4" />} label="Financial Accounts" value={String(customer.financialAccounts.length)} />
            <Row icon={<CreditCard className="w-4 h-4" />} label="Total Merchants"
              value={String(customer.financialAccounts.reduce((s, fa) => s + fa.merchantCount, 0))} />
            <Row icon={<Building2 className="w-4 h-4" />} label="Member Since"
              value={formatDateTime(customer.createdAt).split(",")[0]} />
          </CardContent>
        </Card>
      </div>

      {/* Financial Accounts */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Financial Accounts ({customer.financialAccounts.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {customer.financialAccounts.map((fa) => (
            <Link key={fa.id} href={`/financial-accounts/${fa.id}`}>
              <Card className="hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg shrink-0" style={{ background: "rgba(164,0,70,0.08)" }}>
                        <Wallet className="w-4 h-4" style={{ color: "#A40046" }} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{fa.name}</p>
                        <StatusBadge status={fa.status} />
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Balance</span>
                    <span className="font-bold font-mono">{formatCurrency(fa.balance, fa.currency)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Merchants</span>
                    <span className="font-semibold">{fa.merchantCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Currency</span>
                    <span className="font-mono">{fa.currency}</span>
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

import {
  useListFinancialAccounts, getListFinancialAccountsQueryKey,
  useListMerchants, getListMerchantsQueryKey,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Loader2, Store, Landmark, Banknote, TrendingUp, ChevronRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const MCC_LABELS: Record<string, string> = {
  "5732": "Electronics",
  "4814": "Telecom",
  "5411": "Grocery",
  "5511": "Auto Dealer",
  "7011": "Hospitality",
};

export default function CustomerAccounts() {
  const { data: accounts, isLoading: isAccountsLoading } = useListFinancialAccounts(
    {},
    { query: { queryKey: getListFinancialAccountsQueryKey({}) } },
  );

  const { data: merchants, isLoading: isMerchantsLoading } = useListMerchants(
    {},
    { query: { queryKey: getListMerchantsQueryKey({}) } },
  );

  const isLoading = isAccountsLoading || isMerchantsLoading;

  // Group merchants by financialAccountId for fast lookup
  const merchantsByFa = (merchants ?? []).reduce<Record<string, typeof merchants>>((acc, m) => {
    const key = m.financialAccountId;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(m);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">My Financial Accounts</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Your settlement accounts and the merchants registered under each one.
        </p>
      </div>

      {!accounts || accounts.length === 0 ? (
        <Card>
          <CardContent className="h-40 flex items-center justify-center text-muted-foreground">
            No financial accounts found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {accounts.map((fa) => {
            const fasMerchants = merchantsByFa[fa.id] ?? [];
            return (
              <div key={fa.id} className="space-y-3">
                {/* FA header card */}
                <div className="flex items-start gap-4 p-5 rounded-xl border bg-card shadow-sm">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: "rgba(200,16,46,0.09)" }}
                  >
                    <Landmark className="w-5 h-5" style={{ color: "#C8102E" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-semibold text-base">{fa.name}</h3>
                      <StatusBadge status={fa.status} />
                    </div>
                    <div className="flex items-center gap-6 mt-2 flex-wrap">
                      <Metric
                        icon={<Banknote className="w-3.5 h-3.5" />}
                        label="Balance"
                        value={formatCurrency(fa.balance, fa.currency)}
                        mono
                      />
                      <Metric
                        icon={<Store className="w-3.5 h-3.5" />}
                        label="Merchants"
                        value={String(fasMerchants.length)}
                      />
                      <Metric
                        icon={<TrendingUp className="w-3.5 h-3.5" />}
                        label="Currency"
                        value={fa.currency}
                        mono
                      />
                      {fa.accountNumber && (
                        <Metric
                          icon={<Landmark className="w-3.5 h-3.5" />}
                          label="Account No."
                          value={fa.accountNumber}
                          mono
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Merchants under this FA */}
                {fasMerchants.length === 0 ? (
                  <div className="ml-4 pl-4 border-l-2 border-border">
                    <p className="text-sm text-muted-foreground py-3">No merchants registered under this account.</p>
                  </div>
                ) : (
                  <div className="ml-4 pl-4 border-l-2 border-border space-y-2">
                    {fasMerchants.map((m) => (
                      <Link key={m.id} href={`/merchants/${m.id}`}>
                        <div className="group flex items-center gap-4 p-4 rounded-lg border bg-card hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer">
                          <div
                            className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
                            style={{ background: "rgba(164,0,70,0.08)" }}
                          >
                            <Store className="w-4 h-4" style={{ color: "#A40046" }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm">{m.commercialName}</span>
                              <StatusBadge status={m.status} />
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground flex-wrap">
                              <span className="font-mono">MID: {m.mid}</span>
                              <span>
                                MCC {m.mcc}
                                {MCC_LABELS[m.mcc] ? ` — ${MCC_LABELS[m.mcc]}` : ""}
                              </span>
                              <span>{m.terminalCount ?? 0} terminal{m.terminalCount !== 1 ? "s" : ""}</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {icon}
      <span>{label}:</span>
      <span className={`font-medium text-foreground ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

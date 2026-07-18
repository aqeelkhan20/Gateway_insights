import { useListCustomers, getListCustomersQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Building2, ChevronRight, Mail, Phone } from "lucide-react";
import { useState } from "react";
import { formatDateTime } from "@/lib/utils";

export default function Customers() {
  const [search, setSearch] = useState("");

  const { data: customers, isLoading } = useListCustomers(
    { search: search || undefined },
    { query: { queryKey: getListCustomersQueryKey({ search: search || undefined }) } },
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Customers</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Top-level entities — each customer holds one or more financial accounts.
        </p>
      </div>

      <div className="relative w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search customers…"
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : customers?.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">
            No customers found.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers?.map((c) => (
            <Link key={c.id} href={`/customers/${c.id}`}>
              <Card className="hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg shrink-0" style={{ background: "rgba(164,0,70,0.1)" }}>
                        <Building2 className="w-4 h-4" style={{ color: "#A40046" }} />
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="text-base truncate">{c.commercialName}</CardTitle>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{c.legalName}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1 transition-colors" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  {c.contactEmail && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{c.contactEmail}</span>
                    </div>
                  )}
                  {c.contactPhone && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span>{c.contactPhone}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-border mt-2">
                    <span className="text-xs text-muted-foreground">Financial Accounts</span>
                    <span
                      className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(164,0,70,0.1)", color: "#A40046" }}
                    >
                      {c.financialAccountCount}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Since {formatDateTime(c.createdAt).split(",")[0]}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

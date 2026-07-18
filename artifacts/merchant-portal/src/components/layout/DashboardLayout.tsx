import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@workspace/api-client-react";
import {
  LayoutDashboard, Store, CreditCard, TerminalSquare,
  LogOut, Loader2, ChevronRight, Building2, Landmark,
  PanelLeftClose, PanelLeftOpen, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<string, string> = {
  backoffice: "Back Office",
  customer: "Customer",
  merchant: "Merchant",
};

const LS_KEY = "sidebar-collapsed";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [location] = useLocation();
  const logoutMutation = useLogout();
  const [_, setLocation] = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem(LS_KEY) === "1"; } catch { return false; }
  });

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, collapsed ? "1" : "0"); } catch {}
  }, [collapsed]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => setLocation("/login"),
    });
  };

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["merchant", "backoffice", "customer"] },
    { href: "/customers", label: "Customers", icon: Building2, roles: ["backoffice"] },
    { href: "/accounts", label: "My Accounts", icon: Landmark, roles: ["customer"] },
    { href: "/merchants", label: "Merchants", icon: Store, roles: ["merchant", "backoffice", "customer"] },
    { href: "/terminals", label: "Terminals", icon: TerminalSquare, roles: ["merchant", "backoffice", "customer"] },
    { href: "/transactions", label: "Transactions", icon: CreditCard, roles: ["merchant", "backoffice", "customer"] },
    { href: "/payouts",      label: "Payouts",      icon: Wallet,     roles: ["merchant", "backoffice", "customer"] },
  ].filter((item) => item.roles.includes(user.role));

  const pageTitle =
    navItems.find((i) => location === i.href || (i.href !== "/" && location.startsWith(i.href)))
      ?.label ?? "Overview";

  return (
    <div className="flex min-h-screen bg-background text-foreground">

      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col shrink-0 transition-all duration-200",
          collapsed ? "w-[52px]" : "w-64"
        )}
      >
        {/* Brand */}
        <div className={cn(
          "h-20 flex items-center border-b border-sidebar-border shrink-0 overflow-hidden",
          collapsed ? "justify-center px-0" : "gap-3 px-5"
        )}>
          <img src="/cbq-logo-white-mark.png" alt="CBQ" className="h-10 w-10 object-contain shrink-0" />
          {!collapsed && (
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-white font-bold text-sm tracking-wide">COMMERCIAL BANK</span>
              <span className="text-white/50 text-[10px]">البنك التجاري</span>
              <span className="text-white/40 text-[9px] tracking-wider uppercase mt-0.5">Merchant Portal</span>
            </div>
          )}
        </div>

        {/* Role badge */}
        {!collapsed && (
          <div className="px-5 py-3 shrink-0">
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full"
              style={{ background: "rgba(200,16,46,0.18)", color: "#F87A8A" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#F87A8A] animate-pulse" />
              {ROLE_LABEL[user.role] ?? user.role}
            </span>
          </div>
        )}

        {/* Nav */}
        <nav className={cn("flex-1 pb-4 space-y-0.5 overflow-hidden", collapsed ? "px-1.5 pt-3" : "px-3")}>
          {navItems.map((item) => {
            const isActive =
              location === item.href ||
              (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center rounded-md text-sm font-medium transition-all duration-150",
                  collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
                  isActive
                    ? "bg-[#C8102E] text-white shadow-sm"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1">{item.label}</span>
                    {isActive && <ChevronRight className="w-3 h-3 opacity-60" />}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className={cn("border-t border-sidebar-border shrink-0", collapsed ? "px-1.5 py-3" : "px-4 py-4 space-y-3")}>
          {!collapsed && (
            <div className="flex items-center gap-3 px-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ background: "#C8102E" }}
              >
                {user.displayName?.charAt(0) ?? user.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold truncate">{user.displayName}</span>
                <span className="text-xs text-sidebar-foreground/50 truncate">{user.username}</span>
              </div>
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex items-center w-full rounded-md text-sm font-medium transition-colors",
              collapsed ? "justify-center p-2.5" : "gap-2 px-3 py-2",
            )}
            style={{ color: "#94a3b8" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(148,163,184,0.12)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {collapsed
              ? <PanelLeftOpen className="w-4 h-4" />
              : <><PanelLeftClose className="w-4 h-4" /><span>Collapse</span></>
            }
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            title={collapsed ? "Sign Out" : undefined}
            className={cn(
              "flex items-center w-full rounded-md text-sm font-medium transition-colors",
              collapsed ? "justify-center p-2.5" : "gap-2 px-3 py-2",
            )}
            style={{ color: "#F87A8A" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(200,16,46,0.15)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {logoutMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            {!collapsed && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Top header */}
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 shadow-sm z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-1 h-6 rounded-full" style={{ background: "#C8102E" }} />
            <h1 className="text-lg font-semibold text-gray-900 tracking-tight">{pageTitle}</h1>
          </div>
          <div className="flex items-center gap-4">
            {user.merchantId && (
              <div className="text-xs px-3 py-1.5 bg-muted rounded-md font-mono border border-border text-muted-foreground">
                MID: {user.merchantId.substring(0, 8)}…
              </div>
            )}
            {user.customerId && (
              <div className="text-xs px-3 py-1.5 bg-muted rounded-md font-mono border border-border text-muted-foreground">
                CID: {user.customerId.substring(0, 8)}…
              </div>
            )}
            <img src="/cbq-logo.jpg" alt="Commercial Bank of Qatar" className="h-9 object-contain" />
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 bg-background min-h-0">
          <div className="max-w-full space-y-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Loader2 } from 'lucide-react';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Customers from '@/pages/Customers';
import CustomerDetail from '@/pages/CustomerDetail';
import CustomerAccounts from '@/pages/CustomerAccounts';
import FinancialAccountDetail from '@/pages/FinancialAccountDetail';
import Merchants from '@/pages/Merchants';
import MerchantDetail from '@/pages/MerchantDetail';
import Terminals from '@/pages/Terminals';
import TerminalDetail from '@/pages/TerminalDetail';
import Transactions from '@/pages/Transactions';
import TransactionDetail from '@/pages/TransactionDetail';
import Payouts from '@/pages/Payouts';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />

      <Route>
        <DashboardLayout>
          <Switch>
            <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
            <Route path="/customers" component={() => <ProtectedRoute component={Customers} />} />
            <Route path="/customers/:customerId" component={() => <ProtectedRoute component={CustomerDetail} />} />
            <Route path="/accounts" component={() => <ProtectedRoute component={CustomerAccounts} />} />
            <Route path="/financial-accounts/:accountId" component={() => <ProtectedRoute component={FinancialAccountDetail} />} />
            <Route path="/merchants" component={() => <ProtectedRoute component={Merchants} />} />
            <Route path="/merchants/:merchantId" component={() => <ProtectedRoute component={MerchantDetail} />} />
            <Route path="/terminals" component={() => <ProtectedRoute component={Terminals} />} />
            <Route path="/terminals/:terminalId" component={() => <ProtectedRoute component={TerminalDetail} />} />
            <Route path="/transactions" component={() => <ProtectedRoute component={Transactions} />} />
            <Route path="/transactions/:transactionId" component={() => <ProtectedRoute component={TransactionDetail} />} />
            <Route path="/payouts" component={() => <ProtectedRoute component={Payouts} />} />
            <Route component={NotFound} />
          </Switch>
        </DashboardLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <AuthProvider>
          <Router />
        </AuthProvider>
      </WouterRouter>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;

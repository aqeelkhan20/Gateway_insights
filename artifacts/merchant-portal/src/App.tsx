import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Merchants from '@/pages/Merchants';
import MerchantDetail from '@/pages/MerchantDetail';
import Terminals from '@/pages/Terminals';
import TerminalDetail from '@/pages/TerminalDetail';
import Transactions from '@/pages/Transactions';
import TransactionDetail from '@/pages/TransactionDetail';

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
  
  if (isLoading) return null; // handled by AuthProvider/Layout
  if (!user) return null; // handled by useEffect redirect in AuthProvider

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
            <Route path="/merchants" component={() => <ProtectedRoute component={Merchants} />} />
            <Route path="/merchants/:merchantId" component={() => <ProtectedRoute component={MerchantDetail} />} />
            <Route path="/terminals" component={() => <ProtectedRoute component={Terminals} />} />
            <Route path="/terminals/:terminalId" component={() => <ProtectedRoute component={TerminalDetail} />} />
            <Route path="/transactions" component={() => <ProtectedRoute component={Transactions} />} />
            <Route path="/transactions/:transactionId" component={() => <ProtectedRoute component={TransactionDetail} />} />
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

import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

// Layout
import AppLayout from '@/components/layout/AppLayout';

// Pages
import Login from '@/pages/Login';
import Landing from '@/pages/Landing';
import Dashboard from '@/pages/Dashboard';
import Authorizations from '@/pages/Authorizations';
import AuthorizationNew from '@/pages/AuthorizationNew';
import AuthorizationDetail from '@/pages/AuthorizationDetail';
import Vouchers from '@/pages/Vouchers';
import Approvals from '@/pages/Approvals';
import AIAssistant from '@/pages/AIAssistant';
import PerDiem from '@/pages/PerDiem';
import Profile from '@/pages/Profile';
import Reports from '@/pages/Reports';
import Admin from '@/pages/Admin';
import Notifications from '@/pages/Notifications';
import MileageCalculator from '@/pages/MileageCalculator';
import TravelCalendar from '@/pages/TravelCalendar';
import MissionProfiles from '@/pages/MissionProfiles';
import VoucherDetail from '@/pages/VoucherDetail';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground mt-4 font-medium">Loading Defense Travel System...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      {/* Public landing with login */}
      <Route path="/" element={<Landing />} />

      {/* Authenticated app with sidebar layout */}
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/authorizations" element={<Authorizations />} />
        <Route path="/authorizations/new" element={<AuthorizationNew />} />
        <Route path="/authorizations/:id" element={<AuthorizationDetail />} />
        <Route path="/vouchers" element={<Vouchers />} />
        <Route path="/vouchers/:id" element={<VoucherDetail />} />
        <Route path="/approvals" element={<Approvals />} />
        <Route path="/ai-assistant" element={<AIAssistant />} />
        <Route path="/per-diem" element={<PerDiem />} />
        <Route path="/mileage" element={<MileageCalculator />} />
        <Route path="/calendar" element={<TravelCalendar />} />
        <Route path="/missions" element={<MissionProfiles />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
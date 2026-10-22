import { lazy } from "react";
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { OsuAuthProvider, useOsuAuth } from '@/lib/osuAuth';
import { SiteSettingsProvider } from '@/lib/siteSettings';
import useMaintenanceAccess from '@/hooks/useMaintenanceAccess';
import Navbar from '@/components/Navbar';
import { LoginGate, NotBrazilianGate, MaintenanceScreen } from '@/components/AccessGates';
import Home from '@/pages/Home';
import Signup from '@/pages/Signup';
import Rosters from '@/pages/Rosters';
import StaffRoute from '@/components/admin/StaffRoute';
const Admin = lazy(() => import('@/pages/Admin'));
import History from '@/pages/History';
import YearDetail from '@/pages/YearDetail';
import News from '@/pages/News';
import Results from '@/pages/Results';
import Schedule from '@/pages/Schedule';
import Mappool from '@/pages/Mappool';
import Dans from '@/pages/Dans';
import Docs from '@/pages/Docs';
const TryoutWorkspace = lazy(() => import('@/pages/TryoutWorkspace'));
import AudioBar from '@/components/pool/AudioBar';
// Add page imports here
import Player from '@/pages/Player';
import Tryouts from '@/pages/Tryouts';
import DansMath from '@/pages/DansMath';
import TryoutsMath from '@/pages/TryoutsMath';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const { session, logout } = useOsuAuth();
  const { maintenance, bypass, pending } = useMaintenanceAccess();
  const location = useLocation();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Maintenance takes precedence — the public site is down. Staff can still
  // reach /admin (their own console) and admins keep the whole site (with a notice
  // in the header); every other page is hidden.
  // Admin URLs always reach the server-verified guard, including during maintenance.
  // Browser-stored staff flags never authorize access to the panel.
  const adminOnAdmin = /^\/admin(?:\/|$)/.test(location.pathname);
  if (maintenance && !adminOnAdmin && !bypass) {
    // Stored flags are only a hint: they avoid flashing the maintenance screen at an admin
    // while the server confirms the role. They never grant access.
    if (pending && session?.isAdmin) {
      return (
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
        </div>
      );
    }
    return (
      <div className="min-h-screen">
        <Navbar />
        <MaintenanceScreen />
      </div>
    );
  }

  // Require an osu! login to view the site...
  if (!session) return <LoginGate />;

  // ...and a Brazilian flag on the osu! profile (staff bypass).
  if (!adminOnAdmin && !session.isAdmin && !session.isStaff && session.country_code !== 'BR') {
    return <NotBrazilianGate session={session} onLogout={logout} />;
  }

  // Render the main app
  return (
    <>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/rosters" element={<Rosters />} />
      <Route path="/history" element={<History />} />
      <Route path="/history/:editionId" element={<YearDetail />} />
      <Route path="/news" element={<News />} />
      <Route path="/tryouts" element={<Tryouts />} />
      <Route path="/results" element={<Results />} />
      <Route path="/schedule" element={<Schedule />} />
      <Route path="/schedule/:scheduleId" element={<Schedule />} />
      <Route path="/mappool" element={<Mappool />} />
      <Route path="/dans" element={<Dans />} />
      <Route path="/player/:osuUserId" element={<Player />} />
      <Route path="/dans-math" element={<DansMath />} />
      <Route path="/tryouts-math" element={<TryoutsMath />} />
      <Route element={<StaffRoute />}>
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route element={<StaffRoute requiredRole="admin" />}>
        <Route path="/admin/tryouts/:year" element={<TryoutWorkspace />} />
      </Route>
      <Route path="/docs" element={<Docs />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    <AudioBar />
    </>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <OsuAuthProvider>
            <SiteSettingsProvider>
              <AuthenticatedApp />
            </SiteSettingsProvider>
          </OsuAuthProvider>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { OsuAuthProvider, useOsuAuth } from '@/lib/osuAuth';
import { SiteSettingsProvider, useSiteSettings } from '@/lib/siteSettings';
import Navbar from '@/components/Navbar';
import { LoginGate, NotBrazilianGate, MaintenanceScreen } from '@/components/AccessGates';
import Home from '@/pages/Home';
import Signup from '@/pages/Signup';
import Rosters from '@/pages/Rosters';
import Admin from '@/pages/Admin';
import History from '@/pages/History';
import YearDetail from '@/pages/YearDetail';
import News from '@/pages/News';
import Results from '@/pages/Results';
import Schedule from '@/pages/Schedule';
import Mappool from '@/pages/Mappool';
import Dans from '@/pages/Dans';
import Docs from '@/pages/Docs';
import TryoutWorkspace from '@/pages/TryoutWorkspace';
import AudioBar from '@/components/pool/AudioBar';
import { OsuHealthProvider } from '@/lib/osuHealth';
import OsuHealthBanner from '@/components/OsuHealthBanner';
// Add page imports here
import Player from '@/pages/Player';
import Tryouts from '@/pages/Tryouts';
import DansMath from '@/pages/DansMath';
import TryoutsMath from '@/pages/TryoutsMath';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const { session, logout } = useOsuAuth();
  const { maintenance } = useSiteSettings();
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

  // The osu! OAuth callback lands on /signup?code=... — let the Signup page
  // process it (set the session) before any gate kicks in, otherwise login
  // could never complete.
  const isOsuCallback = location.pathname === '/signup' && new URLSearchParams(window.location.search).has('code');

  if (!isOsuCallback) {
    // Maintenance takes precedence — the public site is down. Staff can still
    // reach /admin (their own console); every other page is hidden.
    const isStaff = session?.isAdmin || session?.isStaff;
    const adminOnAdmin = isStaff && location.pathname.startsWith('/admin');
    if (maintenance && !adminOnAdmin) {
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
    if (!session.isAdmin && !session.isStaff && session.country_code !== 'BR') {
      return <NotBrazilianGate session={session} onLogout={logout} />;
    }
  }

  // Render the main app
  return (
    <>
    <OsuHealthBanner />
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
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/tryouts/:year" element={<TryoutWorkspace />} />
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
              <OsuHealthProvider>
                <AuthenticatedApp />
              </OsuHealthProvider>
            </SiteSettingsProvider>
          </OsuAuthProvider>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
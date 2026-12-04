import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { AppLayout, PublicLayout } from './components/Layout';
import { Spinner } from './components/ui';
import Home from './pages/Home';
import HowItWorks from './pages/HowItWorks';
import Trust from './pages/Trust';
import Individuals from './pages/Individuals';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import NewVerification from './pages/NewVerification';
import VerificationDetail from './pages/VerificationDetail';
import ReferenceResponse from './pages/ReferenceResponse';
import Admin from './pages/Admin';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Spinner />;
  return session ? <>{children}</> : <Navigate to="/login" replace />;
}

/** Signed-in users must belong to an organisation, unless they are platform staff. */
function RequireOrg({ children }: { children: React.ReactNode }) {
  const { me } = useAuth();
  if (!me) return <Spinner />;
  if (!me.org && !me.isAdmin) return <Navigate to="/app/setup" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { me } = useAuth();
  if (!me) return <Spinner />;
  return me.isAdmin ? <>{children}</> : <Navigate to="/app" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Referee page has its own minimal chrome */}
      <Route path="/reference/:token" element={<ReferenceResponse />} />

      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="trust" element={<Trust />} />
        <Route path="individuals" element={<Individuals />} />
        <Route path="login" element={<Login />} />
      </Route>

      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="app/setup" element={<Onboarding />} />
        <Route path="app" element={<RequireOrg><Dashboard /></RequireOrg>} />
        <Route path="app/new" element={<RequireOrg><NewVerification /></RequireOrg>} />
        <Route path="app/verifications/:id" element={<RequireOrg><VerificationDetail /></RequireOrg>} />
        <Route path="admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

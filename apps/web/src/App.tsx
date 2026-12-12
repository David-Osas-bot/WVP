import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { AppLayout, PublicLayout } from './components/Layout';
import { Spinner } from './components/ui';
import Home from './pages/Home';
import HowItWorks from './pages/HowItWorks';
import Trust from './pages/Trust';
import Individuals from './pages/Individuals';
import Audience from './pages/Audience';
import Legal from './pages/Legal';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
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
      {/* Full-screen pages with their own chrome (no site header or footer) */}
      <Route path="/reference/:token" element={<ReferenceResponse />} />
      <Route path="/login" element={<Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="trust" element={<Trust />} />
        <Route path="individuals" element={<Individuals />} />
        <Route path="for-businesses" element={<Audience kind="businesses" />} />
        <Route path="for-households" element={<Audience kind="households" />} />
        <Route path="for-agencies" element={<Audience kind="agencies" />} />
        <Route path="privacy" element={<Legal title="Privacy Policy" />} />
        <Route path="terms" element={<Legal title="Terms of Use" />} />
        <Route path="acceptable-use" element={<Legal title="Acceptable Use" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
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

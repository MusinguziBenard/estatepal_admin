import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Listings from './pages/Listings';
import Proofs from './pages/Proofs';
import UsersPage from './pages/Users';
import Verifications from './pages/Verifications';
import Connections from './pages/Connections';
import Broadcast from './pages/Broadcast';
import Popups from './pages/Popups';
import { Spinner } from './components/ui';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50">
        <Spinner className="w-10 h-10" />
        <p className="text-sm text-slate-400">Loading…</p>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

function PublicOnly({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner className="w-10 h-10" />
      </div>
    );
  }
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 bg-slate-50">
      <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center text-2xl">🌿</div>
      <h1 className="text-xl font-semibold text-slate-800">Page not found</h1>
      <p className="text-sm text-slate-500 text-center max-w-xs">
        That link is not in the admin console. Head back home.
      </p>
      <a
        href="/"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
      >
        Go to dashboard
      </a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConfirmProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnly>
                <Login />
              </PublicOnly>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="listings" element={<Listings />} />
            <Route path="proofs" element={<Proofs />} />
            <Route path="connections" element={<Connections />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="verifications" element={<Verifications />} />
            <Route path="broadcast" element={<Broadcast />} />
            <Route path="popups" element={<Popups />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

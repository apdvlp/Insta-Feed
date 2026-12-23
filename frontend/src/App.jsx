import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { ToastProvider } from './ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';
import Register from './pages/Register';
import Feed from './pages/Feed';

// Admin imports
import { AuthProvider as AdminAuthProvider, useAuth as useAdminAuth } from './admin/AuthContext';
import AdminLayout from './admin/components/AdminLayout';
import AdminDashboard from './admin/pages/Dashboard';
import AdminModeration from './admin/pages/Moderation';
import AdminPosts from './admin/pages/Posts';
import AdminUsers from './admin/pages/Users';
import AdminSystem from './admin/pages/System';
import AdminSettings from './admin/pages/Settings';
import AdminLogin from './admin/pages/Login';

function Home() {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to="/feed" replace />;
}

function AdminProtectedRoute({ children }) {
  const { session: mainSession } = useAuth();
  const { session: adminSession } = useAdminAuth();
  const isSuperuser = Boolean(mainSession?.isSuperuser || adminSession?.isSuperuser);

  if (!isSuperuser) {
    return <Navigate to="/admin/login" replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AdminAuthProvider>
          <ToastProvider>
            <BrowserRouter>
            <Routes>
              {/* User Social App Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/feed"
                element={
                  <ProtectedRoute>
                    <Feed initialTab="others" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Feed initialTab="mine" />
                  </ProtectedRoute>
                }
              />

              {/* Unified Admin Console Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin"
                element={
                  <AdminProtectedRoute>
                    <AdminDashboard />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <AdminProtectedRoute>
                    <AdminDashboard />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/moderation"
                element={
                  <AdminProtectedRoute>
                    <AdminModeration />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/posts"
                element={
                  <AdminProtectedRoute>
                    <AdminPosts />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminProtectedRoute>
                    <AdminUsers />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/system"
                element={
                  <AdminProtectedRoute>
                    <AdminSystem />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <AdminProtectedRoute>
                    <AdminSettings />
                  </AdminProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AdminAuthProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
}

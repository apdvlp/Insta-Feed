import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { ToastProvider } from './ToastContext';
import AdminLayout from './components/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Moderation from './pages/Moderation';
import Posts from './pages/Posts';
import Users from './pages/Users';
import System from './pages/System';
import Settings from './pages/Settings';

function ProtectedRoute({ children }) {
    const { session } = useAuth();
    if (!session || !session.isSuperuser) {
        return <Navigate to="/login" replace />;
    }
    return <AdminLayout>{children}</AdminLayout>;
}

export default function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route
                            path="/"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/moderation"
                            element={
                                <ProtectedRoute>
                                    <Moderation />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/posts"
                            element={
                                <ProtectedRoute>
                                    <Posts />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/users"
                            element={
                                <ProtectedRoute>
                                    <Users />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/system"
                            element={
                                <ProtectedRoute>
                                    <System />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/settings"
                            element={
                                <ProtectedRoute>
                                    <Settings />
                                </ProtectedRoute>
                            }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </ToastProvider>
        </AuthProvider>
    );
}

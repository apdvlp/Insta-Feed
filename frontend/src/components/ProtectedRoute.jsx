import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute({ children, adminOnly = false }) {
    const { session } = useAuth();

    if (!session) return <Navigate to="/login" replace />;
    if (adminOnly && !session.isSuperuser) return <Navigate to="/feed" replace />;

    return children;
}
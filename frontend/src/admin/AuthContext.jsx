import { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin, getErrorMessage } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [session, setSession] = useState(() => {
        try {
            // Check if user is already logged in as superuser via standard session
            const token = localStorage.getItem('token');
            const username = localStorage.getItem('username');
            const isSuperuser = localStorage.getItem('is_superuser') === 'true';
            if (token && username && isSuperuser) {
                return {
                    token,
                    username,
                    isSuperuser: true,
                };
            }

            // Fallback: check insta_admin_session
            const raw = localStorage.getItem('insta_admin_session');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.token && parsed?.isSuperuser) {
                    return parsed;
                }
            }
            return null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        if (session) {
            localStorage.setItem('insta_admin_session', JSON.stringify(session));
        } else {
            localStorage.removeItem('insta_admin_session');
        }
    }, [session]);

    async function login(username, password) {
        try {
            const data = await apiLogin(username, password);
            if (!data.is_superuser) {
                throw new Error('Access denied: You need superuser privileges to access the Admin Console.');
            }
            const s = {
                token: data.access_token,
                username: data.username,
                isSuperuser: data.is_superuser,
            };
            // Save in both admin session and main user app storage
            localStorage.setItem('insta_admin_session', JSON.stringify(s));
            localStorage.setItem('token', data.access_token);
            localStorage.setItem('username', data.username);
            localStorage.setItem('is_superuser', 'true');
            localStorage.setItem('can_upload', 'true');
            localStorage.setItem('upload_permission_status', 'approved');

            setSession(s);
            return { ok: true };
        } catch (err) {
            return {
                ok: false,
                error: getErrorMessage(err),
            };
        }
    }

    function logout() {
        setSession(null);
        localStorage.removeItem('insta_admin_session');
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('is_superuser');
        localStorage.removeItem('can_upload');
        localStorage.removeItem('upload_permission_status');
    }

    return (
        <AuthContext.Provider value={{ session, login, logout, setSession }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}


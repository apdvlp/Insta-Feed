import { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin, getErrorMessage } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [session, setSession] = useState(() => {
        try {
            const raw = localStorage.getItem('insta_admin_session');
            return raw ? JSON.parse(raw) : null;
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
    }

    return (
        <AuthContext.Provider value={{ session, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}

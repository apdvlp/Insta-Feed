import { createContext, useContext, useState, useCallback } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [session, setSession] = useState(() => {
        const token = localStorage.getItem("token");
        const username = localStorage.getItem("username");
        const isSuperuser = localStorage.getItem("is_superuser") === "true";
        const canUpload = localStorage.getItem("can_upload") === "true" || isSuperuser;
        const uploadPermissionStatus = localStorage.getItem("upload_permission_status") || (isSuperuser ? "approved" : "none");
        return (token && username) ? { token, username, isSuperuser, canUpload, uploadPermissionStatus } : null;
    });

    const login = useCallback((token, username, isSuperuser, canUpload = false, uploadPermissionStatus = "none") => {
        const effectiveCanUpload = Boolean(canUpload || isSuperuser);
        const effectiveStatus = isSuperuser ? "approved" : (uploadPermissionStatus || "none");
        localStorage.setItem("token", token);
        localStorage.setItem("username", username);
        localStorage.setItem("is_superuser", String(isSuperuser));
        localStorage.setItem("can_upload", String(effectiveCanUpload));
        localStorage.setItem("upload_permission_status", effectiveStatus);
        setSession({
            token,
            username,
            isSuperuser,
            canUpload: effectiveCanUpload,
            uploadPermissionStatus: effectiveStatus,
        });
    }, []);

    const updatePermissionStatus = useCallback((canUpload, uploadPermissionStatus) => {
        setSession((prev) => {
            if (!prev) return null;
            const effectiveCanUpload = Boolean(canUpload || prev.isSuperuser);
            const effectiveStatus = prev.isSuperuser ? "approved" : (uploadPermissionStatus || "none");
            localStorage.setItem("can_upload", String(effectiveCanUpload));
            localStorage.setItem("upload_permission_status", effectiveStatus);
            return {
                ...prev,
                canUpload: effectiveCanUpload,
                uploadPermissionStatus: effectiveStatus,
            };
        });
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("is_superuser");
        localStorage.removeItem("can_upload");
        localStorage.removeItem("upload_permission_status");
        setSession(null);
    }, []);

    return (
        <AuthContext.Provider value={{ session, login, logout, updatePermissionStatus }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}
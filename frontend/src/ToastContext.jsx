import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null); // { message, type }
    const timerRef = useRef(null);

    const showToast = useCallback((message, type = 'success') => {
        clearTimeout(timerRef.current);
        setToast({ message, type });
        timerRef.current = setTimeout(() => setToast(null), 3200);
    }, []);

    const hideToast = useCallback(() => {
        clearTimeout(timerRef.current);
        setToast(null);
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, hideToast }}>
            {children}
            {toast && (
                <div className="fixed bottom-5 right-5 z-[100] transition-all duration-200 ease-out animate-fade-in">
                    <div
                        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium backdrop-blur-md ${
                            toast.type === 'error'
                                ? 'bg-white border-rose-200 text-rose-700 shadow-rose-900/5'
                                : toast.type === 'info'
                                ? 'bg-white border-slate-200 text-slate-800 shadow-slate-900/5'
                                : 'bg-slate-900 border-slate-800 text-white shadow-slate-950/20'
                        }`}
                    >
                        {toast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        ) : toast.type === 'info' ? (
                            <Info className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        <span>{toast.message}</span>
                        <button
                            onClick={hideToast}
                            className="ml-2 text-slate-400 hover:text-white transition p-0.5 rounded"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            )}
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    return useContext(ToastContext);
}
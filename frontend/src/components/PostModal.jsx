import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function PostModal({ onClose, children }) {
    useEffect(() => {
        function onEsc(e) {
            if (e.key === 'Escape') onClose();
        }
        document.addEventListener('keydown', onEsc);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onEsc);
            document.body.style.overflow = 'unset';
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            onClick={onClose}
        >
            <div className="relative w-full max-w-lg my-auto animate-in fade-in zoom-in-95 duration-200">
                {/* Close floating button */}
                <button
                    onClick={onClose}
                    className="absolute -top-12 right-0 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
                    title="Close (Esc)"
                >
                    <X className="w-5 h-5" />
                </button>

                <div
                    className="w-full rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200"
                    onClick={(e) => e.stopPropagation()}
                >
                    {children}
                </div>
            </div>
        </div>
    );
}
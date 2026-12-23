import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import { ShieldAlert, Lock, User, ArrowRight, Sparkles, ExternalLink, AlertCircle } from 'lucide-react';

export default function Login() {
    const { login } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e?.preventDefault();
        setError('');
        if (!username || !password) {
            setError('Please enter both admin username and password.');
            return;
        }

        setLoading(true);
        const res = await login(username, password);
        setLoading(false);

        if (res.ok) {
            showToast('Welcome to InstaFeed Admin Console', 'success');
            navigate('/');
        } else {
            setError(res.error);
        }
    }

    function fillDemoAdmin() {
        setUsername('admin');
        setPassword('admin123');
        setError('');
    }

    return (
        <div className="min-h-screen bg-[#090d16] flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background ambient accents */}
            <div className="absolute top-1/4 -left-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

            <div className="w-full max-w-md relative z-10">
                {/* Console Card */}
                <div className="bg-[#0c1222]/90 border border-slate-800/90 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 mx-auto flex items-center justify-center text-white shadow-xl shadow-indigo-600/25 mb-4">
                            <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
                        </div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-2">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Executive Access Only</span>
                        </div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Admin Console</h1>
                        <p className="text-xs text-slate-400 mt-1">
                            Authenticate with superuser privileges to manage platform operations.
                        </p>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div className="mb-6 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-300 mb-1.5">
                                Admin Username
                            </label>
                            <div className="relative">
                                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="e.g. admin"
                                    className="w-full bg-slate-900/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-300 mb-1.5">
                                Master Password
                            </label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full bg-slate-900/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 mt-2"
                        >
                            <span>{loading ? 'Authenticating...' : 'Sign In to Console'}</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </form>

                    {/* Quick Demo Credentials */}
                    <div className="mt-6 pt-5 border-t border-slate-800/80 text-center">
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 mb-2.5">
                            Demo Environment Credentials
                        </p>
                        <button
                            type="button"
                            onClick={fillDemoAdmin}
                            className="w-full py-2 px-3 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 hover:text-white transition flex items-center justify-center gap-2"
                        >
                            <span className="font-mono text-indigo-400 font-semibold">admin</span>
                            <span className="text-slate-600">•</span>
                            <span className="font-mono text-slate-400">admin123</span>
                            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded ml-2">
                                Auto-Fill
                            </span>
                        </button>
                    </div>

                    {/* Link to Client User App */}
                    <div className="mt-6 pt-4 border-t border-slate-800/50 flex items-center justify-between text-xs text-slate-400">
                        <span>Looking for user social feed?</span>
                        <a
                            href="http://127.0.0.1:5173"
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                        >
                            <span>Client App (5173)</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register, getErrorMessage } from '../api';
import api from '../api';
import { useToast } from '../ToastContext';
import { Lock, User, Mail, Phone, Eye, EyeOff, ArrowRight, Camera } from 'lucide-react';

export default function Register() {
    const [form, setForm] = useState({ username: '', password: '', email: '', phone: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [registrationAllowed, setRegistrationAllowed] = useState(true);
    const navigate = useNavigate();
    const { showToast } = useToast();

    useEffect(() => {
        let cancelled = false;
        api.get('/settings/public')
            .then((res) => {
                if (!cancelled && res.data && res.data.allow_registration === false) {
                    setRegistrationAllowed(false);
                }
            })
            .catch(() => null);
        return () => {
            cancelled = true;
        };
    }, []);

    function update(field) {
        return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register(form);
            showToast('Account created successfully! Please sign in.');
            navigate('/login');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[#fafafa] text-slate-900 relative">
            {/* Brand Header */}
            <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 rounded-3xl insta-gradient-btn flex items-center justify-center shadow-lg mb-3">
                    <Camera className="w-7 h-7 text-white stroke-[2]" />
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight insta-gradient-text">
                    Create Account
                </h1>
                <p className="text-xs text-slate-500 mt-1.5 font-medium">
                    Sign up to share photography and connect with creators
                </p>
            </div>

            {/* Register Card */}
            {/* Card */}
            <div className="w-full max-w-[390px] bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-9 shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
                {!registrationAllowed && (
                    <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                        New account registration is currently paused by the administrator.
                    </div>
                )}

                {error && (
                    <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Username
                        </label>
                        <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                                placeholder="Choose a username"
                                value={form.username}
                                onChange={update('username')}
                                required
                                autoFocus
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Email Address
                        </label>
                        <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="email"
                                className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                                placeholder="you@domain.com"
                                value={form.email}
                                onChange={update('email')}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Phone Number <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <div className="relative">
                            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="tel"
                                className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                                placeholder="+1 234 567 8900"
                                value={form.phone}
                                onChange={update('phone')}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Password
                        </label>
                        <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                                placeholder="••••••••"
                                value={form.password}
                                onChange={update('password')}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-2 py-3 px-4 rounded-2xl insta-gradient-btn text-xs font-bold transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                <span>Creating Account…</span>
                            </>
                        ) : (
                            <>
                                <span>Create Account</span>
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-6 text-center space-y-3">
                    <p className="text-xs text-slate-500">
                        Already have an account?{' '}
                        <Link
                            to="/login"
                            className="font-bold text-sky-600 hover:underline"
                        >
                            Sign In
                        </Link>
                    </p>
                </div>
            </div>

            {/* Subtle Footer */}
            <p className="text-[11px] text-slate-400 mt-8">
                InstaFeed &copy; 2026 from Meta Platform.
            </p>
        </div>
    );
}
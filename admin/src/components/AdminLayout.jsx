import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import { getStats } from '../api';
import {
    LayoutDashboard,
    ShieldAlert,
    Image as ImageIcon,
    Users,
    Server,
    ExternalLink,
    LogOut,
    Menu,
    X,
    RefreshCw,
    Bell,
    ChevronRight,
    Sparkles,
    Sliders,
    Search,
    Clock,
    CheckCircle2,
    AlertCircle,
    Activity,
    ShieldCheck
} from 'lucide-react';

export default function AdminLayout({ children }) {
    const { session, logout } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [stats, setStats] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [currentTime, setCurrentTime] = useState('');
    const [showNotifications, setShowNotifications] = useState(false);
    const notifRef = useRef(null);

    // Live Clock
    useEffect(() => {
        function updateClock() {
            const now = new Date();
            setCurrentTime(
                now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
            );
        }
        updateClock();
        const timer = setInterval(updateClock, 1000);
        return () => clearInterval(timer);
    }, []);

    // Close notifications dropdown on click outside
    useEffect(() => {
        function handleClickOutside(e) {
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setShowNotifications(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    async function loadStats() {
        try {
            setRefreshing(true);
            const data = await getStats();
            setStats(data);
        } catch (e) {
            // silent fail
        } finally {
            setRefreshing(false);
        }
    }

    useEffect(() => {
        loadStats();
        const interval = setInterval(loadStats, 15000); // 15s refresh
        return () => clearInterval(interval);
    }, []);

    function handleLogout() {
        showToast('Signed out of Admin Console');
        logout();
        navigate('/login');
    }

    const navItems = [
        {
            to: '/',
            icon: LayoutDashboard,
            label: 'Executive Overview',
            badge: null,
        },
        {
            to: '/moderation',
            icon: ShieldAlert,
            label: 'Moderation Queue',
            badge: stats?.pending_posts > 0 ? stats.pending_posts : null,
            badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse',
        },
        {
            to: '/posts',
            icon: ImageIcon,
            label: 'Content Library',
            badge: stats?.total_posts ?? null,
            badgeColor: 'bg-slate-800 text-slate-400',
        },
        {
            to: '/users',
            icon: Users,
            label: 'User Directory',
            badge: stats?.total_users ?? null,
            badgeColor: 'bg-slate-800 text-slate-400',
        },
        {
            to: '/system',
            icon: Server,
            label: 'System & API Health',
            badge: null,
        },
        {
            to: '/settings',
            icon: Sliders,
            label: 'Platform Settings',
            badge: null,
        },
    ];

    const getPageTitle = () => {
        switch (location.pathname) {
            case '/':
                return 'Dashboard Overview';
            case '/moderation':
                return 'Moderation Queue';
            case '/posts':
                return 'Content Library';
            case '/users':
                return 'User Directory';
            case '/system':
                return 'System Infrastructure';
            case '/settings':
                return 'Platform Settings';
            default:
                return 'Admin Console';
        }
    };

    return (
        <div className="min-h-screen flex bg-[#080c16] text-slate-100 font-sans selection:bg-indigo-500/25 selection:text-indigo-200">
            {/* Mobile backdrop */}
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#0b101f] border-r border-slate-800/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                {/* Brand Header */}
                <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
                            <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-base tracking-tight text-white">InstaFeed</span>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                    ADMIN
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 font-medium">Operations Dashboard</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* System Status Pill */}
                <div className="px-5 py-3 border-b border-slate-800/50 bg-slate-900/40">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                        <div className="flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span className="font-semibold text-slate-200">System Operational</span>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                            Port :5174
                        </span>
                    </div>
                </div>

                {/* Nav Links */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Management & Control
                    </div>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = location.pathname === item.to;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                                    active
                                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30 font-semibold'
                                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Icon
                                        className={`w-4 h-4 transition ${
                                            active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                                        }`}
                                    />
                                    <span>{item.label}</span>
                                </div>
                                {item.badge !== null && item.badge !== undefined && (
                                    <span
                                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                            item.badgeColor || 'bg-slate-800 text-slate-300'
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}

                    <div className="pt-6 px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Distinct React Projects
                    </div>
                    
                    {/* User App Link */}
                    <a
                        href="http://localhost:5173"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/20 transition group"
                    >
                        <div className="flex items-center gap-3">
                            <ExternalLink className="w-4 h-4 text-emerald-400" />
                            <span>User Social App</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                            Port 5173 ↗
                        </span>
                    </a>

                    <div className="p-3 mx-2 mt-4 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Separated Architecture</span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                            Admin dashboard runs independently on <code className="text-indigo-300">:5174</code>. User social feed runs on <code className="text-emerald-300">:5173</code>.
                        </p>
                    </div>
                </nav>

                {/* Footer / User Profile */}
                <div className="p-3 border-t border-slate-800/80 bg-slate-900/50">
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 flex items-center justify-center font-bold text-xs uppercase">
                                {session?.username?.[0] || 'A'}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">@{session?.username}</p>
                                <span className="inline-block text-[10px] text-indigo-300 font-medium">
                                    Superuser Admin
                                </span>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            title="Sign out of Admin Console"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
                {/* Topbar Header */}
                <header className="sticky top-0 z-30 h-16 bg-[#0b101f]/95 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white lg:hidden"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-sm sm:text-base font-bold text-white">
                                    {getPageTitle()}
                                </h1>
                                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/60">
                                    <Clock className="w-2.5 h-2.5" />
                                    {currentTime || '00:00:00'}
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 hidden md:block">
                                Centralized executive operations, analytics & moderation system
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        {/* Notification Bell */}
                        <div className="relative" ref={notifRef}>
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition"
                                title="System Notifications"
                            >
                                <Bell className="w-4 h-4" />
                                {stats?.pending_posts > 0 && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-black font-extrabold text-[10px] rounded-full flex items-center justify-center animate-pulse">
                                        {stats.pending_posts}
                                    </span>
                                )}
                            </button>

                            {/* Notifications Dropdown */}
                            {showNotifications && (
                                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#0e1528] border border-slate-800 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                                        <div className="flex items-center gap-2">
                                            <Bell className="w-4 h-4 text-indigo-400" />
                                            <span className="text-xs font-bold text-white">Operations Alerts</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 font-mono">Live</span>
                                    </div>
                                    <div className="divide-y divide-slate-800/60 max-h-72 overflow-y-auto">
                                        {stats?.pending_posts > 0 ? (
                                            <div
                                                onClick={() => {
                                                    setShowNotifications(false);
                                                    navigate('/moderation');
                                                }}
                                                className="py-3 px-2 hover:bg-slate-800/40 rounded-lg cursor-pointer transition flex items-start gap-3"
                                            >
                                                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 mt-0.5">
                                                    <ShieldAlert className="w-4 h-4" />
                                                </div>
                                                <div className="text-xs">
                                                    <p className="font-semibold text-white">
                                                        {stats.pending_posts} Submissions Awaiting Approval
                                                    </p>
                                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                                        New creator uploads require review before publishing.
                                                    </p>
                                                    <span className="text-[10px] text-amber-400 font-bold mt-1 inline-block">
                                                        Review Queue →
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="py-4 text-center text-xs text-slate-400">
                                                <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
                                                <p className="font-semibold text-white">Queue is Clear</p>
                                                <p className="text-[11px] text-slate-500">No pending moderation items</p>
                                            </div>
                                        )}

                                        <div className="py-2.5 px-2 flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2 text-slate-300">
                                                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                                                <span>FastAPI Backend Server</span>
                                            </div>
                                            <span className="text-[10px] font-mono text-emerald-400 font-semibold">Online</span>
                                        </div>

                                        <div className="py-2.5 px-2 flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2 text-slate-300">
                                                <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
                                                <span>User App (Client)</span>
                                            </div>
                                            <span className="text-[10px] font-mono text-slate-400">Port :5173</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Refresh Button */}
                        <button
                            onClick={loadStats}
                            disabled={refreshing}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-300 hover:text-white transition"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
                            <span className="hidden sm:inline">Refresh</span>
                        </button>

                        {/* Link to User App */}
                        <a
                            href="http://localhost:5173"
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-semibold text-emerald-300 transition"
                            title="Open User Social App on Port 5173"
                        >
                            <span className="hidden xs:inline">User App</span>
                            <span className="text-[10px] font-mono bg-emerald-500/20 px-1 py-0.2 rounded">:5173</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                </header>

                {/* Sub-header Alert if Pending Posts */}
                {stats?.pending_posts > 0 && location.pathname !== '/moderation' && (
                    <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 sm:px-6 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-amber-300">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                            <span className="font-semibold">{stats.pending_posts} post(s)</span> are waiting for moderation review.
                        </div>
                        <NavLink
                            to="/moderation"
                            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                        >
                            <span>Review Now</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </NavLink>
                    </div>
                )}

                {/* Page Content */}
                <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}

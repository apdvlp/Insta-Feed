import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import {
    Home,
    PlusSquare,
    User,
    Shield,
    LogOut,
    Camera
} from 'lucide-react';

function NavItem({ active, onClick, icon: Icon, label }) {
    return (
        <button
            onClick={onClick}
            className={`group flex items-center justify-between w-full px-3.5 py-3 rounded-2xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
        >
            <div className="flex items-center gap-3.5 relative">
                <Icon
                    className={`w-5 h-5 stroke-[1.8] transition-transform group-hover:scale-110 ${
                        active
                            ? 'text-white'
                            : 'text-slate-600 group-hover:text-slate-900'
                    }`}
                />
                <span className="text-[13px] tracking-tight">{label}</span>
            </div>
        </button>
    );
}

export default function Sidebar({
    tab,
    onTabChange,
    onOpenComposer,
}) {
    const { session, logout } = useAuth();
    const navigate = useNavigate();
    const { showToast } = useToast();

    function handleLogout() {
        showToast('Logged out successfully');
        logout();
        navigate('/login');
    }

    return (
        <aside className="hidden md:flex md:flex-col w-60 lg:w-64 shrink-0 h-screen sticky top-0 bg-white border-r border-slate-200 p-5 justify-between z-30">
            {/* Top Brand & Navigation */}
            <div className="space-y-6">
                {/* Brand Logo with gradient accent */}
                <div
                    onClick={() => onTabChange('others')}
                    className="flex items-center gap-3 px-2 py-1.5 cursor-pointer group"
                >
                    <div className="w-9 h-9 rounded-2xl insta-gradient-btn flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                        <Camera className="w-5 h-5 text-white stroke-[2]" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-lg font-extrabold tracking-tight insta-gradient-text">
                            InstaFeed
                        </span>
                        <span className="text-[10px] text-slate-400 -mt-1 font-medium">
                            Social Media
                        </span>
                    </div>
                </div>

                {/* Primary Navigation */}
                <nav className="space-y-1">
                    <NavItem
                        active={tab === 'others'}
                        onClick={() => onTabChange('others')}
                        icon={Home}
                        label="Home"
                    />

                    <NavItem
                        active={tab === 'mine'}
                        onClick={() => onTabChange('mine')}
                        icon={User}
                        label="Profile"
                    />

                    {/* Superuser Admin Dashboard Gateway */}
                    {session?.isSuperuser && (
                        <Link
                            to="/admin"
                            className="group flex items-center justify-between w-full px-3.5 py-3 rounded-2xl text-xs font-bold text-indigo-700 bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200/80 transition mt-2"
                            title="Open Admin Dashboard (/admin)"
                        >
                            <div className="flex items-center gap-3">
                                <Shield className="w-4 h-4 stroke-[2] text-indigo-600" />
                                <span>Admin Console</span>
                            </div>
                            <span className="text-[10px] font-mono bg-indigo-200/80 px-1.5 py-0.5 rounded font-bold text-indigo-900">
                                /admin ↗
                            </span>
                        </Link>
                    )}
                </nav>

                {/* Create Post Action Button */}
                <button
                    onClick={onOpenComposer}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl insta-gradient-btn text-xs font-bold shadow-md cursor-pointer"
                >
                    <PlusSquare className="w-4 h-4" />
                    <span>Create Post</span>
                </button>
            </div>

            {/* Bottom Profile Pill */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
                <div
                    onClick={() => onTabChange('mine')}
                    className="flex items-center gap-3 p-2 rounded-2xl hover:bg-slate-100 transition cursor-pointer"
                >
                    <div className="story-ring rounded-full p-[1.5px]">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                            {session?.username ? session.username[0]?.toUpperCase() : 'U'}
                        </div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                                @{session?.username || 'user'}
                            </p>
                            {session?.isSuperuser && (
                                <span className="text-[9px] bg-sky-500 text-white px-1 py-0.1 rounded-full font-bold">✓</span>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                            {session?.isSuperuser ? 'Administrator' : 'Creator'}
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log out</span>
                </button>
            </div>
        </aside>
    );
}

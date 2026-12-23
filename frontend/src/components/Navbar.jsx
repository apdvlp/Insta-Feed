import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import { Camera, LogOut, PlusSquare } from 'lucide-react';

export default function Navbar({
    onTabChange,
    currentTab,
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
        <nav className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-30">
            {/* Brand Logo */}
            <Link to="/feed" className="flex items-center gap-2 group">
                <div className="w-8 h-8 rounded-xl insta-gradient-btn flex items-center justify-center shadow-xs">
                    <Camera className="w-4 h-4 text-white stroke-[2]" />
                </div>
                <span className="text-base font-extrabold tracking-tight insta-gradient-text">
                    InstaFeed
                </span>
            </Link>

            {session && (
                <div className="flex items-center gap-2 sm:gap-3">
                    {/* Quick Create Button (Mobile) */}
                    {onOpenComposer && (
                        <button
                            onClick={onOpenComposer}
                            className="p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                            title="New Post"
                        >
                            <PlusSquare className="w-4 h-4" />
                        </button>
                    )}

                    {/* Tab Switcher on mobile */}
                    {onTabChange && (
                        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-xs font-semibold">
                            <button
                                onClick={() => onTabChange('others')}
                                className={`px-2 py-1 rounded-lg transition ${
                                    currentTab === 'others'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-500'
                                }`}
                            >
                                Feed
                            </button>
                            <button
                                onClick={() => onTabChange('mine')}
                                className={`px-2 py-1 rounded-lg transition ${
                                    currentTab === 'mine'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-500'
                                }`}
                            >
                                Profile
                            </button>
                        </div>
                    )}

                    {/* User Avatar */}
                    <div
                        onClick={() => onTabChange && onTabChange('mine')}
                        className="story-ring rounded-full p-[1.5px] cursor-pointer"
                    >
                        <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                            {session.username ? session.username[0]?.toUpperCase() : 'U'}
                        </div>
                    </div>

                    <button
                        onClick={handleLogout}
                        title="Sign out"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            )}
        </nav>
    );
}

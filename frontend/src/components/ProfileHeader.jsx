import { useState } from 'react';
import { Share2, Grid3X3, List, Bookmark, Plus } from 'lucide-react';
import { useToast } from '../ToastContext';

const HIGHLIGHTS = [
    { id: 1, name: 'Travel', emoji: '✈️' },
    { id: 2, name: 'Moments', emoji: '☕' },
    { id: 3, name: 'Visuals', emoji: '📸' },
    { id: 4, name: 'Aesthetic', emoji: '🎨' },
    { id: 5, name: 'Vibes', emoji: '🌴' },
];

export default function ProfileHeader({
    username,
    postCount = 0,
    totalLikes = 0,
    viewMode = 'feed',
    onViewModeChange,
    onNewPostClick,
}) {
    const { showToast } = useToast();
    const [followingCount] = useState(342);
    const [followersCount] = useState(1280);

    function handleShare() {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
            showToast('Profile link copied to clipboard!');
        } else {
            showToast('Profile ready to share');
        }
    }

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 mb-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            {/* Top row with avatar & bio */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
                {/* Large Avatar with Instagram gradient ring */}
                <div className="relative group cursor-pointer">
                    <div className="story-ring rounded-full p-[3px] shadow-sm">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-slate-900 text-white flex items-center justify-center font-extrabold text-2xl sm:text-3xl shrink-0">
                            {username ? username[0]?.toUpperCase() : 'U'}
                        </div>
                    </div>
                </div>

                {/* Profile Details */}
                <div className="flex-1 text-center sm:text-left min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                                @{username || 'creator'}
                            </h1>
                            <span className="text-[11px] bg-sky-500 text-white px-1.5 py-0.2 rounded-full font-bold">
                                ✓
                            </span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-center sm:justify-start gap-2 sm:ml-auto">
                            <button
                                onClick={onNewPostClick}
                                className="insta-gradient-btn px-4 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                            >
                                + New Post
                            </button>
                            <button
                                onClick={handleShare}
                                className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                                title="Share profile"
                            >
                                <Share2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Stats Counters */}
                    <div className="flex items-center justify-center sm:justify-start gap-7 py-2.5 text-xs">
                        <div>
                            <span className="font-bold text-slate-900 text-sm">{postCount}</span>{' '}
                            <span className="text-slate-500">posts</span>
                        </div>
                        <div>
                            <span className="font-bold text-slate-900 text-sm">
                                {followersCount.toLocaleString()}
                            </span>{' '}
                            <span className="text-slate-500">followers</span>
                        </div>
                        <div>
                            <span className="font-bold text-slate-900 text-sm">{followingCount}</span>{' '}
                            <span className="text-slate-500">following</span>
                        </div>
                        <div>
                            <span className="font-bold text-slate-900 text-sm">{totalLikes}</span>{' '}
                            <span className="text-slate-500">likes</span>
                        </div>
                    </div>

                    {/* Bio text & links */}
                    <div className="text-xs space-y-1 mt-2 text-slate-700">
                        <p className="font-bold text-slate-900">
                            {username?.charAt(0).toUpperCase() + username?.slice(1)} • Visual Creator
                        </p>
                        <p className="text-slate-600 leading-relaxed max-w-md">
                            Exploring architecture, light & everyday stories. Curating timeless frames. ✨
                        </p>
                        <a
                            href="#"
                            onClick={(e) => e.preventDefault()}
                            className="inline-block text-sky-600 font-semibold hover:underline"
                        >
                            🔗 instafeed.me/@{username}
                        </a>
                    </div>
                </div>
            </div>

            {/* Story Highlights Bar */}
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-2">
                {HIGHLIGHTS.map((hl) => (
                    <div
                        key={hl.id}
                        className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                    >
                        <div className="w-14 h-14 rounded-full border-2 border-slate-200 group-hover:border-rose-500 p-0.5 transition-colors">
                            <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-lg">
                                {hl.emoji}
                            </div>
                        </div>
                        <span className="text-[11px] font-medium text-slate-700">
                            {hl.name}
                        </span>
                    </div>
                ))}

                {/* Add highlight button */}
                <div
                    onClick={onNewPostClick}
                    className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                    <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 group-hover:border-slate-500 p-0.5 flex items-center justify-center text-slate-400">
                        <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                        New
                    </span>
                </div>
            </div>

            {/* View Mode Navigation Tabs: Grid vs Feed vs Saved */}
            {onViewModeChange && (
                <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-center gap-10 text-xs font-bold tracking-wider uppercase">
                    <button
                        onClick={() => onViewModeChange('grid')}
                        className={`flex items-center gap-2 py-2 border-t-2 -mt-3.5 transition cursor-pointer ${
                            viewMode === 'grid'
                                ? 'border-slate-900 text-slate-900'
                                : 'border-transparent text-slate-400 hover:text-slate-700'
                        }`}
                    >
                        <Grid3X3 className="w-3.5 h-3.5" />
                        <span>Posts</span>
                    </button>

                    <button
                        onClick={() => onViewModeChange('feed')}
                        className={`flex items-center gap-2 py-2 border-t-2 -mt-3.5 transition cursor-pointer ${
                            viewMode === 'feed'
                                ? 'border-slate-900 text-slate-900'
                                : 'border-transparent text-slate-400 hover:text-slate-700'
                        }`}
                    >
                        <List className="w-3.5 h-3.5" />
                        <span>Feed</span>
                    </button>

                    <button
                        onClick={() => {
                            showToast('Showing your saved bookmarks');
                            onViewModeChange('grid');
                        }}
                        className="flex items-center gap-2 py-2 border-t-2 -mt-3.5 border-transparent text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Saved</span>
                    </button>
                </div>
            )}
        </div>
    );
}

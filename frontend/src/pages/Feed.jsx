import { useEffect, useState, useCallback } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PostCard from '../components/PostCard';
import PostGridItem from '../components/PostGridItem';
import PostModal from '../components/PostModal';
import ProfileHeader from '../components/ProfileHeader';
import StoryViewer from '../components/StoryViewer';
import CreatePostModal from '../components/CreatePostModal';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import {
    myPosts,
    otherPosts,
    createPost,
    updatePost,
    deletePost,
    toggleLike,
    addComment,
    deleteComment,
    getErrorMessage,
    getMe,
} from '../api';
import {
    Image as ImageIcon,
    Search,
    X,
    Plus,
    RefreshCw,
    Flame,
} from 'lucide-react';

const CATEGORY_CHIPS = ['All', '🔥 Trending', '✨ Aesthetic', '📸 Photography', '🌴 Travel', '🎨 Art'];

const TRENDING_HASHTAGS = [
    { tag: '#GoldenHour', count: '14.2k posts' },
    { tag: '#AestheticVibes', count: '28.5k posts' },
    { tag: '#StreetPhotography', count: '9.8k posts' },
    { tag: '#VisualCurator', count: '6.1k posts' },
];

export default function Feed({ initialTab = 'others' }) {
    const { session, updatePermissionStatus } = useAuth();
    const { showToast } = useToast();

    const [tab, setTab] = useState(initialTab || 'others'); // "others" (Explore) | "mine" (Profile)
    const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
    if (initialTab && initialTab !== prevInitialTab) {
        setPrevInitialTab(initialTab);
        setTab(initialTab);
    }

    const [mine, setMine] = useState([]);
    const [others, setOthers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Composer modal state
    const [isComposerOpen, setIsComposerOpen] = useState(false);
    const [posting, setPosting] = useState(false);

    // Interactive Modals State
    const [activeStory, setActiveStory] = useState(null);

    // Profile view mode: "feed" or "grid"
    const [profileViewMode, setProfileViewMode] = useState('grid');
    const [activeModalPost, setActiveModalPost] = useState(null);

    // Search query & category filter
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    // Suggested users follow toggles state
    const [followedUsers, setFollowedUsers] = useState({
        sofia: true,
        admin: false,
        maya_lens: false,
        alex_visuals: false,
    });

    const load = useCallback(async (showSpinner = true) => {
        if (showSpinner) setLoading(true);
        setError('');
        try {
            const [mineData, othersData, userData] = await Promise.all([
                myPosts(),
                otherPosts(),
                getMe().catch(() => null),
            ]);
            setMine(mineData);
            setOthers(othersData);
            if (userData && updatePermissionStatus) {
                updatePermissionStatus(userData.can_upload, userData.upload_permission_status);
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [updatePermissionStatus]);

    useEffect(() => {
        let cancelled = false;
        Promise.all([myPosts(), otherPosts(), getMe().catch(() => null)])
            .then(([mineData, othersData, userData]) => {
                if (cancelled) return;
                setMine(mineData);
                setOthers(othersData);
                if (userData && updatePermissionStatus) {
                    updatePermissionStatus(userData.can_upload, userData.upload_permission_status);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(getErrorMessage(err));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [updatePermissionStatus]);

    function openComposer() {
        setError('');
        setIsComposerOpen(true);
    }

    async function handleCreatePostSubmit(captionText, file) {
        setPosting(true);
        setError('');
        try {
            await createPost(captionText, file);
            setIsComposerOpen(false);
            showToast('Post uploaded! Sent to Admin for feed permission before showing to other users.', 'success');
            await load();
            setTab('mine');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setPosting(false);
        }
    }

    async function handleDelete(id) {
        if (!window.confirm('Are you sure you want to delete this post?')) return;
        try {
            await deletePost(id);
            showToast('Post deleted');
            if (activeModalPost?.id === id) setActiveModalPost(null);
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleUpdate(id, newCaption) {
        try {
            const updated = await updatePost(id, newCaption);
            setMine((prev) => prev.map((p) => (p.id === id ? updated : p)));
            setOthers((prev) => prev.map((p) => (p.id === id ? updated : p)));
            if (activeModalPost?.id === id) setActiveModalPost(updated);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleLike(id) {
        try {
            await toggleLike(id);
            // Optimistic update
            setMine((prev) =>
                prev.map((p) =>
                    p.id === id
                        ? {
                              ...p,
                              liked_by_me: !p.liked_by_me,
                              like_count: p.liked_by_me ? p.like_count - 1 : p.like_count + 1,
                          }
                        : p
                )
            );
            setOthers((prev) =>
                prev.map((p) =>
                    p.id === id
                        ? {
                              ...p,
                              liked_by_me: !p.liked_by_me,
                              like_count: p.liked_by_me ? p.like_count - 1 : p.like_count + 1,
                          }
                        : p
                )
            );
        } catch (err) {
            setError(getErrorMessage(err));
            load();
        }
    }

    async function handleComment(id, text) {
        try {
            const updated = await addComment(id, text);
            setMine((prev) => prev.map((p) => (p.id === id ? updated : p)));
            setOthers((prev) => prev.map((p) => (p.id === id ? updated : p)));
            if (activeModalPost?.id === id) setActiveModalPost(updated);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleDeleteComment(postId, commentId) {
        try {
            const updated = await deleteComment(postId, commentId);
            setMine((prev) => prev.map((p) => (p.id === postId ? updated : p)));
            setOthers((prev) => prev.map((p) => (p.id === postId ? updated : p)));
            if (activeModalPost?.id === postId) setActiveModalPost(updated);
            showToast('Comment deleted');
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    function toggleFollow(username) {
        setFollowedUsers((prev) => {
            const next = !prev[username];
            showToast(next ? `Following @${username}` : `Unfollowed @${username}`);
            return { ...prev, [username]: next };
        });
    }

    if (!session) {
        return null;
    }

    const currentList = tab === 'mine' ? mine : others;
    const filteredList = currentList.filter((p) => {
        const matchesCategory =
            selectedCategory === 'All' ||
            (selectedCategory === '🔥 Trending' && (p.like_count || 0) > 0) ||
            p.caption?.toLowerCase().includes(selectedCategory.replace(/[^a-zA-Z]/g, '').toLowerCase());

        if (!matchesCategory) return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            p.caption?.toLowerCase().includes(q) ||
            p.owner?.username?.toLowerCase().includes(q)
        );
    });

    const totalLikes = mine.reduce((sum, p) => sum + (p.like_count || 0), 0);

    // Interactive stories dataset
    const stories = [
        {
            id: 'me',
            username: session.username || 'Your Story',
            isSelf: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1080&auto=format&fit=crop&q=80',
            time: 'Your update',
        },
        {
            id: '1',
            username: 'sofia',
            hasStory: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=1080&auto=format&fit=crop&q=80',
            time: '1h ago',
        },
        {
            id: '2',
            username: 'admin',
            hasStory: true,
            isSuper: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1080&auto=format&fit=crop&q=80',
            time: '3h ago',
        },
        {
            id: '3',
            username: 'maya_lens',
            hasStory: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1080&auto=format&fit=crop&q=80',
            time: '5h ago',
        },
        {
            id: '4',
            username: 'elena_shots',
            hasStory: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1080&auto=format&fit=crop&q=80',
            time: '8h ago',
        },
        {
            id: '5',
            username: 'david_travels',
            hasStory: true,
            avatar: null,
            image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1080&auto=format&fit=crop&q=80',
            time: '12h ago',
        },
    ];

    // Suggested creators list
    const suggestedUsers = [
        { username: 'sofia', tag: 'Popular creator • Follows you', avatar: 'S' },
        { username: 'admin', tag: 'Verified Moderator', avatar: 'A', isSuper: true },
        { username: 'maya_lens', tag: 'Followed by sofia + 4 others', avatar: 'M' },
        { username: 'alex_visuals', tag: 'Suggested for you', avatar: 'A' },
    ];

    return (
        <div className="min-h-screen bg-[#fafafa] md:flex text-slate-900">
            {/* Mobile Top Navbar */}
            <div className="md:hidden sticky top-0 z-30 w-full">
                <Navbar
                    onTabChange={setTab}
                    currentTab={tab}
                    onOpenComposer={openComposer}
                />
            </div>

            {/* Desktop Left Sidebar */}
            <Sidebar
                tab={tab}
                onTabChange={setTab}
                onOpenComposer={openComposer}
            />

            {/* Interactive Story Viewer Modal */}
            {activeStory && (
                <StoryViewer
                    key={activeStory.id}
                    story={activeStory}
                    allStories={stories}
                    onClose={() => setActiveStory(null)}
                    onSelectStory={setActiveStory}
                />
            )}

            {/* Create Post Modal */}
            {isComposerOpen && (
                <CreatePostModal
                    isOpen={isComposerOpen}
                    onClose={() => setIsComposerOpen(false)}
                    onSubmit={handleCreatePostSubmit}
                    posting={posting}
                    error={error}
                />
            )}

            {/* Main Center Content Area */}
            <main className="flex-1 min-w-0">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 lg:flex lg:gap-10 justify-center">
                    {/* Feed Column */}
                    <div className="w-full lg:max-w-[500px] shrink-0">
                        {/* Stories Carousel (shown on Explore Feed) */}
                        {tab === 'others' && (
                            <section className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
                                <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-1">
                                    {stories.map((st) => (
                                        <button
                                            key={st.id}
                                            onClick={() => {
                                                if (st.isSelf) {
                                                    setIsComposerOpen(true);
                                                } else {
                                                    setActiveStory(st);
                                                }
                                            }}
                                            className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none cursor-pointer"
                                        >
                                            <div className="relative">
                                                <div
                                                    className={`w-16 h-16 rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105 ${
                                                        st.isSelf
                                                            ? 'border-2 border-dashed border-slate-300'
                                                            : 'story-ring'
                                                    }`}
                                                >
                                                    <div className="w-full h-full rounded-full bg-white p-[2px]">
                                                        <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center font-bold text-xs text-white">
                                                            {st.username[0]?.toUpperCase()}
                                                        </div>
                                                    </div>
                                                </div>

                                                {st.isSelf && (
                                                    <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center text-[10px] ring-2 ring-white font-bold">
                                                        <Plus className="w-3 h-3" />
                                                    </div>
                                                )}
                                            </div>
                                            <span className="text-[11px] font-medium text-slate-700 truncate max-w-[64px]">
                                                {st.isSelf ? 'Your story' : st.username}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Search & Category Filter Bar (Explore Feed) */}
                        {tab === 'others' && (
                            <div className="mb-5 space-y-3">
                                {/* Search Bar */}
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-slate-200/80 rounded-xl pl-10 pr-9 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition shadow-[0_1px_4px_rgba(0,0,0,0.02)]"
                                            placeholder="Search captions, #tags, or @creators..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                        />
                                        {searchQuery && (
                                            <button
                                                onClick={() => setSearchQuery('')}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    <button
                                        onClick={load}
                                        title="Refresh Feed"
                                        className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-900 transition shadow-[0_1px_4px_rgba(0,0,0,0.02)] cursor-pointer"
                                    >
                                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                                    </button>
                                </div>

                                {/* Category Filter Pills */}
                                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                                    {CATEGORY_CHIPS.map((cat) => (
                                        <button
                                            key={cat}
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                                                selectedCategory === cat
                                                    ? 'bg-slate-900 text-white shadow-xs'
                                                    : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                                            }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Profile Header on "My Profile" tab */}
                        {tab === 'mine' && (
                            <ProfileHeader
                                username={session.username}
                                postCount={mine.length}
                                totalLikes={totalLikes}
                                viewMode={profileViewMode}
                                onViewModeChange={setProfileViewMode}
                                onNewPostClick={openComposer}
                            />
                        )}

                        {/* Error Alert */}
                        {error && (
                            <div className="mb-4 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center justify-between">
                                <span>{error}</span>
                                <button onClick={() => setError('')} className="p-0.5 text-rose-500 cursor-pointer">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        {/* Posts Feed / Grid View */}
                        {loading ? (
                            <div className="space-y-6">
                                {[1, 2].map((n) => (
                                    <div
                                        key={n}
                                        className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3.5 animate-pulse"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-slate-200" />
                                            <div className="space-y-1.5 flex-1">
                                                <div className="w-24 h-3 bg-slate-200 rounded-md" />
                                                <div className="w-16 h-2 bg-slate-100 rounded-md" />
                                            </div>
                                        </div>
                                        <div className="w-full aspect-[4/3] bg-slate-100 rounded-xl" />
                                    </div>
                                ))}
                            </div>
                        ) : filteredList.length === 0 ? (
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
                                <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                                    <ImageIcon className="w-8 h-8 stroke-[1.5]" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900 mb-1">
                                    {tab === 'mine' ? 'Share your visual moments' : 'No posts found'}
                                </h3>
                                <p className="text-xs text-slate-500 max-w-xs mx-auto mb-5 leading-relaxed">
                                    {tab === 'mine'
                                        ? 'When you capture or share visual stories, they will appear here on your profile.'
                                        : searchQuery
                                        ? 'No posts matched your search keywords. Try a different tag or query.'
                                        : 'Be the first creator to share a photograph with the platform.'}
                                </p>
                                <button
                                    onClick={openComposer}
                                    className="insta-gradient-btn px-5 py-2.5 rounded-xl font-bold text-xs shadow-md cursor-pointer"
                                >
                                    + Create First Post
                                </button>
                            </div>
                        ) : tab === 'mine' && profileViewMode === 'grid' ? (
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                {filteredList.map((post) => (
                                    <PostGridItem
                                        key={post.id}
                                        post={post}
                                        onClick={() => setActiveModalPost(post)}
                                    />
                                ))}
                            </div>
                        ) : (
                            filteredList.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    mode={tab === 'mine' ? 'mine' : 'others'}
                                    onDelete={tab === 'mine' ? handleDelete : undefined}
                                    onUpdate={tab === 'mine' ? handleUpdate : undefined}
                                    onLike={handleLike}
                                    onComment={handleComment}
                                    onDeleteComment={handleDeleteComment}
                                />
                            ))
                        )}
                    </div>

                    {/* Right Exploration Sidebar (Desktop only) */}
                    <div className="hidden lg:block w-72 shrink-0">
                        <div className="sticky top-6 space-y-5">
                            {/* Current User Snapshot Card */}
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="story-ring rounded-full p-[2px]">
                                            <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                                                {session.username[0]?.toUpperCase()}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1">
                                                <p className="text-xs font-bold text-slate-900 leading-tight">
                                                    @{session.username}
                                                </p>
                                                {session.isSuperuser && (
                                                    <span className="text-[9px] bg-sky-500 text-white px-1 rounded-full font-bold">✓</span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-400">
                                                {session.isSuperuser ? 'Platform Admin' : 'Creator'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setTab('mine')}
                                        className="text-xs font-bold text-sky-600 hover:text-sky-700 transition cursor-pointer"
                                    >
                                        Profile
                                    </button>
                                </div>
                            </div>

                            {/* Suggested Creators Box */}
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
                                <div className="flex items-center justify-between mb-3.5">
                                    <span className="text-xs font-bold text-slate-500 tracking-tight">
                                        Suggested for you
                                    </span>
                                    <button
                                        onClick={() => showToast('Displaying all creator suggestions')}
                                        className="text-[11px] font-bold text-slate-900 hover:underline cursor-pointer"
                                    >
                                        See All
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {suggestedUsers.map((u) => {
                                        const isFollowing = followedUsers[u.username];
                                        return (
                                            <div
                                                key={u.username}
                                                className="flex items-center justify-between text-xs"
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                                                        {u.avatar}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1 font-bold text-slate-900">
                                                            <span className="truncate">@{u.username}</span>
                                                            {u.isSuper && (
                                                                <span className="text-[9px] bg-sky-500 text-white px-1 rounded-full font-bold">✓</span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] text-slate-400 block truncate max-w-[120px]">
                                                            {u.tag}
                                                        </span>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => toggleFollow(u.username)}
                                                    className={`px-3 py-1 rounded-xl font-bold text-[11px] transition cursor-pointer ${
                                                        isFollowing
                                                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                            : 'text-sky-600 hover:text-sky-700 font-bold'
                                                    }`}
                                                >
                                                    {isFollowing ? 'Following' : 'Follow'}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Trending Hashtags Widget */}
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
                                <div className="flex items-center gap-2 mb-3">
                                    <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
                                    <span className="text-xs font-bold text-slate-900">
                                        Trending Tags
                                    </span>
                                </div>
                                <div className="space-y-2.5">
                                    {TRENDING_HASHTAGS.map((t) => (
                                        <button
                                            key={t.tag}
                                            onClick={() => {
                                                setSearchQuery(t.tag);
                                                setTab('others');
                                                showToast(`Filtered by ${t.tag}`);
                                            }}
                                            className="w-full flex items-center justify-between text-left group cursor-pointer"
                                        >
                                            <span className="text-xs font-bold text-slate-700 group-hover:text-sky-600 transition">
                                                {t.tag}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                {t.count}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Platform Legal & Footer */}
                            <footer className="px-3 text-[11px] text-slate-400 leading-relaxed space-y-2">
                                <p className="space-x-2">
                                    <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">About</a>
                                    <span>•</span>
                                    <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">Help</a>
                                    <span>•</span>
                                    <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">Privacy</a>
                                    <span>•</span>
                                    <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">Terms</a>
                                </p>
                                <p>© 2026 InstaFeed from Meta Platform.</p>
                            </footer>
                        </div>
                    </div>
                </div>
            </main>

            {/* Modal for Grid View Post Zoom */}
            {activeModalPost && (
                <PostModal onClose={() => setActiveModalPost(null)}>
                    <PostCard
                        post={activeModalPost}
                        mode={tab === 'mine' ? 'mine' : 'others'}
                        onDelete={tab === 'mine' ? handleDelete : undefined}
                        onUpdate={tab === 'mine' ? handleUpdate : undefined}
                        onLike={handleLike}
                        onComment={handleComment}
                        onDeleteComment={handleDeleteComment}
                    />
                </PostModal>
            )}
        </div>
    );
}
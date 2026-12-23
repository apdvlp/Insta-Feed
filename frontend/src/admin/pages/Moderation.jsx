import { useState, useEffect, useCallback } from 'react';
import {
    getPendingPosts,
    approvePost,
    deletePost,
    getUploadRequests,
    grantUploadPermission,
    revokeUploadPermission,
    getImageUrl,
    getErrorMessage,
} from '../api';
import { useToast } from '../ToastContext';
import {
    ShieldAlert,
    CheckCircle2,
    Check,
    X,
    RefreshCw,
    Maximize2,
    Search,
    Mail,
} from 'lucide-react';

export default function Moderation() {
    const { showToast } = useToast();

    const [activeTab, setActiveTab] = useState('posts'); // "posts" | "permissions"
    const [posts, setPosts] = useState([]);
    const [uploadRequests, setUploadRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeModalPost, setActiveModalPost] = useState(null);
    const [actionId, setActionId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [batchApproving, setBatchApproving] = useState(false);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [postsData, requestsData] = await Promise.all([
                getPendingPosts().catch(() => []),
                getUploadRequests().catch(() => []),
            ]);
            setPosts(postsData || []);
            setUploadRequests(requestsData || []);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            getPendingPosts().catch(() => []),
            getUploadRequests().catch(() => []),
        ])
            .then(([postsData, requestsData]) => {
                if (cancelled) return;
                setPosts(postsData || []);
                setUploadRequests(requestsData || []);
            })
            .catch((err) => {
                if (!cancelled) showToast(getErrorMessage(err), 'error');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [showToast]);

    async function handleApprove(post) {
        try {
            setActionId(post.id);
            await approvePost(post.id);
            showToast(`Post #${post.id} by @${post.owner.username} approved! Now live on public feed.`, 'success');
            setPosts((prev) => prev.filter((p) => p.id !== post.id));
            if (activeModalPost?.id === post.id) setActiveModalPost(null);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleReject(post) {
        if (!window.confirm(`Reject and delete post #${post.id} submitted by @${post.owner.username}?`)) return;
        try {
            setActionId(post.id);
            await deletePost(post.id);
            showToast(`Post #${post.id} rejected and deleted.`, 'info');
            setPosts((prev) => prev.filter((p) => p.id !== post.id));
            if (activeModalPost?.id === post.id) setActiveModalPost(null);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleGrantPermission(user) {
        try {
            setActionId(user.id);
            await grantUploadPermission(user.id);
            showToast(`Upload permission granted to @${user.username}!`, 'success');
            setUploadRequests((prev) => prev.filter((u) => u.id !== user.id));
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleRejectPermission(user) {
        if (!window.confirm(`Decline upload permission for @${user.username}?`)) return;
        try {
            setActionId(user.id);
            await revokeUploadPermission(user.id);
            showToast(`Upload request for @${user.username} declined.`, 'info');
            setUploadRequests((prev) => prev.filter((u) => u.id !== user.id));
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleApproveAll() {
        if (posts.length === 0) return;
        if (!window.confirm(`Approve all ${posts.length} pending posts to show on the public feed?`)) return;
        setBatchApproving(true);
        try {
            let count = 0;
            for (const p of posts) {
                await approvePost(p.id).catch(() => null);
                count++;
            }
            showToast(`Approved ${count} posts! Now live on public feeds.`, 'success');
            loadData();
        } catch {
            showToast('Batch approve completed', 'info');
            loadData();
        } finally {
            setBatchApproving(false);
        }
    }

    const filteredPosts = posts.filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            p.owner.username.toLowerCase().includes(q) ||
            (p.caption && p.caption.toLowerCase().includes(q)) ||
            String(p.id) === q
        );
    });

    const filteredRequests = uploadRequests.filter((u) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            u.username.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            String(u.id) === q
        );
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                        <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-white">Platform Authorization & Moderation</h2>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                {posts.length + uploadRequests.length} Pending Actions
                            </span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Users must take permission from admin before uploading, and all posts must be approved before showing to other users in the feed.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {activeTab === 'posts' && posts.length > 0 && (
                        <button
                            onClick={handleApproveAll}
                            disabled={batchApproving}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
                        >
                            <Check className="w-3.5 h-3.5" />
                            <span>{batchApproving ? 'Approving...' : `Approve All (${posts.length})`}</span>
                        </button>
                    )}
                    <button
                        onClick={loadData}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Tab Switcher: Feed Posts vs Upload Permission Requests */}
            <div className="flex items-center gap-3 border-b border-slate-800/80 pb-3">
                <button
                    onClick={() => setActiveTab('posts')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        activeTab === 'posts'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                >
                    <span>Feed Posts Waiting Approval</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 font-bold">
                        {posts.length}
                    </span>
                </button>

                <button
                    onClick={() => setActiveTab('permissions')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        activeTab === 'permissions'
                            ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                >
                    <span>Creator Upload Permission Requests</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        uploadRequests.length > 0 ? 'bg-amber-400 text-black' : 'bg-black/30 text-slate-400'
                    }`}>
                        {uploadRequests.length}
                    </span>
                </button>
            </div>

            {/* TAB 1: Feed Submissions Review */}
            {activeTab === 'posts' && (
                <div className="space-y-4">
                    {/* Search filter */}
                    <div className="flex items-center justify-between">
                        <div className="relative w-full sm:w-80">
                            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Filter by @username, caption, ID..."
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition"
                            />
                        </div>
                    </div>

                    {/* Content List */}
                    {loading ? (
                        <div className="py-20 text-center text-slate-500 text-xs animate-pulse">
                            Retrieving submissions for review...
                        </div>
                    ) : filteredPosts.length === 0 ? (
                        <div className="p-12 text-center rounded-2xl bg-[#0c1222] border border-dashed border-slate-800">
                            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-white">All caught up!</h3>
                            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                                There are currently no media submissions waiting for approval. When creators upload a photo, it will appear here for you to approve before showing on other users' feeds.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredPosts.map((post) => (
                                <div
                                    key={post.id}
                                    className="rounded-2xl border border-slate-800 bg-[#0c1222] overflow-hidden flex flex-col justify-between group hover:border-slate-700 transition shadow-lg"
                                >
                                    {/* Card Header */}
                                    <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/40">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs uppercase">
                                                {post.owner.username[0]}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-white">@{post.owner.username}</p>
                                                <p className="text-[10px] text-slate-400">
                                                    {new Date(post.created_at).toLocaleString([], {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                                            Awaiting Feed Approval
                                        </span>
                                    </div>

                                    {/* Image Container with Zoom Trigger */}
                                    <div
                                        onClick={() => setActiveModalPost(post)}
                                        className="relative h-60 bg-slate-950 cursor-pointer overflow-hidden group/img flex items-center justify-center"
                                    >
                                        <img
                                            src={getImageUrl(post.image_url)}
                                            alt={post.caption || 'Submission'}
                                            className="w-full h-full object-cover group-hover/img:scale-105 transition duration-300"
                                        />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center text-white gap-1.5 text-xs font-semibold backdrop-blur-xs">
                                            <Maximize2 className="w-4 h-4" />
                                            <span>Inspect High-Res</span>
                                        </div>
                                    </div>

                                    {/* Post Caption */}
                                    <div className="p-3.5 bg-slate-950/40 border-t border-slate-800/60 min-h-[50px]">
                                        <p className="text-xs text-slate-300 line-clamp-2">
                                            {post.caption || <span className="italic text-slate-500">No caption provided</span>}
                                        </p>
                                    </div>

                                    {/* Actions Toolbar */}
                                    <div className="p-3 bg-slate-900/60 border-t border-slate-800/80 flex items-center gap-2">
                                        <button
                                            onClick={() => handleApprove(post)}
                                            disabled={actionId === post.id}
                                            className="flex-1 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 active:scale-[0.99] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>Approve to Feed</span>
                                        </button>
                                        <button
                                            onClick={() => handleReject(post)}
                                            disabled={actionId === post.id}
                                            className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer"
                                            title="Reject & Delete Submission"
                                        >
                                            <X className="w-4 h-4" />
                                            <span>Reject</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: Upload Permission Requests */}
            {activeTab === 'permissions' && (
                <div className="space-y-4">
                    {uploadRequests.length === 0 ? (
                        <div className="p-12 text-center rounded-2xl bg-[#0c1222] border border-dashed border-slate-800">
                            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-white">No pending permission requests</h3>
                            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                                When a user requests permission from the admin to upload pictures, their request will appear here for you to grant or decline.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredRequests.map((user) => (
                                <div
                                    key={user.id}
                                    className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 flex flex-col justify-between shadow-lg space-y-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center font-bold text-base shrink-0">
                                            {user.username[0]?.toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 font-bold text-white text-sm">
                                                <span>@{user.username}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-[11px] text-slate-400 truncate">
                                                <Mail className="w-3 h-3 shrink-0" />
                                                <span>{user.email}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300 space-y-1">
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="text-slate-400">Request Type:</span>
                                            <span className="font-bold text-amber-300">Creator Upload Rights</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="text-slate-400">Current Status:</span>
                                            <span className="font-semibold text-amber-400">Awaiting Admin Approval</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleGrantPermission(user)}
                                            disabled={actionId === user.id}
                                            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>Grant Upload Permission</span>
                                        </button>
                                        <button
                                            onClick={() => handleRejectPermission(user)}
                                            disabled={actionId === user.id}
                                            className="px-3 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition cursor-pointer"
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* High-Res Inspector Modal */}
            {activeModalPost && (
                <div
                    className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setActiveModalPost(null)}
                >
                    <div
                        className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden max-w-4xl w-full max-h-[90vh] flex flex-col md:flex-row shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex-1 bg-black flex items-center justify-center p-4">
                            <img
                                src={getImageUrl(activeModalPost.image_url)}
                                alt="Inspection"
                                className="max-h-[75vh] object-contain"
                            />
                        </div>
                        <div className="w-full md:w-80 p-6 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-800 bg-[#0c1222]">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-bold text-white text-sm">Review Submission</h3>
                                    <button
                                        onClick={() => setActiveModalPost(null)}
                                        className="p-1 rounded-lg text-slate-400 hover:text-white"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="text-xs text-slate-300 space-y-1">
                                    <p><span className="text-slate-500">Creator:</span> @{activeModalPost.owner.username}</p>
                                    <p><span className="text-slate-500">Post ID:</span> #{activeModalPost.id}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                    {activeModalPost.caption || <span className="italic text-slate-500">No caption</span>}
                                </div>
                            </div>
                            <div className="flex flex-col gap-2 pt-6">
                                <button
                                    onClick={() => handleApprove(activeModalPost)}
                                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md"
                                >
                                    Approve and Publish to Feed
                                </button>
                                <button
                                    onClick={() => handleReject(activeModalPost)}
                                    className="w-full py-2.5 rounded-xl bg-rose-500/20 text-rose-300 font-semibold text-xs border border-rose-500/30"
                                >
                                    Reject Submission
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

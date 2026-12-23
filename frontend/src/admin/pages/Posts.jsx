import { useState, useEffect, useCallback } from 'react';
import {
    getAllPosts,
    approvePost,
    revokePost,
    deletePost,
    getImageUrl,
    getErrorMessage,
} from '../api';
import { useToast } from '../ToastContext';
import {
    Image as ImageIcon,
    Search,
    CheckCircle2,
    Clock,
    Trash2,
    Undo2,
    Check,
    MessageCircle,
    Heart,
    RefreshCw,
} from 'lucide-react';

export default function Posts() {
    const { showToast } = useToast();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('all'); // all | approved | pending
    const [searchQuery, setSearchQuery] = useState('');
    const [actionId, setActionId] = useState(null);

    const loadPosts = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getAllPosts(statusFilter);
            setPosts(data || []);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setLoading(false);
        }
    }, [statusFilter, showToast]);

    useEffect(() => {
        let cancelled = false;
        getAllPosts(statusFilter)
            .then((data) => {
                if (!cancelled) setPosts(data || []);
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
    }, [statusFilter, showToast]);

    async function handleApprove(post) {
        try {
            setActionId(post.id);
            const updated = await approvePost(post.id);
            showToast(`Post #${post.id} approved!`, 'success');
            setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleRevoke(post) {
        try {
            setActionId(post.id);
            const updated = await revokePost(post.id);
            showToast(`Post #${post.id} approval revoked (moved to pending)`, 'info');
            setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleDelete(post) {
        if (!window.confirm(`Permanently delete post #${post.id} by @${post.owner.username}? This cannot be undone.`)) return;
        try {
            setActionId(post.id);
            await deletePost(post.id);
            showToast(`Post #${post.id} deleted permanently.`, 'info');
            setPosts((prev) => prev.filter((p) => p.id !== post.id));
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    const filteredPosts = posts.filter((post) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            post.caption?.toLowerCase().includes(q) ||
            post.owner.username.toLowerCase().includes(q) ||
            String(post.id) === q
        );
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                        <h2 className="text-base sm:text-lg font-bold text-white">Platform Content Library</h2>
                        <p className="text-xs text-slate-400">
                            Search, audit, inspect, and manage all published and pending creator uploads.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadPosts}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1.5"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Status Tabs */}
                <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold w-full sm:w-auto">
                    {[
                        { key: 'all', label: 'All Content' },
                        { key: 'approved', label: 'Approved Only' },
                        { key: 'pending', label: 'Pending Review' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setStatusFilter(tab.key)}
                            className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg transition ${
                                statusFilter === tab.key
                                    ? 'bg-indigo-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search Box */}
                <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search caption, creator, ID..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition"
                    />
                </div>
            </div>

            {/* Content Table / Grid */}
            {loading ? (
                <div className="py-20 text-center text-slate-500 text-xs animate-pulse">
                    Loading content library...
                </div>
            ) : filteredPosts.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-[#0c1222] border border-dashed border-slate-800 text-xs text-slate-400">
                    No posts matched the current filter or search criteria.
                </div>
            ) : (
                <div className="rounded-2xl border border-slate-800/80 bg-[#0c1222] overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-800/80 bg-slate-900/60 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                                    <th className="py-3 px-4">Post & Media</th>
                                    <th className="py-3 px-4">Creator</th>
                                    <th className="py-3 px-4">Caption</th>
                                    <th className="py-3 px-4">Engagement</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Date</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {filteredPosts.map((post) => (
                                    <tr key={post.id} className="hover:bg-slate-900/40 transition">
                                        {/* Thumbnail & ID */}
                                        <td className="py-3 px-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-lg bg-slate-950 overflow-hidden shrink-0 border border-slate-800">
                                                    <img
                                                        src={getImageUrl(post.image_url)}
                                                        alt="Media"
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <span className="font-mono text-slate-400 text-[11px]">#{post.id}</span>
                                            </div>
                                        </td>

                                        {/* Creator */}
                                        <td className="py-3 px-4">
                                            <div className="font-semibold text-white">@{post.owner.username}</div>
                                            <div className="text-[10px] text-slate-500">{post.owner.email}</div>
                                        </td>

                                        {/* Caption */}
                                        <td className="py-3 px-4 max-w-xs">
                                            <p className="text-slate-300 truncate">
                                                {post.caption || <span className="text-slate-600 italic">No caption</span>}
                                            </p>
                                        </td>

                                        {/* Engagement */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3 text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                                                    <span>{post.like_count || 0}</span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <MessageCircle className="w-3.5 h-3.5 text-indigo-400" />
                                                    <span>{post.comments?.length || 0}</span>
                                                </span>
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            {post.is_approved ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                    <CheckCircle2 className="w-3 h-3" />
                                                    <span>Approved</span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                    <Clock className="w-3 h-3" />
                                                    <span>Pending</span>
                                                </span>
                                            )}
                                        </td>

                                        {/* Date */}
                                        <td className="py-3 px-4 whitespace-nowrap text-slate-400 text-[11px]">
                                            {new Date(post.created_at).toLocaleDateString([], {
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3 px-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {!post.is_approved ? (
                                                    <button
                                                        onClick={() => handleApprove(post)}
                                                        disabled={actionId === post.id}
                                                        className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/30 transition"
                                                        title="Approve Post"
                                                    >
                                                        <Check className="w-3.5 h-3.5" />
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleRevoke(post)}
                                                        disabled={actionId === post.id}
                                                        className="p-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-600/30 transition"
                                                        title="Revoke Approval (Set to Pending)"
                                                    >
                                                        <Undo2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDelete(post)}
                                                    disabled={actionId === post.id}
                                                    className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-600/30 transition"
                                                    title="Delete Permanently"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

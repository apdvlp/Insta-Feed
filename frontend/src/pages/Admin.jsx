import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PostCard from '../components/PostCard';
import {
    pendingPosts,
    approvePost,
    adminDeletePost,
    toggleLike,
    addComment,
    getErrorMessage,
} from '../api';
import { useToast } from '../ToastContext';
import {
    ShieldCheck,
    CheckCircle2,
    Clock,
    AlertTriangle,
    ArrowLeft,
    Sparkles,
    CheckCheck,
    Eye
} from 'lucide-react';

export default function Admin() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { showToast } = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await pendingPosts();
            setPosts(data);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        pendingPosts()
            .then((data) => {
                if (!cancelled) setPosts(data);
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
    }, []);

    async function handleApprove(id) {
        try {
            await approvePost(id);
            showToast('Post approved and published to global feed', 'success');
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleApproveAll() {
        if (posts.length === 0) return;
        try {
            for (const p of posts) {
                await approvePost(p.id);
            }
            showToast(`Approved ${posts.length} posts successfully!`);
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleDelete(id) {
        if (!window.confirm('Reject and permanently delete this pending post?')) return;
        try {
            await adminDeletePost(id);
            showToast('Post rejected and deleted');
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleLike(id) {
        try {
            await toggleLike(id);
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    async function handleComment(id, text) {
        try {
            await addComment(id, text);
            load();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
            <Navbar />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <Link
                                to="/feed"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Back to Feed</span>
                            </Link>
                        </div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                            <span>Content Moderation</span>
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Review and approve pending posts before they appear on the public feed.
                        </p>
                    </div>

                    {posts.length > 0 && (
                        <button
                            onClick={handleApproveAll}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition self-start sm:self-auto"
                        >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Approve All ({posts.length})</span>
                        </button>
                    )}
                </div>

                {/* Moderation Metrics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Pending
                            </span>
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <div className="text-2xl font-bold text-slate-900">{posts.length}</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                            {posts.length === 0 ? 'Queue empty' : 'Awaiting review'}
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Filter
                            </span>
                            <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <div className="text-2xl font-bold text-slate-900">Active</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">Media validation on</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Permission
                            </span>
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <div className="text-2xl font-bold text-slate-900">Admin</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">Superuser mode</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Queue Content */}
                {loading ? (
                    <div className="space-y-4 max-w-lg mx-auto">
                        {[1, 2].map((i) => (
                            <div
                                key={i}
                                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 animate-pulse"
                            >
                                <div className="h-3 bg-slate-200 rounded w-1/4" />
                                <div className="aspect-square bg-slate-100 rounded-xl" />
                            </div>
                        ))}
                    </div>
                ) : posts.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-md mx-auto shadow-xs">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-3">
                            <CheckCircle2 className="w-6 h-6 stroke-[1.5]" />
                        </div>
                        <h2 className="text-base font-bold text-slate-900 mb-1">
                            Queue is clean
                        </h2>
                        <p className="text-xs text-slate-500 max-w-xs mx-auto mb-5">
                            All submitted posts have been reviewed and approved.
                        </p>
                        <Link
                            to="/feed"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition"
                        >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Return to Feed</span>
                        </Link>
                    </div>
                ) : (
                    <div className="max-w-lg mx-auto space-y-6">
                        {posts.map((post) => (
                            <PostCard
                                key={post.id}
                                post={post}
                                mode="admin"
                                onApprove={handleApprove}
                                onDelete={handleDelete}
                                onLike={handleLike}
                                onComment={handleComment}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
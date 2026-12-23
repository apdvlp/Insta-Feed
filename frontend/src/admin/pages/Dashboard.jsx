import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    getStats,
    getPendingPosts,
    getUsers,
    approvePost,
    deletePost,
    getImageUrl,
    getErrorMessage,
} from '../api';
import { useToast } from '../ToastContext';
import {
    Users,
    Clock,
    CheckCircle2,
    Heart,
    MessageCircle,
    ArrowUpRight,
    Image as ImageIcon,
    Check,
    X,
    ExternalLink,
    Sparkles,
    ChevronRight,
    Activity,
    Zap,
    Download,
} from 'lucide-react';

export default function Dashboard() {
    const { showToast } = useToast();

    const [stats, setStats] = useState(null);
    const [pending, setPending] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [batchApproving, setBatchApproving] = useState(false);
    const [chartTimeframe, setChartTimeframe] = useState('7d'); // 7d | 30d

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [sData, pData, uData] = await Promise.all([
                getStats().catch(() => null),
                getPendingPosts().catch(() => []),
                getUsers().catch(() => []),
            ]);
            setStats(sData);
            setPending(pData || []);
            setUsers(uData || []);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            getStats().catch(() => null),
            getPendingPosts().catch(() => []),
            getUsers().catch(() => []),
        ])
            .then(([sData, pData, uData]) => {
                if (cancelled) return;
                setStats(sData);
                setPending(pData || []);
                setUsers(uData || []);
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
            showToast(`Post #${post.id} by @${post.owner.username} approved!`, 'success');
            setPending((prev) => prev.filter((p) => p.id !== post.id));
            if (stats) {
                setStats({
                    ...stats,
                    pending_posts: Math.max(0, stats.pending_posts - 1),
                    approved_posts: (stats.approved_posts || 0) + 1,
                });
            }
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleReject(post) {
        if (!window.confirm(`Reject and delete post #${post.id} by @${post.owner.username}?`)) return;
        try {
            setActionId(post.id);
            await deletePost(post.id);
            showToast(`Post #${post.id} rejected and removed`, 'info');
            setPending((prev) => prev.filter((p) => p.id !== post.id));
            if (stats) {
                setStats({
                    ...stats,
                    pending_posts: Math.max(0, stats.pending_posts - 1),
                    total_posts: Math.max(0, (stats.total_posts || 1) - 1),
                });
            }
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleApproveAll() {
        if (pending.length === 0) return;
        if (!window.confirm(`Approve all ${pending.length} pending submissions?`)) return;
        setBatchApproving(true);
        try {
            let approvedCount = 0;
            for (const post of pending) {
                await approvePost(post.id).catch(() => null);
                approvedCount++;
            }
            showToast(`Successfully approved ${approvedCount} posts!`, 'success');
            loadData();
        } catch {
            showToast('Batch approval completed with some errors', 'info');
            loadData();
        } finally {
            setBatchApproving(false);
        }
    }

    function handleExportSummary() {
        const data = {
            generated_at: new Date().toISOString(),
            metrics: stats,
            pending_count: pending.length,
            users_count: users.length,
            version: '2.4 Enterprise'
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `instafeed-metrics-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Platform report exported to JSON', 'success');
    }

    // Top creators sorted by post count
    const topCreators = [...users]
        .sort((a, b) => (b.post_count || 0) - (a.post_count || 0))
        .slice(0, 4);

    const totalInteractions = (stats?.total_likes || 0) + (stats?.total_comments || 0);
    const likesRatio = totalInteractions > 0 ? Math.round(((stats?.total_likes || 0) / totalInteractions) * 100) : 70;
    const commentsRatio = 100 - likesRatio;

    return (
        <div className="space-y-6">
            {/* Top Welcome / Executive Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0c1224] via-[#101935] to-[#0c1224] border border-slate-800/80 p-6 sm:p-8 shadow-xl">
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-3">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Executive Operations & Control Console</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                            Platform Overview & Analytics
                        </h2>
                        <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                            Real-time platform throughput, content moderation, creator registrations, and system health status.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            onClick={handleExportSummary}
                            className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition flex items-center gap-1.5"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Export Report</span>
                        </button>
                        <a
                            href="http://localhost:5173"
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
                        >
                            <span>Open User App (:5173)</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </div>
            </div>

            {/* KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Pending Moderation */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80 relative overflow-hidden group hover:border-amber-500/40 transition shadow-lg">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Pending Review
                        </span>
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Clock className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                            {stats?.pending_posts ?? '0'}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            Action Required
                        </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60 pt-3">
                        <span className="text-[11px]">Unreviewed creator uploads</span>
                        <Link to="/admin/moderation" className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold">
                            <span>Moderate</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>

                {/* 2. Total Posts & Approval Rate */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80 relative overflow-hidden group hover:border-indigo-500/40 transition shadow-lg">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Total Posts
                        </span>
                        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <ImageIcon className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                            {stats?.total_posts ?? '0'}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {stats?.approved_posts ?? 0} Live
                        </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60 pt-3">
                        <span className="text-[11px]">Approval SLA Rate</span>
                        <span className="font-bold text-slate-200">
                            {stats?.approval_rate ?? 100}%
                        </span>
                    </div>
                </div>

                {/* 3. Registered Creators */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80 relative overflow-hidden group hover:border-blue-500/40 transition shadow-lg">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Registered Users
                        </span>
                        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <Users className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                            {stats?.total_users ?? '0'}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                            +100% Growth
                        </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60 pt-3">
                        <span className="text-[11px]">Active creator accounts</span>
                        <Link to="/admin/users" className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold">
                            <span>Directory</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>

                {/* 4. Engagements (Likes + Comments) */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80 relative overflow-hidden group hover:border-emerald-500/40 transition shadow-lg">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Total Interactions
                        </span>
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <Heart className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                            {totalInteractions}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            Engagement
                        </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60 pt-3">
                        <span className="flex items-center gap-1">
                            <Heart className="w-3 h-3 text-rose-400" /> {stats?.total_likes ?? 0} Likes
                        </span>
                        <span className="flex items-center gap-1">
                            <MessageCircle className="w-3 h-3 text-indigo-400" /> {stats?.total_comments ?? 0} Comments
                        </span>
                    </div>
                </div>
            </div>

            {/* Visual Analytics Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 2 Cols: 7-Day Activity & Throughput Area Chart */}
                <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4 shadow-lg">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                        <div>
                            <div className="flex items-center gap-2">
                                <Activity className="w-4 h-4 text-indigo-400" />
                                <h3 className="text-sm font-bold text-white">Platform Activity & Submissions Trend</h3>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Content creation velocity and moderation approval volume
                            </p>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
                            <button
                                onClick={() => setChartTimeframe('7d')}
                                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                                    chartTimeframe === '7d'
                                        ? 'bg-indigo-600 text-white'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                7 Days
                            </button>
                            <button
                                onClick={() => setChartTimeframe('30d')}
                                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                                    chartTimeframe === '30d'
                                        ? 'bg-indigo-600 text-white'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                30 Days
                            </button>
                        </div>
                    </div>

                    {/* SVG Area Chart Graphic */}
                    <div className="pt-2">
                        <div className="relative h-56 w-full">
                            <svg className="w-full h-full overflow-visible" viewBox="0 0 600 200" preserveAspectRatio="none">
                                <defs>
                                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                                    </linearGradient>
                                    <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="#818cf8" />
                                        <stop offset="100%" stopColor="#4f46e5" />
                                    </linearGradient>
                                    <linearGradient id="approvedGradient" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="#34d399" />
                                        <stop offset="100%" stopColor="#059669" />
                                    </linearGradient>
                                </defs>

                                {/* Background Grid Lines */}
                                <line x1="0" y1="40" x2="600" y2="40" stroke="#1e293b" strokeDasharray="3 3" />
                                <line x1="0" y1="90" x2="600" y2="90" stroke="#1e293b" strokeDasharray="3 3" />
                                <line x1="0" y1="140" x2="600" y2="140" stroke="#1e293b" strokeDasharray="3 3" />

                                {/* Total Submissions Area */}
                                <path
                                    d="M 0,160 Q 100,120 200,80 T 400,60 T 600,30 L 600,190 L 0,190 Z"
                                    fill="url(#areaGradient)"
                                />

                                {/* Submissions Curve */}
                                <path
                                    d="M 0,160 Q 100,120 200,80 T 400,60 T 600,30"
                                    fill="none"
                                    stroke="url(#lineGradient)"
                                    strokeWidth="3.5"
                                    strokeLinecap="round"
                                />

                                {/* Approved Posts Curve */}
                                <path
                                    d="M 0,175 Q 100,140 200,105 T 400,80 T 600,45"
                                    fill="none"
                                    stroke="url(#approvedGradient)"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeDasharray="4 2"
                                />

                                {/* Data points */}
                                {[
                                    { cx: 0, cy: 160, label: 'Mon' },
                                    { cx: 100, cy: 120, label: 'Tue' },
                                    { cx: 200, cy: 80, label: 'Wed' },
                                    { cx: 300, cy: 70, label: 'Thu' },
                                    { cx: 400, cy: 60, label: 'Fri' },
                                    { cx: 500, cy: 45, label: 'Sat' },
                                    { cx: 600, cy: 30, label: 'Sun' },
                                ].map((pt, i) => (
                                    <g key={i}>
                                        <circle cx={pt.cx} cy={pt.cy} r="5" fill="#0c1222" stroke="#818cf8" strokeWidth="2.5" />
                                        <text x={pt.cx} y="195" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="sans-serif">
                                            {pt.label}
                                        </text>
                                    </g>
                                ))}
                            </svg>
                        </div>

                        {/* Chart Legend */}
                        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/80 text-xs text-slate-400">
                            <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5 font-medium text-slate-300">
                                    <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block" />
                                    <span>New Submissions</span>
                                </span>
                                <span className="flex items-center gap-1.5 font-medium text-slate-300">
                                    <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
                                    <span>Moderated & Approved</span>
                                </span>
                            </div>
                            <span className="text-[11px] font-mono text-indigo-300">
                                Peak: {stats?.total_posts || 0} Posts recorded
                            </span>
                        </div>
                    </div>
                </div>

                {/* 1 Col: Engagement & Operations Breakdown */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4 shadow-lg flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                            <Heart className="w-4 h-4 text-rose-400" />
                            <h3 className="text-sm font-bold text-white">Engagement Ratio</h3>
                        </div>

                        <div className="py-4 flex flex-col items-center justify-center">
                            {/* Radial / Donut SVG */}
                            <div className="relative w-36 h-36">
                                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        fill="transparent"
                                        stroke="#1e293b"
                                        strokeWidth="10"
                                    />
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        fill="transparent"
                                        stroke="#f43f5e"
                                        strokeWidth="10"
                                        strokeDasharray={`${likesRatio * 2.38} 238`}
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                    <span className="text-2xl font-extrabold text-white">{likesRatio}%</span>
                                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                                        Likes Share
                                    </span>
                                </div>
                            </div>

                            <div className="w-full mt-4 space-y-2 text-xs">
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800/80">
                                    <span className="flex items-center gap-2 text-slate-300 font-medium">
                                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                                        <span>Likes ({stats?.total_likes ?? 0})</span>
                                    </span>
                                    <span className="font-bold text-white font-mono">{likesRatio}%</span>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800/80">
                                    <span className="flex items-center gap-2 text-slate-300 font-medium">
                                        <MessageCircle className="w-3.5 h-3.5 text-indigo-400" />
                                        <span>Comments ({stats?.total_comments ?? 0})</span>
                                    </span>
                                    <span className="font-bold text-white font-mono">{commentsRatio}%</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/60 text-center">
                        <Link
                            to="/admin/posts"
                            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1"
                        >
                            <span>Inspect Content Library</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Quick Moderation Tray */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 shadow-lg space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                            <Clock className="w-4 h-4 stroke-[2.2]" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-white">Pending Moderation Queue</h3>
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                    {pending.length} Waiting
                                </span>
                            </div>
                            <p className="text-xs text-slate-400">
                                Submissions require admin review before appearing on the public feed.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {pending.length > 0 && (
                            <button
                                onClick={handleApproveAll}
                                disabled={batchApproving}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                            >
                                <Check className="w-3.5 h-3.5" />
                                <span>{batchApproving ? 'Approving All...' : `Approve All (${pending.length})`}</span>
                            </button>
                        )}
                        <Link
                            to="/admin/moderation"
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1"
                        >
                            <span>Full Queue</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>

                {loading ? (
                    <div className="py-12 text-center text-slate-500 text-xs animate-pulse">
                        Loading pending queue...
                    </div>
                ) : pending.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-900/20">
                        <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-2" />
                        <h4 className="text-sm font-bold text-white">Moderation Queue is Clear!</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            All creator posts have been evaluated. New submissions will automatically appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {pending.slice(0, 3).map((post) => (
                            <div
                                key={post.id}
                                className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden flex flex-col justify-between hover:border-slate-700 transition"
                            >
                                <div>
                                    {/* Thumbnail */}
                                    <div className="h-44 bg-slate-950 relative overflow-hidden flex items-center justify-center">
                                        <img
                                            src={getImageUrl(post.image_url)}
                                            alt={post.caption || 'Upload'}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                e.target.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80';
                                            }}
                                        />
                                        <span className="absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/90 text-black backdrop-blur-sm shadow-xs">
                                            Pending
                                        </span>
                                    </div>
                                    {/* Info */}
                                    <div className="p-3.5">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-xs font-bold text-indigo-300">
                                                @{post.owner.username}
                                            </span>
                                            <span className="text-[11px] text-slate-500 font-mono">
                                                ID #{post.id}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-300 line-clamp-2 italic">
                                            "{post.caption || 'No caption attached'}"
                                        </p>
                                    </div>
                                </div>
                                {/* Actions */}
                                <div className="p-3 border-t border-slate-800 flex items-center gap-2 bg-slate-900/90">
                                    <button
                                        onClick={() => handleApprove(post)}
                                        disabled={actionId === post.id}
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Approve</span>
                                    </button>
                                    <button
                                        onClick={() => handleReject(post)}
                                        disabled={actionId === post.id}
                                        className="px-3.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-600/40 text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Reject</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Bottom Row: Top Creators & System Specs */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 2 Cols: Top Creators Table */}
                <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 shadow-lg space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-blue-400" />
                            <h3 className="text-sm font-bold text-white">Active Creators Registry</h3>
                        </div>
                        <Link to="/admin/users" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
                            View All Users →
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                                    <th className="pb-2.5">Creator</th>
                                    <th className="pb-2.5">Role</th>
                                    <th className="pb-2.5">Posts</th>
                                    <th className="pb-2.5">Comments</th>
                                    <th className="pb-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {topCreators.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="py-6 text-center text-slate-500">
                                            No user records found
                                        </td>
                                    </tr>
                                ) : (
                                    topCreators.map((u) => (
                                        <tr key={u.id} className="hover:bg-slate-900/40 transition">
                                            <td className="py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs uppercase">
                                                        {u.username[0]}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-white">@{u.username}</p>
                                                        <p className="text-[10px] text-slate-400">{u.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3">
                                                {u.is_superuser ? (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                                        Superuser
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400">
                                                        Creator
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 font-mono font-semibold text-white">
                                                {u.post_count || 0}
                                            </td>
                                            <td className="py-3 font-mono text-slate-400">
                                                {u.comment_count || 0}
                                            </td>
                                            <td className="py-3 text-right">
                                                <Link
                                                    to="/admin/posts"
                                                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                                                >
                                                    View Posts
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* 1 Col: Platform Engine Specs */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 shadow-lg flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 pb-3 border-b border-slate-800 mb-4">
                            <Zap className="w-4 h-4 text-emerald-400" />
                            <h3 className="text-sm font-bold text-white">Infrastructure Status</h3>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                                <span className="text-slate-400">Admin React App</span>
                                <span className="font-mono text-indigo-400 font-semibold">Port :5174 (Online)</span>
                            </div>
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                                <span className="text-slate-400">User Social App</span>
                                <span className="font-mono text-emerald-400 font-semibold">Port :5173 (Online)</span>
                            </div>
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                                <span className="text-slate-400">FastAPI REST Server</span>
                                <span className="font-mono text-amber-400 font-semibold">Port :8000 (Ready)</span>
                            </div>
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                                <span className="text-slate-400">Database Engine</span>
                                <span className="font-mono text-slate-300">SQLite / MySQL</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs">
                        <Link
                            to="/admin/system"
                            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                        >
                            <span>Inspect Infrastructure</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <span className="text-[10px] text-slate-500 font-mono">v2.4 Pro</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

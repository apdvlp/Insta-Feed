import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../ToastContext';
import client from '../api';
import {
    Server,
    Database,
    HardDrive,
    ExternalLink,
    RefreshCw,
    Activity,
    Terminal,
} from 'lucide-react';

export default function System() {
    const { showToast } = useToast();

    const [apiStatus, setApiStatus] = useState('checking');
    const [responseTime, setResponseTime] = useState(null);

    const checkHealth = useCallback(async () => {
        setApiStatus('checking');
        const start = performance.now();
        try {
            const res = await client.get('/health');
            const time = Math.round(performance.now() - start);
            setResponseTime(time);
            if (res.data?.status === 'healthy') {
                setApiStatus('online');
            } else {
                setApiStatus('degraded');
            }
        } catch {
            setApiStatus('offline');
            showToast('FastAPI Backend is unreachable', 'error');
        }
    }, [showToast]);

    useEffect(() => {
        let cancelled = false;
        const start = performance.now();
        client
            .get('/health')
            .then((res) => {
                if (cancelled) return;
                setResponseTime(Math.round(performance.now() - start));
                setApiStatus(res.data?.status === 'healthy' ? 'online' : 'degraded');
            })
            .catch(() => {
                if (cancelled) return;
                setApiStatus('offline');
                showToast('FastAPI Backend is unreachable', 'error');
            });
        return () => {
            cancelled = true;
        };
    }, [showToast]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                        <Server className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                        <h2 className="text-base sm:text-lg font-bold text-white">System Infrastructure & API Health</h2>
                        <p className="text-xs text-slate-400">
                            Monitor connected microservices, storage directories, and network endpoints.
                        </p>
                    </div>
                </div>

                <button
                    onClick={checkHealth}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-2 self-start sm:self-auto"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Ping Services</span>
                </button>
            </div>

            {/* Health Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* FastAPI Backend */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            FastAPI Backend
                        </span>
                        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                            <Activity className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                        <span
                            className={`w-3 h-3 rounded-full ${
                                apiStatus === 'online'
                                    ? 'bg-emerald-400 animate-pulse'
                                    : apiStatus === 'checking'
                                    ? 'bg-amber-400'
                                    : 'bg-rose-500'
                            }`}
                        />
                        <span className="text-lg font-bold text-white capitalize">{apiStatus}</span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-800/60 text-xs text-slate-400 flex justify-between">
                        <span>Latency</span>
                        <span className="font-mono text-slate-200">
                            {responseTime !== null ? `${responseTime} ms` : '—'}
                        </span>
                    </div>
                </div>

                {/* Database Engine */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Database Layer
                        </span>
                        <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                            <Database className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-lg font-bold text-white">SQLite / MySQL</span>
                        <p className="text-xs text-slate-400">Automatic local fallback active</p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-800/60 text-xs text-slate-400 flex justify-between">
                        <span>Status</span>
                        <span className="font-semibold text-emerald-400">Connected & Synced</span>
                    </div>
                </div>

                {/* Storage Engine */}
                <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Media Storage
                        </span>
                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                            <HardDrive className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-lg font-bold text-white">static/uploads/</span>
                        <p className="text-xs text-slate-400">Multipart/form-data storage</p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-800/60 text-xs text-slate-400 flex justify-between">
                        <span>Accepted Types</span>
                        <span className="font-mono text-slate-200">JPEG, PNG, WEBP</span>
                    </div>
                </div>
            </div>

            {/* Config Specs */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-indigo-400" />
                    <span>Project Topology & Architecture</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                        <div className="font-semibold text-white flex items-center justify-between">
                            <span>User Social App</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                                /feed (Port 5173)
                            </span>
                        </div>
                        <p className="text-slate-400">
                            React client dedicated to user-facing social activities: Feed, stories, likes, comments, and profile grid.
                        </p>
                        <a
                            href="/feed"
                            className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-medium pt-1"
                        >
                            <span>Open User Feed</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                        <div className="font-semibold text-white flex items-center justify-between">
                            <span>Admin Management Console</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                                /admin (Port 5173)
                            </span>
                        </div>
                        <p className="text-slate-400">
                            Centralized executive dashboard for content moderation, post approval, platform analytics, and user registry inspection.
                        </p>
                        <span className="text-emerald-400 font-medium inline-block pt-1">
                            Current Instance (Active)
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

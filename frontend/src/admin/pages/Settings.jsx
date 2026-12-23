import { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import { getSettings, updateSettings, getErrorMessage } from '../api';
import {
    Shield,
    Sliders,
    Globe,
    Lock,
    Save,
    RotateCcw,
    AlertTriangle,
    ExternalLink,
    Radio
} from 'lucide-react';

export default function Settings() {
    const { session } = useAuth();
    const { showToast } = useToast();

    const [platformName, setPlatformName] = useState('InstaFeed Social');
    const [requireModeration, setRequireModeration] = useState(true);
    const [autoApproveVerified, setAutoApproveVerified] = useState(false);
    const [allowRegistration, setAllowRegistration] = useState(true);
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [maxUploadSize, setMaxUploadSize] = useState('10'); // in MB
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getSettings()
            .then((data) => {
                if (cancelled || !data) return;
                setPlatformName(data.platform_name);
                setRequireModeration(data.require_moderation);
                setAutoApproveVerified(data.auto_approve_verified);
                setAllowRegistration(data.allow_registration);
                setMaintenanceMode(data.maintenance_mode);
                setMaxUploadSize(String(data.max_upload_mb));
            })
            .catch(() => null);
        return () => {
            cancelled = true;
        };
    }, []);

    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        try {
            await updateSettings({
                platform_name: platformName,
                require_moderation: requireModeration,
                auto_approve_verified: autoApproveVerified,
                allow_registration: allowRegistration,
                maintenance_mode: maintenanceMode,
                max_upload_mb: Number(maxUploadSize) || 10,
            });
            showToast('Platform settings saved to database!', 'success');
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setSaving(false);
        }
    }

    async function handleReset() {
        const defaults = {
            platform_name: 'InstaFeed Social',
            require_moderation: true,
            auto_approve_verified: false,
            allow_registration: true,
            maintenance_mode: false,
            max_upload_mb: 10,
        };
        setPlatformName(defaults.platform_name);
        setRequireModeration(defaults.require_moderation);
        setAutoApproveVerified(defaults.auto_approve_verified);
        setAllowRegistration(defaults.allow_registration);
        setMaintenanceMode(defaults.maintenance_mode);
        setMaxUploadSize(String(defaults.max_upload_mb));
        try {
            await updateSettings(defaults);
            showToast('Settings reset to platform defaults', 'info');
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        }
    }

    function handleExportConfig() {
        const config = {
            platformName,
            requireModeration,
            autoApproveVerified,
            allowRegistration,
            maintenanceMode,
            maxUploadSizeMb: maxUploadSize,
            exportedAt: new Date().toISOString(),
            adminUser: session?.username || 'admin',
            ports: {
                frontendApp: 5173,
                adminRoute: '/admin',
                userRoute: '/feed',
                backendApi: 8000
            }
        };
        const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `instafeed-config-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Configuration exported as JSON', 'success');
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                        <Sliders className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-white">Platform Governance & Settings</h2>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live
                            </span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Configure global moderation policies, registration switches, and operational parameters.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleExportConfig}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1.5"
                    >
                        <span>Export Config</span>
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-md shadow-indigo-600/30"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                </div>
            </div>

            {/* Maintenance Warning Banner if active */}
            {maintenanceMode && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                    <div className="text-xs">
                        <p className="font-bold text-amber-300">Maintenance Mode is Currently Enabled</p>
                        <p className="text-amber-400/80">
                            Non-admin users will see a maintenance notice when accessing the client app.
                        </p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Form Sections */}
                <div className="lg:col-span-2 space-y-6">
                    {/* General Settings */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
                            <Globe className="w-4 h-4 text-indigo-400" />
                            <h3 className="text-sm font-bold text-white">General Platform Identity</h3>
                        </div>

                        <div className="space-y-4 text-xs">
                            <div>
                                <label className="block text-slate-400 font-semibold mb-1.5">
                                    Platform Display Title
                                </label>
                                <input
                                    type="text"
                                    value={platformName}
                                    onChange={(e) => setPlatformName(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition"
                                />
                                <span className="text-[11px] text-slate-500 mt-1 block">
                                    Appears in the header of the user app and outgoing notifications.
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-slate-400 font-semibold mb-1.5">
                                        Max Upload Media Size (MB)
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="50"
                                        value={maxUploadSize}
                                        onChange={(e) => setMaxUploadSize(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-indigo-500 transition"
                                    />
                                </div>
                                <div>
                                    <label className="block text-slate-400 font-semibold mb-1.5">
                                        Allowed Image Formats
                                    </label>
                                    <input
                                        type="text"
                                        readOnly
                                        value="JPEG, PNG, WEBP"
                                        className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-400 outline-none cursor-not-allowed"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Moderation Policies */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
                            <Shield className="w-4 h-4 text-amber-400" />
                            <h3 className="text-sm font-bold text-white">Content Moderation & Review Policy</h3>
                        </div>

                        <div className="space-y-3">
                            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 cursor-pointer transition">
                                <input
                                    type="checkbox"
                                    checked={requireModeration}
                                    onChange={(e) => setRequireModeration(e.target.checked)}
                                    className="mt-0.5 rounded border-slate-700 text-indigo-600 focus:ring-0 focus:ring-offset-0 bg-slate-800"
                                />
                                <div>
                                    <p className="text-xs font-semibold text-white">
                                        Mandatory Review Before Publishing (Strict Mode)
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        All creator post submissions are flagged as pending and held in the moderation queue until an administrator approves them.
                                    </p>
                                </div>
                            </label>

                            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 cursor-pointer transition">
                                <input
                                    type="checkbox"
                                    checked={autoApproveVerified}
                                    onChange={(e) => setAutoApproveVerified(e.target.checked)}
                                    className="mt-0.5 rounded border-slate-700 text-indigo-600 focus:ring-0 focus:ring-offset-0 bg-slate-800"
                                />
                                <div>
                                    <p className="text-xs font-semibold text-white">
                                        Auto-Approve Verified Creators
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Posts created by superusers and verified accounts bypass the review queue and publish directly to the global explore feed.
                                    </p>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Access & Security */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
                            <Lock className="w-4 h-4 text-emerald-400" />
                            <h3 className="text-sm font-bold text-white">Access & Registration Controls</h3>
                        </div>

                        <div className="space-y-3">
                            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 cursor-pointer transition">
                                <input
                                    type="checkbox"
                                    checked={allowRegistration}
                                    onChange={(e) => setAllowRegistration(e.target.checked)}
                                    className="mt-0.5 rounded border-slate-700 text-indigo-600 focus:ring-0 focus:ring-offset-0 bg-slate-800"
                                />
                                <div>
                                    <p className="text-xs font-semibold text-white">
                                        Allow New User Registrations
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        When enabled, new creators can sign up via the User App registration portal.
                                    </p>
                                </div>
                            </label>

                            <label className="flex items-start gap-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 cursor-pointer transition">
                                <input
                                    type="checkbox"
                                    checked={maintenanceMode}
                                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                                    className="mt-0.5 rounded border-rose-700 text-rose-600 focus:ring-0 focus:ring-offset-0 bg-slate-800"
                                />
                                <div>
                                    <p className="text-xs font-semibold text-rose-300">
                                        Enable Platform Maintenance Mode
                                    </p>
                                    <p className="text-[11px] text-rose-400/80 mt-0.5">
                                        Locks public writing actions on the client app while database updates are being applied.
                                    </p>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Right Col: Architecture & Port Info */}
                <div className="space-y-6">
                    {/* Architecture Topology */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-4">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Radio className="w-4 h-4 text-indigo-400" />
                            <span>Architecture Topology</span>
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            This workspace is cleanly split into two dedicated React frontends connecting to a unified FastAPI backend:
                        </p>

                        <div className="space-y-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-slate-900/80 border border-indigo-500/30">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-white">Admin Dashboard</span>
                                    <span className="font-mono text-indigo-400 font-semibold">:5173/admin</span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Operations, moderation queue, platform metrics, and user management.
                                </p>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-white">User Social App</span>
                                    <span className="font-mono text-emerald-400 font-semibold">:5173/feed</span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Instagram-style user feed, stories, profile, likes, comments.
                                </p>
                                <a
                                    href="/feed"
                                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold"
                                >
                                    <span>Launch User App</span>
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-white">FastAPI Backend</span>
                                    <span className="font-mono text-amber-400 font-semibold">:8000</span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    REST API with JWT authentication, SQLite/MySQL persistence.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Tools */}
                    <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Quick Operations
                        </h4>
                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center justify-center gap-2"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reset All to Defaults</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center justify-center gap-2"
                            >
                                <Save className="w-3.5 h-3.5" />
                                <span>Apply Platform Settings</span>
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}

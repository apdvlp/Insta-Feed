import { useState, useEffect, useCallback } from 'react';
import { getUsers, grantUploadPermission, revokeUploadPermission, getErrorMessage } from '../api';
import { useToast } from '../ToastContext';
import {
    Users as UsersIcon,
    Search,
    Shield,
    UserCheck,
    Image as ImageIcon,
    RefreshCw,
    Mail,
    Phone,
    CheckCircle2,
    Clock,
    Lock
} from 'lucide-react';

export default function Users() {
    const { showToast } = useToast();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [actionId, setActionId] = useState(null);

    const loadUsers = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getUsers();
            setUsers(data || []);
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        let cancelled = false;
        getUsers()
            .then((data) => {
                if (!cancelled) setUsers(data || []);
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

    async function handleGrant(userId, username) {
        try {
            setActionId(userId);
            await grantUploadPermission(userId);
            showToast(`Upload permission granted to @${username}!`, 'success');
            setUsers((prev) =>
                prev.map((u) =>
                    u.id === userId
                        ? { ...u, can_upload: true, upload_permission_status: 'approved' }
                        : u
                )
            );
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    async function handleRevoke(userId, username) {
        if (!window.confirm(`Revoke upload permission for @${username}?`)) return;
        try {
            setActionId(userId);
            await revokeUploadPermission(userId);
            showToast(`Upload permission revoked for @${username}.`, 'info');
            setUsers((prev) =>
                prev.map((u) =>
                    u.id === userId
                        ? { ...u, can_upload: false, upload_permission_status: 'rejected' }
                        : u
                )
            );
        } catch (err) {
            showToast(getErrorMessage(err), 'error');
        } finally {
            setActionId(null);
        }
    }

    const filteredUsers = users.filter((u) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            u.username.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            String(u.id) === q
        );
    });

    const pendingRequests = users.filter((u) => u.upload_permission_status === 'pending');

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0c1222] border border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                        <UsersIcon className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-white">Registered User Directory</h2>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                {users.length} Users
                            </span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Monitor registered creators, role permissions, and grant/revoke upload rights.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadUsers}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh Users</span>
                    </button>
                </div>
            </div>

            {/* Pending Upload Permission Banner if any */}
            {pendingRequests.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                            <Clock className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-amber-300">
                                {pendingRequests.length} user(s) requesting permission to upload photos
                            </p>
                            <p className="text-[11px] text-amber-400/80">
                                Users cannot post to the platform until you approve their upload permission.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Search Box */}
            <div className="flex items-center justify-between">
                <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search user by @username, email, ID..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition"
                    />
                </div>
            </div>

            {/* User Directory Table */}
            {loading ? (
                <div className="py-20 text-center text-slate-500 text-xs animate-pulse">
                    Retrieving user registry...
                </div>
            ) : filteredUsers.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-[#0c1222] border border-dashed border-slate-800 text-xs text-slate-400">
                    No users matched your search query.
                </div>
            ) : (
                <div className="rounded-2xl border border-slate-800/80 bg-[#0c1222] overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-800/80 bg-slate-900/60 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                                    <th className="py-3 px-4">User</th>
                                    <th className="py-3 px-4">Contact</th>
                                    <th className="py-3 px-4">Role</th>
                                    <th className="py-3 px-4">Upload Permission</th>
                                    <th className="py-3 px-4">Posts</th>
                                    <th className="py-3 px-4">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-900/40 transition">
                                        {/* User Identity */}
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                                                    {user.username[0]}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-white flex items-center gap-1.5">
                                                        <span>@{user.username}</span>
                                                        {user.is_superuser && (
                                                            <span title="Administrator">
                                                                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 font-mono">
                                                        ID: #{user.id}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Contact */}
                                        <td className="py-3.5 px-4">
                                            <div className="text-slate-300 flex items-center gap-1.5">
                                                <Mail className="w-3 h-3 text-slate-500" />
                                                <span>{user.email}</span>
                                            </div>
                                            {user.phone && (
                                                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                                    <Phone className="w-3 h-3 text-slate-600" />
                                                    <span>{user.phone}</span>
                                                </div>
                                            )}
                                        </td>

                                        {/* Role */}
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            {user.is_superuser ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                                                    <Shield className="w-3 h-3" />
                                                    <span>Superuser</span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                                                    <UserCheck className="w-3 h-3 text-slate-400" />
                                                    <span>Creator</span>
                                                </span>
                                            )}
                                        </td>

                                        {/* Upload Permission Status */}
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            {user.is_superuser ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    <span>Full Rights</span>
                                                </span>
                                            ) : user.can_upload ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                                    <CheckCircle2 className="w-3 h-3" />
                                                    <span>Permission Granted</span>
                                                </span>
                                            ) : user.upload_permission_status === 'pending' ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
                                                    <Clock className="w-3 h-3" />
                                                    <span>Request Pending</span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                                    <Lock className="w-3 h-3" />
                                                    <span>No Permission</span>
                                                </span>
                                            )}
                                        </td>

                                        {/* Posts */}
                                        <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-200">
                                            <div className="flex items-center gap-1.5">
                                                <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                                                <span>{user.post_count || 0}</span>
                                            </div>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            {user.is_superuser ? (
                                                <span className="text-[11px] text-slate-500">—</span>
                                            ) : user.can_upload ? (
                                                <button
                                                    onClick={() => handleRevoke(user.id, user.username)}
                                                    disabled={actionId === user.id}
                                                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold transition cursor-pointer"
                                                >
                                                    Revoke Permission
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => handleGrant(user.id, user.username)}
                                                    disabled={actionId === user.id}
                                                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition cursor-pointer"
                                                >
                                                    Grant Permission
                                                </button>
                                            )}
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

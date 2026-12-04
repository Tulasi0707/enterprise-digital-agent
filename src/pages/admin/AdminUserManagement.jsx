import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, Shield, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { ROLE_LABELS, ROLES, signupUser } from '../../services/authService.js';
import { formatDateTime } from '../../utils/formatters.js';

export const AdminUserManagement = () => {
  const { user: currentUser, users, changeUserRole, toggleUserActive, refreshAdminData } =
    useAuth();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [feedback, setFeedback] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('Demo@2026');
  const [newRole, setNewRole] = useState(ROLES.OPERATOR);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesQ =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      return matchesQ && matchesRole;
    });
  }, [users, search, roleFilter]);

  const handleRoleChange = (userId, nextRole) => {
    const res = changeUserRole(userId, nextRole);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
    } else {
      setFeedback({ ok: true, text: `Updated user role to ${ROLE_LABELS[nextRole]}.` });
    }
  };

  const handleToggleStatus = (userId) => {
    const res = toggleUserActive(userId);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
    } else {
      setFeedback({ ok: true, text: 'User activation status updated.' });
    }
  };

  const handleCreateDemoUser = (e) => {
    e.preventDefault();
    // Preserve current admin session after seeding a new user
    const prevSessionRaw = localStorage.getItem('eda_uc06_session_v1');
    const res = signupUser({
      name: newName,
      email: newEmail,
      password: newPassword,
      role: newRole,
    });
    if (prevSessionRaw) {
      localStorage.setItem('eda_uc06_session_v1', prevSessionRaw);
    }
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    refreshAdminData();
    setShowAddModal(false);
    setNewName('');
    setNewEmail('');
    setFeedback({ ok: true, text: `Added new demo user "${newEmail}".` });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#38BDF8]" /> User Management
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Assign roles, activate or deactivate registered demo users, and provision new local accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="bg-[#0B1D33] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white w-52"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-[#0B1D33] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
          >
            <option value="all">All Roles</option>
            <option value={ROLES.ADMIN}>Admin</option>
            <option value={ROLES.OPERATOR}>Operator</option>
            <option value={ROLES.VIEWER_MANAGER}>Viewer / Manager</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Demo User
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 text-xs rounded-lg px-4 py-2.5 border ${
            feedback.ok
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-red-500/15 border-red-500/35 text-red-300'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">User Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Registration Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-[#163656]/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white flex items-center gap-2">
                        {u.name}
                        {isSelf && (
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            You
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">{u.id}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-200">{u.email}</td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="bg-[#071426] border border-slate-700 rounded-md px-2.5 py-1 text-xs text-white disabled:opacity-60"
                      >
                        <option value={ROLES.ADMIN}>Admin</option>
                        <option value={ROLES.OPERATOR}>Operator</option>
                        <option value={ROLES.VIEWER_MANAGER}>Viewer / Manager</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                          u.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-red-500/15 text-red-300 border border-red-500/35'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{formatDateTime(u.registeredAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleStatus(u.id)}
                        className={`px-3 py-1 rounded-md text-[11px] font-semibold border transition-colors disabled:opacity-40 ${
                          u.status === 'ACTIVE'
                            ? 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/35'
                            : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
                        }`}
                      >
                        {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Demo User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B1D33] border border-slate-700 rounded-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-white text-sm">
              <Shield className="w-4 h-4 text-[#38BDF8]" /> Provision Demo User
            </div>
            <form onSubmit={handleCreateDemoUser} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Password</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Assign Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value={ROLES.OPERATOR}>Operator</option>
                  <option value={ROLES.VIEWER_MANAGER}>Viewer / Manager</option>
                  <option value={ROLES.ADMIN}>Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#2388E8] text-white font-semibold"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

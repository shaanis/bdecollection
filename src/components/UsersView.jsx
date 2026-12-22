import React, { useState } from 'react';
import {
  UserPlus,
  Users,
  Trash2,
  KeyRound,
  ToggleLeft,
  ToggleRight,
  Shield,
  X,
} from 'lucide-react';
import { ROLE_META } from '../lib/constants';

export default function UsersView({
  users,
  currentUser,
  bdeNames,
  bdmNames,
  saving,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('bde');
  const [scopeName, setScopeName] = useState(bdeNames[0] || '');

  const [resetUser, setResetUser] = useState(null);
  const [newPw, setNewPw] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) return;
    const ok = await onCreateUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      scopeName: role === 'admin' || role === 'accountant' ? '*' : scopeName,
    });
    if (ok) {
      setName('');
      setEmail('');
      setPassword('');
    }
  };

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    if (nextRole === 'bde') setScopeName(bdeNames[0] || '');
    else if (nextRole === 'bdm') setScopeName(bdmNames[0] || '');
    else setScopeName('*');
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!resetUser || newPw.length < 6) return;
    const ok = await onUpdateUser(resetUser.id, { newPassword: newPw });
    if (ok) {
      setResetUser(null);
      setNewPw('');
    }
  };

  const inputCls =
    'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Create User Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Create Team Login Account</h2>
            <p className="text-xs text-slate-500">
              Assign each BDE or BDM their exact name so they only see their own collection reports.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-slate-600">
            Full Name *
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rashid M"
              className={inputCls}
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Email Address *
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rashid@echonix.in"
              className={inputCls}
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Password (min 6) *
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Strong password"
              className={inputCls}
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Role *
            <select value={role} onChange={(e) => handleRoleChange(e.target.value)} className={inputCls}>
              <option value="bde">BDE / MDE</option>
              <option value="bdm">BDM</option>
              <option value="accountant">Accountant</option>
              <option value="admin">Sales Head (Admin)</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            {role === 'bde'
              ? 'Assigned BDE Name *'
              : role === 'bdm'
              ? 'Assigned BDM Name *'
              : 'Data Access'}
            {role === 'bde' ? (
              <select
                value={scopeName}
                onChange={(e) => setScopeName(e.target.value)}
                required
                className={inputCls}
              >
                <option value="">Select BDE…</option>
                {bdeNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : role === 'bdm' ? (
              <select
                value={scopeName}
                onChange={(e) => setScopeName(e.target.value)}
                required
                className={inputCls}
              >
                <option value="">Select BDM…</option>
                {bdmNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <input value="All BDEs & BDMs" disabled className={`${inputCls} text-slate-400`} />
            )}
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b192c] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#132946] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            {saving ? 'Creating…' : 'Create Account'}
          </button>
        </div>
      </form>

      {/* Users Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-500" />
            Team Accounts ({users.length})
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
            <Shield className="h-3 w-3" /> Salted SHA-256 hashed passwords
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold">Name</th>
                <th className="px-3 py-3 font-bold">Email</th>
                <th className="px-3 py-3 font-bold">Role</th>
                <th className="px-3 py-3 font-bold">Assigned Scope</th>
                <th className="px-3 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const meta = ROLE_META[u.role] || ROLE_META.bde;
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {u.name} {isSelf && <span className="ml-1 text-[10px] font-bold text-amber-600">(You)</span>}
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-600">{u.email}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${meta.bg} ${meta.text} ${meta.ring}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700">
                      {u.scopeName === '*' ? 'All Teams' : u.scopeName || '—'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        disabled={isSelf || saving}
                        onClick={() => onUpdateUser(u.id, { active: !u.active })}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        title={isSelf ? 'Cannot deactivate yourself' : 'Toggle active status'}
                      >
                        {u.active ? (
                          <>
                            <ToggleRight className="h-3.5 w-3.5" /> Active
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-3.5 w-3.5" /> Disabled
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setResetUser(u);
                            setNewPw('');
                          }}
                          title="Reset password"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {!isSelf && (
                          <button
                            onClick={() => onDeleteUser(u)}
                            title="Delete user"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleResetSubmit}
            className="animate-fade-in w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Reset Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">{resetUser.name} ({resetUser.email})</p>
              </div>
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              New Password (min 6 characters)
              <input
                type="password"
                minLength={6}
                required
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className={inputCls}
                autoFocus
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#0b192c] px-4 py-2 text-xs font-bold text-white hover:bg-[#132946] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Updating…' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

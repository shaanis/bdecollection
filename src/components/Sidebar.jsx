import React from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  IndianRupee,
  MessageCircle,
  Clock,
  RefreshCw,
  Sun,
  Plus,
  Download,
  X,
  ClipboardCheck,
  Users,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { ROLE_META } from '../lib/constants';

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  currentUser,
  projectCount,
  pendingCount,
  pendingRequestsCount,
  syncStatus,
  lastSync,
  onAddProject,
  onExportCSV,
  onOpenPassword,
  onLogout,
}) {
  const role = currentUser?.role || 'bde';
  const isAdmin = role === 'admin';
  const isApprover = role === 'admin' || role === 'accountant';
  const roleMeta = ROLE_META[role] || ROLE_META.bde;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'approvals', label: isApprover ? 'Approval Queue' : 'My Requests', icon: ClipboardCheck },
    { id: 'projects', label: 'Projects & Filters', icon: FolderKanban },
    { id: 'collections', label: 'Daily Collections', icon: IndianRupee },
    { id: 'whatsapp', label: 'WhatsApp Update', icon: MessageCircle },
    { id: 'ageing', label: 'Monthly Ageing', icon: Clock },
    ...(isAdmin ? [{ id: 'users', label: 'Team & Users', icon: Users }] : []),
    ...(isAdmin ? [{ id: 'sync', label: 'Sheet Sync & Backup', icon: RefreshCw }] : []),
  ];

  const dotColor =
    syncStatus === 'connected'
      ? 'bg-emerald-400'
      : syncStatus === 'syncing'
      ? 'bg-sky-400 animate-pulse'
      : syncStatus === 'error'
      ? 'bg-rose-400'
      : 'bg-slate-400';

  const statusText =
    syncStatus === 'connected'
      ? 'Google Sheet Live'
      : syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'error'
      ? 'Sync Error'
      : 'Demo / Offline';

  const initials = String(currentUser?.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const content = (
    <div className="flex h-full flex-col bg-[#0b192c] text-slate-200 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25">
            <Sun className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="text-[15px] font-extrabold tracking-wide text-white leading-tight">
              ECHONIX
            </div>
            <div className="text-[10.5px] font-semibold uppercase tracking-widest text-amber-400/90">
              Collection Control
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary CTA */}
      {isAdmin && (
        <div className="px-4 pb-3">
          <button
            onClick={() => {
              onAddProject();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-amber-400 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.8]" />
            Add New Project
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-1">
        <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400/80">
          Workspace
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-white/12 text-white shadow-inner ring-1 ring-white/10'
                  : 'text-slate-300/85 hover:bg-white/6 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    active ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {item.label}
              </span>
              {item.id === 'approvals' && pendingRequestsCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                    isApprover
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-amber-400/20 text-amber-300'
                  }`}
                >
                  {pendingRequestsCount}
                </span>
              )}
              {item.id === 'projects' && (
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] font-bold text-slate-200 tabular-nums">
                  {projectCount}
                </span>
              )}
              {item.id === 'ageing' && pendingCount > 0 && (
                <span className="rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-bold text-rose-300 tabular-nums">
                  {pendingCount}
                </span>
              )}
              {item.id === 'sync' && (
                <span className={`h-2 w-2 rounded-full ${dotColor}`} />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: Sync + User Card */}
      <div className="p-3.5 space-y-2.5 border-t border-white/10">
        {isAdmin && (
          <button
            onClick={() => {
              onSelectTab('sync');
              onCloseMobile();
            }}
            className="w-full rounded-xl bg-white/6 border border-white/10 px-3 py-2 text-left hover:bg-white/10 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-bold text-white">
                <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                {statusText}
              </span>
              <span className="text-slate-400 tabular-nums">{lastSync || '—'}</span>
            </div>
          </button>
        )}

        <button
          onClick={onExportCSV}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/6 hover:text-white transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>

        {/* User Profile */}
        <div className="rounded-xl bg-white/8 border border-white/10 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400/20 text-xs font-extrabold text-amber-300">
              {initials || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-white">
                {currentUser?.name || 'User'}
              </div>
              <div className="truncate text-[10.5px] font-semibold text-slate-300">
                {roleMeta.label}
                {currentUser?.scopeName && currentUser.scopeName !== '*'
                  ? ` · ${currentUser.scopeName}`
                  : ''}
              </div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-white/10">
            <button
              onClick={onOpenPassword}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-white/8 px-2 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <KeyRound className="h-3 w-3" /> Password
            </button>
            <button
              onClick={onLogout}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-rose-500/20 px-2 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/35 cursor-pointer"
            >
              <LogOut className="h-3 w-3" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 shadow-xl">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
}

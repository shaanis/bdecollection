import React from 'react';
import { Menu, RefreshCw, Plus, Cloud, CloudOff, AlertCircle, Bell } from 'lucide-react';

const TITLES = {
  dashboard: { title: 'Collection Dashboard', sub: 'BDE & BDM performance · Real-time pending overview' },
  approvals: { title: 'Collection Approvals', sub: 'Review & approve BDE cash collection update requests' },
  projects: { title: 'Projects & Filters', sub: 'Search, filter, and monitor project balances' },
  collections: { title: 'Daily Collections', sub: 'Submit cash collection updates & track transactions' },
  whatsapp: { title: 'WhatsApp Update', sub: 'One-click formatted daily summary for your sales team' },
  ageing: { title: 'Monthly Ageing', sub: 'Track overdue balances by project closing month' },
  users: { title: 'Team & Users', sub: 'Manage BDE, BDM, Accountant & Sales Head login accounts' },
  sync: { title: 'Sheet Sync & Backup', sub: 'Two-way sync with Google Sheets + JSON/CSV backup tools' },
};

export default function TopBar({
  activeTab,
  onOpenMenu,
  currentUser,
  pendingRequestsCount,
  syncStatus,
  syncLabel,
  onSyncNow,
  onOpenSync,
  onOpenApprovals,
  onAddProject,
  gsUrl,
}) {
  const role = currentUser?.role || 'bde';
  const isAdmin = role === 'admin';
  const isApprover = role === 'admin' || role === 'accountant';
  const meta = TITLES[activeTab] || TITLES.dashboard;

  const pillCls =
    syncStatus === 'connected'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
      : syncStatus === 'syncing'
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : syncStatus === 'error'
      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMenu}
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
              {meta.title}
            </h1>
            <p className="hidden sm:block truncate text-xs text-slate-500">
              {currentUser?.scopeName && currentUser.scopeName !== '*'
                ? `Scoped view: ${currentUser.scopeName} (${role.toUpperCase()})`
                : meta.sub}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Approval Bell */}
          <button
            onClick={onOpenApprovals}
            className={`relative inline-flex items-center justify-center rounded-xl border p-2 transition-colors cursor-pointer ${
              isApprover && pendingRequestsCount > 0
                ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title={isApprover ? 'Pending approval requests' : 'My collection requests'}
          >
            <Bell className="h-4 w-4" />
            {pendingRequestsCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-sm">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              onClick={onOpenSync}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${pillCls}`}
              title="Manage Google Sheet Sync"
            >
              {syncStatus === 'connected' ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : syncStatus === 'error' ? (
                <AlertCircle className="h-3.5 w-3.5" />
              ) : syncStatus === 'syncing' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CloudOff className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{syncLabel}</span>
            </button>
          )}

          {gsUrl && (
            <button
              onClick={onSyncNow}
              disabled={syncStatus === 'syncing'}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
              title="Sync now from Google Sheet"
            >
              <RefreshCw className={`h-4 w-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
            </button>
          )}

          {isAdmin && (
            <button
              onClick={onAddProject}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#0b192c] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#132946] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Project
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  Tag,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
} from 'lucide-react';
import { MONTHS } from '../lib/constants';
import { money, num, norm } from '../lib/helpers';
import StatusBadge from './StatusBadge';

const PAGE_SIZE = 25;

export default function ProjectsView({
  projects,
  bdeOptions,
  bdmOptions,
  statusOptions,
  canAdd = true,
  canEdit = true,
  canDelete = true,
  onAdd,
  onEdit,
  onQuickStatus,
  onDelete,
  onRequestCollection,
}) {
  const [bde, setBde] = useState('');
  const [bdm, setBdm] = useState('');
  const [status, setStatus] = useState('');
  const [month, setMonth] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = norm(search).toLowerCase();
    return projects.filter((p) => {
      if (bde && p.bde !== bde) return false;
      if (bdm && p.bdm !== bdm) return false;
      if (status && p.status !== status) return false;
      if (month && p.month !== month) return false;
      if (
        q &&
        ![p.customer, p.location, p.mobile, p.bde, p.bdm, p.type, p.status]
          .map((v) => String(v || '').toLowerCase())
          .join(' ')
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, bde, bdm, status, month, search]);

  useEffect(() => {
    setPage(1);
  }, [bde, bdm, status, month, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totals = useMemo(
    () => ({
      cost: filtered.reduce((a, p) => a + num(p.cost), 0),
      received: filtered.reduce((a, p) => a + num(p.received), 0),
      balance: filtered.reduce((a, p) => a + num(p.balance), 0),
    }),
    [filtered]
  );

  const hasFilters = bde || bdm || status || month || search;
  const clearAll = () => {
    setBde('');
    setBdm('');
    setStatus('');
    setMonth('');
    setSearch('');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Filters Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600">
            BDE / MDE
            <select
              value={bde}
              onChange={(e) => setBde(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All BDEs</option>
              {bdeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            BDM
            <select
              value={bdm}
              onChange={(e) => setBdm(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All BDMs</option>
              {bdmOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Project Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All statuses</option>
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Closing Month
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All months</option>
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, location, mobile number, BDE, BDM, or type…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
            {canAdd && (
              <button
                onClick={onAdd}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                New Project
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs">
          <span className="font-bold text-slate-800">
            Showing <span className="text-[#0b192c]">{filtered.length}</span> of {projects.length} projects
          </span>
          <span className="text-slate-500">
            Value: <strong className="text-slate-900 tabular-nums">{money(totals.cost)}</strong>
          </span>
          <span className="text-slate-500">
            Received: <strong className="text-emerald-700 tabular-nums">{money(totals.received)}</strong>
          </span>
          <span className="text-slate-500">
            Pending: <strong className="text-rose-600 tabular-nums">{money(totals.balance)}</strong>
          </span>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50/90 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold">Customer</th>
                <th className="px-3 py-3 font-bold">Month</th>
                <th className="px-3 py-3 font-bold">BDE / BDM</th>
                <th className="px-3 py-3 font-bold text-right">Cost</th>
                <th className="px-3 py-3 font-bold text-right">Received</th>
                <th className="px-3 py-3 font-bold text-right">Balance</th>
                <th className="px-3 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-400">
                    No projects match your current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((p) => {
                  const pct = num(p.cost) > 0 ? Math.min(100, Math.round((num(p.received) / num(p.cost)) * 100)) : 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{p.customer || '—'}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                          {p.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {p.location}
                            </span>
                          )}
                          {p.mobile && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {p.mobile}
                            </span>
                          )}
                          {p.capacity > 0 && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                              {p.capacity} kW
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-700">
                        {p.month || '—'} {p.year}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-800">{p.bde || '—'}</div>
                        <div className="text-[11px] text-slate-500">BDM: {p.bdm || '—'}</div>
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-slate-700 tabular-nums">
                        {money(p.cost)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="font-semibold text-emerald-700 tabular-nums">{money(p.received)}</div>
                        <div className="mt-1 ml-auto h-1 w-16 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span
                          className={`font-bold tabular-nums ${
                            num(p.balance) > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {money(p.balance)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canEdit ? (
                            <>
                              <button
                                onClick={() => onEdit(p)}
                                title="Edit project"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => onQuickStatus(p)}
                                title="Quick status update"
                                className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-50 hover:text-sky-800 transition-colors cursor-pointer"
                              >
                                <Tag className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => onRequestCollection && onRequestCollection(p)}
                              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                            >
                              + Collect
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => onDelete(p)}
                              title="Delete project"
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs">
            <span className="text-slate-500">
              Page <strong className="text-slate-800">{safePage}</strong> of{' '}
              <strong className="text-slate-800">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

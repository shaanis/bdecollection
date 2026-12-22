import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  UserCheck,
  Bell,
  Calendar,
  FileText,
} from 'lucide-react';
import { money, num } from '../lib/helpers';

function formatDt(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ApprovalsView({
  requests,
  projects,
  currentUser,
  isApprover,
  processingId,
  onApprove,
  onReject,
}) {
  const [filter, setFilter] = useState('Pending');
  const [notes, setNotes] = useState({});

  const counts = useMemo(
    () => ({
      Pending: requests.filter((r) => r.status === 'Pending').length,
      Approved: requests.filter((r) => r.status === 'Approved').length,
      Rejected: requests.filter((r) => r.status === 'Rejected').length,
      All: requests.length,
    }),
    [requests]
  );

  const visible = useMemo(() => {
    const arr =
      filter === 'All' ? requests : requests.filter((r) => r.status === filter);
    return [...arr].sort((a, b) =>
      String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
    );
  }, [requests, filter]);

  const setNote = (id, val) => setNotes((n) => ({ ...n, [id]: val }));

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Summary Header */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <Clock className="h-4 w-4" /> Pending Approval
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-950 tabular-nums">
            {counts.Pending}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> Approved
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-950 tabular-nums">
            {counts.Approved}
          </div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
            <XCircle className="h-4 w-4" /> Rejected
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-rose-950 tabular-nums">
            {counts.Rejected}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Bell className="h-4 w-4" /> Total Requests
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
            {counts.All}
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['Pending', 'Approved', 'Rejected', 'All'].map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#0b192c] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10.5px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {counts[tab]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-sm font-bold text-slate-700">
            {filter === 'Pending'
              ? 'No pending cash collection requests'
              : `No ${filter.toLowerCase()} requests found`}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {isApprover
              ? 'When a BDE submits a daily cash collection update, it appears here for your approval before updating the Google Sheet.'
              : 'Submit a daily collection under Daily Collections to send an approval request to Accountant / Sales Head.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {visible.map((req) => {
            const p = projects.find((x) => x.id === req.projectId);
            const curReceived = p ? num(p.received) : 0;
            const curBalance = p ? num(p.balance) : 0;
            const projBalance = Math.max(0, curBalance - num(req.amount));
            const isPending = req.status === 'Pending';
            const busy = processingId === req.id;

            const statusCls =
              req.status === 'Approved'
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                : req.status === 'Rejected'
                ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                : 'bg-amber-50 text-amber-800 ring-amber-600/20';

            return (
              <div
                key={req.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
                  isPending ? 'border-amber-300 ring-1 ring-amber-200/60' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${statusCls}`}
                      >
                        {req.status === 'Approved' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : req.status === 'Rejected' ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {req.status}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{req.id}</span>
                      <span className="text-[11px] text-slate-500">
                        Submitted {formatDt(req.submittedAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900">
                      {isPending && isApprover ? (
                        <>
                          <span className="text-amber-700">{req.submittedByName || req.bde}</span>{' '}
                          requested a cash collection update for{' '}
                          <span className="text-[#0b192c]">{req.customer}</span>
                        </>
                      ) : (
                        <>
                          {req.customer} <span className="font-normal text-slate-400">·</span>{' '}
                          <span className="text-sm font-semibold text-slate-600">{req.bde || '—'}</span>
                        </>
                      )}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Submitted by <strong>{req.submittedByName || '—'}</strong> ({req.submittedByEmail || '—'})
                      · BDM: {req.bdm || '—'}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Requested Amount
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">
                      {money(req.amount)}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 mt-1">
                      {req.mode || 'Cash'}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-3 border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <div className="text-[10.5px] font-semibold text-slate-500">Collection Date</div>
                      <div className="font-bold tabular-nums">{req.date || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-semibold text-slate-500">Receipt / Remarks</div>
                      <div className="font-semibold truncate">{req.note || 'No remarks'}</div>
                    </div>
                  </div>
                  {isPending && p ? (
                    <div>
                      <div className="text-[10.5px] font-semibold text-slate-500">Balance if Approved</div>
                      <div className="flex items-center gap-1.5 font-bold tabular-nums">
                        <span className="text-rose-600">{money(curBalance)}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="text-emerald-700">{money(projBalance)}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          (Rec: {money(curReceived + num(req.amount))})
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-[10.5px] font-semibold text-slate-500">Review Details</div>
                      <div className="font-semibold text-slate-700">
                        {req.reviewedByName
                          ? `${req.reviewedByName} · ${formatDt(req.reviewedAt)}`
                          : 'Waiting for Accountant / Sales Head'}
                      </div>
                      {req.reviewNote && (
                        <div className="mt-0.5 text-[11px] text-slate-500 italic">“{req.reviewNote}”</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Bar for Approvers */}
                {isPending && isApprover && (
                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center pt-3 border-t border-slate-100">
                    <input
                      type="text"
                      value={notes[req.id] || ''}
                      onChange={(e) => setNote(req.id, e.target.value)}
                      placeholder="Optional note / reason (e.g. Verified in bank, or cash receipt mismatch)…"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={busy}
                        onClick={() => onReject(req, notes[req.id] || '')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => onApprove(req, notes[req.id] || '')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {busy ? 'Updating Sheet…' : 'Approve & Update Sheet'}
                      </button>
                    </div>
                  </div>
                )}

                {isPending && !isApprover && (
                  <div className="mt-3 text-[11.5px] font-medium text-amber-700">
                    ⏳ Sent to Accountant / Sales Head ({currentUser?.name ? 'waiting for verification' : 'pending'}). Google Sheet updates automatically once approved.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

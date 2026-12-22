import React, { useMemo, useState, useEffect } from 'react';
import {
  IndianRupee,
  ArrowRight,
  Search,
  Download,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Send,
  Clock,
} from 'lucide-react';
import { money, num, norm, todayIso, downloadBlob } from '../lib/helpers';

export default function CollectionsView({
  projects,
  payments,
  requests = [],
  currentUser,
  preselectedProjectId = '',
  bdeOptions,
  bdmOptions,
  saving,
  onAddPayment,
  onSubmitRequest,
  onDeletePayment,
  onOpenApprovals,
}) {
  const role = currentUser?.role || 'bde';
  const isApprover = role === 'admin' || role === 'accountant';
  const [postMode, setPostMode] = useState(isApprover ? 'direct' : 'request');

  const [projectId, setProjectId] = useState(preselectedProjectId || projects[0]?.id || '');
  const [date, setDate] = useState(todayIso());
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('Cash');
  const [note, setNote] = useState('');

  const [txFrom, setTxFrom] = useState('');
  const [txTo, setTxTo] = useState('');
  const [txBde, setTxBde] = useState('');
  const [txBdm, setTxBdm] = useState('');
  const [txSearch, setTxSearch] = useState('');

  useEffect(() => {
    setPostMode(isApprover ? 'direct' : 'request');
  }, [isApprover]);

  useEffect(() => {
    if (preselectedProjectId && projects.some((p) => p.id === preselectedProjectId)) {
      setProjectId(preselectedProjectId);
    } else if (!projects.some((p) => p.id === projectId)) {
      setProjectId(projects[0]?.id || '');
    }
  }, [projects, projectId, preselectedProjectId]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) || null,
    [projects, projectId]
  );

  const enteredAmt = num(amount);
  const projectedReceived = selectedProject ? num(selectedProject.received) + enteredAmt : 0;
  const projectedBalance = selectedProject
    ? Math.max(0, num(selectedProject.balance) - enteredAmt)
    : 0;

  const filteredTx = useMemo(() => {
    const q = norm(txSearch).toLowerCase();
    return payments
      .filter((t) => {
        const p = projects.find((x) => x.id === t.projectId);
        const d = String(t.date || '');
        const cBde = p ? p.bde : t.bde;
        const cBdm = p ? p.bdm : t.bdm;
        const text = p
          ? [
              p.customer, p.location, p.mobile, p.type, p.capacity,
              p.month, p.year, p.bde, p.bdm, p.bank, p.status, t.mode, t.note,
            ]
              .map((x) => String(x || '').toLowerCase())
              .join(' ')
          : [t.customer, t.bde, t.bdm, t.note, t.mode]
              .map((x) => String(x || '').toLowerCase())
              .join(' ');
        return (
          (!txFrom || d >= txFrom) &&
          (!txTo || d <= txTo) &&
          (!txBde || norm(cBde) === txBde) &&
          (!txBdm || norm(cBdm) === txBdm) &&
          (!q || text.includes(q))
        );
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [payments, projects, txFrom, txTo, txBde, txBdm, txSearch]);

  const txTotal = useMemo(
    () => filteredTx.reduce((a, t) => a + num(t.amount), 0),
    [filteredTx]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject || enteredAmt <= 0 || !date) return;
    const payload = {
      projectId: selectedProject.id,
      date,
      amount: enteredAmt,
      mode: norm(mode),
      note: norm(note),
      customer: selectedProject.customer,
      bde: selectedProject.bde,
      bdm: selectedProject.bdm,
    };
    const ok =
      isApprover && postMode === 'direct'
        ? await onAddPayment(payload)
        : await onSubmitRequest(payload);
    if (ok) {
      setAmount('');
      setNote('');
    }
  };

  const pendingReqCount = requests.filter((r) => r.status === 'Pending').length;

  const handleExport = () => {
    if (!filteredTx.length) return;
    const cols = [
      'collection_date', 'customer', 'bde', 'bdm', 'location', 'mobile',
      'project_type', 'capacity_kw', 'closing_month', 'closing_year',
      'project_status', 'bank', 'project_cost', 'total_received_to_date',
      'pending_balance', 'collection_amount', 'payment_mode', 'reference_note',
    ];
    const rows = filteredTx
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .map((t) => {
        const p = projects.find((x) => x.id === t.projectId) || {};
        return [
          t.date, p.customer || t.customer, p.bde || t.bde, p.bdm || t.bdm,
          p.location, p.mobile, p.type, p.capacity, p.month, p.year,
          p.status, p.bank, p.cost, p.received, p.balance, t.amount, t.mode, t.note,
        ];
      });
    const csv = [
      cols.join(','),
      ...rows.map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')),
    ].join('\n');
    downloadBlob(
      new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }),
      `echonix-collection-data-${txFrom || 'all'}-to-${txTo || 'all'}.csv`
    );
  };

  const inputCls =
    'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Record Payment + Live Balance Preview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${isApprover && postMode === 'direct' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {isApprover && postMode === 'direct' ? <IndianRupee className="h-4.5 w-4.5" /> : <Send className="h-4.5 w-4.5" />}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isApprover && postMode === 'direct'
                    ? 'Record Verified Collection'
                    : 'Submit Cash Collection Update Request'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isApprover && postMode === 'direct'
                    ? 'Directly posts to Payments & updates project balance in Google Sheet'
                    : 'Sent to Accountant & Sales Head — Google Sheet updates only after approval'}
                </p>
              </div>
            </div>
            {pendingReqCount > 0 && (
              <button
                type="button"
                onClick={onOpenApprovals}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" /> {pendingReqCount} Pending
              </button>
            )}
          </div>

          {isApprover && (
            <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPostMode('direct')}
                className={`rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
                  postMode === 'direct' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Direct Post (Verified)
              </button>
              <button
                type="button"
                onClick={() => setPostMode('request')}
                className={`rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
                  postMode === 'request' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Send for Approval
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Select Project
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={inputCls}
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.customer} · {p.bde || 'No BDE'} · Pending {money(p.balance)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Collection Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Amount Collected (₹)
              <input
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 25000"
                className={`${inputCls} font-bold tabular-nums`}
                required
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Payment Mode
              <input
                list="pay-modes"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                placeholder="Cash / Bank / UPI"
                className={inputCls}
              />
              <datalist id="pay-modes">
                <option value="UPI" />
                <option value="Bank Transfer" />
                <option value="Cash" />
                <option value="Cheque" />
              </datalist>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Reference / Note
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Receipt no. / remarks"
                className={inputCls}
              />
            </label>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving || !selectedProject || enteredAmt <= 0}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-50 transition-colors cursor-pointer ${
                isApprover && postMode === 'direct'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#0b192c] hover:bg-[#132946]'
              }`}
            >
              {isApprover && postMode === 'direct' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {saving
                ? 'Submitting…'
                : isApprover && postMode === 'direct'
                ? 'Save Verified Collection'
                : 'Send Approval Request'}
            </button>
          </div>
        </form>

        {/* Balance Preview Card */}
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-[#0b192c] to-[#132946] p-5 text-white shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Live Balance Preview
            </p>
            {selectedProject ? (
              <>
                <h3 className="mt-2 text-lg font-extrabold leading-snug">
                  {selectedProject.customer || 'Selected Customer'}
                </h3>
                <p className="text-xs text-slate-300">
                  {selectedProject.bde || '—'} · BDM: {selectedProject.bdm || '—'} · {selectedProject.month} {selectedProject.year}
                </p>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                    <span className="text-slate-300">Project Cost</span>
                    <span className="font-bold tabular-nums">{money(selectedProject.cost)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                    <span className="text-slate-300">Received</span>
                    <span className="flex items-center gap-1.5 font-bold tabular-nums">
                      <span className="text-slate-300">{money(selectedProject.received)}</span>
                      {enteredAmt > 0 && (
                        <>
                          <ArrowRight className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-300">{money(projectedReceived)}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Pending Balance</span>
                    <span className="flex items-center gap-1.5 font-bold tabular-nums">
                      <span className="text-rose-300">{money(selectedProject.balance)}</span>
                      {enteredAmt > 0 && (
                        <>
                          <ArrowRight className="h-3 w-3 text-amber-400" />
                          <span className="text-amber-300">{money(projectedBalance)}</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-slate-300">Select a project to preview balance changes.</p>
            )}
          </div>
          {enteredAmt > 0 && selectedProject && (
            <div className="mt-5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs text-emerald-200 font-medium">
              Saving <strong className="text-white">{money(enteredAmt)}</strong> will reduce pending balance to{' '}
              <strong className="text-amber-300">{money(projectedBalance)}</strong>.
            </div>
          )}
        </div>
      </div>

      {/* Transactions History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Collection Transactions</h2>
            <p className="text-xs text-slate-500">
              {filteredTx.length} transactions · Total:{' '}
              <strong className="text-emerald-700 tabular-nums">{money(txTotal)}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              disabled={!filteredTx.length}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button
              onClick={() => {
                setTxFrom('');
                setTxTo('');
                setTxBde('');
                setTxBdm('');
                setTxSearch('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-3">
          <label className="text-xs font-semibold text-slate-600">
            From Date
            <input type="date" value={txFrom} onChange={(e) => setTxFrom(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            To Date
            <input type="date" value={txTo} onChange={(e) => setTxTo(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            BDE
            <select value={txBde} onChange={(e) => setTxBde(e.target.value)} className={inputCls}>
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
            <select value={txBdm} onChange={(e) => setTxBdm(e.target.value)} className={inputCls}>
              <option value="">All BDMs</option>
              {bdmOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={txSearch}
            onChange={(e) => setTxSearch(e.target.value)}
            placeholder="Search customer, location, mobile, project type, BDE, BDM, mode, or note…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">Date</th>
                <th className="px-3.5 py-2.5 font-bold">Customer</th>
                <th className="px-3.5 py-2.5 font-bold">BDE / BDM</th>
                <th className="px-3.5 py-2.5 font-bold text-right">Amount</th>
                <th className="px-3.5 py-2.5 font-bold">Mode</th>
                <th className="px-3.5 py-2.5 font-bold">Note</th>
                {isApprover && <th className="px-3.5 py-2.5 font-bold text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={isApprover ? 7 : 6} className="px-4 py-10 text-center text-slate-400">
                    No approved collection transactions found for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredTx.map((t) => {
                  const p = projects.find((x) => x.id === t.projectId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80">
                      <td className="px-3.5 py-2.5 font-medium text-slate-700 tabular-nums">{t.date}</td>
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">
                        {p ? p.customer : t.customer || '(Unlinked)'}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {p ? p.bde : t.bde || '—'} / {p ? p.bdm : t.bdm || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-extrabold text-emerald-700 tabular-nums">
                        {money(t.amount)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
                          {t.mode || '—'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-500 max-w-xs truncate">{t.note || '—'}</td>
                      {isApprover && (
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            onClick={() => onDeletePayment(t)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

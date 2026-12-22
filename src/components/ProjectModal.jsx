import React, { useState, useEffect } from 'react';
import { X, Calculator, Trash2, AlertTriangle, RefreshCw } from 'lucide-react';
import { MONTHS, STATUS_LIST } from '../lib/constants';
import { num, norm } from '../lib/helpers';

const EMPTY = {
  id: '',
  month: MONTHS[new Date().getMonth()],
  year: new Date().getFullYear(),
  customer: '',
  bde: '',
  bdm: '',
  location: '',
  capacity: '',
  mobile: '',
  type: '',
  cost: '',
  received: '',
  balance: '',
  status: STATUS_LIST[0],
  bank: '',
  discount: '',
  remarks: '',
};

export default function ProjectModal({
  open,
  project,
  bdeNames,
  bdmNames,
  statusOptions,
  saving,
  conflictBanner,
  onReloadLatest,
  onSave,
  onDelete,
  onClose,
}) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    if (project) {
      setForm({
        ...EMPTY,
        ...project,
        capacity: project.capacity ?? '',
        cost: project.cost ?? '',
        received: project.received ?? '',
        balance: project.balance ?? '',
        discount: project.discount ?? '',
      });
    } else {
      setForm({
        ...EMPTY,
        month: MONTHS[new Date().getMonth()],
        year: new Date().getFullYear(),
      });
    }
  }, [open, project]);

  if (!open) return null;

  const isEdit = Boolean(project?.id);
  const statuses = [...new Set([...STATUS_LIST, ...(statusOptions || [])])].filter(Boolean);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const autoCalcBalance = () => {
    const bankVal = /^\d+(\.\d+)?$/.test(norm(form.bank)) ? num(form.bank) : 0;
    const bal = Math.max(0, num(form.cost) - num(form.received) - bankVal - num(form.discount));
    setForm((f) => ({ ...f, balance: bal }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!norm(form.customer)) return;
    onSave({
      ...project,
      id: project?.id || '',
      month: form.month,
      year: num(form.year) || 2026,
      customer: norm(form.customer),
      bde: norm(form.bde),
      bdm: norm(form.bdm),
      location: norm(form.location),
      capacity: num(form.capacity),
      mobile: norm(form.mobile),
      type: norm(form.type),
      cost: num(form.cost),
      received: num(form.received),
      balance: num(form.balance),
      status: form.status,
      bank: norm(form.bank),
      discount: num(form.discount),
      remarks: norm(form.remarks),
    });
  };

  const inputCls =
    'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5 backdrop-blur-xs">
      <div className="animate-fade-in w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {isEdit ? 'Edit Project' : 'Add New Project'}
            </h2>
            {isEdit && (
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">ID: {project.id}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {conflictBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                {conflictBanner.message}
              </span>
              {conflictBanner.canReload && (
                <button
                  type="button"
                  onClick={onReloadLatest}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" /> Load Latest
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Customer Name *
              <input
                required
                value={form.customer}
                onChange={set('customer')}
                placeholder="e.g. Raveendran"
                className={inputCls}
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Mobile Number
              <input
                value={form.mobile}
                onChange={set('mobile')}
                placeholder="10-digit number"
                className={inputCls}
              />
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Closing Month (MONTH)
              <select value={form.month} onChange={set('month')} className={inputCls}>
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Closing Year
              <input type="number" value={form.year} onChange={set('year')} className={inputCls} />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Project Status
              <select value={form.status} onChange={set('status')} className={inputCls}>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-600">
              BDE / MDE Name
              <input list="react-bde-list" value={form.bde} onChange={set('bde')} className={inputCls} />
              <datalist id="react-bde-list">
                {bdeNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              BDM Name
              <input list="react-bdm-list" value={form.bdm} onChange={set('bdm')} className={inputCls} />
              <datalist id="react-bdm-list">
                {bdmNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Location
              <input value={form.location} onChange={set('location')} className={inputCls} />
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Project Type
              <input value={form.type} onChange={set('type')} placeholder="On-grid / Hybrid / Loan" className={inputCls} />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Capacity (kW)
              <input type="number" step="0.1" value={form.capacity} onChange={set('capacity')} className={inputCls} />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Bank (amount or name)
              <input value={form.bank} onChange={set('bank')} placeholder="e.g. 60000 or SBI" className={inputCls} />
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Project Cost (₹)
              <input type="number" value={form.cost} onChange={set('cost')} className={`${inputCls} tabular-nums`} />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Received Amount (₹)
              <input type="number" value={form.received} onChange={set('received')} className={`${inputCls} tabular-nums`} />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Discount (₹)
              <input type="number" value={form.discount} onChange={set('discount')} className={`${inputCls} tabular-nums`} />
            </label>

            <label className="text-xs font-semibold text-slate-600 sm:col-span-2 lg:col-span-1">
              <span className="flex items-center justify-between">
                <span>Balance (₹)</span>
                <button
                  type="button"
                  onClick={autoCalcBalance}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                >
                  <Calculator className="h-3 w-3" /> Auto-calc
                </button>
              </span>
              <input type="number" value={form.balance} onChange={set('balance')} className={`${inputCls} font-bold tabular-nums`} />
            </label>
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Remarks
              <input value={form.remarks} onChange={set('remarks')} placeholder="Optional notes…" className={inputCls} />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              {isEdit && (
                <button
                  type="button"
                  onClick={() => onDelete(project)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Project
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#0b192c] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#132946] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving…' : isEdit ? 'Update Project' : 'Add Project'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

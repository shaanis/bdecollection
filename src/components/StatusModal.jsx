import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { STATUS_LIST, STATUS_META } from '../lib/constants';

export default function StatusModal({ project, statusOptions, saving, onSave, onClose }) {
  const [selected, setSelected] = useState(project?.status || STATUS_LIST[0]);

  useEffect(() => {
    if (project) setSelected(project.status || STATUS_LIST[0]);
  }, [project]);

  if (!project) return null;

  const opts = [...new Set([...STATUS_LIST, ...(statusOptions || [])])].filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="animate-fade-in w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Update Project Status</h3>
            <p className="mt-0.5 text-xs text-slate-500">{project.customer || 'Unnamed customer'}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {opts.map((st) => {
            const meta = STATUS_META[st] || { dot: 'bg-slate-400', bg: 'bg-slate-50', text: 'text-slate-700' };
            const active = selected === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setSelected(st)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-[#0b192c] bg-[#0b192c]/5 text-[#0b192c] ring-1 ring-[#0b192c]/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                  {st}
                </span>
                {active && <Check className="h-4 w-4 text-[#0b192c]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(project.id, selected)}
            className="rounded-xl bg-[#0b192c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132946] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Updating…' : 'Save Status'}
          </button>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { STATUS_META } from '../lib/constants';

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    ring: 'ring-slate-500/20',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap ${meta.bg} ${meta.text} ${meta.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {status || 'Unspecified'}
    </span>
  );
}

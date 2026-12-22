import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const STYLES = {
  ok: { bg: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-50', icon: CheckCircle2, iconCls: 'text-emerald-400' },
  err: { bg: 'bg-rose-950/95 border-rose-500/40 text-rose-50', icon: XCircle, iconCls: 'text-rose-400' },
  warn: { bg: 'bg-amber-950/95 border-amber-500/40 text-amber-50', icon: AlertTriangle, iconCls: 'text-amber-400' },
  info: { bg: 'bg-slate-900/95 border-slate-600/40 text-slate-50', icon: Info, iconCls: 'text-sky-400' },
};

export default function Toasts({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const s = STYLES[t.type] || STYLES.info;
        const Icon = s.icon;
        return (
          <div
            key={t.id}
            className={`animate-toast pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-xl backdrop-blur-md ${s.bg}`}
          >
            <Icon className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${s.iconCls}`} />
            <p className="text-[13px] font-medium leading-snug flex-1">{t.message}</p>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-white/50 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

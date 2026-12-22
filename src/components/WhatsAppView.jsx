import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Send, Check, MessageCircle, Edit3, Eye } from 'lucide-react';
import { buildWhatsAppText, todayIso } from '../lib/helpers';

function renderFormattedLine(line, idx) {
  // Simple WhatsApp *bold* and _italic_ rendering
  const parts = line.split(/(\*[^*]+\*|_[^_]+_)/g);
  return (
    <div key={idx} className={line === '' ? 'h-2.5' : 'leading-relaxed'}>
      {parts.map((part, i) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return <strong key={i} className="font-bold text-slate-950">{part.slice(1, -1)}</strong>;
        }
        if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
          return <em key={i} className="italic text-slate-600">{part.slice(1, -1)}</em>;
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
}

export default function WhatsAppView({ projects, payments, bdeOptions, bdmOptions, statusOptions, onNotify }) {
  const [date, setDate] = useState(todayIso());
  const [bde, setBde] = useState('');
  const [bdm, setBdm] = useState('');
  const [status, setStatus] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [copied, setCopied] = useState(false);

  const generated = useMemo(
    () => buildWhatsAppText({ projects, payments, date, bde, bdm, status }),
    [projects, payments, date, bde, bdm, status]
  );

  const [message, setMessage] = useState(generated);
  useEffect(() => {
    if (!editMode) setMessage(generated);
  }, [generated, editMode]);

  const copyMsg = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    onNotify('WhatsApp update copied to clipboard', 'ok');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWa = () => {
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank');
  };

  const inputCls =
    'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20';

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-5 animate-fade-in">
      {/* Controls */}
      <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm h-fit space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Daily Team Update</h2>
            <p className="text-xs text-slate-500">Filter and share straight to WhatsApp</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold text-slate-600 block">
            Update Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-semibold text-slate-600 block">
            BDE / MDE
            <select value={bde} onChange={(e) => setBde(e.target.value)} className={inputCls}>
              <option value="">All BDEs</option>
              {bdeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 block">
            BDM
            <select value={bdm} onChange={(e) => setBdm(e.target.value)} className={inputCls}>
              <option value="">All BDMs</option>
              {bdmOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 block">
            Project Status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              <option value="">All statuses</option>
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            onClick={shareWa}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Share on WhatsApp
          </button>
          <button
            onClick={copyMsg}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b192c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#132946] transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy Message'}
          </button>
        </div>
      </div>

      {/* Chat Preview */}
      <div className="xl:col-span-3 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#075e54] px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold">
              EX
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">ECHONIX Team Group</div>
              <div className="text-[11px] text-emerald-100/90">Live message preview</div>
            </div>
          </div>
          <button
            onClick={() => setEditMode((m) => !m)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold hover:bg-white/25 transition-colors cursor-pointer"
          >
            {editMode ? <Eye className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
            {editMode ? 'Preview' : 'Edit text'}
          </button>
        </div>

        <div className="wa-wallpaper p-4 sm:p-6 flex-1 max-h-[640px] overflow-y-auto">
          {editMode ? (
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={20}
              className="w-full rounded-xl border border-slate-300 bg-white p-4 font-mono text-xs text-slate-800 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          ) : (
            <div className="ml-auto max-w-2xl rounded-2xl rounded-tr-xs bg-[#d9fdd3] p-4 shadow-sm border border-[#c3ebb9] text-[12.5px] text-slate-800 break-words">
              {message.split('\n').map(renderFormattedLine)}
              <div className="mt-2 text-right text-[10px] text-slate-500">
                {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} ✓✓
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

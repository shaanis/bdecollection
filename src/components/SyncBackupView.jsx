import React, { useState, useEffect } from 'react';
import {
  Cloud,
  RefreshCw,
  UploadCloud,
  Unplug,
  Download,
  Upload,
  FileSpreadsheet,
  Copy,
  Check,
  ArrowLeftRight,
  Globe,
  Sheet,
  AlertTriangle,
} from 'lucide-react';
import { validateGsUrl } from '../lib/sheetsApi';
import { exportProjectsCSV, exportTemplateCSV, downloadBlob } from '../lib/helpers';

export default function SyncBackupView({
  gsUrl,
  gsKey,
  autoSync,
  syncStatus,
  syncError,
  lastSync,
  sheetEmptyWarning,
  projects,
  payments,
  onConnect,
  onSyncNow,
  onPushLocal,
  onDisconnect,
  onToggleAutoSync,
  onRestoreBackup,
  onNotify,
}) {
  const [urlInput, setUrlInput] = useState(gsUrl || '');
  const [keyInput, setKeyInput] = useState(gsKey || '');
  const [formErr, setFormErr] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setUrlInput(gsUrl || '');
  }, [gsUrl]);
  useEffect(() => {
    setKeyInput(gsKey || '');
  }, [gsKey]);

  const handleConnect = (e) => {
    e.preventDefault();
    const err = validateGsUrl(urlInput);
    if (err) {
      setFormErr(err);
      return;
    }
    setFormErr('');
    onConnect(urlInput.trim(), keyInput.trim());
  };

  const copyCodeGs = async () => {
    try {
      const res = await fetch('/Code.gs');
      const txt = await res.text();
      await navigator.clipboard.writeText(txt);
      setCopiedCode(true);
      onNotify('Code.gs copied! Paste into Extensions → Apps Script.', 'ok');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      onNotify('Could not load Code.gs automatically. Copy from google-apps-script/Code.gs.', 'warn');
    }
  };

  const handleBackup = () => {
    const blob = new Blob([JSON.stringify({ projects, payments }, null, 2)], {
      type: 'application/json',
    });
    downloadBlob(blob, 'echonix-collection-backup.json');
    onNotify('Backup JSON downloaded', 'ok');
  };

  const handleFileImport = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const parsed = JSON.parse(rd.result);
        if (!Array.isArray(parsed.projects)) throw new Error('Invalid format');
        onRestoreBackup(parsed.projects, parsed.payments || []);
      } catch {
        onNotify('Invalid backup JSON file', 'err');
      }
    };
    rd.readAsText(f);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Architecture Visual Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0b192c] via-[#132946] to-[#1c3d66] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Live Two-Way Sync
            </p>
            <h2 className="mt-1 text-xl font-extrabold">Google Sheets ↔ ECHONIX Web App</h2>
            <p className="mt-1 text-xs text-slate-300 max-w-xl">
              Add, edit, or delete records on the site and they update Google Sheets immediately.
              Edit directly in the Google Sheets mobile app or browser and changes appear here automatically.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
            <div className="flex flex-col items-center">
              <Globe className="h-5 w-5 text-amber-400" />
              <span className="mt-1 text-[10px] font-bold text-slate-200">Site</span>
            </div>
            <ArrowLeftRight className="h-4 w-4 text-emerald-400" />
            <div className="flex flex-col items-center">
              <Sheet className="h-5 w-5 text-emerald-400" />
              <span className="mt-1 text-[10px] font-bold text-slate-200">Sheets</span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/8 border border-white/10 p-3">
            <div className="text-[10.5px] font-semibold text-slate-300">Status</div>
            <div className="mt-1 text-sm font-extrabold text-white capitalize">{syncStatus === 'idle' ? 'Local mode' : syncStatus}</div>
          </div>
          <div className="rounded-xl bg-white/8 border border-white/10 p-3">
            <div className="text-[10.5px] font-semibold text-slate-300">Projects Tab</div>
            <div className="mt-1 text-sm font-extrabold text-white tabular-nums">{projects.length} rows</div>
          </div>
          <div className="rounded-xl bg-white/8 border border-white/10 p-3">
            <div className="text-[10.5px] font-semibold text-slate-300">Payments Tab</div>
            <div className="mt-1 text-sm font-extrabold text-white tabular-nums">{payments.length} rows</div>
          </div>
          <div className="rounded-xl bg-white/8 border border-white/10 p-3">
            <div className="text-[10.5px] font-semibold text-slate-300">Last Synced</div>
            <div className="mt-1 text-sm font-extrabold text-amber-300 tabular-nums">{lastSync || '—'}</div>
          </div>
        </div>
      </div>

      {/* Connection Form */}
      <form onSubmit={handleConnect} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Cloud className="h-5 w-5 text-sky-600" />
            Google Sheet Connection Settings
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => onToggleAutoSync(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0b192c]"
            />
            Auto-sync every 10 seconds
          </label>
        </div>

        {(formErr || syncError) && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{formErr || syncError}</span>
          </div>
        )}

        {sheetEmptyWarning && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            <span>
              <strong>Google Sheet is empty!</strong> Your local app has{' '}
              <strong>{projects.length} projects</strong>. Upload them in 1 click without losing anything.
            </span>
            <button
              type="button"
              onClick={onPushLocal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" /> Upload {projects.length} Projects Now
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          <label className="text-xs font-semibold text-slate-600 md:col-span-2">
            Google Apps Script Web App URL
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            API Key (leave EMPTY unless set in Code.gs)
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Leave blank"
              autoComplete="new-password"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={syncStatus === 'syncing'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b192c] px-4 py-2 text-xs font-bold text-white hover:bg-[#132946] disabled:opacity-50 cursor-pointer"
          >
            <Cloud className="h-4 w-4" /> Save &amp; Connect
          </button>
          {gsUrl && (
            <>
              <button
                type="button"
                onClick={onSyncNow}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                Sync Now
              </button>
              <button
                type="button"
                onClick={onPushLocal}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="h-4 w-4" />
                Push Local ({projects.length}) → Sheet
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Unplug className="h-3.5 w-3.5" /> Disconnect
              </button>
            </>
          )}
        </div>
      </form>

      {/* Setup Guide + Backup */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">Setup Guide (Google Sheets)</h3>
            <button
              type="button"
              onClick={copyCodeGs}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? 'Copied Code.gs!' : 'Copy Code.gs'}
            </button>
          </div>
          <ol className="space-y-2 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
            <li>
              Open your spreadsheet in <strong>Chrome browser</strong> at{' '}
              <span className="font-mono text-slate-800">sheets.google.com</span> (not desktop Excel).
            </li>
            <li>
              Click <strong>Extensions → Apps Script</strong>, delete existing code, click{' '}
              <strong>Copy Code.gs</strong> above, paste, and press <strong>Ctrl+S</strong>.
            </li>
            <li>
              Select <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">setupSheets</code> and click{' '}
              <strong>Run</strong> once (creates <strong>Projects</strong>, <strong>Payments</strong>,{' '}
              <strong>ApprovalRequests</strong> &amp; <strong>Users</strong> tabs — safe for existing data!).
            </li>
            <li>
              Click <strong>Deploy → New deployment → Web app</strong> (<em>Execute as: Me</em>,{' '}
              <em>Who has access: Anyone</em>).
            </li>
            <li>
              Paste the <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">/exec</code> URL above and click{' '}
              <strong>Save &amp; Connect</strong>.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-1.5">Data Backup &amp; Export</h3>
            <p className="text-xs text-slate-500 mb-4">
              Download full JSON backups, restore from a previous backup, or export clean CSV reports anytime.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleBackup}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-4 w-4 text-sky-600" /> Full Backup (JSON)
              </button>
              <label className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer">
                <Upload className="h-4 w-4 text-amber-600" /> Restore Backup
                <input type="file" accept=".json" onChange={handleFileImport} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => exportProjectsCSV(projects)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export Projects CSV
              </button>
              <button
                type="button"
                onClick={exportTemplateCSV}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-4 w-4 text-slate-500" /> CSV Template
              </button>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-slate-400">
            Browser local storage acts as an offline cache so your app opens instantaneously even on slow mobile networks.
          </p>
        </div>
      </div>
    </div>
  );
}

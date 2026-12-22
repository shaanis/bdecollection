import React, { useState, useMemo } from 'react';
import {
  Sun,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  CheckCircle2,
  Cloud,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { DEMO_USERS, ROLE_META } from '../lib/constants';
import { validateGsUrl } from '../lib/sheetsApi';

export default function LoginView({
  gsUrl,
  gsKey,
  onSaveSheetUrl,
  onLogin,
  onDemoLogin,
  authLoading,
  authError,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Sheet setup on login screen is ONLY revealed when admin opens ?setup=1
  const showAdminSetup = useMemo(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('setup') === '1' || p.get('admin-setup') === '1';
    } catch {
      return false;
    }
  }, []);

  const [urlInput, setUrlInput] = useState(gsUrl || '');
  const [keyInput, setKeyInput] = useState(gsKey || '');
  const [urlErr, setUrlErr] = useState('');
  const [setupSaved, setSetupSaved] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    onLogin(email.trim(), password);
  };

  const handleSaveUrl = (e) => {
    e.preventDefault();
    const err = validateGsUrl(urlInput);
    if (err) {
      setUrlErr(err);
      return;
    }
    setUrlErr('');
    onSaveSheetUrl(urlInput.trim(), keyInput.trim());
    setSetupSaved(true);
    setTimeout(() => setSetupSaved(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#071120] via-[#0b192c] to-[#132946] p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25">
                <Sun className="h-6 w-6 stroke-[2.4]" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-wide leading-tight">ECHONIX</div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
                  Collection Control
                </div>
              </div>
            </div>

            <h1 className="mt-10 text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              Role-Based Collection &amp; Approval System
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Individual dashboards for BDEs &amp; BDMs, with real-time cash collection approval workflow for Accountant &amp; Sales Head.
            </p>

            <div className="mt-8 space-y-3.5 text-xs text-slate-200">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>BDE / BDM:</strong> View own collection report &amp; submit daily cash update requests</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <span><strong>Accountant &amp; Sales Head:</strong> Verify &amp; approve collection updates before posting</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Cloud className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span><strong>Live Sync:</strong> Automatic updates across every team member&apos;s device</span>
              </div>
            </div>
          </div>

          <div className="relative mt-10 pt-5 border-t border-white/10 text-[11px] text-slate-400">
            © {new Date().getFullYear()} ECHONIX Solar · Secure Team Portal
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Sign in to your account</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your email and password to access your dashboard
            </p>
          </div>

          {/* Admin-only setup panel (only visible when visiting ?setup=1) */}
          {showAdminSetup && (
            <form
              onSubmit={handleSaveUrl}
              className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-3 animate-fade-in"
            >
              <div className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
                <Cloud className="h-4 w-4" /> Admin Connection Setup (?setup=1)
              </div>
              {urlErr && <p className="text-xs font-semibold text-rose-700">{urlErr}</p>}
              {setupSaved && <p className="text-xs font-semibold text-emerald-700">Saved successfully!</p>}
              <label className="block text-[11px] font-semibold text-sky-900">
                Apps Script Web App URL (ends with /exec)
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </label>
              <label className="block text-[11px] font-semibold text-sky-900">
                Optional API Key (leave EMPTY unless set in Code.gs)
                <input
                  type="password"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Leave blank"
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0b192c] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#132946] cursor-pointer"
                >
                  Save Sheet URL
                </button>
              </div>
            </form>
          )}

          {authError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-xs font-semibold text-slate-600">
              Email Address
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@echonix.in"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Password
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Toggle password"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={authLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b192c] to-[#132946] py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 hover:from-[#132946] hover:to-[#1c3d66] disabled:opacity-60 transition-all cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              {authLoading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          {!gsUrl && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Quick Preview (Offline Mode)
              </div>
              <p className="mt-1 text-[11.5px] text-amber-800/90">
                Select a role below to test dashboards &amp; the approval workflow locally.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_USERS.map((u) => {
                  const meta = ROLE_META[u.role];
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onDemoLogin(u)}
                      className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-left hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-900 truncate">{u.name}</div>
                      <div className={`text-[10.5px] font-semibold ${meta.text}`}>{meta.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

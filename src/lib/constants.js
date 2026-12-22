/* ================= GOOGLE SHEETS DEFAULT CONFIG =================
 * Loaded automatically from .env (VITE_GOOGLE_SCRIPT_URL) so the site
 * connects on every device without asking every time.
 * On Vercel, add VITE_GOOGLE_SCRIPT_URL in Project Settings → Environment Variables.
 */
const RAW_ENV_URL = String(import.meta.env.VITE_GOOGLE_SCRIPT_URL || '').trim();
export const DEFAULT_SCRIPT_URL =
  RAW_ENV_URL && !RAW_ENV_URL.includes('PASTE_YOUR_FULL_URL_HERE') ? RAW_ENV_URL : '';
export const DEFAULT_API_KEY = String(import.meta.env.VITE_GOOGLE_API_KEY || '').trim();
export const POLL_INTERVAL_MS = 10000;

export const STORAGE_KEYS = {
  data: 'echonix_collection_v1',
  requests: 'echonix_collection_requests_v1',
  url: 'echonix_collection_gs_url',
  key: 'echonix_collection_gs_key',
  auto: 'echonix_collection_gs_auto',
  token: 'echonix_collection_auth_token',
  user: 'echonix_collection_auth_user',
  demoUsers: 'echonix_collection_demo_users',
};

export const ROLE_META = {
  admin: {
    label: 'Sales Head (Admin)',
    short: 'Admin',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-600/20',
    dot: 'bg-indigo-500',
  },
  accountant: {
    label: 'Accountant',
    short: 'Accountant',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  bdm: {
    label: 'BDM',
    short: 'BDM',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    ring: 'ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  bde: {
    label: 'BDE / MDE',
    short: 'BDE',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-600/20',
    dot: 'bg-amber-500',
  },
};

export const DEMO_USERS = [
  { id: 'DEMO-ADMIN', name: 'Sales Head (Admin)', email: 'admin@echonix.in', role: 'admin', scopeName: '*', active: true },
  { id: 'DEMO-ACC', name: 'Accountant', email: 'accountant@echonix.in', role: 'accountant', scopeName: '*', active: true },
  { id: 'DEMO-BDM', name: 'Rajesh CLT (BDM)', email: 'rajesh.bdm@echonix.in', role: 'bdm', scopeName: 'Rajesh CLT', active: true },
  { id: 'DEMO-BDE', name: 'AP (BDE)', email: 'ap.bde@echonix.in', role: 'bde', scopeName: 'AP', active: true },
];

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const STATUS_LIST = [
  'Charging Completed',
  'Work completed but not charged',
  'Work in Progress',
  'Pending',
  'Cancelled',
];

export const STATUS_META = {
  'Charging Completed': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-600/20',
    dot: 'bg-emerald-500',
    chart: '#10b981',
  },
  'Work completed but not charged': {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    ring: 'ring-sky-600/20',
    dot: 'bg-sky-500',
    chart: '#0ea5e9',
  },
  'Work in Progress': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-600/20',
    dot: 'bg-amber-500',
    chart: '#f59e0b',
  },
  Pending: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    ring: 'ring-rose-600/20',
    dot: 'bg-rose-500',
    chart: '#f43f5e',
  },
  Cancelled: {
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    ring: 'ring-slate-500/20',
    dot: 'bg-slate-400',
    chart: '#94a3b8',
  },
};

export const AGEING_BUCKETS = [
  { key: '0–1 month', short: '0–1m', color: '#10b981', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  { key: '2–3 months', short: '2–3m', color: '#0ea5e9', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  { key: '4–6 months', short: '4–6m', color: '#f59e0b', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  { key: '7–12 months', short: '7–12m', color: '#f97316', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  { key: 'Above 12 months', short: '>12m', color: '#e11d48', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  { key: 'Month missing', short: 'N/A', color: '#64748b', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200' },
];

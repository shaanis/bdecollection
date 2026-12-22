import React, { useMemo } from 'react';
import {
  FolderKanban,
  Wallet,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Calendar,
  Receipt,
  Users,
  Bell,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { money, moneyShort, num } from '../lib/helpers';
import { STATUS_META } from '../lib/constants';

function KpiCard({ label, value, sub, icon: Icon, accent, progress }) {
  const styles = {
    navy: 'bg-[#0b192c] text-white border-[#0b192c]',
    emerald: 'bg-white text-slate-900 border-slate-200',
    amber: 'bg-white text-slate-900 border-slate-200',
    rose: 'bg-white text-slate-900 border-slate-200',
  };
  const iconCls = {
    navy: 'bg-amber-400/20 text-amber-300',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  const barCls = {
    emerald: 'bg-emerald-500',
    rose: 'bg-rose-500',
    amber: 'bg-amber-500',
  };

  return (
    <div className={`rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${styles[accent]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-semibold ${accent === 'navy' ? 'text-slate-300' : 'text-slate-500'}`}>
            {label}
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconCls[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {typeof progress === 'number' && (
        <div className="mt-3.5">
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barCls[accent] || 'bg-sky-500'}`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
      {sub && (
        <p className={`mt-2 text-xs font-medium ${accent === 'navy' ? 'text-slate-300' : 'text-slate-500'}`}>
          {sub}
        </p>
      )}
    </div>
  );
}

function SummaryTable({ title, label, data }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
          {data.length} {label}s
        </span>
      </div>
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="sticky top-0 bg-slate-50 text-slate-500">
            <tr>
              <th className="rounded-l-lg px-3 py-2.5 font-bold">{label}</th>
              <th className="px-3 py-2.5 font-bold text-right">Projects</th>
              <th className="px-3 py-2.5 font-bold text-right">Value</th>
              <th className="px-3 py-2.5 font-bold text-right">Pending</th>
              <th className="rounded-r-lg px-3 py-2.5 font-bold w-28">Collected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-slate-400">
                  No data for current filters
                </td>
              </tr>
            ) : (
              data.map((row) => {
                const pct = row.cost > 0 ? Math.round(((row.cost - row.pending) / row.cost) * 100) : 0;
                return (
                  <tr key={row.name} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{row.name}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">{row.count}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">{money(row.cost)}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-rose-600 tabular-nums">{money(row.pending)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] font-semibold text-slate-500 tabular-nums w-8 text-right">
                          {Math.min(100, Math.max(0, pct))}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function DashboardView({
  projects,
  payments,
  requests = [],
  currentUser,
  filters,
  onChangeFilter,
  onOpenApprovals,
  bdeOptions,
  bdmOptions,
  statusOptions,
}) {
  const role = currentUser?.role || 'bde';
  const isApprover = role === 'admin' || role === 'accountant';
  const pendingReqs = useMemo(
    () => requests.filter((r) => r.status === 'Pending'),
    [requests]
  );
  const pendingReqTotal = useMemo(
    () => pendingReqs.reduce((a, r) => a + num(r.amount), 0),
    [pendingReqs]
  );
  const filtered = useMemo(
    () =>
      projects.filter(
        (p) =>
          (!filters.bde || p.bde === filters.bde) &&
          (!filters.bdm || p.bdm === filters.bdm) &&
          (!filters.status || p.status === filters.status)
      ),
    [projects, filters.bde, filters.bdm, filters.status]
  );

  const stats = useMemo(() => {
    const cost = filtered.reduce((a, p) => a + num(p.cost), 0);
    const received = filtered.reduce((a, p) => a + num(p.received), 0);
    const balance = filtered.reduce((a, p) => a + num(p.balance), 0);
    const pendingProjects = filtered.filter((p) => num(p.balance) > 0).length;
    const pct = cost > 0 ? Math.round((received / cost) * 100) : 0;
    return { cost, received, balance, pendingProjects, pct };
  }, [filtered]);

  const daily = useMemo(() => {
    const ids = new Set(filtered.map((p) => p.id));
    const tx = payments.filter((t) => t.date === filters.date && ids.has(t.projectId));
    const total = tx.reduce((a, t) => a + num(t.amount), 0);
    const avg = tx.length ? total / tx.length : 0;

    const group = (key) => {
      const m = {};
      tx.forEach((t) => {
        const p = projects.find((x) => x.id === t.projectId);
        const name = p?.[key] || t[key] || 'Unassigned';
        m[name] = (m[name] || 0) + num(t.amount);
      });
      return Object.entries(m)
        .sort((a, b) => b[1] - a[1])
        .map(([name, amount]) => ({ name, amount }));
    };

    return { count: tx.length, total, avg, byBde: group('bde'), byBdm: group('bdm') };
  }, [filtered, payments, projects, filters.date]);

  const bdeSummary = useMemo(() => {
    const m = {};
    filtered.forEach((p) => {
      const k = p.bde || 'Unassigned';
      if (!m[k]) m[k] = { name: k, count: 0, cost: 0, pending: 0 };
      m[k].count++;
      m[k].cost += num(p.cost);
      m[k].pending += num(p.balance);
    });
    return Object.values(m).sort((a, b) => b.pending - a.pending);
  }, [filtered]);

  const bdmSummary = useMemo(() => {
    const m = {};
    filtered.forEach((p) => {
      const k = p.bdm || 'Unassigned';
      if (!m[k]) m[k] = { name: k, count: 0, cost: 0, pending: 0 };
      m[k].count++;
      m[k].cost += num(p.cost);
      m[k].pending += num(p.balance);
    });
    return Object.values(m).sort((a, b) => b.pending - a.pending);
  }, [filtered]);

  const statusChartData = useMemo(() => {
    const m = {};
    filtered.forEach((p) => {
      const s = p.status || 'Unspecified';
      m[s] = (m[s] || 0) + 1;
    });
    return Object.entries(m)
      .map(([name, value]) => ({
        name,
        value,
        color: STATUS_META[name]?.chart || '#94a3b8',
      }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  const topBdeChart = bdeSummary.slice(0, 8);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Live Approval Notification Banner */}
      {isApprover && pendingReqs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 px-5 py-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm">
              <Bell className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-amber-950">
                {pendingReqs.length} BDE Cash Collection {pendingReqs.length === 1 ? 'Request' : 'Requests'} Waiting for Approval ({money(pendingReqTotal)})
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                Latest: <strong>{pendingReqs[0].submittedByName || pendingReqs[0].bde}</strong> requested{' '}
                <strong>{money(pendingReqs[0].amount)}</strong> for <strong>{pendingReqs[0].customer}</strong>.
                Approve to update Google Sheet.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenApprovals}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b192c] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#132946] cursor-pointer"
          >
            Review &amp; Approve <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {!isApprover && pendingReqs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-sky-900">
            <Clock className="h-4 w-4 text-sky-600 shrink-0" />
            <span>
              You have <strong>{pendingReqs.length} pending collection request(s)</strong> ({money(pendingReqTotal)}) awaiting Accountant / Sales Head approval.
            </span>
          </div>
          <button
            onClick={onOpenApprovals}
            className="inline-flex items-center gap-1 rounded-lg bg-white border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
          >
            View Status <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          accent="navy"
          label="Total Projects"
          value={filtered.length.toLocaleString('en-IN')}
          sub={`${stats.pendingProjects} projects with pending balance`}
          icon={FolderKanban}
        />
        <KpiCard
          accent="amber"
          label="Total Project Value"
          value={money(stats.cost)}
          sub={`Avg ${money(filtered.length ? stats.cost / filtered.length : 0)} per project`}
          icon={Wallet}
        />
        <KpiCard
          accent="emerald"
          label="Total Received"
          value={money(stats.received)}
          sub={`${stats.pct}% of total value collected`}
          progress={stats.pct}
          icon={CheckCircle2}
        />
        <KpiCard
          accent="rose"
          label="Pending Balance"
          value={money(stats.balance)}
          sub={`${100 - Math.min(100, stats.pct)}% remaining to collect`}
          progress={100 - Math.min(100, stats.pct)}
          icon={AlertCircle}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Top Pending Balance by BDE</h3>
              <p className="text-xs text-slate-500">Top 8 BDEs with highest outstanding amounts</p>
            </div>
            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
              {moneyShort(stats.balance)} total
            </span>
          </div>
          <div className="h-64 w-full">
            {topBdeChart.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No chart data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topBdeChart} margin={{ top: 4, right: 12, left: 0, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                  />
                  <YAxis
                    tickFormatter={(v) => moneyShort(v)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    formatter={(val) => [money(val), 'Pending']}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="pending" fill="#0b192c" radius={[7, 7, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-slate-900">Project Status Breakdown</h3>
          <p className="text-xs text-slate-500 mb-2">Distribution across filtered projects</p>
          <div className="h-44 w-full">
            {statusChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val} projects`, 'Count']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-2 space-y-1.5 flex-1">
            {statusChartData.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 truncate pr-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Collection Dashboard */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Daily Collection Monitor</h2>
              <p className="text-xs text-slate-500">Filter by date, BDE, BDM, or project status</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600">
            Collection Date
            <input
              type="date"
              value={filters.date}
              onChange={(e) => onChangeFilter('date', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Filter BDE
            <select
              value={filters.bde}
              onChange={(e) => onChangeFilter('bde', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All BDEs</option>
              {bdeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Filter BDM
            <select
              value={filters.bdm}
              onChange={(e) => onChangeFilter('bdm', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All BDMs</option>
              {bdmOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Project Status
            <select
              value={filters.status}
              onChange={(e) => onChangeFilter('status', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All statuses</option>
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value} ({o.count})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <Calendar className="h-3.5 w-3.5" /> Collected on Date
            </div>
            <div className="mt-1.5 text-xl font-extrabold text-emerald-900 tabular-nums">{money(daily.total)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <Receipt className="h-3.5 w-3.5" /> Transactions
            </div>
            <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">{daily.count}</div>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
              <AlertCircle className="h-3.5 w-3.5" /> Pending Projects
            </div>
            <div className="mt-1.5 text-xl font-extrabold text-rose-900 tabular-nums">{stats.pendingProjects}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <Users className="h-3.5 w-3.5" /> Avg / Transaction
            </div>
            <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">{money(daily.avg)}</div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Daily Collection by BDE
            </h4>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">BDE</th>
                    <th className="px-3 py-2 text-right font-bold">Collection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daily.byBde.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="px-3 py-5 text-center text-slate-400">
                        No collections recorded on {filters.date}
                      </td>
                    </tr>
                  ) : (
                    daily.byBde.map((r) => (
                      <tr key={r.name}>
                        <td className="px-3 py-2 font-semibold text-slate-800">{r.name}</td>
                        <td className="px-3 py-2 text-right font-bold text-emerald-700 tabular-nums">{money(r.amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Daily Collection by BDM
            </h4>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">BDM</th>
                    <th className="px-3 py-2 text-right font-bold">Collection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daily.byBdm.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="px-3 py-5 text-center text-slate-400">
                        No collections recorded on {filters.date}
                      </td>
                    </tr>
                  ) : (
                    daily.byBdm.map((r) => (
                      <tr key={r.name}>
                        <td className="px-3 py-2 font-semibold text-slate-800">{r.name}</td>
                        <td className="px-3 py-2 text-right font-bold text-emerald-700 tabular-nums">{money(r.amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* BDE & BDM Pending Summaries */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SummaryTable title="BDE-wise Pending Summary" label="BDE" data={bdeSummary} />
        <SummaryTable title="BDM-wise Pending Summary" label="BDM" data={bdmSummary} />
      </div>
    </div>
  );
}

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import { AGEING_BUCKETS } from '../lib/constants';
import { ageMonths, bucketForAge, money, moneyShort, num } from '../lib/helpers';
import StatusBadge from './StatusBadge';

function AgeingGroupTable({ title, label, data }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-slate-900">{title}</h3>
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="sticky top-0 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-2 font-bold">{label}</th>
              <th className="px-3 py-2 font-bold text-right">Total</th>
              <th className="px-2.5 py-2 font-bold text-right">0–1m</th>
              <th className="px-2.5 py-2 font-bold text-right">2–3m</th>
              <th className="px-2.5 py-2 font-bold text-right">4–6m</th>
              <th className="px-2.5 py-2 font-bold text-right">7–12m</th>
              <th className="px-2.5 py-2 font-bold text-right">&gt;12m</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                  No pending balances
                </td>
              </tr>
            ) : (
              data.map((r) => (
                <tr key={r.name} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2 font-semibold text-slate-800">{r.name}</td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums">{money(r.total)}</td>
                  <td className="px-2.5 py-2 text-right text-emerald-700 tabular-nums">{money(r['0–1 month'])}</td>
                  <td className="px-2.5 py-2 text-right text-sky-700 tabular-nums">{money(r['2–3 months'])}</td>
                  <td className="px-2.5 py-2 text-right text-amber-700 tabular-nums">{money(r['4–6 months'])}</td>
                  <td className="px-2.5 py-2 text-right text-orange-700 tabular-nums">{money(r['7–12 months'])}</td>
                  <td className="px-2.5 py-2 text-right text-rose-700 font-semibold tabular-nums">
                    {money(r['Above 12 months'])}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AgeingView({ projects }) {
  const due = useMemo(
    () =>
      projects
        .filter((p) => num(p.balance) > 0)
        .map((p) => {
          const age = ageMonths(p);
          return { ...p, _age: age, _bucket: bucketForAge(age) };
        })
        .sort((a, b) => num(b.balance) - num(a.balance)),
    [projects]
  );

  const bucketStats = useMemo(() => {
    const totals = {};
    const counts = {};
    AGEING_BUCKETS.forEach((b) => {
      totals[b.key] = 0;
      counts[b.key] = 0;
    });
    due.forEach((p) => {
      totals[p._bucket] += num(p.balance);
      counts[p._bucket]++;
    });
    return AGEING_BUCKETS.map((b) => ({
      ...b,
      amount: totals[b.key],
      count: counts[b.key],
    }));
  }, [due]);

  const groupBy = (key) => {
    const map = {};
    due.forEach((p) => {
      const k = p[key] || 'Unassigned';
      if (!map[k]) {
        map[k] = {
          name: k,
          total: 0,
          '0–1 month': 0,
          '2–3 months': 0,
          '4–6 months': 0,
          '7–12 months': 0,
          'Above 12 months': 0,
          'Month missing': 0,
        };
      }
      map[k].total += num(p.balance);
      map[k][p._bucket] += num(p.balance);
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  };

  const byBde = useMemo(() => groupBy('bde'), [due]);
  const byBdm = useMemo(() => groupBy('bdm'), [due]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Bucket KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {bucketStats.map((b) => (
          <div key={b.key} className={`rounded-2xl border p-4 shadow-sm ${b.bg} ${b.border}`}>
            <p className={`text-[11px] font-bold uppercase tracking-wide ${b.text}`}>{b.key}</p>
            <p className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">{money(b.amount)}</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-600">{b.count} projects</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Overdue Balance Distribution</h3>
          <p className="text-xs text-slate-500">
            Calculated in completed calendar months from each project&apos;s closing month &amp; year
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bucketStats} margin={{ top: 6, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="key" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => moneyShort(v)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                formatter={(val) => [money(val), 'Pending']}
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={56}>
                {bucketStats.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AgeingGroupTable title="Ageing by BDE" label="BDE" data={byBde} />
        <AgeingGroupTable title="Ageing by BDM" label="BDM" data={byBdm} />
      </div>

      {/* Customer-wise Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">Customer-wise Ageing Details</h3>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
            {due.length} pending
          </span>
        </div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="sticky top-0 bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">Customer</th>
                <th className="px-3.5 py-2.5 font-bold">BDE / BDM</th>
                <th className="px-3.5 py-2.5 font-bold">Closing Month</th>
                <th className="px-3.5 py-2.5 font-bold">Age</th>
                <th className="px-3.5 py-2.5 font-bold text-right">Balance</th>
                <th className="px-3.5 py-2.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {due.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    All projects are fully settled!
                  </td>
                </tr>
              ) : (
                due.map((p) => {
                  const meta = AGEING_BUCKETS.find((b) => b.key === p._bucket) || AGEING_BUCKETS[5];
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">{p.customer}</td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {p.bde || '—'} / {p.bdm || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-700">
                        {p.month || '—'} {p.year}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.bg} ${meta.text} ${meta.border}`}>
                          {p._age === null ? 'Missing' : `${p._age} mo`}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-extrabold text-rose-600 tabular-nums">
                        {money(p.balance)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <StatusBadge status={p.status} />
                      </td>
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

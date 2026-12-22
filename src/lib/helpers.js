import { MONTHS } from './constants';

export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

export const moneyShort = (n) => {
  const v = Number(n || 0);
  if (Math.abs(v) >= 1e7) return '₹' + (v / 1e7).toFixed(2) + ' Cr';
  if (Math.abs(v) >= 1e5) return '₹' + (v / 1e5).toFixed(1) + ' L';
  if (Math.abs(v) >= 1e3) return '₹' + (v / 1e3).toFixed(0) + 'k';
  return '₹' + v.toFixed(0);
};

export const num = (v) =>
  Number(String(v ?? '').replace(/,/g, '').replace(/₹/g, '').trim()) || 0;

export const norm = (s) => String(s ?? '').trim();

export const todayIso = () => new Date().toISOString().slice(0, 10);

export function uid(prefix = 'P') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function normalizeMonth(value) {
  const m = norm(value).toLowerCase();
  const aliases = {
    january: 'Jan', jan: 'Jan', february: 'Feb', feb: 'Feb', march: 'Mar', mar: 'Mar',
    april: 'Apr', apr: 'Apr', may: 'May', june: 'Jun', jun: 'Jun', july: 'Jul', jul: 'Jul',
    august: 'Aug', aug: 'Aug', september: 'Sep', sept: 'Sep', sep: 'Sep',
    october: 'Oct', oct: 'Oct', november: 'Nov', nov: 'Nov', december: 'Dec', dec: 'Dec',
  };
  return aliases[m] || norm(value);
}

export function normalizeStatus(value) {
  const v = norm(value).toLowerCase().replace(/\s+/g, ' ');
  if (v === 'charging completed') return 'Charging Completed';
  if (v === 'work completed but not charged') return 'Work completed but not charged';
  if (v === 'work in progress' || v === 'eork in progress') return 'Work in Progress';
  if (v === 'pending') return 'Pending';
  if (v === 'cancelled' || v === 'canceled') return 'Cancelled';
  return norm(value);
}

export function fromExcel(r) {
  return {
    id: uid('P'),
    month: normalizeMonth(r.MONTH),
    year: 2026,
    customer: norm(r['CUSTOMER NAME']),
    bde: norm(r.BDEs),
    bdm: norm(r.BDM),
    location: norm(r.LOCATION),
    capacity: num(r.CAPACITY),
    mobile: norm(r['Mobile Number']),
    type: norm(r['PROJECT TYPE']),
    cost: num(r['PROJECT COST']),
    received: num(r['RECEIVED AMT']),
    balance: num(r.BALANCE),
    status: normalizeStatus(r['PROJECT status']),
    bank: norm(r.Bank),
    discount: num(r.Discount),
    remarks: '',
    legacyBde: norm(r.BDE),
    updatedAt: '',
  };
}

export function normalizeProject(p) {
  return {
    ...p,
    id: norm(p.id) || uid('P'),
    month: normalizeMonth(p.month),
    year: num(p.year) || 2026,
    customer: norm(p.customer),
    bde: norm(p.bde),
    bdm: norm(p.bdm),
    location: norm(p.location),
    capacity: num(p.capacity),
    mobile: norm(p.mobile),
    type: norm(p.type),
    cost: num(p.cost),
    received: num(p.received),
    balance: num(p.balance),
    status: normalizeStatus(p.status),
    bank: norm(p.bank),
    discount: num(p.discount),
    remarks: norm(p.remarks),
    legacyBde: norm(p.legacyBde),
    updatedAt: norm(p.updatedAt),
  };
}

export function normalizePayment(t) {
  return {
    ...t,
    id: norm(t.id) || uid('T'),
    projectId: norm(t.projectId),
    date: norm(t.date),
    amount: num(t.amount),
    mode: norm(t.mode),
    note: norm(t.note),
    customer: norm(t.customer),
    bde: norm(t.bde),
    bdm: norm(t.bdm),
    updatedAt: norm(t.updatedAt),
  };
}

export function ageMonths(p) {
  const i = MONTHS.indexOf(p.month);
  if (i < 0) return null;
  const y = num(p.year) || 2026;
  const now = new Date();
  return Math.max(0, (now.getFullYear() - y) * 12 + now.getMonth() - i);
}

export function bucketForAge(a) {
  if (a === null) return 'Month missing';
  if (a <= 1) return '0–1 month';
  if (a <= 3) return '2–3 months';
  if (a <= 6) return '4–6 months';
  if (a <= 12) return '7–12 months';
  return 'Above 12 months';
}

export function dataSignature(ps, ts) {
  return JSON.stringify([
    ps.map((p) => [
      p.id, p.month, p.year, p.customer, p.bde, p.bdm, p.location,
      p.capacity, p.mobile, p.type, p.cost, p.received, p.balance,
      p.status, p.bank, p.discount, p.remarks,
    ]),
    ts.map((t) => [t.id, t.projectId, t.date, t.amount, t.mode, t.note]),
  ]);
}

export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  const u = URL.createObjectURL(blob);
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}

export function exportProjectsCSV(projects) {
  const cols = [
    'month', 'year', 'customer', 'bde', 'bdm', 'location', 'capacity',
    'mobile', 'type', 'cost', 'received', 'balance', 'status', 'bank', 'discount',
  ];
  const lines = [
    cols.join(','),
    ...projects.map((p) =>
      cols.map((c) => '"' + String(p[c] ?? '').replace(/"/g, '""') + '"').join(',')
    ),
  ];
  downloadBlob(
    new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }),
    'echonix-project-register.csv'
  );
}

export function exportTemplateCSV() {
  const s =
    'month,year,customer,bde,bdm,location,capacity,mobile,type,cost,received,balance,status,bank,discount\n' +
    'Jan,2026,Customer Name,BDE Name,BDM Name,Location,3,9999999999,On-grid,225000,50000,175000,Work in Progress,,0';
  downloadBlob(new Blob([s], { type: 'text/csv' }), 'echonix-project-template.csv');
}

export function buildWhatsAppText({ projects, payments, date, bde, bdm, status }) {
  const d = date || todayIso();
  const arr = projects.filter(
    (p) => (!bde || p.bde === bde) && (!bdm || p.bdm === bdm) && (!status || p.status === status)
  );
  const ids = new Set(arr.map((p) => p.id));
  const tx = payments.filter((t) => t.date === d && ids.has(t.projectId));
  const daily = tx.reduce((a, t) => a + num(t.amount), 0);
  const totalCost = arr.reduce((a, p) => a + num(p.cost), 0);
  const totalReceived = arr.reduce((a, p) => a + num(p.received), 0);
  const totalPending = arr.reduce((a, p) => a + num(p.balance), 0);

  const lines = [];
  lines.push('*ECHONIX – DAILY COLLECTION UPDATE*');
  lines.push('*Date:* ' + d);
  lines.push('*BDE:* ' + (bde || 'All BDEs') + ' | *BDM:* ' + (bdm || 'All BDMs'));
  lines.push('*Project Status:* ' + (status || 'All Statuses'));
  lines.push('');
  lines.push('*SUMMARY*');
  lines.push('Projects: ' + arr.length);
  lines.push('Total Project Value: ' + money(totalCost));
  lines.push('Total Amount Received: ' + money(totalReceived));
  lines.push('Total Payment Balance Pending: ' + money(totalPending));
  lines.push('');
  lines.push("*TODAY'S COLLECTION*");
  lines.push('Total Collected Today: *' + money(daily) + '*');
  lines.push('Collection Transactions: ' + tx.length);
  if (tx.length) {
    lines.push('');
    lines.push('*CUSTOMER-WISE COLLECTION*');
    [...tx]
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((t) => {
        const p = projects.find((x) => x.id === t.projectId);
        if (p) {
          lines.push(
            `• ${p.customer || 'Customer'} | ${p.bde || 'Unassigned'} | Collected: ${money(t.amount)} | Balance: ${money(p.balance)}`
          );
        }
      });
  } else {
    lines.push('No collection transaction entered for this date.');
  }

  const pending = arr
    .filter((p) => num(p.balance) > 0)
    .sort((a, b) => num(b.balance) - num(a.balance));
  lines.push('');
  lines.push('*PENDING PAYMENT DETAILS*');
  lines.push('Pending Projects: ' + pending.length);
  pending.forEach((p) =>
    lines.push(
      `• ${p.customer || 'Customer'} | BDE: ${p.bde || '-'} | BDM: ${p.bdm || '-'} | Status: ${p.status || '-'} | Balance: ${money(p.balance)}`
    )
  );
  lines.push('');
  lines.push('_ECHONIX Collection Control_');
  return lines.join('\n');
}

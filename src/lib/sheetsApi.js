export function validateGsUrl(url) {
  const u = String(url || '').trim();
  if (!u) return 'Please enter your Google Apps Script Web App URL.';
  if (/docs\.google\.com\/spreadsheets/i.test(u)) {
    return 'That is the Google Sheet URL. Paste the deployed Apps Script Web App URL (starts with https://script.google.com/macros/s/.../exec).';
  }
  if (!/^https?:\/\/.+/i.test(u)) return 'URL must start with https://';
  return '';
}

export async function gsGetList(scriptUrl, { token = '', apiKey = '' } = {}) {
  const sep = scriptUrl.includes('?') ? '&' : '?';
  let url = `${scriptUrl}${sep}action=list&t=${Date.now()}`;
  if (token) url += `&token=${encodeURIComponent(token)}`;
  if (apiKey) url += `&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: 'GET', cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data;
}

export async function gsPost(scriptUrl, payload, { token = '', apiKey = '' } = {}) {
  const body = { ...payload };
  if (token && !body.token) body.token = token;
  if (apiKey) body.key = apiKey;
  // text/plain avoids CORS OPTIONS preflight against Google Apps Script
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

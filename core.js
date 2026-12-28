/* Joyful Budget Planner - core: state, dates, money, i18n, icons, ui helpers */
'use strict';
const APP_VERSION = '1.0.0';
const KEY = 'jlbudget.v1';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = v => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };

/* ---------- i18n ---------- */
const LANGS = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands', pt: 'Português', tr: 'Türkçe' };
let I18N = window.I18N || {};
function t(s, vars) {
  const lang = (S && S.settings && S.settings.lang) || 'en';
  let out = (lang !== 'en' && I18N[lang] && I18N[lang][s]) || s;
  if (vars) for (const k in vars) out = out.split('{' + k + '}').join(vars[k]);
  return out;
}

/* ---------- currencies ---------- */
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'TRY', 'ILS', 'AED', 'SAR', 'QAR', 'KWD', 'EGP', 'ZAR', 'NGN', 'KES', 'GHS', 'MAD', 'INR', 'PKR', 'BDT', 'LKR', 'NPR', 'SGD', 'MYR', 'IDR', 'THB', 'PHP', 'VND', 'JPY', 'KRW', 'CNY', 'HKD', 'TWD', 'MXN', 'BRL', 'ARS', 'CLP', 'COP', 'PEN'];
function money(v, opts = {}) {
  const cur = S.settings.currency || 'USD';
  const lang = S.settings.lang || 'en';
  try {
    return new Intl.NumberFormat(lang === 'en' ? 'en-US' : lang, { style: 'currency', currency: cur, maximumFractionDigits: opts.round ? 0 : 2, minimumFractionDigits: opts.round ? 0 : 2 }).format(v || 0);
  } catch (e) { return cur + ' ' + (v || 0).toFixed(2); }
}

/* ---------- dates (local, YYYY-MM-DD) ---------- */
const pad = n => String(n).padStart(2, '0');
const ds = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ds(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 86400000);
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
function addMonths(s, n, day) {
  const d = pd(s); const want = day || d.getDate();
  const y = d.getFullYear(), m = d.getMonth() + n;
  const t2 = new Date(y, m, 1); t2.setDate(Math.min(want, dim(t2.getFullYear(), t2.getMonth())));
  return ds(t2);
}
const monthKey = s => s.slice(0, 7);
function fmtDate(s, o = { month: 'short', day: 'numeric' }) {
  const lang = (S && S.settings.lang) || 'en';
  return pd(s).toLocaleDateString(lang === 'en' ? 'en-US' : lang, o);
}
const fmtMonth = k => fmtDate(k + '-01', { month: 'long', year: 'numeric' });

/* ---------- state ---------- */
const DEFAULT_CATS = [
  { id: 'housing', name: 'Housing', icon: '🏠', group: 'needs', limit: 0 },
  { id: 'groceries', name: 'Groceries', icon: '🛒', group: 'needs', limit: 450 },
  { id: 'transport', name: 'Transport', icon: '🚗', group: 'needs', limit: 220 },
  { id: 'utilities', name: 'Utilities', icon: '💡', group: 'needs', limit: 0 },
  { id: 'health', name: 'Health', icon: '💊', group: 'needs', limit: 80 },
  { id: 'kids', name: 'Kids', icon: '🧸', group: 'needs', limit: 120 },
  { id: 'dining', name: 'Dining out', icon: '🍔', group: 'wants', limit: 180 },
  { id: 'coffee', name: 'Coffee & treats', icon: '☕', group: 'wants', limit: 60 },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', group: 'wants', limit: 150 },
  { id: 'fun', name: 'Fun & hobbies', icon: '🎟️', group: 'wants', limit: 100 },
  { id: 'subs', name: 'Subscriptions', icon: '📺', group: 'wants', limit: 0 },
  { id: 'beauty', name: 'Beauty & self care', icon: '💅', group: 'wants', limit: 60 },
  { id: 'gifts', name: 'Gifts', icon: '🎁', group: 'wants', limit: 50 },
  { id: 'pets', name: 'Pets', icon: '🐾', group: 'needs', limit: 60 },
  { id: 'savings', name: 'Savings', icon: '🐷', group: 'savings', limit: 0 },
  { id: 'debt', name: 'Debt payments', icon: '💳', group: 'savings', limit: 0 },
  { id: 'other', name: 'Other', icon: '✨', group: 'wants', limit: 0 }
];
function blankState() {
  return {
    v: 1,
    settings: { onboarded: false, currency: 'USD', lang: 'en', theme: 'blush', payFreq: 'biweekly', payAmount: 0, nextPayday: today(), people: [{ id: 'me', name: 'Me' }], pin: '', remind: true, rollover: true, name: '' },
    categories: DEFAULT_CATS.map(c => ({ ...c })),
    expenses: [], incomes: [], bills: [], envelopes: [], goals: [], debts: [], accounts: [], netHistory: [], wishlist: [],
    nospend: {}, nospendGoal: 8,
    challenges: { w52: { done: [] }, e100: { done: [] } },
    checkins: { payday: ['Pay this period\'s bills', 'Fill my envelopes', 'Move money to savings goals', 'Check my debt payment', 'Look at what is left to spend'], weekly: ['Log any missing expenses', 'Check bills due next week', 'Review my envelopes', 'Mark no-spend days'], done: {} },
    debtPlan: { method: 'snowball', extra: 50 },
    lastBackup: ''
  };
}
let S = load();
function load() {
  if (new URLSearchParams(location.search).has('demo')) return blankState();
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); return migrate(s); } } catch (e) { }
  return blankState();
}
function migrate(s) { const b = blankState(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; for (const k in b.settings) if (s.settings[k] === undefined) s.settings[k] = b.settings[k]; return s; }
const DEMO = new URLSearchParams(location.search).has('demo');
const UNDO = [];
function save(label) {
  if (DEMO) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(t('Storage is full. Download a backup in Settings.')); }
}
/* change(): snapshot for undo, mutate, save, re-render */
function change(fn, label) {
  UNDO.push(JSON.stringify(S)); if (UNDO.length > 30) UNDO.shift();
  fn(S); save(); render();
  if (label) toast(label, true);
}
function undo() {
  const s = UNDO.pop(); if (!s) return toast(t('Nothing to undo'));
  S = JSON.parse(s); save(); render(); toast(t('Undone'));
}

/* ---------- pay periods ---------- */
const STEP = { weekly: 7, biweekly: 14 };
function periodOf(dateStr) {
  const st = S.settings, f = st.payFreq, a = st.nextPayday || today();
  if (STEP[f]) {
    const k = Math.floor(diffDays(a, dateStr) / STEP[f]);
    const start = addDays(a, k * STEP[f]);
    return { start, end: addDays(start, STEP[f]) };
  }
  if (f === 'semimonthly') {
    const d = pd(dateStr), y = d.getFullYear(), m = d.getMonth();
    if (d.getDate() >= 15) return { start: ds(new Date(y, m, 15)), end: ds(new Date(y, m + 1, 1)) };
    return { start: ds(new Date(y, m, 1)), end: ds(new Date(y, m, 15)) };
  }
  // monthly on anchor day
  const day = pd(a).getDate();
  let start = addMonths(dateStr.slice(0, 8) + '01', 0, day);
  if (start > dateStr) start = addMonths(start, -1, day);
  return { start, end: addMonths(start, 1, day) };
}
function paydays(fromStr, count) {
  const out = []; let p = periodOf(fromStr);
  for (let i = 0; i < count; i++) { out.push(p.end); p = periodOf(p.end); }
  return out;
}
function curPeriod() { return periodOf(VIEW.date || today()); }

/* ---------- bills ---------- */
const BILL_FREQ = ['monthly', 'weekly', 'biweekly', 'quarterly', 'yearly', 'once'];
function billDates(b, start, end) {
  const out = []; if (!b.due) return out;
  let d = b.due, guard = 0;
  const stepFn = s => b.freq === 'weekly' ? addDays(s, 7) : b.freq === 'biweekly' ? addDays(s, 14) : b.freq === 'quarterly' ? addMonths(s, 3, pd(b.due).getDate()) : b.freq === 'yearly' ? addMonths(s, 12, pd(b.due).getDate()) : addMonths(s, 1, pd(b.due).getDate());
  if (b.freq === 'once') { if (d >= start && d < end) out.push(d); return out; }
  // walk back if anchor after start
  while (d > start && guard++ < 600) {
    const back = b.freq === 'weekly' ? addDays(d, -7) : b.freq === 'biweekly' ? addDays(d, -14) : b.freq === 'quarterly' ? addMonths(d, -3, pd(b.due).getDate()) : b.freq === 'yearly' ? addMonths(d, -12, pd(b.due).getDate()) : addMonths(d, -1, pd(b.due).getDate());
    if (back < start) break; d = back;
  }
  guard = 0;
  while (d < end && guard++ < 800) { if (d >= start) out.push(d); d = stepFn(d); }
  return out;
}
function billsIn(start, end) {
  const out = [];
  S.bills.forEach(b => billDates(b, start, end).forEach(d => out.push({ bill: b, date: d, paid: !!(b.paid && b.paid[d]) })));
  return out.sort((x, y) => x.date.localeCompare(y.date));
}
function yearlyCost(b) { const m = { weekly: 52, biweekly: 26, monthly: 12, quarterly: 4, yearly: 1, once: 0 }[b.freq] || 0; return b.amount * m; }

/* ---------- money in a range ---------- */
const inRange = (d, a, b) => d >= a && d < b;
const spentIn = (a, b, f = () => true) => S.expenses.filter(e => inRange(e.date, a, b) && f(e)).reduce((s, e) => s + (e.refund ? -e.amount : e.amount), 0);
const incomeIn = (a, b) => S.incomes.filter(e => inRange(e.date, a, b)).reduce((s, e) => s + e.amount, 0);
function goalPerPayday(g) {
  const left = Math.max(0, g.target - g.saved); if (!left) return 0;
  if (!g.date) return 0;
  const n = paydays(today(), 400).filter(p => p <= g.date).length;
  return left / Math.max(1, n);
}
function periodSummary(p = curPeriod()) {
  const pay = S.settings.payAmount || 0;
  const extra = incomeIn(p.start, p.end);
  const income = pay + extra;
  const bills = billsIn(p.start, p.end).reduce((s, x) => s + x.bill.amount, 0);
  const goals = S.goals.reduce((s, g) => s + goalPerPayday(g), 0);
  const spent = spentIn(p.start, p.end);
  const left = income - bills - goals - spent;
  const t0 = today();
  const daysLeft = t0 >= p.start && t0 < p.end ? diffDays(t0, p.end) : diffDays(p.start, p.end);
  const plan = income - bills - goals;
  return { ...p, pay, extra, income, bills, goals, spent, left, daysLeft, perDay: daysLeft > 0 ? left / daysLeft : left, plan };
}
function envelopeState(env, p = curPeriod()) {
  const spent = spentIn(p.start, p.end, e => e.env === env.id);
  let carry = 0;
  if (env.rollover && S.settings.rollover) {
    const prev = periodOf(addDays(p.start, -1));
    const prevSpent = spentIn(prev.start, prev.end, e => e.env === env.id);
    carry = Math.max(0, env.amount - prevSpent);
  }
  const total = env.amount + carry;
  return { spent, carry, total, left: total - spent };
}

/* ---------- debt simulation ---------- */
function simulateDebts(method, extra) {
  let debts = S.debts.filter(d => d.balance > 0).map(d => ({ id: d.id, name: d.name, bal: d.balance, apr: d.apr || 0, min: d.min || 0 }));
  if (!debts.length) return { months: 0, interest: 0, order: [], schedule: [] };
  const budget = debts.reduce((s, d) => s + d.min, 0) + (extra || 0);
  let month = 0, interest = 0; const order = []; const schedule = [];
  while (debts.some(d => d.bal > 0.005) && month < 600) {
    month++;
    debts.forEach(d => { if (d.bal > 0) { const i = d.bal * d.apr / 1200; interest += i; d.bal += i; } });
    let pool = budget;
    debts.forEach(d => { if (d.bal > 0) { const p = Math.min(d.min, d.bal); d.bal -= p; pool -= p; } });
    const live = debts.filter(d => d.bal > 0.005).sort((a, b) => method === 'avalanche' ? b.apr - a.apr : a.bal - b.bal);
    for (const d of live) { if (pool <= 0) break; const p = Math.min(pool, d.bal); d.bal -= p; pool -= p; }
    debts.forEach(d => { if (d.bal <= 0.005 && !order.find(o => o.id === d.id)) { d.bal = 0; order.push({ id: d.id, name: d.name, month }); } });
    schedule.push(debts.reduce((s, d) => s + d.bal, 0));
    if (budget <= 0) break;
  }
  return { months: month, interest, order, schedule };
}
const monthsToDate = m => addMonths(today().slice(0, 8) + '01', m).slice(0, 7);

/* ---------- icons ---------- */
const IC = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  income: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
  bill: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  pay: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  env: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 8l9 6 9-6"/>',
  budget: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  goal: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  debt: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  net: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.5-9 9-9 9z"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19l7-7"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  chart: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 5"/>',
  year: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 00-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 000 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 002 1.2l.4 2.6h4l.4-2.6a7 7 0 002-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
  dl: '<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>',
  up: '<path d="M12 20V8M6 13l6-6 6 6M4 4h16"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 4-6 7-6s6 2 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4.5 1.5 5 4"/>'
};
const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n] || ''}</svg>`;

/* ---------- ui helpers ---------- */
let toastTimer;
function toast(msg, withUndo) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(msg)}</span>` + (withUndo ? `<button onclick="undo()">${t('Undo')}</button>` : '');
  el.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), 4200);
}
function modal(title, body, onSave, opts = {}) {
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modalbg';
  bg.innerHTML = `<div class="modal" role="dialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2><form id="mform">${body}<div class="acts">${opts.del ? `<button type="button" class="btn danger" id="mdel">${t('Delete')}</button><span style="flex:1"></span>` : ''}<button type="button" class="btn ghost" onclick="closeModal()">${t('Cancel')}</button>${onSave ? `<button class="btn" type="submit">${esc(opts.saveLabel || t('Save'))}</button>` : ''}</div></form></div>`;
  document.body.appendChild(bg);
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
  const f = $('#mform');
  f.addEventListener('submit', e => { e.preventDefault(); const data = Object.fromEntries(new FormData(f)); $$('input[type=checkbox]', f).forEach(c => data[c.name] = c.checked); if (onSave(data, f) !== false) closeModal(); });
  if (opts.del) $('#mdel').onclick = () => { opts.del(); closeModal(); };
  const first = $('input,select', f); if (first && !opts.noFocus) setTimeout(() => first.focus(), 30);
  if (opts.after) opts.after(f);
}
function closeModal() { const m = $('#modalbg'); if (m) m.remove(); }
const fld = (label, name, val = '', type = 'text', extra = '') => `<div class="field"><label>${esc(label)}</label><input name="${name}" type="${type}" value="${esc(val)}" ${extra}></div>`;
const sel = (label, name, options, val) => `<div class="field"><label>${esc(label)}</label><select name="${name}">${options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></div>`;
const chk = (label, name, on) => `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
const catOpts = () => S.categories.map(c => [c.id, c.icon + ' ' + t(c.name)]);
const catOf = id => S.categories.find(c => c.id === id) || { name: 'Other', icon: '✨', group: 'wants' };
const personOpts = () => [...S.settings.people.map(p => [p.id, p.name]), ...(S.settings.people.length > 1 ? [['shared', t('Shared')]] : [])];
const personName = id => id === 'shared' ? t('Shared') : (S.settings.people.find(p => p.id === id) || {}).name || '';
function prog(pct, cls = '') { return `<div class="prog ${cls}"><i style="width:${clamp(pct, 0, 100).toFixed(1)}%"></i></div>`; }
const levelCls = pct => pct >= 100 ? 'bad' : pct >= 85 ? 'warn' : 'ok';

/* ---------- svg charts ---------- */
const PALETTE = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)', 'var(--c7)', 'var(--c8)'];
function donut(items, size = 170) {
  const total = items.reduce((s, i) => s + Math.max(0, i.v), 0) || 1; const r = 60, c = 2 * Math.PI * r; let off = 0;
  const segs = items.map((it, k) => { const len = Math.max(0, it.v) / total * c; const s = `<circle r="${r}" cx="80" cy="80" fill="none" stroke="${it.color || PALETTE[k % 8]}" stroke-width="22" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"/>`; off += len; return s; }).join('');
  return `<svg viewBox="0 0 160 160" width="${size}" height="${size}" role="img" aria-label="${t('Spending by category')}"><circle r="${r}" cx="80" cy="80" fill="none" stroke="var(--panel2)" stroke-width="22"/>${segs}</svg>`;
}
function bars(vals, labels, h = 150, color = 'var(--brand)') {
  const max = Math.max(1, ...vals); const w = 100 / vals.length;
  return `<svg viewBox="0 0 100 ${h / 3 + 8}" preserveAspectRatio="none" style="width:100%;height:${h}px">${vals.map((v, i) => { const bh = v / max * (h / 3 - 2); return `<rect x="${i * w + w * .18}" y="${h / 3 - bh}" width="${w * .64}" height="${bh}" rx="1.4" fill="${color}" opacity="${i === vals.length - 1 ? 1 : .55}"/>`; }).join('')}</svg><div style="display:flex;font-size:11px;color:var(--muted)">${labels.map(l => `<span style="flex:1;text-align:center">${esc(l)}</span>`).join('')}</div>`;
}
function line(vals, h = 140, color = 'var(--brand)') {
  if (vals.length < 2) vals = [vals[0] || 0, vals[0] || 0];
  const max = Math.max(...vals), min = Math.min(0, ...vals), span = (max - min) || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * 100).toFixed(2)},${(40 - (v - min) / span * 36).toFixed(2)}`);
  return `<svg viewBox="0 0 100 42" preserveAspectRatio="none" style="width:100%;height:${h}px"><polygon points="0,42 ${pts.join(' ')} 100,42" fill="${color}" opacity=".14"/><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
}

/* ---------- simple hash for code / pin ---------- */
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

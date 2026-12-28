/* Joyful Budget Planner - shell + first pages */
'use strict';
const VIEW = { page: 'home', date: null, filter: '', month: null };
const NAV = [
  ['sec', 'Plan'],
  ['home', 'Home', 'home'], ['expenses', 'Expenses', 'receipt'], ['income', 'Income', 'income'], ['bills', 'Bills & subscriptions', 'bill'],
  ['paycheck', 'Paycheck planner', 'pay'], ['envelopes', 'Cash envelopes', 'env'], ['budget', 'Monthly budget', 'budget'], ['calendar', 'Calendar', 'cal'],
  ['sec', 'Grow'],
  ['savings', 'Savings & sinking funds', 'goal'], ['challenges', 'Savings challenges', 'star'], ['debt', 'Debt payoff', 'debt'], ['networth', 'Net worth', 'net'],
  ['sec', 'Habits'],
  ['wishlist', 'Cool-off wishlist', 'heart'], ['nospend', 'No-spend days', 'leaf'], ['checkins', 'Check-ins', 'check'],
  ['sec', 'Insights'],
  ['reports', 'Reports', 'chart'], ['year', 'Year at a glance', 'year'], ['settings', 'Settings', 'gear']
];
const BOTTOM = [['home', 'Home', 'home'], ['expenses', 'Expenses', 'receipt'], ['bills', 'Bills', 'bill'], ['savings', 'Savings', 'goal'], ['more', 'More', 'menu']];
const PAGES = {};
let LOCKED = false;

function render() {
  document.documentElement.dataset.theme = S.settings.theme || 'blush';
  document.documentElement.lang = S.settings.lang || 'en';
  const root = $('#root');
  if (!unlocked()) return renderGate(root);
  if (S.settings.pin && LOCKED) return renderPin(root);
  if (!S.settings.onboarded) return renderOnboard(root);
  const scrollY = window.scrollY;
  const fn = PAGES[VIEW.page] || PAGES.home;
  const nav = NAV.map(n => n[0] === 'sec' ? `<div class="sec">${t(n[1])}</div>` : `<a href="#/${n[0]}" class="${VIEW.page === n[0] ? 'on' : ''}">${icon(n[2])}<span>${t(n[1])}</span></a>`).join('');
  root.innerHTML = `<div id="app">
   <aside class="side" id="side"><div class="brandrow"><div class="logo">$</div><div><b>${t('Budget Planner')}</b><small>${S.settings.name ? esc(S.settings.name) : t('Your money, calm and clear')}</small></div></div><nav class="nav">${nav}</nav></aside>
   <main id="main">${DEMO && !location.search.includes("shot") ? `<div class="insight" style="background:var(--brandSoft);color:var(--brand)"><b>${t('Live demo')}</b> · ${t('Sample numbers. Changes are not saved.')}</div>` : ''}${fn()}</main></div>
   <nav class="bottom">${BOTTOM.map(b => `<a href="${b[0] === 'more' ? 'javascript:openMenu()' : '#/' + b[0]}" class="${VIEW.page === b[0] ? 'on' : ''}">${icon(b[2])}<span>${t(b[1])}</span></a>`).join('')}</nav>
   <button class="fab" onclick="addExpense()" aria-label="${t('Add expense')}">${icon('plus')}</button>`;
  if (PAGES[VIEW.page + '_after']) PAGES[VIEW.page + '_after']();
  window.scrollTo(0, scrollY);
}
function openMenu() { $('#side').classList.toggle('open'); }
document.addEventListener('click', e => { const s = $('#side'); if (s && s.classList.contains('open') && e.target.closest('.nav a')) s.classList.remove('open'); });
function route() { const p = (location.hash || '#/home').slice(2).split('?')[0]; VIEW.page = PAGES[p] ? p : 'home'; render(); }
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

function topbar(title, sub, right = '') {
  return `<div class="top"><div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="grow"></div>${right}<button class="ibtn" title="${t('Undo')}" onclick="undo()">${icon('undo')}</button></div>`;
}
function periodNav() {
  const p = curPeriod();
  return `<div class="period"><button onclick="shiftPeriod(-1)" aria-label="${t('Previous period')}">${icon('left')}</button><span>${fmtDate(p.start)} – ${fmtDate(addDays(p.end, -1))}</span><button onclick="shiftPeriod(1)" aria-label="${t('Next period')}">${icon('right')}</button></div>`;
}
function shiftPeriod(dir) { const p = curPeriod(); VIEW.date = dir < 0 ? addDays(p.start, -1) : p.end; if (VIEW.date >= periodOf(today()).start && VIEW.date < periodOf(today()).end) VIEW.date = null; render(); }
function monthNav() {
  const m = VIEW.month || today().slice(0, 7);
  return `<div class="period"><button onclick="shiftMonth(-1)" aria-label="${t('Previous month')}">${icon('left')}</button><span>${fmtMonth(m)}</span><button onclick="shiftMonth(1)" aria-label="${t('Next month')}">${icon('right')}</button></div>`;
}
function shiftMonth(d) { VIEW.month = addMonths((VIEW.month || today().slice(0, 7)) + '-01', d).slice(0, 7); render(); }
const curMonth = () => VIEW.month || today().slice(0, 7);
const monthRange = m => [m + '-01', addMonths(m + '-01', 1)];

/* ---------- HOME ---------- */
PAGES.home = () => {
  const s = periodSummary(), t0 = today();
  const used = s.plan > 0 ? (s.spent / s.plan) * 100 : 0;
  const upcoming = billsIn(t0, addDays(t0, 21)).filter(b => !b.paid).slice(0, 5);
  const recent = [...S.expenses].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0)).slice(0, 6);
  const soon = billsIn(t0, addDays(t0, 2)).filter(b => !b.paid);
  const goalsTot = S.goals.reduce((a, g) => a + g.saved, 0);
  const debtTot = S.debts.reduce((a, d) => a + d.balance, 0);
  const hello = S.settings.name ? t('Hi {name}', { name: esc(S.settings.name) }) : t('Hi there');
  return topbar(hello, t('Here is your money at a glance'), periodNav()) +
    (soon.length ? `<div class="insight" style="background:var(--warnSoft)">${icon('bell', '')} <b>${t('Due soon')}:</b> ${soon.map(b => esc(b.bill.name) + ' ' + money(b.bill.amount) + ' (' + fmtDate(b.date) + ')').join(', ')}</div>` : '') +
    `<div class="grid homehead" style="margin-bottom:16px">
      <div class="card hero"><div class="lbl">${t('Safe to spend until payday')}</div><div class="big">${money(s.left)}</div>
        <div class="meta"><span>${t('{n} days left', { n: s.daysLeft })}</span><span>${t('{x} per day', { x: money(s.perDay) })}</span><span>${t('Next payday')}: ${fmtDate(s.end)}</span></div>
        <div class="bar"><i style="width:${clamp(100 - used, 0, 100)}%"></i></div></div>
      <div class="card"><h3>${t('Can I afford it?')}</h3><div class="ask"><div class="field" style="margin:0;flex:1"><input id="askv" inputmode="decimal" placeholder="${t('Amount, e.g. 40')}"></div><button class="btn" onclick="askAfford()">${t('Ask')}</button></div><div class="quick">${[25, 60, 150].map(v => `<button onclick="$('#askv').value=${v};askAfford()">${money(v, { round: 1 })}</button>`).join('')}</div><div id="askans"></div></div>
    </div>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="card stat"><div class="lbl">${t('Income this period')}</div><div class="val">${money(s.income)}</div><div class="hint">${t('Pay')} ${money(s.pay)} + ${t('extra')} ${money(s.extra)}</div></div>
      <div class="card stat"><div class="lbl">${t('Bills this period')}</div><div class="val">${money(s.bills)}</div><div class="hint">${billsIn(s.start, s.end).length} ${t('bills')}</div></div>
      <div class="card stat"><div class="lbl">${t('Spent so far')}</div><div class="val">${money(s.spent)}</div><div class="hint">${S.expenses.filter(e => inRange(e.date, s.start, s.end)).length} ${t('expenses')}</div></div>
      <div class="card stat"><div class="lbl">${t('Set aside for goals')}</div><div class="val">${money(s.goals)}</div><div class="hint">${t('Saved')} ${money(goalsTot, { round: 1 })} · ${t('Debt')} ${money(debtTot, { round: 1 })}</div></div>
    </div>
    <div class="grid g2">
      <div class="card"><h3>${t('Coming up')}<span class="grow"></span><a href="#/bills" class="pill brand">${t('All bills')}</a></h3><div class="list">${upcoming.length ? upcoming.map(billRow).join('') : `<div class="empty">${t('No bills in the next 3 weeks')}</div>`}</div></div>
      <div class="card"><h3>${t('Latest expenses')}<span class="grow"></span><a href="#/expenses" class="pill brand">${t('See all')}</a></h3><div class="list">${recent.length ? recent.map(expRow).join('') : `<div class="empty">${t('Tap + to log your first expense')}</div>`}</div></div>
    </div>
    <div class="grid g3" style="margin-top:16px">${envMini()}${goalMini()}${debtMini()}</div>`;
};
function envMini() {
  if (!S.envelopes.length) return `<div class="card"><h3>${t('Cash envelopes')}</h3><div class="empty">${t('Make envelopes for groceries, fun money and more')}</div></div>`;
  return `<div class="card"><h3>${t('Cash envelopes')}</h3>${S.envelopes.slice(0, 4).map(e => { const st = envelopeState(e); const pct = st.total ? st.spent / st.total * 100 : 0; return `<div style="margin-bottom:10px"><div style="display:flex;font-size:13.5px;margin-bottom:4px"><b>${esc(e.icon || '✉️')} ${esc(e.name)}</b><span style="flex:1"></span>${money(st.left)} ${t('left')}</div>${prog(pct, levelCls(pct))}</div>`; }).join('')}</div>`;
}
function goalMini() {
  if (!S.goals.length) return `<div class="card"><h3>${t('Savings goals')}</h3><div class="empty">${t('Add a goal like an emergency fund or a trip')}</div></div>`;
  return `<div class="card"><h3>${t('Savings goals')}</h3>${S.goals.slice(0, 4).map(g => { const pct = g.target ? g.saved / g.target * 100 : 0; return `<div style="margin-bottom:10px"><div style="display:flex;font-size:13.5px;margin-bottom:4px"><b>${esc(g.icon || '🎯')} ${esc(g.name)}</b><span style="flex:1"></span>${pct.toFixed(0)}%</div>${prog(pct, 'ok')}</div>`; }).join('')}</div>`;
}
function debtMini() {
  const sim = simulateDebts(S.debtPlan.method, S.debtPlan.extra);
  if (!S.debts.length) return `<div class="card"><h3>${t('Debt-free date')}</h3><div class="empty">${t('Add your debts to see your debt-free date')}</div></div>`;
  return `<div class="card"><h3>${t('Debt-free date')}</h3><div class="stat"><div class="val">${fmtMonth(monthsToDate(sim.months))}</div><div class="hint">${t('{n} months with the {m} method', { n: sim.months, m: t(S.debtPlan.method) })}</div></div><div style="margin-top:12px">${line(sim.schedule.filter((_, i) => i % Math.max(1, Math.floor(sim.schedule.length / 24)) === 0), 70)}</div></div>`;
}
function askAfford() {
  const v = num($('#askv').value); const s = periodSummary(); const el = $('#askans'); if (!v) { el.innerHTML = ''; return; }
  const after = s.left - v; const perDay = s.daysLeft > 0 ? after / s.daysLeft : after;
  el.innerHTML = after >= 0
    ? `<div class="ans" style="background:var(--okSoft);color:var(--ok)"><b>${t('Yes, {x} fits.', { x: money(v) })}</b> ${t('You would still have {l} until payday, about {d} a day.', { l: money(after), d: money(perDay) })}</div>`
    : `<div class="ans" style="background:var(--badSoft);color:var(--bad)"><b>${t('Not this period.')}</b> ${t('It would put you {x} over. Try the cool-off wishlist, or wait until {p}.', { x: money(-after), p: fmtDate(s.end) })}</div>`;
}

/* ---------- EXPENSES ---------- */
function expRow(e) {
  const c = catOf(e.cat); const who = S.settings.people.length > 1 && e.person ? ' · ' + esc(personName(e.person)) : '';
  const env = e.env ? (S.envelopes.find(x => x.id === e.env) || {}).name : '';
  return `<div class="row"><div class="ic">${c.icon}</div><div class="tx"><b>${esc(e.note || t(c.name))}</b><small>${fmtDate(e.date)} · ${esc(t(c.name))}${env ? ' · ✉️ ' + esc(env) : ''}${who}${e.refund ? ' · ' + t('Refund') : ''}</small></div><div class="amt ${e.refund ? 'pos' : 'neg'}">${e.refund ? '+' : '−'}${money(e.amount)}</div><button class="ibtn" onclick="addExpense('${e.id}')" aria-label="${t('Edit')}">${icon('edit')}</button></div>`;
}
function addExpense(id, preset = {}) {
  const e = S.expenses.find(x => x.id === id) || { date: today(), amount: '', cat: 'groceries', note: '', person: 'me', env: '', refund: false, ...preset };
  const envOpts = [['', t('No envelope')], ...S.envelopes.map(x => [x.id, (x.icon || '✉️') + ' ' + x.name])];
  modal(id ? t('Edit expense') : t('Add expense'),
    fld(t('Amount'), 'amount', e.amount, 'number', 'step="0.01" min="0" inputmode="decimal" required') +
    fld(t('What was it?'), 'note', e.note, 'text', `placeholder="${t('e.g. Weekly groceries')}"`) +
    `<div class="frow">${sel(t('Category'), 'cat', catOpts(), e.cat)}${fld(t('Date'), 'date', e.date, 'date', 'required')}</div>` +
    `<div class="frow">${sel(t('Envelope'), 'env', envOpts, e.env)}${S.settings.people.length > 1 ? sel(t('Who paid'), 'person', personOpts(), e.person) : '<div></div>'}</div>` +
    chk(t('This is a refund (money back)'), 'refund', e.refund) +
    (id ? '' : `<details style="margin-bottom:10px"><summary style="cursor:pointer;font-size:13px;color:var(--muted)">${t('Split this receipt into 2 categories')}</summary><div class="frow" style="margin-top:8px">${sel(t('Second category'), 'cat2', [['', '—'], ...catOpts()], '')}${fld(t('Amount for second category'), 'amt2', '', 'number', 'step="0.01" min="0"')}</div></details>`),
    d => {
      const amount = num(d.amount); if (!amount) { toast(t('Please enter an amount')); return false; }
      const a2 = num(d.amt2);
      change(st => {
        const base = { date: d.date || today(), cat: d.cat, note: d.note.trim(), person: d.person || 'me', env: d.env || '', refund: !!d.refund };
        if (id) Object.assign(st.expenses.find(x => x.id === id), base, { amount });
        else {
          st.expenses.push({ id: uid(), ts: Date.now(), ...base, amount: a2 && d.cat2 ? Math.max(0, amount - a2) : amount });
          if (a2 && d.cat2) st.expenses.push({ id: uid(), ts: Date.now(), ...base, cat: d.cat2, env: '', amount: a2 });
          if (st.nospend[base.date] && !base.refund) delete st.nospend[base.date];
        }
      }, id ? t('Expense updated') : t('Expense added'));
    },
    { del: id ? () => change(st => { st.expenses = st.expenses.filter(x => x.id !== id); }, t('Expense deleted')) : null });
}
PAGES.expenses = () => {
  const s = curPeriod(); const q = (VIEW.filter || '').toLowerCase();
  const list = S.expenses.filter(e => inRange(e.date, s.start, s.end)).filter(e => !q || (e.note + ' ' + t(catOf(e.cat).name)).toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const total = list.reduce((a, e) => a + (e.refund ? -e.amount : e.amount), 0);
  const byCat = {}; list.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + (e.refund ? -e.amount : e.amount));
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return topbar(t('Expenses'), t('Every purchase in its category'), periodNav()) +
    `<div class="grid g2"><div class="card"><h3>${t('This period')}<span class="grow"></span><b>${money(total)}</b></h3>
      <div class="field"><input placeholder="${t('Search expenses')}" value="${esc(VIEW.filter)}" oninput="VIEW.filter=this.value;clearTimeout(window._sf);window._sf=setTimeout(render,250)"></div>
      <div class="list">${list.length ? list.map(expRow).join('') : `<div class="empty">${t('No expenses in this period yet')}</div>`}</div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="addExpense()">${icon('plus')} ${t('Add expense')}</button><button class="btn ghost" onclick="importCSV()">${icon('up')} ${t('Import bank CSV')}</button></div></div>
     <div class="card"><h3>${t('Top categories')}</h3>${top.length ? `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut(top.map(([k, v]) => ({ v })))}<div class="legend" style="flex:1;min-width:160px">${top.map(([k, v], i) => `<span><i style="background:${PALETTE[i]}"></i>${catOf(k).icon} ${esc(t(catOf(k).name))}<b>${money(v)}</b></span>`).join('')}</div></div>` : `<div class="empty">${t('Your categories will show here')}</div>`}</div></div>`;
};

/* ---------- INCOME ---------- */
PAGES.income = () => {
  const s = curPeriod(); const list = S.incomes.filter(e => inRange(e.date, s.start, s.end)).sort((a, b) => b.date.localeCompare(a.date));
  const sum = periodSummary();
  return topbar(t('Income'), t('Your pay plus any extra money'), periodNav()) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card stat"><div class="lbl">${t('Regular pay')}</div><div class="val">${money(sum.pay)}</div><div class="hint">${t(S.settings.payFreq)} · <a href="#/settings">${t('change')}</a></div></div><div class="card stat"><div class="lbl">${t('Extra income')}</div><div class="val">${money(sum.extra)}</div></div><div class="card stat"><div class="lbl">${t('Total this period')}</div><div class="val">${money(sum.income)}</div></div></div>
     <div class="card"><h3>${t('Extra income this period')}<span class="grow"></span><button class="btn sm" onclick="addIncome()">${icon('plus')} ${t('Add income')}</button></h3><div class="list">${list.length ? list.map(i => `<div class="row"><div class="ic">💵</div><div class="tx"><b>${esc(i.source || t('Income'))}</b><small>${fmtDate(i.date)}${S.settings.people.length > 1 ? ' · ' + esc(personName(i.person)) : ''}</small></div><div class="amt pos">+${money(i.amount)}</div><button class="ibtn" onclick="addIncome('${i.id}')">${icon('edit')}</button></div>`).join('') : `<div class="empty">${t('Side jobs, gifts, tax refunds and bonuses go here')}</div>`}</div></div>`;
};
function addIncome(id) {
  const e = S.incomes.find(x => x.id === id) || { date: today(), amount: '', source: '', person: 'me' };
  modal(id ? t('Edit income') : t('Add income'), fld(t('Amount'), 'amount', e.amount, 'number', 'step="0.01" min="0" required') + fld(t('Source'), 'source', e.source, 'text', `placeholder="${t('e.g. Side job, bonus')}"`) + `<div class="frow">${fld(t('Date'), 'date', e.date, 'date')}${S.settings.people.length > 1 ? sel(t('Who'), 'person', personOpts(), e.person) : '<div></div>'}</div>`,
    d => change(st => { const v = { amount: num(d.amount), source: d.source.trim(), date: d.date || today(), person: d.person || 'me' }; if (id) Object.assign(st.incomes.find(x => x.id === id), v); else st.incomes.push({ id: uid(), ...v }); }, t('Income saved')),
    { del: id ? () => change(st => { st.incomes = st.incomes.filter(x => x.id !== id); }, t('Income deleted')) : null });
}

/* ---------- BILLS ---------- */
function billRow(x) {
  const b = x.bill, c = catOf(b.cat); const late = !x.paid && x.date < today();
  return `<div class="row"><div class="ic">${b.sub ? '📺' : c.icon}</div><div class="tx"><b>${esc(b.name)}</b><small>${fmtDate(x.date)} · ${t(b.freq)}${b.autopay ? ' · ' + t('autopay') : ''}</small></div>${x.paid ? `<span class="pill ok">${t('Paid')}</span>` : late ? `<span class="pill bad">${t('Late')}</span>` : ''}<div class="amt">${money(b.amount)}</div><button class="ibtn" title="${x.paid ? t('Mark unpaid') : t('Mark paid')}" onclick="togglePaid('${b.id}','${x.date}')">${icon('check')}</button></div>`;
}
function togglePaid(id, d) { change(st => { const b = st.bills.find(x => x.id === id); b.paid = b.paid || {}; if (b.paid[d]) delete b.paid[d]; else b.paid[d] = true; }); }
PAGES.bills = () => {
  const p = curPeriod(); const list = billsIn(p.start, p.end); const total = list.reduce((a, x) => a + x.bill.amount, 0); const paid = list.filter(x => x.paid).reduce((a, x) => a + x.bill.amount, 0);
  const subs = S.bills.filter(b => b.sub); const subYear = subs.reduce((a, b) => a + yearlyCost(b), 0);
  return topbar(t('Bills & subscriptions'), t('Every bill with its due date'), periodNav()) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card stat"><div class="lbl">${t('Due this period')}</div><div class="val">${money(total)}</div>${prog(total ? paid / total * 100 : 0, 'ok')}<div class="hint" style="margin-top:6px">${money(paid)} ${t('paid')}</div></div><div class="card stat"><div class="lbl">${t('All bills per month')}</div><div class="val">${money(S.bills.reduce((a, b) => a + yearlyCost(b), 0) / 12)}</div></div><div class="card stat"><div class="lbl">${t('Subscriptions per year')}</div><div class="val">${money(subYear)}</div><div class="hint">${subs.length} ${t('subscriptions')}</div></div></div>
     <div class="grid g2"><div class="card"><h3>${t('This period')}<span class="grow"></span><button class="btn sm" onclick="addBill()">${icon('plus')} ${t('Add bill')}</button></h3><div class="list">${list.length ? list.map(billRow).join('') : `<div class="empty">${t('No bills in this period')}</div>`}</div></div>
     <div class="card"><h3>${t('All bills')}</h3><div class="list">${S.bills.length ? [...S.bills].sort((a, b) => b.amount - a.amount).map(b => `<div class="row"><div class="ic">${b.sub ? '📺' : catOf(b.cat).icon}</div><div class="tx"><b>${esc(b.name)}</b><small>${t(b.freq)} · ${money(yearlyCost(b))} ${t('a year')}</small></div><div class="amt">${money(b.amount)}</div><button class="ibtn" onclick="addBill('${b.id}')">${icon('edit')}</button></div>`).join('') : `<div class="empty">${t('Add rent, phone, streaming and yearly bills')}</div>`}</div></div></div>`;
};
function addBill(id) {
  const b = S.bills.find(x => x.id === id) || { name: '', amount: '', freq: 'monthly', due: today(), cat: 'utilities', autopay: false, sub: false };
  modal(id ? t('Edit bill') : t('Add bill'), fld(t('Name'), 'name', b.name, 'text', `required placeholder="${t('e.g. Rent, Netflix, Phone')}"`) + `<div class="frow">${fld(t('Amount'), 'amount', b.amount, 'number', 'step="0.01" min="0" required')}${sel(t('How often'), 'freq', BILL_FREQ.map(f => [f, t(f)]), b.freq)}</div><div class="frow">${fld(t('Next due date'), 'due', b.due, 'date', 'required')}${sel(t('Category'), 'cat', catOpts(), b.cat)}</div>` + chk(t('Paid automatically (autopay)'), 'autopay', b.autopay) + chk(t('This is a subscription'), 'sub', b.sub),
    d => change(st => { const v = { name: d.name.trim(), amount: num(d.amount), freq: d.freq, due: d.due, cat: d.cat, autopay: !!d.autopay, sub: !!d.sub }; if (id) Object.assign(st.bills.find(x => x.id === id), v); else st.bills.push({ id: uid(), paid: {}, ...v }); }, t('Bill saved')),
    { del: id ? () => change(st => { st.bills = st.bills.filter(x => x.id !== id); }, t('Bill deleted')) : null });
}

/* ---------- PAYCHECK PLANNER ---------- */
PAGES.paycheck = () => {
  const start = periodOf(today()); let p = start; const cards = [];
  for (let i = 0; i < 6; i++) {
    const bl = billsIn(p.start, p.end); const bills = bl.reduce((a, x) => a + x.bill.amount, 0);
    const goals = S.goals.reduce((a, g) => a + goalPerPayday(g), 0); const env = S.envelopes.reduce((a, e) => a + e.amount, 0);
    const inc = (S.settings.payAmount || 0) + incomeIn(p.start, p.end); const left = inc - bills - goals - env;
    cards.push(`<div class="card"><h3>${i === 0 ? t('This paycheck') : fmtDate(p.start, { weekday: 'short', month: 'short', day: 'numeric' })}<span class="grow"></span><span class="pill ${left >= 0 ? 'ok' : 'bad'}">${money(left)} ${t('free')}</span></h3>
      <table class="t"><tr><td>${t('Expected income')}</td><td style="text-align:right"><b>${money(inc)}</b></td></tr><tr><td>${t('Bills')} (${bl.length})</td><td style="text-align:right">−${money(bills)}</td></tr><tr><td>${t('Envelopes')}</td><td style="text-align:right">−${money(env)}</td></tr><tr><td>${t('Savings goals')}</td><td style="text-align:right">−${money(goals)}</td></tr></table>
      <div class="chips" style="margin-top:10px">${bl.map(x => `<span class="pill">${esc(x.bill.name)} ${money(x.bill.amount, { round: 1 })}</span>`).join('') || `<span class="pill">${t('No bills')}</span>`}</div></div>`);
    p = periodOf(p.end);
  }
  return topbar(t('Paycheck planner'), t('Your next 6 paydays, each with its bills')) + `<div class="grid g3 big">${cards.join('')}</div>`;
};

/* ---------- ENVELOPES ---------- */
PAGES.envelopes = () => {
  const list = S.envelopes.map(e => { const st = envelopeState(e); const pct = st.total ? st.spent / st.total * 100 : 0; return `<div class="card"><h3><span style="font-size:22px">${esc(e.icon || '✉️')}</span>${esc(e.name)}<span class="grow"></span><button class="ibtn" onclick="addEnvelope('${e.id}')">${icon('edit')}</button></h3><div class="stat"><div class="val">${money(st.left)}</div><div class="hint">${t('left of {x}', { x: money(st.total) })}${st.carry ? ' · ' + t('{x} rolled over', { x: money(st.carry) }) : ''}</div></div><div style="margin:10px 0">${prog(pct, levelCls(pct))}</div><button class="btn sm ghost" onclick="addExpense(null,{env:'${e.id}',cat:'${e.cat || 'other'}'})">${icon('plus')} ${t('Spend from this envelope')}</button></div>`; });
  const tot = S.envelopes.reduce((a, e) => a + e.amount, 0);
  return topbar(t('Cash envelopes'), t('Digital cash stuffing, without the paper'), periodNav()) +
    `<div class="card" style="margin-bottom:16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div class="stat"><div class="lbl">${t('Stuffed each payday')}</div><div class="val">${money(tot)}</div></div><span class="grow" style="flex:1"></span>${chk(t('Roll leftovers to the next period'), 'roll', S.settings.rollover).replace('<input', '<input onchange="change(s=>s.settings.rollover=this.checked)"')}<button class="btn" onclick="addEnvelope()">${icon('plus')} ${t('New envelope')}</button></div>
     <div class="grid g3 big">${list.join('') || `<div class="card empty">${t('Create envelopes like Groceries, Gas or Fun money')}</div>`}</div>`;
};
function addEnvelope(id) {
  const e = S.envelopes.find(x => x.id === id) || { name: '', amount: '', icon: '✉️', cat: 'groceries', rollover: true };
  modal(id ? t('Edit envelope') : t('New envelope'), `<div class="frow">${fld(t('Name'), 'name', e.name, 'text', 'required')}${fld(t('Emoji'), 'icon', e.icon, 'text', 'maxlength="4"')}</div><div class="frow">${fld(t('Amount each payday'), 'amount', e.amount, 'number', 'step="0.01" min="0" required')}${sel(t('Category'), 'cat', catOpts(), e.cat)}</div>` + chk(t('Roll leftovers over'), 'rollover', e.rollover),
    d => change(st => { const v = { name: d.name.trim(), amount: num(d.amount), icon: d.icon || '✉️', cat: d.cat, rollover: !!d.rollover }; if (id) Object.assign(st.envelopes.find(x => x.id === id), v); else st.envelopes.push({ id: uid(), ...v }); }, t('Envelope saved')),
    { del: id ? () => change(st => { st.envelopes = st.envelopes.filter(x => x.id !== id); }, t('Envelope deleted')) : null });
}

/* ---------- MONTHLY BUDGET ---------- */
function monthlyIncome(m) {
  const [a, b] = monthRange(m); let pay = 0; let p = periodOf(a);
  while (p.end <= b) { if (p.end >= a) pay += S.settings.payAmount || 0; p = periodOf(p.end); }
  return pay + incomeIn(a, b);
}
PAGES.budget = () => {
  const m = curMonth(); const [a, b] = monthRange(m); const inc = monthlyIncome(m);
  const billsByCat = {}; billsIn(a, b).forEach(x => billsByCat[x.bill.cat] = (billsByCat[x.bill.cat] || 0) + x.bill.amount);
  const rows = S.categories.map(c => { const spent = spentIn(a, b, e => e.cat === c.id) + (billsByCat[c.id] || 0); return { c, spent }; });
  const grp = { needs: 0, wants: 0, savings: 0 }; rows.forEach(r => grp[r.c.group] += r.spent); grp.savings += S.goals.reduce((s, g) => s + goalPerPayday(g), 0) * 2;
  const tgt = { needs: inc * .5, wants: inc * .3, savings: inc * .2 };
  const totLimit = rows.reduce((s, r) => s + (r.c.limit || 0), 0);
  return topbar(t('Monthly budget'), t('A limit per category and your 50/30/20 split'), monthNav()) +
    `<div class="grid g3" style="margin-bottom:16px">${['needs', 'wants', 'savings'].map((g, i) => { const pct = tgt[g] ? grp[g] / tgt[g] * 100 : 0; return `<div class="card stat"><div class="lbl">${[t('Needs 50%'), t('Wants 30%'), t('Savings & debt 20%')][i]}</div><div class="val">${money(grp[g], { round: 1 })}</div><div class="hint">${t('target')} ${money(tgt[g], { round: 1 })}</div><div style="margin-top:8px">${prog(pct, g === 'savings' ? 'ok' : levelCls(pct))}</div></div>`; }).join('')}</div>
     <div class="card"><h3>${t('Category limits')}<span class="grow"></span><small>${t('Income')} ${money(inc)} · ${t('Limits')} ${money(totLimit)}</small><button class="btn sm ghost" onclick="addCategory()">${icon('plus')} ${t('Category')}</button></h3>
     <div class="tablewrap"><table class="t"><tr><th>${t('Category')}</th><th>${t('Spent')}</th><th>${t('Limit')}</th><th style="width:34%">${t('Progress')}</th><th></th></tr>${rows.map(r => { const pct = r.c.limit ? r.spent / r.c.limit * 100 : 0; return `<tr><td>${r.c.icon} ${esc(t(r.c.name))}</td><td>${money(r.spent)}</td><td>${r.c.limit ? money(r.c.limit) : '<span style="color:var(--muted)">—</span>'}</td><td>${r.c.limit ? prog(pct, levelCls(pct)) : ''}</td><td><button class="ibtn" onclick="addCategory('${r.c.id}')">${icon('edit')}</button></td></tr>`; }).join('')}</table></div></div>`;
};
function addCategory(id) {
  const c = S.categories.find(x => x.id === id) || { name: '', icon: '✨', group: 'wants', limit: 0 };
  modal(id ? t('Edit category') : t('New category'), `<div class="frow">${fld(t('Name'), 'name', id ? t(c.name) : '', 'text', 'required')}${fld(t('Emoji'), 'icon', c.icon, 'text', 'maxlength="4"')}</div><div class="frow">${fld(t('Monthly limit'), 'limit', c.limit || '', 'number', 'step="1" min="0"')}${sel(t('Type'), 'group', [['needs', t('Need')], ['wants', t('Want')], ['savings', t('Savings & debt')]], c.group)}</div>`,
    d => change(st => { const v = { name: d.name.trim(), icon: d.icon || '✨', group: d.group, limit: num(d.limit) }; if (id) Object.assign(st.categories.find(x => x.id === id), v); else st.categories.push({ id: uid(), ...v }); }, t('Category saved')),
    { del: id && !S.expenses.some(e => e.cat === id) ? () => change(st => { st.categories = st.categories.filter(x => x.id !== id); }, t('Category deleted')) : null });
}

/* ---------- CALENDAR ---------- */
PAGES.calendar = () => {
  const m = curMonth(); const first = pd(m + '-01'); const startDow = (first.getDay() + 6) % 7; const days = dim(first.getFullYear(), first.getMonth());
  const [a, b] = monthRange(m); const bills = billsIn(a, b); const pays = paydays(addDays(a, -40), 12).filter(p => p >= a && p < b);
  const spendBy = {}; S.expenses.filter(e => inRange(e.date, a, b)).forEach(e => spendBy[e.date] = (spendBy[e.date] || 0) + e.amount);
  const dows = [1, 2, 3, 4, 5, 6, 0].map(d => fmtDate(ds(new Date(2024, 0, 7 + d)), { weekday: 'short' }));
  let cells = dows.map(d => `<div class="dh">${d}</div>`).join('');
  for (let i = 0; i < startDow; i++) cells += `<div class="d out"></div>`;
  for (let d = 1; d <= days; d++) {
    const key = m + '-' + pad(d);
    const ev = [...pays.filter(p => p === key).map(() => `<span class="ev pay">💵 ${t('Payday')}</span>`), ...bills.filter(x => x.date === key).map(x => `<span class="ev bill">${esc(x.bill.name)}</span>`)].join('');
    cells += `<div class="d ${key === today() ? 'today' : ''} ${S.nospend[key] ? 'ns' : ''}" onclick="addExpense(null,{date:'${key}'})"><span class="n">${d}</span>${spendBy[key] ? `<small style="float:right;color:var(--muted)">${money(spendBy[key], { round: 1 })}</small>` : ''}${ev}</div>`;
  }
  return topbar(t('Calendar'), t('Paydays and due dates by month'), monthNav()) + `<div class="card"><div class="cal">${cells}</div><div class="chips" style="margin-top:12px"><span class="ev pay pill">💵 ${t('Payday')}</span><span class="ev bill pill">${t('Bill due')}</span><span class="pill ok">${t('No-spend day')}</span></div></div>`;
};

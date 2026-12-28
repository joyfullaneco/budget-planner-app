/* Joyful Budget Planner - more pages, setup, data tools */
'use strict';

/* ---------- SAVINGS & SINKING FUNDS ---------- */
PAGES.savings = () => {
  const tot = S.goals.reduce((a, g) => a + g.saved, 0), tgt = S.goals.reduce((a, g) => a + g.target, 0);
  const cards = S.goals.map(g => {
    const pct = g.target ? g.saved / g.target * 100 : 0; const per = goalPerPayday(g);
    return `<div class="card"><h3><span style="font-size:22px">${esc(g.icon || '🎯')}</span>${esc(g.name)}<span class="grow"></span>${g.sink ? `<span class="pill">${t('Sinking fund')}</span>` : ''}<button class="ibtn" onclick="addGoal('${g.id}')">${icon('edit')}</button></h3>
    <div class="stat"><div class="val">${money(g.saved)} <span style="font-size:14px;color:var(--muted);font-weight:600">/ ${money(g.target)}</span></div><div class="hint">${g.date ? t('by {d}', { d: fmtDate(g.date, { month: 'short', year: 'numeric' }) }) + ' · ' : ''}${per ? t('{x} each payday', { x: money(per) }) : pct >= 100 ? t('Goal reached!') : ''}</div></div>
    <div style="margin:10px 0">${prog(pct, 'ok')}</div><div style="display:flex;gap:6px"><button class="btn sm" onclick="addToGoal('${g.id}',1)">${icon('plus')} ${t('Add money')}</button><button class="btn sm ghost" onclick="addToGoal('${g.id}',-1)">${t('Take out')}</button></div></div>`;
  });
  return topbar(t('Savings & sinking funds'), t('Every goal with its date and what to set aside')) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card stat"><div class="lbl">${t('Total saved')}</div><div class="val">${money(tot)}</div></div><div class="card stat"><div class="lbl">${t('Total targets')}</div><div class="val">${money(tgt)}</div>${prog(tgt ? tot / tgt * 100 : 0, 'ok')}</div><div class="card stat"><div class="lbl">${t('Set aside each payday')}</div><div class="val">${money(S.goals.reduce((a, g) => a + goalPerPayday(g), 0))}</div></div></div>
    <div style="margin-bottom:14px"><button class="btn" onclick="addGoal()">${icon('plus')} ${t('New goal')}</button> <a class="btn ghost" href="#/challenges">${icon('star')} ${t('Savings challenges')}</a></div><div class="grid g3 big">${cards.join('') || `<div class="card empty">${t('Emergency fund, holidays, car repairs, a trip...')}</div>`}</div>`;
};
function addGoal(id) {
  const g = S.goals.find(x => x.id === id) || { name: '', target: '', saved: 0, date: '', icon: '🎯', sink: false };
  modal(id ? t('Edit goal') : t('New goal'), `<div class="frow">${fld(t('Name'), 'name', g.name, 'text', 'required')}${fld(t('Emoji'), 'icon', g.icon, 'text', 'maxlength="4"')}</div><div class="frow">${fld(t('Target'), 'target', g.target, 'number', 'step="0.01" min="0" required')}${fld(t('Saved so far'), 'saved', g.saved, 'number', 'step="0.01" min="0"')}</div>${fld(t('Target date'), 'date', g.date, 'date')}` + chk(t('Sinking fund (a planned yearly cost)'), 'sink', g.sink),
    d => change(st => { const v = { name: d.name.trim(), target: num(d.target), saved: num(d.saved), date: d.date, icon: d.icon || '🎯', sink: !!d.sink }; if (id) Object.assign(st.goals.find(x => x.id === id), v); else st.goals.push({ id: uid(), log: [], ...v }); }, t('Goal saved')),
    { del: id ? () => change(st => { st.goals = st.goals.filter(x => x.id !== id); }, t('Goal deleted')) : null });
}
function addToGoal(id, sign) {
  const g = S.goals.find(x => x.id === id);
  modal(sign > 0 ? t('Add money to {g}', { g: g.name }) : t('Take money from {g}', { g: g.name }), fld(t('Amount'), 'amount', '', 'number', 'step="0.01" min="0" required'),
    d => change(st => { const x = st.goals.find(y => y.id === id); const v = num(d.amount) * sign; x.saved = Math.max(0, x.saved + v); (x.log = x.log || []).push({ date: today(), v }); }, t('Goal updated')));
}

/* ---------- CHALLENGES ---------- */
PAGES.challenges = () => {
  const w = S.challenges.w52.done, e = S.challenges.e100.done;
  const wSum = w.reduce((a, n) => a + n, 0), eSum = e.reduce((a, n) => a + n, 0);
  return topbar(t('Savings challenges'), t('Turn saving into a game')) +
    `<div class="grid g2"><div class="card"><h3>${t('52-week challenge')}<span class="grow"></span><span class="pill ok">${money(wSum)} / ${money(1378)}</span></h3><p style="color:var(--muted);margin:0 0 10px;font-size:13.5px">${t('Week 1 save 1, week 2 save 2... up to 52. Tap a week when you save it.')}</p>${prog(wSum / 1378 * 100, 'ok')}<div class="cgrid" style="grid-template-columns:repeat(13,1fr);margin-top:12px">${Array.from({ length: 52 }, (_, i) => `<button class="${w.includes(i + 1) ? 'on' : ''}" onclick="tapChal('w52',${i + 1})">${i + 1}</button>`).join('')}</div></div>
     <div class="card"><h3>${t('100-envelope challenge')}<span class="grow"></span><span class="pill ok">${money(eSum)} / ${money(5050)}</span></h3><p style="color:var(--muted);margin:0 0 10px;font-size:13.5px">${t('100 envelopes numbered 1 to 100. Pick any, save that amount.')}</p>${prog(eSum / 5050 * 100, 'ok')}<div class="cgrid" style="grid-template-columns:repeat(10,1fr);margin-top:12px">${Array.from({ length: 100 }, (_, i) => `<button class="${e.includes(i + 1) ? 'on' : ''}" onclick="tapChal('e100',${i + 1})">${i + 1}</button>`).join('')}</div></div></div>`;
};
function tapChal(k, n) { change(st => { const a = st.challenges[k].done; const i = a.indexOf(n); if (i >= 0) a.splice(i, 1); else a.push(n); }); }

/* ---------- DEBT PAYOFF ---------- */
PAGES.debt = () => {
  const plan = S.debtPlan; const sim = simulateDebts(plan.method, plan.extra); const base = simulateDebts(plan.method, 0); const other = simulateDebts(plan.method === 'snowball' ? 'avalanche' : 'snowball', plan.extra);
  const tot = S.debts.reduce((a, d) => a + d.balance, 0), orig = S.debts.reduce((a, d) => a + (d.start || d.balance), 0); const paidPct = orig ? (orig - tot) / orig * 100 : 0;
  const dots = Array.from({ length: 100 }, (_, i) => `<i class="${i < Math.round(paidPct) ? 'on' : ''}"></i>`).join('');
  return topbar(t('Debt payoff'), t('Snowball or avalanche, your debt-free date')) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card hero"><div class="lbl">${t('Debt-free date')}</div><div class="big" style="font-size:34px">${S.debts.length ? fmtMonth(monthsToDate(sim.months)) : '—'}</div><div class="meta"><span>${t('{n} months', { n: sim.months })}</span><span>${t('Interest')} ${money(sim.interest, { round: 1 })}</span></div></div>
      <div class="card stat"><div class="lbl">${t('Total debt left')}</div><div class="val">${money(tot)}</div><div class="hint">${paidPct.toFixed(0)}% ${t('paid off')}</div></div>
      <div class="card stat"><div class="lbl">${t('Extra each month saves you')}</div><div class="val">${money(Math.max(0, base.interest - sim.interest), { round: 1 })}</div><div class="hint">${t('{n} months sooner', { n: Math.max(0, base.months - sim.months) })}</div></div></div>
    <div class="grid g2"><div class="card"><h3>${t('Your plan')}</h3><div class="seg" style="margin-bottom:12px"><button class="${plan.method === 'snowball' ? 'on' : ''}" onclick="change(s=>s.debtPlan.method='snowball')">❄️ ${t('Snowball (smallest first)')}</button><button class="${plan.method === 'avalanche' ? 'on' : ''}" onclick="change(s=>s.debtPlan.method='avalanche')">🏔️ ${t('Avalanche (highest rate first)')}</button></div>
      <div class="field"><label>${t('Extra payment each month')}</label><input type="number" min="0" value="${plan.extra}" onchange="change(s=>s.debtPlan.extra=num(this.value))"></div>
      <div class="insight">${Math.abs(other.interest - sim.interest) < 1 ? t('Both methods pay off your debts in the same order here.') : t('The other method would take {n} months and {i} in interest.', { n: other.months, i: money(other.interest, { round: 1 }) })}</div>
      <h3 style="margin-top:14px">${t('Payoff order')}</h3><div class="list">${sim.order.map((o, i) => `<div class="row"><div class="ic">${i + 1}</div><div class="tx"><b>${esc(o.name)}</b><small>${t('paid off')} ${fmtMonth(monthsToDate(o.month))}</small></div></div>`).join('') || `<div class="empty">${t('Add a debt to see your plan')}</div>`}</div></div>
      <div class="card"><h3>${t('Your debts')}<span class="grow"></span><button class="btn sm" onclick="addDebt()">${icon('plus')} ${t('Add debt')}</button></h3><div class="list">${S.debts.map(d => `<div class="row"><div class="ic">💳</div><div class="tx"><b>${esc(d.name)}</b><small>${d.apr}% · ${t('min')} ${money(d.min)}</small>${prog(d.start ? (d.start - d.balance) / d.start * 100 : 0)}</div><div class="amt">${money(d.balance)}</div><button class="ibtn" title="${t('Log payment')}" onclick="payDebt('${d.id}')">${icon('check')}</button><button class="ibtn" onclick="addDebt('${d.id}')">${icon('edit')}</button></div>`).join('') || `<div class="empty">${t('Credit cards, car loan, student loans...')}</div>`}</div>
      <h3 style="margin-top:14px">${t('Coloring chart')}<span class="grow"></span><small>${t('1 square = 1% paid')}</small></h3><div class="dots">${dots}</div>
      ${sim.schedule.length ? `<h3 style="margin-top:14px">${t('Balance over time')}</h3>${line(sim.schedule, 110)}` : ''}</div></div>`;
};
function addDebt(id) {
  const d = S.debts.find(x => x.id === id) || { name: '', balance: '', apr: '', min: '' };
  modal(id ? t('Edit debt') : t('Add debt'), fld(t('Name'), 'name', d.name, 'text', `required placeholder="${t('e.g. Visa card')}"`) + `<div class="frow">${fld(t('Balance'), 'balance', d.balance, 'number', 'step="0.01" min="0" required')}${fld(t('Interest rate % (APR)'), 'apr', d.apr, 'number', 'step="0.01" min="0"')}</div>${fld(t('Minimum payment per month'), 'min', d.min, 'number', 'step="0.01" min="0" required')}`,
    v => change(st => { const o = { name: v.name.trim(), balance: num(v.balance), apr: num(v.apr), min: num(v.min) }; if (id) { const x = st.debts.find(y => y.id === id); Object.assign(x, o); x.start = Math.max(x.start || 0, o.balance); } else st.debts.push({ id: uid(), start: o.balance, log: [], ...o }); }, t('Debt saved')),
    { del: id ? () => change(st => { st.debts = st.debts.filter(x => x.id !== id); }, t('Debt deleted')) : null });
}
function payDebt(id) {
  const d = S.debts.find(x => x.id === id);
  modal(t('Log a payment to {d}', { d: d.name }), fld(t('Amount'), 'amount', d.min, 'number', 'step="0.01" min="0" required'), v => change(st => { const x = st.debts.find(y => y.id === id); const a = num(v.amount); x.balance = Math.max(0, x.balance - a); (x.log = x.log || []).push({ date: today(), a }); }, t('Payment logged')));
}

/* ---------- NET WORTH ---------- */
PAGES.networth = () => {
  const assets = S.accounts.filter(a => a.type === 'asset').reduce((s, a) => s + a.balance, 0);
  const owed = S.accounts.filter(a => a.type === 'debt').reduce((s, a) => s + a.balance, 0) + S.debts.reduce((s, d) => s + d.balance, 0);
  const hist = [...S.netHistory].sort((a, b) => a.m.localeCompare(b.m));
  return topbar(t('Net worth'), t('What you own minus what you owe')) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card hero"><div class="lbl">${t('Net worth')}</div><div class="big" style="font-size:36px">${money(assets - owed)}</div></div><div class="card stat"><div class="lbl">${t('Assets')}</div><div class="val">${money(assets)}</div></div><div class="card stat"><div class="lbl">${t('Owed')}</div><div class="val">${money(owed)}</div><div class="hint">${t('includes your debts page')}</div></div></div>
     <div class="grid g2"><div class="card"><h3>${t('Accounts')}<span class="grow"></span><button class="btn sm" onclick="addAccount()">${icon('plus')} ${t('Add account')}</button></h3><div class="list">${S.accounts.map(a => `<div class="row"><div class="ic">${a.type === 'asset' ? '🏦' : '🧾'}</div><div class="tx"><b>${esc(a.name)}</b><small>${a.type === 'asset' ? t('Asset') : t('Loan or card')}</small></div><div class="amt ${a.type === 'asset' ? 'pos' : ''}">${money(a.balance)}</div><button class="ibtn" onclick="addAccount('${a.id}')">${icon('edit')}</button></div>`).join('') || `<div class="empty">${t('Checking, savings, retirement, home, car...')}</div>`}</div><button class="btn ghost sm" style="margin-top:10px" onclick="snapNet()">${t('Save this month\'s net worth')}</button></div>
     <div class="card"><h3>${t('Month by month')}</h3>${hist.length > 1 ? line(hist.map(h => h.v), 150, 'var(--ok)') : ''}<table class="t">${hist.slice(-8).reverse().map(h => `<tr><td>${fmtMonth(h.m)}</td><td style="text-align:right"><b>${money(h.v)}</b></td></tr>`).join('') || `<tr><td class="empty">${t('Save a month to start your chart')}</td></tr>`}</table></div></div>`;
};
function addAccount(id) {
  const a = S.accounts.find(x => x.id === id) || { name: '', balance: '', type: 'asset' };
  modal(id ? t('Edit account') : t('Add account'), fld(t('Name'), 'name', a.name, 'text', 'required') + `<div class="frow">${fld(t('Balance'), 'balance', a.balance, 'number', 'step="0.01" required')}${sel(t('Type'), 'type', [['asset', t('Asset')], ['debt', t('Loan or card')]], a.type)}</div>`,
    v => change(st => { const o = { name: v.name.trim(), balance: num(v.balance), type: v.type }; if (id) Object.assign(st.accounts.find(x => x.id === id), o); else st.accounts.push({ id: uid(), ...o }); }, t('Account saved')),
    { del: id ? () => change(st => { st.accounts = st.accounts.filter(x => x.id !== id); }, t('Account deleted')) : null });
}
function snapNet() {
  const assets = S.accounts.filter(a => a.type === 'asset').reduce((s, a) => s + a.balance, 0);
  const owed = S.accounts.filter(a => a.type === 'debt').reduce((s, a) => s + a.balance, 0) + S.debts.reduce((s, d) => s + d.balance, 0);
  change(st => { const m = today().slice(0, 7); st.netHistory = st.netHistory.filter(h => h.m !== m); st.netHistory.push({ m, v: assets - owed }); }, t('Net worth saved'));
}

/* ---------- WISHLIST (48h cool-off) ---------- */
PAGES.wishlist = () => {
  const now = Date.now();
  return topbar(t('Cool-off wishlist'), t('Wait 48 hours before you buy')) +
    `<div class="card"><h3>${t('Things I want')}<span class="grow"></span><button class="btn sm" onclick="addWish()">${icon('plus')} ${t('Add item')}</button></h3><div class="list">${S.wishlist.map(w => { const hrs = Math.max(0, 48 - (now - w.added) / 3600000); const ready = hrs <= 0; return `<div class="row"><div class="ic">🛍️</div><div class="tx"><b>${esc(w.name)}</b><small>${ready ? t('Cool-off done. Still want it?') : t('Decide in {h} hours', { h: Math.ceil(hrs) })}</small></div><div class="amt">${money(w.price)}</div>${ready ? `<button class="btn sm" onclick="buyWish('${w.id}')">${t('Buy')}</button><button class="btn sm ghost" onclick="skipWish('${w.id}')">${t('Skip')}</button>` : `<span class="pill warn">⏳</span>`}</div>`; }).join('') || `<div class="empty">${t('Add something you want, then decide in 48 hours')}</div>`}</div>
     <div class="insight" style="margin-top:14px">💡 ${t('You skipped {n} items and kept {x} in your pocket.', { n: (S.wishSkipped || []).length, x: money((S.wishSkipped || []).reduce((a, b) => a + b, 0)) })}</div></div>`;
};
function addWish() { modal(t('Add item'), fld(t('What is it?'), 'name', '', 'text', 'required') + fld(t('Price'), 'price', '', 'number', 'step="0.01" min="0" required'), d => change(st => st.wishlist.push({ id: uid(), name: d.name.trim(), price: num(d.price), added: Date.now() }), t('Added. Wait 48 hours'))); }
function buyWish(id) { const w = S.wishlist.find(x => x.id === id); change(st => { st.wishlist = st.wishlist.filter(x => x.id !== id); st.expenses.push({ id: uid(), ts: Date.now(), date: today(), amount: w.price, cat: 'shopping', note: w.name, person: 'me', env: '' }); }, t('Logged as an expense')); }
function skipWish(id) { const w = S.wishlist.find(x => x.id === id); change(st => { st.wishlist = st.wishlist.filter(x => x.id !== id); (st.wishSkipped = st.wishSkipped || []).push(w.price); }, t('Nice! Money kept')); }

/* ---------- NO-SPEND DAYS ---------- */
PAGES.nospend = () => {
  const m = curMonth(); const first = pd(m + '-01'); const days = dim(first.getFullYear(), first.getMonth()); const startDow = (first.getDay() + 6) % 7;
  const count = Object.keys(S.nospend).filter(k => k.startsWith(m)).length;
  let cells = [1, 2, 3, 4, 5, 6, 0].map(d => `<div class="dh">${fmtDate(ds(new Date(2024, 0, 7 + d)), { weekday: 'narrow' })}</div>`).join('');
  for (let i = 0; i < startDow; i++) cells += '<div></div>';
  for (let d = 1; d <= days; d++) { const k = m + '-' + pad(d); const spent = S.expenses.some(e => e.date === k && !e.refund); cells += `<button class="${S.nospend[k] ? 'on' : ''}" ${spent ? `title="${t('You spent money this day')}" style="opacity:.45"` : ''} onclick="toggleNS('${k}')">${d}</button>`; }
  return topbar(t('No-spend days'), t('Days you spent nothing'), monthNav()) +
    `<div class="grid g2"><div class="card"><h3>${t('Tap a day with no spending')}</h3><div class="cgrid" style="grid-template-columns:repeat(7,1fr)">${cells}</div></div>
     <div class="card"><h3>${t('This month')}</h3><div class="stat"><div class="val">${count} / ${S.nospendGoal}</div><div class="hint">${t('no-spend days goal')}</div></div><div style="margin:10px 0">${prog(count / Math.max(1, S.nospendGoal) * 100, 'ok')}</div><div class="field"><label>${t('Goal for the month')}</label><input type="number" min="1" max="31" value="${S.nospendGoal}" onchange="change(s=>s.nospendGoal=num(this.value)||1)"></div>${count >= S.nospendGoal ? `<div class="insight" style="background:var(--okSoft)">🎉 ${t('Goal reached! Great job.')}</div>` : ''}</div></div>`;
};
function toggleNS(k) { change(st => { if (st.nospend[k]) delete st.nospend[k]; else st.nospend[k] = true; }); }

/* ---------- CHECK-INS ---------- */
PAGES.checkins = () => {
  const pkey = 'p' + periodOf(today()).start, wd = pd(today()); wd.setDate(wd.getDate() - ((wd.getDay() + 6) % 7)); const wkey = 'w' + ds(wd);
  const block = (arr, key, title, kind) => `<div class="card"><h3>${title}<span class="grow"></span><button class="ibtn" onclick="editChecks('${kind}')">${icon('edit')}</button></h3>${arr.map((it, i) => `<label class="check"><input type="checkbox" ${S.checkins.done[key + i] ? 'checked' : ''} onchange="change(s=>{if(this.checked)s.checkins.done['${key}${i}']=1;else delete s.checkins.done['${key}${i}']})"> ${esc(t(it))}</label>`).join('')}${prog(arr.filter((_, i) => S.checkins.done[key + i]).length / Math.max(1, arr.length) * 100, 'ok')}</div>`;
  return topbar(t('Check-ins'), t('A short list each payday and each week')) + `<div class="grid g2">${block(S.checkins.payday, pkey, t('Payday check-in'), 'payday')}${block(S.checkins.weekly, wkey, t('Weekly check-in'), 'weekly')}</div>`;
};
function editChecks(kind) { modal(t('Edit list'), `<div class="field"><label>${t('One item per line')}</label><textarea name="items" rows="7">${esc(S.checkins[kind].map(x => t(x)).join('\n'))}</textarea></div>`, d => change(st => st.checkins[kind] = d.items.split('\n').map(s => s.trim()).filter(Boolean), t('List saved'))); }

/* ---------- REPORTS ---------- */
PAGES.reports = () => {
  const m = curMonth(); const [a, b] = monthRange(m); const pm = addMonths(m + '-01', -1).slice(0, 7); const [pa, pb] = monthRange(pm);
  const by = {}; S.expenses.filter(e => inRange(e.date, a, b)).forEach(e => by[e.cat] = (by[e.cat] || 0) + (e.refund ? -e.amount : e.amount));
  billsIn(a, b).forEach(x => by[x.bill.cat] = (by[x.bill.cat] || 0) + x.bill.amount);
  const items = Object.entries(by).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]); const total = items.reduce((s, x) => s + x[1], 0);
  const prev = spentIn(pa, pb) + billsIn(pa, pb).reduce((s, x) => s + x.bill.amount, 0);
  const months = Array.from({ length: 6 }, (_, i) => addMonths(m + '-01', i - 5).slice(0, 7));
  const vals = months.map(k => { const [x, y] = monthRange(k); return spentIn(x, y) + billsIn(x, y).reduce((s, z) => s + z.bill.amount, 0); });
  const inc = monthlyIncome(m); const ins = [];
  if (items[0]) ins.push(t('Your biggest category was {c} at {x}, {p}% of your spending.', { c: catOf(items[0][0]).icon + ' ' + t(catOf(items[0][0]).name), x: money(items[0][1]), p: Math.round(items[0][1] / total * 100) }));
  if (prev) { const ch = (total - prev) / prev * 100; ins.push(Math.abs(ch) < 1 ? t('You spent about the same as last month.') : ch <= 0 ? t('You spent {p}% less than last month. Well done!', { p: Math.abs(ch).toFixed(0) }) : t('You spent {p}% more than last month.', { p: ch.toFixed(0) })); }
  if (inc) ins.push(total <= inc ? t('You kept {x} of your income ({p}%).', { x: money(inc - total), p: Math.round((inc - total) / inc * 100) }) : t('You spent {x} more than you earned this month.', { x: money(total - inc) }));
  const subs = S.bills.filter(x => x.sub).reduce((s, x) => s + yearlyCost(x), 0); if (subs) ins.push(t('Your subscriptions cost {x} a year.', { x: money(subs) }));
  const ns = Object.keys(S.nospend).filter(k => k.startsWith(m)).length; if (ns) ins.push(t('You had {n} no-spend days.', { n: ns }));
  const people = S.settings.people.length > 1 ? S.settings.people.map(p => ({ p, v: spentIn(a, b, e => e.person === p.id) })).concat([{ p: { name: t('Shared') }, v: spentIn(a, b, e => e.person === 'shared') }]) : [];
  return topbar(t('Reports'), t('Where your money goes, in plain words'), monthNav()) +
    `<div class="grid g2"><div class="card"><h3>${t('Spending by category')}<span class="grow"></span><b>${money(total)}</b></h3>${items.length ? `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut(items.slice(0, 8).map(([k, v]) => ({ v })))}<div class="legend" style="flex:1;min-width:170px">${items.slice(0, 8).map(([k, v], i) => `<span><i style="background:${PALETTE[i]}"></i>${catOf(k).icon} ${esc(t(catOf(k).name))}<b>${money(v)}</b></span>`).join('')}</div></div>` : `<div class="empty">${t('No spending this month yet')}</div>`}</div>
     <div class="card"><h3>${t('What it means')}</h3>${ins.map(x => `<div class="insight">${x}</div>`).join('') || `<div class="empty">${t('Insights appear after your first expenses')}</div>`}</div>
     <div class="card"><h3>${t('Last 6 months')}</h3>${bars(vals, months.map(k => fmtDate(k + '-01', { month: 'short' })))}</div>
     ${people.length ? `<div class="card"><h3>${t('Who spent what')}</h3>${people.map(x => `<div class="row"><div class="ic">👤</div><div class="tx"><b>${esc(x.p.name)}</b></div><div class="amt">${money(x.v)}</div></div>`).join('')}</div>` : ''}</div>
     <div style="margin-top:14px"><button class="btn ghost" onclick="exportCSV()">${icon('dl')} ${t('Export to Excel / Google Sheets (CSV)')}</button></div>`;
};

/* ---------- YEAR AT A GLANCE ---------- */
PAGES.year = () => {
  const y = (VIEW.year || new Date().getFullYear()); const rows = []; let tIn = 0, tOut = 0;
  for (let i = 0; i < 12; i++) { const k = y + '-' + pad(i + 1); const [a, b] = monthRange(k); const inc = monthlyIncome(k); const out = spentIn(a, b) + billsIn(a, b).reduce((s, x) => s + x.bill.amount, 0); tIn += inc; tOut += out; rows.push({ k, inc, out }); }
  return topbar(t('Year at a glance'), t('Your whole year on one page'), `<div class="period"><button onclick="VIEW.year=${y - 1};render()">${icon('left')}</button><span>${y}</span><button onclick="VIEW.year=${y + 1};render()">${icon('right')}</button></div>`) +
    `<div class="grid g3" style="margin-bottom:16px"><div class="card stat"><div class="lbl">${t('Income')}</div><div class="val">${money(tIn, { round: 1 })}</div></div><div class="card stat"><div class="lbl">${t('Spending + bills')}</div><div class="val">${money(tOut, { round: 1 })}</div></div><div class="card stat"><div class="lbl">${t('Kept')}</div><div class="val" style="color:var(--ok)">${money(tIn - tOut, { round: 1 })}</div></div></div>
     <div class="card"><h3>${t('Spending by month')}</h3>${bars(rows.map(r => r.out), rows.map(r => fmtDate(r.k + '-01', { month: 'narrow' })), 160)}<div class="tablewrap"><table class="t"><tr><th>${t('Month')}</th><th>${t('Income')}</th><th>${t('Spent')}</th><th>${t('Kept')}</th></tr>${rows.map(r => `<tr><td>${fmtMonth(r.k)}</td><td>${money(r.inc, { round: 1 })}</td><td>${money(r.out, { round: 1 })}</td><td style="color:${r.inc - r.out >= 0 ? 'var(--ok)' : 'var(--bad)'}"><b>${money(r.inc - r.out, { round: 1 })}</b></td></tr>`).join('')}</table></div></div>`;
};

/* ---------- SETTINGS ---------- */
const THEMES = [['blush', 'Blush', '#d9577f'], ['sage', 'Sage', '#5f8f6a'], ['ocean', 'Ocean', '#2f7fc1'], ['lavender', 'Lavender', '#7d5bd0'], ['sunset', 'Sunset', '#e2683c'], ['mocha', 'Mocha', '#8a5a3c'], ['mint', 'Mint', '#1f9e8a'], ['midnight', 'Dark', 'linear-gradient(135deg,#1e1c27,#ff7aa8)']];
PAGES.settings = () => {
  const st = S.settings;
  return topbar(t('Settings'), t('Make it yours')) +
    `<div class="grid g2"><div class="card"><h3>${t('Your pay')}</h3>${sel(t('How often are you paid?'), 'pf', [['weekly', t('weekly')], ['biweekly', t('biweekly')], ['semimonthly', t('semimonthly')], ['monthly', t('monthly')]], st.payFreq).replace('<select', '<select onchange="change(s=>s.settings.payFreq=this.value)"')}
       <div class="frow">${fld(t('Pay amount'), 'pa', st.payAmount, 'number', 'step="0.01" onchange="change(s=>s.settings.payAmount=num(this.value))"')}${fld(t('A payday date'), 'np', st.nextPayday, 'date', 'onchange="change(s=>s.settings.nextPayday=this.value)"')}</div>
       ${fld(t('Your name'), 'nm', st.name, 'text', 'onchange="change(s=>s.settings.name=this.value.trim())"')}</div>
     <div class="card"><h3>${t('Look and language')}</h3><div class="swatches" style="margin-bottom:14px">${THEMES.map(th => `<button class="${st.theme === th[0] ? 'on' : ''}" onclick="change(s=>s.settings.theme='${th[0]}')"><i style="background:${th[2]}"></i>${t(th[1])}</button>`).join('')}</div>
       <div class="frow">${sel(t('Language'), 'lg', Object.entries(LANGS), st.lang).replace('<select', '<select onchange="change(s=>s.settings.lang=this.value)"')}${sel(t('Currency'), 'cu', CURRENCIES, st.currency).replace('<select', '<select onchange="change(s=>s.settings.currency=this.value)"')}</div></div>
     <div class="card"><h3>${icon('people')} ${t('Budget together')}</h3><p style="color:var(--muted);font-size:13.5px;margin:0 0 10px">${t('Add up to 4 people. Mark each expense as yours, theirs or shared.')}</p>${st.people.map((p, i) => `<div class="row"><div class="ic">👤</div><div class="tx"><b>${esc(p.name)}</b></div>${i ? `<button class="ibtn" onclick="change(s=>s.settings.people.splice(${i},1))">${icon('trash')}</button>` : ''}<button class="ibtn" onclick="renamePerson(${i})">${icon('edit')}</button></div>`).join('')}${st.people.length < 4 ? `<button class="btn sm ghost" style="margin-top:8px" onclick="renamePerson(-1)">${icon('plus')} ${t('Add person')}</button>` : ''}</div>
     <div class="card"><h3>${icon('lock')} ${t('Privacy and reminders')}</h3><p style="color:var(--muted);font-size:13.5px;margin:0 0 10px">${t('Your budget stays on this device. Nobody else can see it.')}</p><button class="btn sm ghost" onclick="setPin()">${st.pin ? t('Change or remove PIN') : t('Set a PIN lock')}</button> <button class="btn sm ghost" onclick="askNotify()">${icon('bell')} ${t('Bill reminders')}</button></div>
     <div class="card"><h3>${t('Backup and moving phones')}</h3><p style="color:var(--muted);font-size:13.5px;margin:0 0 10px">${S.lastBackup ? t('Last backup: {d}', { d: fmtDate(S.lastBackup, { month: 'short', day: 'numeric', year: 'numeric' }) }) : t('No backup yet. Download one now and keep it in iCloud, Google Drive or email.')}</p><div class="chips"><button class="btn sm" onclick="backup()">${icon('dl')} ${t('Download backup')}</button><button class="btn sm ghost" onclick="restore()">${icon('up')} ${t('Restore backup')}</button><button class="btn sm ghost" onclick="importCSV()">${t('Import bank CSV')}</button><button class="btn sm ghost" onclick="exportCSV()">${t('Export CSV')}</button></div></div>
     <div class="card"><h3>${t('Start over')}</h3><div class="chips"><button class="btn sm ghost" onclick="loadSample()">${t('Load sample data')}</button><button class="btn sm danger" onclick="wipe()">${t('Erase everything')}</button></div><p style="color:var(--muted);font-size:12px;margin:12px 0 0">${t('Budget Planner by JoyfulLaneCo')} · v${APP_VERSION}. ${t('This planner organises your own numbers. It is not financial advice.')}</p></div></div>`;
};
function renamePerson(i) { const p = S.settings.people[i] || { name: '' }; modal(i < 0 ? t('Add person') : t('Rename'), fld(t('Name'), 'name', p.name, 'text', 'required'), d => change(st => { if (i < 0) st.settings.people.push({ id: uid(), name: d.name.trim() }); else st.settings.people[i].name = d.name.trim(); })); }
function setPin() { modal(t('PIN lock'), fld(t('New 4-digit PIN (leave empty to remove)'), 'pin', '', 'password', 'inputmode="numeric" maxlength="6" pattern="[0-9]*"'), d => change(st => st.settings.pin = d.pin ? hash(d.pin) : '', d.pin ? t('PIN set') : t('PIN removed'))); }
function askNotify() {
  if (!('Notification' in window)) return toast(t('Your browser does not support reminders. Bills due soon show on Home.'));
  Notification.requestPermission().then(p => { toast(p === 'granted' ? t('Reminders on. You get a note the day before a bill.') : t('Reminders are off in your browser settings.')); if (p === 'granted') checkReminders(true); });
}
function checkReminders(force) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const tmr = addDays(today(), 1); const due = billsIn(today(), addDays(tmr, 1)).filter(x => !x.paid);
  const key = 'jlb.remind.' + today(); if (!due.length || (localStorage.getItem(key) && !force)) return; localStorage.setItem(key, '1');
  const body = due.map(x => x.bill.name + ' ' + money(x.bill.amount) + ' (' + fmtDate(x.date) + ')').join(', ');
  if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification(t('Bills due soon'), { body, icon: 'icon-192.png' })).catch(() => new Notification(t('Bills due soon'), { body }));
  else new Notification(t('Bills due soon'), { body });
}

/* ---------- data tools ---------- */
function download(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function backup() { S.lastBackup = today(); save(); download('budget-planner-backup-' + today() + '.json', JSON.stringify(S, null, 1), 'application/json'); render(); }
function pickFile(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => cb(r.result, f.name); r.readAsText(f); }; i.click(); }
function restore() { pickFile('.json,application/json', txt => { try { const s = JSON.parse(txt); if (!s.settings || !s.expenses) throw 0; change(() => { S = migrate(s); }); save(); render(); toast(t('Backup restored')); } catch (e) { toast(t('This file is not a Budget Planner backup')); } }); }
function csvCell(v) { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function exportCSV() {
  const rows = [['Type', 'Date', 'Amount', 'Category', 'Note', 'Person', 'Envelope']];
  S.expenses.forEach(e => rows.push([e.refund ? 'Refund' : 'Expense', e.date, e.amount, catOf(e.cat).name, e.note, personName(e.person), (S.envelopes.find(x => x.id === e.env) || {}).name || '']));
  S.incomes.forEach(e => rows.push(['Income', e.date, e.amount, '', e.source, personName(e.person), '']));
  S.bills.forEach(b => rows.push(['Bill', b.due, b.amount, catOf(b.cat).name, b.name + ' (' + b.freq + ')', '', '']));
  download('budget-planner-export-' + today() + '.csv', '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv');
}
function parseCSV(txt) {
  const rows = []; let row = [], cell = '', q = false; const sep = (txt.split('\n')[0].match(/;/g) || []).length > (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter(r => r.some(x => x.trim()));
}
function toISO(s) {
  s = (s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) { let y = m[3].length === 2 ? '20' + m[3] : m[3]; let a = +m[1], b = +m[2]; const us = (S.settings.currency === 'USD' || S.settings.currency === 'CAD') && a <= 12; return y + '-' + pad(us ? a : b) + '-' + pad(us ? b : a); }
  const d = new Date(s); return isNaN(d) ? '' : ds(d);
}
const AUTO = [[/grocer|walmart|aldi|kroger|tesco|lidl|costco|safeway|whole ?foods|trader/i, 'groceries'], [/uber|lyft|shell|exxon|chevron|bp |gas|fuel|parking|transit|metro/i, 'transport'], [/starbucks|coffee|dunkin|cafe/i, 'coffee'], [/mcdonald|restaurant|pizza|doordash|grubhub|uber ?eats|chipotle|kfc|burger/i, 'dining'], [/netflix|spotify|hulu|disney|apple\.com|youtube|prime|subscription/i, 'subs'], [/amazon|target|shein|etsy|ebay|mall/i, 'shopping'], [/pharmacy|cvs|walgreens|doctor|dental|clinic/i, 'health'], [/electric|water|internet|comcast|verizon|at&t|t-mobile|utility/i, 'utilities'], [/rent|mortgage|landlord/i, 'housing'], [/pet|petco|chewy/i, 'pets']];
function importCSV() {
  pickFile('.csv,text/csv', txt => {
    const rows = parseCSV(txt); if (rows.length < 2) return toast(t('No rows found in this file'));
    const head = rows[0].map(h => h.trim()); const opts = [['', '—'], ...head.map((h, i) => [i, h || t('Column {n}', { n: i + 1 })])];
    const guess = re => { const i = head.findIndex(h => re.test(h)); return i < 0 ? '' : i; };
    modal(t('Import bank CSV'), `<p style="color:var(--muted);font-size:13.5px;margin-top:0">${t('{n} rows found. Match your columns:', { n: rows.length - 1 })}</p>${sel(t('Date column'), 'd', opts, guess(/date|datum|fecha|tarih/i))}${sel(t('Description column'), 'n', opts, guess(/desc|memo|name|payee|detail|narr/i))}${sel(t('Amount column (one column, minus = spending)'), 'a', opts, guess(/^amount|betrag|importe|montant|tutar/i))}<div class="frow">${sel(t('Or money out column'), 'o', opts, guess(/debit|withdraw|out/i))}${sel(t('Money in column'), 'i', opts, guess(/credit|deposit|in$/i))}</div>` + chk(t('Positive numbers are spending (credit card files)'), 'flip', false),
      d => {
        let ex = 0, inc = 0; const add = [], addI = [];
        rows.slice(1).forEach(r => {
          const date = toISO(r[d.d]); if (!date) return; const note = (r[d.n] || '').trim().slice(0, 80);
          let v; if (d.a !== '') { v = num(String(r[d.a]).replace(/[^\d.,-]/g, '').replace(/,(\d{2})$/, '.$1')); if (d.flip) v = -v; } else { v = num(r[d.i] || 0) - num(r[d.o] || 0); }
          if (!v) return;
          if (v < 0) { const cat = (AUTO.find(([re]) => re.test(note)) || [0, 'other'])[1]; add.push({ id: uid(), ts: Date.now(), date, amount: Math.abs(v), cat, note, person: 'me', env: '' }); ex++; }
          else { addI.push({ id: uid(), date, amount: v, source: note, person: 'me' }); inc++; }
        });
        change(st => { st.expenses.push(...add); st.incomes.push(...addI); }, t('Imported {e} expenses and {i} incomes', { e: ex, i: inc }));
      }, { saveLabel: t('Import') });
  });
}
function wipe() { modal(t('Erase everything?'), `<p>${t('This deletes all your budget data on this device. Download a backup first if you want to keep it.')}</p>`, () => { const keep = { lang: S.settings.lang, theme: S.settings.theme }; S = blankState(); Object.assign(S.settings, keep); save(); render(); toast(t('All data erased')); }, { saveLabel: t('Erase') }); }

/* ---------- sample data ---------- */
function loadSample(silent) {
  change(st => {
    const t0 = today(); const p = periodOf(t0);
    Object.assign(st.settings, { onboarded: true, payFreq: 'biweekly', payAmount: 2140, name: st.settings.name || 'Emma', people: [{ id: 'me', name: st.settings.name || 'Emma' }, { id: 'p2', name: 'Liam' }] });
    st.settings.nextPayday = addDays(t0, 8);
    const d = n => addDays(t0, n);
    st.bills = [
      { id: uid(), name: 'Rent', amount: 1250, freq: 'monthly', due: addMonths(t0.slice(0, 8) + '01', 1), cat: 'housing', autopay: true, sub: false, paid: {} },
      { id: uid(), name: 'Phone', amount: 45, freq: 'monthly', due: d(3), cat: 'utilities', autopay: true, sub: false, paid: {} },
      { id: uid(), name: 'Electric', amount: 88, freq: 'monthly', due: d(6), cat: 'utilities', autopay: false, sub: false, paid: {} },
      { id: uid(), name: 'Car insurance', amount: 112, freq: 'monthly', due: d(9), cat: 'transport', autopay: true, sub: false, paid: {} },
      { id: uid(), name: 'Netflix', amount: 15.49, freq: 'monthly', due: d(2), cat: 'subs', autopay: true, sub: true, paid: {} },
      { id: uid(), name: 'Spotify', amount: 11.99, freq: 'monthly', due: d(11), cat: 'subs', autopay: true, sub: true, paid: {} },
      { id: uid(), name: 'Gym', amount: 29, freq: 'monthly', due: d(-4), cat: 'fun', autopay: true, sub: true, paid: {} },
      { id: uid(), name: 'Amazon Prime', amount: 139, freq: 'yearly', due: d(40), cat: 'subs', autopay: true, sub: true, paid: {} }
    ];
    st.bills[6].paid[d(-4)] = true;
    st.envelopes = [{ id: 'e1', name: 'Groceries', amount: 260, icon: '🛒', cat: 'groceries', rollover: true }, { id: 'e2', name: 'Gas', amount: 90, icon: '⛽', cat: 'transport', rollover: false }, { id: 'e3', name: 'Fun money', amount: 80, icon: '🎉', cat: 'fun', rollover: true }, { id: 'e4', name: 'Eating out', amount: 70, icon: '🍕', cat: 'dining', rollover: false }];
    const ex = []; const notes = [['groceries', 'Weekly groceries', 64.2, 'e1'], ['coffee', 'Latte', 5.75, ''], ['transport', 'Gas fill-up', 42.1, 'e2'], ['dining', 'Pizza night', 28.4, 'e4'], ['shopping', 'Target run', 36.99, ''], ['groceries', 'Farmers market', 22.5, 'e1'], ['kids', 'School supplies', 18.3, ''], ['fun', 'Movie tickets', 24, 'e3'], ['beauty', 'Haircut', 35, ''], ['pets', 'Dog food', 31.6, ''], ['health', 'Pharmacy', 12.4, ''], ['coffee', 'Bakery treat', 6.2, ''], ['groceries', 'Groceries', 71.85, 'e1'], ['gifts', 'Birthday gift', 25, '']];
    const mf = [1, 1.18, .92, 1.3, 1.05, .86]; for (let m = 0; m < 6; m++) notes.forEach((n, i) => { const day = addDays(t0, -m * 30 - ((i * 2 + 1) % 27)); if (day <= t0) ex.push({ id: uid(), ts: i, date: day, amount: +(n[2] * mf[m] * (1 + ((i + m) % 5 - 2) * .06)).toFixed(2), cat: n[0], note: n[1], person: i % 3 === 0 ? 'p2' : i % 4 === 0 ? 'shared' : 'me', env: n[3] }); });
    ex.push({ id: uid(), ts: 99, date: t0, amount: 4.95, cat: 'coffee', note: 'Iced coffee', person: 'me', env: '' });
    st.expenses = ex;
    st.incomes = [{ id: uid(), date: d(-2), amount: 120, source: 'Etsy side shop', person: 'me' }];
    st.goals = [{ id: uid(), name: 'Emergency fund', target: 5000, saved: 2350, date: addMonths(t0, 10), icon: '🛟', sink: false, log: [] }, { id: uid(), name: 'Summer trip', target: 1800, saved: 640, date: addMonths(t0, 6), icon: '🏖️', sink: false, log: [] }, { id: uid(), name: 'Christmas gifts', target: 600, saved: 150, date: addMonths(t0, 11), icon: '🎄', sink: true, log: [] }, { id: uid(), name: 'Car repairs', target: 900, saved: 420, date: addMonths(t0, 8), icon: '🔧', sink: true, log: [] }];
    st.debts = [{ id: uid(), name: 'Store card', balance: 640, start: 1100, apr: 17.9, min: 35 }, { id: uid(), name: 'Visa card', balance: 3200, start: 4200, apr: 24.9, min: 95 }, { id: uid(), name: 'Car loan', balance: 9400, start: 14000, apr: 6.9, min: 285 }];
    st.debtPlan = { method: 'snowball', extra: 120 };
    st.accounts = [{ id: uid(), name: 'Checking', balance: 1840, type: 'asset' }, { id: uid(), name: 'High-yield savings', balance: 3410, type: 'asset' }, { id: uid(), name: '401(k)', balance: 18250, type: 'asset' }, { id: uid(), name: 'Car (value)', balance: 12500, type: 'asset' }];
    st.netHistory = Array.from({ length: 6 }, (_, i) => ({ m: addMonths(t0.slice(0, 8) + '01', i - 5).slice(0, 7), v: 17200 + i * 980 + (i % 2) * 210 }));
    st.wishlist = [{ id: uid(), name: 'New sneakers', price: 89, added: Date.now() - 20 * 3600000 }, { id: uid(), name: 'Air fryer', price: 119, added: Date.now() - 52 * 3600000 }];
    st.wishSkipped = [65, 42];
    st.challenges = { w52: { done: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15] }, e100: { done: [1, 5, 7, 12, 18, 20, 25, 33, 40, 44, 50, 61, 72, 88, 90] } };
    st.nospend = {}; let ns = 0; for (let n = 1; n < 27 && ns < 5; n++) { const k = addDays(t0, -n); if (k.slice(0, 7) === t0.slice(0, 7) && !ex.some(e => e.date === k)) { st.nospend[k] = true; ns++; } }
  }, silent ? '' : t('Sample data loaded'));
}

/* ---------- access code gate, PIN, onboarding ---------- */
const CODE_HASHES = ['1pl4iyo']; // hash of the buyer access code
function unlocked() { return DEMO || localStorage.getItem('jlb.access') === 'ok'; }
function renderGate(root) {
  root.innerHTML = `<div class="gate"><div class="box"><div class="logo">$</div><h1>${t('Budget Planner')}</h1><p>${t('Enter the access code from your delivery PDF')}</p><form onsubmit="event.preventDefault();tryCode()"><div class="field"><input id="code" autocomplete="off" autocapitalize="characters" placeholder="${t('Access code')}" style="text-align:center;font-size:18px;letter-spacing:.12em"></div><button class="btn" style="width:100%">${t('Open my planner')}</button></form><div id="gerr" style="color:var(--bad);margin-top:10px;font-size:14px"></div><div style="margin-top:16px">${sel('', 'lang', Object.entries(LANGS), S.settings.lang).replace('<select', '<select onchange="S.settings.lang=this.value;save();render()"').replace('<label></label>', '')}</div></div></div>`;
}
function tryCode() { const c = $('#code').value.trim().toUpperCase().replace(/\s+/g, ''); if (CODE_HASHES.includes(hash(c))) { localStorage.setItem('jlb.access', 'ok'); render(); } else $('#gerr').textContent = t('That code does not match. Check the PDF and try again.'); }
function renderPin(root) {
  root.innerHTML = `<div class="gate"><div class="box"><div class="logo">${icon('lock')}</div><h1>${t('Welcome back')}</h1><p>${t('Enter your PIN')}</p><form onsubmit="event.preventDefault();if(hash($('#pin').value)===S.settings.pin){LOCKED=false;render()}else{$('#perr').textContent=t('Wrong PIN')}"><div class="field"><input id="pin" type="password" inputmode="numeric" maxlength="6" style="text-align:center;font-size:22px;letter-spacing:.3em" autofocus></div><button class="btn" style="width:100%">${t('Unlock')}</button></form><div id="perr" style="color:var(--bad);margin-top:10px"></div></div></div>`;
}
let OB = { step: 0 };
function renderOnboard(root) {
  const st = S.settings; const s = OB.step;
  const steps = `<div class="steps">${[0, 1, 2].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (s === 0) body = `<h1>${t('Welcome!')}</h1><p>${t('Three quick questions and your budget is ready.')}</p><div style="text-align:left">${fld(t('Your first name'), 'obn', st.name)}<div class="frow">${sel(t('Language'), 'obl', Object.entries(LANGS), st.lang)}${sel(t('Currency'), 'obc', CURRENCIES, st.currency)}</div></div>`;
  if (s === 1) body = `<h1>${t('How are you paid?')}</h1><p>${t('Your budget follows your paychecks.')}</p><div style="text-align:left">${sel(t('How often'), 'obf', [['weekly', t('weekly')], ['biweekly', t('biweekly')], ['semimonthly', t('semimonthly')], ['monthly', t('monthly')]], st.payFreq)}${fld(t('Take-home pay per paycheck'), 'oba', st.payAmount || '', 'number', 'step="0.01" min="0" inputmode="decimal"')}${fld(t('Your next payday'), 'obd', st.nextPayday, 'date')}</div>`;
  if (s === 2) body = `<h1>${t('Pick your look')}</h1><p>${t('You can change it anytime.')}</p><div class="swatches" style="margin-bottom:14px">${THEMES.map(th => `<button type="button" class="${st.theme === th[0] ? 'on' : ''}" onclick="S.settings.theme='${th[0]}';save();render()"><i style="background:${th[2]}"></i>${t(th[1])}</button>`).join('')}</div><p style="font-size:13.5px">${t('Start empty, or explore with sample numbers first.')}</p>`;
  root.innerHTML = `<div class="gate"><div class="box"><div class="logo">$</div>${steps}${body}<div style="display:flex;gap:8px;margin-top:6px">${s ? `<button class="btn ghost" onclick="OB.step--;render()">${t('Back')}</button>` : ''}${s < 2 ? `<button class="btn" style="flex:1" onclick="obNext()">${t('Next')}</button>` : `<button class="btn ghost" style="flex:1" onclick="loadSample()">${t('Try sample data')}</button><button class="btn" style="flex:1" onclick="change(x=>x.settings.onboarded=true)">${t('Start my budget')}</button>`}</div></div></div>`;
}
function obNext() {
  const st = S.settings;
  if (OB.step === 0) { st.name = $('[name=obn]').value.trim(); st.lang = $('[name=obl]').value; st.currency = $('[name=obc]').value; }
  if (OB.step === 1) { st.payFreq = $('[name=obf]').value; st.payAmount = num($('[name=oba]').value); st.nextPayday = $('[name=obd]').value || today(); }
  OB.step++; save(); render();
}

/* ---------- boot ---------- */
function boot() {
  if (S.settings.pin && !DEMO) LOCKED = true;
  if (DEMO) { loadSample(true); UNDO.length = 0; const q = new URLSearchParams(location.search); if (q.get('theme')) S.settings.theme = q.get('theme'); if (q.get('lang')) S.settings.lang = q.get('lang'); }
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  setTimeout(checkReminders, 1500);
}
document.addEventListener('DOMContentLoaded', boot);

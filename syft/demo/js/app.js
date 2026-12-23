import * as E from './engine.js';
import * as S from '../data/sample.js';
import * as AI from './ai.js';

const KEY = 'flyte-radar-demo-v5';
const D = S.PRICE_DATES, C = S.ALL_CLOSES, LAST_DATA_DAY = D.at(-1);
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lc = (t) => (t && /^(?!Azure)[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const money = (x) => (x < 0 ? '−' : '') + '$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sMoney = (x) => (x >= 0 ? '+' : '−') + '$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sPct = (x, d = 2) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d) + '%';
const pct0 = (x) => (x * 100).toFixed(0) + '%';
const mv = (x) => x.toFixed(1) + '%';
const dir = (x) => (x > 0 ? 'up' : x < 0 ? 'down' : 'flat');
const arrow = (x) => (x > 0 ? '▲' : x < 0 ? '▼' : '');
const fmtDay = (iso, o = { weekday: 'short', month: 'short', day: 'numeric' }) => (iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' }) : '');
const short = (iso) => fmtDay(iso, iso && iso.slice(0, 4) !== String(st?.day || '').slice(0, 4) && !(iso.slice(0, 4) === '2027' && String(st?.day || '').startsWith('2026')) ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
const RANGE_WORD = { '1W': 'Past week', '1M': 'Past month', '3M': 'Past 3 months' };
const LEVEL = { 'at-risk': 'At risk', watch: 'Watch', 'on-track': 'On track', 'no-check': 'Not checked' };
const stDot = (lvl) => `<span class="st ${lvl}">${LEVEL[lvl]}</span>`;
const initials = (n) => n.replace(/^Rep\.\s*/, '').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const ratioText = (r) => (r < 0.1 ? 'less than 0.1×' : r.toFixed(1) + '×');
const endOfDay = (d) => d + 'T23:59:59Z';
const IMP = { high: 'High', med: 'Medium', low: 'Low' };
const SHORT = { cpi: 'CPI', fomc: 'Fed decision', jobs: 'Jobs report', retail: 'Retail sales', ppi: 'PPI', gdp: 'GDP', pce: 'PCE', jolts: 'Job openings' };

// ---------- state: this browser only ----------
const fresh = () => ({ wi: { mkt: 0, over: {}, buy: false }, jtab: 'journal', plan: { answers: [], goal: 20000, years: 5, monthly: 100 }, profile: 'demo', onboarded: false, wstep: 0, watch: structuredClone(S.watchlist), buylist: structuredClone(S.buylist), seen: [], q: '', holdings: structuredClone(S.holdings), followed: ['salazar'], mine: [], day: S.DEMO.startDay, range: '1M', srange: '1M', feed: 'all', rtab: 'calendar', jf: 'closed', reviews: {}, otab: 'higher', calMonth: null, calSel: null });
// Demo accounts saved before reasons had a measurable check get the sample one, unless the owner rewrote the reason.
function addChecks(s) {
  for (const h of s.profile === 'fresh' ? [] : s.holdings) {
    const d = S.holdings.find((x) => x.ticker === h.ticker)?.reason;
    if (d && h.reason && h.reason.rule === undefined && h.reason.because === d.because) Object.assign(h.reason, structuredClone({ wrongIf: d.wrongIf, rule: d.rule, history: d.history }));
  }
  return s;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.holdings)) return addChecks({ ...fresh(), ...s }); } catch {}
  return fresh();
}
let st = load();
const KEEP = ['wi', 'jtab', 'plan', 'profile', 'onboarded', 'wstep', 'holdings', 'watch', 'buylist', 'seen', 'followed', 'mine', 'day', 'range', 'srange', 'rtab', 'reviews'];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(KEEP.map((k) => [k, st[k]])))); } catch {} };
// A fresh account: nothing synced yet. Used by the welcome flow's "Start fresh".
const blank = () => ({ ...fresh(), profile: 'fresh', holdings: [], watch: [], buylist: [], followed: [] });
const isDemo = () => st.profile !== 'fresh';
const today = () => st.day;
const allEntries = () => [...(isDemo() ? [...S.journal, ...S.ideas] : []), ...st.mine];
const entries = () => allEntries().filter((j) => j.date <= today());  // nothing from after the demo day
const trades = () => entries().filter((j) => j.side === 'buy' || j.side === 'sell');
const lastClose = (t) => (C[t] ? C[t][Math.max(0, E.sessionIndex(D, today()))] : null);
// The demo's detailed events plus every economic release on the market calendar. linkEvents then keeps the ones that affect a holding.
const etTime = (t) => t.replace(/^(\d+:\d+)([ap])$/, (_, hm, ap) => `${hm} ${ap.toUpperCase()}M ET`);
const EVENTS = [...S.calendar.filter((c) => c.kind === 'macro' && !c.event)
  .map((c) => ({ id: c.id, type: c.type, date: c.date, time: etTime(c.time), tentative: !!c.confirm, title: c.title, explain: c.what })), ...S.events];
const listAnd = (xs) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const model = () => ({ holdings: st.holdings, events: EVENTS, stats: S.stats, metrics: S.METRICS });
const linked = () => E.linkEvents(EVENTS, st.holdings, S.stats);
const W = () => !st.holdings.length ? {} : E.weights(st.holdings, Object.fromEntries(st.holdings.map((h) => [h.ticker, lastClose(h.ticker)])));
const person = (id) => S.people.find((p) => p.id === id);
const nameOf = (t) => st.holdings.find((h) => h.ticker === t)?.name || S.UNIVERSE.find((u) => u.ticker === t)?.name || t;
const watching = (t) => st.watch.some((w) => w.ticker === t);
const buyOf = (t) => st.buylist.find((b) => b.ticker === t);
// Trades keep holdings in step with the journal (for stocks the demo has prices for).
function applyTrade(e, sign = 1) {
  if (!C[e.ticker] || !(e.side === 'buy' || e.side === 'sell')) return;
  const q = (e.side === 'buy' ? 1 : -1) * sign * e.shares; let h = st.holdings.find((x) => x.ticker === e.ticker);
  if (!h && q > 0) { h = { ticker: e.ticker, name: nameOf(e.ticker), shares: 0, reason: { because: e.why || '', wrongIf: e.wrongIf || '', tests: ['earnings'], state: 'holds', checks: {} } }; st.holdings.push(h); }
  if (!h) return;
  h.shares = +(h.shares + q).toFixed(6);
  if (h.shares <= 1e-9) st.holdings = st.holdings.filter((x) => x !== h);
}
const feedAll = (day = today()) => E.filingsFeed(S.filings, S.people, st.holdings, st.followed, day, { days: 120 });

let toastT;
function toast(msg) { const el = $('#live'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 3000); }

// ---------- charts ----------
function lineSvg(pts, cls, { w = 600, h = 180, pad = 8, base = true } = {}) {
  if (pts.length < 2) return '';
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const x = (i) => (i / (pts.length - 1)) * w, y = (v) => pad + (1 - (v - lo) / span) * (h - 2 * pad);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  const lab = `${cls === 'up' ? 'Up' : cls === 'down' ? 'Down' : 'Flat'} from ${money(pts[0].v)} on ${short(pts[0].date)} to ${money(pts.at(-1).v)} on ${short(pts.at(-1).date)}`;
  return `<svg class="chart ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(lab)}">${base ? `<line class="base" x1="0" x2="${w}" y1="${y(pts[0].v).toFixed(1)}" y2="${y(pts[0].v).toFixed(1)}"/>` : ''}<path class="ln" d="${d}"/></svg>`;
}
function compareSvg(a, b, cls, { w = 600, h = 180, pad = 8 } = {}) {
  if (a.length < 2 || b.length !== a.length) return lineSvg(a, cls);
  const vs = [...a, ...b].map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const x = (i) => (i / (a.length - 1)) * w, y = (v) => pad + (1 - (v - lo) / span) * (h - 2 * pad), d = (s2) => s2.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  return `<svg class="chart ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Your holdings and the S&amp;P 500 from ${short(a[0].date)} to ${short(a.at(-1).date)}, both starting at ${money(a[0].v)}"><line class="base" x1="0" x2="${w}" y1="${y(a[0].v).toFixed(1)}" y2="${y(a[0].v).toFixed(1)}"/><path class="bm" d="${d(b)}"/><path class="ln" d="${d(a)}"/></svg>`;
}
const PAL = ['#a78bfa', '#60a5fa', '#34d399', '#f59e0b', '#f472b6', '#22d3ee', '#f87171', '#a3e635'];
function donut(segs, { size = 150, w = 22, label = '' } = {}) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, tot = segs.reduce((a, x) => a + x.v, 0) || 1; let off = 0;
  return `<svg class="donut" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(segs.map((x) => `${x.label} ${pct0(x.v / tot)}`).join(', '))}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--fill)" stroke-width="${w}"/>
    ${segs.map((x) => { const len = (x.v / tot) * c, el = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${x.color}" stroke-width="${w}" stroke-dasharray="${Math.max(0, len - 2).toFixed(2)} ${(c - Math.max(0, len - 2)).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`; off += len; return el; }).join('')}
    ${label ? `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="dlab">${label}</text>` : ''}</svg>`;
}
const spark = (pts, cls) => lineSvg(pts, cls, { w: 72, h: 30, pad: 3, base: false }).replace('class="chart', 'class="spark').replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"');
const rangeSeg = (key) => `<div class="seg fit" role="group" aria-label="Chart range">${Object.keys(E.RANGES).map((r) => `<button type="button" data-range="${r}" data-rkey="${key}" aria-pressed="${st[key] === r}">${r}</button>`).join('')}</div>`;

// ---------- AI: runs on its own, fills [data-slot] elements when answers arrive ----------
let SAMPLE;            // undefined = still connecting, null = unavailable, function = ready
const ai = {};         // key -> {state:'loading'|'done'|'error', text?, value?, err?}
const aiCtls = new Map();
AI.getSample().then((s) => { SAMPLE = s; fillSlots(); kickAI(); });
function aiContext() {
  const day = today(), pt = E.portfolioToday(st.holdings, D, C, day), w = W(), jr = E.journalReview(entries(), lastClose), b = E.brief(model(), day);
  const stOf = Object.fromEntries(b.statuses.map((s) => [s.ticker, s]));
  return {
    asOf: day, pricesAsOf: pt.date, note: pt.stale ? `No market data after ${short(pt.date)}; prices are that close.` : undefined,
    portfolio: { value: +pt.value.toFixed(2), dayChange: pt.stale ? null : +pt.chg.toFixed(2), dayChangePct: pt.stale ? null : +pt.pct.toFixed(2) },
    holdings: st.holdings.map((h) => {
      const dc = E.dayChange(D, C[h.ticker], day), u = E.usualDailyMove(D, C[h.ticker], day), avg = jr.avgCost[h.ticker];
      const m1 = E.rangeSeries(D, C[h.ticker], day, '1M');
      return { ticker: h.ticker, name: h.name, shares: h.shares, close: dc?.close, dayChangePct: dc && !dc.stale ? +dc.pct.toFixed(2) : null,
        usualDailyMovePct: u && +u.mean.toFixed(2), weightPct: +(w[h.ticker] * 100).toFixed(1),
        change1MPct: m1.length > 1 ? +((m1.at(-1).v / m1[0].v - 1) * 100).toFixed(1) : null,
        avgCost: avg && +avg.toFixed(2), totalReturnPct: avg && dc ? +((dc.close / avg - 1) * 100).toFixed(1) : null,
        reason: { because: h.reason.because, wrongIf: h.reason.wrongIf, state: h.reason.state, measurableWrongIf: stOf[h.ticker]?.metric && h.reason.rule ? E.ruleText(h.reason.rule, stOf[h.ticker].metric) : null, readings: stOf[h.ticker]?.check?.rows.map((r) => ({ period: r.label, value: r.v })), readingsAreSample: true }, status: stOf[h.ticker]?.level, statusWhy: stOf[h.ticker]?.why };
    }),
    upcomingEvents: linked().filter((e) => e.date >= day).map((e) => ({ id: e.id, title: e.title, date: e.date, tentative: e.tentative, tickers: e.tickers,
      testsReasonOf: e.tickers.filter((t) => E.reasonTested(st.holdings.find((h) => h.ticker === t), e)),
      usualMoves: Object.fromEntries(e.tickers.filter((t) => S.stats[t]?.[e.type]).map((t) => { const s = S.stats[t][e.type]; return [t, { eventDays: s.meanEvent, otherDays: s.meanOther, n: s.nEvent }]; })) })),
    filings: feedAll().map((f) => ({ who: f.who.name, role: f.who.role, ticker: f.ticker, action: f.action, amount: f.amount, traded: f.traded, disclosed: f.filed, scheduledPlan: !!f.scheduled, inYourHoldings: f.yours })),
    headlines: S.news.filter((n) => n.t <= endOfDay(day)).map((n) => { const r = C[n.ticker] && E.newsReaction(D, C[n.ticker], n.t, day); return { id: n.id, ticker: n.ticker, reactionPct: r ? +r.pct.toFixed(2) : null, title: n.title, publisher: n.publisher, date: n.t.slice(0, 10) }; }),
    journal: entries().map((j) => ({ id: j.id, type: j.type === 'idea' ? 'idea' : 'trade', date: j.date, ticker: j.ticker, side: j.side, shares: j.shares, price: j.price, thesis: j.why, wrongIf: j.wrongIf, feeling: j.feeling || null,
      result: (() => { const r = jr.results[j.id]; return r ? (r.pl != null ? { kind: r.kind, pl: +r.pl.toFixed(2), pct: +r.pct.toFixed(1) } : { kind: r.kind }) : null; })() })),
    journalSummary: jr.summary,
    trades: (() => { const ps = E.positions(entries(), lastClose, day), js = E.journalStats(ps);
      return { stats: { closed: js.n, winRate: js.winRate, realized: +js.realized.toFixed(2), profitFactor: js.profitFactor && +js.profitFactor.toFixed(2), expectancy: js.expectancy && +js.expectancy.toFixed(2), avgWin: js.avgWin && +js.avgWin.toFixed(2), avgLoss: js.avgLoss && +js.avgLoss.toFixed(2), avgHoldWinDays: js.avgHoldWin, avgHoldLossDays: js.avgHoldLoss },
        positions: ps.map((p) => ({ id: p.id, ticker: p.ticker, status: p.status, opened: p.opened, closed: p.closed, setup: p.setup, feeling: p.feeling, stop: p.stop, pl: +p.pl.toFixed(2), pct: p.pct && +p.pct.toFixed(1), r: p.r && +p.r.toFixed(2), holdDays: p.holdDays, grade: reviewOf(p.id)?.grade || null, rightOrLucky: p.status === 'closed' ? E.verdict(p.pl, reviewOf(p.id)?.reasonRight) : null, mistakes: reviewOf(p.id)?.mistakes || [] })) }; })(),
  };
}
const K = {
  portfolio: () => 'portfolio@' + today(),
  radar: () => 'radar@' + today(),
  journal: () => 'journal@' + today() + '#' + allEntries().filter((j) => !st.mine.includes(j)).length,
  other: (t) => 'other:' + t + '@' + today(),
  entry: (id) => 'entry:' + id,
};
function runAI(key, job, { refresh = false } = {}) {
  if (!SAMPLE) return;
  if (!refresh && ai[key]) return;
  aiCtls.get(key)?.abort(); const ctl = new AbortController(); aiCtls.set(key, ctl);
  ai[key] = { state: 'loading' }; fillSlots();
  job(ctl.signal, refresh).then((r) => { ai[key] = { state: 'done', ...r }; }, (e) => { ai[key] = { state: 'error', err: AI.errorCopy(e), code: e?.code }; })
    .finally(() => { aiCtls.delete(key); fillSlots(); });
}
const jobs = {
  portfolio: () => runAI(K.portfolio(), (signal, refresh) => AI.analyze('portfolio', aiContext(), { signal, refresh }).then((r) => ({ text: r.text, flagged: r.flagged }))),
  radar: () => runAI(K.radar(), (signal, refresh) => AI.analyzeJSON('radar', aiContext(), { signal, refresh }).then((v) => ({ value: v }))),
  journal: () => runAI(K.journal(), (signal, refresh) => AI.analyzeJSON('journal', aiContext(), { signal, refresh }).then((v) => ({ value: v }))),
  other: (t) => runAI(K.other(t), (signal, refresh) => AI.analyze('otherSide', aiContext(), { signal, refresh, ticker: t }).then((r) => ({ text: r.text, flagged: r.flagged }))),
  entry: (id) => runAI(K.entry(id), (signal, refresh) => AI.analyze('entry', aiContext(), { signal, refresh, ticker: id }).then((r) => ({ text: r.text, flagged: r.flagged }))),
};
// What each page needs, started automatically when the page or sheet is shown.
function kickAI() {
  if (!SAMPLE) return;
  const tab = st.tab, h = location.hash.slice(1);
  if (tab === 'today') jobs.portfolio();
  if (tab === 'radar') jobs.radar();
  if (tab === 'journal') { jobs.journal(); st.mine.filter((j) => j.date <= today()).forEach((j) => jobs.entry(j.id)); }
  if (h.startsWith('stock-')) jobs.other(h.slice(6));
  if (h.startsWith('event-') || h.startsWith('news-')) jobs.radar();
}
function fillSlots() {
  document.querySelectorAll('[data-slot]').forEach((el) => {
    const key = el.dataset.slot, field = el.dataset.field, r = ai[key], wrap = el.closest('[data-aiwrap]') || el;
    if (SAMPLE === null) { wrap.hidden = true; document.querySelectorAll('[data-ainote-off]').forEach((n) => (n.hidden = false)); return; }
    wrap.hidden = false;
    if (!r || r.state === 'loading') { el.innerHTML = '<span class="loading">Analyzing</span>'; return; }
    if (r.state === 'error') { el.innerHTML = `<span class="sec2">${esc(r.err || 'Something went wrong.')}</span> <button type="button" class="link" data-airefresh="${esc(key)}">Try again</button>`; return; }
    let text = r.text;
    if (field) {
      const v = field.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), r.value);
      if (el.dataset.render === 'report') { if (!renderReport(el, v)) wrap.hidden = true; return; }
      if (el.dataset.render === 'list') { if (!renderChecklist(el, v)) wrap.hidden = true; return; }
      text = v; if (typeof text !== 'string' || !text.trim()) { wrap.hidden = true; return; }
    }
    if (el.classList.contains('aitext')) AI.renderText(el, text); else el.textContent = text;
    const flag = E.copyViolations([text]).length > 0, fine = wrap.querySelector('.aifine');
    if (fine) fine.textContent = (flag ? 'This may read like advice. Syft is for learning, not buy or sell decisions. ' : '') + 'Written by Claude from this demo’s data. It can make mistakes.';
  });
}
// Model output is data: build these with textContent only.
const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = String(text); return n; };
function renderReport(el, v) {
  if (!v || typeof v !== 'object') return false;
  el.replaceChildren();
  if (typeof v.summary === 'string') el.append(mk('p', 'rsum', v.summary));
  const pats = Array.isArray(v.patterns) ? v.patterns.filter((p) => p && typeof p.title === 'string') : [];
  if (pats.length) { el.append(mk('h3', 'rh', 'Patterns')); const ul = mk('ul', 'rlist'); pats.forEach((p) => { const li = mk('li'); li.append(mk('b', '', p.title)); if (typeof p.evidence === 'string') li.append(mk('span', 'sec2', ' ' + p.evidence)); ul.append(li); }); el.append(ul); }
  for (const [k, label] of [['working', 'What’s working'], ['watch', 'Watch out for']]) {
    const xs = Array.isArray(v[k]) ? v[k].filter((x) => typeof x === 'string') : [];
    if (xs.length) { el.append(mk('h3', 'rh', label)); const ul = mk('ul', 'rlist'); xs.forEach((x) => ul.append(mk('li', '', x))); el.append(ul); }
  }
  if (typeof v.habit === 'string') { const p = mk('p', 'rhabit'); p.append(mk('b', '', 'Try next: ')); p.append(document.createTextNode(v.habit)); el.append(p); }
  return el.childElementCount > 0;
}
function renderChecklist(el, v) {
  const xs = Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).slice(0, 5) : [];
  if (!xs.length) return false;
  el.replaceChildren(mk('p', 'rh', 'Research guide'));
  const ul = mk('ul', 'check'); xs.forEach((x) => ul.append(mk('li', '', x))); el.append(ul); return true;
}
const aiOff = (what) => `<p class="foot" data-ainote-off hidden>✦ ${what} in the shared demo link, where Claude can run.</p>`;
function aiCard(title, key, { field } = {}) {
  return `<div class="ai" data-aiwrap><div class="aih"><span>✦ ${esc(title)}</span><button type="button" class="link" data-airefresh="${esc(key)}">Refresh</button></div>
    <div class="aitext" data-slot="${esc(key)}"${field ? ` data-field="${esc(field)}"` : ''}></div><p class="aifine"></p></div>`;
}

// ---------- shared pieces ----------
function personAv(p, cls = '') { return `<span class="av ${p.kind} ${cls}" aria-hidden="true">${esc(initials(p.name))}</span>`; }
function newsMeter(t, r, u, lvl) {
  const scale = Math.max(Math.abs(r?.pct || 0), u?.mean || 0, 0.5) * 1.15;
  const ex = r ? `${r.date === today() ? 'Today' : short(r.date)}${u ? ` · ${u.mean && Math.abs(r.pct) / u.mean < 0.25 ? 'barely moved' : `${ratioText(Math.abs(r.pct) / u.mean)} its usual ${mv(u.mean)} daily move`}` : ''}` : 'No market reaction yet';
  return `<div class="mv nmv"><button type="button" class="tk" data-stock="${esc(t)}">${esc(t)}</button>
    <div class="meter" role="img" aria-label="${esc(t)} ${r ? sPct(r.pct) : 'no move yet'}${u ? `, usual ${mv(u.mean)}` : ''}">${r ? `<i class="${dir(r.pct)}" style="width:${Math.abs(r.pct) / scale * 100}%"></i>` : ''}${u ? `<b style="left:${u.mean / scale * 100}%"></b>` : ''}</div>
    <span class="pct ${r ? dir(r.pct) : ''}">${r ? sPct(r.pct) : '—'}</span><span class="ex">${lvl ? stDot(lvl) + ' ' : ''}${ex}</span></div>`;
}
function sinceTrade(f) {
  if (!C[f.ticker]) return null;
  const i0 = E.sessionIndex(D, f.traded), i1 = E.sessionIndex(D, today());
  if (i0 < 0 || i1 <= i0 || E.daysBetween(D[i0], f.traded) > 4) return null;
  return { pct: (C[f.ticker][i1] / C[f.ticker][i0] - 1) * 100, from: D[i0], to: D[i1] };
}
const ago = (d) => { const n = E.daysBetween(d, today()); return n <= 0 ? 'Today' : n < 7 ? `${n}d` : short(d); };
function socPost(f) {
  const p = f.who, on = st.followed.includes(p.id), mv0 = sinceTrade(f), buy = f.action === 'buy';
  return `<article class="sp"><button type="button" class="spav" data-person="${p.id}" aria-label="${esc(p.name)} profile">${personAv(p, 'sm')}</button>
    <div class="spb"><div class="sph"><button type="button" class="spn" data-person="${p.id}">${esc(p.name)}</button><span class="vb ${p.kind}">${p.kind === 'politician' ? 'Congress' : 'Insider'}</span><span class="sec2">· ${ago(f.filed)}</span></div>
      <div class="sprole">${esc(p.role)}${on ? ' · <span class="fol">Following</span>' : ''}</div>
      <p class="sptext">${buy ? 'Bought' : 'Sold'} <button type="button" class="tkb" data-stock="${f.ticker}">$${f.ticker}</button>${f.scheduled ? ' under a pre-set plan.' : buy ? ' with their own money.' : '.'}</p>
      <button type="button" class="tcard" data-stock="${f.ticker}"><span class="side ${buy ? 'buy' : 'sell'}">${buy ? 'BUY' : 'SELL'}</span>
        <span class="grow" style="min-width:0"><b>${f.ticker}</b> · ${esc(f.amount)}${f.shares ? ` · ${f.shares.toLocaleString('en-US')} sh` : ''}<span class="s" style="display:block">Traded ${short(f.traded)} · disclosed ${f.delay} day${f.delay === 1 ? '' : 's'} later${f.yours ? ' · <span class="yours">In your portfolio</span>' : ''}</span></span>
        ${mv0 ? `<span class="tmv"><span class="pill ${dir(mv0.pct)}">${sPct(mv0.pct, 1)}</span><small>since trade</small></span>` : ''}</button>
      <p class="pmeta">${esc(E.filingContext(f))}</p>
      <div class="spact"><button type="button" data-person="${p.id}">Profile</button><button type="button" data-stock="${f.ticker}">${f.ticker} page</button>${f.url ? `<a class="ext" href="${f.url}" target="_blank" rel="noopener">${f.form === '4' ? 'Form 4' : 'Filing'}</a>` : ''}<button type="button" data-follow="${p.id}" aria-pressed="${on}" class="${on ? 'on' : ''}">${on ? '✓ Following' : '+ Follow'}</button></div></div></article>`;
}
function newsMini(n) {
  const d = E.daysBetween(n.t.slice(0, 10), today()), dt = new Date(n.t.slice(0, 10) + 'T12:00:00Z'), r = C[n.ticker] && E.newsReaction(D, C[n.ticker], n.t, today());
  return `<button type="button" class="evc newsm" data-news="${esc(n.id)}"><div class="evtop"><span class="dateb"><small>${dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</small><b>${dt.getUTCDate()}</b></span>
    <span class="grow" style="min-width:0"><span class="nmh">${esc(n.title)}</span><span class="s" style="display:block;font-size:13px;color:var(--label2)">${esc(n.publisher)} · ${d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`}</span></span>
    <span class="nmr"><b>${esc(n.ticker)}</b>${r ? `<span class="pill ${dir(r.pct)}">${sPct(r.pct)}</span>` : '<span class="sec3" style="font-size:12px">no move yet</span>'}</span><span class="chev" aria-hidden="true"></span></div></button>`;
}
function eventRow(e, { note = true } = {}) {
  const w = W(), imp = E.portfolioImpact(e, w, S.stats), d = E.daysBetween(today(), e.date), b = E.brief(model(), today());
  const stOf = Object.fromEntries(b.statuses.map((s) => [s.ticker, s.level]));
  const dt = new Date(e.date + 'T12:00:00Z');
  return `<button type="button" class="evc" data-ev="${e.id}"><div class="evtop"><span class="dateb"><small>${dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</small><b>${dt.getUTCDate()}</b></span>
      <span class="grow" style="min-width:0"><span class="evtitle">${esc(e.title)}</span>${e.tentative ? '<span class="tagt">Tentative</span>' : ''}
      <span class="s" style="display:block;font-size:14px;color:var(--label2)">${d < 0 ? 'Past' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`} · ${esc(e.time)} · ${pct0(imp.exposed)} of your portfolio${imp.typicalSwing != null ? ` · typical swing ±${mv(imp.typicalSwing)}` : ''}</span></span><span class="chev" aria-hidden="true"></span></div>
    <ul class="hits">${e.tickers.map((t) => { const h = st.holdings.find((x) => x.ticker === t), s = S.stats[t]?.[e.type];
      return `<li>${stDot(stOf[t] || 'no-check')}<b>${t}</b><span class="sec2">${E.reasonTested(h, e) ? 'Tests your reason' : 'Doesn’t test your reason'}${s ? ` · ${mv(s.meanEvent)} vs ${mv(s.meanOther)} usual` : ''}</span></li>`; }).join('')}</ul>
    ${note ? `<div class="ainote" data-aiwrap data-slot="${K.radar()}" data-field="events.${e.id}"></div>` : ''}</button>`;
}

// ---------- calendar ----------
function calendarItems() {
  const m = {}, add = (d, it) => (m[d] ||= []).push(it);
  const wl = st.watch.map((w) => w.ticker), lk = new Set(linked().map((e) => e.id));
  for (const c of S.calendar) { const h = E.calendarHits(c, st.holdings, wl);
    add(c.date, { kind: c.kind === 'earnings' ? 'earn' : 'macro', impact: c.impact, hit: h.direct.length > 0, wl: h.watch.length > 0, label: c.kind === 'earnings' ? (c.ticker === 'JPM' ? 'Bank earnings' : `${c.ticker} earnings`) : (SHORT[c.type] || c.title), ev: c.event && lk.has(c.event) ? c.event : null, calev: c.id,
      detail: `${c.time === 'Est.' ? 'Date estimated' : c.time + ' ET'} · ${IMP[c.impact]} impact${h.direct.length ? ` · hits ${h.direct.join(', ')}` : h.related.length ? ` · related: ${h.related.join(', ')}` : ''}` }); }
  for (const f of feedAll('2099-12-31').filter((f) => f.filed <= today() || true)) add(f.filed, { kind: 'filing', label: `${f.ticker} · ${f.who.name.replace('Rep. ', '')}`, detail: `${f.action === 'buy' ? 'Bought' : 'Sold'} ${f.amount}`, person: f.person });
  for (const n of S.news) add(n.t.slice(0, 10), { kind: 'news', label: `${n.ticker} story`, detail: n.title, news: n.id });
  for (const j of allEntries()) add(j.date, j.type === 'idea' ? { kind: 'idea', label: `Idea: ${j.ticker}`, detail: j.why, entry: j.id } : { kind: 'trade', label: `${j.side === 'buy' ? 'Bought' : 'Sold'} ${j.ticker}`, detail: `${j.shares} @ ${money(j.price)}`, entry: j.id });
  return m;
}
function calSheet(id) {
  const c = S.calendar.find((x) => x.id === id); if (!c) return false;
  const h = E.calendarHits(c, st.holdings, st.watch.map((w) => w.ticker)), hold = (t) => st.holdings.find((x) => x.ticker === t), n = E.daysBetween(today(), c.date);
  const rows = [...h.direct.map((t) => `<button type="button" class="cell hitcell" data-stock="${t}"><span class="hitc">${t}</span><span class="grow"><span class="t">${c.ticker === t ? 'Your stock reports' : 'Tests your reason'}</span><span class="s" style="display:block">“${esc(hold(t).reason.because)}”${hold(t).reason.wrongIf ? ` Wrong if ${esc(lc(hold(t).reason.wrongIf))}` : ''}</span></span><span class="chev"></span></button>`),
    ...h.related.map((t) => `<button type="button" class="cell" data-stock="${t}"><span class="relc">${t}</span><span class="grow"><span class="t">Related</span><span class="s" style="display:block">${esc(c.related[t])}</span></span><span class="chev"></span></button>`),
    ...h.watch.map((t) => `<button type="button" class="cell" data-stock="${t}"><span class="wlc">★ ${t}</span><span class="grow"><span class="t">On your watchlist</span></span><span class="chev"></span></button>`)].join('');
  openSheet(`<section class="hero"><p class="cap">${fmtDay(c.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · ${c.time === 'Est.' ? 'date estimated' : esc(c.time) + ' ET'}${n > 0 ? ` · in ${n} days` : n === 0 ? ' · today' : ''}</p>
      <h1 class="val" style="font-size:30px;line-height:36px" id="sheet-h">${esc(c.title)}</h1><p class="chg" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="impb imp-${c.impact}"><i></i>${IMP[c.impact]} impact</span>${c.confirm ? '<span class="sec2" style="font-size:14px">Date found in one source; check it nearer the time.</span>' : ''}</p>
      <p class="sec2" style="margin-top:6px">${esc(c.what)}</p></section>
    <section class="section"><div class="shead"><h2>Your stocks</h2></div><div class="group">${rows || '<div class="cell"><span class="sec2">Doesn’t touch your stocks directly. Big releases can still move the whole market.</span></div>'}</div></section>
    ${c.kind === 'earnings' && c.ticker !== 'JPM' ? `<section class="section"><div class="actions"><button type="button" class="btn" data-stock="${esc(c.ticker)}">${esc(c.ticker)} page</button>${st.holdings.some((x) => x.ticker === c.ticker) ? '' : `<button type="button" class="btn" data-watch="${esc(c.ticker)}" aria-pressed="${watching(c.ticker)}">${watching(c.ticker) ? '★ Watching' : '☆ Watch'}</button>`}</div></section>` : ''}
    <section class="section"><div class="group"><div class="cell"><span class="grow">Source</span>${c.url ? `<a class="ext" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.src)}</a>` : `<span class="sec2">${esc(c.src)}</span>`}</div></div>
      </section>`, { title: c.kind === 'earnings' ? 'Earnings' : 'Economy' });
  return true;
}
function calendarView() {
  const day = today(), month = st.calMonth || day.slice(0, 7), sel = st.calSel || day, items = calendarItems();
  const [y, mo] = month.split('-').map(Number), first = new Date(Date.UTC(y, mo - 1, 1)), start = new Date(first.getTime() - first.getUTCDay() * 86400000);
  const weeks = Math.ceil((first.getUTCDay() + new Date(Date.UTC(y, mo, 0)).getUTCDate()) / 7), cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const dt = new Date(start.getTime() + i * 86400000), iso = E.isoDay(dt), its = items[iso] || [], other = dt.getUTCMonth() !== mo - 1;
    const rank = (x) => (x.hit ? 0 : x.wl ? 1 : x.impact === 'high' ? 2 : x.kind === 'trade' || x.kind === 'idea' || x.kind === 'filing' ? 3 : x.kind === 'news' ? 6 : x.impact === 'med' ? 4 : 5);
    const shown = [...its].sort((a, b) => rank(a) - rank(b)).slice(0, 3), more = its.length - shown.length;
    cells.push(`<div class="cd${other ? ' oth' : ''}${iso < day ? ' past' : ''}${iso === day ? ' now' : ''}${iso === sel ? ' sel' : ''}">
      <button type="button" class="cdn" data-cal="${iso}" aria-pressed="${iso === sel}" aria-label="${fmtDay(iso, { weekday: 'long', month: 'long', day: 'numeric' })}${iso === day ? ', demo day' : ''}${its.length ? `, ${its.length} item${its.length > 1 ? 's' : ''}` : ''}">${dt.getUTCDate()}</button>
      <span class="dots" aria-hidden="true">${[...new Set(its.map((x) => x.kind))].slice(0, 4).map((k) => `<i class="k-${k}"></i>`).join('')}</span>
      ${shown.map((x) => `<button type="button" class="chipc ${x.kind}${x.impact ? ' imp-' + x.impact : ''}${x.hit ? ' hit' : ''}${x.wl ? ' wl' : ''}" ${x.ev ? `data-ev="${x.ev}"` : x.calev ? `data-calev="${x.calev}"` : `data-cal="${iso}"`} title="${esc(x.label)}${x.hit ? ' · hits your stocks' : ''}">${esc(x.label)}</button>`).join('')}
      ${more > 0 ? `<button type="button" class="cmore" data-cal="${iso}">${shown.length ? `${more} more` : `${more} item${more > 1 ? 's' : ''}`}</button>` : ''}</div>`);
  }
  const list = items[sel] || [], name = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<div class="cal"><div class="calh"><h2>${name}</h2><button type="button" class="navbtn" data-calnav="-1" aria-label="Previous month">‹</button><button type="button" class="navbtn" data-calnav="0">Today</button><button type="button" class="navbtn" data-calnav="1" aria-label="Next month">›</button></div>
    <div class="calg">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span class="cw">${d}</span>`).join('')}${cells.join('')}</div>
    <div class="legendc"><span><i class="k-hit"></i>Hits your stocks</span><span><i class="k-wl"></i>Watchlist</span><span><i class="imp-high"></i>High impact</span><span><i class="imp-med"></i>Medium</span><span><i class="imp-low"></i>Low</span></div><div class="legendc" style="padding-top:4px"><span><i class="k-macro"></i>Economy</span><span><i class="k-earn"></i>Earnings</span><span><i class="k-filing"></i>People’s trades</span><span><i class="k-trade"></i>Your trades</span><span><i class="k-news"></i>News</span></div></div>
    <div class="section" style="margin-top:14px"><div class="shead"><h2 style="font-size:17px">${fmtDay(sel, { weekday: 'long', month: 'long', day: 'numeric' })}</h2></div>
      <div class="group dayl">${list.length ? list.map((x) => {
        const inner = `<span class="ki k-${x.kind}" aria-hidden="true"></span><span class="grow"><span class="t">${esc(x.label)}</span><span class="s" style="display:block">${esc(x.detail)}</span></span>`;
        return x.calev && !x.ev ? `<button type="button" class="cell${x.hit ? ' hitcell' : ''}" data-calev="${x.calev}">${inner}<span class="chev"></span></button>`
          : x.news ? `<button type="button" class="cell" data-news="${x.news}">${inner}<span class="chev"></span></button>`
          : x.ev ? `<button type="button" class="cell" data-ev="${x.ev}">${inner}<span class="chev"></span></button>`
          : x.url ? `<a class="cell" href="${esc(x.url)}" target="_blank" rel="noopener">${inner}<span class="sec3">↗</span></a>`
          : x.person ? `<button type="button" class="cell" data-person="${x.person}">${inner}<span class="chev"></span></button>`
          : x.entry && x.entry <= 'z' && entries().some((e) => e.id === x.entry) ? `<button type="button" class="cell" data-entry="${esc(x.entry)}">${inner}<span class="chev"></span></button>` : `<div class="cell">${inner}</div>`;
      }).join('') : '<div class="cell"><span class="sec2">Nothing on this day.</span></div>'}</div></div>`;
}

function resText(r) { return r.kind === 'closed' ? 'Realized' : r.kind === 'sold' ? 'Sold later' : r.kind === 'unmatched' ? 'No earlier buy' : r.partial ? `On ${r.left} shares still held` : 'So far'; }
function entryBits(j, jr) {
  const r = jr.results[j.id], idea = j.type === 'idea', own = !j.example;
  return { r, idea, own, slot: own ? K.entry(j.id) : K.journal(), field: own ? '' : `notes.${j.id}`,
    tag: `<span class="kind ${idea ? 'idea' : j.side}">${idea ? 'Idea' : j.side === 'buy' ? 'Bought' : 'Sold'}</span>`,
    res: r && r.pl != null ? `<b class="${dir(r.pl)}">${sMoney(r.pl)} (${sPct(r.pct, 1)})</b><span>${resText(r)}</span>` : r ? `<span>${resText(r)}</span>` : '',
    src: j.source ? 'Synced from ' + esc(j.source) : own ? 'Added by you' : 'Example' };
}
// ---------- alerts: computed for the demo day, nothing sent ----------
const AK = { reason: 'Reason',  check: 'Check-in', event: 'Event', stop: 'Stop', move: 'Big move', filing: 'Trade', zone: 'Buy zone', watch: 'Watchlist', news: 'News' };
function alerts() {
  const day = today(), out = [], b = E.brief(model(), day);
  const add = (o) => out.push({ ...o, id: `${o.kind}:${o.key}:${day}` });
  for (const x of b.statuses.filter((x) => x.level === 'at-risk' || x.level === 'watch')) add({ kind: 'reason', key: x.ticker, title: x.level === 'at-risk' ? `Is your ${x.ticker} reason still true?` : `Your ${x.ticker} reason is slipping`, body: x.why, href: '#stock-' + x.ticker });
  for (const p of b.pending) add({ kind: 'check', key: p.ticker + p.event.id, title: `Did your ${p.ticker} reason hold?`, body: `${p.event.title} on ${short(p.event.date)} tested it.`, href: '#radar' });
  for (const e of linked().filter((x) => x.date >= day && E.daysBetween(day, x.date) <= 2)) {
    const tested = e.tickers.filter((t) => E.reasonTested(st.holdings.find((h) => h.ticker === t), e)), n = E.daysBetween(day, e.date);
    add({ kind: 'event', key: e.id, title: `${e.title} ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in 2 days'}`, body: tested.length ? `Tests your ${tested.join(' and ')} reason${tested.length > 1 ? 's' : ''}.` : `Touches ${e.tickers.join(', ')}.`, href: '#event-' + e.id });
  }
  for (const p of E.positions(entries(), lastClose, day).filter((x) => x.status === 'open' && x.stop != null && x.last != null && x.last <= x.stop * 1.03))
    add({ kind: 'stop', key: p.id, title: p.last <= p.stop ? `${p.ticker} closed at or below your stop` : `${p.ticker} is within 3% of your stop`, body: `Close ${money(p.last)} · stop ${money(p.stop)}.`, href: '#pos-' + p.id });
  for (const m of E.movers(st.holdings, D, C, day)) if (m.usual && !m.dc.stale && m.ratio >= 1.25)
    add({ kind: 'move', key: m.ticker, title: `${m.ticker} ${m.dc.pct < 0 ? 'fell' : 'rose'} ${Math.abs(m.dc.pct).toFixed(1)}%`, body: `${ratioText(m.ratio)} its usual ${mv(m.usual.mean)} daily move.`, href: '#stock-' + m.ticker });
  for (const f of feedAll().filter((x) => E.daysBetween(x.filed, day) <= 5))
    add({ kind: 'filing', key: f.id, title: `${f.who.name} ${f.action === 'buy' ? 'bought' : 'sold'} ${f.ticker}`, body: `${f.amount} · disclosed ${short(f.filed)}${f.followed ? ' · you follow them' : f.yours ? ` · you own ${f.ticker}` : ''}`, href: '#person-' + f.person });
  for (const bl of st.buylist) { const px = lastClose(bl.ticker), z = E.zoneStatus(px, bl.zoneLow, bl.zoneHigh);
    if (z && (z.state === 'in' || (z.state === 'above' && z.pct <= 3))) add({ kind: 'zone', key: bl.id, title: z.state === 'in' ? `${bl.ticker} is in your buy zone` : `${bl.ticker} is ${z.pct.toFixed(1)}% above your buy zone`, body: `Close ${money(px)} · zone ${money(bl.zoneLow)}–${money(bl.zoneHigh)}.`, href: '#buy-' + bl.id }); }
  for (const w of st.watch) { const dc = C[w.ticker] && E.dayChange(D, C[w.ticker], day);
    if (dc && !dc.stale && Math.abs(dc.pct) >= 2.5) add({ kind: 'watch', key: w.ticker, title: `${w.ticker} ${dc.pct < 0 ? 'fell' : 'rose'} ${Math.abs(dc.pct).toFixed(1)}% today`, body: 'On your watchlist.', href: '#stock-' + w.ticker }); }
  const si = E.sessionIndex(D, day), cut = (si >= 0 ? (D[si] === day ? D[si - 1] : D[si]) : day) + 'T21:00:00Z', held = new Set(st.holdings.map((h) => h.ticker));
  for (const n of S.news.filter((x) => x.t > cut && x.t <= endOfDay(day) && held.has(x.ticker))) add({ kind: 'news', key: n.id, title: n.title, body: `${n.ticker} · ${n.publisher}`, href: '#news-' + n.id });
  return out;
}
function updateBell() {
  const n = alerts().filter((a) => !st.seen.includes(a.id)).length, b = $('[data-bell] .badge');
  if (!b) return; b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
  $('[data-bell]').setAttribute('aria-label', n ? `Alerts, ${n} new` : 'Alerts');
}
function alertsSheet() {
  const as = alerts(), seen = new Set(st.seen);
  openSheet(`<p class="foot" style="padding:2px 4px 12px">What needs your attention on ${fmtDay(today(), { weekday: 'long', month: 'long', day: 'numeric' })}. In the real app these arrive as notifications.</p>
    <div class="group">${as.map((a) => `<a class="cell alrt" href="${a.href}"><span class="ak k-${a.kind}">${AK[a.kind]}</span><span class="grow"><span class="t">${esc(a.title)}</span><span class="s" style="display:block">${esc(a.body)}</span></span>${seen.has(a.id) ? '' : '<span class="newdot" aria-label="New"></span>'}<span class="chev"></span></a>`).join('') || '<div class="cell"><span class="sec2">You’re all caught up.</span></div>'}</div>`, { title: 'Alerts' });
  st.seen = [...new Set([...st.seen, ...as.map((a) => a.id)])].slice(-300); save(); updateBell();
  return true;
}

// ---------- search, watchlist ----------
const starBtn = (t) => `<button type="button" class="star${watching(t) ? ' on' : ''}" data-watch="${esc(t)}" aria-pressed="${watching(t)}" aria-label="${watching(t) ? `Remove ${esc(t)} from` : `Add ${esc(t)} to`} watchlist">${watching(t) ? '★' : '☆'}</button>`;
function quote(t) {
  const dc = C[t] && E.dayChange(D, C[t], today()); if (!dc) return '<span class="px"><small>No prices</small></span>';
  return `<span class="px">${dc.stale ? `<span class="pill flat">${money(dc.close)}</span><small>${short(dc.date)} close</small>` : `<span class="pill ${dir(dc.pct)}">${sPct(dc.pct)}</span><small>${money(dc.close)}</small>`}</span>`;
}
function searchResults(q) {
  q = (q || '').trim().toUpperCase(); if (!q) return '';
  const hits = S.UNIVERSE.filter((u) => u.ticker.startsWith(q) || u.name.toUpperCase().includes(q)).slice(0, 8);
  return hits.map((u) => `<div class="srow"><button type="button" class="smain" data-stock="${u.ticker}"><b>${u.ticker}</b><span class="s">${esc(u.name)}${st.holdings.some((h) => h.ticker === u.ticker) ? ' · you own it' : ''}</span></button>${quote(u.ticker)}${u.ticker === 'SPY' ? '<span style="width:36px"></span>' : starBtn(u.ticker)}</div>`).join('')
    || `<div class="cell"><span class="sec2">No match for “${esc(q)}” in the demo. Try AMD, AAPL, TSLA, MSFT, AMZN or META.</span></div>`;
}
function watchChips(t) {
  const day = today(), out = [], b = buyOf(t);
  if (b) { const z = E.zoneStatus(lastClose(t), b.zoneLow, b.zoneHigh); out.push(`<span class="wchip buy">Buylist · ${z.state === 'in' ? 'in zone' : `${z.pct.toFixed(1)}% ${z.state}`}</span>`); }
  if (entries().some((j) => j.type === 'idea' && j.ticker === t)) out.push('<span class="wchip">Idea</span>');
  const f = S.filings.filter((x) => x.ticker === t && x.filed <= day).sort((a, c) => (a.filed < c.filed ? 1 : -1))[0];
  if (f) out.push(`<span class="wchip">${esc(person(f.person).name.replace('Rep. ', ''))} ${f.action === 'buy' ? 'bought' : 'sold'} ${short(f.filed)}</span>`);
  return out.join('');
}
function watchRow(w) {
  const dc = C[w.ticker] && E.dayChange(D, C[w.ticker], today()), sp = C[w.ticker] ? E.rangeSeries(D, C[w.ticker], today(), '1M') : [];
  return `<div class="wrow" id="w-${esc(w.ticker)}"><button type="button" class="wmain" data-stock="${esc(w.ticker)}"><b>${esc(w.ticker)}</b><span class="s">${esc(nameOf(w.ticker))}${w.note ? ' · ' + esc(w.note) : ''}</span><span class="wchips">${watchChips(w.ticker)}</span></button>
    ${spark(sp, dc && !dc.stale ? dir(dc.pct) : 'flat')}${quote(w.ticker)}${starBtn(w.ticker)}</div>`;
}

// ---------- buylist: planned buys, between an idea and a trade ----------
function buyRow(b) {
  const px = lastClose(b.ticker), z = E.zoneStatus(px, b.zoneLow, b.zoneHigh), rr = E.rewardRisk(b.zoneHigh, b.stop, b.target);
  return `<button type="button" class="tr" data-buy="${esc(b.id)}" id="buy-${esc(b.id)}"><span class="tr1"><b class="tk">${esc(b.ticker)}</b>${b.setup ? `<span class="stag">${esc(b.setup)}</span>` : ''}</span>
    <span class="tr2">Zone ${money(b.zoneLow)}–${money(b.zoneHigh)} · stop ${b.stop != null ? money(b.stop) : '—'}${b.target != null ? ` · target ${money(b.target)}` : ''} · ${b.shares} sh</span>
    <span class="trp">${z ? `<span class="zst ${z.state}">${z.state === 'in' ? 'In zone' : `${z.pct.toFixed(1)}% ${z.state}`}</span>` : '<small class="sec2">No prices</small>'}<small class="sec2">${px != null ? `now ${money(px)}` : ''}${rr != null ? ` · ${rr.toFixed(1)}:1` : ''}</small></span><span class="chev" aria-hidden="true" style="grid-area:c"></span></button>`;
}
function levelChart(t, { lines = [], zone = null, from = '3M' } = {}) {
  if (!C[t]) return '<p class="sec2">No price history for this stock in the demo.</p>';
  const ser = E.rangeSeries(D, C[t], today(), from), ys = ser.map((p) => p.v), lv = [...lines.map((l) => l.v), ...(zone ? [zone[0], zone[1]] : [])];
  const lo = Math.min(...ys, ...lv) * 0.98, hi = Math.max(...ys, ...lv) * 1.02, w = 600, h = 200, X = (i) => (i / (ys.length - 1)) * w, Y = (v) => h - ((v - lo) / (hi - lo)) * h;
  const path = ys.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  return `<svg class="tchart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(t)} daily closes ${short(ser[0].date)} to ${short(ser.at(-1).date)}${zone ? `, buy zone ${money(zone[0])} to ${money(zone[1])}` : ''}">
    ${zone ? `<rect x="0" width="${w}" y="${Y(zone[1]).toFixed(1)}" height="${Math.max(2, Y(zone[0]) - Y(zone[1])).toFixed(1)}" class="zone"/><text x="6" y="${(Y(zone[1]) + 14).toFixed(1)}" class="zonet">Buy zone</text>` : ''}
    ${lines.map((l) => `<line x1="0" x2="${w}" y1="${Y(l.v).toFixed(1)}" y2="${Y(l.v).toFixed(1)}" class="${l.c}"/><text x="${w - 4}" y="${(Y(l.v) - 4).toFixed(1)}" text-anchor="end" class="${l.c}t">${l.label} ${money(l.v)}</text>`).join('')}
    <path d="${path}" class="pl"/><circle cx="${X(ys.length - 1).toFixed(1)}" cy="${Y(ys.at(-1)).toFixed(1)}" r="5" class="now"/></svg>
    `;
}
function buySheet(id) {
  const b = st.buylist.find((x) => x.id === id); if (!b) return false;
  const px = lastClose(b.ticker), z = E.zoneStatus(px, b.zoneLow, b.zoneHigh), rr = E.rewardRisk(b.zoneHigh, b.stop, b.target), idea = b.idea && entries().find((j) => j.id === b.idea);
  const cell = (k, v) => `<div class="cell"><span class="grow">${k}</span><b class="num">${v}</b></div>`;
  openSheet(`<section class="hero"><p class="cap">Buylist · added ${short(b.added)}${b.setup ? ' · ' + esc(b.setup) : ''}</p><h1 class="val" id="sheet-h">${esc(b.ticker)}</h1>
      <p class="chg">${px != null ? money(px) : '—'} ${z ? `<span class="zst ${z.state}">${z.state === 'in' ? 'In your zone' : `${z.pct.toFixed(1)}% ${z.state} your zone`}</span>` : ''}</p></section>
    <section class="section"><div class="eqc">${levelChart(b.ticker, { zone: [b.zoneLow, b.zoneHigh], lines: [...(b.stop != null ? [{ v: b.stop, c: 'stopl', label: 'Stop' }] : []), ...(b.target != null ? [{ v: b.target, c: 'tgtl', label: 'Target' }] : [])] })}</div></section>
    <section class="section"><div class="actions"><button type="button" class="btn primary" data-buylog="${esc(b.id)}">Log the buy</button><button type="button" class="btn" data-buyedit="${esc(b.id)}">Edit plan</button><button type="button" class="btn" data-stock="${esc(b.ticker)}">${esc(b.ticker)} page</button></div>
      </section>
    <section class="section"><div class="shead"><h2>Plan</h2></div><div class="group">
      ${b.why ? `<div class="entry"><p class="thesis" style="margin-top:0">“${esc(b.why)}”</p>${idea ? `<button type="button" class="link" data-entry="${esc(idea.id)}" style="margin-top:6px">From your idea on ${short(idea.date)} ›</button>` : ''}</div>` : ''}
      ${cell('Buy zone', `${money(b.zoneLow)}–${money(b.zoneHigh)}`)}${cell('Shares', b.shares)}${cell('Cost at top of zone', money(b.zoneHigh * b.shares))}
      ${cell('Stop', b.stop != null ? money(b.stop) : '<span class="down">None set</span>')}${cell('Max loss at stop', b.stop != null ? `<span class="down">${money((b.zoneHigh - b.stop) * b.shares)}</span>` : '—')}
      ${cell('Target', b.target != null ? money(b.target) : '—')}${cell('Reward : risk', rr != null ? `${rr.toFixed(1)} : 1` : '—')}</div>
      </section>
    <section class="section"><button type="button" class="btn" data-buydel="${esc(b.id)}" style="width:100%;color:var(--red-ink)">Remove from buylist</button></section>`, { title: 'Buylist' });
  return true;
}
function buyFormSheet() {
  const dr = st.buyDraft || {}, edit = dr.editId && st.buylist.find((x) => x.id === dr.editId), v = (k) => esc(dr[k] ?? edit?.[k] ?? '');
  const px = lastClose((dr.ticker || edit?.ticker || '').toUpperCase());
  openSheet(`<p class="foot" style="padding:4px 4px 12px">Plan a buy before you make it: where you’d buy, where you’d be wrong, and what you’re aiming for.${px != null ? ` Last close: ${money(px)}.` : ''}</p>
    <form class="form" data-buy novalidate><div class="group">
      <label class="cell"><span class="lab">Ticker</span><input name="ticker" list="tku" autocomplete="off" maxlength="7" style="text-transform:uppercase" value="${v('ticker')}" placeholder="AMD" aria-describedby="err-ticker"></label>
      <label class="cell"><span class="lab">Buy zone from</span><input name="zoneLow" type="number" inputmode="decimal" step="any" min="0" value="${v('zoneLow')}" placeholder="$" aria-describedby="err-zoneLow"></label>
      <label class="cell"><span class="lab">to</span><input name="zoneHigh" type="number" inputmode="decimal" step="any" min="0" value="${v('zoneHigh')}" placeholder="$"></label>
      <label class="cell"><span class="lab">Stop</span><input name="stop" type="number" inputmode="decimal" step="any" min="0" value="${v('stop')}" placeholder="Wrong below $" aria-describedby="err-stop"></label>
      <label class="cell"><span class="lab">Target</span><input name="target" type="number" inputmode="decimal" step="any" min="0" value="${v('target')}" placeholder="Optional $" aria-describedby="err-target"></label>
      <label class="cell"><span class="lab">Shares</span><input name="shares" type="number" inputmode="decimal" step="any" min="0" value="${v('shares')}" aria-describedby="err-shares"></label>
      <label class="cell"><span class="lab">Setup</span><select name="setup"><option value="">Optional</option>${S.SETUPS.map((x) => `<option${(dr.setup ?? edit?.setup) === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
    </div><datalist id="tku">${S.UNIVERSE.map((u) => `<option value="${u.ticker}">${esc(u.name)}</option>`).join('')}</datalist>
    ${['ticker', 'zoneLow', 'stop', 'target', 'shares'].map((k) => `<p class="ferr" id="err-${k}" hidden></p>`).join('')}
    <div class="group" style="margin-top:14px"><label class="cell stack"><span class="lab">Why</span><textarea name="why" maxlength="240" placeholder="One line on why you’d buy.">${v('why')}</textarea></label></div>
    <button class="btn primary" type="submit" style="margin-top:18px">${edit ? 'Save plan' : 'Add to buylist'}</button></form>`, { title: edit ? 'Edit plan' : 'Plan a buy' });
  return true;
}

// ---------- first run ----------
const TAB_ICONS = { journal: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 19h4"/>', today: '<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>', radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l5.5-5.5"/>' };
const tabIcon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAB_ICONS[k]}</svg>`;
function welcomeSheet() {
  const step = st.wstep || 0, dots = `<div class="wdots" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>`;
  const body = step === 0 ? `<div class="whero"><img class="wlogo-img" src="img/syft-logo.png" alt="SYFT by Flyte Financials"><h1 id="sheet-h">Welcome to SYFT</h1><p class="sec2">SYFT helps you answer one question: is my reason for owning this still true?</p></div>
      <div class="group">${[['today', 'Today', 'Each reason checked against the number you said would prove you wrong, then your portfolio.'], ['journal', 'Journal', 'Every trade, and whether you were right or just lucky.'], ['radar', 'Syft', 'What’s coming that could test your reasons, plus a watchlist and trades by insiders and Congress.']].map(([k, t, d]) => `<div class="cell">${k === 'radar' ? '<span class="wic"><img class="tabmark" src="img/syft-mark.png" alt="" style="width:22px;height:22px;margin:0"></span>' : `<span class="wic">${tabIcon(k)}</span>`}<span class="grow"><span class="t">${t}</span><span class="s" style="display:block">${d}</span></span></div>`).join('')}</div>
      <div class="wbtns"><button type="button" class="btn primary" data-onb="demo">Explore the demo account</button><button type="button" class="btn" data-onb="fresh">Start fresh</button></div>
      <p class="foot" style="text-align:center">The demo follows Maya, 26, who has been investing since 2018. Prices, news and filings are real. Company growth numbers are samples.</p>`
    : step === 1 ? `<div class="whero"><h1 id="sheet-h">Connect your brokerage</h1><p class="sec2">SYFT reads your trades so your journal fills itself. It can never place orders.</p></div>
      <div class="group"><button type="button" class="cell" data-onb="connect"><span class="wic rh" aria-hidden="true">R</span><span class="grow"><span class="t">Robinhood</span><span class="s" style="display:block">Read-only · in this demo, connecting loads Maya’s account</span></span><span class="chev"></span></button>
        <div class="cell"><span class="wic" aria-hidden="true">＋</span><span class="grow"><span class="t">More brokerages</span><span class="s" style="display:block">Schwab, Fidelity and Webull are planned.</span></span></div></div>
      <div class="wbtns"><button type="button" class="btn" data-onb="skip">Skip, I’ll log trades myself</button></div>`
    : step === 2 ? `<div class="whero"><h1 id="sheet-h">Pick stocks to watch</h1><p class="sec2">They go on your Syft watchlist. You can change this any time.</p></div>
      <div class="chips wpick">${S.UNIVERSE.filter((u) => u.ticker !== 'SPY').map((u) => `<button type="button" class="chip big" data-onbwatch="${u.ticker}" aria-pressed="${watching(u.ticker)}"><b>${u.ticker}</b> ${esc(u.name)}</button>`).join('')}</div>
      <div class="wbtns"><button type="button" class="btn primary" data-onb="next">Continue${st.watch.length ? ` with ${st.watch.length}` : ''}</button></div>`
    : `<div class="whero"><h1 id="sheet-h">Follow people</h1><p class="sec2">See their trades from public filings, even in stocks you don’t own.</p></div>
      <div class="group">${S.people.map((p) => { const on = st.followed.includes(p.id); return `<div class="wf" style="padding:10px 14px">${personAv(p, 'sm')}<span class="grow wfn" style="cursor:default"><b>${esc(p.name)}</b><span class="s">${esc(p.role)}</span></span><button type="button" class="fbtn${on ? ' on' : ''}" data-follow="${p.id}" aria-pressed="${on}">${on ? 'Following' : 'Follow'}</button></div>`; }).join('')}</div>
      <div class="wbtns"><button type="button" class="btn primary" data-onb="done">Finish</button></div>`;
  openSheet(`${dots}${body}`, { title: step ? `Step ${step} of 3` : 'SYFT' });
  $('#sheet-close').textContent = step ? '‹ Back' : 'Skip';
  return true;
}
function emptyStart(where) {
  return `<section class="section"><div class="empty"><h2>${where === 'today' ? 'No stocks yet' : 'Nothing here yet'}</h2><p class="sec2">${where === 'today' ? 'Log a trade and your portfolio, report and Syft fill in. Or plan a buy first.' : 'Start with an idea or a trade.'}</p>
    <div class="group" style="margin-top:12px;text-align:left">
      <button type="button" class="cell" data-newtrade><span class="wic" aria-hidden="true">＋</span><span class="grow"><span class="t">Log your first trade</span><span class="s" style="display:block">A buy you made in your brokerage</span></span><span class="chev"></span></button>
      <button type="button" class="cell" data-buynew=""><span class="wic" aria-hidden="true">◎</span><span class="grow"><span class="t">Plan a buy</span><span class="s" style="display:block">Buy zone, stop and target</span></span><span class="chev"></span></button>
      <a class="cell" href="#watchlist"><span class="wic" aria-hidden="true">⌕</span><span class="grow"><span class="t">Search stocks</span><span class="s" style="display:block">Build your watchlist on Syft</span></span><span class="chev"></span></a>
      <button type="button" class="cell" data-onb="demo"><span class="wic" aria-hidden="true">✦</span><span class="grow"><span class="t">Explore Maya’s demo account</span><span class="s" style="display:block">See everything filled in</span></span><span class="chev"></span></button>
    </div></div></section>`;
}

// ---------- Plan: risk test → profile → styles from famous investors; portfolio risk; goal math ----------
const PDESC = { Conservative: 'You care most about not losing money. Steadier mixes with more bonds tend to fit.', Moderate: 'You want growth but not big swings. Balanced mixes of stocks and bonds tend to fit.', Growth: 'You can ride out drops for long-term growth. Mostly-stock mixes tend to fit.', Aggressive: 'You accept big swings for big upside. Stock-heavy approaches tend to fit, and so does a plan for when you’re wrong.' };
const MIXC = { stock: 'var(--tint)', bond: '#3b82f6', gold: 'var(--gold)', other: '#14b8a6', pick: '#ec4899' };
function goalOut() {
  const g = st.plan, rates = [0.03, 0.06, 0.09], need = E.monthlyNeeded(g.goal, g.start ?? 0, g.years, 0.06);
  return `<div class="gout">${rates.map((r) => { const v = E.futureValue(g.start ?? 0, g.monthly, g.years, r); return `<div class="${v >= g.goal ? 'ok' : ''}"><small>If returns averaged ${r * 100}%</small><b>${money(v)}</b><span>${v >= g.goal ? 'reaches your goal' : `${money(g.goal - v)} short`}</span></div>`; }).join('')}</div>
    <p class="gneed">To reach <b>${money(g.goal)}</b> in ${g.years} year${g.years === 1 ? '' : 's'} at an assumed 6% a year, you’d add about <b>${money(need)}</b> a month.</p>`;
}
function planView() {
  const pl = st.plan, ans = pl.answers || [];
  if (pl.retake || ans.length < S.QUIZ.length) {
    const i = Math.min(ans.length, S.QUIZ.length - 1), q = S.QUIZ[i];
    return `<section class="section"><div class="quiz"><div class="qbar" aria-hidden="true"><i style="width:${(i / S.QUIZ.length) * 100}%"></i></div><p class="cap">Risk test · question ${i + 1} of ${S.QUIZ.length}</p>
      <h2 id="quiz-q">${esc(q.q)}</h2><div class="qopts" role="group" aria-labelledby="quiz-q">${q.a.map((t, k) => `<button type="button" class="qopt" data-quiz="${k + 1}">${esc(t)}</button>`).join('')}</div>
      <div class="qfoot">${i ? '<button type="button" class="link" data-quizback>‹ Back</button>' : '<span></span>'}<span class="sec2">About a minute · answers stay in this browser</span></div>
      </div></section>`;
  }
  const rp = E.riskProfile(ans), prof = rp.profile, k = E.PROFILES.indexOf(prof), day = today();
  const ser = st.holdings.length ? E.portfolioSeries(st.holdings, D, C, day, '3M') : [], rc = E.riskCheck(ser, E.rebase(ser, D, C.SPY)), w = W();
  const big = Object.entries(w).sort((a, b) => b[1] - a[1])[0], secs = [...new Set(st.holdings.map((h) => S.SECTORS[h.ticker] || 'Other'))];
  const cmp = rc && rc.level ? E.PROFILES.indexOf(rc.level) - k : null;
  const styles = [...S.STYLES].sort((a, b) => Math.abs(E.PROFILES.indexOf(a.fit) - k) - Math.abs(E.PROFILES.indexOf(b.fit) - k));
  if (pl.start == null && st.holdings.length) pl.start = +ser.at(-1)?.v.toFixed(0) || 0;
  return `<section class="section"><div class="prof"><p class="cap">Your risk profile</p><h2>${prof}</h2>
      <div class="pscale" aria-label="${prof}, ${k + 1} of 4">${E.PROFILES.map((p, i) => `<span class="${i === k ? 'on' : ''}">${p}</span>`).join('')}</div>
      <p class="sec2" style="margin-top:10px">${PDESC[prof]}</p><button type="button" class="link" data-quizretake style="margin-top:8px">Retake the test</button></div></section>
    ${rc ? `<section class="section"><div class="shead"><h2>How risky your portfolio is now</h2><span class="ptag p-${rc.level}">${rc.level}</span></div>
      <div class="metrics rmet"><div><small>Daily swing</small><b>${rc.daily.toFixed(1)}%</b><span>S&amp;P 500 ${rc.benchDaily.toFixed(1)}%</span></div><div><small>Biggest drop</small><b class="down">${rc.drawdown.toFixed(1)}%</b><span>S&amp;P 500 ${rc.benchDrawdown.toFixed(1)}%</span></div>
        <div><small>Largest position</small><b>${big ? pct0(big[1]) : '—'}</b><span>${big ? big[0] : ''}</span></div><div><small>Holdings</small><b>${st.holdings.length}</b><span>${secs.length} industr${secs.length === 1 ? 'y' : 'ies'}</span></div></div>
      <div class="group" style="margin-top:10px"><div class="cell"><span class="grow"><span class="t">${cmp > 0 ? 'Your portfolio swings more than your answers suggest you’re comfortable with.' : cmp < 0 ? 'Your portfolio is calmer than your answers allow.' : 'Your portfolio’s swings line up with your answers.'}</span>
        <span class="s" style="display:block">It moves about ${rc.ratio.toFixed(1)}× as much as the S&amp;P 500 day to day, which looks ${rc.level.toLowerCase()}. ${st.holdings.length < 10 ? `With ${st.holdings.length} stocks, one company’s news can move the whole account.` : ''} Industries: ${secs.join(', ')}.</span></span></div></div>
      </section>` : ''}
    <section class="section"><div class="shead"><h2>Styles to study</h2><span class="sec2" style="font-size:14px">From famous investors</span></div><div class="styles">${styles.map((x) => {
      const stock = x.mix.filter((m) => m[2] === 'stock' || m[2] === 'pick').reduce((a, m) => a + m[1], 0);
      return `<article class="style${x.fit === prof ? ' fits' : ''}"><div class="sth"><div><h3>${esc(x.name)}</h3><p class="sec2">${esc(x.who)}</p></div><span class="ptag p-${x.fit}">${x.fit === prof ? 'Fits your answers' : x.fit}</span></div>
        <div class="mixbar" role="img" aria-label="${esc(x.mix.map((m) => `${m[0]} ${m[1]}%`).join(', '))}">${x.mix.map((m) => `<i style="width:${m[1]}%;background:${MIXC[m[2]]}"></i>`).join('')}</div>
        <ul class="mixl">${x.mix.map((m) => `<li><i style="background:${MIXC[m[2]]}"></i>${esc(m[0])}<b>${m[1]}%</b></li>`).join('')}</ul>
        <p class="stidea">${esc(x.idea)}</p>
        ${st.holdings.length ? `<p class="stcmp"><b>Compared with yours:</b> ${stock}% in stocks${x.mix.some((m) => m[2] === 'bond') ? ` and ${x.mix.filter((m) => m[2] === 'bond').reduce((a, m) => a + m[1], 0)}% in bonds` : ''}, mostly through funds that hold hundreds of companies. Yours is 100% in ${st.holdings.length} individual stock${st.holdings.length === 1 ? '' : 's'}.</p>` : ''}
        </article>`; }).join('')}</div>
      </section>
    <section class="section"><div class="shead"><h2>Goal estimator</h2></div><form class="form goal" data-goal novalidate><div class="group">
      <label class="cell"><span class="lab">Goal</span><input name="goal" type="number" inputmode="decimal" min="0" step="100" value="${pl.goal}"></label>
      <label class="cell"><span class="lab">Years</span><input name="years" type="number" inputmode="numeric" min="1" max="50" value="${pl.years}"></label>
      <label class="cell"><span class="lab">Starting with</span><input name="start" type="number" inputmode="decimal" min="0" step="10" value="${pl.start ?? 0}"></label>
      <label class="cell"><span class="lab">Adding each month</span><input name="monthly" type="number" inputmode="decimal" min="0" step="10" value="${pl.monthly}"></label></div></form>
      <div id="goalout" aria-live="polite">${goalOut()}</div>
      </section>`;
}
// ---------- What-if: stress-test the portfolio (and planned buys) ----------
const COMFORT = { Conservative: -10, Moderate: -20, Growth: -30, Aggressive: -40 };
const PRESETS = [
  { id: 'm10', label: 'Market −10%', mkt: -10 }, { id: 'm20', label: 'Market −20%', mkt: -20 },
  { id: 'covid', label: '2020 crash', mkt: -34, note: 'S&P 500 fell about 34% from Feb 19 to Mar 23, 2020.' },
  { id: 'tech22', label: '2022 tech selloff', mkt: -25, over: { AMD: -25, NVDA: -25, MSFT: -15, META: -20, AMZN: -15, AAPL: -10 }, note: 'In 2022 the S&P 500 fell about 19% and the Nasdaq about 33%. Modeled as the market −25% plus extra for tech.' },
  { id: 'chips', label: 'Big Tech selloff', mkt: 0, over: { AAPL: -20, MSFT: -20, AMZN: -20, META: -20 }, note: 'Only the big tech names fall 20%.' },
  { id: 'biggest', label: 'Biggest stock −30%', mkt: 0, big: -30 },
  { id: 'rally', label: 'Market +15%', mkt: 15 },
];
const betaOf = (t) => (C[t] && C.SPY ? Math.max(0, Math.min(3, E.beta(E.rangeSeries(D, C[t], today(), '3M').map((p) => p.v), E.rangeSeries(D, C.SPY, today(), '3M').map((p) => p.v)) ?? 1)) : 1);
function wiPositions() {
  const pos = st.holdings.filter((h) => C[h.ticker]).map((h) => ({ ticker: h.ticker, value: h.shares * lastClose(h.ticker), kind: 'hold', stop: E.positions(entries(), lastClose, today()).find((p) => p.status === 'open' && p.ticker === h.ticker)?.stop ?? null, shares: h.shares }));
  if (st.wi.buy) for (const b of st.buylist.filter((x) => C[x.ticker])) pos.push({ ticker: b.ticker, value: b.zoneHigh * b.shares, kind: 'buy', stop: b.stop, shares: b.shares, price: b.zoneHigh });
  return pos;
}
function wiOut() {
  const w = st.wi, pos = wiPositions(); if (!pos.length) return '<div class="cell"><span class="sec2">Add a stock or a planned buy to stress-test it.</span></div>';
  const r = E.stress(pos, (t) => Math.max(-100, betaOf(t) * w.mkt + (w.over[t] || 0))), prof = E.riskProfile(st.plan.answers || [])?.profile, lim = prof ? COMFORT[prof] : null;
  const mx = Math.max(...r.rows.map((x) => Math.abs(x.chg)), 1), stops = r.rows.filter((x) => x.stop != null && (x.kind === 'hold' ? lastClose(x.ticker) : x.price) * (1 + x.move / 100) <= x.stop);
  return `<div class="wibig"><div><small>Portfolio after</small><b>${money(r.after)}</b></div><div class="${dir(r.chg)}"><small>Change</small><b>${sMoney(r.chg)}</b><span>${sPct(r.pct, 1)}</span></div></div>
    ${lim != null ? `<div class="wigauge" role="img" aria-label="Drop of ${Math.abs(r.pct).toFixed(1)}% against a ${Math.abs(lim)}% comfort line for a ${prof} profile"><div class="wigt"><i class="${r.pct < lim ? 'over' : ''}" style="width:${Math.min(100, Math.max(0, -r.pct) / 50 * 100)}%"></i><b style="left:${Math.abs(lim) / 50 * 100}%"></b></div>
      <p class="sec2">${r.pct >= 0 ? 'No drop in this scenario.' : r.pct < lim ? `Deeper than the roughly ${Math.abs(lim)}% drop a ${prof.toLowerCase()} profile is usually comfortable with.` : `Within the roughly ${Math.abs(lim)}% drop a ${prof.toLowerCase()} profile is usually comfortable with.`}</p></div>`
      : '<p class="sec2" style="margin:8px 0">Take the risk test in Plan to see your comfort line here.</p>'}
    <div class="wibars">${r.rows.map((x) => `<div class="wib"><b>${x.ticker}${x.kind === 'buy' ? '<small> planned</small>' : ''}</b><span class="wibt"><i class="${dir(x.chg)}" style="width:${Math.abs(x.chg) / mx * 50}%;${x.chg < 0 ? 'right:50%' : 'left:50%'}"></i></span><span class="${dir(x.chg)}">${sMoney(x.chg)}</span><small class="sec2">${sPct(x.move, 1)}</small></div>`).join('')}</div>
    ${stops.length ? `<div class="group" style="margin-top:10px">${stops.map((x) => `<div class="cell"><span class="ak k-stop">Stop</span><span class="grow"><span class="t">${x.ticker} would be below your ${money(x.stop)} stop</span><span class="s" style="display:block">Your plan says that’s where your reason is wrong.</span></span></div>`).join('')}</div>` : ''}`;
}
function whatifView() {
  const w = st.wi, pos = wiPositions(), tick = [...new Set(pos.map((p) => p.ticker))], pre = PRESETS.find((p) => p.id === w.preset);
  return `<section class="section"><div class="wih"><h2>Simulator</h2><p class="sec2">Move the market or any stock and see what happens to your money, your comfort line and your stops. Brokerages show what happened; this shows what could.</p></div>
      <div class="chips" style="margin-top:12px">${PRESETS.map((p) => `<button type="button" class="chip" data-wipreset="${p.id}" aria-pressed="${w.preset === p.id}">${p.label}</button>`).join('')}<button type="button" class="chip" data-wipreset="reset">Reset</button></div>
      ${pre?.note ? `` : ''}</section>
    <div class="cols" style="margin-top:14px"><div>
      <section class="section" style="margin-top:0"><form class="wiform" data-wi><div class="group">
        <label class="cell wis"><span class="grow"><span class="t">S&amp;P 500 moves</span><span class="s" style="display:block">Each stock moves by its beta: how much it has tended to move with the market</span></span><output id="wi-mkt-v">${sPct(w.mkt, 0)}</output><input type="range" name="mkt" min="-40" max="30" step="1" value="${w.mkt}" aria-label="S&P 500 move"></label>
        ${tick.map((t) => `<label class="cell wis"><span class="grow"><span class="t">${t} extra</span><span class="s" style="display:block">Beta ${betaOf(t) >= 3 ? '3.00 (capped)' : betaOf(t).toFixed(2)} · on top of the market</span></span><output id="wi-${t}-v">${sPct(w.over[t] || 0, 0)}</output><input type="range" name="over_${t}" min="-60" max="60" step="1" value="${w.over[t] || 0}" aria-label="${t} extra move"></label>`).join('')}
        <label class="cell"><span class="grow"><span class="t">Include my buylist</span><span class="s" style="display:block">As if your planned buys were filled at the top of their zones</span></span><input type="checkbox" name="buy" ${w.buy ? 'checked' : ''} class="tgl"></label>
      </div></form></section>
    </div><div class="stick"><section class="section" style="margin-top:0"><div class="wiout" id="wiout" aria-live="polite">${wiOut()}</div></section></div></div>`;
}

// ---------- Pre-trade checks: what a brokerage confirmation doesn't tell you ----------
function guardHTML(dr) {
  if ((dr.type || 'idea') !== 'trade') return '';
  const t = { side: dr.side || 'buy', ticker: String(dr.ticker || '').trim().toUpperCase(), shares: Number(dr.shares), price: Number(dr.price), date: dr.date || today(), stop: Number(dr.stop) || null, feeling: dr.feeling || '', setup: dr.setup || '' };
  if (!t.ticker || !(t.shares > 0) || !(t.price > 0)) return `<div class="guard"><p class="gh">Before you save</p><p class="sec2">Enter a ticker, shares and price to see what this trade does to your portfolio.</p></div>`;
  const out = [], add = (lvl, title, body) => out.push({ lvl, title, body }), val = t.shares * t.price;
  const hv = Object.fromEntries(st.holdings.filter((h) => C[h.ticker]).map((h) => [h.ticker, h.shares * lastClose(h.ticker)])), tot0 = Object.values(hv).reduce((a, b) => a + b, 0);
  if (t.side === 'buy') {
    const after = { ...hv, [t.ticker]: (hv[t.ticker] || 0) + val }, tot = tot0 + val, wt = after[t.ticker] / tot, sec = S.SECTORS[t.ticker];
    if (wt > 0.25) add('warn', `${t.ticker} would be ${pct0(wt)} of your portfolio`, `One company’s news would move a quarter or more of your money.${tot0 ? ` It’s ${pct0((hv[t.ticker] || 0) / tot0)} now.` : ''}`);
    if (sec && tot0) { const sw = Object.entries(after).filter(([k]) => S.SECTORS[k] === sec).reduce((a, [, v]) => a + v, 0) / tot; const peers = Object.keys(after).filter((k) => S.SECTORS[k] === sec && k !== t.ticker);
      if (peers.length && sw > 0.3) add('warn', `${pct0(sw)} of your portfolio would be in ${sec.toLowerCase()}`, `With ${peers.join(', ')}. Stocks in the same industry often fall together.`); }
    if (C[t.ticker] && st.holdings.length) { const ps = E.portfolioSeries(st.holdings, D, C, today(), '3M').map((p) => p.v), ts = E.rangeSeries(D, C[t.ticker], today(), '3M').map((p) => p.v), cr = ps.length === ts.length ? E.correlation(ts, ps) : null;
      if (cr != null) add(cr > 0.6 ? 'warn' : 'ok', cr > 0.6 ? `${t.ticker} moves a lot like your portfolio` : cr < 0.3 ? `${t.ticker} moves differently from your portfolio` : `${t.ticker} moves partly with your portfolio`, `Correlation ${cr.toFixed(2)} over the last 3 months of daily moves (1 = moves together, 0 = unrelated). ${cr > 0.6 ? 'It adds little diversification.' : 'It adds some diversification.'}`); }
    if (!t.stop) { const ns = E.positions(entries(), lastClose, today()).filter((p) => p.status === 'closed' && p.stop == null); add('warn', 'No stop set', ns.length ? `Your closed trades without a stop: ${ns.length}, ${sMoney(ns.reduce((a, p) => a + p.pl, 0))}.` : 'Decide where your reason is wrong before you buy.'); }
    else if (tot0) { const risk = (t.price - t.stop) * t.shares; if (risk > 0) add(risk / (tot0 + val) > 0.02 ? 'warn' : 'ok', `Risking ${money(risk)} to your stop`, `${(risk / (tot0 + val) * 100).toFixed(1)}% of your portfolio. Many traders keep this under 1–2% per trade.`); }
  }
  const js = E.journalStats(E.positions(entries(), lastClose, today()));
  if (t.feeling) { const g = js.byFeeling.find((x) => x.key === t.feeling); if (g && g.pl < 0) add('warn', `Your “${t.feeling}” trades: ${g.n}, ${sMoney(g.pl)}`, `${g.wins} of ${g.n} won. Worth a second look before acting on this feeling.`); }
  if (t.setup) { const g = js.bySetup.find((x) => x.key === t.setup); if (g) add(g.pl < 0 ? 'warn' : 'ok', `Your “${t.setup}” trades: ${g.n}, ${sMoney(g.pl)}`, `${g.wins} of ${g.n} won.`); }
  for (const c of S.calendar.filter((x) => x.date >= t.date && E.daysBetween(t.date, x.date) <= 14)) {
    if (c.ticker === t.ticker) add('warn', `${t.ticker} reports ${E.daysBetween(t.date, c.date) === 0 ? 'today' : `in ${E.daysBetween(t.date, c.date)} days`} (${short(c.date)})`, 'Earnings days often bring the biggest moves of the quarter, in either direction.');
    else if (c.impact === 'high' && c.kind === 'macro' && E.daysBetween(t.date, c.date) <= 3) add('info', `${c.title} ${E.daysBetween(t.date, c.date) === 0 ? 'today' : `on ${short(c.date)}`}`, 'A big scheduled release can move the whole market.');
  }
  const tx = E.taxCheck(entries(), t);
  if (t.side === 'sell' && tx.lots.length) {
    add(tx.gain >= 0 ? 'info' : 'warn', `${tx.gain >= 0 ? 'Gain' : 'Loss'} of about ${money(Math.abs(tx.gain))} on the shares sold`, tx.shortShares ? `${+tx.shortShares.toFixed(4)} of ${+t.shares.toFixed(4)} shares held a year or less: short-term, taxed like income in the US.${tx.longDate ? ` They turn long-term on ${short(tx.longDate)}.` : ''}` : 'All shares held over a year: long-term rates apply in the US.');
    if (tx.wash?.kind === 'recent-buy') add('warn', 'Wash sale', `You bought ${t.ticker} on ${short(tx.wash.buy.date)}, within 30 days. A loss here would likely be disallowed for taxes and added to those shares’ cost.`);
    else if (tx.wash) add('info', `Wash-sale window until ${short(tx.wash.until)}`, `Buying ${t.ticker} back before then would likely disallow this loss for taxes.`);
  }
  if (t.side === 'buy' && tx.wash) add('warn', 'Wash sale', `You sold ${t.ticker} at a ${money(Math.abs(tx.wash.loss))} loss on ${short(tx.wash.sale.date)}. Buying within 30 days (until ${short(tx.wash.until)}) would likely disallow that loss for taxes.`);
  const n = out.filter((x) => x.lvl === 'warn').length;
  return `<div class="guard"><p class="gh">Before you save <span class="${n ? 'gwarn' : 'gok'}">${n ? `${n} thing${n === 1 ? '' : 's'} to check` : 'No red flags'}</span></p>
    ${out.map((x) => `<div class="gr g-${x.lvl}"><i aria-hidden="true">${x.lvl === 'warn' ? '!' : x.lvl === 'ok' ? '✓' : 'i'}</i><div><b>${esc(x.title)}</b><span>${esc(x.body)}</span></div></div>`).join('')}
    <p class="foot" style="padding:6px 0 0">Simplified US tax rules, not tax advice.</p></div>`;
}
// ---------- Learn: books matched to your profile and your own mistakes ----------
function learnView() {
  const prof = E.riskProfile(st.plan.answers || [])?.profile, ps = E.positions(entries(), lastClose, today()).filter((p) => p.status === 'closed');
  const tags = {}; for (const p of ps) { for (const m of reviewOf(p.id)?.mistakes || []) (tags[m] ||= []).push(p); for (const l of p.legs) if (l.feeling) (tags[l.feeling] ||= []).includes(p) || tags[l.feeling].push(p); }
  const books = S.BOOKS.map((b) => { const why = [];
    if (prof && b.for.includes(prof)) why.push(`Fits your ${prof.toLowerCase()} profile`);
    for (const t of b.for) if (tags[t]) { const pl = tags[t].reduce((a, p) => a + p.pl, 0); why.push(`“${t}” on ${tags[t].length} trade${tags[t].length === 1 ? '' : 's'} (${sMoney(pl)})`); }
    return { ...b, why, score: why.length + (b.for.includes('any') ? 0.5 : 0) }; }).sort((a, b) => b.score - a.score);
  const hue = (s2) => [...s2].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return `<section class="section"><div class="shead"><h2>Books for you</h2><span class="sec2" style="font-size:14px">${prof ? `${prof} · ` : ''}from your journal</span></div>
      ${prof ? '' : '<div class="group" style="margin-bottom:10px"><button type="button" class="cell" data-jtab="plan"><span class="grow"><span class="t">Take the risk test</span><span class="s" style="display:block">Picks get sharper once SYFT knows your profile.</span></span><span class="chev"></span></button></div>'}
      <div class="books">${books.map((b) => `<article class="book"><div class="bcover" style="--h:${hue(b.title)}" aria-hidden="true"><span>${esc(b.title)}</span></div><div class="bbody"><h3>${esc(b.title)}</h3><p class="sec2">${esc(b.author)} · ${b.year}</p><p class="bidea">${esc(b.idea)}</p>
        ${b.why.length ? `<div class="bwhy">${b.why.map((x) => `<span class="wchip buy">${esc(x)}</span>`).join('')}</div>` : ''}<a class="ext" href="https://openlibrary.org/search?q=${encodeURIComponent(b.title + ' ' + b.author)}" target="_blank" rel="noopener">Find it</a></div></article>`).join('')}</div></section>
    <section class="section"><div class="shead"><h2>Ideas in a minute</h2></div><div class="lessons">${[
      ['Position size', 'Decide how much you could lose on a trade before you enter. Your stop and share count set that number.'],
      ['Diversification', 'Owning many unrelated companies means one bad report can’t sink you. Index funds do this for you.'],
      ['Stops', 'A stop is the price where your reason is wrong. Writing it down first makes it easier to follow.'],
      ['Costs and time', 'Fees and frequent trading add up. Time in the market lets compounding work.']].map(([t, d]) => `<div class="lesson"><h3>${t}</h3><p class="sec2">${d}</p></div>`).join('')}</div></section>`;
}
const reviewOf = (id) => st.reviews[id] || (isDemo() ? S.reviews[id] : null) || null;
function posRow(p) {
  const rv = reviewOf(p.id), cls = dir(p.pl);
  return `<button type="button" class="tr" role="listitem" data-pos="${esc(p.id)}" id="pos-${esc(p.id)}">
    <span class="tr1"><b class="tk">${esc(p.ticker)}</b>${p.setup ? `<span class="stag">${esc(p.setup)}</span>` : ''}${verdictOf(p) ? `<span class="vtag v-${verdictOf(p)}">${VERDICT[verdictOf(p)][0]}</span>` : ''}${p.legs.some((l) => l.feeling === 'FOMO' || l.feeling === 'Scared') ? `<span class="stag warn">${esc(p.legs.find((l) => l.feeling === 'FOMO' || l.feeling === 'Scared').feeling)}</span>` : ''}</span>
    <span class="tr2">${short(p.opened)} → ${p.closed ? short(p.closed) : 'open'} · ${p.holdDays}d · ${p.status === 'closed' ? p.bought : p.qty} sh @ ${money(p.avgEntry)}${p.status === 'closed' ? ` → ${money(p.avgExit)}` : p.last != null ? ` · now ${money(p.last)}` : ''}</span>
    <span class="trp"><b class="${cls}">${sMoney(p.pl)}</b><small class="${cls}">${p.pct == null ? '' : sPct(p.pct, 1)}${p.r != null ? ` · ${p.r >= 0 ? '+' : '−'}${Math.abs(p.r).toFixed(1)}R` : ''}</small></span>
    <span class="grade ${rv?.grade ? 'g' + rv.grade : 'none'}" aria-label="${rv?.grade ? 'Grade ' + rv.grade : 'Not reviewed'}">${rv?.grade || '—'}</span><span class="chev" aria-hidden="true"></span></button>`;
}
function tradeChart(p) {
  const i0 = Math.max(0, E.sessionIndex(D, p.opened) - 6), end = p.closed || today(), i1 = Math.min(E.sessionIndex(D, today()), E.sessionIndex(D, end) + 6);
  if (!C[p.ticker] || i0 < 0 || i1 <= i0) return '<p class="sec2">No price history for this trade in the demo.</p>';
  const xs = D.slice(i0, i1 + 1), ys = C[p.ticker].slice(i0, i1 + 1), lv = [p.stop, p.target].filter((x) => x != null);
  const lo = Math.min(...ys, ...lv, ...p.legs.map((l) => l.price)) * 0.98, hi = Math.max(...ys, ...lv, ...p.legs.map((l) => l.price)) * 1.02, w = 600, h = 200;
  const X = (i) => (i / (xs.length - 1)) * w, Y = (v) => h - ((v - lo) / (hi - lo)) * h, xi = (d) => Math.max(0, E.sessionIndex(xs, d));
  const path = ys.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const band = `<rect x="${X(xi(p.opened)).toFixed(1)}" y="0" width="${Math.max(2, X(xi(end)) - X(xi(p.opened))).toFixed(1)}" height="${h}" class="hold"/>`;
  const line = (v, c, t) => `<line x1="0" x2="${w}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="${c}"/><text x="${w - 4}" y="${(Y(v) - 4).toFixed(1)}" text-anchor="end" class="${c}t">${t} ${money(v)}</text>`;
  const dots = p.legs.map((l) => `<circle cx="${X(xi(l.date)).toFixed(1)}" cy="${Y(l.price).toFixed(1)}" r="6" class="${l.side}"/>`).join('');
  return `<svg class="tchart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(p.ticker)} price ${short(xs[0])} to ${short(xs.at(-1))} with ${p.legs.length} fills marked">${band}${p.stop != null ? line(p.stop, 'stopl', 'Stop') : ''}${p.target != null ? line(p.target, 'tgtl', 'Target') : ''}<path d="${path}" class="pl"/>${dots}</svg>
    `;
}
function coachSheet() {
  const js = E.journalStats(E.positions(entries(), lastClose, today()));
  openSheet(`<section class="hero"><p class="cap">${js.n} closed trades · win rate ${js.winRate == null ? '—' : pct0(js.winRate)} · profit factor ${js.profitFactor == null ? '—' : js.profitFactor.toFixed(2)}</p><h1 class="val" style="font-size:30px" id="sheet-h">Syft’s report</h1></section>
    <section class="section"><div class="ai" data-aiwrap><div class="aih"><span>✦ Your patterns</span><button type="button" class="link" data-airefresh="${esc(K.journal())}">Refresh</button></div>
      <div class="report" data-slot="${esc(K.journal())}" data-field="report" data-render="report"></div><p class="aifine"></p></div>
      ${aiOff('Claude writes your Syft report here')}</section>
    <section class="section"><div class="group"><a class="cell" href="#journal"><span class="grow"><span class="t">Back to your trades</span><span class="s" style="display:block">Grade trades and tag mistakes to sharpen the report.</span></span><span class="chev"></span></a></div></section>`, { title: 'Syft’s report' });
  return true;
}
function posSheet(id) {
  const p = E.positions(entries(), lastClose, today()).find((x) => x.id === id); if (!p) return false;
  const rv = reviewOf(id) || { grade: null, mistakes: [], lesson: '' }, cls = dir(p.pl), risk = p.stop != null ? p.avgEntry - p.stop : null;
  const cell = (k, v) => `<div class="cell"><span class="grow">${k}</span><b class="num">${v}</b></div>`;
  openSheet(`<section class="hero"><p class="cap">${p.status === 'closed' ? 'Closed' : 'Open'} · ${short(p.opened)} → ${p.closed ? short(p.closed) : 'now'} · ${p.holdDays} day${p.holdDays === 1 ? '' : 's'}${p.setup ? ' · ' + esc(p.setup) : ''}</p>
      <h1 class="val" id="sheet-h">${esc(p.ticker)} <span class="sec2" style="font-size:20px;font-weight:600">long</span></h1><p class="chg ${cls}">${sMoney(p.pl)}${p.pct != null ? ` (${sPct(p.pct, 1)})` : ''}${p.r != null ? ` · ${p.r >= 0 ? '+' : '−'}${Math.abs(p.r).toFixed(2)}R` : ''}${p.status === 'open' ? ' unrealized' : ''}</p></section>
    <section class="section"><div class="eqc">${tradeChart(p)}</div></section>
    <section class="section"><div class="shead"><h2>Plan</h2></div><div class="group">
      <div class="entry"><p class="thesis" style="margin-top:0">“${esc(p.why)}”</p>${p.wrongIf ? `<p class="wrongif">Wrong if ${esc(lc(p.wrongIf))}</p>` : ''}</div>
      ${cell('Setup', p.setup ? esc(p.setup) : '—')}${cell('Stop', p.stop != null ? money(p.stop) : '<span class="down">None set</span>')}${cell('Target', p.target != null ? money(p.target) : '—')}
      ${cell('Risk per share', risk != null ? `${money(risk)} (${(risk / p.avgEntry * 100).toFixed(1)}%)` : '—')}${cell('Feeling at entry', p.feeling ? esc(p.feeling) : '—')}</div></section>
    <section class="section"><div class="shead"><h2>Fills</h2><span class="sec2" style="font-size:14px">${p.legs.length}</span></div><div class="group">${p.legs.map((l) => `<button type="button" class="cell" data-entry="${esc(l.id)}"><span class="side ${l.side}">${l.side === 'buy' ? 'BUY' : 'SELL'}</span><span class="grow"><span class="t">${l.shares} @ ${money(l.price)}</span><span class="s" style="display:block">${short(l.date)} · ${money(l.shares * l.price)}${l.feeling ? ' · ' + esc(l.feeling) : ''}</span></span><span class="chev"></span></button>`).join('')}</div></section>
    <section class="section"><div class="shead"><h2>Result</h2></div><div class="group">${cell('Avg entry', money(p.avgEntry))}${cell(p.status === 'closed' ? 'Avg exit' : 'Last close', p.status === 'closed' ? money(p.avgExit) : p.last != null ? money(p.last) : '—')}
      ${cell(p.status === 'closed' ? 'Realized P&amp;L' : 'Unrealized P&amp;L', `<span class="${cls}">${sMoney(p.status === 'closed' ? p.pl : p.unrealized || 0)}</span>`)}${cell('R multiple', p.r != null ? `${p.r >= 0 ? '+' : '−'}${Math.abs(p.r).toFixed(2)}R` : 'Needs a stop')}${cell('Held', `${p.holdDays} days`)}</div></section>
    ${luckSection(p)}
    <section class="section"><div class="shead"><h2>Review</h2>${rv.grade ? `<span class="grade g${rv.grade}">${rv.grade}</span>` : ''}</div><div class="group" style="padding:14px 16px;display:grid;gap:14px">
      <div><p class="lab" style="margin-bottom:8px">Grade your process, not the result</p><div class="seg" role="group" aria-label="Grade">${['A', 'B', 'C', 'D', 'F'].map((g) => `<button type="button" data-grade="${esc(id)}|${g}" aria-pressed="${rv.grade === g}">${g}</button>`).join('')}</div></div>
      <div><p class="lab" style="margin-bottom:8px">Mistakes</p><div class="chips">${S.MISTAKES.map((m) => `<button type="button" class="chip" data-mistake="${esc(id)}|${esc(m)}" aria-pressed="${rv.mistakes.includes(m)}">${esc(m)}</button>`).join('')}</div></div>
      <form data-lesson="${esc(id)}" style="display:grid;gap:8px"><label class="lab" for="lesson-${esc(id)}">Lesson</label><textarea id="lesson-${esc(id)}" name="lesson" maxlength="240" placeholder="One thing to repeat or fix next time.">${esc(rv.lesson || '')}</textarea><button class="btn small" type="submit" style="justify-self:start">Save lesson</button></form>
    </div></section>
    <section class="section"><div class="ainote" data-aiwrap data-slot="${esc(K.journal())}" data-field="notes.${esc(p.id)}"></div></section>`, { title: `${p.ticker} trade` });
  return true;
}
function entryRow(j, jr) {
  const b = entryBits(j, jr);
  return `<button type="button" class="entry tap" id="j-${esc(j.id)}" data-entry="${esc(j.id)}"><div class="eh"><span class="tk">${esc(j.ticker)}</span>${b.tag}
      ${b.idea ? '' : `<span class="sec2 num" style="font-size:14px">${j.shares} @ ${money(j.price)}</span>`}<span class="date">${short(j.date)}</span><span class="chev" aria-hidden="true"></span></div>
    <p class="thesis">“${esc(j.why)}”</p>${j.wrongIf ? `<p class="wrongif">Wrong if ${esc(lc(j.wrongIf))}</p>` : ''}
    <div class="eres">${b.res}${j.feeling ? `<span>${esc(j.feeling)}</span>` : ''}<span class="tagx">${b.src}</span></div>
    <div class="ainote" data-aiwrap data-slot="${esc(b.slot)}"${b.field ? ` data-field="${esc(b.field)}"` : ''}></div>
    ${b.idea && !b.own ? `<div class="guide" data-aiwrap data-slot="${esc(K.journal())}" data-field="guides.${esc(j.id)}" data-render="list"></div>` : ''}</button>`;
}
function entrySheet(id) {
  const j = entries().find((x) => x.id === id); if (!j) return false;
  const jr = E.journalReview(entries(), lastClose), b = entryBits(j, jr), held = st.holdings.find((h) => h.ticker === j.ticker);
  const evs = linked().filter((e) => e.tickers.includes(j.ticker) && e.date >= today());
  const others = entries().filter((x) => x.ticker === j.ticker && x.id !== j.id);
  openSheet(`<section class="hero"><p class="cap">${short(j.date)} · ${b.src}</p><h1 class="val" style="font-size:32px" id="sheet-h">${esc(j.ticker)} ${b.tag}</h1>
      ${b.idea ? '' : `<p class="chg sec2" style="font-weight:500">${j.side === 'buy' ? 'Bought' : 'Sold'} ${j.shares} shares at ${money(j.price)}</p>`}
      ${b.res ? `<div class="eres" style="font-size:15px">${b.res}</div>` : ''}</section>
    <section class="section"><div class="shead"><h2>${b.idea ? 'Thesis' : 'Why'}</h2></div><div class="group"><div class="entry"><p class="thesis" style="margin-top:0">“${esc(j.why)}”</p>${j.wrongIf ? `<p class="wrongif">Wrong if ${esc(lc(j.wrongIf))}</p>` : ''}${j.feeling ? `<p class="wrongif">Feeling: ${esc(j.feeling)}</p>` : ''}</div></div></section>
    <section class="section"><div class="ai" data-aiwrap><div class="aih"><span>✦ How it fits your holdings</span><button type="button" class="link" data-airefresh="${esc(b.slot)}">Refresh</button></div>
      <div class="aitext" data-slot="${esc(b.slot)}"${b.field ? ` data-field="${esc(b.field)}"` : ''}></div><p class="aifine"></p></div>
      ${b.idea && !b.own ? `<div class="ai guide" data-aiwrap style="margin-top:12px"><div class="report" data-slot="${esc(K.journal())}" data-field="guides.${esc(j.id)}" data-render="list"></div></div>` : ''}
      ${aiOff('Claude explains how this fits your holdings')}</section>
    <section class="section"><div class="group"><button type="button" class="cell" data-stock="${esc(j.ticker)}"><span class="grow"><span class="t">${esc(j.ticker)}${held ? ' · in your portfolio' : ' · not in your portfolio'}</span><span class="s" style="display:block">${held ? `${held.shares} shares · your reason: “${esc(held.reason.because)}”` : 'See news, filings and your ideas'}</span></span><span class="chev"></span></button></div></section>
    ${evs.length ? `<section class="section"><div class="shead"><h2>Coming up</h2></div><div class="group">${evs.map((e) => eventRow(e, { note: false })).join('')}</div></section>` : ''}
    ${others.length ? `<section class="section"><div class="shead"><h2>Other ${esc(j.ticker)} entries</h2></div><div class="group">${others.map((x) => entryRow(x, jr)).join('')}</div></section>` : ''}
    ${b.idea ? `<section class="section"><div class="actions">${buyOf(j.ticker) ? `<button type="button" class="btn" data-buy="${esc(buyOf(j.ticker).id)}">On your buylist ›</button>` : `<button type="button" class="btn primary" data-buynew="${esc(j.ticker)}|${esc(j.id)}">Plan a buy</button>`}<button type="button" class="btn" data-watch="${esc(j.ticker)}" aria-pressed="${watching(j.ticker)}">${watching(j.ticker) ? '★ Watching' : '☆ Watch'}</button></div></section>` : ''}
    ${b.own ? `<section class="section"><button type="button" class="btn" data-del="${esc(j.id)}" style="width:100%;color:var(--red-ink)">Delete entry</button></section>` : ''}`, { title: b.idea ? 'Idea' : 'Trade' });
  return true;
}

// ---------- pages ----------
const views = {
  today() {
    const day = today();
    const wl = st.watch.slice(0, 9).map(watchRow).join('');
    const watchSec = `<section class="section"><div class="shead"><h2>Watchlist</h2><a class="link" href="#watchlist" style="font-size:15px">${st.watch.length ? `See all ${st.watch.length}` : 'Add stocks'}</a></div><div class="group">${wl || '<a class="cell" href="#watchlist"><span class="grow sec2">Search stocks to watch on Syft.</span><span class="chev"></span></a>'}</div></section>`;
    if (!st.holdings.length) return `<div class="ptitle"><div><h1>Today</h1><p class="sub">${fmtDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p></div></div>
      <div class="cols"><div>${emptyStart('today')}</div><div>${watchSec}</div></div>`;
    const pt = E.portfolioToday(st.holdings, D, C, day), ser = E.portfolioSeries(st.holdings, D, C, day, st.range);
    const rc = ser.length > 1 ? ser.at(-1).v - ser[0].v : 0, rp = ser.length > 1 ? (ser.at(-1).v / ser[0].v - 1) * 100 : 0, b = E.brief(model(), day);
    const spy = E.rebase(ser, D, C[S.BENCHMARK.ticker]), sp = spy.length > 1 ? (spy.at(-1).v / spy[0].v - 1) * 100 : null, gap = sp == null ? null : rp - sp;
    const counts = b.statuses.reduce((a, s) => ((a[s.level] = (a[s.level] || 0) + 1), a), {});
    const worst = counts['at-risk'] ? 'at-risk' : counts.watch ? 'watch' : 'on-track';
    const jr = E.journalReview(entries(), lastClose), basis = st.holdings.reduce((a, h) => a + (jr.avgCost[h.ticker] ? jr.avgCost[h.ticker] * h.shares : 0), 0), withBasis = st.holdings.filter((h) => jr.avgCost[h.ticker]).reduce((a, h) => a + h.shares * lastClose(h.ticker), 0), tot = withBasis - basis;
    const w = W(), alloc = st.holdings.map((h, i) => ({ label: h.ticker, v: w[h.ticker] || 0, color: PAL[i % PAL.length] })).sort((a, c) => c.v - a.v);
    const secs = Object.entries(st.holdings.reduce((a, h) => { const k = S.SECTORS[h.ticker] || 'Other'; a[k] = (a[k] || 0) + (w[h.ticker] || 0); return a; }, {})).sort((a, c) => c[1] - a[1]);
    const prof = E.riskProfile(st.plan.answers || [])?.profile, rk = E.riskCheck(E.portfolioSeries(st.holdings, D, C, day, '3M'), E.rebase(E.portfolioSeries(st.holdings, D, C, day, '3M'), D, C.SPY));
    const nextUp = S.calendar.filter((c) => c.date >= day).map((c) => ({ c, h: E.calendarHits(c, st.holdings, st.watch.map((x) => x.ticker)) })).filter((x) => x.h.direct.length).slice(0, 5);
    return `<div class="ptitle"><div><h1>Today</h1><p class="sub">${fmtDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p></div><button type="button" class="navbtn" data-newtrade><span aria-hidden="true" style="font-size:20px;line-height:1">＋</span>Trade</button></div>
      ${st.holdings.length ? reasonBoard() : ''}
      <div class="cols tcols"><div>
        <section class="hero"><p class="cap">Investing</p><p class="val" id="pf-value">${money(pt.value)}</p>
          ${pt.stale ? `<p class="chg sec2">No new prices for ${short(day)} in the demo · ${short(pt.date)} close</p>` : `<p class="chg ${dir(pt.chg)}">${arrow(pt.chg)} ${sMoney(pt.chg)} (${sPct(pt.pct)}) <span class="sec2">Today</span></p>`}
          ${basis ? `<p class="chg ${dir(tot)}" id="pf-total">${arrow(tot)} ${sMoney(tot)} (${sPct(tot / basis * 100)}) <span class="sec2">All time</span></p>` : ''}
          <p class="chg ${dir(rc)}" id="pf-range">${arrow(rc)} ${sMoney(rc)} (${sPct(rp)}) <span class="sec2">${RANGE_WORD[st.range]}</span></p>
          ${compareSvg(ser, spy, dir(rc))}
          ${sp != null ? `<div class="bench" id="pf-bench"><span class="lgd"><i class="me ${dir(rc)}"></i>You ${sPct(rp, 1)}</span><span class="lgd"><i class="bmk"></i>S&amp;P 500 ${sPct(sp, 1)}</span><b class="${dir(gap)}">${gap >= 0 ? 'Ahead' : 'Behind'} by ${Math.abs(gap).toFixed(1)} pts</b></div>` : ''}
          ${rangeSeg('range')}
          </section>
        <section class="section" id="t-alloc"><div class="shead"><h2>Allocation</h2><a class="link" href="#plan" style="font-size:15px">Plan</a></div><div class="allocc">
          ${donut(alloc, { label: `${st.holdings.length}` })}
          <div class="alloc-l">${alloc.map((x) => `<button type="button" class="ali" data-stock="${x.label}"><i style="background:${x.color}"></i><b>${x.label}</b><span>${pct0(x.v)}</span></button>`).join('')}
            <p class="sec2" style="font-size:13px;margin-top:6px">${secs.map(([k, v]) => `${esc(k)} ${pct0(v)}`).join(' · ')}</p></div></div>
          ${rk ? `<a class="cell riskc" href="#plan"><span class="grow"><span class="t">Risk: <span class="ptag p-${rk.level}">${rk.level}</span>${prof ? ` vs your <span class="ptag p-${prof}">${prof}</span> profile` : ''}</span><span class="s" style="display:block">${prof ? (E.PROFILES.indexOf(rk.level) > E.PROFILES.indexOf(prof) ? 'Your portfolio swings more than your answers suggest. ' : E.PROFILES.indexOf(rk.level) < E.PROFILES.indexOf(prof) ? 'Calmer than your answers allow. ' : 'In line with your answers. ') : 'Take the 1-minute risk test. '}Daily swing ${rk.daily.toFixed(1)}% vs S&amp;P 500 ${rk.benchDaily.toFixed(1)}%.</span></span><span class="chev"></span></a>` : ''}</section>
        ${nextUp.length ? `<section class="section" id="t-next" ><div class="shead"><h2>Next up for your stocks</h2><a class="link" href="#calendar" style="font-size:15px">Calendar</a></div><div class="group">${nextUp.map(({ c, h }) => { const dt = new Date(c.date + 'T12:00:00Z'), n = E.daysBetween(day, c.date);
          return `<button type="button" class="cell nxt" data-calev="${c.id}"><span class="dateb"><small>${dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</small><b>${dt.getUTCDate()}</b></span><span class="grow"><span class="t">${esc(c.title)}</span><span class="s" style="display:block">${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`} · ${h.direct.map((t) => `<span class="hitc">${t}</span>`).join(' ')}</span></span><span class="chev"></span></button>`; }).join('')}</div></section>` : ''}
      </div><div>
        <section class="section" style="margin-top:0"><div class="shead"><h2>Stocks</h2></div><div class="group">${st.holdings.map((h) => {
          const dc = E.dayChange(D, C[h.ticker], day), sp2 = E.rangeSeries(D, C[h.ticker], day, '1M'), live = dc && !dc.stale;
          const avg = jr.avgCost[h.ticker], tr = avg && dc ? (dc.close - avg) * h.shares : null;
          return `<button type="button" class="cell" data-stock="${h.ticker}" aria-label="${h.ticker}, ${h.shares} shares, ${dc ? money(dc.close) : ''}${live ? ', ' + sPct(dc.pct) + ' today' : ''}">
            <span class="grow"><span class="t">${h.ticker}</span><span class="s" style="display:block">${h.shares} shares${tr != null ? ` · <span class="${dir(tr)}">${sMoney(tr)} all time</span>` : ''}</span></span>${spark(sp2, live ? dir(dc.pct) : 'flat')}
            <span class="px">${live ? `<span class="pill ${dir(dc.pct)}">${sPct(dc.pct)}</span><small>${money(dc.close)}</small>` : `<span class="pill flat">${dc ? money(dc.close) : '—'}</span><small>${short(dc?.date)} close</small>`}</span></button>`;
        }).join('')}</div></section>
        ${watchSec}
      </div></div>
      <section class="section">${aiCard('Today’s report', K.portfolio())}${aiOff('Claude writes today’s report on your portfolio here')}</section>`;
  },

  journal() {
    const jt = ['journal', 'plan', 'whatif', 'pnl', 'learn'].includes(st.jtab) ? st.jtab : 'journal';
    const jr = E.journalReview(entries(), lastClose), ps = E.positions(entries(), lastClose, today()), js = E.journalStats(ps);
    const f = ['closed', 'open', 'log'].includes(st.jf) ? st.jf : 'closed', hidden = allEntries().length - entries().length;
    const ideas = entries().filter((j) => j.type === 'idea').sort((a, b) => (a.date < b.date ? 1 : -1)), log = entries().filter((j) => j.type !== 'idea').sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const closed = ps.filter((p) => p.status === 'closed').sort((a, b) => (a.closed < b.closed ? 1 : -1)), open = ps.filter((p) => p.status === 'open').sort((a, b) => (a.opened < b.opened ? 1 : -1));
    const tile = (label, val, cls, sub) => `<div><small>${label}</small><b class="${cls || ''}">${val}</b><span>${sub}</span></div>`;
    const curve = js.curve.length ? [{ date: closed.at(-1)?.opened || js.curve[0].date, v: 0 }, ...js.curve] : [];
    const brk = (title, rows) => `<div class="bk"><h3>${title}</h3>${rows.map((r) => { const mx = Math.max(...rows.map((x) => Math.abs(x.pl)), 1);
      return `<div class="bkr"><span class="bkk">${esc(r.key)}</span><span class="bkn">${r.n} · ${pct0(r.wins / r.n)} won</span><span class="bkbar"><i class="${dir(r.pl)}" style="width:${Math.abs(r.pl) / mx * 100}%"></i></span><b class="${dir(r.pl)}">${sMoney(r.pl)}</b></div>`; }).join('')}</div>`;
    const body = f === 'closed' || f === 'open' ? `<div class="tlog" role="list">${(f === 'closed' ? closed : open).map(posRow).join('') || `<div class="cell"><span class="sec2">${f === 'open' ? 'No open positions.' : 'No closed trades yet.'}</span></div>`}</div>`
      : `<div class="group">${log.map((j) => entryRow(j, jr)).join('') || '<div class="cell"><span class="sec2">Nothing here yet. Tap New to add an idea.</span></div>'}</div>`;
    return `<div class="ptitle"><div><h1>Journal</h1><p class="sub">${entries().filter((j) => j.side).length} trades ${isDemo() ? 'synced from Robinhood' : 'logged'} · ${js.n} closed · ${open.length} open</p></div><a class="navbtn" href="#new" data-newbtn><span aria-hidden="true" style="font-size:22px;line-height:1">＋</span>New</a></div>
      <section class="section" style="margin-top:6px"><div class="seg jtabs" role="group" aria-label="Journal sections">${[['journal', 'Journal'], ['plan', 'Plan'], ['whatif', 'Simulator'], ['pnl', 'P&amp;L'], ['learn', 'Education']].map(([k, l]) => `<button type="button" data-jtab="${k}" aria-pressed="${jt === k}">${l}</button>`).join('')}</div></section>
      ${jt === 'whatif' ? whatifView() : jt === 'plan' ? planView() : jt === 'learn' ? learnView() : jt === 'pnl' ? `      <section class="section" id="j-perf"><div class="shead"><h2>Profit and loss</h2><span class="sec2" style="font-size:14px">${js.n} closed · ${open.length} open</span></div>
      ${!js.n && !open.length ? '<div class="group"><div class="cell"><span class="sec2">Your P&amp;L, win rate and patterns appear after your first trades.</span></div></div>' : ''}
      <div class="jstats metrics" ${!js.n && !open.length ? 'hidden' : ''}>
        ${tile('Realized P&amp;L', sMoney(js.realized), dir(js.realized), `${js.n} closed trades`)}
        ${tile('Win rate', js.winRate == null ? '—' : pct0(js.winRate), '', `${js.wins} of ${js.n} won`)}
        ${tile('Profit factor', js.profitFactor == null ? '—' : js.profitFactor.toFixed(2), js.profitFactor != null && js.profitFactor < 1 ? 'down' : 'up', 'gross wins ÷ gross losses')}
        ${tile('Expectancy', js.expectancy == null ? '—' : sMoney(js.expectancy), dir(js.expectancy || 0), 'average P&amp;L per trade')}
        ${tile('Avg win / loss', `${js.avgWin == null ? '—' : sMoney(Math.round(js.avgWin)).replace('.00', '')} <i>/</i> ${js.avgLoss == null ? '—' : sMoney(Math.round(js.avgLoss)).replace('.00', '')}`, '', `held ${js.avgHoldWin == null ? '—' : Math.round(js.avgHoldWin)}d vs ${js.avgHoldLoss == null ? '—' : Math.round(js.avgHoldLoss)}d`)}
        ${tile('Open P&amp;L', sMoney(js.unrealized), dir(js.unrealized), `${open.length} open at ${short(today())} close`)}
      </div>
      <div class="cols jcols" style="margin-top:16px" ${!js.n ? 'hidden' : ''}><div>
        <section class="section" style="margin-top:0;height:100%"><div class="eqc" style="height:100%"><div class="aih" style="margin:0"><span style="color:var(--label)">Realized P&amp;L curve</span><span class="sec2" style="font-weight:500">${js.n} trades</span></div>${curve.length > 1 ? lineSvg(curve, dir(js.realized), { h: 150 }) : '<p class="sec2">Close a trade to start your curve.</p>'}
          </div></section>
      </div><div>
        <section class="section" style="margin-top:0"><div class="eqc bks">${brk('By setup', js.bySetup)}${brk('By feeling', js.byFeeling)}</div></section>
      </div></div>
      </section>` : `      <section class="section" id="j-coach"><div class="group"><a class="cell coachc" href="#coach" data-coach><span class="ic" aria-hidden="true">✦</span><span class="grow"><span class="t">Syft’s report</span><span class="s" style="display:block"><span data-slot="${esc(K.journal())}" data-field="report.summary" class="coachsum"></span><span class="coachoff">Patterns in your ${js.n} closed trades: setups, feelings, stops and hold times.</span></span></span><span class="chev"></span></a></div>
        ${aiOff('Claude writes your Syft report, research guides for your ideas and a note on every entry')}</section>
      ${luckBoard(closed)}
      <section class="section" id="j-ideas"><div class="shead"><h2>Ideas</h2><a class="link" href="#new" data-newbtn style="font-size:15px">＋ New idea</a></div>
        <div class="group">${ideas.map((j) => entryRow(j, jr)).join('') || '<div class="cell"><span class="sec2">No ideas yet. Tap New idea to write one down.</span></div>'}</div></section>
      <section class="section"><div class="group"><div class="cell sync"><span class="ic" aria-hidden="true">↻</span><span class="grow"><span class="t">${isDemo() ? 'Synced with Robinhood' : 'Brokerage not connected'}</span><span class="s" style="display:block">${isDemo() ? '' : 'Log trades with ＋ New for now. '}Fills arrive automatically and are grouped into trades. Tap a trade to add your plan, grade it and tag mistakes. (Simulated in this demo.)</span></span></div></div></section>
      <section class="section" id="j-buy"><div class="shead"><h2>Buylist</h2><button type="button" class="link" data-buynew="" style="font-size:15px">＋ Plan a buy</button></div>
        <div class="tlog">${st.buylist.map(buyRow).join('') || '<div class="cell"><span class="sec2">Plan a buy before you make it: a buy zone, a stop and a target.</span></div>'}</div></section>
      <section class="section"><div class="shead"><h2>Trades</h2></div><div class="seg" role="group" aria-label="Show">${[['closed', `Closed · ${closed.length}`], ['open', `Open · ${open.length}`], ['log', `Fills · ${log.length}`]].map(([k, l]) => `<button type="button" data-jf="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div></section>
      <section class="section" style="margin-top:12px">${hidden ? `<p class="foot" style="padding-top:0;padding-bottom:8px">${hidden} entr${hidden === 1 ? 'y is' : 'ies are'} dated after ${short(today())} and hidden on this demo day.</p>` : ''}${body}</section>
`}`;
  },


  radar() {
    const day = today(), b = E.brief(model(), day), mvs = E.movers(st.holdings, D, C, day), si = E.sessionIndex(D, day), stale = si >= 0 && D[si] !== day;
    const top = mvs[0];
    const headline = !st.holdings.length ? 'Add a stock to see what moved and what’s coming.' : b.pending.length ? `${b.pending[0].event.title} tested ${b.pending.length} of your reasons.`
      : b.today.length || stale || !top ? b.headline : `${top.name} ${top.dc.pct < 0 ? 'fell' : 'rose'} ${Math.abs(top.dc.pct).toFixed(1)}%, ${ratioText(top.ratio)} its usual move.`;
    const prompts = b.pending.map((p) => `<div class="cell" style="flex-wrap:wrap"><span class="grow"><span class="t">Did your ${p.ticker} reason hold?</span><span class="s" style="display:block">${esc(p.event.title)} on ${short(p.event.date)} tested “${esc(st.holdings.find((h) => h.ticker === p.ticker).reason.because)}”</span></span>
      <span style="display:flex;gap:8px"><button type="button" class="btn small" data-check="${p.ticker}|${p.event.id}|holds">Still holds</button><button type="button" class="btn small" data-check="${p.ticker}|${p.event.id}|broken">It broke</button></span></div>`).join('');
    const broken = b.statuses.filter((s) => s.level === 'at-risk').map((s) => `<button type="button" class="cell" data-stock="${s.ticker}"><span class="grow"><span class="t">${s.ticker}: your reason may no longer be true</span><span class="s" style="display:block">${esc(s.why)}</span></span>${stDot('at-risk')}<span class="chev"></span></button>`).join('');
    const missing = b.missingReasons.map((t) => `<button type="button" class="cell" data-stock="${t}"><span class="grow"><span class="t">Add your ${t} reason</span><span class="s" style="display:block">Syft can’t check a stock without one.</span></span><span class="chev"></span></button>`).join('');
    const maxPct = Math.max(...mvs.map((m) => Math.max(Math.abs(m.dc.pct), m.usual?.mean || 0)), 1);
    const f = ['all', 'following', 'politician', 'insider'].includes(st.feed) ? st.feed : 'all';
    const ahead = linked().filter((e) => e.date > day), todays = linked().filter((e) => e.date === day), past = linked().filter((e) => e.date < day && E.daysBetween(e.date, day) <= 45), w = W();
    const byDate = [...todays, ...ahead].reduce((a, e) => ((a[e.date] = a[e.date] || []).push(e), a), {});
    const busy = Object.entries(byDate).map(([d, es]) => [d, es, [...new Set(es.flatMap((e) => e.tickers))].reduce((s, t) => s + (w[t] || 0), 0)]).filter(([, es, sh]) => es.length > 1 && sh >= 0.25)
      .map(([d, es, sh]) => `<div class="cell"><span class="grow"><span class="t">Busy day ${d === day ? 'today' : short(d)}</span><span class="s" style="display:block">${listAnd(es.map((e) => esc(e.title)))} together touch ${pct0(sh)} of your portfolio.</span></span></div>`).join('');
    // "Today" news = published since the last market close before this day (4 PM ET); older news is Previous.
    const lastClose = (si >= 0 ? (D[si] === day ? D[si - 1] : D[si]) : day) + 'T21:00:00Z';
    const seen = S.news.filter((n) => n.t <= endOfDay(day)).sort((a, c) => (a.t < c.t ? 1 : -1));
    const newsToday = seen.filter((n) => n.t > lastClose), newsPrev = seen.filter((n) => n.t <= lastClose);
    const prevItems = [...newsPrev.map((n) => ({ at: n.t, html: newsMini(n) })), ...past.map((e) => ({ at: e.date + 'T12:00:00Z', html: eventRow(e, { note: false }) }))].sort((a, c) => (a.at < c.at ? 1 : -1));
    const ppl = [...S.people].sort((a, c) => st.followed.includes(c.id) - st.followed.includes(a.id));
    const movers = !st.holdings.length ? "" : stale ? `<p class="sec2 mvnote" id="r-today">Prices for ${short(day)} aren’t in the demo yet. Latest close: ${short(LAST_DATA_DAY)}.</p>`
      : `<div class="mvmini" id="r-today" style="--n:${mvs.length}" role="group" aria-label="What moved today. Tick marks each stock’s usual daily move over the last 3 months (${short(mvs[0]?.usual?.from)}–${short(mvs[0]?.usual?.to)}).">${mvs.map((m) => `<button type="button" class="mvt" data-stock="${m.ticker}" title="${m.usual ? (m.ratio < 0.25 ? `Barely moved (usual ${mv(m.usual.mean)} a day)` : `${ratioText(m.ratio)} its usual ${mv(m.usual.mean)} daily move`) : ''}">
          <span class="mvtop"><b>${m.ticker}</b><span class="${dir(m.dc.pct)}">${sPct(m.dc.pct)}</span></span>
          <span class="meter" role="img" aria-label="${m.ticker} ${sPct(m.dc.pct)} today, usual ${m.usual ? mv(m.usual.mean) : 'unknown'}"><i class="${dir(m.dc.pct)}" style="width:${Math.abs(m.dc.pct) / maxPct * 100}%"></i>${m.usual ? `<b style="left:${m.usual.mean / maxPct * 100}%"></b>` : ''}</span></button>`).join('')}</div>`;
    const tlHead = (id, label, sub) => `<div class="tlh" id="${id}"><span class="tlk ${id}">${label}</span><span class="sec2">${sub}</span></div>`;
    return `<div class="ptitle rtitle"><div><h1 class="brandh"><img src="img/syft-mark.png" alt="">SYFT</h1></div>${movers}</div>
      ${aiOff('Claude writes a note on each upcoming event and story')}
      ${prompts || broken || missing ? `<section class="section"><div class="group">${prompts}${broken}${missing}</div></section>` : ''}
      <section class="section" style="margin-top:18px"><div class="seg" role="group" aria-label="Syft page">${[['calendar', 'Calendar'], ['watch', 'Watchlist'], ['social', 'Social']].map(([k, l]) => `<button type="button" data-rtab="${k}" aria-pressed="${st.rtab === k}">${l}</button>`).join('')}</div></section>
      ${st.rtab === 'social' ? radarSocial() : st.rtab === 'watch' ? radarWatch() : radarCalendar()}`;
    function radarSocial() {
      const all = feedAll(), shown = all.filter((x) => f === 'all' || (f === 'following' ? st.followed.includes(x.who.id) : f === x.who.kind)).sort((a, c) => (a.filed < c.filed ? 1 : -1));
      const counts = {}; for (const x of all) { const c = (counts[x.ticker] ||= { buy: 0, sell: 0, people: new Set() }); c[x.action]++; c.people.add(x.who.id); }
      const trend = Object.entries(counts).sort((a, c) => c[1].people.size - a[1].people.size || (c[1].buy + c[1].sell) - (a[1].buy + a[1].sell)).slice(0, 5);
      const who = ppl.map((p) => { const t = S.filings.filter((x) => x.person === p.id && x.filed <= day), last = t.map((x) => x.filed).sort().at(-1), on = st.followed.includes(p.id);
        return `<div class="wf"><button type="button" class="spav" data-person="${p.id}" aria-label="${esc(p.name)} profile">${personAv(p, 'sm')}</button><button type="button" class="grow wfn" data-person="${p.id}"><b>${esc(p.name)}</b><span class="s">${esc(p.role)}</span><span class="s">${t.length} trade${t.length === 1 ? '' : 's'}${last ? ` · last ${short(last)}` : ''}</span></button>
          <button type="button" class="fbtn${on ? ' on' : ''}" data-follow="${p.id}" aria-pressed="${on}">${on ? 'Following' : 'Follow'}</button></div>`; }).join('');
      return `<div class="soc" style="margin-top:18px"><div class="socmain">
        <div class="people stories" role="list" id="r-people-strip">${ppl.map((p) => `<button type="button" role="listitem" class="person${st.followed.includes(p.id) ? ' on' : ''}" data-person="${p.id}" aria-label="${esc(p.name)}, ${esc(p.role)}${st.followed.includes(p.id) ? ', following' : ''}"><span style="position:relative">${personAv(p)}<span class="badge-k">${p.kind === 'politician' ? 'Congress' : 'Insider'}</span></span><span class="nm">${esc(p.name.replace('Rep. ', ''))}</span></button>`).join('')}</div>
        <div class="xtabs" role="group" aria-label="Feed">${[['all', 'For you'], ['following', 'Following'], ['politician', 'Congress'], ['insider', 'Insiders']].map(([k, l]) => `<button type="button" data-feed="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
        <section class="section" id="r-people" style="margin-top:0"><div class="feedc">${shown.map(socPost).join('') || `<div class="cell"><span class="sec2">${f === 'following' ? 'Follow someone to see their trades here.' : 'Nothing yet.'}</span></div>`}</div>
          </section>
      </div><aside class="socside stick">
        <section class="sbox"><h2>Who to follow</h2>${who}</section>
        <section class="sbox"><h2>Most traded</h2>${trend.map(([t, c]) => `<button type="button" class="trow" data-stock="${t}"><span class="grow"><b>$${t}</b><span class="s">${c.people.size} ${c.people.size === 1 ? 'person' : 'people'} · ${c.buy} buy${c.buy === 1 ? '' : 's'} · ${c.sell} sell${c.sell === 1 ? '' : 's'}</span></span>${st.holdings.some((h) => h.ticker === t) ? '<span class="yours">Yours</span>' : ''}<span class="chev"></span></button>`).join('')}</section>
      </aside></div>`;
    }
    function radarWatch() {
      const sugg = S.UNIVERSE.filter((u) => u.ticker !== 'SPY' && !watching(u.ticker) && !st.holdings.some((h) => h.ticker === u.ticker));
      return `<div style="margin-top:18px"><form class="searchbox" data-search role="search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><label for="wsearch" style="position:absolute;left:-9999px">Search stocks</label><input type="search" id="wsearch" name="q" placeholder="Search stocks by ticker or name" autocomplete="off" aria-controls="wresults" value="${esc(st.q)}"></form>
        <div id="wresults" class="group sres" aria-live="polite" ${st.q ? '' : 'hidden'}>${searchResults(st.q)}</div>
        <div class="cols" style="margin-top:18px"><div>
          <section class="section" style="margin-top:0"><div class="shead"><h2>Watchlist</h2><span class="sec2" style="font-size:14px">${st.watch.length} stock${st.watch.length === 1 ? '' : 's'}</span></div>
            <div class="group" id="r-watch">${st.watch.map(watchRow).join('') || '<div class="cell"><span class="sec2">Search above and tap ☆ to watch a stock.</span></div>'}</div>
            </section>
          ${sugg.length ? `<section class="section"><div class="shead"><h2>Quick add</h2></div><div class="chips">${sugg.map((u) => `<button type="button" class="chip" data-watch="${u.ticker}" aria-pressed="false">＋ ${u.ticker}</button>`).join('')}</div></section>` : ''}
        </div><div class="stick">
          <section class="section" style="margin-top:0"><div class="shead"><h2>Buylist</h2><a class="link" href="#journal" style="font-size:15px">In Journal</a></div>
            <div class="tlog">${st.buylist.map(buyRow).join('') || '<div class="cell"><span class="sec2">No planned buys. Open a stock and tap Plan a buy.</span></div>'}</div>
            </section>
        </div></div></div>`;
    }
    function radarCalendar() { return `<div class="cols rcal" style="margin-top:18px"><div class="stick">
        <section class="section" id="r-cal">${calendarView()}</section>
      </div><div class="tl">
        <section class="section">${tlHead('tl-today', 'Today', fmtDay(day, { weekday: 'short', month: 'short', day: 'numeric' }))}
          ${todays.length ? `<h3 class="tlsub">Events today</h3><div class="group">${todays.map((e) => eventRow(e)).join('')}</div>` : ''}
          <h3 class="tlsub">News since the last close</h3><div class="group">${newsToday.map(newsMini).join('') || '<div class="cell"><span class="sec2">No new stories about your stocks since the last close.</span></div>'}</div></section>
        <section class="section" id="r-up">${tlHead('tl-up', 'Upcoming', `${ahead.length} event${ahead.length === 1 ? '' : 's'}`)}
          <div class="group">${busy}${ahead.map((e) => eventRow(e)).join('') || '<div class="cell"><span class="sec2">Nothing scheduled after this day in the demo.</span></div>'}</div>
          </section>
        <section class="section">${tlHead('tl-prev', 'Previous', 'Last 45 days')}
          <div class="group">${prevItems.map((x) => x.html).join('') || '<div class="cell"><span class="sec2">Nothing earlier.</span></div>'}</div></section>
      </div></div>`; }
  },
};

// ---------- the main question: is my reason for owning this still true? ----------
const nextTest = (h) => linked().find((e) => e.date >= today() && E.reasonTested(h, e));
const sampleNote = (m) => (m && !m.own ? '<p class="samp">Sample numbers for the demo, not real company results.</p>' : '');
function reasonBoard() {
  const list = E.brief(model(), today()).statuses, n = (l) => list.filter((s) => s.level === l).length, say = (k, one, many) => (k ? `${k} ${k === 1 ? one : many}` : null);
  const sum = [say(n('at-risk'), 'reason may be broken', 'reasons may be broken'), say(n('watch'), 'is slipping', 'are slipping'), say(n('on-track'), 'still holds', 'still hold'), say(n('no-check'), 'isn’t checked yet', 'aren’t checked yet')].filter(Boolean);
  return `<section class="section board" id="t-reasons"><div class="shead"><h2>Is my reason for owning this still true?</h2></div><p class="sec2 bsum">${listAnd(sum)}.</p>
    <div class="group">${list.map((s) => { const h = st.holdings.find((x) => x.ticker === s.ticker), nt = nextTest(h);
      return `<button type="button" class="cell brow" data-stock="${s.ticker}"><b class="btk">${s.ticker}</b><span class="grow"><span class="t">${h.reason.because ? `“${esc(h.reason.because)}”` : 'No reason yet'}</span><span class="s" style="display:block">${esc(s.why)}${nt ? ` Next test: ${esc(nt.title)}, ${short(nt.date)}.` : ''}</span></span>${stDot(s.level)}<span class="chev"></span></button>`; }).join('')}</div>
    ${isDemo() ? '<p class="samp">Company numbers here are samples for the demo, not real results.</p>' : ''}</section>`;
}
function checkBox(h, s) {
  const c = s?.check, m = s?.metric; if (!c) return `<div class="entry"><p class="sec2" style="font-size:15px">${esc(s?.why || '')}${(S.METRICS[h.ticker] || []).length ? ' Tap Edit reason to add one.' : ' The demo has no sample numbers for this stock.'}</p></div>`;
  return `<div class="entry"><p class="lab">Syft checks</p><p class="t">Wrong if ${esc(lc(E.ruleText(h.reason.rule, m)))}</p>
    <div class="reads">${c.rows.map((r) => `<div class="${r.miss ? 'miss' : 'pass'}"><b>${E.fmtMetric(m, r.v)}</b><span>${esc(r.label)}</span><small>${r.miss ? 'Crossed' : 'OK'}</small></div>`).join('')}</div>${sampleNote(m)}</div>`;
}
const priceOn = (t) => (d) => { const i = E.sessionIndex(D, d); if (C[t] && i >= 0) return C[t][i]; return allEntries().find((e) => e.ticker === t && e.date === d && e.price)?.price ?? null; };
const firstVersion = (h) => { const b = allEntries().filter((e) => e.ticker === h.ticker && e.side === 'buy').sort((a, c) => (a.date < c.date ? -1 : 1))[0]; return { date: b?.date || today(), because: h.reason.because, wrongIf: h.reason.wrongIf, rule: h.reason.rule || null }; };
function historyBox(h) {
  const v = E.reasonHistory(h.reason.history, priceOn(h.ticker)); if (v.length < 2) return '';
  const m = (r) => (S.METRICS[h.ticker] || []).find((x) => x.id === r?.metric), sample = isDemo() && JSON.stringify(h.reason.history) === JSON.stringify(S.holdings.find((x) => x.ticker === h.ticker)?.reason.history);
  return `<div class="entry"><p class="lab">How your reason has changed</p><ol class="hist">${v.map((x, i) => `<li class="${x.afterDrop ? 'flag' : ''}"><span class="hd">${fmtDay(x.date, { month: 'short', day: 'numeric', year: 'numeric' })}${i === v.length - 1 ? ' · now' : ''}</span>
      <p>“${esc(x.because)}”</p>${x.rule && m(x.rule) ? `<p class="sec2">Wrong if ${esc(lc(E.ruleText(x.rule, m(x.rule))))}</p>` : ''}
      ${x.move != null ? `<p class="${x.afterDrop ? 'warnl' : 'sec2'}">${h.ticker} ${x.move < 0 ? 'fell' : 'rose'} ${Math.abs(x.move).toFixed(0)}% before this change.${x.loosened ? ' You also made the line easier to pass.' : ''}${x.afterDrop ? ' Did the facts change, or just the price?' : ''}</p>` : x.loosened ? '<p class="sec2">You made the line easier to pass.</p>' : ''}</li>`).reverse().join('')}</ol>${sample ? '<p class="samp">Sample edits. The price moves are real closing prices.</p>' : ''}</div>`;
}
function ruleFields(h) {
  const ms = S.METRICS[h.ticker] || [], r = h.reason.rule; if (!ms.length) return '';
  return `<fieldset class="rulef"><legend class="lab">Number for Syft to check</legend>
    <select name="metric" aria-label="Number">${ms.map((m) => `<option value="${m.id}" ${r?.metric === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}<option value="" ${r ? '' : 'selected'}>None</option></select>
    <select name="op" aria-label="Direction">${['below', 'above'].map((o) => `<option ${r?.op === o ? 'selected' : ''}>${o}</option>`).join('')}</select>
    <input name="value" type="number" step="any" inputmode="decimal" aria-label="Your line" aria-describedby="err-value" value="${r?.value ?? ''}" placeholder="30">
    <select name="periods" aria-label="How many in a row">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${(r?.periods || 1) === n ? 'selected' : ''}>${n} in a row</option>`).join('')}</select></fieldset><p class="ferr" id="err-value" hidden></p>`;
}
function editNote(h) {
  const last = (h.reason.history || []).at(-1) || firstVersion(h), a = priceOn(h.ticker)(last.date), b = lastClose(h.ticker), mvp = a && b ? (b / a - 1) * 100 : null;
  return mvp != null && mvp <= -5 ? `<p class="warnl" style="margin-top:8px">${h.ticker} is down ${Math.abs(mvp).toFixed(0)}% since you wrote this. Change it only if the facts changed, not the price.</p>` : '';
}

// ---------- right or lucky ----------
const VERDICT = { right: ['Right', 'You made money and your reason came true.'], lucky: ['Lucky', 'You made money, but not for the reason you gave.'], unlucky: ['Unlucky', 'Your reason came true, but the trade still lost.'], wrong: ['Wrong', 'Your reason didn’t come true and the trade lost.'] };
const verdictOf = (p) => (p.status === 'closed' ? E.verdict(p.pl, reviewOf(p.id)?.reasonRight) : null);
function vsMarket(p) {
  const at = (t, d) => (C[t] && E.sessionIndex(D, d) >= 0 ? C[t][E.sessionIndex(D, d)] : null), a = at('SPY', p.opened), b = at('SPY', p.closed);
  return a && b && p.ticker !== 'SPY' && p.pct != null ? `${p.ticker} ${sPct(p.pct, 1)} · S&amp;P 500 ${sPct((b / a - 1) * 100, 1)} over the same days.` : '';
}
function luckSection(p) {
  if (p.status !== 'closed') return '';
  const v = verdictOf(p), cur = reviewOf(p.id)?.reasonRight, mk = vsMarket(p);
  return `<section class="section" id="luck"><div class="shead"><h2>Right or lucky?</h2>${v ? `<span class="vtag v-${v}">${VERDICT[v][0]}</span>` : ''}</div><div class="group" style="padding:14px 16px;display:grid;gap:10px">
    <p class="thesis" style="margin:0">“${esc(p.why)}”</p><p class="lab">Did this reason come true?</p>
    <div class="seg" role="group" aria-label="Did your reason come true?">${[['yes', 'Yes'], ['no', 'No']].map(([k, l]) => `<button type="button" data-luck="${esc(p.id)}|${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>
    <p class="sec2" style="font-size:15px">${v ? VERDICT[v][1] : 'Judge the reason, not the profit.'}${mk ? ` ${mk}` : ''}</p></div></section>`;
}
function luckBoard(closed) {
  if (!closed.length) return '';
  const g = Object.fromEntries(Object.keys(VERDICT).map((k) => [k, closed.filter((p) => verdictOf(p) === k)])), left = closed.filter((p) => !verdictOf(p)).length, wins = g.right.length + g.lucky.length;
  return `<section class="section" id="j-luck"><div class="shead"><h2>Right or lucky?</h2></div><div class="luck">${Object.entries(VERDICT).map(([k, [l]]) => `<div class="v-${k}"><b>${g[k].length}</b><span>${l}</span><small>${g[k].map((p) => p.ticker).join(', ') || '—'}</small></div>`).join('')}</div>
    <p class="sec2" style="font-size:14px;margin-top:8px">${wins ? `${g.right.length} of ${wins} winning trade${wins === 1 ? '' : 's'} won for the reason you gave.` : 'Open a closed trade to judge its reason.'}${left ? ` ${left} not judged yet.` : ''}</p></section>`;
}

// ---------- sheets ----------
const BG = () => [$('#view'), $('.nav'), $('.disc')];
function openSheet(html, { title = '', act = '', chat = false } = {}) {
  $('#sheet-close').textContent = '‹ Back';
  $('#sheet-body').innerHTML = html; $('#sheet-body').classList.toggle('chatb', chat); $('#sheet-ttl').textContent = title; $('#sheet-act').innerHTML = act;
  const sh = $('#sheet');
  if (sh.hidden) { sh.hidden = false; document.documentElement.classList.add('lock'); BG().forEach((el) => el && (el.inert = true)); sh.scrollTop = 0; $('#sheet-close').focus(); }
  fillSlots(); kickAI();
}
function closeSheet() {
  const sh = $('#sheet'); if (sh.hidden) return false;
  sh.hidden = true; document.documentElement.classList.remove('lock'); BG().forEach((el) => el && (el.inert = false)); $('#sheet-body').replaceChildren(); return true;
}
function stockSheet(t) {
  const h = st.holdings.find((x) => x.ticker === t); if (!h) return outsideSheet(t);
  const day = today(), dc = E.dayChange(D, C[t], day), ser = E.rangeSeries(D, C[t], day, st.srange), rc = ser.length > 1 ? ser.at(-1).v - ser[0].v : 0, rp = ser.length > 1 ? (ser.at(-1).v / ser[0].v - 1) * 100 : 0;
  const jr = E.journalReview(entries(), lastClose), avg = jr.avgCost[t], jsh = jr.held[t], s = E.brief(model(), day).statuses.find((x) => x.ticker === t);
  const tr = avg && dc ? (dc.close - avg) * h.shares : null, evs = linked().filter((e) => e.tickers.includes(t) && e.date >= day);
  const posts = [...S.news.filter((n) => n.ticker === t && n.t <= endOfDay(day)).map((n) => ({ at: n.t, html: newsMini(n) })), ...feedAll().filter((f) => f.ticker === t).map((f) => ({ at: f.filed + 'T21:00:00Z', html: socPost(f) }))].sort((a, c) => (a.at < c.at ? 1 : -1));
  const ideas = entries().filter((j) => j.type === 'idea' && j.ticker === t);
  openSheet(`<section class="hero"><p class="cap">${esc(h.name)}</p><h1 class="val" id="sheet-h">${dc ? money(dc.close) : '—'}</h1>
      ${dc && !dc.stale ? `<p class="chg ${dir(dc.pct)}">${arrow(dc.pct)} ${sMoney(dc.chg)} (${sPct(dc.pct)}) <span class="sec2">Today</span></p>` : `<p class="chg sec2">${short(dc?.date)} close</p>`}
      <p class="chg ${dir(rc)}">${arrow(rc)} ${sMoney(rc)} (${sPct(rp)}) <span class="sec2">${RANGE_WORD[st.srange]}</span></p>${lineSvg(ser, dir(rc))}${rangeSeg('srange')}</section>
    <section class="section"><div class="shead"><h2>Is your reason still true?</h2>${s ? stDot(s.level) : ''}</div><div class="group">
      ${h.reason.because ? `<div class="entry"><p class="thesis" style="margin-top:0">“${esc(h.reason.because)}”</p>${h.reason.wrongIf ? `<p class="wrongif">In your words: wrong if ${esc(lc(h.reason.wrongIf))}</p>` : ''}</div>${checkBox(h, s)}${historyBox(h)}` : '<div class="cell"><span class="sec2">No reason yet. Add one so Syft can check it.</span></div>'}
      <details class="entry" ${h.reason.because ? '' : 'open'}><summary class="link" style="list-style:none;cursor:pointer">${h.reason.because ? 'Edit reason' : 'Add your reason'}</summary>
        <form class="form" data-edit="${t}" novalidate style="margin-top:8px"><div class="group" style="background:var(--fill2)">
          <label class="cell stack"><span class="lab">I own it because</span><textarea name="because" maxlength="200" aria-describedby="err-because">${esc(h.reason.because)}</textarea></label>
          <label class="cell stack"><span class="lab">I’m wrong if</span><textarea name="wrongIf" maxlength="200">${esc(h.reason.wrongIf)}</textarea></label></div>
          <p class="ferr" id="err-because" hidden></p>${ruleFields(h)}${editNote(h)}
          <div class="seg" role="radiogroup" aria-label="Reason status" style="margin-top:10px">${['holds', 'broken'].map((v) => `<button type="button" data-rstate="${v}" aria-pressed="${(h.reason.state || 'holds') === v}">${v === 'holds' ? 'Still holds' : 'Broken'}</button>`).join('')}</div>
          <input type="hidden" name="state" value="${h.reason.state || 'holds'}">
          <button class="btn primary" type="submit" style="margin-top:12px">Save reason</button></form></details></div></section>
    ${stockActions(t)}
    <section class="section"><div class="shead"><h2>Your position</h2></div><div class="group">
      <div class="cell"><span class="grow">Shares</span><b class="num">${h.shares}</b></div><div class="cell"><span class="grow">Market value</span><b class="num">${dc ? money(dc.close * h.shares) : '—'}</b></div>
      <div class="cell"><span class="grow">Average cost</span><b class="num">${avg ? money(avg) : '—'}</b></div><div class="cell"><span class="grow">Total return</span><b class="num ${tr == null ? '' : dir(tr)}">${tr == null ? '—' : `${sMoney(tr)} (${sPct((dc.close / avg - 1) * 100, 1)})`}</b></div></div>
      </section>
    <section class="section">${aiCard('The other side', K.other(t))}${aiOff('Claude writes the case against your reason here')}</section>
    ${ideas.length ? `<section class="section"><div class="shead"><h2>Your ideas</h2></div><div class="group">${ideas.map((j) => `<div class="entry"><p class="thesis" style="margin-top:0">“${esc(j.why)}”</p><p class="wrongif">${short(j.date)}</p></div>`).join('')}</div></section>` : ''}
    <section class="section"><div class="shead"><h2>Coming up</h2></div><div class="group">${evs.map((e) => eventRow(e, { note: false })).join('') || '<div class="cell"><span class="sec2">Nothing scheduled in the demo data.</span></div>'}</div></section>
    <section class="section"><div class="shead"><h2>News and trades</h2></div><div class="group">${posts.map((x) => x.html).join('') || '<div class="cell"><span class="sec2">Nothing recent.</span></div>'}</div></section>`, { title: t });
  return true;
}
function stockActions(t) {
  const b = buyOf(t), own = st.holdings.some((h) => h.ticker === t);
  return `<section class="section"><div class="actions">${own ? '' : `<button type="button" class="btn${watching(t) ? '' : ' primary'}" data-watch="${esc(t)}" aria-pressed="${watching(t)}">${watching(t) ? '★ Watching' : '☆ Watch'}</button>`}
    ${b ? `<button type="button" class="btn" data-buy="${esc(b.id)}">On your buylist ›</button>` : `<button type="button" class="btn" data-buynew="${esc(t)}">Plan a buy</button>`}
    <button type="button" class="btn" data-newtrade="${esc(t)}">Log a trade</button></div></section>`;
}
// A ticker you don't own: price and chart when the demo has them, plus your ideas, plans, people's trades and news.
function outsideSheet(t) {
  if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(t)) return false;
  const day = today(), ideas = entries().filter((j) => j.ticker === t), fil = S.filings.filter((f) => f.ticker === t && f.filed <= day).map((f) => ({ ...f, who: person(f.person), yours: false, followed: st.followed.includes(f.person), delay: E.daysBetween(f.traded, f.filed) })).sort((a, c) => (a.filed < c.filed ? 1 : -1));
  const news = S.news.filter((n) => n.ticker === t && n.t <= endOfDay(day)), known = S.UNIVERSE.some((u) => u.ticker === t);
  if (!C[t] && !known && !ideas.length && !fil.length && !news.length) return false;
  const jr = E.journalReview(entries(), lastClose), w = st.watch.find((x) => x.ticker === t), b = buyOf(t);
  let hero = `<section class="hero"><p class="cap">${esc(nameOf(t))} · not in your portfolio</p><h1 class="val" id="sheet-h">${esc(t)}</h1><p class="chg sec2" style="font-weight:500">No price data for ${esc(t)} in this demo.</p></section>`;
  if (C[t]) {
    const dc = E.dayChange(D, C[t], day), ser = E.rangeSeries(D, C[t], day, st.srange), rc = ser.length > 1 ? ser.at(-1).v - ser[0].v : 0, rp = ser.length > 1 ? (ser.at(-1).v / ser[0].v - 1) * 100 : 0, u = E.usualDailyMove(D, C[t], day);
    hero = `<section class="hero"><p class="cap">${esc(nameOf(t))} · not in your portfolio</p><h1 class="val" id="sheet-h">${dc ? money(dc.close) : '—'}</h1>
      ${dc && !dc.stale ? `<p class="chg ${dir(dc.pct)}">${arrow(dc.pct)} ${sMoney(dc.chg)} (${sPct(dc.pct)}) <span class="sec2">Today${u ? ` · usual move ${mv(u.mean)}` : ''}</span></p>` : `<p class="chg sec2">${short(dc?.date)} close</p>`}
      <p class="chg ${dir(rc)}">${arrow(rc)} ${sMoney(rc)} (${sPct(rp)}) <span class="sec2">${RANGE_WORD[st.srange]}</span></p>${lineSvg(ser, dir(rc))}${rangeSeg('srange')}</section>`;
  }
  openSheet(`${hero}${t === 'SPY' ? '' : stockActions(t)}
    ${w?.note ? `<section class="section"><div class="group"><div class="entry"><p class="lab" style="margin:0 0 4px">Why you’re watching</p><p class="thesis" style="margin:0">“${esc(w.note)}”</p></div></div></section>` : ''}
    ${b ? `<section class="section"><div class="shead"><h2>Your plan</h2></div><div class="tlog">${buyRow(b)}</div></section>` : ''}
    ${ideas.length ? `<section class="section"><div class="shead"><h2>Your ideas</h2></div><div class="group">${ideas.map((j) => entryRow(j, jr)).join('')}</div></section>` : ''}
    ${fil.length ? `<section class="section"><div class="shead"><h2>Trades by insiders and Congress</h2></div><div class="feedc">${fil.map(socPost).join('')}</div></section>` : ''}
    ${news.length ? `<section class="section"><div class="shead"><h2>News</h2></div><div class="group">${news.map(newsMini).join('')}</div></section>` : ''}`, { title: t });
  return true;
}
function newsSheet(id) {
  const n = S.news.find((x) => x.id === id && x.t <= endOfDay(today())); if (!n) return false;
  const h = st.holdings.find((x) => x.ticker === n.ticker), r = C[n.ticker] && E.newsReaction(D, C[n.ticker], n.t, today()), u = C[n.ticker] && E.usualDailyMove(D, C[n.ticker], today());
  const lvl = Object.fromEntries(E.brief(model(), today()).statuses.map((x) => [x.ticker, x.level]))[n.ticker] || 'no-check';
  const evs = linked().filter((e) => e.date >= today() && e.tickers.includes(n.ticker)), more = S.news.filter((x) => x.ticker === n.ticker && x.id !== n.id && x.t <= endOfDay(today()));
  const when = new Date(n.t).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  openSheet(`<section class="hero"><p class="cap">${esc(n.publisher)} · ${esc(when)} ET</p><h1 class="val" style="font-size:28px;line-height:34px" id="sheet-h">${esc(n.title)}</h1></section>
    <section class="section"><a class="btn" href="${esc(n.url)}" target="_blank" rel="noopener" style="width:100%;justify-content:center">Read the full story on ${esc(n.publisher)} ↗</a></section>
    <section class="section"><div class="shead"><h2>Effect on your holdings</h2></div><div class="group" style="padding:0 16px 12px">${newsMeter(n.ticker, r, u, h ? lvl : null)}</div>
      </section>
    <section class="section"><div class="ainote" data-aiwrap data-slot="${K.radar()}" data-field="news.${n.id}"></div></section>
    <section class="section"><div class="group"><button type="button" class="cell" data-stock="${esc(n.ticker)}"><span class="grow"><span class="t">${esc(n.ticker)}${h ? ` · ${pct0(W()[n.ticker] || 0)} of your portfolio` : ' · not in your portfolio'}</span><span class="s" style="display:block">${h ? `Your reason: “${esc(h.reason.because)}”` : 'See news, filings and your ideas'}</span></span>${h ? stDot(lvl) : ''}<span class="chev"></span></button></div></section>
    ${evs.length ? `<section class="section"><div class="shead"><h2>Coming up for ${esc(n.ticker)}</h2></div><div class="group">${evs.map((e) => eventRow(e, { note: false })).join('')}</div></section>` : ''}
    ${more.length ? `<section class="section"><div class="shead"><h2>More ${esc(n.ticker)} stories</h2></div><div class="group">${more.map(newsMini).join('')}</div></section>` : ''}`, { title: n.ticker + ' story' });
  return true;
}
function eventSheet(id) {
  const e = linked().find((x) => x.id === id); if (!e) return false;
  const out = S.outcomes[e.type] || {}, sel = out[st.otab] ? st.otab : 'higher', holds = st.holdings.filter((h) => e.tickers.includes(h.ticker)), imp = E.portfolioImpact(e, W(), S.stats);
  openSheet(`<section class="hero"><p class="cap">${fmtDay(e.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · ${esc(e.time)}${e.tentative ? ' · tentative' : ''}</p><h1 class="val" style="font-size:30px;line-height:36px" id="sheet-h">${esc(e.title)}</h1><p class="chg sec2" style="font-weight:500">${esc(e.explain)}</p></section>
    <section class="section"><div class="ainote" data-aiwrap data-slot="${K.radar()}" data-field="events.${e.id}"></div></section>
    <section class="section"><div class="group"><div class="cell"><span class="grow">Share of your portfolio</span><b class="num">${pct0(imp.exposed)}</b></div><div class="cell"><span class="grow">Typical portfolio swing</span><b class="num">${imp.typicalSwing == null ? '—' : `±${mv(imp.typicalSwing)}`}</b></div></div></section>
    <section class="section"><div class="shead"><h2>How your stocks usually move</h2></div><div class="group">${holds.map((h) => { const s = S.stats[h.ticker]?.[e.type];
      return `<div class="cell"><span class="grow"><span class="t">${h.ticker}</span><span class="s" style="display:block">${s ? `${s.meanEvent > s.meanOther ? 'Moves more than usual' : 'No bigger than a normal day'} · ${s.nEvent} report days vs ${s.nOther} normal days${s.reliable ? '' : ' · too few to rely on'}${s.note ? ' · ' + esc(s.note) : ''}` : 'No past moves for this kind of event in the demo yet'}</span></span>${s ? `<span class="px"><b class="num">${mv(s.meanEvent)}</b><small>vs ${mv(s.meanOther)}</small></span>` : ''}</div>`; }).join('')}</div>
      </section>
    ${out[sel] ? `<section class="section"><div class="shead"><h2>Three outcomes</h2></div><div class="seg" role="group" aria-label="Outcome">${Object.entries(out).map(([k, v]) => `<button type="button" data-otab="${k}" aria-pressed="${k === sel}">${esc(v.label.replace(' than expected', '').replace('As expected', 'Expected'))}</button>`).join('')}</div>
      <div class="group" style="margin-top:10px"><div class="entry"><p style="margin:0">${esc(out[sel].general)}</p></div>${holds.filter((h) => out[sel].notes[h.ticker]).map((h) => `<div class="cell"><b style="width:56px">${h.ticker}</b><span class="grow">${esc(out[sel].notes[h.ticker])}</span></div>`).join('')}</div></section>` : ''}
    <section class="section"><div class="shead"><h2>Your reasons</h2></div><div class="group">${holds.map((h) => `<div class="cell"><span class="grow"><span class="t">${h.ticker} · ${E.reasonTested(h, e) ? 'tests your reason' : 'doesn’t test your reason'}</span><span class="s" style="display:block">“${esc(h.reason.because)}”</span></span></div>`).join('')}</div></section>`, { title: e.title });
  return true;
}
function personSheet(id) {
  const p = person(id); if (!p) return false;
  const on = st.followed.includes(id), theirs = S.filings.filter((f) => f.person === id && f.filed <= today()).map((f) => ({ ...f, who: p, yours: st.holdings.some((h) => h.ticker === f.ticker), followed: on, delay: E.daysBetween(f.traded, f.filed) }))
    .sort((a, b) => (a.filed < b.filed ? 1 : -1));
  const buys = theirs.filter((f) => f.action === 'buy').length;
  openSheet(`<section style="display:grid;justify-items:center;gap:10px;text-align:center;padding:12px 0 4px">${personAv(p, 'big')}<h1 style="font-size:26px;font-weight:800" id="sheet-h">${esc(p.name)}</h1><p class="sec2">${esc(p.role)} · ${p.kind === 'politician' ? 'Member of Congress' : 'Company insider'}</p>
      <button type="button" class="btn small" data-follow="${id}" aria-pressed="${on}" style="${on ? '' : 'background:var(--tint-strong);color:#fff'}">${on ? '✓ Following' : 'Follow'}</button></section>
    <div class="metrics" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:14px"><div><b>${theirs.length}</b><small>Trades shown</small></div><div><b>${buys}</b><small>Buys</small></div><div><b>${theirs.length ? Math.round(theirs.reduce((a, f) => a + f.delay, 0) / theirs.length) : '—'}</b><small>Avg days late</small></div></div>
    <section class="section"><div class="shead"><h2>Trades</h2></div><div class="group">${theirs.map(socPost).join('') || '<div class="cell"><span class="sec2">No trades disclosed by this day.</span></div>'}</div>
      </section>`, { title: p.name });
  return true;
}
function newSheet() {
  const dr = st.draft || { type: 'idea', date: today(), side: 'buy' };
  const trade = dr.type === 'trade';
  openSheet(`<p class="foot" style="padding:4px 4px 12px">Trades normally sync from your brokerage. Add an idea you’re thinking about, or log a trade by hand. Syft’s AI will check how it affects what you own.</p>
    <div class="seg" role="group" aria-label="Type">${[['idea', 'Idea'], ['trade', 'Trade']].map(([k, l]) => `<button type="button" data-ntype="${k}" aria-pressed="${dr.type === k}">${l}</button>`).join('')}</div>
    <form class="form" data-new novalidate style="margin-top:14px">
      <div class="group">
        <label class="cell"><span class="lab">Ticker</span><input name="ticker" list="tk" autocomplete="off" placeholder="${trade ? 'AAPL' : 'AMD'}" maxlength="7" style="text-transform:uppercase" value="${esc(dr.ticker)}" aria-describedby="err-ticker"></label>
        ${trade ? `<div class="cell"><span class="lab">Side</span><div class="seg" role="group" aria-label="Buy or sell" style="flex:1">${['buy', 'sell'].map((k) => `<button type="button" data-nside="${k}" aria-pressed="${(dr.side || 'buy') === k}">${k === 'buy' ? 'Buy' : 'Sell'}</button>`).join('')}</div></div>
        <label class="cell"><span class="lab">Shares</span><input name="shares" type="number" inputmode="decimal" min="0" step="any" value="${esc(dr.shares)}" aria-describedby="err-shares"></label>
        <label class="cell"><span class="lab">Price</span><input name="price" type="number" inputmode="decimal" min="0" step="any" value="${esc(dr.price)}"${dr.priceAuto ? ' data-auto="1"' : ''} placeholder="$" aria-describedby="err-price hint-price"></label>` : ''}
        <label class="cell"><span class="lab">Date</span><input name="date" type="date" value="${esc(dr.date || today())}" max="${today()}" aria-describedby="err-date"></label>
      </div><datalist id="tk">${S.UNIVERSE.map((u) => `<option value="${u.ticker}">${esc(u.name)}</option>`).join('')}</datalist>
      ${trade ? `<p class="hint" id="hint-price">${esc(dr.priceHint || 'We fill in that day’s close when we have it.')}</p>` : ''}
      <p class="ferr" id="err-ticker" hidden></p><p class="ferr" id="err-shares" hidden></p><p class="ferr" id="err-price" hidden></p><p class="ferr" id="err-date" hidden></p>
      <div class="group" style="margin-top:14px">
        <label class="cell stack"><span class="lab">${trade ? 'Why this trade' : 'Your thesis'}</span><textarea name="why" maxlength="240" placeholder="${trade ? 'One line on why.' : 'What do you believe, in a line or two?'}" aria-describedby="err-why">${esc(dr.why)}</textarea></label>
        <label class="cell stack"><span class="lab">I’m wrong if</span><textarea name="wrongIf" maxlength="200" placeholder="What would prove it wrong?">${esc(dr.wrongIf)}</textarea></label>
        ${trade && (dr.side || 'buy') === 'buy' ? `<label class="cell"><span class="lab">Setup</span><select name="setup"><option value="">Optional</option>${S.SETUPS.map((x) => `<option${dr.setup === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="cell"><span class="lab">Stop</span><input name="stop" type="number" inputmode="decimal" min="0" step="any" placeholder="Exit if it falls to $" value="${esc(dr.stop)}"></label>
        <label class="cell"><span class="lab">Target</span><input name="target" type="number" inputmode="decimal" min="0" step="any" placeholder="Optional $" value="${esc(dr.target)}"></label>` : ''}
        ${trade ? `<label class="cell"><span class="lab">Feeling</span><select name="feeling"><option value="">Optional</option>${S.FEELINGS.map((x) => `<option${dr.feeling === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}
      </div><p class="ferr" id="err-why" hidden></p>
      <div id="guard" aria-live="polite">${guardHTML(dr)}</div>
      <button class="btn primary" type="submit" style="margin-top:18px">Save ${trade ? 'trade' : 'idea'}</button></form>`, { title: trade ? 'New trade' : 'New idea' });
  return true;
}
let chatTurns = [], chatCtl = null;
const SUGG = ['What matters for my stocks this week?', 'Why did my portfolio move today?', 'How does my AMD idea overlap with what I own?', 'Which politicians traded my stocks?'];
function askSheet() {
  openSheet(`<p class="foot" style="padding:4px 4px 8px">Claude answers from your holdings, journal, calendar, news and filings in this demo. It explains; it won’t tell you to buy or sell.</p>
    <div class="chat" id="chat" aria-live="polite"></div>
    <div class="sugg" id="sugg" ${chatTurns.length ? 'hidden' : ''}>${SUGG.map((q) => `<button type="button" data-q="${esc(q)}" disabled>${esc(q)}</button>`).join('')}</div>
    <p class="foot" id="chat-note" hidden></p>
    <form class="composer" data-ask><label for="askbox" style="position:absolute;left:-9999px">Your question</label><input id="askbox" name="q" maxlength="400" autocomplete="off" placeholder="Ask about your portfolio" disabled><button class="send" type="submit" aria-label="Send" disabled>↑</button></form>`, { title: 'Ask Syft', chat: true });
  for (const m of chatTurns) { const el = document.createElement('div'); el.className = 'msg ' + (m.role === 'user' ? 'me' : 'ai'); el.textContent = m.content; $('#chat').append(el); }
  AI.getSample().then((sample) => {
    const box = $('#askbox'); if (!box) return;
    if (!sample) { const n = $('#chat-note'); n.hidden = false; n.textContent = 'Ask Syft runs on Claude in the shared demo link.'; return; }
    box.disabled = false; $('form[data-ask] .send').disabled = false; document.querySelectorAll('#sugg button').forEach((b) => (b.disabled = false)); box.focus();
  });
  return true;
}
async function sendChat(q) {
  q = q.trim(); const box = $('#askbox'); if (!q || !box || box.disabled) return;
  chatCtl?.abort(); chatCtl = new AbortController(); const ctl = chatCtl;
  chatTurns.push({ role: 'user', content: q }); $('#sugg').hidden = true;
  const me = document.createElement('div'); me.className = 'msg me'; me.textContent = q; $('#chat').append(me);
  const a = document.createElement('div'); a.className = 'msg ai loading'; a.textContent = 'Thinking'; $('#chat').append(a);
  box.value = ''; box.disabled = true; a.scrollIntoView({ block: 'end' }); const note = $('#chat-note'); note.hidden = true;
  try {
    const r = await AI.chat(chatTurns, aiContext(), { signal: ctl.signal, onText: ({ text }) => { a.classList.remove('loading'); a.textContent = text; } });
    a.classList.remove('loading'); a.textContent = r.text; chatTurns.push({ role: 'assistant', content: r.text });
    if (r.flagged) { note.hidden = false; note.textContent = 'That answer may read like advice. Syft is for learning, not buy or sell decisions.'; }
  } catch (e) {
    a.classList.remove('loading'); if (e?.text) { a.textContent = e.text; chatTurns.push({ role: 'assistant', content: e.text }); } else a.remove();
    const msg = AI.errorCopy(e); if (msg) { note.hidden = false; note.textContent = msg; }
  } finally { const b2 = $('#askbox'); if (b2) { b2.disabled = false; b2.focus(); } }
}

// ---------- routing (plain #tokens) ----------
const TABS = ['journal', 'today', 'radar'];
let opener = null, inApp = false;
const SHEETS = { 'cal-': calSheet, 'buy-': buySheet, 'pos-': posSheet, 'news-': newsSheet, 'event-': eventSheet, 'stock-': stockSheet, 'person-': personSheet, 'entry-': entrySheet };
function route() {
  const h = location.hash.slice(1) || 'today';
  const base = (pre) => { if (!$('#view').innerHTML) render(st.tab || (pre === 'news-' || pre === 'event-' || pre === 'cal-' ? 'radar' : pre === 'pos-' || pre === 'entry-' ? 'journal' : 'today')); };
  for (const [pre, fn] of Object.entries(SHEETS)) if (h.startsWith(pre)) { base(pre); if (!fn(h.slice(pre.length))) location.replace('#' + (st.tab || 'today')); return; }
  if (h === 'plan' || h === 'learn' || h === 'pnl' || h === 'whatif') { st.jtab = h; save(); location.replace('#journal'); if (st.tab === 'journal') render('journal'); return; }
  if (h === 'alerts') { base(); alertsSheet(); return; }
  if (h === 'welcome') { base(); welcomeSheet(); return; }
  if (h === 'buynew') { base(); buyFormSheet(); return; }
  if (h === 'watchlist') { st.rtab = 'watch'; save(); location.replace('#radar'); if (st.tab === 'radar') render('radar'); return; }
  if (h === 'social' || h === 'calendar') { st.rtab = h; save(); location.replace('#radar'); if (st.tab === 'radar') render('radar'); return; }
  if (h === 'coach') { const v = $('#view'); if (!v.innerHTML) render(st.tab || 'journal'); coachSheet(); return; }
  if (h === 'ask') { base(); askSheet(); return; }
  if (h === 'new') { base(); newSheet(); return; }
  if (!TABS.includes(h)) { location.replace('#' + (st.tab || 'today')); return; }
  const wasOpen = closeSheet();
  if (wasOpen && st.tab === h && $('#view').innerHTML) { const el = opener && document.querySelector(opener); (el || $('#view')).focus({ preventScroll: !!el }); opener = null; inApp = false; return; }
  inApp = false; render(h);
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function render(tab) {
  const changed = st.tab !== tab;
  st.tab = tab; paint(tab, changed);
  if (changed && !calm()) { const v = $('#view'); v.classList.remove('fadein'); void v.offsetWidth; v.classList.add('fadein'); }
}
function paint(tab, changed) {
  $('#view').innerHTML = views[tab]();
  document.querySelectorAll('.tabs a').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.title = `${{ journal: 'Journal', today: 'Today', radar: 'Syft' }[tab]} · SYFT`;
  if (changed) window.scrollTo(0, 0);
  fillSlots(); kickAI(); updateBell();
}
function rerender() {
  const y = window.scrollY, sy = $('#sheet').scrollTop; render(st.tab || 'today'); window.scrollTo(0, y);
  const h = location.hash.slice(1);
  for (const [pre, fn] of Object.entries(SHEETS)) if (h.startsWith(pre)) fn(h.slice(pre.length));
  if (h === 'new') newSheet();
  if (h === 'alerts') alertsSheet();
  if (h === 'welcome') welcomeSheet();
  if (h === 'buynew') buyFormSheet();
  if (h === 'coach') coachSheet();
  $('#sheet').scrollTop = sy;
}

// ---------- first-run flow ----------
function onboard(step) {
  const day = st.day;
  if (step === 'demo' || step === 'connect') {
    st = { ...fresh(), onboarded: true, day }; chatTurns = []; save(); inApp = false; closeSheet(); location.replace('#today'); render('today');
    toast(step === 'connect' ? 'Connected (demo): loaded Maya’s Robinhood account.' : 'You’re exploring Maya’s demo account.');
  } else if (step === 'fresh') { st = { ...blank(), day, wstep: 1 }; chatTurns = []; save(); welcomeSheet(); $('#sheet-h')?.focus(); }
  else if (step === 'skip') { st.wstep = 2; save(); welcomeSheet(); $('#sheet-h')?.focus(); }
  else if (step === 'next') { st.wstep = 3; save(); welcomeSheet(); $('#sheet-h')?.focus(); }
  else if (step === 'done') { st.onboarded = true; st.wstep = 0; save(); inApp = false; closeSheet(); location.replace('#today'); render('today'); toast('All set. Log a trade or plan a buy to get started.'); }
}

// ---------- interactions ----------
function fieldError(f, field, msg) {
  document.querySelectorAll('#sheet .ferr').forEach((x) => { x.hidden = true; x.textContent = ''; });
  f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  if (!field) return;
  const input = f.elements[field], err = document.getElementById('err-' + field);
  if (err) { err.hidden = false; err.textContent = msg; }
  if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
}
function draftFrom(f) {
  const fd = new FormData(f), dr = st.draft || {};
  st.draft = { ...dr, ticker: fd.get('ticker'), shares: fd.get('shares') ?? dr.shares, price: fd.get('price') ?? dr.price, priceAuto: f.price ? !!f.price.dataset.auto : dr.priceAuto, priceHint: $('#hint-price')?.textContent || dr.priceHint, date: fd.get('date'), why: fd.get('why'), wrongIf: fd.get('wrongIf'), feeling: fd.get('feeling') ?? dr.feeling, setup: fd.get('setup') ?? dr.setup, stop: fd.get('stop') ?? dr.stop, target: fd.get('target') ?? dr.target };
}
function prefill(f) {
  if (!f.price) return;
  const t = f.ticker.value.trim().toUpperCase(), date = f.date.value, i = E.sessionIndex(D, date), hint = $('#hint-price');
  if (f.price.value && !f.price.dataset.auto) return;
  if (C[t] && i >= 0 && D[i] === date) { f.price.value = C[t][i]; f.price.dataset.auto = '1'; hint.textContent = `${t} close on ${short(date)}.`; }
  else { if (f.price.dataset.auto) f.price.value = ''; delete f.price.dataset.auto; hint.textContent = C[t] ? 'No close for that date in the demo (weekend, holiday or outside the data). Enter your price.' : 'Enter the price you paid or received.'; }
}
document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-wipreset],[data-jtab],[data-quiz],[data-quizback],[data-quizretake],[data-calev],[data-ff],[data-bell],[data-watch],[data-onb],[data-onbwatch],[data-buy],[data-buynew],[data-buylog],[data-buyedit],[data-buydel],[data-newtrade],[data-welcome],[data-cal],[data-calnav],[data-news],[data-pos],[data-grade],[data-luck],[data-mistake],[data-ev],[data-stock],[data-person],[data-entry],[data-check],[data-follow],[data-feed],[data-rtab],[data-jf],[data-otab],[data-range],[data-airefresh],[data-q],[data-del],[data-reset],[data-ntype],[data-nside],[data-rstate],[data-askbtn],[data-newbtn]');
  if (!t) return;
  const d = t.dataset;
  const openFrom = (hash, sel) => { ev.preventDefault(); if (location.hash.slice(1) !== hash) { opener = sel; inApp = true; location.hash = hash; } };
  if (d.wipreset) { const p2 = PRESETS.find((x) => x.id === d.wipreset), w = st.wi;
    if (!p2) Object.assign(w, { mkt: 0, over: {}, preset: null });
    else { const big = Object.entries(W()).sort((a, b) => b[1] - a[1])[0]?.[0]; Object.assign(w, { mkt: p2.mkt, over: { ...(p2.over || {}), ...(p2.big && big ? { [big]: p2.big } : {}) }, preset: p2.id }); }
    save(); rerender(); $(`[data-wipreset="${d.wipreset}"]`)?.focus(); }
  else if (d.jtab) { st.jtab = d.jtab; save(); if (location.hash !== '#journal') location.hash = 'journal'; else { render('journal'); $(`[data-jtab="${d.jtab}"]`)?.focus(); } }
  else if (d.quiz) { const p2 = st.plan; if (p2.retake) { p2.answers = []; p2.retake = false; } p2.answers = [...(p2.answers || []), Number(d.quiz)].slice(0, S.QUIZ.length); save(); rerender(); (p2.answers.length < S.QUIZ.length ? $('.qopt') : $('.prof h2'))?.focus(); if (p2.answers.length === S.QUIZ.length) toast(`Your profile: ${E.riskProfile(p2.answers).profile}.`); }
  else if (t.matches('[data-quizback]')) { st.plan.answers = st.plan.answers.slice(0, -1); save(); rerender(); $('.qopt')?.focus(); }
  else if (t.matches('[data-quizretake]')) { st.plan.answers = []; save(); rerender(); $('.qopt')?.focus(); }
  else if (d.calev) { const c = S.calendar.find((x) => x.id === d.calev), ev = c?.event && linked().some((e) => e.id === c.event); openFrom(ev ? 'event-' + c.event : 'cal-' + d.calev, `[data-calev="${d.calev}"]`); }
  else if (d.ff) { st.ff = d.ff; rerender(); $(`[data-ff="${d.ff}"]`)?.focus(); }
  else if (t.matches('[data-bell]')) openFrom('alerts', '[data-bell]');
  else if (d.watch) {
    const on = !watching(d.watch); st.watch = on ? [...st.watch, { ticker: d.watch, added: today(), note: '' }] : st.watch.filter((w) => w.ticker !== d.watch); save(); rerender();
    (document.querySelector(`#sheet:not([hidden]) [data-watch="${d.watch}"]`) || document.querySelector(`#view [data-watch="${d.watch}"]`) || $('#wsearch'))?.focus({ preventScroll: true });
    toast(on ? `Watching ${d.watch}. It’s on your Syft watchlist.` : `Removed ${d.watch} from your watchlist.`);
  }
  else if (d.onb) onboard(d.onb);
  else if (d.onbwatch) { const tk = d.onbwatch, on = !watching(tk); st.watch = on ? [...st.watch, { ticker: tk, added: today(), note: '' }] : st.watch.filter((w) => w.ticker !== tk); save(); welcomeSheet(); $(`[data-onbwatch="${tk}"]`)?.focus(); }
  else if (d.buy) openFrom('buy-' + d.buy, `[data-buy="${d.buy}"]`);
  else if (t.matches('[data-buynew]')) {
    const [tk, ideaId] = (d.buynew || '').split('|'), idea = ideaId && entries().find((j) => j.id === ideaId), px = lastClose(tk);
    st.buyDraft = { ticker: tk || '', idea: ideaId || null, why: idea?.why || '', ...(px != null ? { zoneLow: +(px * 0.95).toFixed(2), zoneHigh: +px.toFixed(2), stop: +(px * 0.88).toFixed(2) } : {}) };
    openFrom('buynew', `[data-buynew="${d.buynew || ''}"]`);
  }
  else if (d.buyedit) { st.buyDraft = { editId: d.buyedit }; openFrom('buynew', `[data-buyedit="${d.buyedit}"]`); }
  else if (d.buydel) {
    if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Tap again to remove'; setTimeout(() => { t.dataset.confirm = ''; t.textContent = 'Remove from buylist'; }, 4000); return; }
    const b = st.buylist.find((x) => x.id === d.buydel); st.buylist = st.buylist.filter((x) => x.id !== d.buydel); save();
    inApp = false; location.replace('#' + (st.tab || 'journal')); closeSheet(); render(st.tab || 'journal'); toast(`Removed ${b?.ticker || ''} from your buylist.`);
  }
  else if (d.buylog) {
    const b = st.buylist.find((x) => x.id === d.buylog), px = lastClose(b.ticker);
    st.draft = { type: 'trade', side: 'buy', ticker: b.ticker, shares: b.shares, price: px ?? '', priceAuto: px != null, priceHint: px != null ? `Filled in with the ${short(D[E.sessionIndex(D, today())])} close. Change it to your real fill.` : '', date: today(), why: b.why, setup: b.setup || '', stop: b.stop ?? '', target: b.target ?? '', fromBuy: b.id };
    openFrom('new', `[data-buylog="${b.id}"]`);
  }
  else if (t.matches('[data-newtrade]')) {
    const tk = d.newtrade || '', px = tk ? lastClose(tk) : null;
    st.draft = { type: 'trade', side: 'buy', ticker: tk, date: today(), ...(px != null ? { price: px, priceAuto: true, priceHint: `Filled in with the ${short(D[E.sessionIndex(D, today())])} close.` } : {}) };
    openFrom('new', tk ? `[data-newtrade="${tk}"]` : '[data-newtrade]');
  }
  else if (t.matches('[data-welcome]')) { st.wstep = 0; save(); openFrom('welcome', '[data-welcome]'); }
  else if (t.matches('[data-askbtn]')) openFrom('ask', '[data-askbtn]');
  else if (t.matches('[data-newbtn]')) { st.draft = null; openFrom('new', '[data-newbtn]'); }
  else if (d.cal) { st.calSel = d.cal; if (d.cal.slice(0, 7) !== (st.calMonth || today().slice(0, 7))) st.calMonth = d.cal.slice(0, 7); rerender(); document.querySelector(`.cdn[data-cal="${d.cal}"]`)?.focus(); }
  else if (d.calnav != null) {
    if (d.calnav === '0') { st.calMonth = today().slice(0, 7); st.calSel = today(); }
    else { const [y, m] = (st.calMonth || today().slice(0, 7)).split('-').map(Number); st.calMonth = E.isoDay(new Date(Date.UTC(y, m - 1 + Number(d.calnav), 1))).slice(0, 7); }
    rerender(); document.querySelector(`[data-calnav="${d.calnav}"]`)?.focus();
  }
  else if (d.pos) openFrom('pos-' + d.pos, `#view [data-pos="${d.pos}"]`);
  else if (d.luck) { const [id, v] = d.luck.split('|'); st.reviews[id] = { grade: null, mistakes: [], lesson: '', ...reviewOf(id), reasonRight: v }; save(); rerender(); document.querySelector(`[data-luck="${CSS.escape(d.luck)}"]`)?.focus(); }
  else if (d.grade) { const [id, g] = d.grade.split('|'), rv = { mistakes: [], lesson: '', ...reviewOf(id) }; st.reviews[id] = { ...rv, grade: g }; save(); rerender(); $(`[data-grade="${id}|${g}"]`)?.focus(); toast(`Graded ${g}.`); }
  else if (d.mistake) { const [id, m] = d.mistake.split('|'), rv = { grade: null, lesson: '', mistakes: [], ...reviewOf(id) }, has = rv.mistakes.includes(m); st.reviews[id] = { ...rv, mistakes: has ? rv.mistakes.filter((x) => x !== m) : [...rv.mistakes, m] }; save(); rerender(); document.querySelector(`[data-mistake="${CSS.escape(d.mistake)}"]`)?.focus(); }
  else if (d.news) openFrom('news-' + d.news, `#view [data-news="${d.news}"]`);
  else if (d.ev) openFrom('event-' + d.ev, `#view [data-ev="${d.ev}"]`);
  else if (d.stock) openFrom('stock-' + d.stock, `#view [data-stock="${d.stock}"]`);
  else if (d.person) openFrom('person-' + d.person, `#view [data-person="${d.person}"]`);
  else if (d.entry) openFrom('entry-' + d.entry, `#view [data-entry="${d.entry}"]`);
  else if (d.check) {
    const [tk, id, v] = d.check.split('|'), h = st.holdings.find((x) => x.ticker === tk);
    h.reason.checks = { ...h.reason.checks, [id]: v }; if (v === 'broken') h.reason.state = 'broken'; save(); rerender();
    toast(v === 'holds' ? `Saved: your ${tk} reason still holds.` : `Saved: your ${tk} reason broke. ${tk} is now at risk.`);
  }
  else if (d.follow) { const on = !st.followed.includes(d.follow); st.followed = on ? [...st.followed, d.follow] : st.followed.filter((x) => x !== d.follow); save(); rerender(); document.querySelector(`#sheet:not([hidden]) [data-follow="${d.follow}"]`)?.focus(); toast(on ? `Following ${person(d.follow).name}.` : `Unfollowed ${person(d.follow).name}.`); }
  else if (d.rtab) { st.rtab = d.rtab; save(); rerender(); document.querySelector(`[data-rtab="${d.rtab}"]`)?.focus(); }
  else if (d.feed) { st.feed = d.feed; rerender(); document.querySelector(`[data-feed="${d.feed}"]`)?.focus(); }
  else if (d.jf) { st.jf = d.jf; rerender(); document.querySelector(`[data-jf="${d.jf}"]`)?.focus(); }
  else if (d.otab) { st.otab = d.otab; rerender(); document.querySelector(`#sheet [data-otab="${d.otab}"]`)?.focus(); }
  else if (d.range) { st[d.rkey] = d.range; save(); rerender(); (document.querySelector(`#sheet:not([hidden]) [data-range="${d.range}"]`) || document.querySelector(`#view [data-range="${d.range}"]`))?.focus(); }
  else if (d.airefresh) {
    const key = d.airefresh, [name, rest] = key.split(/[:@]/);
    const job = { portfolio: () => runAI(key, (s) => AI.analyze('portfolio', aiContext(), { signal: s, refresh: true }).then((r) => ({ text: r.text })), { refresh: true }),
      radar: () => runAI(key, (s) => AI.analyzeJSON('radar', aiContext(), { signal: s, refresh: true }).then((v) => ({ value: v })), { refresh: true }),
      journal: () => runAI(key, (s) => AI.analyzeJSON('journal', aiContext(), { signal: s, refresh: true }).then((v) => ({ value: v })), { refresh: true }),
      other: () => runAI(key, (s) => AI.analyze('otherSide', aiContext(), { signal: s, refresh: true, ticker: rest }).then((r) => ({ text: r.text })), { refresh: true }),
      entry: () => runAI(key, (s) => AI.analyze('entry', aiContext(), { signal: s, refresh: true, ticker: key.slice(6) }).then((r) => ({ text: r.text })), { refresh: true }) }[name];
    job?.();
  }
  else if (d.q) sendChat(d.q);
  else if (d.del) { const gone = st.mine.find((j) => j.id === d.del); if (gone) applyTrade(gone, -1); st.mine = st.mine.filter((j) => j.id !== d.del); save(); if (!$('#sheet').hidden) { inApp = false; location.replace('#' + (st.tab || 'journal')); closeSheet(); render(st.tab || 'journal'); } else rerender(); toast(`Deleted your ${gone?.ticker || ''} ${gone?.type === 'idea' ? 'idea' : 'trade'}.`); }
  else if (d.ntype) { const f = $('form[data-new]'); if (f) draftFrom(f); st.draft = { ...(st.draft || {}), type: d.ntype }; newSheet(); $(`[data-ntype="${d.ntype}"]`)?.focus(); }
  else if (d.nside) { const f = $('form[data-new]'); if (f) draftFrom(f); st.draft = { ...(st.draft || {}), side: d.nside }; t.parentElement.querySelectorAll('[data-nside]').forEach((b) => b.setAttribute('aria-pressed', String(b === t))); }
  else if (d.rstate) { const f = t.closest('form'); f.state.value = d.rstate; t.parentElement.querySelectorAll('[data-rstate]').forEach((b) => b.setAttribute('aria-pressed', String(b === t))); }
  else if (t.matches('[data-reset]')) {
    if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Tap again to reset'; setTimeout(() => { t.dataset.confirm = ''; t.textContent = 'Reset demo'; }, 4000); return; }
    try { localStorage.removeItem(KEY); } catch {}
    st = { ...fresh(), onboarded: true }; chatTurns = []; save(); $('#day').value = st.day; t.dataset.confirm = ''; t.textContent = 'Reset demo';
    closeSheet(); location.hash === '#today' ? render('today') : (location.hash = 'today'); toast('Demo reset to the start.');
  }
});
document.addEventListener('submit', (ev) => {
  const f = ev.target;
  if (f.matches('form[data-edit]')) {
    ev.preventDefault();
    const h = st.holdings.find((x) => x.ticker === f.dataset.edit), fd = new FormData(f), because = fd.get('because').trim();
    if (!because) { fieldError(f, 'because', 'Write one line on why you own it.'); return; }
    const mid = fd.get('metric'), raw = String(fd.get('value') ?? '').trim(), wrongIf = fd.get('wrongIf').trim();
    if (mid && (raw === '' || !Number.isFinite(Number(raw)))) { fieldError(f, 'value', 'Enter the number that would prove you wrong.'); return; }
    const rule = mid ? { metric: mid, op: fd.get('op'), value: Number(raw), periods: Number(fd.get('periods')) } : null, old = h.reason;
    const changed = old.because !== because || (old.wrongIf || '') !== wrongIf || JSON.stringify(old.rule || null) !== JSON.stringify(rule);
    const history = !changed ? old.history : [...(old.history || (old.because ? [firstVersion(h)] : [])), { date: today(), because, wrongIf, rule }];
    h.reason = { ...old, because, wrongIf, rule, history, state: fd.get('state') }; save(); rerender(); toast(`Saved your ${h.ticker} reason.`);
  } else if (f.matches('form[data-new]')) {
    ev.preventDefault();
    const fd = new FormData(f), type = st.draft?.type || 'idea';
    const e = type === 'idea'
      ? { id: 'u' + Date.now().toString(36), type: 'idea', ticker: String(fd.get('ticker') || '').trim().toUpperCase(), date: fd.get('date'), why: String(fd.get('why') || '').trim(), wrongIf: String(fd.get('wrongIf') || '').trim() }
      : { id: 'u' + Date.now().toString(36), type: 'trade', ticker: String(fd.get('ticker') || '').trim().toUpperCase(), side: st.draft?.side || 'buy', shares: Number(fd.get('shares')), price: Number(fd.get('price')), date: fd.get('date'), why: String(fd.get('why') || '').trim(), wrongIf: String(fd.get('wrongIf') || '').trim(), feeling: fd.get('feeling') || '', ...(fd.get('setup') ? { setup: fd.get('setup') } : {}), ...(Number(fd.get('stop')) > 0 ? { stop: Number(fd.get('stop')) } : {}), ...(Number(fd.get('target')) > 0 ? { target: Number(fd.get('target')) } : {}) };
    const err = E.validateEntry(e, today(), entries());
    if (err) { fieldError(f, err.field, err.message); return; }
    const fromBuy = st.draft?.fromBuy; st.mine.push(e); applyTrade(e); if (fromBuy) st.buylist = st.buylist.filter((b) => b.id !== fromBuy); st.draft = null; if (e.type !== 'idea') st.jf = 'log'; save();
    inApp = false; location.replace('#journal'); closeSheet(); render('journal');
    const el = document.getElementById('j-' + e.id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    jobs.entry(e.id);
    toast(type === 'idea' ? `Idea saved. AI is checking how ${e.ticker} fits your holdings.` : `Trade saved: ${e.side === 'buy' ? 'bought' : 'sold'} ${e.shares} ${e.ticker}.${fromBuy ? ' Removed from your buylist.' : ''}${C[e.ticker] ? '' : ' (No prices for it in the demo, so it isn’t added to Today.)'}`);
  } else if (f.matches('form[data-search]')) {
    ev.preventDefault(); const first = $('#wresults [data-stock]'); if (first) first.click();
  } else if (f.matches('form[data-buy]')) {
    ev.preventDefault();
    const fd = new FormData(f), num = (k) => (String(fd.get(k) || '').trim() === '' ? null : Number(fd.get(k))), tk = String(fd.get('ticker') || '').trim().toUpperCase();
    const b = { ticker: tk, zoneLow: num('zoneLow'), zoneHigh: num('zoneHigh'), stop: num('stop'), target: num('target'), shares: num('shares'), setup: fd.get('setup') || '', why: String(fd.get('why') || '').trim() };
    if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(tk)) return fieldError(f, 'ticker', 'Enter a ticker, like AMD.');
    if (!(b.zoneLow > 0) || !(b.zoneHigh > 0)) return fieldError(f, 'zoneLow', 'Enter the price range you’d buy in.');
    if (b.zoneLow > b.zoneHigh) [b.zoneLow, b.zoneHigh] = [b.zoneHigh, b.zoneLow];
    if (b.stop != null && !(b.stop < b.zoneLow)) return fieldError(f, 'stop', 'Your stop should be below the buy zone.');
    if (b.target != null && !(b.target > b.zoneHigh)) return fieldError(f, 'target', 'Your target should be above the buy zone.');
    if (!(b.shares > 0)) return fieldError(f, 'shares', 'Enter how many shares you’d buy.');
    const dr = st.buyDraft || {}, ex = dr.editId && st.buylist.find((x) => x.id === dr.editId);
    if (ex) Object.assign(ex, b); else st.buylist.push({ id: 'b' + Date.now().toString(36), added: today(), idea: dr.idea || null, ...b });
    const id = ex ? ex.id : st.buylist.at(-1).id; st.buyDraft = null; save();
    inApp = false; location.replace('#journal'); closeSheet(); render('journal');
    const el = document.getElementById('buy-' + id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); el.focus({ preventScroll: true }); }
    toast(ex ? `Saved your ${tk} plan.` : `Added ${tk} to your buylist. You’ll get an alert when it reaches your zone.`);
  } else if (f.matches('form[data-lesson]')) {
    ev.preventDefault(); const id = f.dataset.lesson; st.reviews[id] = { grade: null, mistakes: [], ...reviewOf(id), lesson: f.lesson.value.trim() }; save(); rerender(); toast('Lesson saved.');
  } else if (f.matches('form[data-ask]')) { ev.preventDefault(); sendChat(f.q.value); }
});
document.addEventListener('input', (ev) => {
  const wf = ev.target.closest('form[data-wi]'); if (wf) { const w = st.wi, n = ev.target.name; if (n === 'mkt') w.mkt = Number(ev.target.value); else if (n.startsWith('over_')) w.over = { ...w.over, [n.slice(5)]: Number(ev.target.value) }; else if (n === 'buy') { w.buy = ev.target.checked; save(); rerender(); $('form[data-wi] [name=buy]')?.focus(); return; }
    w.preset = null; save(); const o = $(n === 'mkt' ? '#wi-mkt-v' : `#wi-${n.slice(5)}-v`); if (o) o.textContent = sPct(Number(ev.target.value), 0); $('#wiout').innerHTML = wiOut(); document.querySelectorAll('[data-wipreset]').forEach((b) => b.setAttribute('aria-pressed', 'false')); return; }
  const gf = ev.target.closest('form[data-goal]'); if (gf) { const v = (k) => Math.max(0, Number(gf.elements[k].value) || 0); Object.assign(st.plan, { goal: v('goal'), years: Math.max(1, v('years')), start: v('start'), monthly: v('monthly') }); save(); $('#goalout').innerHTML = goalOut(); return; }
  if (ev.target.id === 'wsearch') { st.q = ev.target.value; const r = $('#wresults'); if (r) { r.innerHTML = searchResults(st.q); r.hidden = !st.q.trim(); } return; }
  const f = ev.target.closest('form[data-new]'); if (!f) return;
  if (ev.target.name === 'price') delete f.price.dataset.auto;
  if (ev.target.getAttribute('aria-invalid')) { ev.target.removeAttribute('aria-invalid'); const e2 = document.getElementById('err-' + ev.target.name); if (e2) e2.hidden = true; }
  draftFrom(f); const g = $('#guard'); if (g) g.innerHTML = guardHTML(st.draft);
});
document.addEventListener('change', (ev) => {
  const f = ev.target.closest('form[data-new]'); if (!f || !['ticker', 'date'].includes(ev.target.name)) return;
  prefill(f); draftFrom(f); const g = $('#guard'); if (g) g.innerHTML = guardHTML(st.draft);
});
$('#day').addEventListener('change', (e) => { st.day = e.target.value; st.calMonth = null; st.calSel = null; save(); rerender(); toast(`Demo day: ${fmtDay(st.day, { weekday: 'long', month: 'short', day: 'numeric' })}.`); });
$('#sheet-close').addEventListener('click', () => {
  if (location.hash === '#welcome') { if (st.wstep > 0) { st.wstep--; save(); welcomeSheet(); return; } st.onboarded = true; save(); inApp = false; location.replace('#' + (st.tab || 'today')); return; } if (inApp) history.back(); else location.replace('#' + (st.tab || 'today')); });
$('#sheet').addEventListener('click', (e) => { if (e.target === $('#sheet')) $('#sheet-close').click(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#sheet').hidden) {
    if (e.target.matches?.('textarea, input[type=text], input:not([type])') && e.target.value) { e.target.blur(); return; }
    $('#sheet-close').click(); return;
  }
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.closest?.('.tabs')) {
    const i = TABS.indexOf(st.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    location.hash = n; setTimeout(() => document.querySelector(`.tabs a[data-tab="${n}"]`)?.focus(), 0);
  }
});
addEventListener('hashchange', route);
if (![...$('#day').options].some((o) => o.value === st.day)) st.day = S.DEMO.startDay;
$('#day').value = st.day;
if (!st.onboarded && location.hash !== '#welcome') location.replace('#welcome');
route();

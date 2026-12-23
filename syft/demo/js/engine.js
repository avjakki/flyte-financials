// FFR (Flyte Financials Radar) engine: pure functions, no DOM, no clock. "today" is always passed in.
// Shared contract: docs/architecture/coding-standards.md

export const MIN_RELIABLE_N = 8;
const DAY = 86400000;

const toDate = (iso) => new Date(iso.slice(0, 10) + 'T12:00:00Z');
export const isoDay = (d) => d.toISOString().slice(0, 10);

/** Calendar days from a to b (ISO strings), positive when b is later. */
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);

/** Weekdays strictly after `from` up to and including `to` (prototype has no holiday calendar). */
export function tradingDaysBetween(from, to) {
  let n = 0, d = toDate(from);
  const end = toDate(to);
  while (d < end) { d = new Date(d.getTime() + DAY); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return n;
}

/** Absolute % close-to-close moves. prices: [{date, close}] sorted ascending. */
export function dailyMoves(prices) {
  const out = [];
  for (let i = 1; i < prices.length; i++) {
    out.push({ date: prices[i].date, move: Math.abs(prices[i].close / prices[i - 1].close - 1) * 100 });
  }
  return out;
}

/** Usual move on event days vs all other days. Every result carries n and range (NFR1). */
export function usualMove(moves, eventDates) {
  const ev = new Set(eventDates);
  const a = moves.filter((m) => ev.has(m.date)), b = moves.filter((m) => !ev.has(m.date));
  const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x.move, 0) / xs.length : null);
  return {
    meanEvent: mean(a), meanOther: mean(b), nEvent: a.length, nOther: b.length,
    from: moves[0]?.date ?? null, to: moves.at(-1)?.date ?? null,
    reliable: a.length >= MIN_RELIABLE_N,
  };
}

/** Is a statistic bigger on event days than on other days? */
export const elevated = (stat) => !!stat && stat.meanEvent != null && stat.meanEvent > stat.meanOther;

/**
 * Link events to holdings.
 * Macro events link to holdings that have a usual-move statistic for that event type.
 * Company events (earnings) link to the holding with that ticker.
 */
export function linkEvents(events, holdings, stats) {
  const held = new Set(holdings.map((h) => h.ticker));
  return events
    .map((e) => {
      const tickers = e.ticker
        ? (held.has(e.ticker) ? [e.ticker] : [])
        : holdings.filter((h) => stats[h.ticker]?.[e.type] || (h.reason?.tests || []).includes('macro:' + e.type)).map((h) => h.ticker);
      return { ...e, tickers };
    })
    .filter((e) => e.tickers.length)
    .sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
}

/** Does this event test the holding's stated reason? */
export function reasonTested(holding, event) {
  const tests = holding.reason?.tests || [];
  if (event.ticker) return event.ticker === holding.ticker ? tests.includes('earnings') : tests.includes('earnings:' + event.ticker);
  return tests.includes('macro:' + event.type);
}

/** How a market-calendar event touches your holdings and watchlist. `direct`: your own stock reports, or the event tests a reason you wrote. */
export function calendarHits(ev, holdings, watch = []) {
  const direct = [], related = [];
  for (const h of holdings) {
    if (ev.ticker === h.ticker || reasonTested(h, { ...ev, ticker: ev.kind === 'earnings' ? ev.ticker : undefined })) direct.push(h.ticker);
    else if (ev.related?.[h.ticker]) related.push(h.ticker);
  }
  return { direct, related, watch: watch.includes(ev.ticker) ? [ev.ticker] : [] };
}

const hasReason = (h) => !!(h.reason && h.reason.because && h.reason.because.trim());

/** Does `v` cross the owner's "wrong if" line? */
const misses = (rule, v) => (rule.op === 'above' ? v > rule.value : v < rule.value);

/**
 * Check a measurable "wrong if" against its readings (oldest first).
 * broken: the latest `periods` readings all cross the line. slipping: the latest one does, but not enough in a row yet. holds: the latest does not.
 */
export function checkRule(rule, metric) {
  if (!rule || !metric?.readings?.length) return null;
  const rows = metric.readings.map((r) => ({ ...r, miss: misses(rule, r.v) }));
  let streak = 0;
  for (let i = rows.length - 1; i >= 0 && rows[i].miss; i--) streak++;
  return { state: streak >= rule.periods ? 'broken' : streak ? 'slipping' : 'holds', streak, rows, latest: rows.at(-1) };
}

export const fmtMetric = (m, v) => `${v}${m.unit}`;
export const ruleText = (rule, m) => `${m.label} is ${rule.op} ${fmtMetric(m, rule.value)}${rule.periods > 1 ? ` for ${rule.periods} ${m.per}s in a row` : ''}`;

/**
 * Status answers one question: is the owner's reason still true? Only the owner's own "wrong if" can change it.
 * An event being close never does; events are shown separately as the next test.
 */
export function status(holding, metrics) {
  const r = holding.reason || {}, m = (metrics?.[holding.ticker] || []).find((x) => x.id === r.rule?.metric), c = checkRule(r.rule, m);
  if (r.state === 'broken') return { level: 'at-risk', why: 'You marked this reason as broken.', check: c, metric: m };
  if (!hasReason(holding)) return { level: 'no-check', why: 'No reason written yet.' };
  if (!c) return { level: 'no-check', why: 'Your “wrong if” has no number Syft can check yet.' };
  const now = `${m.label}: ${fmtMetric(m, c.latest.v)}. Your line: ${r.rule.op} ${fmtMetric(m, r.rule.value)}`;
  const level = { broken: 'at-risk', slipping: 'watch', holds: 'on-track' }[c.state];
  const tail = c.state === 'slipping' ? `, crossed ${c.streak} of ${r.rule.periods} ${m.per}s.` : c.state === 'broken' && r.rule.periods > 1 ? `, crossed ${c.streak} ${m.per}s in a row.` : '.';
  return { level, why: now + tail, check: c, metric: m };
}

/**
 * Each version of a reason, oldest first, with how the price moved since the version before it.
 * `loosened`: the same number is now easier to pass. `afterDrop`: it changed after a fall of 5% or more.
 */
export function reasonHistory(history, priceAt) {
  return (history || []).map((h, i, all) => {
    const prev = all[i - 1], a = prev && priceAt(prev.date), b = priceAt(h.date), move = a && b ? (b / a - 1) * 100 : null;
    const p = prev?.rule, r = h.rule, same = p && r && p.metric === r.metric && p.op === r.op;
    const easier = same && ((r.op === 'below' ? r.value < p.value : r.value > p.value) || r.periods > p.periods);
    const harder = same && ((r.op === 'below' ? r.value > p.value : r.value < p.value) || r.periods < p.periods);
    return { ...h, move, afterDrop: move != null && move <= -5, loosened: !!(easier && !harder) || !!(p && !r) };
  });
}

/** Was a closed trade right or lucky? The result and whether the reason came true are separate questions. */
export function verdict(pl, reasonRight) {
  if (reasonRight !== 'yes' && reasonRight !== 'no') return null;
  return pl > 0 ? (reasonRight === 'yes' ? 'right' : 'lucky') : (reasonRight === 'yes' ? 'unlucky' : 'wrong');
}

/** Tested events that already happened and have no recorded verdict yet. */
export function pendingChecks(holdings, linked, today) {
  const out = [];
  for (const h of holdings) {
    for (const e of linked) {
      if (e.date < today && daysBetween(e.date, today) <= 14 && e.tickers.includes(h.ticker)
          && reasonTested(h, e) && !(h.reason?.checks || {})[e.id]) {
        out.push({ ticker: h.ticker, event: e });
      }
    }
  }
  return out;
}

/** The Today payload. */
export function brief(state, today) {
  const linked = linkEvents(state.events, state.holdings, state.stats);
  const todays = linked.filter((e) => e.date === today);
  const week = linked.filter((e) => e.date > today && daysBetween(today, e.date) <= 7);
  const statuses = state.holdings.map((h) => ({ ticker: h.ticker, name: h.name, ...status(h, state.metrics) }));
  const order = { 'at-risk': 0, watch: 1, 'no-check': 2, 'on-track': 3 };
  statuses.sort((a, b) => order[a.level] - order[b.level]);
  const touched = new Set(todays.flatMap((e) => e.tickers));
  return {
    date: today,
    quiet: todays.length === 0,
    headline: todays.length
      ? `${todays.length} event${todays.length > 1 ? 's' : ''} today ${todays.length > 1 ? 'touch' : 'touches'} ${touched.size} of your ${state.holdings.length} stocks.`
      : 'Nothing important for your stocks today.',
    statuses, today: todays, week,
    missingReasons: state.holdings.filter((h) => !hasReason(h)).map((h) => h.ticker),
    pending: pendingChecks(state.holdings, linked, today),
  };
}

/** Compliance copy rule (architecture §8): descriptive language only. */
// Flags advice and predictions, not factual words like "bought" in a filing.
export const BANNED = /\b(you should|you must|we recommend|(buy|sell) now|consider (buying|selling)|will (rise|fall|drop|jump|go up|go down|beat|miss)|guaranteed?|sure thing)\b/i;
export const copyViolations = (texts) => texts.filter((t) => BANNED.test(t));

/**
 * Filings feed: public trades by insiders and politicians.
 * Shows filings on stocks you hold, plus any filing by someone you follow.
 * Each item carries the disclosure delay so a stale trade is never shown as news.
 */
export function filingsFeed(filings, people, holdings, followed, today, { days = 60 } = {}) {
  const held = new Set(holdings.map((h) => h.ticker));
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  return filings
    .filter((f) => f.filed <= today && daysBetween(f.filed, today) <= days)
    .filter((f) => held.has(f.ticker) || followed.includes(f.person))
    .map((f) => ({
      ...f, who: byId[f.person], yours: held.has(f.ticker), followed: followed.includes(f.person),
      delay: daysBetween(f.traded, f.filed), age: daysBetween(f.traded, today),
    }))
    .sort((a, b) => (a.filed < b.filed ? 1 : a.filed > b.filed ? -1 : 0));
}

/** Plain-English context for a filing (descriptive only). */
export function filingContext(f) {
  if (f.scheduled) return 'A pre-scheduled sale under a 10b5-1 plan (a trading plan set up months ahead), so it says little about today.';
  if (f.who?.kind === 'politician') return 'Members of Congress have up to 45 days to disclose a trade, and amounts are reported only as a range.';
  if (f.action === 'buy') return 'An open purchase with their own money. Insiders sell for many reasons but usually buy for one.';
  return 'A sale that was not pre-scheduled. Sales can be for taxes, diversification or personal reasons.';
}

/** Portfolio value weights from prices. Missing prices count as zero. */
export function weights(holdings, prices) {
  const val = Object.fromEntries(holdings.map((h) => [h.ticker, h.shares * (prices[h.ticker] || 0)]));
  const total = Object.values(val).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(val).map(([t, v]) => [t, total ? v / total : 0]));
}

/**
 * Portfolio-level impact of one event: share of portfolio value it touches and a typical swing.
 * typicalSwing = sum(weight x usual event-day move), an upper bound because it ignores
 * stocks moving in opposite directions. Only holdings with history count toward the swing.
 */
export function portfolioImpact(event, w, stats) {
  const exposed = event.tickers.reduce((s, t) => s + (w[t] || 0), 0);
  let swing = 0, withHistory = 0, minN = Infinity;
  for (const t of event.tickers) {
    const st = stats[t]?.[event.type];
    if (st && st.meanEvent != null) { swing += (w[t] || 0) * st.meanEvent; withHistory += w[t] || 0; minN = Math.min(minN, st.nEvent); }
  }
  return { exposed, typicalSwing: withHistory ? swing : null, coverage: exposed ? withHistory / exposed : 0, n: isFinite(minN) ? minN : 0 };
}

// ---------- prices (end-of-day closes only; FR27) ----------
/** Index of the last session on or before `day`, or -1. */
export function sessionIndex(dates, day) {
  let lo = 0, hi = dates.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (dates[m] <= day) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}

/** Close on `day` and change versus the session before. `stale` when `day` is past the data. */
export function dayChange(dates, closes, day) {
  const i = sessionIndex(dates, day);
  if (i < 1) return null;
  const close = closes[i], prev = closes[i - 1];
  return { date: dates[i], close, prev, chg: close - prev, pct: (close / prev - 1) * 100, stale: dates[i] !== day };
}

/** Mean absolute daily % move over the `n` sessions before `day` (excluding `day` itself). */
export function usualDailyMove(dates, closes, day, n = 63) {
  const i = sessionIndex(dates, day);
  const from = Math.max(1, i - n);
  const xs = [];
  for (let k = from; k < i; k++) xs.push(Math.abs(closes[k] / closes[k - 1] - 1) * 100);
  return xs.length ? { mean: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length, from: dates[from], to: dates[i - 1] } : null;
}

/** First session that could price in a story published at ISO time `t` (after 4 PM ET counts as next day), and its % move.
 *  Returns null when that session is after `day` (no look-ahead) or outside the data. */
export function newsReaction(dates, closes, t, day) {
  const after = t.slice(11, 16) >= '21:00', d0 = t.slice(0, 10);
  const i = dates.findIndex((d) => (after ? d > d0 : d >= d0));
  if (i < 1 || dates[i] > day) return null;
  return { date: dates[i], pct: (closes[i] / closes[i - 1] - 1) * 100 };
}

export const RANGES = { '1W': 5, '1M': 21, '3M': 63 };

/** Points for a chart ending at `day`, `range` sessions back (plus the base session). */
export function rangeSeries(dates, closes, day, range) {
  const i = sessionIndex(dates, day);
  if (i < 0) return [];
  const start = Math.max(0, i - RANGES[range]);
  return dates.slice(start, i + 1).map((d, k) => ({ date: d, v: closes[start + k] }));
}

/** Value of the current holdings over a range (what they would have been worth each session). */
export function portfolioSeries(holdings, dates, closes, day, range) {
  const per = holdings.map((h) => rangeSeries(dates, closes[h.ticker], day, range));
  return (per[0] || []).map((p, k) => ({ date: p.date, v: per.reduce((s, ser, j) => s + ser[k].v * holdings[j].shares, 0) }));
}

/** Portfolio value and day change at `day`. */
export function portfolioToday(holdings, dates, closes, day) {
  const rows = holdings.map((h) => ({ ...h, dc: dayChange(dates, closes[h.ticker], day) }));
  const value = rows.reduce((s, r) => s + (r.dc ? r.dc.close * r.shares : 0), 0);
  const prev = rows.reduce((s, r) => s + (r.dc ? r.dc.prev * r.shares : 0), 0);
  const date = rows[0]?.dc?.date ?? null;
  return { value, chg: value - prev, pct: prev ? (value / prev - 1) * 100 : 0, date, stale: !!rows[0]?.dc?.stale, rows };
}

/** Today's movers, largest first, each compared with its usual daily move. */
export function movers(holdings, dates, closes, day) {
  return holdings.map((h) => {
    const dc = dayChange(dates, closes[h.ticker], day);
    const u = usualDailyMove(dates, closes[h.ticker], day);
    return { ticker: h.ticker, name: h.name, dc, usual: u, ratio: dc && u ? Math.abs(dc.pct) / u.mean : null };
  }).filter((m) => m.dc).sort((a, b) => Math.abs(b.dc.pct) - Math.abs(a.dc.pct));
}

// ---------- trade journal (FR26) ----------
/**
 * Walk entries oldest first, matching sells to earlier buys first-in, first-out.
 * Buy results: 'open' (P/L on shares still held, at `lastClose`), 'sold' (fully sold later) or partly sold.
 * Sell results: 'closed' (realized vs the cost of the shares sold) or 'unmatched' (no earlier buy; not counted).
 */
export function journalReview(entries, lastClose) {
  // Ideas have no side and never affect P/L; only buys and sells are matched.
  const sorted = entries.filter((e) => e.side === 'buy' || e.side === 'sell').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const lots = {}, remaining = {}, results = {}, closed = [];
  for (const e of sorted) {
    const q = (lots[e.ticker] ||= []);
    if (e.side === 'buy') { q.push({ id: e.id, left: e.shares, price: e.price }); remaining[e.id] = e.shares; continue; }
    let need = e.shares, cost = 0, matched = 0;
    while (need > 0 && q.length) {
      const lot = q[0], take = Math.min(need, lot.left);
      cost += take * lot.price; matched += take; need -= take; lot.left -= take; remaining[lot.id] -= take;
      if (lot.left <= 1e-9) q.shift();
    }
    if (!matched) { results[e.id] = { kind: 'unmatched' }; continue; }
    const pl = e.price * matched - cost;
    results[e.id] = { kind: 'closed', pl, pct: (e.price / (cost / matched) - 1) * 100, avg: cost / matched, matched, oversold: need > 1e-9 ? need : 0 };
    closed.push(pl);
  }
  for (const e of sorted) {
    if (e.side !== 'buy') continue;
    const left = remaining[e.id], lc = lastClose(e.ticker);
    if (left <= 1e-9) { results[e.id] = { kind: 'sold' }; continue; }
    if (lc != null) results[e.id] = { kind: 'open', pl: (lc - e.price) * left, pct: (lc / e.price - 1) * 100, left, partial: left < e.shares };
  }
  const avgCost = {}, held = {};
  for (const [t, q] of Object.entries(lots)) {
    const sh = q.reduce((a, l) => a + l.left, 0);
    if (sh > 1e-9) { held[t] = sh; avgCost[t] = q.reduce((a, l) => a + l.left * l.price, 0) / sh; }
  }
  const wins = closed.filter((x) => x > 0).length;
  return {
    results, avgCost, held,
    summary: { entries: entries.length, trades: sorted.length, ideas: entries.length - sorted.length, closed: closed.length, wins, winRate: closed.length ? wins / closed.length : null,
      realized: closed.reduce((a, b) => a + b, 0), openTickers: Object.keys(held) },
  };
}

/** Shares of `ticker` the journal holds as of the end of `date`. */
export function journalSharesOn(entries, ticker, date) {
  return entries.filter((e) => e.ticker === ticker && e.date <= date && (e.side === 'buy' || e.side === 'sell')).reduce((s, e) => s + (e.side === 'buy' ? e.shares : -e.shares), 0);
}

/**
 * Validate a new journal entry. Returns {field, message} or null.
 * `entries` (optional) lets a sell be checked against the shares logged before it.
 */
export function validateEntry(e, today, entries = []) {
  if (e.type === 'idea') {
    if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(e.ticker || '')) return { field: 'ticker', message: 'Enter a ticker, like AMD.' };
    if (!(e.why || '').trim()) return { field: 'why', message: 'Write your thesis in a line or two.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || e.date > today) return { field: 'date', message: "The date can't be after today." };
    return null;
  }
  if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(e.ticker || '')) return { field: 'ticker', message: 'Enter a ticker, like UBER.' };
  if (!['buy', 'sell'].includes(e.side)) return { field: 'side', message: 'Choose Buy or Sell.' };
  if (!(e.shares > 0) || !Number.isFinite(e.shares)) return { field: 'shares', message: 'Shares must be more than 0.' };
  if (!(e.price > 0) || !Number.isFinite(e.price)) return { field: 'price', message: 'Price must be more than $0.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) return { field: 'date', message: 'Pick a date.' };
  if (e.date > today) return { field: 'date', message: "The date can't be after today." };
  if (e.side === 'sell') {
    const have = journalSharesOn(entries, e.ticker, e.date);
    if (have <= 0) return { field: 'shares', message: `Your journal has no ${e.ticker} shares before this date. Log the buy first.` };
    if (e.shares > have + 1e-9) return { field: 'shares', message: `Your journal has only ${+have.toFixed(4)} ${e.ticker} shares on that date.` };
  }
  if (!(e.why || '').trim()) return { field: 'why', message: 'Write one line on why. That line is what makes the journal useful.' };
  return null;
}

/** Group buys and sells into positions (round trips): a position opens when a ticker goes from 0 shares and closes when it returns to 0.
 *  Realized P/L uses the FIFO results from journalReview; open positions add unrealized P/L at `lastClose`. */
export function positions(entries, lastClose, asOf) {
  const jr = journalReview(entries, lastClose);
  const trades = entries.filter((e) => e.side === 'buy' || e.side === 'sell').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.side === 'buy' ? -1 : 1));
  const out = [], cur = {};
  for (const e of trades) {
    let p = cur[e.ticker];
    if (!p) {
      if (e.side !== 'buy') continue;
      p = cur[e.ticker] = { id: e.id, ticker: e.ticker, opened: e.date, closed: null, legs: [], qty: 0, bought: 0, cost: 0, sold: 0, proceeds: 0, realized: 0,
        setup: e.setup || null, feeling: e.feeling || null, stop: e.stop ?? null, target: e.target ?? null, why: e.why, wrongIf: e.wrongIf || null };
      out.push(p);
    }
    p.legs.push(e);
    if (e.side === 'buy') { p.qty += e.shares; p.bought += e.shares; p.cost += e.shares * e.price; }
    else {
      const r = jr.results[e.id], m = r?.matched || 0;
      p.qty -= m; p.sold += m; p.proceeds += m * e.price; p.realized += r?.pl || 0;
      if (p.qty <= 1e-9) { p.qty = 0; p.closed = e.date; delete cur[e.ticker]; }
    }
  }
  for (const p of out) {
    p.status = p.closed ? 'closed' : 'open';
    p.avgEntry = p.cost / p.bought;
    p.avgExit = p.sold ? p.proceeds / p.sold : null;
    p.holdDays = daysBetween(p.opened, p.closed || asOf);
    if (p.status === 'closed') { p.pl = p.realized; p.pct = (p.avgExit / p.avgEntry - 1) * 100; }
    else {
      const lc = lastClose(p.ticker), openCost = p.legs.filter((l) => l.side === 'buy').reduce((a, l) => { const r = jr.results[l.id]; return a + (r?.kind === 'open' ? r.left * l.price : 0); }, 0);
      p.unrealized = lc != null ? p.qty * lc - openCost : null; p.last = lc;
      p.pl = p.realized + (p.unrealized || 0); p.pct = openCost ? ((p.qty * lc) / openCost - 1) * 100 : null;
    }
    // R multiple: result per share divided by the planned risk per share (entry minus stop). Null without a stop.
    const risk = p.stop != null ? p.avgEntry - p.stop : null, px = p.status === 'closed' ? p.avgExit : p.last;
    p.r = risk > 0 && px != null ? (px - p.avgEntry) / risk : null;
  }
  return out;
}

/** Trade-journal statistics over closed positions. Every figure carries n. */
export function journalStats(pos) {
  const closed = pos.filter((p) => p.status === 'closed'), wins = closed.filter((p) => p.pl > 0), losses = closed.filter((p) => p.pl <= 0);
  const sum = (xs) => xs.reduce((a, p) => a + p.pl, 0), gw = sum(wins), gl = -sum(losses);
  const rs = closed.filter((p) => p.r != null);
  const group = (key) => Object.values(closed.reduce((a, p) => { const k = p[key] || 'None'; (a[k] ||= { key: k, n: 0, wins: 0, pl: 0 }); a[k].n++; a[k].wins += p.pl > 0; a[k].pl += p.pl; return a; }, {})).sort((a, b) => b.pl - a.pl);
  return {
    n: closed.length, wins: wins.length, losses: losses.length, winRate: closed.length ? wins.length / closed.length : null,
    realized: sum(closed), avgWin: wins.length ? gw / wins.length : null, avgLoss: losses.length ? -gl / losses.length : null,
    profitFactor: gl > 0 ? gw / gl : null, expectancy: closed.length ? sum(closed) / closed.length : null,
    best: closed.reduce((b, p) => (!b || p.pl > b.pl ? p : b), null), worst: closed.reduce((b, p) => (!b || p.pl < b.pl ? p : b), null),
    avgHoldWin: wins.length ? wins.reduce((a, p) => a + p.holdDays, 0) / wins.length : null, avgHoldLoss: losses.length ? losses.reduce((a, p) => a + p.holdDays, 0) / losses.length : null,
    avgR: rs.length ? rs.reduce((a, p) => a + p.r, 0) / rs.length : null, nR: rs.length,
    open: pos.filter((p) => p.status === 'open'), unrealized: pos.filter((p) => p.status === 'open').reduce((a, p) => a + (p.unrealized || 0), 0),
    bySetup: group('setup'), byFeeling: group('feeling'),
    curve: closed.slice().sort((a, b) => (a.closed < b.closed ? -1 : 1)).reduce((a, p) => (a.push({ date: p.closed, v: (a.at(-1)?.v || 0) + p.pl, id: p.id }), a), []),
  };
}

/** Where a price sits against a planned buy zone. `pct` is the distance to the nearest edge (0 inside). */
export function zoneStatus(px, lo, hi) {
  if (px == null) return null;
  if (px > hi) return { state: 'above', pct: (px / hi - 1) * 100 };
  if (px < lo) return { state: 'below', pct: (1 - px / lo) * 100 };
  return { state: 'in', pct: 0 };
}
/** Planned reward-to-risk, buying at the top of the zone (the worst fill inside it). */
export function rewardRisk(hi, stop, target) {
  if (stop == null || target == null || hi <= stop) return null;
  return (target - hi) / (hi - stop);
}
/** A benchmark rebased to start at the same value as `series`, over the same dates. */
export function rebase(series, dates, closes) {
  if (!series.length || !closes) return [];
  const i0 = dates.indexOf(series[0].date); if (i0 < 0) return [];
  return series.map((p, k) => ({ date: p.date, v: series[0].v * closes[i0 + k] / closes[i0] }));
}

// ---------- Plan: risk test, portfolio risk, goal math ----------
export const PROFILES = ['Conservative', 'Moderate', 'Growth', 'Aggressive'];
/** Risk test: answers are 1 (most careful) to 4 (most risk-taking). Sum 6–24 maps to a profile. */
export function riskProfile(answers) {
  const xs = answers.filter((a) => a >= 1 && a <= 4); if (!xs.length) return null;
  const score = xs.reduce((a, b) => a + b, 0), n = xs.length, scaled = (score / n) * 6;
  return { score, n, profile: scaled <= 10 ? 'Conservative' : scaled <= 15 ? 'Moderate' : scaled <= 19 ? 'Growth' : 'Aggressive' };
}
const rets = (vs) => vs.slice(1).map((v, i) => v / vs[i] - 1);
const sd = (xs) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
/** Largest fall from a peak, as a negative percent. */
export function maxDrawdown(vs) { let peak = vs[0], dd = 0; for (const v of vs) { peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); } return dd * 100; }
/** Daily swing (standard deviation of daily % changes) and largest drop, for a value series and a benchmark over the same dates. */
export function riskCheck(series, bench) {
  if (series.length < 3) return null;
  const a = sd(rets(series.map((p) => p.v))) * 100, b = bench.length === series.length ? sd(rets(bench.map((p) => p.v))) * 100 : null, ratio = b ? a / b : null;
  return { daily: a, benchDaily: b, ratio, drawdown: maxDrawdown(series.map((p) => p.v)), benchDrawdown: bench.length ? maxDrawdown(bench.map((p) => p.v)) : null, n: series.length - 1, from: series[0].date, to: series.at(-1).date,
    level: ratio == null ? null : ratio < 0.8 ? 'Conservative' : ratio < 1.2 ? 'Moderate' : ratio < 1.8 ? 'Growth' : 'Aggressive' };
}
/** Value after `years` with a starting amount and a monthly addition, if returns averaged `rate` a year (monthly compounding). */
export function futureValue(start, monthly, years, rate) {
  const n = Math.round(years * 12), r = rate / 12;
  return r === 0 ? start + monthly * n : start * (1 + r) ** n + monthly * (((1 + r) ** n - 1) / r);
}
/** Monthly addition needed to reach `goal` under the same assumption. */
export function monthlyNeeded(goal, start, years, rate) {
  const n = Math.round(years * 12), r = rate / 12, g = (1 + r) ** n, rest = goal - start * g;
  if (rest <= 0) return 0; return r === 0 ? rest / n : rest / ((g - 1) / r);
}

// ---------- What-if and pre-trade checks ----------
const dret = (vs) => vs.slice(1).map((v, i) => v / vs[i] - 1);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Beta of closes `a` against benchmark closes `b` (same dates). */
export function beta(a, b) {
  const x = dret(b), y = dret(a), mx = mean(x), my = mean(y);
  const cov = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0), vx = x.reduce((s, xi) => s + (xi - mx) ** 2, 0);
  return vx ? cov / vx : null;
}
/** Correlation of daily returns of two close series (same dates). */
export function correlation(a, b) {
  const x = dret(a), y = dret(b), mx = mean(x), my = mean(y);
  const c = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0), vx = Math.sqrt(x.reduce((s, xi) => s + (xi - mx) ** 2, 0)), vy = Math.sqrt(y.reduce((s, yi) => s + (yi - my) ** 2, 0));
  return vx && vy ? c / (vx * vy) : null;
}
/** Apply % shocks to positions: `pos` = [{ticker, value}], `shock(t)` returns a % move. */
export function stress(pos, shock) {
  const rows = pos.map((p) => { const m = shock(p.ticker); return { ...p, move: m, after: p.value * (1 + m / 100), chg: p.value * m / 100 }; });
  const before = rows.reduce((a, r) => a + r.value, 0), after = rows.reduce((a, r) => a + r.after, 0);
  return { rows, before, after, chg: after - before, pct: before ? (after / before - 1) * 100 : 0 };
}
/** FIFO lots still open for `ticker` just before `date` (trades on or after `date` ignored). */
export function openLots(entries, ticker, date) {
  const lots = [];
  for (const e of entries.filter((x) => x.ticker === ticker && (x.side === 'buy' || x.side === 'sell') && x.date < date).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    if (e.side === 'buy') { lots.push({ date: e.date, shares: e.shares, price: e.price }); continue; }
    let need = e.shares; while (need > 1e-9 && lots.length) { const l = lots[0], t = Math.min(need, l.shares); l.shares -= t; need -= t; if (l.shares <= 1e-9) lots.shift(); }
  }
  return lots;
}
/** Tax facts for a planned trade (US rules, simplified for education): holding period of the lots a sell would use, and wash-sale windows. */
export function taxCheck(entries, t) {
  const out = { lots: [], gain: null, shortShares: 0, longDate: null, wash: null };
  if (t.side === 'sell') {
    let need = t.shares;
    for (const l of openLots(entries, t.ticker, t.date)) { if (need <= 1e-9) break; const take = Math.min(need, l.shares); need -= take; out.lots.push({ ...l, shares: take, days: daysBetween(l.date, t.date) }); }
    out.gain = out.lots.reduce((a, l) => a + (t.price - l.price) * l.shares, 0);
    out.shortShares = out.lots.filter((l) => l.days <= 365).reduce((a, l) => a + l.shares, 0);
    const firstShort = out.lots.find((l) => l.days <= 365); if (firstShort) out.longDate = isoDay(new Date(Date.parse(firstShort.date + 'T12:00:00Z') + 366 * 86400000));
    if (out.gain < 0) { const b = entries.filter((e) => e.ticker === t.ticker && e.side === 'buy' && e.date <= t.date && daysBetween(e.date, t.date) <= 30 && e.shares - out.lots.filter((l) => l.date === e.date && l.price === e.price).reduce((x, l) => x + l.shares, 0) > 1e-9).sort((a, c) => (a.date < c.date ? 1 : -1))[0];
      out.wash = { kind: b ? 'recent-buy' : 'rebuy-window', buy: b || null, until: isoDay(new Date(Date.parse(t.date + 'T12:00:00Z') + 30 * 86400000)) }; }
  } else if (t.side === 'buy') {
    const jr = journalReview(entries.filter((e) => e.date <= t.date), () => null);
    const s = entries.filter((e) => e.ticker === t.ticker && e.side === 'sell' && e.date <= t.date && daysBetween(e.date, t.date) <= 30 && jr.results[e.id]?.pl < 0).sort((a, c) => (a.date < c.date ? 1 : -1))[0];
    if (s) out.wash = { kind: 'recent-loss-sale', sale: s, loss: jr.results[s.id].pl, until: isoDay(new Date(Date.parse(s.date + 'T12:00:00Z') + 30 * 86400000)) };
  }
  return out;
}

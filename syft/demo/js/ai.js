// Syft's AI analyst. Calls Claude through the artifact `sample` capability on the viewer's own account.
// Outside a Claude viewer (local server, saved file) it is unavailable and the UI says so.
import { copyViolations } from './engine.js';

let samplePromise;
/** Resolves the sample function, or null where Claude can't be reached. Never rejects. */
export function getSample() {
  samplePromise ||= (window.claude?.use ? window.claude.use('sample') : Promise.resolve(null)).catch(() => null);
  return samplePromise;
}

export const RULES = `You are Syft, the analyst inside SYFT by Flyte Financials, an educational investing app for college students.
Rules:
- Use ONLY the data provided. Every number you mention must come from it. If the data can't answer, say so plainly.
- Explain and describe. Never tell the user to buy, sell, hold, add or trim, never give a price target, never predict what a stock will do.
- In the data, readings marked readingsAreSample are made-up demo numbers. Call them sample numbers whenever you mention them, never real company results.
- Plain English, short sentences. Explain any finance term in a few words the first time.
- Plain text only. Use "- " at the start of a line for bullets. No headings, no bold, no markdown tables.`;

const TASKS = {
  portfolio: `Write today's report for the owner of this portfolio.
Start with one sentence on the day (portfolio change and the main mover). Then 3 to 5 bullets: what moved compared with each stock's usual move, news headlines in the data about their holdings (with reactionPct when given, without claiming the story caused the move), scheduled events coming up that test the owner's own reasons, notable insider or congressional filings, and concentration. End with "Questions to think about:" and 2 short questions. Under 190 words.`,
  brief: `Write today's brief for the owner of this portfolio.
Start with one sentence on the day. Then up to 4 bullets: what moved and whether it was bigger than that stock's usual move, scheduled events coming up and whether they test the owner's reasons, and any notable insider or congressional filings. Under 130 words.`,
  entry: (id) => `The owner just added journal entry "${id}" (find it in data.journal). In 2 to 4 short sentences, explain how this idea or trade relates to what they already own: overlap or concentration with current holdings (use weightPct), upcoming events in the data that would test it, and whether it lines up with or cuts against the reasons they wrote for their other stocks. Describe only.`,
  otherSide: (t) => `Make the strongest fair case against the owner's reason for owning ${t}, using only the data.
3 bullets. Then "What would prove this case wrong:" and one line. Under 130 words. Do not say whether to sell.`,
};

/** Error code to viewer copy. */
export function errorCopy(e) {
  switch (e?.code) {
    case 'not_granted': case 'sampling_disabled': case 'not_declared': case 'capability_disabled': case 'capability_removed':
      return 'AI analysis is turned off for this view.';
    case 'rate_limited': return e.reason === 'usage_limit' ? "You've reached your Claude usage limit. Try again later." : 'Too many requests at once. Wait a moment, then try again.';
    case 'session_expired': return 'Sign in to Claude again, then try again.';
    case 'refused': return "Claude didn't answer that one. Try asking a different way.";
    case 'prompt_too_large': return 'Too much data to send at once.';
    case 'cancelled': return '';
    case 'invalid_json': return "Claude's answer came back in the wrong shape. Tap Refresh to try again.";
    default: return 'Something went wrong reaching Claude. Try again.';
  }
}

/** Run one analysis task. `ctx` is the plain-data snapshot from the app. */
export async function analyze(task, ctx, { onText, signal, ticker, refresh = false } = {}) {
  const sample = await getSample();
  if (!sample) throw { code: 'not_declared' };
  const instr = typeof TASKS[task] === 'function' ? TASKS[task](ticker) : TASKS[task];
  const prompt = `${RULES}\n\nTask:\n${instr}\n\nData (JSON):\n${JSON.stringify(ctx)}`;
  // Auto-run answers are kept for a day, so reopening the app replays them instead of asking Claude again.
  const { text, truncated } = await sample(prompt, { onText, signal, modelTier: 'default', cache: refresh ? { gcTime: 86400000, refresh: true } : { gcTime: 86400000 } });
  return { text, truncated, flagged: copyViolations([text]).length > 0 };
}

/** One chat turn. `turns` are the visible messages so far, ending with the user's new message. */
export async function chat(turns, ctx, { onText, signal } = {}) {
  const sample = await getSample();
  if (!sample) throw { code: 'not_declared' };
  const lead = { role: 'user', content: `${RULES}\nAnswer the user's questions about their portfolio in under 150 words.\n\nData (JSON):\n${JSON.stringify(ctx)}` };
  const recent = turns.slice(-8);
  const input = [lead, ...(recent[0]?.role === 'assistant' ? recent.slice(1) : recent)];
  const { text, truncated } = await sample(input, { onText, signal, modelTier: 'default', cache: false });
  return { text, truncated, flagged: copyViolations([text]).length > 0 };
}

/** Render model text safely: "- " lines become list items, the rest paragraphs. Text only, never HTML. */
export function renderText(el, text) {
  el.replaceChildren();
  let ul = null;
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    if (!line) { ul = null; continue; }
    if (/^[-•*]\s+/.test(line)) {
      if (!ul) { ul = document.createElement('ul'); el.append(ul); }
      const li = document.createElement('li'); li.textContent = line.replace(/^[-•*]\s+/, ''); ul.append(li);
    } else {
      ul = null; const p = document.createElement('p'); p.textContent = line.replace(/\*\*/g, ''); el.append(p);
    }
  }
}

const JSON_TASKS = {
  // One call for the whole Syft page: a "what to watch" note per upcoming event and per headline.
  radar: `Return only JSON: {"events": {"<event id>": string}, "news": {"<headline id>": string}}.
"events": for EVERY event in data.upcomingEvents, keyed by its "id", one or two sentences (under 45 words) on what to watch for the owner's holdings it touches: which holdings, whether it tests their written reason, and the usual move numbers when given.
"news": for EVERY item in data.headlines, keyed by its "id", one sentence (under 35 words) on which of the owner's holdings it touches, whether it relates to their written reason, and its reactionPct versus usualDailyMovePct when given. Do not claim the story caused the move.`,
  // One call for the whole journal: per-entry notes, a coaching report on patterns, and research guides for ideas.
  journal: `Return only JSON with this shape:
{"notes": {"<entry id>": string},
 "report": {"summary": string, "patterns": [{"title": string, "evidence": string}], "working": [string], "watch": [string], "habit": string},
 "guides": {"<idea id>": [string]}}
"notes": for EVERY entry in data.journal, keyed by its "id", 1 to 3 sentences (under 55 words) on how it relates to the owner's current holdings: overlap or concentration (use weightPct), whether its thesis lines up with or contradicts their other reasons, any upcoming event or filing in the data that tests it; for closed trades, what the result says about the thesis.
"report": a short coaching report, like a coach reviewing game film, built on data.trades (closed and open positions with setup, feeling, stop, P/L, R multiple, hold days, grade and mistakes) and data.trades.stats. "summary" one sentence that cites win rate, profit factor and the number of closed trades. "patterns" 2 to 3 patterns in setups, feelings, stops, hold times and results, each with "evidence" naming the specific trades by ticker and date. "working" 1 to 2 things the owner does well. "watch" 1 to 2 habits to watch. "habit" one process habit to try next (not a trade).
"guides": for EVERY entry with type "idea", 3 to 4 short research questions or checks (each under 16 words) the owner could look into before acting, using sources like company filings, earnings reports and the events in the data.
Describe only. Never recommend buying or selling.`,
};

/** Ask for structured notes. Resolves an object; values are checked by the caller. Cached for a day. */
export async function analyzeJSON(task, ctx, { signal, refresh = false } = {}) {
  const sample = await getSample();
  if (!sample) throw { code: 'not_declared' };
  const prompt = `${RULES}\n\nTask:\n${JSON_TASKS[task]}\n\nData (JSON):\n${JSON.stringify(ctx)}`;
  const value = await sample.json(prompt, { signal, modelTier: 'default', cache: refresh ? { gcTime: 86400000, refresh: true } : { gcTime: 86400000 } });
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw { code: 'invalid_json' };
  return value;
}

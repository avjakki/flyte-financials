// Sample data for the clickable prototype.
// Statistics and event dates come from the source doc "Portfolio analyst app: what we are building" (Dec 23, 2026).
// Share counts are made up. Nothing here is investment advice.

export const PRODUCT = { name: 'SYFT', full: 'SYFT by Flyte Financials', maker: 'Flyte Financials' };

// Demo profile: opens on Dec 22, 2026, the last day with real closing prices in the demo.
export const DEMO = { profile: 'Maya, 26, investing since 2018', startDay: '2026-12-22' };

// Average absolute daily % move: 12 US inflation (CPI) report days in 2026 vs 244 other trading days.
// CPI days: BLS 2026 schedule (Jan 13, Feb 13, Mar 11, Apr 10, May 12, Jun 10, Jul 14, Aug 12, Sep 11, Oct 14, Nov 10, Dec 10).
// Source: Tickerbot daily closing prices, Dec 15, 2025 to Dec 22, 2026.
const CPI_RANGE = { from: '2025-12-15', to: '2026-12-22' };
export const stats = {
  SPY: { cpi: { meanEvent: 0.67, meanOther: 0.71, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true } },
  AAPL: { cpi: { meanEvent: 0.94, meanOther: 1.17, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true } },
  MSFT: { cpi: { meanEvent: 1.42, meanOther: 1.54, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true } },
  AMZN: { cpi: { meanEvent: 1.54, meanOther: 1.6, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true } },
  COST: { cpi: { meanEvent: 1.27, meanOther: 0.97, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true, note: 'Fell on 6 of the 12 report days.' } },
  META: { cpi: { meanEvent: 1.23, meanOther: 1.98, nEvent: 12, nOther: 244, ...CPI_RANGE, reliable: true } },
};

import { PRICE_DATES, CLOSES, EXTRA_CLOSES } from './prices.js';
export { PRICE_DATES, CLOSES, EXTRA_CLOSES };
// Every ticker with real closes in the demo: holdings plus the benchmark and searchable stocks.
export const ALL_CLOSES = { ...CLOSES, ...EXTRA_CLOSES };
// Latest close per ticker (Dec 22, 2026), used for portfolio weights.
export const prices = Object.fromEntries(Object.entries(ALL_CLOSES).map(([t, c]) => [t, c.at(-1)]));

export const holdings = [
  { ticker: 'SPY', name: 'S&P 500 ETF', shares: 10,
    reason: { because: 'The whole US market grows over decades.', wrongIf: 'I need this money within a few years.', rule: { metric: 'years', op: 'below', value: 3, periods: 1 }, tests: ['macro:cpi', 'macro:fomc', 'macro:jobs'], state: 'holds', checks: {} } },
  { ticker: 'AAPL', name: 'Apple', shares: 20,
    reason: { because: 'iPhone users keep paying for services.', wrongIf: 'Services revenue stops growing quickly.', rule: { metric: 'services', op: 'below', value: 5, periods: 2 }, tests: ['earnings'], state: 'holds', checks: {} } },
  { ticker: 'MSFT', name: 'Microsoft', shares: 8,
    reason: { because: 'Azure and Copilot keep growing.', wrongIf: 'Azure growth slows for two quarters in a row.', rule: { metric: 'azure', op: 'below', value: 30, periods: 2 },
      // Sample edits. Syft compares each one with the real closing prices on those dates.
      history: [
        { date: '2019-06-28', because: 'Cloud is becoming Microsoft’s main business.', wrongIf: '', rule: null },
        { date: '2026-11-13', because: 'Azure keeps growing fast.', wrongIf: 'Azure growth slows.', rule: { metric: 'azure', op: 'below', value: 38, periods: 1 } },
        { date: '2026-12-15', because: 'Azure and Copilot keep growing.', wrongIf: 'Azure growth slows for two quarters in a row.', rule: { metric: 'azure', op: 'below', value: 30, periods: 2 } },
      ], tests: ['earnings'], state: 'holds', checks: {} } },
  { ticker: 'AMZN', name: 'Amazon', shares: 10,
    reason: { because: 'AWS and ads keep lifting profits.', wrongIf: 'AWS growth stalls.', rule: { metric: 'aws', op: 'below', value: 15, periods: 2 }, tests: ['earnings', 'macro:retail'], state: 'holds', checks: {} } },
  { ticker: 'COST', name: 'Costco', shares: 3,
    reason: { because: 'Shoppers stick with Costco when prices rise.', wrongIf: 'Members cut back when inflation bites.', rule: { metric: 'comps', op: 'below', value: 4, periods: 2 }, tests: ['earnings', 'macro:cpi', 'macro:retail'], state: 'holds', checks: {} } },
  { ticker: 'META', name: 'Meta Platforms', shares: 6,
    reason: { because: 'Ads keep growing while AI spending pays off.', wrongIf: 'Ad revenue growth slows sharply.', rule: { metric: 'ads', op: 'below', value: 15, periods: 2 }, tests: ['earnings'], state: 'holds', checks: {} } },
];

// Numbers a "wrong if" can be checked against. SAMPLE READINGS, made up to show how the check works. They are not company results.
// `own: true` means the owner supplies the number.
const q3 = (a, b, c) => [{ label: '2 quarters ago', v: a }, { label: 'Last quarter', v: b }, { label: 'Latest quarter', v: c }];
export const METRICS = {
  SPY: [{ id: 'years', label: 'Years until I need this money', unit: '', per: 'check', own: true, readings: [{ label: 'My answer', v: 12 }] }],
  AAPL: [{ id: 'services', label: 'Services revenue growth', unit: '%', per: 'quarter', readings: q3(12, 11, 12) }],
  MSFT: [{ id: 'azure', label: 'Azure growth', unit: '%', per: 'quarter', readings: q3(37, 36, 35) }],
  AMZN: [{ id: 'aws', label: 'AWS growth', unit: '%', per: 'quarter', readings: q3(18, 19, 20) }],
  COST: [{ id: 'comps', label: 'Same-store sales growth', unit: '%', per: 'quarter', readings: q3(5, 3.5, 3) }],
  META: [{ id: 'ads', label: 'Ad revenue growth', unit: '%', per: 'quarter', readings: q3(21, 18, 14) }],
};

export const events = [
  { id: 'cpi-2027-01', type: 'cpi', date: '2027-01-13', time: '8:30 AM ET', tentative: false,
    title: 'Inflation report (CPI)',
    explain: 'The government reports how fast prices rose last month. Markets watch it for clues about interest rates.' },
  { id: 'msft-q2-fy27', type: 'earnings', ticker: 'MSFT', date: '2027-01-27', time: 'After market close', tentative: true,
    title: 'Microsoft earnings', explain: 'Microsoft reports its quarterly results, including Azure cloud growth and AI spending.' },
  { id: 'meta-q4-2026', type: 'earnings', ticker: 'META', date: '2027-01-27', time: 'After market close', tentative: true,
    title: 'Meta earnings', explain: 'Meta reports its quarterly results, including ad revenue and AI spending plans.' },
  { id: 'aapl-q1-fy27', type: 'earnings', ticker: 'AAPL', date: '2027-02-04', time: 'After market close', tentative: true,
    title: 'Apple earnings', explain: 'Apple reports its holiday-quarter results, including iPhone and services.' },
  { id: 'amzn-q4-2026', type: 'earnings', ticker: 'AMZN', date: '2027-02-04', time: 'After market close', tentative: true,
    title: 'Amazon earnings', explain: 'Amazon reports its holiday-quarter results, including AWS and advertising.' },
];

// Editorial outcome notes: general, the same for every user, descriptive only.
export const outcomes = {
  cpi: {
    higher: { label: 'Higher than expected', general: 'Hotter inflation can mean interest rates stay high for longer.',
      notes: { SPY: 'The whole market often dips when rate-cut hopes fade.', AAPL: 'Pricier phones can slow upgrades.', MSFT: 'Fast-growing tech stocks have often been sensitive to higher rates.',
               AMZN: 'Shoppers can trade down when prices rise.', COST: 'Costco has often held up when shoppers look for value.', META: 'Advertisers can trim budgets when costs rise.' } },
    expected: { label: 'As expected', general: 'A number close to forecasts usually brings a smaller reaction.',
      notes: { SPY: 'Usually a quieter day for the index.', AAPL: 'Attention stays on iPhone demand.', MSFT: 'Attention stays on AI spending news.', AMZN: 'Little new for holiday spending.', COST: 'Little new for membership trends.', META: 'Little new information for ad budgets.' } },
    lower: { label: 'Lower than expected', general: 'Cooler inflation can raise hopes of lower interest rates.',
      notes: { SPY: 'The index has often rallied when rate fears ease.', AAPL: 'More room in household budgets can help upgrades.', MSFT: 'Growth stocks have often gained when rate fears ease.',
               AMZN: 'More room in budgets can help online spending.', COST: 'Steady either way; members shop there in good times too.', META: 'Ad budgets can loosen when costs cool.' } },
  },
  earnings: {
    higher: { label: 'Better than expected', general: 'Results above analyst estimates.',
      notes: { AAPL: 'Strong services numbers would support your reason.', MSFT: 'Strong Azure growth would support your reason.', AMZN: 'Strong AWS growth would support your reason.', META: 'Strong ad growth would support your reason.' } },
    expected: { label: 'In line', general: 'Results close to estimates; guidance for next quarter often matters more.',
      notes: { AAPL: 'Watch the services growth rate.', MSFT: 'Watch whether Azure growth holds steady.', AMZN: 'Watch AWS growth and margins.', META: 'Watch ad growth and the AI spending plan.' } },
    lower: { label: 'Worse than expected', general: 'Results below analyst estimates.',
      notes: { AAPL: 'Flat services revenue would match your "wrong if".', MSFT: 'Slowing Azure would be the first sign your reason is breaking.', AMZN: 'A stall in AWS would match your "wrong if".', META: 'Sharply slower ad growth would match your "wrong if".' } },
  },
};

// Real public filings on the sample stocks, as reported (read Dec 23, 2026).
// Insiders: SEC Form 4 via the Insider Trades dataset. Congress: STOCK Act periodic transaction reports via Alpha Vantage.
// Congressional amounts are disclosed only as ranges.
export const people = [
  { id: 'andreessen', name: 'Marc Andreessen', kind: 'insider', role: 'Director, Meta' },
  { id: 'hood', name: 'Amy Hood', kind: 'insider', role: 'CFO, Microsoft' },
  { id: 'riel', name: 'Pierre Riel', kind: 'insider', role: 'Officer, Costco' },
  { id: 'newstead', name: 'Jennifer Newstead', kind: 'insider', role: 'Officer, Apple' },
  { id: 'olivan', name: 'Javier Olivan', kind: 'insider', role: 'Officer, Meta' },
  { id: 'herrington', name: 'Douglas Herrington', kind: 'insider', role: 'Officer, Amazon' },
  { id: 'newhouse', name: 'Rep. Dan Newhouse', kind: 'politician', role: 'House, R-WA' },
  { id: 'salazar', name: 'Rep. Maria Elvira Salazar', kind: 'politician', role: 'House, R-FL' },
];

export const filings = [
  // Form 4 sales by insiders (Tickerbot insider events, read Dec 23, 2026). Amounts add up the filing's sale lines.
  { id: 'f1', person: 'riel', ticker: 'COST', action: 'sell', traded: '2026-12-14', filed: '2026-12-16', amount: '$4.0M', shares: 3833, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/909832/000090983226000189/' },
  { id: 'f2', person: 'olivan', ticker: 'META', action: 'sell', traded: '2026-12-14', filed: '2026-12-16', amount: '$951K', shares: 1384, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/1326801/000095010326019375/' },
  { id: 'f3', person: 'newstead', ticker: 'AAPL', action: 'sell', traded: '2026-12-15', filed: '2026-12-17', amount: '$797K', shares: 2398, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/320193/000114036126048647/' },
  { id: 'f4', person: 'herrington', ticker: 'AMZN', action: 'sell', traded: '2026-12-01', filed: '2026-12-03', amount: '$255K', shares: 1000, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/1018724/000101872426000060/' },
  { id: 'f5', person: 'hood', ticker: 'MSFT', action: 'sell', traded: '2026-11-09', filed: '2026-11-10', amount: '$4.0M', shares: 7305, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/789019/000078901926000232/' },
  { id: 'f6', person: 'andreessen', ticker: 'META', action: 'sell', traded: '2026-11-02', filed: '2026-11-04', amount: '$12.8M', shares: 20951, form: 'Form 4',
    url: 'https://www.sec.gov/Archives/edgar/data/1326801/000116007726000013/' },
  // Congressional periodic transaction reports.
  { id: 'f7', person: 'newhouse', ticker: 'NVDA', action: 'buy', traded: '2026-12-11', filed: '2026-12-18', amount: '$1,001–$15,000', owner: 'Spouse', form: 'Periodic transaction report' },
  { id: 'f8', person: 'salazar', ticker: 'NVDA', action: 'buy', traded: '2026-11-30', filed: '2026-12-08', amount: '$1,001–$15,000', owner: 'Self', form: 'Periodic transaction report' },
  { id: 'f9', person: 'salazar', ticker: 'META', action: 'buy', traded: '2026-11-30', filed: '2026-12-08', amount: '$1,001–$15,000', owner: 'Self', form: 'Periodic transaction report' },
];

// Real headlines on the sample stocks (Tickerbot news feed, read Dec 23, 2026). Times are UTC.
export const news = [
  { id: 'n1', ticker: 'AMZN', t: '2026-12-21T21:58:00Z', title: 'No Muse: Amazon Opens Its Doors to Instinct for Third-Party AI Shopping', publisher: 'Benzinga', url: 'https://www.benzinga.com/markets/tech/26/12/64348727/no-muse-amazon-opens-its-doors-to-instinct-for-third-party-ai-shopping' },
  { id: 'n2', ticker: 'MSFT', t: '2026-12-21T19:37:45Z', title: 'Microsoft Brings On-Prem Systems and Workloads Into Copilot’s Wheelhouse', publisher: 'Cloud Wars', url: 'https://cloudwars.com/cloud/microsoft-brings-on-prem-systems-and-workloads-into-copilots-wheelhouse/' },
  { id: 'n3', ticker: 'AAPL', t: '2026-12-21T19:07:00Z', title: 'Micron Made More Than Apple and Google Last Quarter, and It Wasn’t Even Close', publisher: '24/7 Wall St.', url: 'https://247wallst.com/investing/2026/12/21/micron-made-more-than-apple-and-google-last-quarter-and-it-wasnt-even-close/' },
  { id: 'n4', ticker: 'AMZN', t: '2026-12-21T15:00:23Z', title: 'Vistra Signs Amazon’s 20-Year Beaver Valley Power Deal, Advances 960-MW Nuclear Project', publisher: 'TradingView', url: 'https://www.tradingview.com/news/tradingview:6f524b9b1fb3c:0-vistra-corp-vst-signs-amazon-s-20-year-beaver-valley-ppa-advances-960-mw-nuclear-project/' },
  { id: 'n5', ticker: 'AMZN', t: '2026-12-20T20:38:00Z', title: 'Amazon and Google Now Own About $575 Billion of Anthropic Stock', publisher: '24/7 Wall St.', url: 'https://247wallst.com/investing/2026/12/20/amazon-and-google-now-own-about-575-billion-of-anthropic-stock/' },
];

// Example trade journal for the demo profile. Prices are the real closes on each date.
// Trades sync from the brokerage automatically (simulated: source 'Robinhood'); the owner adds the why.
export const journal = [
  // Long-term buys: real month-end closes (split-adjusted, Tickerbot monthly bars).
  { id: 'j1', date: '2018-03-29', ticker: 'SPY', side: 'buy', shares: 4, price: 263.15, setup: 'Long-term', why: 'First investment: the whole US market in one fund.', feeling: 'Unsure', example: true, source: 'Robinhood' },
  { id: 'j2', date: '2018-11-30', ticker: 'AAPL', side: 'buy', shares: 15, price: 44.645, setup: 'Long-term', why: 'I use an iPhone every day and services keep growing.', feeling: 'Confident', example: true, source: 'Robinhood' },
  { id: 'j3', date: '2019-06-28', ticker: 'MSFT', side: 'buy', shares: 6, price: 133.96, setup: 'Long-term', why: 'Cloud is becoming Microsoft’s main business.', feeling: 'Confident', example: true, source: 'Robinhood' },
  { id: 'j4', date: '2020-03-31', ticker: 'SPY', side: 'buy', shares: 3, price: 257.75, setup: 'Long-term', why: 'Market crashed on COVID. Adding on schedule anyway.', feeling: 'Scared', example: true, source: 'Robinhood' },
  { id: 'j5', date: '2020-03-31', ticker: 'AMZN', side: 'buy', shares: 10, price: 97.486, setup: 'Long-term', why: 'Everyone is ordering online now, and AWS runs half the internet.', feeling: 'Unsure', example: true, source: 'Robinhood' },
  { id: 'j6', date: '2021-01-29', ticker: 'COST', side: 'buy', shares: 3, price: 352.43, setup: 'Long-term', why: 'Members keep renewing. Boring, but steady.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j7', date: '2022-10-31', ticker: 'META', side: 'buy', shares: 8, price: 93.16, setup: 'Buy the dip', why: 'Down about 70%, but still the biggest ad network. Small size.', feeling: 'Unsure', example: true, source: 'Robinhood' },
  { id: 'j8', date: '2022-10-31', ticker: 'AAPL', side: 'buy', shares: 5, price: 153.34, setup: 'Long-term', why: 'Adding during the 2022 selloff.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j9', date: '2023-05-31', ticker: 'SPY', side: 'buy', shares: 2, price: 417.85, setup: 'Long-term', why: 'Top-up from my summer job.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j10', date: '2024-08-30', ticker: 'MSFT', side: 'buy', shares: 2, price: 417.14, setup: 'Long-term', why: 'Copilot is starting to sell. Adding a little.', feeling: 'Confident', example: true, source: 'Robinhood' },
  // Recent trades: real daily closes, Sep to Dec 2026.
  { id: 'j11', date: '2026-09-24', ticker: 'AMD', side: 'buy', shares: 3, price: 629.26, setup: 'Momentum', stop: 600, target: 680, why: 'AI chip rally; jumping in for a couple of weeks.', feeling: 'Excited', example: true, source: 'Robinhood' },
  { id: 'j12', date: '2026-09-29', ticker: 'NFLX', side: 'buy', shares: 30, price: 70.3, setup: 'Earnings run-up', stop: 66, target: 76, why: 'Usually drifts up into earnings. Out before the report.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j13', date: '2026-10-06', ticker: 'TSLA', side: 'buy', shares: 2, price: 380.68, setup: 'Hype', why: 'Everyone online says robotaxis are about to explode.', feeling: 'FOMO', example: true, source: 'Robinhood' },
  { id: 'j14', date: '2026-10-08', ticker: 'AMD', side: 'sell', shares: 3, price: 620.68, why: 'Rally stalled. Got out small.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j15', date: '2026-10-15', ticker: 'NFLX', side: 'sell', shares: 30, price: 72.61, why: 'Sold before earnings as planned.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j16', date: '2026-10-15', ticker: 'AMD', side: 'buy', shares: 4, price: 562.23, setup: 'Buy the dip', stop: 530, target: 620, why: 'Pulled back 10% from the high with no bad news.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j17', date: '2026-10-28', ticker: 'AMD', side: 'sell', shares: 4, price: 578.44, why: 'Bounced. Took the gain before the Fed.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j18', date: '2026-11-05', ticker: 'TSLA', side: 'sell', shares: 2, price: 343.69, why: 'Down 10% and I panicked.', feeling: 'Scared', example: true, source: 'Robinhood' },
  { id: 'j19', date: '2026-11-18', ticker: 'META', side: 'sell', shares: 2, price: 616.38, why: 'Up more than 6×. Took some profit to rebalance.', feeling: 'Calm', example: true, source: 'Robinhood' },
  { id: 'j20', date: '2026-12-15', ticker: 'SPY', side: 'buy', shares: 1, price: 688.57, setup: 'Long-term', why: 'Monthly top-up.', feeling: 'Calm', example: true, source: 'Robinhood' },
];
// Example reviews the owner wrote after closing trades, keyed by the position's first buy.
export const reviews = {
  j11: { grade: 'C', reasonRight: 'no', mistakes: ['Chased'], lesson: 'Bought after the run, not before it. Stop kept it small.' },
  j12: { grade: 'A', reasonRight: 'yes', mistakes: [], lesson: 'Exiting before earnings kept the gain; it fell after the report.' },
  j13: { grade: 'D', reasonRight: 'no', mistakes: ['No stop', 'Bought on hype', 'Panic sold'], lesson: 'Write the exit before I enter, even on small trades.' },
  j16: { grade: 'A', reasonRight: 'no', mistakes: [], lesson: 'Plan, stop and target, and I followed all three.' },
};
export const SETUPS = ['Momentum', 'Earnings run-up', 'Earnings', 'Buy the dip', 'Bounce', 'Insider buying', 'Long-term', 'Hype', 'Other'];
export const MISTAKES = ['No plan', 'No stop', 'Chased', 'Bought on hype', 'Oversized', 'Sold too early', 'Held too long', 'Panic sold', 'Moved my stop'];
// Ideas the owner is thinking about but hasn't traded. Opinions are the example owner's, not facts.
export const ideas = [
  { id: 'i1', type: 'idea', date: '2026-12-21', ticker: 'AMD', why: 'AI chip demand is big enough for a second winner besides Nvidia.', wrongIf: 'AMD’s data-center sales stop growing for two quarters.', example: true },
  { id: 'i2', type: 'idea', date: '2026-12-18', ticker: 'NFLX', why: 'The ads plan can keep growing revenue even as subscriber growth slows.', wrongIf: 'Ad revenue stops growing for two quarters.', example: true },
];
export const FEELINGS = ['Calm', 'Confident', 'Unsure', 'FOMO', 'Scared'];
// Plain-English names for filing forms.
export const FORM_GLOSS = { 'Form 4': 'Form 4, an insider trade report', 'Periodic transaction report': 'Congressional trade report' };

// Searchable stocks in the demo (all have real daily closes Sep 22 to Dec 22, 2026).
export const UNIVERSE = [
  { ticker: 'UBER', name: 'Uber' }, { ticker: 'NVDA', name: 'Nvidia' }, { ticker: 'HOOD', name: 'Robinhood' }, { ticker: 'GOOGL', name: 'Alphabet' },
  { ticker: 'AMD', name: 'Advanced Micro Devices' }, { ticker: 'META', name: 'Meta Platforms' }, { ticker: 'AAPL', name: 'Apple' },
  { ticker: 'MSFT', name: 'Microsoft' }, { ticker: 'TSLA', name: 'Tesla' }, { ticker: 'AMZN', name: 'Amazon' }, { ticker: 'COST', name: 'Costco' }, { ticker: 'NFLX', name: 'Netflix' }, { ticker: 'V', name: 'Visa' }, { ticker: 'JPM', name: 'JPMorgan Chase' }, { ticker: 'LLY', name: 'Eli Lilly' }, { ticker: 'NKE', name: 'Nike' }, { ticker: 'DIS', name: 'Disney' }, { ticker: 'KO', name: 'Coca-Cola' }, { ticker: 'SPY', name: 'S&P 500 ETF (SPDR)' },
];
export const BENCHMARK = { ticker: 'SPY', name: 'S&P 500' };
// The demo owner's watchlist and buylist. Notes and plans are the example owner's.
export const watchlist = [
  { ticker: 'AMD', added: '2026-12-21', note: 'Second AI chip winner? See my idea.' },
  { ticker: 'NFLX', added: '2026-12-18', note: 'Ads plan idea.' },
  { ticker: 'V', added: '2026-11-20', note: 'Every card swipe pays Visa.' },
  { ticker: 'LLY', added: '2026-11-02', note: 'Weight-loss drugs; pricey, waiting for a dip.' },
  { ticker: 'DIS', added: '2026-10-14', note: 'Parks plus streaming turning profitable.' },
  { ticker: 'JPM', added: '2026-09-30', note: 'Biggest US bank; to diversify out of tech.' },
  { ticker: 'KO', added: '2026-09-25', note: 'Steady dividend payer.' },
  { ticker: 'NKE', added: '2026-10-02', note: 'Down a lot; waiting for a turnaround.' },
  { ticker: 'TSLA', added: '2026-11-06', note: 'Watching only. No hype buys.' },
];
export const buylist = [
  { id: 'b1', ticker: 'AMD', added: '2026-12-21', idea: 'i1', zoneLow: 450, zoneHigh: 470, stop: 420, target: 540, shares: 2, setup: 'Buy the dip', why: 'AI chip demand is big enough for a second winner besides Nvidia.' },
];

// Market calendar (Forex Factory style): the big scheduled events, Jan 5 to Mar 17, 2027. All US, times ET.
// Economic dates: Federal Reserve (FOMC, revised Nov 12, 2026), BLS 2027 schedule, Census, BEA. Earnings dates: FMP earnings calendar
// (read Dec 23, 2026; company dates are estimates until confirmed). `confirm` marks a date found in a single source.
// `related` says why a holding may react without the event testing its reason. Which reasons an event tests comes from each holding's `tests`.
const BLS = 'https://www.bls.gov/schedule/2027/', FED = 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm', BEA = 'https://www.bea.gov/news/schedule/next-year', CEN = 'https://www.census.gov/retail/release_schedule.html', FMP = 'Earnings date: FMP estimate';
export const calendar = [
  { id: 'jolts-jan', date: '2027-01-05', time: '10:00a', impact: 'med', kind: 'macro', type: 'jolts', title: 'Job openings (JOLTS, Nov)', what: 'How many jobs employers are trying to fill. A read on how tight the job market is.', src: 'BLS', url: BLS, related: { COST: 'A tight job market supports spending.' } },
  { id: 'nfp-jan', date: '2027-01-08', time: '8:30a', impact: 'high', kind: 'macro', type: 'jobs', title: 'Jobs report (Dec)', what: 'Jobs added and the unemployment rate. One of the biggest scheduled market movers each month.', src: 'BLS', url: BLS, related: { AMZN: 'More jobs usually means more spending.', COST: 'A read on shoppers’ paychecks.' } },
  { id: 'cpi-jan', date: '2027-01-13', time: '8:30a', impact: 'high', kind: 'macro', type: 'cpi', event: 'cpi-2027-01', title: 'Inflation report (CPI, Dec)', what: 'How fast consumer prices rose. Markets read it for clues about interest rates.', src: 'BLS', url: BLS, related: { MSFT: 'Fast-growing tech stocks are often sensitive to rate expectations.', META: 'Advertisers can trim budgets when costs rise.' } },
  { id: 'jpm-jan', date: '2027-01-14', time: 'Est.', impact: 'med', kind: 'earnings', ticker: 'JPM', title: 'Big bank earnings (JPMorgan, Wells Fargo, Citi)', what: 'The big banks open earnings season. Their trading desks show how active investors were.', src: FMP, related: { SPY: 'Banks are a big slice of the S&P 500.' } },
  { id: 'ppi-jan', date: '2027-01-14', time: '8:30a', impact: 'med', kind: 'macro', type: 'ppi', title: 'Producer prices (PPI, Dec)', what: 'Prices businesses pay. An early hint about consumer inflation.', src: 'BLS', url: BLS },
  { id: 'retail-jan', date: '2027-01-15', time: '8:30a', impact: 'high', kind: 'macro', type: 'retail', title: 'Retail sales (Dec)', what: 'How much shoppers spent, holiday season included.', src: 'Census', url: CEN, related: { UBER: 'Consumer spending drives rides and Uber Eats orders.' } },
  { id: 'tsm-jan', date: '2027-01-21', time: 'Est.', impact: 'high', kind: 'earnings', ticker: 'TSM', title: 'TSMC earnings', what: 'The world’s largest chipmaker. Its AI demand outlook is closely watched.', src: FMP, related: { AAPL: 'TSMC makes Apple’s chips.' } },
  { id: 'nflx-jan', date: '2027-01-21', time: 'Est.', impact: 'med', kind: 'earnings', ticker: 'NFLX', title: 'Netflix earnings', what: 'First big consumer tech company to report.', src: FMP, related: { META: 'Competes for screen time and ad dollars.' } },
  { id: 'fomc-jan', date: '2027-01-27', time: '2:00p', impact: 'high', kind: 'macro', type: 'fomc', title: 'Fed interest-rate decision', what: 'The Fed sets its key interest rate. The statement comes at 2:00 PM and the chair takes questions at 2:30 PM.', src: 'Federal Reserve', url: FED, related: { MSFT: 'Growth stocks often react to the rate path.', META: 'Rates change how investors value future profits.' } },
  { id: 'msft-jan', date: '2027-01-27', time: 'After close', event: 'msft-q2-fy27', impact: 'high', kind: 'earnings', ticker: 'MSFT', title: 'Microsoft earnings', what: 'Includes Azure cloud growth and how much Microsoft plans to spend on AI data centers.', src: FMP },
  { id: 'meta-jan', date: '2027-01-27', time: 'After close', event: 'meta-q4-2026', impact: 'high', kind: 'earnings', ticker: 'META', title: 'Meta earnings', what: 'Ad revenue and Meta’s AI spending plans.', src: FMP },
  { id: 'tsla-jan', date: '2027-01-27', time: 'Est.', impact: 'high', kind: 'earnings', ticker: 'TSLA', title: 'Tesla earnings', what: 'Deliveries, margins and self-driving plans.', src: FMP, related: { SPY: 'One of the S&P 500’s largest companies.' } },
  { id: 'gdp-jan', date: '2027-01-28', time: '8:30a', impact: 'high', kind: 'macro', type: 'gdp', confirm: true, title: 'GDP, Q4 (first estimate)', what: 'How fast the economy grew last quarter.', src: 'BEA', url: BEA },
  { id: 'pce-jan', date: '2027-01-28', time: '8:30a', impact: 'med', kind: 'macro', type: 'pce', title: 'Spending and PCE inflation (Dec)', what: 'Consumer spending and the Fed’s preferred inflation gauge.', src: 'BEA', url: BEA, related: { AMZN: 'Consumer spending shows up here.', COST: 'Consumer spending shows up here.' } },
  { id: 'intc-jan', date: '2027-01-28', time: 'Est.', impact: 'low', kind: 'earnings', ticker: 'INTC', title: 'Intel earnings', what: 'Chip rival with its own AI products.', src: FMP, related: { NVDA: 'Competitor in data-center chips.' } },
  { id: 'sofi-jan', date: '2027-01-29', time: 'Est.', impact: 'low', kind: 'earnings', ticker: 'SOFI', title: 'SoFi earnings', what: 'Fintech app popular with young investors.', src: FMP, related: { HOOD: 'Similar customers; a read on young investors.' } },
  { id: 'amd-feb', date: '2027-02-02', time: 'Est.', impact: 'high', kind: 'earnings', ticker: 'AMD', title: 'AMD earnings', what: 'Data-center and AI chip sales.', src: FMP, related: { MSFT: 'Supplies AI chips to Azure.' } },
  { id: 'pypl-feb', date: '2027-02-02', time: 'Est.', impact: 'low', kind: 'earnings', ticker: 'PYPL', title: 'PayPal earnings', what: 'Payments volume and consumer spending.', src: FMP },
  { id: 'uber-feb', date: '2027-02-03', time: 'Before open', impact: 'high', kind: 'earnings', ticker: 'UBER', title: 'Uber earnings', what: 'Trips, bookings and Uber Eats.', src: FMP },
  { id: 'googl-feb', date: '2027-02-03', time: 'After close', impact: 'high', kind: 'earnings', ticker: 'GOOGL', title: 'Alphabet earnings', what: 'Search, YouTube and Google Cloud, plus AI spending plans.', src: FMP, related: { META: 'Its biggest rival for ad dollars.', MSFT: 'Google Cloud competes with Azure.', AMZN: 'Google Cloud competes with AWS.' } },
  { id: 'aapl-feb', date: '2027-02-04', time: 'After close', event: 'aapl-q1-fy27', impact: 'high', kind: 'earnings', ticker: 'AAPL', title: 'Apple earnings', what: 'iPhone sales over the holidays and services.', src: FMP },
  { id: 'amzn-feb', date: '2027-02-04', time: 'After close', event: 'amzn-q4-2026', impact: 'high', kind: 'earnings', ticker: 'AMZN', title: 'Amazon earnings', what: 'Holiday sales, AWS cloud growth and AI spending plans.', src: FMP },
  { id: 'hood-feb', date: '2027-02-09', time: 'After close', impact: 'high', kind: 'earnings', ticker: 'HOOD', title: 'Robinhood earnings', what: 'Trading volumes, funded accounts and interest income.', src: FMP },
  { id: 'cpi-feb', date: '2027-02-11', time: '8:30a', impact: 'high', kind: 'macro', type: 'cpi', title: 'Inflation report (CPI, Jan)', what: 'How fast consumer prices rose in January.', src: 'BLS', url: BLS, related: { MSFT: 'Fast-growing tech stocks are often sensitive to rate expectations.' } },
  { id: 'coin-feb', date: '2027-02-11', time: 'Est.', impact: 'med', kind: 'earnings', ticker: 'COIN', title: 'Coinbase earnings', what: 'Crypto trading volumes.', src: FMP, related: { HOOD: 'Crypto trading is a big part of Robinhood’s revenue.' } },
  { id: 'retail-feb', date: '2027-02-17', time: '8:30a', impact: 'high', kind: 'macro', type: 'retail', confirm: true, title: 'Retail sales (Jan)', what: 'How much shoppers spent in January.', src: 'Census', url: CEN, related: { UBER: 'Consumer spending drives rides and Uber Eats orders.' } },
  { id: 'wmt-feb', date: '2027-02-18', time: 'Est.', impact: 'med', kind: 'earnings', ticker: 'WMT', title: 'Walmart earnings', what: 'A read on everyday consumer spending.', src: FMP, related: { COST: 'Walmart is Costco’s biggest rival.', AMZN: 'A read on the same shoppers.' } },
  { id: 'nvda-feb', date: '2027-02-24', time: 'After close', impact: 'high', kind: 'earnings', ticker: 'NVDA', title: 'Nvidia earnings', what: 'Data-center sales and the AI chip outlook.', src: FMP, related: { MSFT: 'Azure is one of Nvidia’s biggest buyers.', META: 'Meta is one of Nvidia’s biggest buyers.', AMZN: 'AWS buys Nvidia chips at scale.' } },
  { id: 'gdp-feb', date: '2027-02-25', time: '8:30a', impact: 'med', kind: 'macro', type: 'gdp', title: 'GDP, Q4 (second estimate)', what: 'A revised read on last quarter’s growth.', src: 'BEA', url: BEA },
  { id: 'pce-feb', date: '2027-02-25', time: '8:30a', impact: 'med', kind: 'macro', type: 'pce', title: 'Spending and PCE inflation (Jan)', what: 'Consumer spending and the Fed’s preferred inflation gauge.', src: 'BEA', url: BEA },
  { id: 'nfp-mar', date: '2027-03-04', time: '8:30a', impact: 'high', kind: 'macro', type: 'jobs', title: 'Jobs report (Jan)', what: 'Jobs added and the unemployment rate.', src: 'BLS', url: BLS, related: { AMZN: 'More jobs usually means more spending.' } },
  { id: 'cpi-mar', date: '2027-03-10', time: '8:30a', impact: 'high', kind: 'macro', type: 'cpi', title: 'Inflation report (CPI, Feb)', what: 'How fast consumer prices rose in February.', src: 'BLS', url: BLS },
  { id: 'fomc-mar', date: '2027-03-17', time: '2:00p', impact: 'high', kind: 'macro', type: 'fomc', title: 'Fed interest-rate decision', what: 'Rate decision with new economic projections; press conference at 2:30 PM.', src: 'Federal Reserve', url: FED },
];

// ---------- Plan: a short risk test (education, not advice) ----------
export const QUIZ = [
  { q: 'When will you need most of this money?', a: ['Within 2 years', 'In 2 to 5 years', 'In 5 to 10 years', 'More than 10 years away'] },
  { q: 'Your portfolio drops 20% in a month. What do you do?', a: ['Sell everything', 'Sell some to be safe', 'Hold and wait', 'Buy more'] },
  { q: 'What matters most to you?', a: ['Not losing what I have', 'Steady growth', 'Growing it a lot over time', 'Big wins, even with big swings'] },
  { q: 'How long have you been investing?', a: ['Just starting', 'Less than a year', '1 to 3 years', 'More than 3 years'] },
  { q: 'Do you have savings for emergencies outside this account?', a: ['No', 'A little', 'About 3 months of expenses', '6 months or more'] },
  { q: 'Which would you pick?', a: ['A sure 4% gain', 'Likely +7%, small chance of −5%', 'Even odds of +20% or −10%', 'Even odds of +60% or −30%'] },
];
// Allocation styles associated with well-known investors. Mixes are as published or widely described; shown for education only.
export const STYLES = [
  { id: 'allweather', fit: 'Conservative', name: 'All Weather', who: 'Ray Dalio', src: 'Popularized in Tony Robbins’ “Money: Master the Game” (2014), based on Bridgewater’s All Weather idea.',
    idea: 'Balance assets that do well in different economic seasons, so no single surprise sinks you.',
    mix: [['Stocks', 30, 'stock'], ['Long-term bonds', 40, 'bond'], ['Medium-term bonds', 15, 'bond'], ['Gold', 7.5, 'gold'], ['Commodities', 7.5, 'other']] },
  { id: 'swensen', fit: 'Moderate', name: 'Unconventional Success', who: 'David Swensen', src: 'From his book “Unconventional Success” (2005). Swensen ran Yale’s endowment.',
    idea: 'Spread money across many asset types with low-cost index funds, and rebalance on a schedule.',
    mix: [['US stocks', 30, 'stock'], ['International stocks', 15, 'stock'], ['Emerging markets', 5, 'stock'], ['Real estate (REITs)', 20, 'other'], ['Treasury bonds', 15, 'bond'], ['Inflation-protected bonds', 15, 'bond']] },
  { id: 'threefund', fit: 'Moderate', name: 'Three-fund portfolio', who: 'John Bogle and the Bogleheads', src: 'Built on Bogle’s low-cost index investing; the mix below is one common example, not a fixed rule.',
    idea: 'Own the whole market through three cheap index funds and leave it alone.',
    mix: [['US total market', 50, 'stock'], ['International', 30, 'stock'], ['Bonds', 20, 'bond']] },
  { id: 'buffett', fit: 'Growth', name: '90/10', who: 'Warren Buffett', src: 'From his 2013 Berkshire Hathaway shareholder letter, describing instructions for his wife’s trust.',
    idea: 'Mostly a very low-cost S&P 500 index fund, plus short-term government bonds, held for decades.',
    mix: [['S&P 500 index fund', 90, 'stock'], ['Short-term government bonds', 10, 'bond']] },
  { id: 'lynch', fit: 'Aggressive', name: 'Invest in what you know', who: 'Peter Lynch', src: 'From “One Up On Wall Street” (1989). Lynch ran Fidelity’s Magellan Fund. The mix below is an example of the approach, not his rule.',
    idea: 'Research companies you understand, mostly stocks, and know the story behind each one you own.',
    mix: [['Index funds (core)', 60, 'stock'], ['Stocks you’ve researched', 40, 'pick']] },
];
// Books, with why each is suggested. `for` matches a profile, a mistake tag or a feeling in the journal.
export const BOOKS = [
  { id: 'housel', title: 'The Psychology of Money', author: 'Morgan Housel', year: 2020, for: ['FOMO', 'Scared', 'any'], idea: 'Behavior matters more than smarts: how fear, envy and luck shape money decisions.' },
  { id: 'douglas', title: 'Trading in the Zone', author: 'Mark Douglas', year: 2000, for: ['No stop', 'Panic sold', 'Moved my stop'], idea: 'Think in probabilities and follow your plan, so one trade can’t shake you.' },
  { id: 'bogle', title: 'The Little Book of Common Sense Investing', author: 'John C. Bogle', year: 2007, for: ['Moderate', 'Conservative'], idea: 'Why low-cost index funds beat most stock pickers after fees.' },
  { id: 'graham', title: 'The Intelligent Investor', author: 'Benjamin Graham', year: 1949, for: ['Growth', 'any'], idea: 'Margin of safety, and the difference between investing and speculating. Buffett’s favorite.' },
  { id: 'lynch', title: 'One Up On Wall Street', author: 'Peter Lynch', year: 1989, for: ['Aggressive', 'Growth'], idea: 'How to research companies you already know before you buy.' },
  { id: 'malkiel', title: 'A Random Walk Down Wall Street', author: 'Burton Malkiel', year: 1973, for: ['Moderate', 'Conservative'], idea: 'Why prices are hard to predict, and what that means for your plan.' },
  { id: 'kahneman', title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', year: 2011, for: ['Bought on hype', 'Chased', 'FOMO'], idea: 'The mental shortcuts behind chasing and panic, from a Nobel-winning psychologist.' },
  { id: 'marks', title: 'The Most Important Thing', author: 'Howard Marks', year: 2011, for: ['Growth', 'Aggressive'], idea: 'Risk is what you don’t see coming; think about what could go wrong first.' },
  { id: 'dalio', title: 'Principles', author: 'Ray Dalio', year: 2017, for: ['Conservative'], idea: 'Write down how you decide, then learn from every mistake.' },
  { id: 'collins', title: 'The Simple Path to Wealth', author: 'JL Collins', year: 2016, for: ['Moderate', 'Growth'], idea: 'A plain-English path to index investing and financial independence.' },
];
export const SECTORS = { UBER: 'Rides and delivery', NVDA: 'Chips', HOOD: 'Fintech', GOOGL: 'Internet', AMD: 'Chips', META: 'Internet', AAPL: 'Devices', MSFT: 'Software', TSLA: 'Autos', AMZN: 'Retail and cloud', COST: 'Retail', NFLX: 'Streaming', V: 'Payments', JPM: 'Banking', LLY: 'Healthcare', NKE: 'Apparel', DIS: 'Media', KO: 'Beverages', SPY: 'Whole market' };

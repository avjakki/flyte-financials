
{
const $=id=>document.getElementById(id);
const bar=(l,v,max,c)=>`<div class="bar"><span>${l}</span><div class="t"><div class="f" style="left:${v<0?50+v/max*50:50}%;width:${Math.abs(v)/max*50}%;background:${c}"></div></div><span class="v">${v>0?'+':''}${v}%</span></div>`;
const usd0=v=>(v<0?'−$':'$')+Math.abs(Math.round(v)).toLocaleString('en-US');
const cell=r=>`<tr>${r.map((c,i)=>`<td${i==0?' style="font-weight:600"':''}>${c}</td>`).join('')}</tr>`;


$('steps').innerHTML=[
 ["1. Find the idea","Research starts with long-term themes: AI, digital platforms and capital markets."],
 ["2. Take it apart","Project each business line's revenue and profit, add them up to earnings per share, and set a price target for next year and for 2030."],
 ["3. Check quality","Return on capital, debt and cash, and whether something protects the business from competitors."],
 ["4. Compare with the price","Compare the targets with today's price to see how much growth the market already expects."],
 ["5. Track what matters","Each report names the numbers that would change the view."]
].map(s=>`<div class="step"><b>${s[0]}</b><p>${s[1]}</p></div>`).join('');

$('vtab').innerHTML=[["NVDA","15.2x","AVGO 42.0x, AMD 111.5x","Revenue +103%","−42%","Feb 24 (est.)"],["GOOGL","14.7x (26.7x op.)","MSFT 23.6x, META 24.3x","Revenue +25%","−31%","Feb 3 (est.)"],["HOOD","33.8x","IBKR 31.1x, SCHW 15.8x","Revenue +12%","−42%","Feb 9 (est.)"],["UBER","35.5x","DASH 71.2x","Bookings +20%","−32%","Feb 3 (est.)"],["GS","11.8x","MS 13.3x, JPM 12.8x","Net income +29%","−29%","Jan 19"]].map(r=>cell(r).replace('<tr>',`<tr data-t="${r[0]}" tabindex="0">`)).join('');

const hold=[
 {t:"NVDA",k:"AI compute",my:"NVIDIA leads the AI chip market and also invests in its own customers. Data center revenue rose 110% to $107.6B last quarter. Because NVIDIA owns stakes in AI companies such as OpenAI, it benefits twice when they grow: through chip sales and through the value of its investments.{1} The stock trades at 15.2x earnings, compared with 42.0x for Broadcom and 111.5x for AMD.{16}",d:["Q3 FY27 revenue $115.8B, +103% y/y; data center $107.6B, +110%{1}","GAAP gross margin 74.8%; Q4 revenue outlook $130.0B ± 3%{1}","Edge computing revenue $8.2B, +42% y/y{1}","Trailing P/E 15.2x vs AVGO 42.0x and AMD 111.5x{16}"],c:"Q4 FY27 report, Feb 24, 2027 (estimated){16}",r:"Oversight. Jensen Huang resigned as CEO on Nov 11, 2026 and was reinstated on Nov 22, while an independent board investigation continues.{28} Federal agencies{34} and several states, including California and New York, are also investigating, and the Senate Banking Committee has asked four directors to testify in January.{35} The 10-Q was filed late, on Dec 9, and disclosed material weaknesses in internal controls; NVIDIA says they caused no misstatement.{29} A new export law taking effect in early January 2027 bans sales of its more advanced Blackwell chips to China.{30}{36}"},
 {t:"GOOGL",k:"AI and search",my:"Google is part of how almost everyone uses the internet, through Search, YouTube and Android, which gives it more ways to earn money than almost any other company. Revenue rose 25% to $127.6B last quarter, Cloud revenue more than doubled to $30.7B, and the Gemini app passed 1 billion users.{3}",d:["Q3 2026 revenue $127.6B, +25% y/y; Google Cloud $30.7B, +103%; Google Services $96.3B, +11%{3}","Operating margin 31.8% vs 31% a year earlier{3}","Gemini app at 1 billion users, per the CEO{3}","Reported trailing P/E 14.7x; about 26.7x on operating income after tax, excluding investment gains{3}{16}"],c:"Q4 report, Feb 3, 2027 (estimated){16}",r:"Capex. Q3 purchases of property and equipment were $51.4B vs $24.0B a year earlier, and quarterly free cash flow was −$9.1B (trailing twelve months: +$19.7B).{3} Security is a second risk: on Dec 29, 2026 Google disclosed that an attacker copied code for two Gemini models. It reports no sign that customer data was accessed.{32}"},
 {t:"HOOD",k:"Retail brokerage",my:"Robinhood customers tend to stay, and Gold subscribers, up 34% to 5.2M, stay longest. Customer assets rose 19% to $396B. The business no longer depends on crypto: crypto revenue fell 55% last quarter to 8% of the total, yet total revenue still grew 12%.{4} Crypto is an added benefit, not the main reason to own it.",d:["Q3 2026 revenue $1.42B, +12% y/y: net interest $415M, options $399M, event contracts $173M, other $142M, equities $121M, crypto $120M{4}","Gold subscribers 5.2M, +34%; total platform assets $396B, +19%{4}","Net deposits $15.7B, a 17% annualized growth rate{4}"],c:"Q4 report, Feb 9, 2027 (estimated){16}; OCC national trust bank charter application filed Dec 8, 2026{5}",r:"Crypto revenue fell 55% y/y and net interest revenue fell 9%.{4} Results move with crypto prices and interest rates. On Jan 8, 2027 the Supreme Court considers whether to hear Robinhood's case on state limits to sports event contracts.{31}"},
 {t:"UBER",k:"Mobility and delivery",my:"College students use Uber for rides and delivery constantly, and the reported numbers back it up. Trips rose 16% to 4.1B last quarter, monthly users rose 14% to 215M, and free cash flow reached $2.5B, showing that Uber now turns that usage into cash.{6}",d:["Q3 2026 gross bookings $59.8B, +20% y/y; trips 4.1B, +16%{6}","Monthly active platform consumers 215M, +14%{6}","Free cash flow $2.5B, +14%; adjusted EBITDA $3.0B, +31%{6}","Q4 gross bookings guidance $63.25–65.25B{6}"],c:"Q4 report, Feb 3, 2027 (estimated){16}",r:"Autonomous vehicles could reduce the value of the driver network over time."},
 {t:"GS",k:"Investment banking",my:"For a bank, the key measure is return on equity. Goldman earned an annualized 18.7% on shareholders' money last quarter, and net earnings rose 29%. Investment banking fees grew 21% as deal-making recovers,{7} yet the stock trades at 11.8x earnings, compared with 13.3x for Morgan Stanley.{16}",d:["Q3 2026 net revenues $18.68B, +23% y/y; net earnings $5.29B, +29%{7}","Diluted EPS $17.01 vs $12.25 a year earlier; annualized ROE 18.7%{7}","Global Banking & Markets $13.46B, +32%; investment banking fees $3.22B, +21%{7}","P/E 11.8x and 2.16x book vs MS 13.3x and 2.45x; dividend yield 2.2%{16}"],c:"Q4 report, Jan 19, 2027{16}",r:"Results depend on deal and trading volumes."},
 {t:"MAGS",k:"Mega-cap tech basket",my:"A single fund that holds the seven largest US tech companies at equal weight, about 14% each.{26} Results vary widely: NVIDIA's data center revenue grew 110%{1} and Google Cloud 103%,{3} while Tesla trades at 433x earnings.{16} The full report covers all seven.",d:["Overlaps with the NVDA and GOOGL positions, so total technology exposure is higher than the holdings list implies"],c:"Mega-cap Q4 reports, late January to February 2027",r:"Concentration in the same names as the direct holdings."},
 {t:"VOO",k:"S&P 500 core",my:"The core holding: 505 stocks for 0.03% a year. It is more concentrated than it appears, with the top 10 companies making up 40.6% of the fund.{27} Every other holding must beat it to justify the extra work.",d:["Benchmark for all active positions"],c:"Fed policy, inflation and GDP releases",r:"Broad-market drawdowns."}
];
var MDL={NVDA:"In the year to January 2028, sales grow 29% to $547B and profit reaches $290B, or $11.99 a share. At today's 15.2x earnings, that is $182. Low case: $104.",GOOGL:"In 2027, sales grow 22% to $604B and profit reaches $166B, or $13.40 a share. At today's 26.7x earnings, that is $358. Low case: $216.",HOOD:"In 2027, sales grow 32% to $6.9B and profit reaches $2.7B, or $3.02 a share. At 46.4x earnings, that gives $140. At today's 33.7x it would be $102. Low case: $91.",UBER:"In 2027, operating profit from rides and delivery grows 22% to $15.7B. After $5.55B of company costs and tax, that is $3.91 a share. At today's 22.1x earnings, that is $86. Low case: $47.",GS:"In 2027, revenue stays about flat at $75B and profit is $71.34 a share. At 13.7x earnings, that gives $980. At today's 11.8x it would be $842. Low case: $535.",MSFT:"In 2027, sales are 9% above today's yearly pace at $418B and profit reaches $165B, or $22.10 a share. At today's 23.6x earnings, that is $522. Low case: $385.",META:"In 2027, sales from its apps grow 18% to $300B and profit reaches $80B, or $30.97 a share. At today's 24.7x earnings, that is $765. Low case: $465.",COST:"In fiscal 2027, operating profit grows about 9% to $12.8B, or $22.31 a share after tax. At today's 49.1x earnings, that is $1,095. Low case: $821.",NFLX:"In 2027, sales grow 12% to $57B and profit reaches $15.1B, or $3.71 a share. At today's 20.9x earnings, that is $77. Low case: $51.",PFE:"In 2027, sales fall 4% to $60B as patents expire, and profit is $2.80 a share, the middle of Pfizer's guidance. At 10.7x earnings, that gives $30. At today's 8.6x it would be $24. Low case: $20."};function mdl(t){return MDL[t]?'<p class="ht"><b>Model</b> '+MDL[t]+'</p>':''}
const VV={"NVDA": [141.22, 182.3105468375362, 281], "GOOGL": [282.49, 357.8, 454], "HOOD": [73.14, 139.99953141602634, 200.01], "UBER": [59.83, 86.3, 157], "GS": [822.92, 980.0132794285716, 1199.75]};const vrow=t=>{const q=VV[t];if(!q)return '';const r=x=>'$'+Math.round(x).toLocaleString('en-US'),v=q[1]/1.1,g=Math.round((v/q[0]-1)*100);return `<div class="vrow"><div><b>${r(v)}</b><small>Disc. target</small></div><div><b>${r(q[0])}</b><small>Price</small></div><div><b class="${g>=0?'up':'dn'}">${(g>=0?'+':'−')+Math.abs(g)}%</b><small>Gap</small></div><div><b>${r(q[1])}</b><small>2027</small></div><div><b>${r(q[2])}</b><small>2030</small></div></div>`};const hx={NVDA:{g:'ai',pe:15.2,gr:103,gl:'revenue',off:-42},GOOGL:{g:'ai',pel:'Operating P/E',pe:26.7,gr:25,gl:'revenue',off:-31},HOOD:{g:'fin',pe:33.7,gr:12,gl:'revenue',off:-42},UBER:{g:'plat',pel:'Core P/E',pe:22.1,gr:20,gl:'bookings',off:-32},GS:{g:'fin',pe:11.8,gr:29,gl:'net income',off:-29},MAGS:{g:'ai'},VOO:{g:'idx'}};
$('hold').innerHTML=hold.map(h=>{const x=hx[h.t];const pl=x.pe?`<span>${x.pel||'P/E'} ${x.pe}x</span><span>${x.gl[0].toUpperCase()+x.gl.slice(1)} +${x.gr}% y/y</span><span>${String(x.off).replace('-','−')}% vs 52-week high</span>`:`<span>ETF</span>`;const fw=(window.FWD||{})[h.t];const tg=0?`<span class="tgp">2027 target $${Math.round(fw.mine?fw.mine.y27:fw.res[1].price).toLocaleString('en-US')}</span>`:'';return `<details class="hc" data-t="${h.t}"><summary><div class="hh"><b>${h.t}</b><span class="k">${h.k}</span></div>${vrow(h.t)}${mdl(h.t)}<p class="ht"><b>Thesis</b> ${h.my}</p>${pfl(h.t)}<span class="acts"><span class="more"><span class="c">Details</span><span class="o">Hide</span></span><a class="rlink" href="#report-${h.t}">Read full report →</a></span></summary><div class="hb"><p style="color:var(--mut)"><b style="color:var(--dn)">Key risk:</b> ${h.r}</p></div></details>`}).join('');
{const H=$('hold'),V=$('vtab'),st={f:'all',s:''};
const apply=()=>{const o=hold.map(h=>h.t);if(st.s)o.sort((a,b)=>{const va=hx[a][st.s],vb=hx[b][st.s];if(va==null)return 1;if(vb==null)return -1;return st.s=='gr'?vb-va:va-vb});o.forEach(t=>{const c=H.querySelector(`[data-t="${t}"]`);c.hidden=!(st.f=='all'||hx[t].g==st.f);H.appendChild(c);const r=V.querySelector(`[data-t="${t}"]`);if(r){r.hidden=c.hidden;V.appendChild(r)}})};
$('hseg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.f=b.dataset.f;$('hseg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x==b));apply()});
$('hsort').addEventListener('change',e=>{st.s=e.target.value;apply()});
$('hxa').addEventListener('click',e=>{const open=e.target.textContent=='Expand all';H.querySelectorAll('.hc').forEach(d=>d.open=open);e.target.textContent=open?'Collapse all':'Expand all'});
const go=r=>{const c=H.querySelector(`[data-t="${r.dataset.t}"]`);c.open=true;c.scrollIntoView({behavior:'smooth',block:'start'})};
V.addEventListener('click',e=>{const r=e.target.closest('tr[data-t]');if(r)go(r)});
V.addEventListener('keydown',e=>{const r=e.target.closest('tr[data-t]');if(r&&e.key=='Enter')go(r)});}

$('rules').innerHTML=["<b style=\"font-size:inherit;color:inherit\">At least 100 trades.</b> A few lucky trades don't count.","<b style=\"font-size:inherit;color:inherit\">Makes at least $1.30 for every $1 it loses.</b> That is a profit factor of 1.3, after trading costs.","<b style=\"font-size:inherit;color:inherit\">Stays profitable from 2023 onward.</b> Recent years are checked separately from the older ones.","<b style=\"font-size:inherit;color:inherit\">Outperforms buying at random times.</b> Each rule is compared with thousands of random entries in the same market.","<b style=\"font-size:inherit;color:inherit\">Holds up after accounting for how many ideas were tested.</b> Test enough ideas and one will look good by luck. This is the deflated Sharpe test."].map((r,i)=>`<li><b>${i+1}</b><span>${r}</span></li>`).join('');



const legs=[
 {n:'S&P 500 overnight drift',sz:'1 MES micro contract ($34,000 notional), $3 per round trip',
  rule:['Entry: buy at the 4:00 PM close if SPY is above its 200-day moving average and 20-day annualized volatility is below 25%','Exit: sell at 10:00 AM the next session; no stop','Signal and fill use the same close, so live fills will differ'],
  data:'Alpaca SPY 5-minute bars. Signals Oct 17, 2016 to Nov 17, 2026. Study to Dec 2022, holdout from Jan 2023.',
  st:[['Trades, study / holdout','1,164 / 892'],['Profit factor, study / holdout','1.34 / 1.27'],['Win rate, study / holdout','56.0% / 57.5%'],['Avg win / avg loss, holdout','$131 / −$140'],['Net P&L, study / holdout','+$21,372 / +$14,154'],['Avg per month','$291'],['Sharpe (monthly)','1.44'],['Max drawdown, month-end','$3,369'],['Max drawdown, trade-level','$4,245 (Dec 2021 to Feb 2023)'],['Largest single loss','−$1,134 (Aug 2 to 5, 2024)'],['Years positive','10 of 11 (2022 negative)']],
  cr:[[1,'1,164 study and 892 holdout trades'],[0,'Holdout PF 1.27, below 1.3'],[2,'Holdout profitable, but holdout results were reviewed in five batches, so it is not a one-time test'],[0,'Does not beat random nights: p = 0.064 study, 0.646 holdout'],[0, 'Fails after counting 1,500+ ideas tried: 83% vs 95% needed']],
  w:'Lou, Polk and Skouras (2019) find that much of the US equity return accrues overnight, and attribute it to different investor groups trading at the open and the close.{17}',
  dl:[],
  src:'Code: b39.py, b40.py; output: b39_output.txt, b40_output.txt.{20}'},
 {n:'Bond month-end',sz:'$4,000 of IEF (7–10 year Treasuries), $0.03 per share',
  rule:['Entry: buy at the close of the fifth-to-last trading day of the month','Exit: sell at the close of the last trading day','Dividends excluded'],
  data:'Alpaca IEF daily bars, Jan 2016 to Nov 2026. Study 2016–2022, holdout from Jan 2023. Results are a rerun of the written rule; the original 2008–2022 study log is not in the archive.',
  st:[['Trades, study / holdout','84 / 47'],['Profit factor, study / holdout','2.17 / 2.18'],['Win rate, study / holdout','61.9% / 55.3%'],['Net P&L, study / holdout','+$643 / +$385'],['Avg per month','$7'],['Sharpe (monthly)','0.94'],['Max drawdown, month-end','$116'],['Years positive','10 of 11'],['With dividends included','Sharpe 0.92; 9 of 11 years positive']],
  cr:[[1,'131 trades, 2016–2026'],[1,'PF 2.17 study, 2.18 holdout'],[1,'Holdout PF 2.18 over 47 trades'],[1,'Beats random four-day holds in the holdout: p = 0.017 (0.048 with dividends)'],[0,'Fails after counting 1,500+ ideas tried: 53% vs 95% needed']],
  w:'Bond index funds rebalance at month-end. New York Fed researchers suggest this may explain the concentration of Treasury trading at month-end, but do not test it.{19}',
  dl:[],
  src:'Rule from the strategy playbook; rerun on Dec 21, 2026.{20}'}
];
const sn=['Overnight drift','Bond month-end'];
const ico=k=>k==1?'<i>✓</i>':k==0?'<i class="x">✗</i>':'<i class="q">–</i>';


$('dead').innerHTML=[
 ['Order-flow signals','Delta divergence and absorption: no better than random entries.'],
 ['Stocks-in-play opening range','11,146 stock-days tested: below the acceptance criteria after costs.'],
 ['Systematic shorts','Short variants across six markets. None passed; the best variant failed after 2022.'],
 ['Retail stat-arb (NQ vs ES and bonds)','No mean reversion at retail execution speed after costs.'],
 ['Crypto trend and weekend effects','BTC and ETH: below the criteria or not covering costs.'],
 ['Multi-timeframe confluence setups','Structure, moving averages and volume nodes: best parameters changed between study and holdout periods.']
].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');

$('lessons').innerHTML=[
 ['Overnight hold ranked first','Of 25 entry and exit time combinations tested on SPY (batch 39), the 4 PM to 10 AM hold had the highest study-period profit factor.'],
 ['Filter reduced drawdown','With a 9:30 AM exit, the trend-and-volatility filter cut study-period max drawdown from $11.8k to $2.9k (batch 30).'],
 ['Random-entry test is the binding constraint','Overnight drift is profitable in both periods but does not beat random nights in the holdout (p = 0.646).'],
 ['Fill assumptions can change the sign','Crude oil breakout results ranged from −$4.2k to +$16.2k depending on fill assumptions.']
].map(s=>`<div class="step"><b>${s[0]}</b><p>${s[1]}</p></div>`).join('');


$('tools').innerHTML=[
 ["Python backtests","Tests that only use data available at the time, with trading costs on every trade."],
 ["Overfitting checks","Minimum trade counts, a 2023+ holdout, random-entry tests and Monte Carlo resampling."],
 ["Valuation","Cash-flow and earnings-multiple valuations built from reported company results, compared with close peers."],
 ["Daily macro note","A daily bullish, bearish or neutral call from rates, the 2s10s curve, VIX and breadth, with the levels that would flip it."]
].map(s=>`<div class="step"><b>${s[0]}</b><p>${s[1]}</p></div>`).join('');


var BV={"NVDA": [182.31, 281], "GOOGL": [357.8, 454], "META": [764.77, 1074], "MSFT": [521.61, 753], "HOOD": [140.0, 200.01], "UBER": [86.3, 157], "GS": [980.01, 1199.75], "COST": [1095.21, 1155], "NFLX": [77.49, 132], "PFE": [30.0, 35.0], "MU": [758, 1003.15]};function bval(t,px){var q=BV[t];if(!q)return '';var f={res:[0,{price:q[0]}],l30:[0,{price:q[1]}]};var p=+String(px).replace(/[$,]/g,''),v=f.res[1].price/1.1,r=function(x){return '$'+Math.round(x).toLocaleString('en-US')},g=Math.round((v/p-1)*100);return '<div class="kp"><div><strong>'+r(v)+'</strong><small>2027 target, discounted</small></div><div><strong>'+(g>=0?'+':'−')+Math.abs(g)+'%</strong><small>vs price</small></div><div><strong>'+r(f.res[1].price)+'</strong><small>2027 target</small></div><div><strong>'+r(f.l30[1].price)+'</strong><small>2030 target</small></div></div>'}
let buys=[
 {t:"MSFT",n:"Microsoft",th:"AI and cloud",px:"$452.15",pe:"23.6x",off:"−19%",y:"0.8%",
  thesis:"Nearly every workplace runs on Microsoft, from Excel and PowerPoint to Teams. Azure revenue grew 48% last quarter, operating income rose 21%, and customers have signed $677B of future contracts, up 73%.",
  ev:["FY27 Q1 revenue $92.3B, +19% y/y; operating income $45.9B, +21%; diluted EPS $4.92, +32%{8}","Azure $33.2B, +48%; Microsoft Cloud $63.9B, +30%{8}","Commercial remaining performance obligation $677B, +73%{8}"],
  bull:["$677B of contracted backlog{8}","Azure growing 48% on a $33B quarterly base{8}","Trailing P/E 23.6x vs AMZN 21.4x; 19% below the 52-week high{16}"],
  bear:["Additions to property and equipment $39.4B vs $19.4B a year earlier{8}","On the call, management guided capex higher and said some third-party data-center capacity arrived late{22}","Free cash flow falls if capex grows faster than cloud revenue"],
  cat:"FY27 Q2 report, Jan 27, 2027 (estimated){16}",
  trig:""},
 {t:"META",n:"Meta Platforms",th:"AI and advertising",px:"$712.46",pe:"24.3x",off:"−9%",y:"0.3%",
  thesis:"Meta\'s advertising business is the draw. Gen Z spends much of its day on Instagram, Facebook and WhatsApp, and 3.64B people use Meta\'s apps every day. Revenue rose 26% to $64.6B last quarter, and the average price per ad rose 14%. Buy point: $695 or lower.",
  ev:["Q3 2026 revenue $64.6B, +26% y/y{9}","Daily active people 3.64B, +3%{9}","Q4 revenue outlook $73–76B{9}"],
  bull:["Q3 EPS $7.40 excluding a $9.89B legal charge; $3.83 reported{9}","Reality Labs losses expected to narrow to about $15B in 2027{9}","Trailing P/E 24.3x; 9% below the 52-week high{16}"],
  bear:["2026 capex outlook $135–145B{9}","Reported operating margin 20% vs 40% a year earlier, due to the legal charge{9}","Reality Labs 2026 losses expected at $18–19B{9}"],
  cat:"Q4 report, Jan 27, 2027 (estimated){16}. Non-voting Class C shares distributed as a one-for-one stock dividend, effective Jan 19, 2027{9}",
  trig:""},
 {t:"MU",n:"Micron Technology",th:"AI memory",px:"$806.37",pe:"7.3x",off:"−36%",y:"0.1%",
  thesis:"Micron is selling every high-bandwidth memory chip it can make for AI data centers, and its 2027 supply is already sold out. Because memory is cyclical, the valuation uses normal margins, not today\'s peak.{1}",
  ev:["FQ1 2027 revenue $63.6B, +366% y/y; gross margin 87.0% non-GAAP (86.7% GAAP){10}","Non-GAAP EPS $39.93, +737% y/y{10}","FQ2 guidance: revenue $68.0B ± $1.5B, gross margin about 87%, EPS $43.50 ± $1.00{10}"],
  bull:["2027 HBM pricing and volumes finalized{10}","FQ2 guided to another record{10}","Trailing P/E 7.3x; 36% below the June high{16}"],
  bear:["Memory pricing has been cyclical, and an 87% gross margin is likely near the top of the cycle","First-half FY27 capex about $24B{10}","Micron cites export licensing, data center financing and consumer weakness as demand risks{10}"],
  cat:"FQ2 2027 report, late March 2027 (estimated){16}",
  trig:""},
 {t:"COST",n:"Costco",th:"Consumer staples",px:"$1,041.02",pe:"47.5x",off:"−7%",y:"0.5%",
  thesis:"Costco is a defensive business with 84.6M paid members, a 92.4% renewal rate in the US and Canada, and US comparable sales up 8.3%. Membership fees rose 6% to $1.41B last quarter. The concern is the price, 47.5x earnings, not the company. Buy point: $996 or lower.",
  ev:["Q1 FY27 net sales $74.36B, +12.7% y/y{11}","US comparable sales +8.3% excluding gas and FX; digital sales +19.6%{11}","84.6M paid members, +4%; US and Canada renewal rate 92.4%, per the earnings call{12}"],
  bull:["Membership fees $1.41B vs $1.33B a year earlier{11}","Comparable sales growth excludes gas and FX{11}","Has paid special dividends, most recently $30 a share{11}"],
  bear:["Trailing P/E 47.5x vs WMT 46.6x and BJ 18.4x{16}","Q1 EPS of $5.66 included $0.73 of one-time items ($0.47 tax benefits, $0.26 tariff refunds); about $4.93 excluding them{11}","At this multiple, slower comparable sales would likely hit the price hard"],
  cat:"Q2 FY27 report, early March 2027 (estimated){16}; monthly sales releases",
  trig:""},
 {t:"NFLX",n:"Netflix",th:"Media",px:"$61.53",pe:"17.8x",off:"−44%",y:"None",
  thesis:"Margins keep expanding: 34.6% vs 28.2% a year earlier. EPS rose to $0.87 from $0.59 on 12% revenue growth, and advertising is still a small part of revenue. The stock looks close to fair value, so the plan is to wait for the price trend to turn up.",
  ev:["Q3 2026 revenue $12.9B, +12% y/y{13}","Diluted EPS $0.87 vs $0.59{13}","2026 revenue guidance $51.1B, +13%{13}"],
  bull:["Trailing P/E 17.8x vs DIS 22.9x and SPOT 35.8x{16}","Operating margin up 6.4 points y/y{13}","Ad tier is early in its rollout"],
  bear:["2026 ad revenue outlook cut to about $2.7B from about $3B, citing slower rollout of ad features{13}","Q4 guidance: operating margin 26.0%, EPS $0.67{13}","Q4 revenue growth guided to about 12%{13}"],
  cat:"Q4 report and 2027 outlook, Jan 21, 2027{16}",
  trig:""},
 {t:"PFE",n:"Pfizer",th:"Healthcare",px:"$25.79",pe:"36.9x",off:"−18%",y:"6.7%",
  thesis:"Adds defensive health care exposure. Excluding COVID products, revenue grew 7% in Q3, newer drugs grew 32%, and 2026 guidance was raised to $62 to $64B.{14} For 2027 Pfizer expects less: revenue of $58 to $61B and adjusted EPS of $2.70 to $2.90.{33} The stock yields 6.7% in the meantime.",
  ev:["Q3 2026 revenue $16.6B, flat operationally{14}","Launched and acquired products +32% operationally{14}","2026 guidance raised to revenue $62–64B and adjusted EPS $2.95–3.05{14}"],
  bull:["Eliquis +25%, Padcev +55%, Lorbrena +43% operationally{14}","Revenue guidance raised $1.5B at the midpoint{14}","Dividend yield 6.7%{16}"],
  bear:["About $1.1B of 2026 revenue lost to generic and biosimilar competition{14}","Paxlovid −63%, Comirnaty −29% operationally{14}","GAAP trailing P/E 36.9x{16}"],
  cat:"Q4 report, Feb 2, 2027; ex-dividend Jan 22, 2027{16}",
  trig:""},
 {t:"XLV",n:"Health Care Select Sector SPDR",th:"Healthcare ETF",px:"$178.04",pe:"26.3x",off:"−7%",y:"1.4%",
  thesis:"A defensive position, since people need health care in any economy. XLV holds 61 health care companies, led by Eli Lilly at 16.3%, costs 0.08% a year and yields 1.43%. It adds a sector none of the individual stocks cover.",
  ev:["Tracks the Health Care Select Sector Index; 61 holdings{15}","Top holdings: Eli Lilly 16.3%, Johnson & Johnson 9.5%, AbbVie 7.8%, Merck 5.2%, UnitedHealth 4.8%{15}","Expense ratio 0.08%; 30-day SEC yield 1.43%{15}"],
  bull:["Diversifies the NVDA, GOOGL and MAGS exposure","P/E 26.3x vs VHT 34.7x{16}","0.08% expense ratio{15}"],
  bear:["Eli Lilly is 16% of the fund{15}","Drug-pricing policy affects the whole sector at once","Top five holdings are 43% of assets{15}"],
  cat:"Sector earnings, late January and February 2027; drug-pricing policy",
  trig:""}
];
buys=buys.filter(b=>b.t!='MU');$('btab').innerHTML=[["MSFT","$452.15","23.6x","GOOGL 26.7x op., AMZN 21.4x","−19%","Revenue +19%","Jan 27 (est.)"],["META","$712.46","24.3x","GOOGL 26.7x op.","−9%","Revenue +26%","Jan 27 (est.)"],["MU","$806.37","7.3x","SNDK 5.9x","−36%","Revenue +366%","Late Mar (est.)"],["COST","$1,041.02","47.5x","WMT 46.6x, BJ 18.4x","−7%","Sales +12.7%","Early Mar (est.)"],["NFLX","$61.53","17.8x","DIS 22.9x, SPOT 35.8x","−44%","Revenue +12%","Jan 21"],["PFE","$25.79","36.9x","BMY 12.2x","−18%","Revenue flat","Feb 2"],["XLV","$178.04","26.3x","VHT 34.7x","−7%","ETF: many companies","None (ETF)"]].map(r=>cell(r).replace('<tr>',`<tr data-t="${r[0]}" tabindex="0">`)).join('');
const li=a=>a.map(x=>`<li>${x}</li>`).join('');
$('buys').innerHTML=buys.map((b,j)=>`<article class="bc" data-t="${b.t}"><div class="bh"><b>${b.t}</b><span>${b.n}</span><span class="th">${b.th}</span><a class="rlink" href="#report-${b.t}">Read full report →</a></div>
${bval(b.t,b.px)}${mdl(b.t)}
<p class="thesis"><b>Why buy it:</b> ${b.thesis}</p>${pfl(b.t)}
<p class="src">Price, P/E, 52-week high and yield: Robinhood market data, Dec 18, 2026 close.{16}</p><div class="bnav">${j?`<button type="button" class="nx" data-go="${buys[j-1].t}">← ${buys[j-1].t}</button>`:'<span></span>'}${j<buys.length-1?`<button type="button" class="nx" data-go="${buys[j+1].t}">Next: ${buys[j+1].t} →</button>`:''}</div></article>`).join('');

{const B=$('buys'),S=$('bsw'),T=$('btab');
S.innerHTML=buys.map(b=>`<button type="button" role="tab" data-t="${b.t}">${b.t}<small>${b.off}</small></button>`).join('')+`<button type="button" role="tab" data-t="ALL">Show all</button>`;
const pick=(t,scroll)=>{S.querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x.dataset.t==t));B.querySelectorAll('.bc').forEach(c=>c.hidden=t!='ALL'&&c.dataset.t!=t);B.querySelectorAll('.bnav').forEach(n=>n.hidden=t=='ALL');T.querySelectorAll('tr').forEach(r=>r.classList.toggle('sel',r.dataset.t==t));const on=S.querySelector('[aria-selected="true"]');if(on)S.scrollTo({left:on.offsetLeft-S.offsetLeft-16,behavior:'smooth'});if(scroll)S.scrollIntoView({behavior:'smooth',block:'start'})};
pick(buys[0].t);
S.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(b.dataset.t)});
B.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)pick(b.dataset.go,1)});
T.addEventListener('click',e=>{const r=e.target.closest('tr[data-t]');if(r)pick(r.dataset.t,1)});
T.addEventListener('keydown',e=>{const r=e.target.closest('tr[data-t]');if(r&&e.key=='Enter')pick(r.dataset.t,1)});
document.querySelectorAll('[data-pick]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();pick(a.dataset.pick,1)}));}



const SRC=[
 ["NVIDIA, Q3 FY2027 financial results release, Nov 17, 2026","https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/"],
 ["NVIDIA, Form 8-K, CEO transition, Nov 12, 2026","https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000082/nvidiaannouncesceotransiti.htm"],
 ["Alphabet, Q3 2026 earnings release, Oct 28, 2026","https://s206.q4cdn.com/479360582/files/doc_financials/2026/q3/2026q3-alphabet-earnings-release.pdf"],
 ["Robinhood Markets, Form 8-K Ex. 99.1, Q3 2026 results, Oct 27, 2026","https://www.sec.gov/Archives/edgar/data/0001783879/000178387926000164/q32026robinhoodexhibit991.htm"],
 ["American Banker, Robinhood applies for national trust bank charter from OCC (application dated Dec 8, 2026)","https://www.americanbanker.com/news/robinhood-applies-for-national-trust-bank-charter-from-occ"],
 ["Uber Technologies, Form 8-K, Q3 2026 results, Nov 4, 2026","https://www.sec.gov/Archives/edgar/data/0001543151/000154315126000039/uberq326earningspressrelea.htm"],
 ["Goldman Sachs, Form 8-K, Q3 2026 results, Oct 13, 2026","https://www.sec.gov/Archives/edgar/data/0000886982/000088698226000529/a3q26gsearningsresults.htm"],
 ["Microsoft, FY27 Q1 earnings release, Oct 28, 2026","https://microsoft.com/en-us/investor/earnings/fy-2027-q1/press-release-webcast"],
 ["Meta Platforms, Q3 2026 results release, Oct 21, 2026","https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Third-Quarter-2026-Results/default.aspx"],
 ["Micron Technology, FQ1 2027 prepared remarks, Dec 17, 2026","https://s25.q4cdn.com/621799436/files/doc_financials/2027/q1/Q1FY27-Prepared-Remarks.pdf"],
 ["Costco Wholesale, Q1 FY2027 operating results release, Dec 10, 2026","https://www.globenewswire.com/news-release/2026/12/10/3419636/0/en/index.html"],
 ["Costco Q1 FY2027 earnings call, as reported by StockAnalysis, Dec 2026","https://stockanalysis.com/news/costco-q1-fy2027-earnings/"],
 ["Netflix, Q3 2026 shareholder letter, Oct 20, 2026","https://s22.q4cdn.com/959853165/files/doc_financials/2026/q3/FINAL-Q3-26-Shareholder-Letter.pdf"],
 ["Pfizer, Q3 2026 results release, Nov 3, 2026 (via BioSpace)","https://biospace.com/press-releases/pfizer-reports-strong-third-quarter-2026-results-and-raises-2026-guidance"],
 ["State Street Global Advisors, XLV fund page, data as of Dec 18, 2026","https://www.ssga.com/us/en/intermediary/etfs/state-street-health-care-select-sector-spdr-etf-xlv"],
 ["Robinhood market data: prices, trailing P/E, 52-week highs, dividend yields and earnings calendar, Dec 18, 2026 close (not publicly linkable)",""],
 ["Lou, Polk and Skouras, A tug of war: Overnight versus intraday expected returns, Journal of Financial Economics 134(1), 2019","https://personal.lse.ac.uk/polk/research/TugOfWar.pdf"],
 ["Harvey, Mazzoleni and Melone, The Unintended Consequences of Rebalancing, NBER Working Paper 33554, 2025","https://www.nber.org/papers/w33554"],
 ["Dyer, Fleming and Shachar, End-of-Month Liquidity in the Treasury Market, Federal Reserve Bank of New York, Liberty Street Economics, Sep 24, 2024","https://libertystreeteconomics.newyorkfed.org/2024/09/end-of-month-liquidity-in-the-treasury-market/"],
 ["Author's systematic research archive: b39.py, b40.py and output logs for batches 26–43, plus strategy playbook (code available on request)",""],
 ["U.S. Energy Information Administration, Cushing WTI spot price, daily","https://www.eia.gov/dnav/pet/hist/rwtcD.htm"],
 ["Redmond Magazine, coverage of Microsoft FY27 Q1 earnings call, Oct 30, 2026","https://redmondmag.com/articles/2026/10/30/microsoft-revenue-jumps-as-azure-and-ai-demand--fuel-growth.aspx"],
 ["Overnight drift monthly results, Oct 2016 to Nov 2026 (author's research files, available on request)",""],
 ["Bond month-end trade log, Jan 2016 to Nov 2026 (author's research files, available on request)",""],
 ["Author's rerun of three calendar rules from Yahoo daily prices (^GSPC, GC=F, ^TNX), script rerun_book_l.py and trade logs, Dec 21, 2026 (available on request)",""],
 ["Roundhill Investments, MAGS fund page, retrieved Dec 2026","https://www.roundhillinvestments.com/etf/MAGS"],
 ["Vanguard, VOO fact sheet, data as of Sep 30, 2026","https://fund-docs.vanguard.com/F0968.pdf"],
 ["NVIDIA, board reinstates Jensen Huang as President, CEO and director, Nov 23, 2026", "https://nvidianews.nvidia.com/news/nvidia-board-reinstates-jensen-huang-as-president-ceo-and-board-director"],
 ["Unite.AI, NVIDIA files delayed 10-Q with reporting controls still ineffective, Dec 2026", "https://www.unite.ai/nvidia-files-delayed-10-q-with-reporting-controls-still-ineffective/"],
 ["Associated Press via The Washington Times, chip-export bill to become law without Trump's signature, Dec 27, 2026", "https://www.washingtontimes.com/news/2026/dec/27/donald-trump-says-wont-sign-chips-export-control-bill-become-law/"],
 ["DeFi Rate, Supreme Court sets January 8 conference on three prediction market petitions, Dec 2026", "https://defirate.com/news/supreme-court-january-three-prediction/"],
 ["9to5Google, Google discloses intrusion and copying of Gemini code, Dec 29, 2026", "https://9to5google.com/2026/12/29/google-intrusion-gemini-copied/"],
 ["Pfizer, 2027 guidance release, Dec 15, 2026", "https://www.pfizer.com/news/press-release/press-release-detail/pfizer-reaffirms-full-year-2026-guidance-and-provides-full"],
 ["Scripps News, late NVIDIA filings reveal year-old subpoena, Dec 10, 2026", "https://www.scrippsnews.com/business/company-news/late-nvidia-filings-reveal-year-old-subpoena-internal-failures-and-1-ceo-pay"],
 ["The Next Web, NVIDIA board faces a New York probe and a Senate summons, Dec 17, 2026", "https://thenextweb.com/news/nvidia-board-senate-new-york-probe-huang"],
 ["Reuters via Yahoo Finance, US chip curbs on China set to become law, Jan 1, 2027", "https://finance.yahoo.com/news/us-chip-curbs-china-set-143115081.html"]
];
{const G=[['Company filings and results',[1,2,3,4,6,7,8,9,10,11,12,13,14,28,33]],['Fund data',[15,26,27]],['Academic research',[17,18,19]],['News coverage',[5,22,29,30,31,32,34,35,36]],['Market data',[16,21]],["Author's research files",[20,23,24,25]]];const li=n=>{const [t,u]=SRC[n-1];return `<li id="src-${n}" value="${n}">${u?`<a href="${u}">${t}</a>`:t}</li>`};const seen=new Set(G.flatMap(g=>g[1]));const rest=SRC.map((_,i)=>i+1).filter(n=>!seen.has(n));if(rest.length)G.push(['Other',rest]);const el=$('srcl');el.insertAdjacentHTML('beforebegin',G.map(([h,ns])=>`<div class="srcg"><h3>${h}</h3><ol class="srcl">${ns.map(li).join('')}</ol></div>`).join(''));el.remove();}
$('qa').innerHTML=[
 ["Why does the overnight edge exist, and who is on the other side?","It's a known effect, not Flyte’s discovery: Lou, Polk and Skouras (2019) find that much of the market's return accrues overnight.{17} One explanation is that different groups of investors dominate the open and the close. Flyte’s version is narrower: A cost-charged rule sized for one micro contract, with a trend-and-volatility filter. With a 9:30 AM exit, the filter cut study-period drawdown from $11.8k to $2.9k. It does not beat random nights in the holdout (p = 0.646), so Flyte does not treat it as an established edge."],
 ["How do you know bond month-end is not a false positive?","It can't be ruled out. It is profitable in both the 2016–2022 study period and the 2023+ holdout (profit factor 2.17 and 2.18), it beats random four-day holds in the holdout (p = 0.017), and there is a plausible flow behind it.{19} It fails the fifth test: after counting the 1,500+ ideas tried, it scores 53%, short of the 95% needed. The full trade log is available on request."],
 ["The edges are small. Why do they matter?","In dollar terms they are not meaningful yet. Bond month-end averages about $7 a month on a $4,000 position, with a worst month-end drawdown of $116. The point is the process: rules defined in code, costs charged, a holdout and a random-entry test. Position size increases only after paper trading confirms the result."],
 ["Your holdings are NVDA, GOOGL, HOOD, UBER, GS, MAGS and VOO. Where do you disagree with the market?","Largely, it doesn't. The core is intended to hold large, durable trends at low cost. MAGS also overlaps with NVDA and GOOGL, so the portfolio’s tech exposure is bigger than it looks. HOOD and GS add financials, and UBER adds a consumer business."],
].map(([q,a],k)=>`<details${k?'':' open'}><summary>${q}</summary><p>${a}</p></details>`).join('');
}

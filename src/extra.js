'use strict';
/* Pages built only from our own table: how long the cash lasts, a guessing game, dates for a phone calendar, and a guide to SEC forms. */
const L = require('./lib.js'), X = require('./us-extra.js'), V = require('./live.js'), U = require('./us.js');
const { esc, fmt } = L, OWN = require('../data/us-runway.json').by;
const last = (f) => (f.latest && f.latest.net != null ? f.latest : { to: f.years[f.years.length - 1], sales: (f.sales || []).slice(-1)[0], net: (f.net || []).slice(-1)[0] });
const link = (r, b) => `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>`;
const crumb = (b, p, t) => `<p class="crumb"><a href="${b}${p}">${t}</a></p>`;

/* drug makers and companies with no sales yet, with a loss, cash being used up, and accounts that already include the IPO money */
function cash(us) {
  const all = us.list.filter((r) => r.fin && r.fin.years).map((r) => ({ r, f: r.fin, z: last(r.fin) })).filter((x) => (x.r.g === 'bio' || !x.z.sales) && x.z.net < 0);
  const after = (x) => /-/.test(x.z.to) && x.z.to >= x.r.date;
  const rows = all.filter((x) => after(x) && x.f.cash && x.f.fcf < 0).map((x) => { const o = OWN[x.r.t], own = o && o.to === x.z.to ? o : {}, had = own.cash || x.f.cash; return { ...x, own, had, years: had / -x.f.fcf }; }).sort((p, q) => p.years - q.years);
  return { rows, early: all.filter((x) => !after(x)) };
}
const span = (y) => (y < 0.5 ? 'Under 6 months' : y < 1.75 ? `${Math.round(y * 12)} months` : y > 10 ? 'More than 10 years' : `${L.num(y, 1)} years`);

const L0 = (s) => (s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0);
/* what the game may show: no prices, only up or down */
const quiz = (us) => us.list.filter((r) => r.ret != null && Math.abs(r.ret) >= 1 && r.fin && r.fin.years && r.day1).map((r) => {
  const z = last(r.fin);
  return [r.n, r.slug, us.group[r.g].name, r.line, z.sales ? X.cash(z.sales, r.fin.cur) : '', z.net > 0 ? 1 : 0, Math.sign(Math.round((r.day1 / r.offer - 1) * 1000)), r.ret > 0 ? 1 : 0];
});

const FORMS = [
  ['It wants to list', [
    ['S-1', 'The first full description of a US company that wants to sell shares: business, accounts, risks and owners. Foreign companies use F-1.', 'Read the risks, the accounts, and what the money is for.'],
    ['S-1/A', 'A corrected version of the S-1. The A means amended. There are often several.', 'The first one with a price range usually means the sale is near.'],
    ['EFFECT', 'The regulator lets the sale go ahead. That does not mean it thinks the company is good.', 'Trading usually starts within a day or so.'],
    ['424B4', 'The final prospectus, with the real price and the number of shares.', 'This is the one to read if you read only one.'],
    ['RW', 'The company asks to withdraw. The IPO is off, at least for now.', 'Companies do sometimes come back and file again.']]],
  ['How the business is doing', [
    ['10-Q', 'The quarterly report, three times a year. An outside auditor does not fully audit it.', 'Compare it with the same three months a year before, not with the last quarter.'],
    ['10-K', 'The yearly report, with audited accounts. Foreign companies file a 20-F.', 'The words "going concern" warn of doubt that it can last another year.'],
    ['8-K', 'Something important happened: results, a new boss, a large deal. It is due within four business days. Foreign companies use a 6-K.', 'The item number tells you the kind of news. Item 2.02 is results.'],
    ['NT 10-Q', 'The company will be late with its quarterly report. NT 10-K is the same for the yearly one.', 'The form has to give the reason. Read that part.']]],
  ['Who is buying or selling', [
    ['Form 3', 'What a director, senior manager or very large owner holds at the start.', 'At an IPO, these show you who the insiders are.'],
    ['Form 4', 'An insider bought, sold or was given shares. It is due within two business days.', 'Code P is a purchase and S is a sale. F means shares held back to pay tax, which is routine.'],
    ['Form 144', 'An insider plans to sell. It is a notice, not a sale.', 'Watch for these from the day a <a href="{b}us/lockups/">lock-up ends</a>.'],
    ['Schedule 13D or 13G', 'Someone owns more than 5% of the shares.', 'A 13D owner may want to change how the company is run. A 13G owner says they do not.']]],
  ['It may issue more shares', [
    ['S-8', 'Shares for staff.', 'Nearly every company files one around its IPO. It is routine.'],
    ['S-3', 'Permission to sell more shares later, quickly. Foreign companies use F-3.', 'It is not a sale by itself. If one follows, each old share owns a smaller part.'],
    ['424B5', 'The price and size of a new sale of shares by a company that is already listed.', 'Check who gets the money: the company, or owners who are selling.']]]
];

/* the month the money would end at that pace */
const until = (to, y) => { const d = new Date(to + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + Math.round(y * 12), 1); return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

module.exports.pages = (us, now, cfg) => {
  const c = cash(us), top = 10, short = c.rows.filter((x) => x.years < 2).length, q = quiz(us), up = q.filter((x) => x[7]).length;
  const coming = us.unlocks.filter((u) => u.date >= now.day), host = new URL(cfg.baseUrl).host, feed = `${host}/us/dates.ics`;
  const val = us.list.map((r) => ({ r, w: V.worth(r) })).sort((p, q) => q.w.mc - p.w.mc), withPe = val.filter((x) => x.w.pe != null).map((x) => x.w.pe).sort((p, q) => p - q);
  return [
    { path: 'us/market-cap/', nav: 'us', updated: us.asOf, trail: [], crumb: 'Market cap and P/E', title: 'Recent US IPOs by market cap, with P/E ratios', description: `Market cap and P/E ratio of ${val.length} companies that listed in the US in the last 12 months, largest first, and why most have no P/E at all.`,
      body: (b) => `${crumb(b, '', 'US IPOs')}<h1>Market cap and P/E of recent US IPOs</h1><p class="lead">What each company is worth in total, largest first, and how that compares with a year of its profit.</p>
<p>These figures are for the close on <b>${fmt(us.asOf, 'year')}</b>. Open a company to see today's market cap, P/E and P/B.</p>
<div class="scroll"><table class="stack us"><thead><tr><th>Company</th><th>Industry</th><th class="n">Market cap</th><th class="n">P/E</th></tr></thead><tbody>${val.map(({ r, w }) => `<tr><th scope="row"><a href="${b}ipo/${r.slug}/#value">${esc(r.n)}</a> <span class="tick">${esc(r.t)}</span></th><td data-l="Industry">${us.group[r.g].name}</td><td class="n" data-l="Market cap">${U.usd(w.mc)}</td><td class="n" data-l="P/E">${V.pe(w)}</td></tr>`).join('')}</tbody></table></div>
<h2>Why so few have a P/E</h2><p>P/E is the market cap divided by a year of profit. Only ${withPe.length} companies here have one we can work out. Most of the others lost money, so there is nothing to divide by.</p><p>"Skewed by unusual items" means that most of the profit did not come from running the business, so a P/E would mislead. A one-time gain or a tax credit can do this.</p><p>The middle P/E of those ${withPe.length} is ${L.num(L0(withPe), 0)}. That means buyers pay about $${L.num(L0(withPe), 0)} for each $1 of yearly profit.</p>
<h2>Be careful with very low and very high ones</h2><p>A very high P/E can mean that profit is tiny for now. A very low one can mean that buyers expect profit to fall. In both cases, look at several years on the company's page before you compare.</p>
<h2>What about P/B?</h2><p>P/B compares the market cap with what the company owns minus what it owes. It suits banks and insurers, whose business is money. It says less about software or drug makers, because ideas hardly show in the accounts. It is on each company's page.</p>
<p><small>Market caps and profits from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>. The P/E is our own sum, using net profit for the latest twelve months. Other sites may differ. Companies that report in another currency show "See its page".</small></p>` },

    { path: 'us/cash/', nav: 'us', updated: us.asOf, trail: [], crumb: 'Cash clock', title: 'Biotech cash runway: how long will the money last?', description: `How long the cash of ${c.rows.length} newly listed US companies would last at the pace they spend it, shortest first. Mostly biotech, with how we worked it out.`,
      body: (b) => `${crumb(b, '', 'US IPOs')}<h1>The cash clock</h1><p class="lead">These ${c.rows.length} companies are not earning their keep yet, so they live on the money they raised. This is how long it would last at the pace of the last twelve months, next to what some of the companies say themselves.</p>
<p><b>${short}</b> of them had less than two years of cash. When it runs low, a company has to sell more shares, borrow, find a partner or cut its plans.</p>
<ol class="clock">${c.rows.map(({ r, f, z, years, own, had }) => `<li><p><b>${link(r, b)}</b><b>${span(years)}</b></p><div class="run${years < 2 ? ' low' : ''}"><i style="width:${Math.max(2, Math.min(100, years / top * 100)).toFixed(0)}%"></i></div><small>Had ${X.cash(had, f.cur)} on ${fmt(z.to, 'year')}. Used ${X.cash(-f.fcf, f.cur)} in a year.${years >= 0.5 && years <= 10 ? ` At that pace it ends about ${until(z.to, years)}.` : ''}${own.since ? ` ${esc(own.since)}` : ''}</small>${own.said ? `<small class="said"><b>The company says</b> ${esc(own.said)}.</small>` : ''}</li>`).join('')}</ol>
<h2>Why the companies often say less</h2><p>Where a company gives its own estimate, it usually ends sooner than our sum. Companies know their plans. Later drug trials need more patients and cost more, so they expect to spend faster than they did last year. Trust their figure before ours.</p>
<h2>How we worked it out</h2><p>We divide the cash at the last count by the cash used in the twelve months before it. The time runs from the date of the count, not from today. The bar is full at ten years.</p>
<h2>Why it can be wrong</h2><ul><li><b>One year can be unusual.</b> Buying a mine or a building makes a single year look expensive.</li><li><b>New money comes in.</b> A partner can pay for a drug, or the company can sell more shares.</li><li><b>Some savings may be missing.</b> Money put into longer investments is not always in the cash figure we get. We corrected the cases we found.</li></ul><p>A short clock does not mean a company will fail, and a long one does not mean its product will work.</p>
<h2>Who is not here</h2><p>We show only drug makers and companies with no sales yet. For a company that is building factories or buying land with borrowed money, this sum would mislead.</p>${c.early.length ? `<p>${c.early.map((x) => link(x.r, b)).join(', ')} ${c.early.length > 1 ? 'are' : 'is'} left out for now. ${c.early.length > 1 ? 'Their' : 'Its'} accounts were counted before the IPO, so the new money is not in them.</p>` : ''}
<p><a href="${b}guides/drug-company-ipos/">How to read a drug company IPO</a></p><p><small>Accounts from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>, which takes them from company filings. The sum is ours. What the companies say comes from their own reports for the quarter to September 2026.</small></p>` },

    { path: 'tools/up-or-down/', nav: 'tools', kind: 'WebApplication', trail: [['tools/', 'Tools']], crumb: 'Up or down?', title: 'IPO quiz: up or down? Guess from the real accounts', description: 'A free IPO quiz with real companies. See what a new US company does, its sales and its first day, then guess where its shares went. Ten questions.',
      body: (b) => `${crumb(b, 'tools/', 'Tools')}<h1>Up or down?</h1><p class="lead">Ten real companies that listed in the US in the last year. We hide the name. You guess whether the shares ended above or below the IPO price.</p>
<div class="panel quiz" data-quiz="${esc(JSON.stringify(q))}" data-day="${fmt(us.asOf, 'year')}" aria-live="polite"><p>The quiz needs JavaScript.</p></div>
<h2>Why it is so hard</h2><p>Most people do little better than a coin. A good business can be sold at too high a price, and a company that loses money can jump on one piece of news. The facts on the card are the ones many buyers look at first, and they do not settle it.</p>
<p>Of the ${q.length} companies in this quiz, ${up} were above their IPO price on ${fmt(us.asOf, 'year')} and ${q.length - up} were below.</p>
<h2>What to read next</h2><ul class="links"><li><a href="${b}guides/profitable-ipos-2026/">How many new companies make a profit?</a><small>And whether it helped their shares.</small></li><li><a href="${b}guides/ipo-price-after-one-month/">After the first day</a><small>Three in four shares that rose on day one came back.</small></li></ul>
<p><small>This is a learning game about the past. There is no money in it, and nothing is saved or sent to us. Accounts and prices from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>.</small></p>` },

    { path: 'us/calendar/', nav: 'us', updated: us.asOf, trail: [], crumb: 'Phone calendar', title: 'IPO lock-up calendar for your phone, free', description: `Add ${coming.length} US IPO lock-up dates to your phone or computer calendar. Free, no sign-up, and it updates itself when dates change.`,
      body: (b) => `${crumb(b, 'us/lockups/', 'Lock-ups')}<h1>IPO dates in your own calendar</h1><p class="lead">See the days when insiders may start selling, next to your own plans. There are ${coming.length} dates in it now.</p>
<p><a class="btn" href="webcal://${feed}">Add to iPhone, iPad or Mac</a></p><p><a class="btn" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent('webcal://' + feed)}" rel="nofollow noopener">Add to Google Calendar</a></p>
<p>For Android phones, open this page on a computer or in the browser's desktop view. Google's phone app cannot add a calendar from a link. Once added, the dates show on the phone too.</p>
<h2>Any other calendar</h2><p>Look for "add from URL" or "subscribe" in your calendar, and paste this address:</p><p><code>https://${feed}</code></p>
<h2>What you get</h2><ul><li>One all-day entry for each date, with the company, the number of shares and a link to its page.</li><li>New dates appear by themselves. Google can take a day or so to pick them up.</li><li>No sign-up and no email address. We do not learn who added it. To stop, delete the calendar.</li></ul>
<h2>Next dates</h2><ul class="agenda">${[...new Set(coming.map((u) => u.date))].slice(0, 6).map((d) => `<li><h3>${fmt(d, 'dow')} ${d.slice(0, 4)}</h3><p>${[...new Map(coming.filter((u) => u.date === d).map((u) => [u.t, u.r])).values()].map((r) => link(r, b)).join(', ')}</p></li>`).join('')}</ul><p><a href="${b}us/lockups/">All lock-up dates</a></p>
<p>Being allowed to sell is not the same as selling. <a href="${b}guides/ipo-lock-up-expiration-price/">What happened on 16 of these days</a></p>` },

    { path: 'guides/sec-filings-explained/', nav: 'guides', kind: 'Article', updated: '2026-12-30', trail: [['guides/', 'Guides']], crumb: 'SEC forms in plain words', title: 'SEC filings explained: S-1, 424B4, 8-K, Form 4 and more', description: 'What the main SEC forms mean for a newly listed company, in plain words, and the one thing to look for in each: S-1, 424B4, 10-Q, 8-K, Form 4 and 144.',
      body: (b) => `${crumb(b, 'guides/', 'Guides')}<div class="read"><h1>SEC forms in plain words</h1><p class="lead">US companies must tell the regulator, the SEC, nearly everything that matters. The forms have odd names. This is what each one means and what to look for.</p>
<p>They are in the order a new company files them, from the first plan to later sales of shares.</p>
${FORMS.map(([h, l]) => `<h2>${h}</h2><dl class="points">${l.map(([n, w, k]) => `<div><dt>${n}</dt><dd>${w}<br><b>Tip:</b> ${k.replace('{b}', b)}</dd></div>`).join('')}</dl>`).join('')}
<h2>Where to find them</h2><p>All of them are free on <a href="https://www.sec.gov/edgar/search/" rel="nofollow noopener">SEC EDGAR</a>. Every US company page here has a link to that company's own list, under "Official filings and sources".</p>
<h2>Three habits that save time</h2><ul><li><b>Check the date first.</b> News reports often repeat an old filing.</li><li><b>Read who is selling.</b> When the company sells, it gets the money. When owners sell, they do.</li><li><b>Do not count forms.</b> Ten Form 4s on one day can be ten directors receiving the same routine award.</li></ul>
<p><small>In May 2026 the SEC proposed letting companies choose reports every six months in place of the 10-Q. We had found no final rule when this page was updated.</small></p>
<p><a class="btn" href="${b}guides/reading-an-s-1/">How to read an S-1</a> <a href="${b}us/results/">Latest quarterly reports</a></p></div>` }
  ];
};

/* the calendar file. Lines are folded at 73 bytes, as the format asks. */
module.exports.calendar = (us, now, cfg) => {
  const d8 = (d) => d.replace(/-/g, ''), t = (s) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1'), seen = {};
  const fold = (s) => { const out = []; let line = ''; for (const ch of s) { if (Buffer.byteLength(line + ch) > 73) { out.push(line); line = ' ' + ch; } else line += ch; } out.push(line); return out; };
  us.unlocks.filter((u) => u.date >= now.day).forEach((u) => { const k = u.t + u.date; (seen[k] = seen[k] || { r: u.r, t: u.t, date: u.date, shares: 0 }).shares += u.shares || 0; });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${cfg.siteName}//US lock-ups//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:US IPO lock-up dates', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D',
    ...Object.values(seen).flatMap((u) => ['BEGIN:VEVENT', `UID:lockup-${u.t}-${u.date}@${new URL(cfg.baseUrl).hostname}`, `DTSTAMP:${d8(us.asOf)}T000000Z`, `DTSTART;VALUE=DATE:${d8(u.date)}`, `DTEND;VALUE=DATE:${d8(L.addDays(u.date, 1))}`, 'TRANSP:TRANSPARENT',
      `SUMMARY:${t(`${u.r.n}: insiders may sell`)}`, `DESCRIPTION:${t(`${u.shares ? `Up to ${L.num(u.shares / 1e6, 1)} million shares. ` : ''}Dates can change. Check the company's filing. ${cfg.baseUrl}/ipo/${u.r.slug}/`)}`, `URL:${cfg.baseUrl}/ipo/${u.r.slug}/`, 'END:VEVENT']),
    'END:VCALENDAR'].flatMap(fold).join('\r\n') + '\r\n';
};

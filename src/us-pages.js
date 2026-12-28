'use strict';
/* The US section: overview, full list, industries, waiting list and lock-ups. */
const L = require('./lib.js');
const U = require('./us.js');
const usPage = require('./us-page.js');
const W = require('./words.js');
const { chg, usd } = usPage;
const X = require('./us-extra.js'), S0 = require('./seo.js');
const { esc, fmt, pct } = L;

const link = (r, b) => `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>`;
const ends = (l, b) => `<ul class="rank">${l.map((r) => `<li>${link(r, b)}${chg(r.ret)}<small>${esc(r.line)}</small></li>`).join('')}</ul>`;
/* short lists: name and one line on the left, the figure on the right */
const mini = (l) => `<ul class="rank">${l.map(([a, v, t]) => `<li>${a}<span class="v">${v}</span><small>${t}</small></li>`).join('')}</ul>`;
const best = (us, n) => us.list.filter((r) => r.ret != null).sort((x, y) => y.ret - x.ret).slice(0, n);
const worst = (us, n) => us.list.filter((r) => r.ret != null).sort((x, y) => x.ret - y.ret).slice(0, n);
const tiles = (us, b, mini) => `<ul class="tiles${mini ? ' mini' : ''}">${us.groups.map((g) => `<li><a href="${b}us/${g.slug}/"><b>${g.name}</b><span>${g.list.length} companies</span><small>${[...g.list].sort((x, y) => (y.mc || 0) - (x.mc || 0)).slice(0, 3).map((r) => esc(r.n)).join(', ')}</small></a></li>`).join('')}</ul>`;
const next = (us, now, n, b) => { const l = us.unlocks.filter((u) => u.date >= now.day), days = [...new Set(l.map((u) => u.date))].slice(0, n);
  return `<ul class="agenda">${days.map((d) => `<li><h3>${fmt(d, 'dow')}</h3>${l.filter((u) => u.date === d).map((u) => `<p>${link(u.r, b)}: ${u.shares ? `${L.num(u.shares / 1e6, u.shares < 1e7 ? 1 : 0)} million shares` : esc(u.text)} can be sold</p>`).join('')}</li>`).join('')}</ul>`; };

function full(list, b, o = {}) {
  return `<div class="scroll"><table class="stack us" data-sortable><thead><tr>${[['Company', 'n'], ...(o.group ? [['Industry', 'g']] : []), ['Listed', 'd'], ['Offer', 'o'], ['Latest', 'p'], ['Change', 'c'], ['Company value', 'v']].map(([h, k], x) => `<th${x > (o.group ? 2 : 1) ? ' class="n"' : ''} data-k="${k}">${h}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr data-n="${esc(r.n.toLowerCase())}" data-s="${esc((r.n + ' ' + r.t + ' ' + r.line).toLowerCase())}" data-g="${r.g}" data-d="${r.date}" data-o="${r.offer}" data-p="${r.last}" data-c="${r.ret == null ? '' : r.ret.toFixed(2)}" data-v="${r.mc || 0}"><th scope="row">${link(r, b)} <span class="tick">${esc(r.t)}</span><small>${esc(r.line)}</small></th>${o.group ? `<td data-l="Industry">${o.us.group[r.g].name}</td>` : ''}<td class="nw" data-l="Listed">${fmt(r.date)}</td><td class="n" data-l="Offer">${r.unusual ? 'See page' : usd(r.offer)}</td><td class="n" data-l="Latest">${usd(r.last)}</td><td class="n" data-l="Change">${r.ret == null ? 'See page' : chg(r.ret)}</td><td class="n" data-l="Company value">${U.usd(r.mc) || 'Not known'}</td></tr>`).join('')}</tbody></table></div>`;
}
const asOf = (us) => `<p><small>Prices are closing prices for ${fmt(us.asOf, 'year')}, from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>. They are not live. We leave out $10 offers, which are nearly all blank-cheque companies set up to buy another business. Pershing Square is listed but not counted, because its share had no offer price of its own.</small></p>`;

/* Sentence for each industry, worked out from the numbers. */
function story(g) {
  const s = [...g.list].filter((r) => r.ret != null).sort((a, b) => b.ret - a.ret), top = s[0], low = s[s.length - 1];
  return `${g.above} of ${g.count} are above their offer price. ${top.n} has done best (${pct(top.ret)}) and ${low.n} worst (${pct(low.ret)}). The middle one is ${g.median < 0 ? 'down' : 'up'} ${Math.abs(g.median).toFixed(0)}%.`;
}
const EXTRA = {
  bio: (b) => `<h2>What to look for</h2><p>With no sales to judge, three things matter: how far the main drug has got in trials, when the next result is due, and how long the cash will last. Each company's page has the cash sum. <a href="${b}guides/drug-company-ipos/">How to read a drug company IPO</a></p>`,
  mine: () => '<h2>What to look for</h2><p>An explorer spends money on drilling to find out whether there is enough metal to be worth digging. Many never open a mine. Look for how much cash is left, because most sell more shares to keep going, and that shrinks the part each old share owns.</p>',
  build: () => '<h2>What ties them together</h2><p>Many of these companies sell to the same few builders of data centres. When those builders spend more, all of them are busy. When they pause, all of them feel it.</p>',
  energy: () => '<h2>What ties them together</h2><p>Data centres need far more electricity than the grid can give them quickly. Some companies here sell power equipment today. Others promise power in the 2030s. The accounts show which is which.</p>',
  ai: () => '<h2>What to look for</h2><p>Check how many customers bring in most of the sales, and whether each dollar of sales costs more than a dollar to earn.</p>',
  bank: () => '<h2>What to look for</h2><p>For lenders, bad loans show up late, so fast growth in lending needs a second look. For payment and crypto companies, check whether "sales" means the fee they keep or the whole amount that passed through.</p>',
  space: () => '<h2>What to look for</h2><p>Government orders are large and arrive unevenly. A delay of a few months can move a whole year\'s sales.</p>',
  shop: () => '<h2>What to look for</h2><p>Many were sold to the public by an investment firm that kept most of the shares. Check whether the IPO money went to the business, to its lenders or to those owners.</p>',
  health: () => '<h2>What to look for</h2><p>Someone other than the patient usually pays: an insurer or the government. What they agree to pay decides the sales.</p>',
  prop: () => '<h2>What to look for</h2><p>Property trusts report losses even when the rent is coming in, because buildings are written down each year. They publish a separate figure, funds from operations, that leaves this out.</p>'
};

module.exports = { full, next, tiles, ends, best, worst, asOf, link };
module.exports.pages = function (us, wait, data, co, cfg, now, h) {
  const P = [], s = us.stats, add = (p) => P.push({ nav: 'us', ...p });
  const big = us.filed.filter((x) => x.big), small = us.filed.filter((x) => !x.big), res = X.resultRows(us, us.list), due = us.list.filter((r) => r.due && r.due >= now.day).sort((x, y) => x.due.localeCompare(y.due));
  add({ path: '', updated: us.newsChecked || us.asOf, title: `${cfg.siteName}: IPO list ${us.tag} and upcoming IPOs ${us.next}`, description: `US IPO list for the last 12 months and companies filed to list in ${us.next}: prices now, quarterly reports, news by industry and lock-up dates. No tips.`,
    body: (b) => `<div class="hello"><h1>US IPOs: the last 12 months and the next 12</h1><p class="lead">${us.list.length} companies that have listed and ${us.filed.length} that have filed to come next, with their news and quarterly results.</p>
<ul class="ways"><li><a href="${b}us/listed/"><b>Listed</b><span>${us.list.length} companies and their prices now</span></a></li><li><a href="${b}us/pipeline/"><b>Filed for ${us.next}</b><span>${us.filed.length} companies waiting to list</span></a></li><li><a href="${b}us/results/"><b>Quarterly reports</b><span>Latest sales, profit and loss</span></a></li><li><a href="${b}us/news/"><b>News</b><span>By industry and by company</span></a></li></ul></div>
<div class="front"><article class="brief"><p class="date">${fmt(h.date, 'year')}</p><h2>${esc(h.fill(h.brief.title))}</h2>${h.story(h.brief.paras.map((p) => h.md(h.fill(p), b)))}</article>
<aside><h2>Latest news</h2>${X.feed(X.headlines(us, [...us.list, ...big], 3), X.tag(b))}<p><a href="${b}us/news/">All news</a></p></aside></div>
<div class="cols"><section><h2>Rose most since the IPO</h2>${ends(best(us, 5), b)}</section><section><h2>Fell most since the IPO</h2>${ends(worst(us, 5), b)}</section></div><p><a class="btn" href="${b}us/listed/">All ${us.list.length} companies</a></p><p><a href="${b}guides/us-ipos-2026/">US IPOs of 2026: the year in numbers</a></p>
<div class="cols"><section><h2>Filed, and may list in ${us.next}</h2><p>A filing is a plan, not a date. The largest by sales last year:</p>${mini(big.filter((x) => x.fin && x.fin.sales && x.fin.cur === 'USD').sort((x, y) => y.fin.sales - x.fin.sales).slice(0, 5).map((x) => [`<a href="${b}${x.slug ? `ipo/${x.slug}/` : `us/pipeline/#f-${x.t.toLowerCase()}`}">${esc(x.n)}</a>`, X.cash(x.fin.sales, x.fin.cur), esc((x.what || `${x.line}.`).split('. ')[0].replace(/\.$/, ''))]))}<p><a class="btn" href="${b}us/pipeline/">All ${us.filed.length} companies that have filed</a></p></section>
<section><h2>Latest quarterly reports</h2><p>Companies with sales, and the change on a year before:</p>${mini(res.filter((o) => o.x.sales).slice(0, 5).map(({ r, x }) => [`<a href="${b}ipo/${r.slug}/#quarters">${esc(r.n)}</a>`, X.cash(x.sales, x.cur), `${x.half ? 'Six' : 'Three'} months to ${X.mon(x.to)}${X.growth(x) ? `. ${X.growth(x)}` : ''}`]))}<p><a class="btn" href="${b}us/results/">All quarterly reports</a></p></section></div>
<h2>News by industry</h2><div class="news">${X.industry(us).slice(0, 3).map((x) => `<section><h3><a href="${b}us/${us.group[x.g].slug}/">${us.group[x.g].name}</a></h3>${X.item(x)}</section>`).join('')}</div><p><a href="${b}us/news/">News for every industry</a></p>
<h2>Choose an industry</h2>${tiles(us, b, true)}
<div class="front"><div><h2 class="first">Where the listed ones stand now</h2>${h.spread(s, 'US listings by change since the offer price')}<p>${s.below} of ${s.count} are below their offer price. The middle one is ${s.median < 0 ? 'down' : 'up'} ${Math.abs(s.median).toFixed(0)}%.</p>${asOf(us)}</div>
<aside><h2>Insiders can sell next</h2><p>Staff and early investors may sell their shares from these days.</p>${next(us, now, 4, b)}<p><a href="${b}us/lockups/">All lock-up dates</a></p></aside></div>
<h2>Buying from India</h2>${h.links([['guides/us-ipos-from-india/', 'How to buy US IPOs from India', 'What you can do, what it costs and when it trades.'], ['tools/us-ipo-cost/', 'US IPO cost from India', 'Tax collected at source, currency costs and the opening jump, in one sum.'], ['india/', 'Indian IPOs', 'Dates, price bands and how much you need.']], b)}
<section class="last"><h2>New to IPOs?</h2><p>An IPO is the first time a company sells its shares to the public. We explain shares and IPOs from the very beginning, with a real example.</p><p><a class="btn" href="${b}start/">Start here</a> <a href="${b}guides/glossary/">IPO words, A to Z</a></p></section>` });

  add({ path: 'us/results/', updated: us.newsChecked || us.asOf, trail: [], crumb: 'Quarterly reports', title: `Quarterly results of US IPOs: sales, profit and reports`, description: `Latest quarterly reports of ${res.length} newly listed US companies: sales, growth on a year before, profit or loss, and a link to each report.`,
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a></p><h1>Quarterly reports</h1><p class="lead">US companies publish their sales and profit every three months. Newest report first.</p>
<details class="words"><summary>How do I read this?</summary><p><b>Sales</b> is the money that came in from customers. <b>Net profit or loss</b> is what was left after every cost, and a minus sign means a loss. In the first year after an IPO a loss can look larger than usual, because staff shares are counted as a cost at listing.</p></details>
${X.results(res.slice(0, 25), b)}${res.length > 25 ? `<details class="group"><summary>Show ${res.length - 25} more companies</summary>${X.results(res.slice(25), b)}</details>` : ''}${due.length ? `<h2>Results expected next</h2><p>These dates are estimates until the company confirms them.</p><ul class="agenda">${[...new Set(due.map((r) => r.due))].slice(0, 12).map((d) => `<li><h3>${fmt(d, 'dow')}${d.slice(0, 4) > now.day.slice(0, 4) ? ` ${d.slice(0, 4)}` : ''}</h3><p>${due.filter((r) => r.due === d).map((r) => link(r, b)).join(', ')}</p></li>`).join('')}</ul>` : ''}
<p><small>Figures and report links come from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>. A few foreign companies report every six months. Check important figures in the report.</small></p>` });

  add({ path: 'us/news/', updated: us.newsChecked || us.asOf, trail: [], crumb: 'News', title: 'US IPO news by industry: AI, biotech, energy and more', description: 'US IPO news from the last few weeks, sorted by industry: what happened, in a few plain words, and which newly listed companies it touches. No share tips.',
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a></p><h1>IPO news by industry</h1><p class="lead">Short and in plain words: what happened in each industry, then at its new companies.</p><p class="chips">${us.groups.map((g) => `<a href="#${g.slug}">${g.name}</a>`).join('')}<a href="#filed">Companies that have filed</a></p>
${us.groups.map((g) => `<section class="ind" id="${g.slug}"><h2><a href="${b}us/${g.slug}/">${g.name}</a></h2>${X.industry(us, g.k).slice(0, 3).map(X.item).join('')}${X.feed(X.headlines(us, g.list, 6, 2), X.tag(b))}</section>`).join('')}
<section class="ind" id="filed"><h2><a href="${b}us/pipeline/">Companies that have filed</a></h2>${X.feed(X.headlines(us, us.filed, 10), X.tag(b))}</section>
<p><small>Checked ${fmt(us.newsChecked, 'year')}. Written in our own words from company announcements and news reports, whose names are given. We leave out price targets, broker ratings and share tips, because we are not registered with SEBI.</small></p>` });

  add({ path: 'us/listed/', updated: us.asOf, trail: [], title: `US IPO list ${us.tag}: offer price, price now and returns`, description: `US IPO list for the last 12 months with ${us.list.length} companies. Sort by offer price, current price, change since the IPO, industry or company value.`,
    body: (b) => `<h1>US IPO list: the last 12 months</h1><p class="lead">Search, choose an industry or sort. Tap a name for the full page.</p>
<form class="tools" data-filter hidden><label>Find<input type="search" id="q" placeholder="Name, ticker or what it does"></label><label>Industry<select id="g"><option value="">All industries</option>${us.groups.map((g) => `<option value="${g.k}">${g.name} (${g.list.length})</option>`).join('')}</select></label><label>Price<select id="w"><option value="">Above or below offer</option><option value="up">Above the offer</option><option value="dn">Below the offer</option></select></label><label>Sort by<select id="s"><option value="d-">Newest first</option><option value="c-">Up most</option><option value="c">Down most</option><option value="v-">Largest company</option><option value="n">Name</option></select></label></form><p id="shown" aria-live="polite"></p>
${full(us.list, b, { group: true, us })}${asOf(us)}` });

  us.groups.forEach((g) => add({ group: true, path: `us/${g.slug}/`, updated: us.asOf, crumb: g.name, trail: [['us/industries/', 'Industries']], title: S0.title(`${U.SEARCH[g.k]} IPOs ${us.tag}: list, news and prices now`, `${U.SEARCH[g.k]} IPOs ${us.tag}: list and news`), description: `${U.SEARCH[g.k]} IPOs in the US: ${g.list.length} companies from the last 12 months with news, offer price and price now, and those filed for ${us.next}.`,
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a> <span>/</span> <a href="${b}us/industries/">Industries</a></p><h1>${U.SEARCH[g.k]} IPOs</h1><p class="lead">${g.blurb}</p><p>${story(g)}</p>
<h2>Latest news</h2>${X.industry(us, g.k).slice(0, 3).map(X.item).join('')}${X.feed(X.headlines(us, g.list, 8, 2), X.tag(b))}<h2>Listed in the last 12 months</h2>${full([...g.list].sort((x, y) => (y.mc || 0) - (x.mc || 0)), b)}<p><small>Largest company first. Prices are for ${fmt(us.asOf, 'year')}.</small></p>
${us.filed.some((x) => x.g === g.k) ? `<h2>Filed, and may list in ${us.next}</h2>${X.filed(us, us.filed.filter((x) => x.g === g.k).sort((x, y) => !!y.big - !!x.big), b)}` : ''}
<h2>Latest quarterly reports</h2>${X.results(X.resultRows(us, g.list).slice(0, 10), b)}<p><a href="${b}us/results/">All quarterly reports</a></p>
${EXTRA[g.k](b)}<h2>Other industries</h2><p class="chips">${us.groups.filter((x) => x !== g).map((x) => `<a href="${b}us/${x.slug}/">${x.name}</a>`).join('')}</p>` }));

  add({ path: 'us/industries/', updated: us.asOf, trail: [], title: `US IPOs by industry ${us.tag}: AI, biotech, energy and more`, description: 'US IPOs of the last 12 months grouped by industry: AI, biotech, space, energy, banks and more, with how many are above their offer price in each.',
    body: (b) => `<h1>By industry</h1><p class="lead">The same year looks very different depending on what the company does.</p>${tiles(us, b)}
<h2>How each has done</h2>${h.table(['Industry', 'Companies', 'Above offer', 'Below offer', 'Middle change'], [...us.groups].sort((x, y) => y.median - x.median).map((g) => [`<a href="${b}us/${g.slug}/">${g.name}</a>`, g.count, g.above, g.below, chg(g.median)]))}<p>With only a few companies in some groups, one share can move the middle a lot.</p>${asOf(us)}` });

  add({ path: 'us/pipeline/', updated: wait.checked, trail: [], crumb: `Filed for ${us.next}`, title: `Upcoming US IPOs ${us.next}: list of companies that have filed`, description: `Upcoming US IPOs for ${us.next}: ${us.filed.length} companies that have filed papers, what each does, its price range, sales and profit. Plus OpenAI, Databricks and Stripe.`,
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a></p><h1>Upcoming US IPOs for ${us.next}</h1><p class="lead">These ${us.filed.length} companies filed papers with the SEC, the US regulator, in the last 12 months and have not listed yet. A filing is a plan, not a date.</p>
<h2>Larger or better known</h2>${X.filed(us, big, b)}
<h2>The ones people ask about</h2><dl class="points">${wait.talked.map((x) => `<div><dt>${esc(x.n)}</dt><dd>${esc(x.what)}</dd></div>`).join('')}</dl><p>If someone offers you shares of these before a listing, be careful. Most such offers are not from the company, and some are frauds.</p>
<h2>Changed their minds</h2>${wait.withdrawn.map((x) => `<p><b>${esc(x.n)}.</b> ${esc(x.what)}</p>`).join('')}
<h2>All the others, by industry</h2><p>Many of these are very small companies from outside the US, selling shares at $4 to $8. This kind of listing has often swung wildly after its first day. Tap an industry to open its list.</p>${[...us.groups.map((g) => g.k), 'other'].map((k) => [k, small.filter((x) => x.g === k)]).filter((x) => x[1].length).map(([k, l]) => `<details class="group"><summary>${X.gname(us, k)} (${l.length})</summary>${X.filed(us, l, b)}</details>`).join('')}
<h2>Latest news on these companies</h2>${X.feed(X.headlines(us, us.filed, 10), X.tag(b))}
<p><small>Checked ${fmt(wait.checked, 'year')}. Sources: ${wait.sources.map((x) => `<a href="${x.url}" rel="nofollow noopener">${x.name}</a>`).join(', ')}</small></p>` });

  const row = (u, b) => `<tr><td class="nw" data-l="Date">${fmt(u.date, 'dow')}${u.date > '2027' ? ' 2027' : ''}</td><th scope="row">${link(u.r, b)}<small>${esc(u.r.line)}</small></th><td data-l="Shares">${u.shares ? `${L.num(u.shares / 1e6, 1)} million` : esc(u.text)}</td><td class="n" data-l="Part of the company">${u.part ? `${L.num(u.part, u.part < 1 ? 1 : 0)}%` : 'Not worked out'}</td><td class="n" data-l="Against offer">${u.r.ret == null ? 'See page' : chg(u.r.ret)}</td></tr>`;
  const locks = (l, b) => `<div class="scroll"><table class="stack lk"><thead><tr><th>Date</th><th>Company</th><th>Shares</th><th class="n">Part of the company</th><th class="n">Against offer</th></tr></thead><tbody>${l.map((u) => row(u, b)).join('')}</tbody></table></div>`;
  add({ path: 'us/lockups/', updated: us.asOf, trail: [], crumb: 'Lock-ups', title: 'IPO lock-up expiration calendar 2027: US dates and shares', description: 'IPO lock-up expiration calendar for US listings: the date insiders can sell, how many shares, and what part of the company they are.',
    body: (b) => `<h1>IPO lock-up expiration calendar</h1><p class="lead">Staff and early investors usually agree not to sell for about six months. These are the days when that ends.</p><p>Two companies release shares in many steps: ${Object.keys(us.steps).filter((t) => us.by[t]).map((t) => `<a href="${b}us/lockups/${us.by[t].slug}/">${esc(us.by[t].n)} lock-up schedule</a>`).join(' and ')}.</p>${locks(us.unlocks.filter((u) => u.date >= now.day), b)}
<p>A share does not always fall on the day. The date is public months before. What it changes is how many shares could be sold. <a href="${b}guides/us-lock-ups/">How lock-ups work</a></p>
<h2>Ended in the last few weeks</h2>${locks(us.unlocks.filter((u) => u.date < now.day).reverse(), b)}
<p><small>Dates and share counts from <a href="https://stockanalysis.com/ipos/lockups/" rel="nofollow noopener">Stock Analysis</a>, which reads the SEC filings. The part of the company is our sum and is rounded. Banks can release shares earlier than planned.</small></p>` });

  Object.keys(us.steps).filter((t) => us.by[t]).forEach((t) => P.push(require('./lockup-page.js')(t, us.steps[t], us, now, us.stepsChecked)));
  us.list.forEach((r) => P.push(usPage(r, r.ipo && co[r.ipo.slug], us, data, now)));
  return P;
};

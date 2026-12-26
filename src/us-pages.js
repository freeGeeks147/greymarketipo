'use strict';
/* The US section: overview, full list, industries, waiting list and lock-ups. */
const L = require('./lib.js');
const U = require('./us.js');
const usPage = require('./us-page.js');
const W = require('./words.js');
const { chg, usd } = usPage;
const { esc, fmt, pct } = L;

const link = (r, b) => `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>`;
const ends = (l, b) => `<ul class="rank">${l.map((r) => `<li>${link(r, b)}${chg(r.ret)}<small>${esc(r.line)}</small></li>`).join('')}</ul>`;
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
  const P = [], s = us.stats, add = (p) => P.push({ nav: 'us', ...p }), big = us.list.filter((r) => r.raised).sort((a, b) => b.raised - a.raised);
  add({ path: 'us/', updated: us.asOf, title: 'US IPOs 2026: new listings, prices now and what they do', description: `All ${us.list.length} US IPOs of 2026 we follow: offer price, latest price, accounts and lock-up dates, explained in plain English.`,
    body: (b) => `<h1>US IPOs in ${us.year}</h1><p class="lead">${us.list.length} companies, each with its own page: what it does, what it earns and what the share has done since. <a href="${b}us/listed/">See the full list</a></p>${W.box(['IPO', 'Share', 'Offer price', 'Insider', 'Lock-in or lock-up', 'Blank-cheque company'], b)}
<div class="front"><div><h2 class="first">Where they stand now</h2>${h.spread(s, 'US listings by change since the offer price')}<p>${s.below} of ${s.count} are below their offer price. The middle one is ${s.median < 0 ? 'down' : 'up'} ${Math.abs(s.median).toFixed(0)}%. By one count, US IPOs raised $230 billion in 2026, the most ever. <a href="https://www.renaissancecapital.com/IPO-Center/News" rel="nofollow noopener">Renaissance Capital</a></p>${asOf(us)}</div>
<aside><h2>Insiders can sell next</h2><p>Staff and early investors may sell their shares from these days.</p>${next(us, now, 5, b)}<p><a href="${b}us/lockups/">All lock-up dates</a></p></aside></div>
<h2>Choose an industry</h2>${tiles(us, b, true)}
<div class="cols"><section><h2>Up most since the offer</h2>${ends(best(us, 8), b)}</section><section><h2>Down most since the offer</h2>${ends(worst(us, 8), b)}</section></div>
<h2>The biggest sales of the year</h2><p>Among those whose size we have confirmed.</p><div class="scroll"><table class="stack"><thead><tr><th>Company</th><th class="n">Raised</th><th class="n">Offer</th><th class="n">First trade</th><th class="n">Latest</th><th class="n">Change from offer</th></tr></thead><tbody>${big.slice(0, 12).map((r) => `<tr><th scope="row">${link(r, b)}<small>${esc(r.line)}</small></th><td class="n" data-l="Raised">${U.usd(r.raised)}</td><td class="n" data-l="Offer">${r.unusual ? 'See page' : usd(r.offer)}</td><td class="n" data-l="First trade">${r.first ? usd(r.first) : 'Not confirmed'}</td><td class="n" data-l="Latest">${usd(r.last)}</td><td class="n" data-l="Change from offer">${r.ret == null ? 'See page' : chg(r.ret)}</td></tr>`).join('')}</tbody></table></div>
<h2>Waiting to list</h2><p>${wait.filed.slice(0, 6).map((x) => `<b>${esc(x.n)}</b>`).join(', ')} and others have filed papers. <a href="${b}us/pipeline/">What they do and where they have got to</a></p>
<h2>Buying from India</h2>${h.links([['tools/us-ipo-cost/', 'US IPO cost from India', 'Tax collected at source, currency costs and the opening jump, in one sum.'], ...h.guides.filter((g) => g.us).map((g) => [g.path, g.name, g.blurb])], b)}` });

  add({ path: 'us/listed/', updated: us.asOf, trail: [['us/', 'US IPOs']], title: 'US IPO list 2026: offer price, current price and returns', description: `US IPO list for 2026 with ${us.list.length} companies. Sort by offer price, current price, change since the IPO, industry or company value.`,
    body: (b) => `<h1>Every US listing of ${us.year}</h1><p class="lead">Search, choose an industry or sort. Tap a name for the full page.</p>
<form class="tools" data-filter hidden><label>Find<input type="search" id="q" placeholder="Name, ticker or what it does"></label><label>Industry<select id="g"><option value="">All industries</option>${us.groups.map((g) => `<option value="${g.k}">${g.name} (${g.list.length})</option>`).join('')}</select></label><label>Price<select id="w"><option value="">Above or below offer</option><option value="up">Above the offer</option><option value="dn">Below the offer</option></select></label><label>Sort by<select id="s"><option value="d-">Newest first</option><option value="c-">Up most</option><option value="c">Down most</option><option value="v-">Largest company</option><option value="n">Name</option></select></label></form><p id="shown" aria-live="polite"></p>
${full(us.list, b, { group: true, us })}${asOf(us)}` });

  us.groups.forEach((g) => add({ group: true, path: `us/${g.slug}/`, updated: us.asOf, crumb: g.name, trail: [['us/', 'US IPOs'], ['us/industries/', 'Industries']], title: `${U.SEARCH[g.k]} IPOs 2026: list and prices now`, description: `${U.SEARCH[g.k]} IPOs in the US in 2026: ${g.list.length} companies, what each one does, its offer price, its price now and the change since.`,
    body: (b) => `<p class="crumb"><a href="${b}us/">US IPOs</a> <span>/</span> <a href="${b}us/industries/">Industries</a></p><h1>${g.name}</h1><p class="lead">${g.blurb}</p><p>${story(g)}</p>
${full([...g.list].sort((x, y) => (y.mc || 0) - (x.mc || 0)), b)}<p><small>Largest company first. Prices are for ${fmt(us.asOf, 'year')}.</small></p>
${wait.filed.some((x) => x.g === g.k) ? `<h2>Waiting to list</h2><dl class="points">${wait.filed.filter((x) => x.g === g.k).map((x) => `<div><dt>${x.slug ? `<a href="${b}ipo/${x.slug}/">${esc(x.n)}</a>` : esc(x.n)}</dt><dd>${esc(x.what)} ${esc(x.state)}.</dd></div>`).join('')}</dl>` : ''}
${EXTRA[g.k](b)}<h2>Other industries</h2><p class="chips">${us.groups.filter((x) => x !== g).map((x) => `<a href="${b}us/${x.slug}/">${x.name}</a>`).join('')}</p>` }));

  add({ path: 'us/industries/', updated: us.asOf, trail: [['us/', 'US IPOs']], title: 'US IPOs by industry 2026: AI, biotech, energy and more', description: 'US IPOs of 2026 grouped by industry: AI, biotech, space, energy, banks and more, with how many are above their offer price in each.',
    body: (b) => `<h1>By industry</h1><p class="lead">The same year looks very different depending on what the company does.</p>${tiles(us, b)}
<h2>How each has done</h2>${h.table(['Industry', 'Companies', 'Above offer', 'Below offer', 'Middle change'], [...us.groups].sort((x, y) => y.median - x.median).map((g) => [`<a href="${b}us/${g.slug}/">${g.name}</a>`, g.count, g.above, g.below, chg(g.median)]))}<p>With only a few companies in some groups, one share can move the middle a lot.</p>${asOf(us)}` });

  const rest = us.raw.pipeline.filter((x) => !wait.filed.some((y) => y.t === x.t) && !wait.withdrawn.some((y) => y.n.toLowerCase() === x.n.toLowerCase().replace(/ limited$/, '')) && !us.by[x.t]);
  add({ path: 'us/pipeline/', updated: wait.checked, trail: [['us/', 'US IPOs']], title: 'Upcoming US IPOs 2027: who has filed, and OpenAI', description: 'Upcoming US IPOs for 2027: companies that have filed, what they do and how far they have got. Plus what is known about OpenAI, Databricks and Stripe.',
    body: (b) => `<h1>Waiting to list in the US</h1><p class="lead">These companies have filed papers with the SEC. A filing is a plan, not a date. Some wait for months and some give up.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>What it does</th><th>First filed</th><th>Where it has got to</th></tr></thead><tbody>${wait.filed.map((x) => `<tr><th scope="row">${x.slug ? `<a href="${b}ipo/${x.slug}/">${esc(x.n)}</a>` : esc(x.n)}<small>${esc(x.t)}, ${us.group[x.g].name}</small></th><td data-l="What it does">${esc(x.what)}</td><td class="nw" data-l="First filed">${fmt(x.filed)}</td><td data-l="Where it has got to">${esc(x.state)}</td></tr>`).join('')}</tbody></table></div>
<h2>The ones people ask about</h2><dl class="points">${wait.talked.map((x) => `<div><dt>${esc(x.n)}</dt><dd>${esc(x.what)}</dd></div>`).join('')}</dl><p>If someone offers you shares of these before a listing, be careful. Most such offers are not from the company, and some are frauds.</p>
<h2>Changed their minds</h2>${wait.withdrawn.map((x) => `<p><b>${esc(x.n)}.</b> ${esc(x.what)}</p>`).join('')}
<h2>Smaller filings since July</h2><p>Many of these are very small companies from outside the US, selling shares at $4 to $8. This kind of listing has often swung wildly after its first day.</p><details><summary>Show ${rest.length} smaller filings</summary>${h.table(['Company', 'Filed', 'Price range'], rest.map((x) => [`${esc(x.n)}<small>${esc(x.t)}</small>`, fmt(x.filed), esc((x.range || 'Not set').replace(/ - /, ' to '))]))}</details>
<p><small>Checked ${fmt(wait.checked, 'year')}. Sources: ${wait.sources.map((x) => `<a href="${x.url}" rel="nofollow noopener">${x.name}</a>`).join(', ')}</small></p>` });

  const row = (u, b) => `<tr><td class="nw" data-l="Date">${fmt(u.date, 'dow')}${u.date > '2027' ? ' 2027' : ''}</td><th scope="row">${link(u.r, b)}<small>${esc(u.r.line)}</small></th><td data-l="Shares">${u.shares ? `${L.num(u.shares / 1e6, 1)} million` : esc(u.text)}</td><td class="n" data-l="Part of the company">${u.part ? `${L.num(u.part, u.part < 1 ? 1 : 0)}%` : 'Not worked out'}</td><td class="n" data-l="Against offer">${u.r.ret == null ? 'See page' : chg(u.r.ret)}</td></tr>`;
  const locks = (l, b) => `<div class="scroll"><table class="stack lk"><thead><tr><th>Date</th><th>Company</th><th>Shares</th><th class="n">Part of the company</th><th class="n">Against offer</th></tr></thead><tbody>${l.map((u) => row(u, b)).join('')}</tbody></table></div>`;
  add({ path: 'us/lockups/', updated: us.asOf, trail: [['us/', 'US IPOs']], crumb: 'Lock-ups', title: 'IPO lock-up expiration calendar 2027: US dates and shares', description: 'IPO lock-up expiration calendar for US listings: the date insiders can sell, how many shares, and what part of the company they are.',
    body: (b) => `<h1>IPO lock-up expiration calendar</h1><p class="lead">Staff and early investors usually agree not to sell for about six months. These are the days when that ends.</p><p>Two companies release shares in many steps: ${Object.keys(us.steps).filter((t) => us.by[t]).map((t) => `<a href="${b}us/lockups/${us.by[t].slug}/">${esc(us.by[t].n)} lock-up schedule</a>`).join(' and ')}.</p>${locks(us.unlocks.filter((u) => u.date >= now.day), b)}
<p>A share does not always fall on the day. The date is public months before. What it changes is how many shares could be sold. <a href="${b}guides/us-lock-ups/">How lock-ups work</a></p>
<h2>Ended in the last few weeks</h2>${locks(us.unlocks.filter((u) => u.date < now.day).reverse(), b)}
<p><small>Dates and share counts from <a href="https://stockanalysis.com/ipos/lockups/" rel="nofollow noopener">Stock Analysis</a>, which reads the SEC filings. The part of the company is our sum and is rounded. Banks can release shares earlier than planned.</small></p>` });

  Object.keys(us.steps).filter((t) => us.by[t]).forEach((t) => P.push(require('./lockup-page.js')(t, us.steps[t], us, now, us.stepsChecked)));
  us.list.forEach((r) => P.push(usPage(r, r.ipo && co[r.ipo.slug], us, data, now)));
  return P;
};

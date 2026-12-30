'use strict';
/* A page for each company that has filed with the SEC and not listed yet.
   Larger ones have our own view of the filing (data/us-filings.json). The rest get a short page from the figures we hold, kept out of Google. */
const L = require('./lib.js'), X = require('./us-extra.js'), S = require('./seo.js'), U = require('./us.js');
const { esc, fmt } = L, READ = require('../data/us-filings.json').read;
const card = (id, h, s) => `<section class="card" id="${id}"><h2>${h}</h2>${s}</section>`;
const points = (l) => `<dl class="points">${l.map(([h, t]) => `<div><dt>${esc(h)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>`;

/* what the figures alone show, for the short pages */
function figures(x, lo, hi) {
  const f = x.fin || {}, m = (v) => X.cash(v, f.cur), out = [], raise = lo && x.shares ? x.shares * (lo + hi) / 2 / 1e6 : null;
  if (raise) out.push(['How much it could raise', `About ${U.usd(raise)}, if it sells ${L.num(x.shares / 1e6, 1)} million shares at ${lo === hi ? `$${lo}` : 'the middle of its range'}. That is before costs.`]);
  if (!f.sales) out.push(['No sales', 'We have no sales figure for it. A company at this stage lives on the money it raises.']);
  else if (f.net > 0) out.push(['It makes a profit', `It kept about ${L.num(f.net / f.sales * 100, 0)} of every 100 it took in.`]);
  else if (f.net < 0) out.push(['It makes a loss', -f.net > f.sales ? 'It lost more than it sold.' : `It lost ${m(-f.net)} on sales of ${m(f.sales)}.`]);
  if (x.staff) out.push(['Size', `${x.staff.toLocaleString('en-US')} ${x.staff === 1 ? 'person works' : 'people work'} there.`]);
  if (raise && raise < 25) out.push(['A very small sale', 'When few shares trade, a handful of buyers or sellers can move the price a long way.']);
  return out;
}

module.exports = function filingPage(x, us, wait) {
  const f = x.view, g = us.group[x.g], fin = x.fin, news = (us.notes[x.t] || []).slice(0, 4), has = x.range && /\d/.test(x.range);
  const [lo, hi = lo] = has ? x.range.match(/[\d.]+/g).map(Number) : [], range = has ? (lo === hi ? `$${lo}` : `$${lo} to $${hi}`) : null;
  const docs = f ? f.docs : x.paper ? [['The filing', null, x.paper]] : [], others = us.filed.filter((o) => o !== x && o.big && o.g === x.g).slice(0, 4);
  const stats = [['Price range', range || 'Not set'], ['Filed', fmt(x.filed, 'year')], ['Sales', fin && fin.sales ? X.cash(fin.sales, fin.cur) : 'None given'], ['Profit or loss', fin && fin.net != null ? X.cash(fin.net, fin.cur) : 'Not given']];
  const plan = '<p>A filing is a plan. Companies can change the terms, wait or withdraw.</p>';
  return {
    path: `ipo/${x.slug}/`, thin: !f, nav: 'us', kind: 'Article', updated: [f ? READ : wait.checked, (news[0] || {}).d || ''].sort().pop(), about: [x.n, x.t], crumb: x.n, trail: [['us/pipeline/', 'Upcoming US IPOs']],
    title: S.title(`${x.n} IPO: SEC filing explained in plain words`, `${x.n} IPO: the SEC filing explained`, `${x.n} IPO: filing explained`, `${x.n} IPO`),
    description: S.desc(`${x.n} IPO (${x.t}): what its SEC filing says about the business, the money and the risks, in plain words.`, range ? `Price range ${range}.` : 'No price yet.'),
    body: (b) => `<div class="co"><p class="crumb"><a href="${b}us/pipeline/">Upcoming US IPOs</a>${g ? ` <span>/</span> <a href="${b}us/${g.slug}/">${g.name}</a>` : ''}</p>
<header class="quote"><div><h1>${esc(x.n)} IPO</h1><p>${esc(x.t)}, not listed yet${x.from ? `. From ${esc(x.from)}` : ''}</p></div></header>
<p class="oneline">${esc(f ? f.short : `${x.what || x.line}`.replace(/\.?$/, '.'))}</p>
<dl class="stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${fin && fin.year ? `<p><small>Sales and profit are for its ${esc(fin.year)} financial year.</small></p>` : ''}
${f ? card('money', 'Where the money goes', `<p>${esc(f.money)}</p>`) + card('notice', 'What stands out in the filing', points(f.points)) + card('open', 'Not known yet', `<p>${esc(f.blank)}</p>${/raise/.test(x.state || '') ? `<p>${esc(x.state)}.</p>` : ''}${plan}`)
    : card('notice', 'What the figures show', points(figures(x, lo, hi)) + plan)}
${news.length ? card('news', 'News', X.feed(news, null, b)) : ''}
${card('filing', 'Read the filing', `${docs.length ? `<ul>${docs.map(([n, d, u]) => `<li>${X.ext(u, `${n}${d ? `, ${fmt(d, 'year')}` : f ? ', newer version, date not shown' : ' on the SEC website'}`)}</li>`).join('')}</ul>` : ''}<p><a href="${b}guides/reading-an-s-1/">How to read a filing</a></p><p><a href="${b}guides/sec-filings-explained/">What the form names mean</a></p><p><small>${f ? `This is our own short view, written on ${fmt(READ, 'year')}. A filing runs to hundreds of pages. We worked from search extracts of it, not from every page, and a newer version may say something else.` : 'We have not written a full view of this filing. The figures come from our list of companies that have filed.'} Facts only, not advice to buy or sell.</small></p>`)}
${others.length ? card('others', 'Also waiting to list', `<ul class="peers">${others.map((o) => `<li><a href="${b}ipo/${o.slug}/">${esc(o.n)}<small>${esc(o.view ? o.view.short.split('. ')[0].replace(/\.?$/, '.') : o.line || (o.what || '').split('. ')[0])}</small></a></li>`).join('')}</ul>`) : ''}</div>`
  };
};

'use strict';
/* News, quarterly results and companies that have filed. Data: us-news.json, us-industry.json, us.json. */
const L = require('./lib.js'), U = require('./us.js');
const { esc, fmt } = L;
const OTHER = 'Other services';
const cash = (v, cur) => (v == null ? null : v === 0 ? 'Close to zero' : (v < 0 ? '−' : '') + (cur === 'USD' || !cur ? U.usd(Math.abs(v)) : `${L.num(Math.abs(v) / U.unit(Math.abs(v))[0], 1)} ${U.unit(Math.abs(v))[1]} ${U.CUR[cur] || cur}`));
const mon = (d) => fmt(d, 'year').replace(/^\d+ /, '');
const ext = (url, t) => `<a href="${esc(url)}" rel="nofollow noopener">${esc(t)}</a>`;

/* The latest quarter against the same one a year before */
function latest(q) {
  if (!q || !q.to.length) return null;
  const [p, y] = q.name[0].split(' '), k = q.name.indexOf(`${p} ${y - 1}`), s = q.sales && q.sales[0], o = k > 0 && q.sales ? q.sales[k] : null, half = /^H/.test(p);
  return { to: q.to[0], half, sales: s || null, before: o || null, grow: s && o > 0 ? (s / o - 1) * 100 : null, net: q.net ? q.net[0] : null, was: k > 0 && q.net ? q.net[k] : null, cur: q.cur };
}
const growth = (x) => (x.grow == null ? '' : x.grow > 500 ? `up from ${cash(x.before, x.cur)}` : L.pct(x.grow));
const reported = (n, to) => { const r = ((n || {}).reports || []).filter((x) => x.d >= to); return r.find((x) => x.kind !== 'Earnings release') || r[0] || null; };

function quarterly(r, us) {
  const q = r.q, x = latest(q), reports = (us.news[r.t] || {}).reports || [];
  if (!x && !reports.length) return `<section id="quarters"><h2>Quarterly reports</h2><p>None that we can show yet. A company usually sends its first one to the regulator within a few months of listing.</p>${r.cik ? `<p>${ext(sec(r.cik), 'Check its filings on SEC EDGAR')}</p>` : ''}</section>`;
  const n = x ? Math.min(5, q.to.length) : 0, cells = (v) => Array.from({ length: n }, (_, k) => (v && v[k] != null ? cash(v[k], q.cur) : ''));
  const say = !x ? '' : `<p>In the ${x.half ? 'six' : 'three'} months to ${mon(x.to)}, ${x.sales ? `sales were <b>${cash(x.sales, x.cur)}</b>${x.grow == null ? '' : x.grow > 500 ? `, up from ${cash(x.before, x.cur)} a year earlier` : `, ${Math.abs(x.grow).toFixed(0)}% ${x.grow < 0 ? 'less' : 'more'} than a year earlier`}` : 'it reported no sales'}.${x.net == null ? '' : ` It ${x.net < 0 ? 'lost' : 'made a profit of'} <b>${cash(Math.abs(x.net), x.cur)}</b>.`}</p>`;
  return `<section id="quarters"><h2>Quarterly reports</h2>${say}${x ? `<div class="scroll"><table class="stack"><thead><tr><th>Period</th><th class="n">Sales</th><th class="n">Net profit or loss</th></tr></thead><tbody>${Array.from({ length: n }, (_, k) => `<tr><th scope="row">${/^H/.test(q.name[k]) ? 'Six' : 'Three'} months to ${mon(q.to[k])}</th><td class="n" data-l="Sales">${cells(q.sales)[k] || 'None'}</td><td class="n" data-l="Net profit or loss">${cells(q.net)[k] || 'Not given'}</td></tr>`).join('')}</tbody></table></div>${gap(q, n) ? '<p><small>A period is missing where our source does not list it.</small></p>' : ''}` : ''}
${reports.length ? `<h3>Read the reports</h3><ul class="feed">${reports.map((p) => `<li>${ext(p.url, `${p.kind}, ${p.period}`)}<small>${fmt(p.d, 'year')}</small></li>`).join('')}</ul>` : ''}${r.due ? `<p>Next results are expected about ${fmt(r.due, 'year')}. The company can change that date.</p>` : ''}${r.cik ? `<p>${ext(sec(r.cik), 'All its filings on SEC EDGAR')}, the US regulator's website.</p>` : ''}</section>`;
}
const gap = (q, n) => q.to.slice(0, n - 1).some((d, k) => (new Date(d) - new Date(q.to[k + 1])) / 864e5 > (/^H/.test(q.name[k]) ? 200 : 100));
const sec = (cik) => `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=&dateb=&owner=include&count=40`;

const feed = (items, name) => `<ul class="feed">${items.map((x) => `<li>${name ? name(x) : ''}${ext(x.url, x.title)}<small>${esc(x.src)}, ${fmt(x.d, 'year')}</small></li>`).join('')}</ul>`;
function companyNews(t, us) {
  const n = (us.news[t] || {}).news || [];
  return `<section id="news"><h2>Latest news</h2>${n.length ? `${feed(n.slice(0, 5))}<p><small>Headlines belong to the sites they link to. We leave out share tips and price targets.</small></p>` : '<p>No news we can show from the last twelve months.</p>'}</section>`;
}
/* Newest headlines, one for each company, so that no single company fills the list */
function headlines(us, rows, n, each = 1) {
  const all = rows.flatMap((r) => ((us.news[r.t] || {}).news || []).slice(0, each).map((x) => ({ ...x, r })));
  return all.sort((a, b) => b.d.localeCompare(a.d)).slice(0, n);
}
const tag = (b) => (x) => `<span>${x.r.slug ? `<a href="${b}ipo/${x.r.slug}/">${esc(x.r.n)}</a>` : esc(x.r.n)}</span>`;
const industry = (us, g) => us.industry.filter((x) => !g || x.g === g).sort((a, b) => b.d.localeCompare(a.d));
const item = (x) => `<p><b>${esc(x.title)}.</b> ${esc(x.text)} <small>${ext(x.url, x.src)}, ${fmt(x.d, 'year')}</small></p>`;

/* Results table */
const resultRows = (us, rows) => rows.map((r) => ({ r, x: latest(r.q), p: r.q && reported(us.news[r.t], r.q.to[0]) })).filter((o) => o.x).map((o) => ({ ...o, d: o.p ? o.p.d : null })).sort((a, b) => (b.d || b.x.to).localeCompare(a.d || a.x.to));
const results = (l, b) => `<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>Period to</th><th class="n">Sales</th><th class="n">Against a year before</th><th class="n">Net profit or loss</th><th>Report</th></tr></thead><tbody>${l.map(({ r, x, p }) => `<tr><th scope="row"><a href="${b}ipo/${r.slug}/#quarters">${esc(r.n)}</a><small>${esc(r.line)}</small></th><td class="nw" data-l="Period to">${mon(x.to)}${x.half ? '<small>Six months</small>' : ''}</td><td class="n" data-l="Sales">${cash(x.sales, x.cur) || 'None'}</td><td class="n" data-l="Against a year before">${growth(x) || 'No comparison'}</td><td class="n" data-l="Net profit or loss">${cash(x.net, x.cur) || 'Not given'}</td><td class="nw" data-l="Report">${p ? ext(p.url, fmt(p.d)) : `<a href="${b}ipo/${r.slug}/#quarters">See page</a>`}</td></tr>`).join('')}</tbody></table></div>`;

/* Companies that have filed and not listed */
const range = (x) => (x.range ? esc(x.range.replace(/\.00/g, '').replace(/ - /, ' to ')) : 'Not set');
const gname = (us, g) => (us.group[g] ? us.group[g].name : OTHER);
const filed = (us, l, b) => `<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>What it does</th><th>Filed</th><th>Price range</th><th class="n">Sales, last year</th><th class="n">Net profit or loss</th></tr></thead><tbody>${l.map((x) => `<tr id="f-${x.t.toLowerCase()}"><th scope="row">${x.slug ? `<a href="${b}ipo/${x.slug}/">${esc(x.n)}</a>` : esc(x.n)}<small>${esc(x.t)}${x.from ? `, ${esc(x.from)}` : ''}</small></th><td class="wide" data-l="What it does">${esc(x.what || x.line + '.')}${x.state ? ` ${esc(x.state)}.` : ''}${x.paper ? ` ${ext(x.paper, 'Read the filing')}` : ''}</td><td class="nw" data-l="Filed">${fmt(x.filed, 'year')}</td><td class="nw" data-l="Price range">${range(x)}</td><td class="n" data-l="Sales, last year">${x.fin && x.fin.sales ? cash(x.fin.sales, x.fin.cur) : 'None given'}</td><td class="n" data-l="Net profit or loss">${x.fin && x.fin.net != null ? cash(x.fin.net, x.fin.cur) : 'Not given'}</td></tr>`).join('')}</tbody></table></div>`;
module.exports = { cash, latest, quarterly, companyNews, headlines, feed, tag, industry, item, resultRows, results, filed, gname, OTHER, ext };

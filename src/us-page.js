'use strict';
/* One page for each company that has listed in the US this year. */
const L = require('./lib.js');
const U = require('./us.js');
const S0 = require('./seo.js');
const W = require('./words.js');
const X = require('./us-extra.js');
const ipoPage = require('./ipo-page.js');
const { bars, table, paras, notes, accounts } = ipoPage;
const { esc, fmt, pct } = L;
const usd = (n) => '$' + Number(n).toFixed(2);
const mon = (d) => fmt(d, 'year').replace(/^\d+ /, '').replace(' 20', ' ');
const a100 = (n) => '$' + L.num(Math.round(n), 0);

function money(r) {
  const f = r.fin;
  if (!f || !(f.net || f.sales)) return '';
  const lt = f.latest && f.latest.net != null && f.latest.to.slice(0, 7) > `${f.years[f.years.length - 1]}-12` ? f.latest : null;
  const lab = [...f.years, ...(lt ? ['To ' + mon(lt.to)] : [])], fill = (v, k) => (v || lt && lt[k] != null ? [...(v || f.years.map(() => 0)).map((x) => x || 0), ...(lt ? [lt[k] || 0] : [])] : null);
  const sales = fill(f.sales, 'sales'), net = fill(f.net, 'net'), op = fill(f.op, 'op');
  const [div, word] = U.unit(Math.max(...[...(sales || []), ...(net || [])].map(Math.abs))), sc = (v) => v.map((x) => x / div), cur = f.cur === 'USD' ? `$ ${word}` : `${word} ${U.CUR[f.cur] || f.cur}`;
  const ax = { periods: lab }, sold = sales && sales.some((x) => x);
  const n = (v) => L.num(v, Math.abs(v) >= 100 ? 0 : 1).replace('-', '−'), one = (v) => (f.cur === 'USD' ? U.usd(v) : `${L.num(v / U.unit(v)[0], 1)} ${U.unit(v)[1]} ${U.CUR[f.cur]}`);
  const last = net ? net[net.length - 1] : null, sl = sold ? sales[sales.length - 1] : null, out = [];
  if (last != null && !(r.numbers || []).length) {
    out.push(!sold ? `It has no sales yet. It lost ${one(Math.abs(last))} in ${lt ? `the twelve months to ${fmt(lt.to).replace(/^\d+ /, '')} ${lt.to.slice(0, 4)}` : f.years[f.years.length - 1]}.`
      : `${lt ? `In the twelve months to ${fmt(lt.to, 'year').replace(/^\d+ /, '')}` : `In the financial year ${f.years[f.years.length - 1]}`}, it sold ${one(sl)} and ${last < 0 ? 'lost' : 'made a profit of'} ${one(Math.abs(last))}.`);
  }
  const before = lt && lt.to < r.date, burn = f.fcf < 0 && f.cash && last < 0 && Math.abs(last) > (sl || 0) * 0.3 ? f.cash / -f.fcf : 0;
  if (before) out.push('These figures were counted before the IPO, so the cash it raised is not in them.');
  else if (burn) out.push(`It held ${one(f.cash)} at the last count and used up ${one(-f.fcf)} over a year. At that pace the cash would last ${burn < 1 ? 'less than a year' : burn > 10 ? 'more than ten years' : `about ${burn < 1.75 ? `${Math.round(burn * 12)} months` : `${L.num(burn, 1)} years`}`}.${r.g === 'bio' ? ' Later trials usually cost more.' : ''}`);
  else if (f.debt > 100 && f.cur === 'USD' && !r.numbers) out.push(`Its debt, counting leases, was ${one(f.debt)} at the last count, against ${one(f.cash || 0)} of cash.`);
  const rows = [sold && ['Sales', ...sales.map((v) => n(v / div))], op && op.some((x) => x) && ['Operating profit or loss', ...op.map((v) => n(v / div))], net && ['Net profit or loss', ...net.map((v) => n(v / div))]].filter(Boolean);
  return `<div class="charts">${sold ? bars('Sales', sc(sales), ax, 'c1') : ''}${net ? bars(net.every((x) => x <= 0) ? 'Yearly loss' : 'Net profit or loss', sc(net), ax, 'c2') : ''}</div><p><small>In ${cur}. Each column is a full year${lt ? '; the last one is the latest twelve months, so it overlaps the year before it' : ''}.</small></p>
${paras(r.numbers)}${paras(out)}<details><summary>All the figures</summary>${table([cur, ...lab], rows)}</details>`;
}

function path(r, base) {
  const first = r.first || (r.ipo && r.ipo.listPrice), pts = [!r.unusual && ['Offer', r.offer], first && ['First trade', first], r.day1 && ['Day 1 close', r.day1], r.hi && ['Highest', r.hi], r.lo && ['Lowest', r.lo], ['Latest', r.last]].filter(Boolean);
  const start = r.unusual ? first : r.offer, s = `<b>${a100(1000 * r.last / start)}</b>`;
  return `<section id="price"><h2>What the share has done</h2>${r.unusual ? `<p>${esc(r.unusual)}</p>` : ''}
<div class="path">${pts.map(([n, v]) => `<div class="${n === 'Latest' ? 'last' : n === 'Offer' ? 'off' : ''}"><span>${n}</span><i style="width:${(v / Math.max(...pts.map((p) => p[1])) * 100).toFixed(1)}%"></i><b>${usd(v)}</b></div>`).join('')}</div>
<p>$1,000 put in at the ${r.unusual ? 'first trade' : 'offer price'} was worth ${s} on ${fmt(r.asOf)}.${r.day1 ? ` Bought at the first day's close, it would be <b>${a100(1000 * r.last / r.day1)}</b>.` : ''} ${!r.unusual && (first || r.day1) ? `Few people in India can buy at the offer price. <a href="${base}guides/us-first-day/">Why that matters</a>` : ''}</p>
<p><small>${r.hi ? 'Highest and lowest are the extremes since listing. ' : ''}Prices are closing prices for ${fmt(r.asOf, 'year')}, not live.</small></p></section>`;
}

function locks(r, us, now, base) {
  const l = us.unlocks.filter((u) => u.t === r.t);
  if (!l.length) return '';
  return `<section id="lockup"><h2>When insiders can sell</h2><p>Staff and early investors agreed not to sell for a while. That promise ends on the dates below.</p>${table(['Date', 'Shares', 'Part of the company'], l.map((u) => [`${fmt(u.date, 'year')}<small>${u.date < now.day ? 'Passed' : 'Still to come'}${u.url ? `, <a href="${esc(u.url)}" rel="nofollow noopener">SEC filing</a>` : ''}</small>`, u.shares ? L.num(u.shares / 1e6, 1) + ' million' : esc(u.text), u.part ? `about ${L.num(u.part, u.part < 1 ? 1 : 0)}%` : 'Not worked out']), 'stack')}
<p>They may sell from then. It does not mean they will. ${us.steps[r.t] ? `<a href="${base}us/lockups/${r.slug}/">The full ${esc(r.n)} lock-up schedule</a>. ` : ''}<a href="${base}guides/us-lock-ups/">How lock-ups work</a></p></section>`;
}

module.exports = function usPage(r, c, us, data, now) {
  const g = us.group[r.g], i = r.ipo, title = r.n, peers = g.list.filter((x) => x !== r).sort((a, b) => (b.mc || 0) - (a.mc || 0)).slice(0, 6);
  const first = r.first || (i && i.listPrice), acc = c && c.accounts ? accounts(c, true) : c && c.numbers ? paras(c.numbers) : money(r), watch = (c && c.watch) || r.watch, what = (c && c.what) || r.what;
  const facts = [['Latest price', `${usd(r.last)} (${fmt(r.asOf)})`], ['Change since the offer', r.ret == null ? null : pct(r.ret)], ['Value of the whole company', U.usd(r.mc)], ['Raised in the IPO', r.raised ? U.usd(r.raised) + (r.raisedNote ? `, ${r.raisedNote}` : '') : null], ['Exchange', r.ex || (i && i.exchange)], ['Ticker', r.t], ['Industry', g.name], ['Staff', r.staff ? L.num(r.staff) : null], ['Legal name', r.legal === r.n ? null : r.legal]];
  const src = [...(i ? L.sources(i, c) : []), ...(r.source ? [r.source] : []), { name: 'Stock Analysis', url: `https://stockanalysis.com/stocks/${r.t.toLowerCase()}/` }];
  return {
    path: `ipo/${r.slug}/`, nav: 'us', kind: 'Article', updated: us.asOf, about: [r.legal, `${(r.ex || (i && i.exchange) || '').toUpperCase()}:${r.t}`], crumb: title, trail: [[`us/${g.slug}/`, g.name]],
    title: S0.title(...(us.unlocks.some((u) => u.t === r.t && u.date >= now.day) ? [`${title} (${r.t}) IPO: share price, lock-up date and accounts`, `${title} (${r.t}) IPO: share price and lock-up date`] : []), `${title} (${r.t}) IPO: share price, sales and business`, `${title} (${r.t}) IPO: share price`, `${title} (${r.t}) IPO`),
    description: S0.desc(`${title} IPO: ${r.unusual ? '' : `offer price ${usd(r.offer)}, `}trading since ${fmt(r.date, 'year')}, last price ${usd(r.last)}.`, `${r.line}.`, us.unlocks.some((u) => u.t === r.t) ? 'With accounts and lock-up dates.' : 'With accounts and SEC filings.'),
    body: (base) => {
      const S = [
        ['business', 'The business', `<section id="business"><h2>What it does</h2>${paras(what)}</section>`],
        ['price', 'Share price', path(r, base)],
        ['news', 'News', X.companyNews(r.t, us)],
        ['quarters', 'Quarterly reports', X.quarterly(r, us)],
        ['accounts', 'Yearly accounts', acc ? `<section id="accounts"><h2>What the yearly accounts show</h2>${acc}</section>` : ''],
        ['notice', 'Points to notice', watch && watch.length ? `<section id="notice"><h2>Points to notice</h2><dl class="points">${watch.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>` : ''],
        ['lockup', 'Lock-up', locks(r, us, now, base)],
        ['peers', 'Same industry', `<section id="peers"><h2>Others that listed this year</h2><p><a href="${base}us/${g.slug}/">${g.name}</a>: ${g.list.length} companies.</p>${table(['Company', 'Latest', 'Change since offer'], peers.map((x) => [`<a href="${base}ipo/${x.slug}/">${esc(x.n)}</a><small>${esc(x.line)}</small>`, usd(x.last), x.ret == null ? 'See page' : chg(x.ret)]))}</section>`]
      ].filter((s) => s[2]);
      return `<p class="crumb"><a href="${base}">US IPOs</a> <span>/</span> <a href="${base}us/${g.slug}/">${g.name}</a></p>
<h1>${esc(title)} IPO <span class="tick">${esc(r.t)}</span></h1><p class="lead">${esc(r.line)}.</p>
<p class="short">${r.unusual ? '' : `One share cost ${usd(r.offer)} in the IPO. `}On ${fmt(r.asOf, 'year')} it traded at ${usd(r.last)}${r.unusual || Math.abs(r.ret) < 0.05 ? '' : `, which is ${L.num(Math.abs(r.ret), 1)}% ${r.ret < 0 ? 'lower' : 'higher'}`}.</p>
<div class="doc"><aside><ol class="steps">${[['Started trading', fmt(r.date, 'year')], ...(r.unusual ? [] : [['Offer price', usd(r.offer)]]), ...(first ? [['First trade', usd(first)]] : [])].map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ol>
<dl class="side">${facts.filter((f) => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></aside>
<article>${W.box(['Offer price', 'First trade', 'Value of the whole company', 'Ticker', 'Exchange', 'Insider', 'Lock-in or lock-up'], base)}
<nav class="jump" aria-label="On this page">${S.map((s) => `<a href="#${s[0]}">${s[1]}</a>`).join('')}</nav>
${S.map((s) => s[2]).join('\n')}
${i && i.notes.length ? `<section><h2>Also worth knowing</h2><ul>${i.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
${notes(r.slug, true)}
<section><h2>Check it yourself</h2>${r.cik ? `<p><a href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&amp;CIK=${r.cik}&amp;type=424B4" rel="nofollow noopener">The final prospectus on SEC EDGAR</a> has the price, the risks and three years of accounts. <a href="${base}guides/reading-an-s-1/">How to read one</a></p>` : ''}
${i && i.check.length ? `<h3>Where sources disagree or fall short</h3><ul>${i.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p>Sources: ${src.map((x) => `<a href="${esc(x.url)}" rel="nofollow noopener">${esc(x.name)}</a>`).join(', ')}</p><p><small>${i ? '' : 'Prices and accounts come from one data site, so check them in the filing. '}Updated ${fmt(us.asOf, 'year')}.</small></p></section>
</article></div>`;
    }
  };
};
const chg = (v) => `<b class="${v < 0 ? 'dn' : 'up'}">${pct(v)}</b>`;
module.exports.chg = chg; module.exports.usd = usd;

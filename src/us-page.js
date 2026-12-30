'use strict';
/* One page for each company that has listed in the US this year. */
const L = require('./lib.js');
const U = require('./us.js');
const S0 = require('./seo.js');
const W = require('./words.js');
const X = require('./us-extra.js');
const ipoPage = require('./ipo-page.js');
const V = require('./live.js');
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

function locks(r, us, now, base) {
  const l = us.unlocks.filter((u) => u.t === r.t);
  if (!l.length) return '';
  return `<p>Staff and early investors agreed not to sell for a while. That promise ends on the dates below.</p>${table(['Date', 'Shares', 'Part of the company'], l.map((u) => [`${fmt(u.date, 'year')}<small>${u.date < now.day ? 'Passed' : 'Still to come'}${u.url ? `, <a href="${esc(u.url)}" rel="nofollow noopener">SEC filing</a>` : ''}</small>`, u.shares ? L.num(u.shares / 1e6, 1) + ' million' : esc(u.text), u.part ? `about ${L.num(u.part, u.part < 1 ? 1 : 0)}%` : 'Not worked out']), 'stack')}
<p>They may sell from then. It does not mean they will. ${us.steps[r.t] ? `<a href="${base}us/lockups/${r.slug}/">The full ${esc(r.n)} lock-up schedule</a>. ` : ''}<a href="${base}guides/us-lock-ups/">How lock-ups work</a></p>`;
}

/* ---- the page: a price header and a column of small cards; anything longer is folded away ---- */
const big = (v, cur) => X.cash(v, cur);
const fold = (t, body, id) => (body ? `<details class="fold"${id ? ` id="${id}"` : ''}><summary>${t}</summary>${body}</details>` : '');
const count = (n) => (n >= 1e9 ? L.num(n / 1e9, 1) + ' billion' : n >= 1e6 ? L.num(n / 1e6, 1) + ' million' : n >= 1e3 ? L.num(n / 1e3, 0) + ',000' : String(n));

function chart(r, us) {
  const p = us.prices.by[r.t]; if (!p || p.c.length < 2) return '';
  const a = us.prices.days.indexOf(p.from), d = [], c = [];
  p.c.forEach((v, k) => { if (v) { d.push(us.prices.days[a + k]); c.push(v); } });
  const from = r.unusual ? c[0] : r.offer, s = L.spark(c, r.unusual ? null : r.offer), move = (c[c.length - 1] / from - 1) * 100;
  const tabs = [['1W', 7], ['1M', 1], ['3M', 3], ['6M', 6], ['Since IPO', 0]];
  return `<section class="card chartbox" id="price" data-chart='${JSON.stringify({ d, c, o: r.unusual ? null : r.offer, from })}'>
<p class="read-out" aria-live="polite"><b class="${move < 0 ? 'dn' : 'up'}">${pct(move)}</b> since ${r.unusual ? 'the first day' : 'the IPO price'}</p>
<div class="plot"><svg viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-label="Closing price from ${fmt(d[0], 'year')} to ${fmt(d[d.length - 1], 'year')}: lowest close ${usd(s.lo)}, highest close ${usd(s.hi)}, latest ${usd(c[c.length - 1])}"><path class="fill" d="${s.area}"/><path class="line" d="${s.line}"/><line class="base" x1="0" x2="600" y1="${s.base || 0}" y2="${s.base || 0}"${s.base == null ? ' visibility="hidden"' : ''}/></svg>${s.base == null ? '<span class="tag" hidden></span>' : `<span class="tag" style="top:${s.base / 2}%">IPO ${usd(r.offer)}</span>`}<i class="dot" hidden></i></div>
<div class="when"><span>${fmt(d[0], 'year')}</span><span>${fmt(d[d.length - 1], 'year')}</span></div>
<div class="pills" role="group" aria-label="Period" hidden>${tabs.map(([n, m]) => `<button type="button" data-m="${m}" aria-pressed="${!m}">${n}</button>`).join('')}</div></section>`;
}

/* sales and profit side by side, four or five periods */
function pair(lab, sales, net, cur) {
  const W0 = 340, H = 150, T = 14, all = [...sales, ...net].map((x) => x || 0), hi = Math.max(0, ...all), lo = Math.min(0, ...all), span = hi - lo || 1, y = (v) => T + (hi - v) / span * (H - T * 2), w = W0 / lab.length, b = Math.min(26, w * 0.3);
  const bar = (v, x, c) => (v ? `<rect class="${c}" x="${x.toFixed(1)}" y="${Math.min(y(v), y(0)).toFixed(1)}" width="${b.toFixed(1)}" height="${Math.max(1.5, Math.abs(y(v) - y(0))).toFixed(1)}" rx="2"/>` : '');
  return `<svg class="pair" viewBox="0 0 ${W0} ${H + 16}" role="img" aria-label="${lab.map((l, k) => `${l}: sales ${big(sales[k], cur) || 'none'}, ${big(net[k], cur) ? `profit or loss ${big(net[k], cur)}` : 'profit not given'}`).join('. ')}"><line class="axis" x1="0" x2="${W0}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}"/>${lab.map((l, k) => bar(sales[k], w * k + w / 2 - b - 1, 'c1') + bar(net[k], w * k + w / 2 + 1, 'c2') + `<text x="${(w * k + w / 2).toFixed(1)}" y="${H + 11}">${l}</text>`).join('')}</svg>`;
}
function pane(lab, sales, net, cur, note) {
  const n = lab.length - 1, row = (v) => [...v].reverse();
  return `${pair(lab, sales, net, cur)}<p class="key"><span><i class="k-bid"></i>Sales</span><span><i class="k-list"></i>Profit or loss</span></p>
<table class="mini"><thead><tr><th>${note[0]}</th><th class="n">Sales</th><th class="n">Profit or loss</th></tr></thead><tbody>${row(lab).map((l, k) => `<tr><th scope="row">${l}</th><td class="n">${big(sales[n - k], cur) || 'None'}</td><td class="n">${big(net[n - k], cur) || 'Not given'}</td></tr>`).join('')}</tbody></table>${note[1] ? `<p><small>${note[1]}</small></p>` : ''}`;
}
function financials(r, us, deep) {
  const q = r.q, f = r.fin, x = X.latest(q), rep = (us.news[r.t] || {}).reports || [], P = [];
  if (x && (q.sales || q.net)) {
    const n = Math.min(4, q.to.length), at = (v) => Array.from({ length: n }, (_, k) => (v ? v[k] : null)).reverse(), half = /^H/.test(q.name[0]);
    const say = x.sales && x.grow != null ? `Sales were ${x.grow > 500 ? `up from ${big(x.before, x.cur)}` : `${Math.abs(x.grow).toFixed(0)}% ${x.grow < 0 ? 'lower' : 'higher'} than`} a year before.` : '';
    P.push(['Quarterly', pane(q.to.slice(0, n).map(mon).reverse(), at(q.sales), at(q.net), q.cur, [half ? 'Six months to' : q.name.slice(0, n).some((t) => /^H/.test(t)) ? 'Period to' : 'Three months to', [say, X.gap(q, n) ? 'Our source leaves out a period here.' : ''].filter(Boolean).join(' ')])]);
  }
  if (f && (f.sales || f.net)) {
    const lt = f.latest && f.latest.net != null && f.latest.to.slice(0, 7) > `${f.years[f.years.length - 1]}-12` ? f.latest : null, nul = f.years.map(() => null);
    P.push(['Yearly', pane([...f.years, ...(lt ? ['12 months'] : [])], [...(f.sales || nul), ...(lt ? [lt.sales] : [])], [...(f.net || nul), ...(lt ? [lt.net] : [])], f.cur, ['Year', lt ? `"12 months" is the year to ${mon(lt.to)}. It overlaps ${f.years[f.years.length - 1]}.` : ''])]);
  }
  if (!P.length && !deep && !rep.length) return '';
  const id = r.t.toLowerCase(), latest = rep.find((k) => k.kind !== 'Earnings release') || rep[0];
  return `<section class="card fin" id="quarters"><h2>Sales and profit</h2>${P.map(([n], k) => `<input type="radio" name="fin-${id}" id="fin-${id}-${k}"${k ? '' : ' checked'}><label for="fin-${id}-${k}">${n}</label>`).join('')}${P.map((v, k) => `<div class="pane p${k}">${v[1]}</div>`).join('')}
${latest ? `<p>${X.ext(latest.url, `Read the latest report (${latest.period})`)}</p>` : P.length ? '' : '<p>No quarterly report that we can show yet.</p>'}
${fold('More about the accounts', deep + (rep.length > 1 ? `<h3>All reports</h3><ul class="feed">${rep.map((k) => `<li>${X.ext(k.url, `${k.kind}, ${k.period}`)}<small>${fmt(k.d, 'year')}</small></li>`).join('')}</ul>` : ''))}</section>`;
}
function events(r, us, now, base) {
  const coming = [...us.unlocks.filter((u) => u.t === r.t && u.date >= now.day).slice(0, 1).map((u) => [u.date, `Insiders may sell${u.shares ? ` ${L.num(u.shares / 1e6, 1)} million shares` : ''}${u.part ? `, about ${L.num(u.part, u.part < 1 ? 1 : 0)}% of the company` : ''}`]), ...(r.due && r.due >= now.day ? [[r.due, 'Next results expected']] : [])].sort((a, b) => a[0].localeCompare(b[0]));
  const n = us.notes[r.t] || [];
  return `<section class="card" id="news"><h2>News and dates</h2>${coming.length ? `<ul class="coming">${coming.map(([d, t]) => `<li><b>${fmt(d, 'year')}</b> ${t}</li>`).join('')}</ul>` : ''}${n.length ? X.feed(n.slice(0, 2), null, base) : '<p>No recent news.</p>'}${n.length > 2 ? fold('Older news', X.feed(n.slice(2), null, base)) : ''}${fold('When insiders can sell', locks(r, us, now, base), 'lockup')}</section>`;
}
function range(r) {
  if (!r.hi || !r.lo || r.hi <= r.lo) return '';
  const at = (v) => Math.max(0, Math.min(100, (v - r.lo) / (r.hi - r.lo) * 100)).toFixed(1);
  return `<section class="card"><h2>Price range since listing</h2><div class="rng"><i style="left:${at(r.last)}%"></i></div><div class="ends"><span>Lowest<b>${usd(r.lo)}</b></span><span>Highest<b>${usd(r.hi)}</b></span></div>
<p>${r.unusual ? esc(r.unusual) : `$1,000 of shares at the IPO price would now be worth <b>${a100(1000 * r.last / r.offer)}</b>.${r.day1 ? ` Bought at the end of the first day, <b>${a100(1000 * r.last / r.day1)}</b>.` : ''}`}</p></section>`;
}
function owners(r) {
  const o = r.own; if (!o || !o.inst || o.insider == null || o.inst + o.insider > 100) return '';
  const l = [['Funds and institutions', o.inst, 'k-bid'], ['Insiders', o.insider, 'k-list'], ['Everyone else', 100 - o.inst - o.insider, 'k-hold']];
  return `<section class="card"><h2>Who owns it</h2><div class="split">${l.map(([, v, k]) => `<i class="${k}" style="flex:${v.toFixed(2)}"></i>`).join('')}</div><ul class="own">${l.map(([n, v, k]) => `<li><i class="${k}"></i>${n}<b>${v.toFixed(1)}%</b></li>`).join('')}</ul><p><small>Insiders are directors, managers and some large owners. Everyone else is small investors, staff and early backers. Sites count these differently, so other apps may show other figures.</small></p></section>`;
}

/* words we wrote ourselves about this company. Under 60, the page is mostly figures: readers can open it, search engines are told to skip it */
const own = (r, c, us) => [r.what, r.watch, r.numbers, (us.notes[r.t] || []).map((e) => e.text), c].map((x) => (x ? JSON.stringify(x).replace(/["[\]{}:,]/g, ' ').split(/\s+/).filter(Boolean).length : 0)).reduce((a, b) => a + b, 0);

/* the question people type into a search engine, answered in a few plain sentences */
function answer(r, ex, first, tv) {
  const up = r.ret, legal = r.legal && r.legal !== r.n ? ` Its legal name is ${esc(r.legal).replace(/\.$/, '')}.` : '';
  return `<section class="card" id="ipo-date"><h2>When was the ${esc(r.n)} IPO?</h2><p>${esc(r.n)} began trading${ex ? ` on ${esc(ex)}` : ''} on <b>${fmt(r.date, 'year')}</b> under the ticker ${esc(r.t)}.${r.unusual ? '' : ` Buyers in the IPO paid <b>${usd(r.offer)}</b> a share.${first ? ` The first trade was at ${usd(first)}.` : ''}${r.day1 ? ` The first day ended at ${usd(r.day1)}.` : ''}${tv ? '' : ` The latest close, ${usd(r.last)} on ${fmt(r.asOf, 'year')}, is ${Math.abs(up) < 0.05 ? 'the same as' : `${Math.abs(up).toFixed(1)}% ${up < 0 ? 'below' : 'above'}`} the IPO price.`}`}${legal}</p></section>`;
}

module.exports = function usPage(r, c, us, data, now) {
  const g = us.group[r.g], i = r.ipo, title = r.n, peers = g.list.filter((x) => x !== r).sort((a, b) => (b.mc || 0) - (a.mc || 0)).slice(0, 4);
  const first = r.first || (i && i.listPrice), deep = c && c.accounts ? accounts(c, true) : c && c.numbers ? paras(c.numbers) : money(r), watch = (c && c.watch) || r.watch, what = (c && c.what) || r.what, ex = r.ex || (i && i.exchange);
  const facts = [['Started trading', fmt(r.date, 'year')], ['IPO price', r.unusual ? null : usd(r.offer)], ['First trade', first ? usd(first) : null], ['First day close', r.day1 ? usd(r.day1) : null], ['Raised in the IPO', r.raised ? U.usd(r.raised) + (r.raisedNote ? `, ${r.raisedNote}` : '') : null], ['Industry', g.name], ['Staff', r.staff ? L.num(r.staff) : null], ['Legal name', r.legal === r.n ? null : r.legal]];
  const src = [...(i ? L.sources(i, c) : []), ...(r.source ? [r.source] : []), { name: 'Stock Analysis', url: `https://stockanalysis.com/stocks/${r.t.toLowerCase()}/` }], day = r.chg == null || r.prev == null ? null : r.last - r.prev;
  const stats = us.tv ? [['IPO price', r.unusual ? null : usd(r.offer)], ['Listed', fmt(r.date, 'year')], ['First day close', r.day1 ? usd(r.day1) : null], ['Raised', r.raised ? U.usd(r.raised) : null]] : [['Company value', U.usd(r.mc)], ['IPO price', r.unusual ? null : usd(r.offer)], ['Shares traded', r.vol ? count(r.vol) : null], ['Listed', fmt(r.date, 'year')]];
  const shown = !us.tv || V.symbol(r);
  return {
    path: `ipo/${r.slug}/`, thin: own(r, c, us) < 60, nav: 'us', kind: 'Article', updated: [us.asOf, r.written || '', ((us.notes[r.t] || [])[0] || {}).d || ''].sort().pop(), about: [r.legal, `${(ex || '').toUpperCase()}:${r.t}`], crumb: title, trail: [[`us/${g.slug}/`, g.name]],
    title: S0.title(...(us.unlocks.some((u) => u.t === r.t && u.date >= now.day) ? [`${title} (${r.t}) IPO date, price and lock-up date`, `${title} (${r.t}) IPO date, price and lock-up`] : []), ...(shown ? [`${title} (${r.t}) IPO date, share price and accounts`, `${title} (${r.t}) IPO date and share price`] : [`${title} (${r.t}) IPO date, price and accounts`]), `${title} (${r.t}) IPO date and price`, `${title} (${r.t}) IPO`),
    description: S0.desc(`${title} IPO: ${r.unusual ? '' : `offer price ${usd(r.offer)}, `}trading since ${fmt(r.date, 'year')}${us.tv ? '' : `, last price ${usd(r.last)}`}.`, `${r.line}.`, us.unlocks.some((u) => u.t === r.t) ? 'With accounts and lock-up dates.' : 'With accounts and SEC filings.'),
    body: (base) => `<div class="co"><p class="crumb"><a href="${base}us/listed/">US IPOs</a> <span>/</span> <a href="${base}us/${g.slug}/">${g.name}</a></p>
<header class="quote"><div><h1>${esc(title)} IPO</h1><p>${esc(r.t)}${ex ? `, ${esc(ex)}` : ''}</p></div>${us.tv ? '' : `<div class="now-price"><b>${usd(r.last)}</b>${day == null ? '' : `<span class="${day < 0 ? 'dn' : 'up'}">${day < 0 ? '▼' : day > 0 ? '▲' : ''} ${usd(Math.abs(day))} (${Math.abs(r.chg).toFixed(2)}%)</span>`}<small>Close, ${fmt(r.asOf)}</small></div>`}</header>
<p class="oneline">${esc(r.line)}.</p>
${us.tv ? V.box(r, ex) : chart(r, us)}
<dl class="stats">${stats.filter((s) => s[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${us.tv ? V.value(r, base) : ''}
${answer(r, ex, first, us.tv)}
${events(r, us, now, base)}
${financials(r, us, deep || '')}
${us.tv ? '' : range(r)}
${watch && watch.length ? `<section class="card" id="notice"><h2>Points to notice</h2>${watch.map(([t, d]) => fold(esc(t), `<p>${esc(d)}</p>`)).join('')}</section>` : ''}
<section class="card" id="peers"><h2>Similar companies</h2><ul class="peers">${peers.map((x) => `<li><a href="${base}ipo/${x.slug}/">${esc(x.n)}<small>${esc(x.line)}</small></a><span>${us.tv ? `${x.unusual ? '' : usd(x.offer)}<small>${fmt(x.date, 'year')}</small>` : `${usd(x.last)}<small>${x.ret == null ? '' : chg(x.ret)}</small>`}</span></li>`).join('')}</ul><p><small>${us.tv ? 'IPO price and listing date.' : `Change is since each one's IPO price.`}</small> <a href="${base}us/${g.slug}/">All ${g.list.length} in ${g.name}</a></p></section>
${owners(r)}
<section class="card" id="business"><h2>About ${esc(title)}</h2><p>${esc(what[0])}</p>${fold('Read more', `${paras(what.slice(1))}<dl class="facts">${facts.filter((f) => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${i && i.notes.length ? `<h3>Also worth knowing</h3><ul>${i.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`)}</section>
<section class="card">${fold('Official filings and sources', `${r.cik ? `<p>${X.ext(X.sec(r.cik), 'All filings on SEC EDGAR')}, the US regulator's website. The prospectus is the one marked 424B4. <a href="${base}guides/reading-an-s-1/">How to read one</a></p>` : ''}${i && i.check.length ? `<h3>Where sources disagree or fall short</h3><ul>${i.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p>Sources: ${src.map((x) => X.ext(x.url, x.name)).join(', ')}</p>`)}${fold('My notes and checklist', notes(r.slug, true))}${W.box(['Offer price', 'First trade', 'Value of the whole company', 'Ticker', 'Exchange', 'Insider', 'Lock-in or lock-up'], base).replace('class="words"', 'class="fold"')}</section>
<p><small>${us.tv ? '' : `Closing prices for ${fmt(r.asOf, 'year')}, not live. `}Facts only, not advice to buy or sell.</small></p></div>`
  };
};
const chg = (v) => `<b class="${v < 0 ? 'dn' : 'up'}">${pct(v)}</b>`;
module.exports.chg = chg; module.exports.usd = usd;

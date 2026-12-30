'use strict';
/* The version of the US pages that shows prices through TradingView's own box.
   Switched on by "tradingview": true in site.config.json. It never prints a stored "price now",
   because that would go out of date next to the box. */
const L = require('./lib.js'), U = require('./us.js');
const { esc, fmt } = L;
const usd = (n) => '$' + Number(n).toFixed(2);
/* the exchanges TradingView lists for its free boxes. NYSE American is not one of them */
const EX = { Nasdaq: 'NASDAQ', NYSE: 'NYSE' };
const symbol = (r) => (EX[r.ex] ? `${EX[r.ex]}:${r.t}` : null);

function box(r, ex) {
  const s = symbol(r);
  if (!s) return `<section class="card" id="price"><h2>Share price</h2><p>We cannot show a price for ${esc(r.n)} here${ex ? `, because our price box does not cover ${esc(ex)}` : ''}. Search for the ticker ${esc(r.t)} on your broker's app or the exchange's website.</p></section>`;
  /* the credit line under the box is TradingView's own and must stay */
  return `<section class="card" id="price"><h2>Share price</h2><div class="tradingview-widget-container" data-tv="${s}" data-name="${esc(r.n)}"><div class="tradingview-widget-container__widget"><p>The price loads here from TradingView.</p></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/symbols/${s.replace(':', '-')}/" rel="noopener nofollow" target="_blank"><span class="blue-text">${esc(r.n)} stock price</span></a><span class="trademark">&nbsp;by TradingView</span></div></div><p><small>Prices are delayed. ${r.unusual ? esc(r.unusual) : `Buyers in the IPO paid ${usd(r.offer)}.`}</small></p></section>`;
}
/* market value and yearly profit from our table, always shown with their date. pe is null when it cannot be worked out */
function worth(r) {
  const f = r.fin, net = f && (f.latest && f.latest.net != null ? f.latest.net : (f.net || []).slice(-1)[0]);
  if (net == null) return { mc: r.mc, pe: null, why: 'No accounts yet' };
  if (net <= 0) return { mc: r.mc, pe: null, why: 'None, it lost money' };
  /* profit far above what the business itself earned: a P/E on it would mislead */
  const z = f.latest && f.latest.net != null ? f.latest.op : (f.op || []).slice(-1)[0];
  if (z != null && net > 2 * Math.max(z, 0)) return { mc: r.mc, pe: null, why: 'Skewed by unusual items' };
  return f.cur === 'USD' ? { mc: r.mc, pe: r.mc / net, why: '' } : { mc: r.mc, pe: null, why: 'See its page' };
}
const pe = (w) => (w.pe == null ? w.why : L.num(w.pe, w.pe < 100 ? 1 : 0));
const MEANING = (b) => `<details class="fold"><summary>What do these mean?</summary><p><b>Market cap</b> is the value of the whole company: the share price times all its shares.</p><p><b>P/E</b> is the market cap divided by a year of profit. A company that loses money has none.</p><p><b>P/B</b> is the market cap divided by book value, which is what the company owns minus what it owes. It is also written P/BV.</p><p>None of them says if a share is cheap by itself. Compare companies in the same line of work. <a href="${b}us/market-cap/">Compare recent IPOs</a></p></details>`;
function value(r, b) {
  const s = symbol(r), w = worth(r);
  if (!s) return `<section class="card" id="value"><h2>Market cap, P/E and P/B</h2><dl class="stats"><div><dt>Market cap</dt><dd>${U.usd(w.mc)}</dd></div><div><dt>P/E</dt><dd>${w.why === 'See its page' ? 'Not worked out' : pe(w)}</dd></div><div><dt>P/B</dt><dd>Not available</dd></div></dl><p><small>At the close on ${fmt(r.asOf, 'year')}. Daily figures are not available for this company.</small></p>${MEANING(b)}</section>`;
  return `<section class="card" id="value"><h2>Market cap, P/E and P/B</h2><div class="tradingview-widget-container" data-tv="${s}" data-kind="financials"><div class="tradingview-widget-container__widget"><p>The figures load here from TradingView.</p></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/symbols/${s.replace(':', '-')}/financials-overview/" rel="noopener nofollow" target="_blank"><span class="blue-text">${esc(r.n)} key figures</span></a><span class="trademark">&nbsp;by TradingView</span></div></div><p><small>Look under "Valuation". A dash means TradingView has no figure. Usually the company loses money, or has not yet published a full year of quarterly reports. If you scroll down inside the box, TradingView also lists an analyst price target. That is theirs. We do not give or support price targets.</small></p>${MEANING(b)}</section>`;
}
const lock = (r, us, now) => (us.unlocks.find((u) => u.t === r.t && u.date >= now.day) || {}).date;
function full(list, b, o) {
  const heads = [['Company', 'n'], ...(o.group ? [['Industry', 'g']] : []), ['Listed', 'd'], ['IPO price', 'o'], ['Next lock-up date', 'l']];
  return `<div class="scroll"><table class="stack us" data-sortable><thead><tr>${heads.map(([h, k]) => `<th${k === 'o' ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${list.map((r) => { const d = lock(r, o.us, o.now);
    return `<tr data-n="${esc(r.n.toLowerCase())}" data-s="${esc((r.n + ' ' + r.t + ' ' + r.line).toLowerCase())}" data-g="${r.g}" data-d="${r.date}" data-o="${r.unusual ? '' : r.offer}" data-l="${d || '9'}"><th scope="row"><a href="${b}ipo/${r.slug}/">${esc(r.n)}</a> <span class="tick">${esc(r.t)}</span><small>${esc(r.line)}</small></th>${o.group ? `<td data-l="Industry">${o.us.group[r.g].name}</td>` : ''}<td class="nw" data-l="Listed">${fmt(r.date)}</td><td class="n" data-l="IPO price">${r.unusual ? 'See page' : usd(r.offer)}</td><td class="nw" data-l="Next lock-up date">${d ? fmt(d, 'year') : 'None ahead'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
const note = '<p><small>Open a company to see its share price now. We leave out $10 offers, which are nearly all blank-cheque companies set up to buy another business.</small></p>';
const newest = (us, n) => [...us.list].sort((x, y) => y.date.localeCompare(x.date)).slice(0, n);
const largest = (us, n) => us.list.filter((r) => r.raised).sort((x, y) => y.raised - x.raised).slice(0, n);
module.exports = { worth, pe, value, symbol, box, full, note, newest, largest };

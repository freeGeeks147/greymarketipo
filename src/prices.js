'use strict';
/* Prices of a whole industry on one screen, in TradingView's free table, with our IPO price beside each name.
   The prices stay inside their box: we do not read, store or copy them. The sum at the bottom uses only what the reader types. */
const L = require('./lib.js'), V = require('./live.js');
const { esc } = L, short = (n) => '$' + (Number.isInteger(n) ? n : Number(n).toFixed(2));
const BOX = (attr) => `<div class="tradingview-widget-container tv-table"${attr}><div class="tradingview-widget-container__widget"><p>The prices load here from TradingView. They need JavaScript.</p></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank"><span class="blue-text">Track all markets on TradingView</span></a></div></div>`;
const label = (r) => [V.symbol(r), r.unusual ? r.n : `IPO ${short(r.offer)}: ${r.n}`];
/* one table for another page: the companies in the order given. Empty when none of them is covered. */
const table = (list, name) => {
  const l = list.filter(V.symbol);
  return l.length ? BOX(` data-live="${esc(JSON.stringify({ n: name, l: l.map(label) }))}" style="--h:${l.length * 36 + 120}px"`) + '<p><small><b>Value</b> is the latest price, a little delayed. <b>Change</b> is since the day before, not since the IPO.</small></p>' : '';
};
module.exports = (us) => {
  const all = [...us.list].sort((x, y) => x.n.localeCompare(y.n)), on = all.filter(V.symbol), off = all.filter((r) => !V.symbol(r)), sum = all.filter((r) => !r.unusual);
  const groups = us.groups.map((g) => ({ g, l: on.filter((r) => r.g === g.k) })).filter((x) => x.l.length);
  const board = groups.map(({ g, l }) => ({ k: g.k, n: g.name, l: l.map(label) }));
  const link = (r, b) => `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>`;
  return { path: 'us/prices/', nav: 'us', updated: us.newsChecked || us.asOf, trail: [], crumb: 'Prices now', title: 'New US IPO stock prices now, next to the IPO price', description: `Share prices of ${on.length} new US companies on one page, by industry, with the IPO price beside each name. Delayed prices from TradingView, free.`,
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a></p><h1>Prices now, next to the IPO price</h1><p class="lead">Choose an industry. Each row shows what buyers paid in the IPO, then the latest price.</p>
<div class="kinds" role="group" aria-label="Industry" data-board="${esc(JSON.stringify(board))}" hidden>${groups.map(({ g }, i) => `<button type="button" value="${g.k}" aria-pressed="${!i}">${g.name}</button>`).join('')}</div>
${BOX(' id="board"')}
<p><small><b>Value</b> is the latest price. <b>Change</b> is against the close of the day before, not against the IPO. A small D means delayed. On a phone, slide the table sideways for more.</small></p>
<h2>Company pages</h2>${groups.map(({ g, l }) => `<div data-names="${g.k}"><h3>${g.name}</h3><p>${l.map((r) => link(r, b)).join(', ')}</p></div>`).join('')}
<h2 id="sum">What would $100 in the IPO be now?</h2><p>Pick a company, then type the price you see in the table.</p>
<form class="panel" data-since hidden><label>Company<select id="si-c">${sum.map((r) => `<option value="${r.offer}">${esc(r.n)}, IPO ${short(r.offer)}</option>`).join('')}</select></label><label>Price now, in dollars<input id="si-p" type="number" min="0" step="any" inputmode="decimal"></label><label>Amount put in, in dollars<input id="si-a" type="number" min="1" step="any" inputmode="decimal" value="100"></label><p id="si-o" aria-live="polite">Type the price now to see the answer.</p></form>
<p>Most people could not buy at the IPO price. They bought later in the market, often for more. The sum leaves out charges, tax and currency changes.</p>
${off.length ? `<h2>Not in the table</h2><p>TradingView's free table does not cover these companies: ${off.map((r) => link(r, b)).join(', ')}. Look up their prices on your broker's app or the exchange's website.</p>` : ''}
<p><small>The prices belong to TradingView and its data suppliers. We show their table and cannot check or change it. The IPO prices are ours, from each company's final papers and news reports. A price after a share split is not comparable with the IPO price. Facts only, not advice to buy or sell.</small></p>` };
};
module.exports.table = table;

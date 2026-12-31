'use strict';
/* One page for each IPO. Text comes from data/companies.json, figures from data/ipos.json. */
const L = require('./lib.js');
const REG = require('./registrars.json');
const S0 = require('./seo.js');
const W = require('./words.js');
const { esc, fmt, inr, price, band, size } = L;

const CHECKLIST = [
  ['What does the company sell, and who are its biggest customers?', '"Our Business" and "Risk Factors"'],
  ['Does it collect cash, or only book profit?', 'Cash flow statement, operating activities'],
  ['Who is selling shares, and what did they pay for them?', '"Capital Structure" and "Basis for Offer Price"'],
  ['How does the price compare with listed companies in the same business?', '"Basis for Offer Price"'],
  ['Are there court cases against the company or its promoters?', '"Outstanding Litigation"'],
  ['What would make me sell, and what loss can I accept?', 'Your own answer. Write it down before you apply']
];
const short = (n) => (Math.abs(n) >= 1000 ? L.num(n, 0) : Math.abs(n) >= 100 ? L.num(n, 0) : L.num(n, 1));

/* Small column chart: one measure, one colour, value on every column. Handles losses. */
function bars(title, values, a, cls) {
  const W = 260, H = 150, top = 20, foot = 22, max = Math.max(0, ...values), min = Math.min(0, ...values), room = H - top - foot - (min < 0 ? 14 : 0);
  const y = (v) => top + (max - v) / ((max - min) || 1) * room, w = W / values.length;
  return `<figure class="chart"><figcaption>${title}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}: ${a.periods.map((p, k) => `${p} ${short(values[k])}`).join(', ')}">
<line x1="0" x2="${W}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="axis"/>${values.map((v, k) => {
    const part = a.lastMonths < 12 && k === values.length - 1, h = Math.max(1.5, Math.abs(y(v) - y(0))), t = v >= 0 ? y(v) : y(0), bw = Math.min(40, w - 16), x = k * w + (w - bw) / 2;
    return `<rect x="${x.toFixed(1)}" y="${(v >= 0 ? y(0) - h : t).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="2" class="${cls}${part ? ' part' : ''}"/><text x="${(k * w + w / 2).toFixed(1)}" y="${(v >= 0 ? y(0) - h - 5 : y(v) + 13).toFixed(1)}" class="v">${short(v).replace('-', '−')}</text><text x="${(k * w + w / 2).toFixed(1)}" y="${H - 4}" class="p">${part ? `${a.lastMonths} months` : a.periods[k]}</text>`;
  }).join('')}</svg></figure>`;
}
const table = (head, rows, cls = '') => `<div class="scroll"><table class="${cls}"><thead><tr>${head.map((h, k) => `<th${k ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => (k ? `<td class="n" data-l="${head[k]}">${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const paras = (p) => (p || []).map((t) => `<p>${esc(t)}</p>`).join('');

function accounts(c, us) {
  const a = c.accounts;
  if (!a) return paras(c.numbers);
  const pick = us ? [['Sales', a.income, 'c1'], ['Operating profit or loss', a.op, 'c2']] : [['Income', a.income, 'c1'], ['Profit after tax', a.profit, 'c2'], ['Borrowings', a.debt, 'c3']];
  const f = (v) => L.num(v).replace('-', '−');
  const rows = us ? pick.map(([n, v]) => [n, ...v.map(f)])
    : [['Income', ...a.income.map(f)], ...(a.ebitda ? [['Profit before interest, tax and depreciation', ...a.ebitda.map(f)]] : []), ['Profit after tax', ...a.profit.map(f)], ['Profit on each ₹100 of income', ...a.profit.map((p, k) => (p < 0 ? 'Loss' : '₹' + (p / a.income[k] * 100).toFixed(1)))], ['Borrowings', ...a.debt.map(f)], ...(a.worth ? [['Shareholders\' funds', ...a.worth.map(f)]] : [])];
  return `<div class="charts">${pick.map((p) => bars(p[0], p[1], a, p[2])).join('')}</div><p><small>${us ? 'In $ million, calendar years.' : `In ₹ crore. FY26 is the year to 31 March 2026.${a.lastMonths < 12 ? ` The pale column covers only ${a.lastMonths} months, so do not compare it with a full year.` : ''}`}</small></p>
${paras(c.numbers)}<details><summary>All the figures</summary>${table([us ? '$ million' : '₹ crore', ...a.periods], rows)}</details>`;
}

function worth(i, c, base) {
  const v = L.valuation(c);
  if (!v) return '';
  const rows = [['Market cap: the whole company at the top price', `₹${L.num(c.mcap, 0)} crore`], ['P/E: times last year\'s profit', v.pe.toFixed(1)]], pb = L.book(i, c);
  if (v.latest) rows.push([`P/E, if the latest ${c.accounts.lastMonths} months ran all year`, v.latest.toFixed(1)]);
  if (c.lossInLatest) rows.push(['P/E on the latest months', `None: ${esc(c.lossInLatest)}`]);
  if (pb) rows.push(['P/B: times book value, after the IPO', pb.toFixed(1)]);
  rows.push(['Times last year\'s income', v.sales.toFixed(1)]);
  const gap = v.latest && Math.max(v.pe, v.latest) / Math.min(v.pe, v.latest) >= 1.3;
  return `<section id="price"><h2>Market cap, P/E and P/B</h2>${table(['At ' + price(i, i.high) + ' a share', ''], rows, 'plain')}
<p>${gap ? 'The two P/E figures are far apart because recent months were very different from last year. Sites pick one or the other, so you may see either figure quoted. ' : ''}These counts include the new shares. Book value is what the company owns minus what it owes, plus the new money from this IPO. Sites that leave out the new money show a higher P/B. To judge them, compare with listed companies in the same line of work; the prospectus has a table under "Basis for Offer Price". <a href="${base}guides/pe-ratio/">How to read these figures</a></p></section>`;
}

function money(i, c, base) {
  const total = i.fresh != null && i.ofs != null ? i.fresh + i.ofs : 0;
  if (!total) return '';
  const share = i.fresh / total * 100, sum = (c.use || []).reduce((s, u) => s + u[1], 0);
  const sellers = (c.sellers || []).filter((s) => s[1]);
  return `<section id="money"><h2>Where the money goes</h2><div class="split">${i.fresh ? `<i class="k-bid" style="flex:${share}"></i>` : ''}${i.ofs ? `<i class="k-list" style="flex:${100 - share}"></i>` : ''}</div>
<p class="key">${i.fresh ? `<span><i class="k-bid"></i>To the company: ₹${L.num(i.fresh)} crore (${Math.round(share)}%)</span>` : ''}${i.ofs ? `<span><i class="k-list"></i>To people selling their shares: ₹${L.num(i.ofs)} crore (${100 - Math.round(share)}%)</span>` : ''}</p>
${c.use && c.use.length ? `<h3>What the company says it will do with its part</h3>${table(['Purpose', '₹ crore'], c.use.map((u) => [esc(u[0]), L.num(u[1])]))}${i.fresh - sum > i.fresh * 0.03 ? `<p><small>The other ₹${L.num(i.fresh - sum, 0)} crore or so covers the cost of the issue and general company purposes.</small></p>` : ''}` : ''}
${sellers.length ? `<h3>Who is selling</h3>${table(['Seller', '₹ crore'], sellers.map((s) => [esc(s[0]), L.num(s[1])]))}` : ''}
${c.promoters ? `<h3>Who runs it</h3><p>${esc(c.promoters)}.${c.hold ? ` The promoter group's share of the company goes from ${c.hold[0]}% before the IPO to ${c.hold[1]}% after.` : ''}</p>` : ''}
<p><a href="${base}guides/fresh-issue-vs-offer-for-sale/">Fresh issue or offer for sale: what the difference means</a></p></section>`;
}

function apply(i, c, base) {
  const l = L.lots(i);
  if (!l) return '';
  return `<section id="apply"><h2>How much you need to apply</h2>${table(['Group', 'Lots', 'Shares', 'Amount'], l.map((r) => [r.name, r.lots, L.num(r.lots * i.lot), inr(r.lots * i.lot * i.high)]))}
<p><small>At ${price(i, i.high)} a share${i.low === i.high ? ', the fixed price' : ', the top of the band'}. One lot is ${L.num(i.lot)} shares.</small></p>
${c.quota ? `<h3>How the shares are divided</h3>${table(['Institutions', 'Larger bidders', i.board === 'SME' ? 'Individuals' : 'Retail'], [c.quota.map(esc)]).replace('<th scope="row">', '<th scope="row" class="pl">')}` : ''}
<p>${i.board === 'SME' ? `<a href="${base}guides/sme-ipos/">What is different about SME IPOs</a>` : `<a href="${base}guides/how-allotment-works/">How shares are handed out in each group</a>`}</p></section>`;
}

function bids(i, base) {
  const s = i.subscription;
  if (!s) return '';
  const rows = [['Institutions', s.qib], ['Larger bidders', s.nii], [i.board === 'SME' ? 'Individuals' : 'Retail', s.retail], ['Everyone', s.total]].filter((r) => r[1] != null);
  return `<section id="bids"><h2>Bids received</h2>${table(['Group', 'Times the shares on offer'], rows.map((r) => [r[0], r[1].toFixed(2)]))}
<p><small>As of ${esc(s.asOf)}${s.apps ? `, from ${L.num(s.apps)} applications` : ''}. ${s.retail > 1 ? `<a href="${base}tools/allotment-odds/?times=${s.retail}">What the retail figure means for your odds</a>` : ''}</small></p></section>`;
}

function allot(i) {
  if (!i.registrar) return '';
  const u = REG[i.registrar];
  return `<section id="allotment"><h2>Checking your allotment</h2><p>${esc(i.registrar)} handles allotment, planned for ${fmt(i.allotment, 'dow')}. ${u ? `<a href="${u}" rel="nofollow noopener">Open its status page</a>, choose the company and enter your PAN or application number.` : 'Its website has a status page where you enter your PAN or application number.'} The company appears in the list only once allotment is done.</p><p>If you get nothing, the block on your money should be lifted by the next working day.</p></section>`;
}

const notes = (slug, us) => `<section data-checklist="${slug}"><h2>Your own notes</h2><p>We do not say whether to ${us ? 'buy' : 'apply'}. These are questions only you can settle, with the part of the ${us ? 'filing' : 'prospectus'} that helps. Ticks and notes stay in this browser.</p>
<ul class="check">${CHECKLIST.map(([q, w], k) => `<li><label><input type="checkbox" data-k="${k}"><span>${us ? q.replace('or its promoters', 'or its owners') : q}</span><small>${us && k < 5 ? ['"Business" and "Risk Factors"', 'Cash flow statement, near the end', '"Principal and Selling Stockholders" and "Dilution"', '"Competition", then those companies\' own accounts', '"Legal Proceedings"'][k] : us ? 'Your own answer. Write it down before you buy' : w}</small></label></li>`).join('')}</ul>
<label class="field"><span>My notes</span><textarea rows="3"></textarea></label></section>`;

module.exports = function ipoPage(i, c, data, now, usx) {
  const us = i.market === 'US', min = L.minAmount(i);
  const facts = us
    ? [['Offer price', band(i)], ['First trade', i.listPrice ? price(i, i.listPrice) : 'Not yet'], ['Raised', size(i)], ['Exchange', i.exchange], ['Ticker', i.ticker], ['Based in', c.base], ['Founded', c.founded], ['Staff', c.people]]
    : [['Price', band(i)], ['Smallest bid', min ? inr(min) : 'Not confirmed'], ['Lot', i.lot ? `${L.num(i.lot)} shares` : 'Not confirmed'], ['Issue size', size(i)], ['Lists on', i.exchange], ['Based in', c.base], ['Founded', c.founded], ['Staff', c.people], ['Face value', c.face && `₹${c.face}`], ['Lead managers', i.leads], ['Registrar', i.registrar]];
  const steps = us ? [['Priced', i.pricedOn], ['Started trading', i.listing]]
    : [['Bidding opens', i.open], ['Bidding closes', i.close], ['Allotment', i.allotment], ['Listing', i.listing]];
  return {
    path: `ipo/${i.slug}/`, nav: us ? 'us' : 'in', kind: 'Article', updated: i.checkedOn, about: [i.name, us ? `${i.exchange.toUpperCase()}:${i.ticker}` : null], crumb: i.name, trail: us ? [] : [ i.board === 'SME' ? ['sme/', 'SME IPOs'] : ['india/', 'Mainboard IPOs']],
    title: us ? S0.title(`${i.name} (${i.ticker}) IPO: date, price and what it does`, `${i.name} (${i.ticker}) IPO: date and price`, `${i.name} (${i.ticker}) IPO`)
      : S0.title(`${i.name} IPO: date, price band, lot size and allotment`, `${i.name} IPO: date, price, lot size and allotment`, `${i.name} IPO: date, price and allotment`, `${i.name} IPO: date and price`, `${i.name} IPO`),
    description: us ? S0.desc(`${i.name} IPO${i.high ? ` at ${band(i)}` : ': no price or date set yet'}.`, `${c.line}.`, 'What has been filed, sales and losses, and sources.')
      : S0.desc(`${i.name} IPO: ${fmt(i.open)} to ${fmt(i.close, 'year')}, price band ${band(i)}${i.lot ? `, lot of ${L.num(i.lot)} shares` : ''}.`, `${c.line}.`, 'Accounts, dates and allotment.'),
    body: (base) => {
      const sections = [
        ['business', 'The business', `<section id="business"><h2>What it does</h2>${paras(c.what)}</section>`],
        ['accounts', 'Accounts', c.numbers ? `<section id="accounts"><h2>What the accounts show</h2>${accounts(c, us)}</section>` : ''],
        ['notice', 'Points to notice', c.watch && c.watch.length ? `<section id="notice"><h2>Points to notice</h2><dl class="points">${c.watch.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>` : ''],
        ['news', 'News', us && usx ? require('./us-extra.js').companyNews(i.ticker, usx) : ''],
        ['price', us ? 'First trade' : 'Price', us ? (i.listPrice ? `<section id="price"><h2>The price you could really get</h2><p>The offer price was ${price(i, i.high)}. The first trade on the exchange was at ${price(i, i.listPrice)}, which is ${L.pct((i.listPrice / i.high - 1) * 100)}. Most people buying from India pay the second price, or whatever comes after it.</p><p><a href="${base}tools/us-ipo-cost/">Work out the cost from India</a></p></section>` : '') : worth(i, c, base)],
        ['money', 'Use of money', us ? '' : money(i, c, base)],
        ['apply', 'Applying', us ? '' : apply(i, c, base)],
        ['bids', 'Bids', us ? '' : bids(i, base)],
        ['allotment', 'Allotment', us ? '' : allot(i)]
      ].filter((s) => s[2]);
      return `<p class="crumb"><a href="${base}${us ? '' : i.board === 'SME' ? 'sme/' : 'india/'}">${us ? 'US IPOs' : i.board === 'SME' ? 'SME IPOs' : 'Mainboard IPOs'}</a></p>
<h1>${esc(i.name)} IPO</h1>
<p class="lead">${esc(c.line)}. <span data-badge="${i.slug}">${L.badge(i, now)}</span></p>
${us ? '' : `<p class="short">Bidding runs from ${fmt(i.open)} to ${fmt(i.close, 'year')}.${min ? ` The smallest bid is ${inr(min)}.` : ''} Anyone who gets no shares has their money released.</p>`}
<div class="doc"><aside><ol class="steps">${steps.map(([k, d]) => `<li><span>${k}</span><b>${fmt(d, 'dow')}</b></li>`).join('')}</ol>
${us ? '' : `<p><a class="btn" href="dates.ics" download="${i.slug}-ipo.ics">Add dates to my calendar</a></p>`}
<dl class="side">${facts.filter((f) => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></aside>
<article>${W.box(us ? ['IPO', 'Offer price', 'First trade', 'Ticker', 'Exchange', 'Prospectus'] : ['Bid', 'Price band', 'Lot', 'Allotment', 'Listing', 'Issue size', 'Face value', 'Registrar', ...(i.board === 'SME' ? ['SME platform'] : [])], base)}
<nav class="jump" aria-label="On this page">${sections.map((s) => `<a href="#${s[0]}">${s[1]}</a>`).join('')}</nav>
${sections.map((s) => s[2]).join('\n')}
${i.notes.length ? `<section><h2>Also worth knowing</h2><ul>${i.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
${notes(i.slug, us)}
<section><h2>Sources</h2>${i.check.length ? `<h3>Where sources disagree or fall short</h3><ul>${i.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p>${L.sources(i, c).map((x) => `<a href="${esc(x.url)}" rel="nofollow noopener">${esc(x.name)}</a>`).join(', ')}</p><p><small>Last checked ${fmt(data.lastChecked, 'year')}. ${us ? '' : 'Company details and accounts mostly come from websites that summarise the prospectus. '}The prospectus is the final word.</small></p></section>
</article></div>`;
    }
  };
};
Object.assign(module.exports, { table, bars, paras, notes, accounts });

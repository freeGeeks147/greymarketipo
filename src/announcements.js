'use strict';
/* What the companies announced, by type, and a page for the larger announcements (data/us-announcements.json). The short lines come from data/us-notes.json. */
const L = require('./lib.js'), X = require('./us-extra.js'), S = require('./seo.js');
const { esc, fmt } = L, D = require('../data/us-announcements.json'), DAYS = 92;
const KINDS = { results: 'Results', drugs: 'Drug trials', deals: 'Deals and contracts', money: 'Share sales and funding', people: 'New bosses', papers: 'IPO papers', other: 'Other' };
const at = (a) => `us/announcements/${a.slug}/`;
const who = (us, t) => us.by[t] || us.filed.find((x) => x.t === t);
const link = (r, b) => (r.slug ? `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>` : esc(r.n));

function page(a, us, all) {
  const r = who(us, a.t), g = us.group[r.g], rest = all.filter((x) => x !== a), next = [...rest.filter((x) => x.k === a.k), ...rest.filter((x) => x.k !== a.k)].slice(0, 3);
  return { path: at(a), nav: 'us', kind: 'Article', updated: a.updated || D.written, about: [r.n, a.t], crumb: a.title.split(':')[0], trail: [['us/announcements/', 'Company announcements']],
    title: a.title, description: S.desc(a.lead, 'What happened, the key numbers and what it means, in plain words.', 'In plain words.'),
    body: (b) => `<div class="co"><p class="crumb"><a href="${b}us/announcements/">Company announcements</a></p>
<h1>${esc(a.title)}</h1><p>${link(r, b)} (${esc(a.t)}). Announced on ${fmt(a.d, 'year')}. ${KINDS[a.k]}</p><p class="oneline">${esc(a.lead)}</p>
<section class="card" id="what"><h2>What happened</h2>${a.what.map((p) => `<p>${esc(p)}</p>`).join('')}</section>
<section class="card" id="numbers"><h2>Key numbers</h2><table><tbody>${a.nums.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td class="r">${esc(v)}</td></tr>`).join('')}</tbody></table></section>
<section class="card" id="means"><h2>What it means</h2><p>${esc(a.means)}</p></section>
<section class="card" id="open"><h2>What is still open</h2><p>${esc(a.open)}</p></section>
<section class="card" id="source"><h2>Read the original</h2><ul>${a.src.map(([n, u]) => `<li>${X.ext(u, n)}</li>`).join('')}</ul><p><small>The text above is ours. We worked from search extracts of the original and from our own table of company accounts. It explains what was announced. It is not advice to buy or sell.</small></p></section>
<section class="card" id="next"><h2>More to read</h2><ul class="peers"><li><a href="${b}ipo/${r.slug}/">${esc(r.n)}: price, dates and accounts<small>${esc(r.line)}</small></a></li>${next.map((x) => `<li><a href="${b}${at(x)}">${esc(x.title)}<small>${fmt(x.d, 'year')}</small></a></li>`).join('')}</ul>${g ? `<p><a href="${b}us/${g.slug}/">New companies in ${esc(g.name)}</a></p>` : ''}</section></div>` };
}

function pages(us) {
  const end = us.newsChecked, from = L.addDays(end, -DAYS), all = [...D.list].sort((x, y) => y.d.localeCompare(x.d));
  const rows = [...us.list, ...us.filed].flatMap((r) => (us.notes[r.t] || []).filter((x) => x.k !== 'news' && x.d >= from).map((x) => ({ ...x, r }))).sort((x, y) => y.d.localeCompare(x.d));
  const kinds = Object.entries(KINDS).filter(([k]) => rows.some((x) => x.k === k));
  return [{ path: 'us/announcements/', nav: 'us', updated: [end, D.written].sort().pop(), trail: [], crumb: 'Company announcements', title: 'US IPO company announcements in plain words', description: 'What newly listed US companies announced in the last three months: results, drug trials, deals, share sales and new bosses, in short plain words.',
    body: (b) => `<p class="crumb"><a href="${b}">US IPOs</a></p><h1>Company announcements</h1><p class="lead">What new US companies told their shareholders in the last three months, in our own plain words.</p>
<h2>Explained in more detail</h2><ul class="links">${all.slice(0, 12).map((a) => `<li><a href="${b}${at(a)}">${esc(a.title)}</a><small>${fmt(a.d, 'year')}. ${esc(a.lead)}</small></li>`).join('')}</ul>${all.length > 12 ? `<details class="group"><summary>${all.length - 12} older ones</summary><ul class="links">${all.slice(12).map((a) => `<li><a href="${b}${at(a)}">${esc(a.title)}</a><small>${fmt(a.d, 'year')}</small></li>`).join('')}</ul></details>` : ''}
<h2 id="all">All announcements</h2><div class="kinds" role="group" aria-label="Type of announcement" data-kinds hidden><button type="button" value="" aria-pressed="true">All</button>${kinds.map(([k, n]) => `<button type="button" value="${k}" aria-pressed="false">${n}</button>`).join('')}</div><p><small id="count" aria-live="polite"></small></p>
<ul class="feed">${rows.map((x) => `<li data-k="${x.k}"><span>${link(x.r, b)}</span>${esc(x.text)}${x.page ? ` <a href="${b}us/announcements/${x.page}/">What it means</a>` : ''}<small>${fmt(x.d, 'year')}. ${KINDS[x.k]}. ${esc(x.src)}</small></li>`).join('')}</ul><button type="button" class="btn" id="more" hidden>Show more</button>
<h2>How we choose</h2><p>We follow only the companies on this site: those that listed in the last twelve months, and those that have filed to list. We leave out routine notices, price targets and share tips. No company pays to be here.</p><p>A company chooses what to announce and how to say it, so good news is often louder than bad. The accounts are the better test. <a href="${b}us/results/">Quarterly reports</a></p>
<p><small>Checked ${fmt(end, 'year')}. Written from company announcements and news reports. The source is named under each line.</small></p>` },
    ...all.map((a) => page(a, us, all))];
}
module.exports = { pages, KINDS };

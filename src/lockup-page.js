'use strict';
/* A page for each company whose shares are released in many steps. Text: data/us-lockups.json. */
const L = require('./lib.js'), U = require('./us.js'), S = require('./seo.js');
const { esc, fmt } = L;
const past = (x, now) => (x.date ? x.date < now.day : false);
const label = (x) => (x.when ? esc(x.when) : fmt(x.date, 'year'));
module.exports = function lockupPage(t, s, us, now, checked) {
  const r = us.by[t], total = r.mc * 1e6 / r.last, next = s.rows.find((x) => x.date && !x.when && !past(x, now));
  const part = (x) => { const p = x.shares * 1e6 / total * 100; return x.shares && !x.options && p <= 100 ? `about ${L.num(p, 1)}%` : ''; };
  const amount = (n) => (n == null ? 'Not given' : `up to ${n >= 1000 ? `${L.num(n / 1000, 1)} billion` : `${L.num(n, Number.isInteger(n) ? 0 : 1)} million`}`);
  const nextText = next ? `The next fixed date is ${fmt(next.date, 'year')}, when ${amount(next.shares)} shares can be sold.` : '';
  return {
    path: `us/lockups/${r.slug}/`, nav: 'us', kind: 'Article', updated: checked, about: [r.legal, `${(r.ex || 'Nasdaq').toUpperCase()}:${r.t}`], crumb: r.n, trail: [['us/', 'US IPOs'], ['us/lockups/', 'Lock-ups']],
    title: S.title(`${r.n} lock-up schedule: every ${r.t} share release date`, `${r.n} lock-up schedule: all release dates`),
    description: S.desc(next ? `Next ${r.n} lock-up date: ${fmt(next.date, 'year')}, ${amount(next.shares)} shares.` : `${r.n} lock-up dates.`, `Every ${r.t} lock-up expiration step: who can sell, how many shares and when.`),
    body: (b) => `<p class="crumb"><a href="${b}us/">US IPOs</a> <span>/</span> <a href="${b}us/lockups/">Lock-ups</a></p><h1>${esc(r.n)} <span class="keep">lock-up</span> schedule</h1><p class="lead">${esc(s.lead)}</p>
${nextText ? `<p><b>${nextText}</b> At the last price of $${r.last.toFixed(2)}, ${next.shares ? `those are worth ${U.usd(next.shares * r.last)}` : 'we cannot work out what they are worth'}.</p>` : ''}
<div class="scroll"><table class="stack"><thead><tr><th>When</th><th>Who</th><th class="n">Shares</th><th class="n">Part of the company</th></tr></thead><tbody>${s.rows.map((x) => `<tr${x === next ? ' class="next"' : ''}><th scope="row">${label(x)}<small>${past(x, now) ? 'Passed' : x === next ? 'Next' : x.date ? 'Still to come' : x.after < now.day ? 'Date not announced when we checked' : 'Date not known yet'}</small></th><td data-l="Who">${esc(x.who)}</td><td class="n" data-l="Shares">${amount(x.shares)}</td><td class="n" data-l="Part of the company">${part(x) || 'Not worked out'}</td></tr>`).join('')}</tbody></table></div>
<h2>What to know</h2><dl class="points">${s.points.map(([h, d]) => `<div><dt>${esc(h)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
<h2>Does the price fall when a lock-up ends?</h2><p>It can, but nobody can tell you in advance. The dates are public, so some people act before them. The number of shares that may be sold is known. The number that will be sold is not. <a href="${b}guides/us-lock-ups/">How lock-ups work</a></p>
<p><a class="btn" href="${b}ipo/${r.slug}/">${esc(r.n)}: business, accounts and price</a></p>
<h2>Sources</h2><ul>${s.check.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>${s.sources.map((x) => `<a href="${esc(x.url)}" rel="nofollow noopener">${esc(x.name)}</a>`).join(', ')}</p><p><small>The part of the company is our own sum. Checked ${fmt(checked, 'year')}.</small></p>` };
};

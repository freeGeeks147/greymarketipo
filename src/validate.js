'use strict';
/* Rules the data must meet before anything is published. */
const BANNED = [
  [/\bgmp\b|grey market premium|gray market premium|kostak|subject to sauda/i, 'grey market figures'],
  [/\b(must|should|avoid|worth)\s+(apply|applying|subscrib\w*|buy\w*)|\bapply for (listing|long)|strong buy|\bavoid\b|multibagger|target price|expected listing (price|gain)/i, 'an opinion or prediction']
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/* Company profiles, the briefing and other written text follow the same rules. */
function validateText(companies, brief, data) {
  const errors = [];
  const scan = (where, v) => { if (typeof v === 'string') { if (!/^https?:/.test(v)) for (const [re, what] of BANNED) if (re.test(v)) errors.push(`${where}: text contains ${what}`); } else if (v && typeof v === 'object') Object.values(v).forEach((x) => scan(where, x)); };
  for (const i of data.ipos) {
    const c = companies[i.slug], e = (m) => errors.push(`${i.slug}: ${m}`);
    if (!c) { e('no entry in companies.json'); continue; }
    if (!c.line || !(c.what || []).length) e('needs line and what');
    scan(i.slug, { ...c, sources: null });
    const a = c.accounts;
    if (a) for (const k of ['income', 'ebitda', 'profit', 'debt', 'worth', 'op']) if (a[k] && a[k].length !== a.periods.length) e(`accounts.${k} does not match periods`);
    if (i.market === 'IN' && i.fresh != null && (c.use || []).reduce((s, u) => s + u[1], 0) > i.fresh * 1.01) e('use of money is more than the fresh issue');
    if (i.ofs != null && (c.sellers || []).reduce((s, u) => s + (u[1] || 0), 0) > i.ofs * 1.01) e('sellers add up to more than the offer for sale');
    if (c.hold && c.hold[1] > c.hold[0]) e('promoter holding goes up');
  }
  scan('briefing', brief);
  const slugs = new Set([...data.ipos.map((i) => i.slug), ...Object.values(require('../data/us-text.json')).map((x) => x.slug)]);
  for (const m of JSON.stringify(brief).matchAll(/\]\(([^)\/]+)\)/g)) if (!slugs.has(m[1])) errors.push(`briefing links to unknown IPO ${m[1]}`);
  if (!DATE.test(brief.date)) errors.push('briefing date is not YYYY-MM-DD');
  return errors;
}

function validate(data) {
  const errors = [], seen = new Set();
  for (const i of data.ipos) {
    const e = (m) => errors.push(`${i.slug || i.name}: ${m}`);
    if (!/^[a-z0-9-]+$/.test(i.slug || '')) e('bad slug');
    if (seen.has(i.slug)) e('duplicate slug');
    seen.add(i.slug);
    if (!['IN', 'US'].includes(i.market)) e('market must be IN or US');
    if (new Set((i.sources || []).map((s) => new URL(s.url).hostname)).size < 2) e('needs two different sources');
    for (const k of ['open', 'close', 'allotment', 'listing', 'pricedOn']) if (i[k] != null && !DATE.test(i[k])) e(`${k} is not YYYY-MM-DD`);
    if (i.market === 'IN') {
      const order = [i.open, i.close, i.allotment, i.listing].filter(Boolean);
      if (!i.open || !i.close) e('open and close dates are required');
      if (order.join() !== [...order].sort().join()) e('dates are out of order');
      if (i.fresh != null && i.ofs != null && Math.abs(i.fresh + i.ofs - i.size) > i.size * 0.01) e('fresh + ofs does not add up to size');
    }
    if (i.low != null && i.low > i.high) e('price band is reversed');
    for (const k of Object.keys(i)) if (/gmp|grey|rating|verdict|recommend/i.test(k)) e(`field "${k}" is not allowed`);
    const text = [i.business, ...(i.notes || []), ...(i.check || [])].join(' ');
    for (const [re, what] of BANNED) if (re.test(text)) e(`text contains ${what}`);
  }
  for (const l of data.listed) if (!DATE.test(l.date) || !(l.issue > 0) || !(l.list > 0) || !l.source) errors.push(`listed ${l.name}: incomplete`);
  return errors;
}
function validateUS(us, text, wait, data, steps, more) {
  const errors = [], slugs = new Set(data.ipos.filter((i) => !us.list.some((r) => r.t === i.ticker)).map((i) => i.slug)), G = Object.keys(require('./us.js').GROUPS);
  const scan = (where, v) => { if (typeof v === 'string') { if (!/^https?:/.test(v)) for (const [re, what] of BANNED) if (re.test(v)) errors.push(`${where}: text contains ${what}`); } else if (v && typeof v === 'object') Object.values(v).forEach((x) => scan(where, x)); };
  for (const [t, x] of Object.entries(text)) {
    if (!/^[a-z0-9-]+$/.test(x.slug || '')) errors.push(`${t}: bad slug`);
    if (slugs.has(x.slug)) errors.push(`${t}: slug ${x.slug} is used twice`);
    slugs.add(x.slug);
    if (!x.n || !x.line || !G.includes(x.g)) errors.push(`${t}: needs n, line and a known group g`);
    if (!(x.what || []).length && !data.ipos.some((i) => i.ticker === t)) errors.push(`${t}: needs what`);
    scan(t, x);
  }
  for (const r of us.list) if (!DATE.test(r.date) || !(r.offer > 0) || !(r.last > 0)) errors.push(`${r.t}: price or date missing in us.json`);
  for (const x of wait.filed) if (!x.what || !G.includes(x.g) || !DATE.test(x.filed)) errors.push(`${x.n}: incomplete in us-pipeline.json`);
  scan('us-pipeline', wait);
  if (more) {
    const { okTitle } = require('./headlines.js');
    scan('us-filed-text', more.ft); scan('us-industry', more.industry); scan('us-news', more.news);
    for (const [t, x] of Object.entries(more.ft)) if (!x.n || !x.line || !(G.includes(x.g) || x.g === 'other')) errors.push(`${t}: needs n, line and a known group g in us-filed-text.json`);
    for (const x of more.industry.items) if (!DATE.test(x.d || '') || !x.title || !x.text || !x.src || !/^https:/.test(x.url || '') || !G.includes(x.g)) errors.push(`us-industry: incomplete item ${x.title}`);
    scan('us-notes', more.notes || {});
    for (const [t, l] of Object.entries((more.notes || { by: {} }).by)) for (const x of l) if (!DATE.test(x.d || '') || !x.text || x.text.length > 240 || !x.src) errors.push(`us-notes ${t}: needs d, src and a text of up to 240 letters: ${x.text}`);
    for (const [t, v] of Object.entries(more.news.by)) for (const x of v.news) if (!okTitle(x.title) || !DATE.test(x.d) || !/^https:/.test(x.url)) errors.push(`us-news ${t}: headline not allowed: ${x.title}`);
  }
  const A = require('./announcements.js'), told = require('../data/us-announcements.json').list, seen = new Set();
  scan('us-announcements', told);
  for (const a of told) {
    const notes = more && more.notes ? more.notes.by[a.t] || [] : null;
    if (!text[a.t] || !DATE.test(a.d || '') || !A.KINDS[a.k] || !/^[a-z0-9-]+$/.test(a.slug || '') || seen.has(a.slug) || !a.title || a.title.length > 60 || !a.lead || !(a.what || []).length || (a.nums || []).length < 3 || !a.means || !a.open || !(a.src || []).length || a.src.some((x) => !/^https:/.test(x[1]))) errors.push(`us-announcements ${a.slug}: incomplete, or the title is over 60 letters`);
    if (notes && !notes.some((x) => x.d === (a.of || a.d))) errors.push(`us-announcements ${a.slug}: no line for that day in us-notes.json`);
    seen.add(a.slug);
  }
  if (more && more.notes) for (const [t, l] of Object.entries(more.notes.by)) for (const x of l) if (x.k !== 'news' && !A.KINDS[x.k]) errors.push(`us-notes ${t}: k must be news or one of ${Object.keys(A.KINDS).join(', ')}: ${x.text}`);
  const F = require('../data/us-filings.json');
  scan('us-filings', F.by);
  for (const [t, f] of Object.entries(F.by)) {
    if (!/^[a-z0-9-]+$/.test(f.slug || '') || !f.short || !f.money || !f.blank || (f.points || []).length < 2 || !(f.docs || []).length || f.docs.some((d) => !/^https:\/\/www\.sec\.gov\//.test(d[2]))) errors.push(`us-filings ${t}: incomplete`);
    if (text[t] && text[t].slug !== f.slug) errors.push(`us-filings ${t}: keep the slug ${f.slug} in us-text.json, so the address does not change`);
  }
  if (more) for (const x of require('./us.js')(us, text, data.ipos, { ft: more.ft, wait }).filed.filter((y) => y.own)) { if (slugs.has(x.slug)) errors.push(`${x.t}: slug ${x.slug} is used twice`); slugs.add(x.slug); }
  for (const [t, s] of Object.entries(steps || {})) if (t !== 'checked') { scan(`us-lockups ${t}`, s); if (!us.list.some((r) => r.t === t) || !text[t]) errors.push(`us-lockups: no company ${t}`); if (s.rows.some((x) => !(x.when || DATE.test(x.date || '')) || !x.who) || (s.sources || []).length < 2) errors.push(`us-lockups ${t}: incomplete`); }
  return errors;
}
module.exports = { validate, validateText, validateUS };

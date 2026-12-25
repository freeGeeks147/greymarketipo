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
  const slugs = new Set(data.ipos.map((i) => i.slug));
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
module.exports = { validate, validateText };

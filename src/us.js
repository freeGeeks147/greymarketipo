'use strict';
/* Joins the US numbers (data/us.json) with the written text (data/us-text.json). */
const L = require('./lib.js'), FILINGS = require('../data/us-filings.json');
const slugify = (n) => n.toLowerCase().replace(/&/g, ' and ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GROUPS = {
  ai: ['ai-and-software', 'AI and software', 'Chips, AI models, apps and the software that companies run on.'],
  bio: ['drugs-and-biotech', 'Drugs and biotech', 'The largest group by far. Most have nothing on sale yet and live on the money they raised.'],
  health: ['health-devices', 'Health devices and care', 'Companies that already sell equipment or care, so sales tell you more here than in biotech.'],
  space: ['space-and-defence', 'Space and defence', 'Rockets, satellites, drones and parts. Governments are the main customers.'],
  energy: ['energy-and-nuclear', 'Energy and nuclear', 'From gas engines that run today to reactors that do not exist yet.'],
  build: ['industry-and-data-centres', 'Industry and data centres', 'Companies that make, install or rent out the equipment behind factories and data centres.'],
  mine: ['mining', 'Mining and metals', 'Mostly explorers with a piece of land, a plan and no sales.'],
  bank: ['banks-and-money', 'Banks, payments and insurance', 'Lenders, payment apps, insurers and investment firms.'],
  shop: ['shops-and-brands', 'Shops and brands', 'Names you could walk into, ride or drink.'],
  prop: ['property', 'Property', 'Trusts that own buildings and pay out most of the rent.']
};
/* how people search for each group */
const SEARCH = { ai: 'AI and software', bio: 'Biotech', health: 'Medical device and healthcare', space: 'Space and defence', energy: 'Energy and nuclear', build: 'Data centre and industrial', mine: 'Mining', bank: 'Fintech, bank and insurance', shop: 'Consumer and retail', prop: 'Property and REIT' };
const CUR = { JPY: 'yen', KRW: 'won', CNY: 'yuan', BRL: 'reais', AUD: 'Australian dollars', EUR: 'euros', GBP: 'pounds', MYR: 'ringgit', SGD: 'Singapore dollars', HKD: 'Hong Kong dollars', MNT: 'tugrik', TRY: 'lira' };
const unit = (max) => (max >= 1e7 ? [1e6, 'trillion'] : max >= 1e4 ? [1e3, 'billion'] : [1, 'million']);
const usd = (m) => (m == null ? null : m > 0 && m < 1 ? `$${Math.round(m * 1e6).toLocaleString('en-US')}` : m >= 1e6 ? `$${(m / 1e6).toFixed(2)} trillion` : m >= 1000 ? `$${(m / 1000).toFixed(m >= 1e5 ? 0 : 1)} billion` : `$${L.num(m, m < 10 ? 1 : 0)} million`);
const mid = (v) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };

module.exports = function load(us, text, ipos, more = {}) {
  const mine = Object.fromEntries(ipos.filter((i) => i.market === 'US').map((i) => [i.ticker, i]));
  const list = us.list.filter((r) => text[r.t]).map((r) => {
    const x = text[r.t];
    return { ...r, ...x, asOf: r.asOf || us.asOf, legal: r.n, day1: x.day1 || r.day1, ipo: mine[r.t] || null, ret: x.unusual ? null : (r.last / r.offer - 1) * 100 };
  });
  const by = Object.fromEntries(list.map((r) => [r.t, r])), seen = {};
  /* ref: also holds older companies that the guides use as examples. They have no page any more. */
  const ref = { ...Object.fromEntries((us.past || []).map((r) => { const x = text[r.t] || {}; return [r.t, { ...r, ...x, slug: null, asOf: r.asOf || us.asOf, day1: x.day1 || r.day1, ret: (r.last / r.offer - 1) * 100 }]; })), ...by };
  const ys = list.map((r) => r.date.slice(0, 4)).sort(), y0 = ys[0], y1 = ys[ys.length - 1], year = y0 === y1 ? y0 : `${y0} and ${y1}`, tag = y0 === y1 ? y0 : `${y0}–${y1.slice(2)}`;
  const { ft = {}, wait = { filed: [], withdrawn: [] }, news = { by: {} }, industry = { items: [] }, prices = { days: [], by: {} }, notes = { by: {} } } = more, told = Object.fromEntries(wait.filed.map((x) => [x.t, x])), gone = new Set(wait.withdrawn.map((x) => x.t)), now = Object.fromEntries((us.pipeline || []).map((x) => [x.t, x]));
  const filed = [...(us.pipeline || []), ...wait.filed.filter((x) => !now[x.t])].filter((x) => !by[x.t] && !gone.has(x.t) && (told[x.t] || ft[x.t])).map((x) => ({ ...x, ...(ft[x.t] || {}), ...(told[x.t] ? { ...told[x.t], big: true } : {}) })).sort((a, b) => b.filed.localeCompare(a.filed));
  /* every company that has filed gets a page: a full view when us-filings.json has one, a short one otherwise */
  for (const x of filed) if (!x.slug) { const f = FILINGS.by[x.t]; x.own = true; x.view = f || null; x.slug = f ? f.slug : slugify(x.n); if (f) { x.paper = f.docs[0][2]; x.fin = f.fin || x.fin; } }
  const unlocks = [...us.unlocks, ...ipos.filter((i) => i.market === 'US').flatMap((i) => (i.unlocks || []).map((u) => ({ t: i.ticker, date: u.date, text: u.text })))]
    .filter((u) => by[u.t] && !seen[u.t + u.date + (u.shares || '')] && (u.shares || !seen[u.t + u.date]) && (seen[u.t + u.date] = seen[u.t + u.date + (u.shares || '')] = true))
    .map((u) => { const r = by[u.t], all = r.mc && r.last ? r.mc * 1e6 / r.last : 0, p = u.shares && all ? u.shares / all * 100 : null; return { ...u, r, part: p && p <= 100 ? p : null }; })
    .sort((a, b) => a.date.localeCompare(b.date) || a.t.localeCompare(b.t));
  const stat = (l) => { const v = l.map((r) => r.ret).filter((x) => x != null); return { count: v.length, below: v.filter((x) => x < 0).length, above: v.filter((x) => x > 0).length, halved: v.filter((x) => x <= -50).length, doubled: v.filter((x) => x >= 100).length, median: mid(v) }; };
  const steps = [['Down half or more', -1e9, -50], ['Down 20% to 50%', -50, -20], ['Down up to 20%', -20, 0], ['Up to 20% higher', 0, 20], ['Up 20% to 100%', 20, 100], ['Doubled or more', 100, 1e9]];
  const first = list.filter((r) => r.day1 && !r.unusual);
  const stats = { ...stat(list), day1: { count: first.length, above: first.filter((r) => r.day1 > r.offer).length, below: first.filter((r) => r.day1 < r.offer).length, big: first.filter((r) => r.day1 >= r.offer * 1.2).length }, asOf: us.asOf, source: us.source, buckets: steps.map(([n, a, b]) => [n, list.filter((r) => r.ret != null && (r.ret > a || (a >= 100 && r.ret === a)) && (a < 0 ? r.ret <= b && r.ret < 0 || (b === -50 && r.ret <= -50) : r.ret < b)).length]) };
  const groups = Object.entries(GROUPS).map(([k, [slug, name, blurb]]) => { const l = list.filter((r) => r.g === k); return { k, slug, name, blurb, list: l, ...stat(l) }; });
  for (const a of require('../data/us-announcements.json').list) { const n = (notes.by[a.t] || []).find((x) => x.d === (a.of || a.d)); if (n) n.page = a.slug; }
  return { list, by, unlocks, stats, groups, group: Object.fromEntries(groups.map((g) => [g.k, g])), asOf: us.asOf, source: us.source, year, tag, next: String(+y1 + 1), ref, filed, prices, notes: notes.by, news: news.by, newsChecked: notes.checked || news.checked, industry: industry.items, raw: us };
};
Object.assign(module.exports, { GROUPS, SEARCH, CUR, unit, usd, mid });

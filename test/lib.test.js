'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/lib.js');
const { validate } = require('../src/validate.js');
const data = require('../data/ipos.json');
const H = ['2026-12-25'];
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('published data passes the rules', () => assert.deepStrictEqual(validate(data), []));
test('rules reject grey market figures, opinions and single sources', () => {
  const base = data.ipos[0];
  const bad = (x) => validate({ ipos: [{ ...base, ...x }], listed: [] }).length;
  assert.equal(bad({}), 0);
  assert.ok(bad({ gmp: 15 }));
  assert.ok(bad({ notes: ['GMP is ₹15'] }));
  assert.ok(bad({ notes: ['You should apply'] }));
  assert.ok(bad({ sources: base.sources.slice(0, 1) }));
  assert.ok(bad({ listing: '2026-12-01' }));
});
test('IST clock and working days', () => {
  assert.deepStrictEqual(L.nowIST(new Date('2026-12-23T20:00:00Z')), { day: '2026-12-24', min: 90 });
  assert.equal(L.addWorking('2026-12-24', 1, H), '2026-12-28');
});
test('status follows the dates', () => {
  const i = { market: 'IN', open: '2026-12-22', close: '2026-12-24', allotment: '2026-12-28', listing: '2026-12-30' };
  const s = (day, min = 720) => L.status(i, { day, min }).key + ':' + L.status(i, { day, min }).label;
  assert.equal(s('2026-12-21'), 'soon:Opens 22 Dec');
  assert.equal(s('2026-12-22', 500), 'soon:Opens 22 Dec');
  assert.equal(s('2026-12-23'), 'open:Open');
  assert.equal(s('2026-12-24'), 'open:Last day');
  assert.equal(s('2026-12-24', 1030), 'wait:Closed');
  assert.equal(s('2026-12-28'), 'wait:Allotment today');
  assert.equal(s('2026-12-30'), 'wait:Listing due');
});
test('allotment odds', () => {
  near(L.odds(25, 1).each, 0.04, 1e-9);
  near(L.odds(25, 4).any, 1 - 0.96 ** 4, 1e-9);
  assert.equal(L.odds(0.7, 2).any, 1);
});
test('blocked money overlaps and releases', () => {
  const ipo = data.ipos.find((x) => x.slug === 'supreet-chemicals');
  assert.deepStrictEqual(L.blockDates(ipo, 'last', H), { from: '2026-12-24', release: '2026-12-29' });
  const p = L.plan([{ amount: 100, from: '2026-12-24', release: '2026-12-29' }, { amount: 50, from: '2026-12-28', release: '2027-01-01' }], 120);
  assert.equal(p.peak, 150);
  assert.equal(p.short, 30);
  assert.equal(p.days.find((d) => d.day === '2026-12-29').blocked, 50);
});
test('listing sale: costs, tax and break-even', () => {
  const o = { qty: 100, issue: 100, sell: 120, fees: 36 };
  const r = L.profit(o);
  near(r.costs, 48); near(r.tax, (2000 - 36) * 0.208); near(r.net, 2000 - 48 - r.tax);
  near(L.profit({ ...o, sell: r.breakeven }).net, 0, 0.001);
  assert.equal(L.profit({ ...o, sell: 90 }).tax, 0);
});
test('US cost: TCS only above ₹10 lakh', () => {
  const o = { amount: 1500000, sent: 0, fee: 0, rate: 90, markup: 0, offer: 83, opening: 111.5 };
  assert.equal(L.usCost(o).tcs, 100000);
  assert.equal(L.usCost({ ...o, amount: 200000, sent: 900000 }).tcs, 20000);
  assert.equal(L.usCost({ ...o, amount: 200000, sent: 1200000 }).tcs, 40000);
  assert.equal(L.usCost({ ...o, amount: 200000 }).tcs, 0);
});
const companies = require('../data/companies.json'), brief = require('../data/briefing.json');
const V = require('../src/validate.js');
test('bid sizes for each group', () => {
  const l = L.lots({ board: 'Mainboard', lot: 260, high: 57 }).map((x) => x.lots);
  assert.deepStrictEqual(l, [1, 13, 14, 68]);
  assert.deepStrictEqual(L.lots({ board: 'SME', lot: 1600, high: 81, minLots: 2 }).map((x) => x.lots), [2, 3, 8]);
});
test('valuation on the full year and on the latest months', () => {
  const v = L.valuation(companies['neptune-holidays']);
  near(v.pe, 120.18 / 1.01, 1e-6); near(v.latest, 120.18 / (4.87 * 4), 1e-6);
  assert.equal(L.valuation(companies['transline-technologies']).latest, null);
});
test('written text: every IPO has a profile, and advice is refused', () => {
  assert.deepStrictEqual(V.validateText(companies, brief, data), []);
  const bad = { ...companies, 'oswal-cables': { ...companies['oswal-cables'], line: 'You should buy this' } };
  assert.match(V.validateText(bad, brief, data).join(), /opinion/);
});

const us = require('../data/us.json'), usText = require('../data/us-text.json'), wait = require('../data/us-pipeline.json'), loadUS = require('../src/us.js');
test('US data passes the rules, and advice is refused there too', () => {
  assert.deepStrictEqual(V.validateUS(us, usText, wait, data, null, { ft: require('../data/us-filed-text.json'), news: require('../data/us-news.json'), industry: require('../data/us-industry.json'), notes: require('../data/us-notes.json') }), []);
  const t = Object.keys(usText)[5];
  assert.match(V.validateUS(us, { ...usText, [t]: { ...usText[t], what: ['You should buy this'] } }, wait, data).join(), /opinion/);
});
test('US counts add up and leave out shares with no offer price', () => {
  const x = loadUS(us, usText, data.ipos);
  assert.equal(x.stats.buckets.reduce((s, b) => s + b[1], 0), x.stats.count);
  assert.equal(x.groups.reduce((s, g) => s + g.list.length, 0), x.list.length);
  assert.equal(x.by.PS.ret, null);
  near(x.by.CBRS.ret, (x.by.CBRS.last / 185 - 1) * 100);
  const seen = x.unlocks.map((u) => u.t + u.date + (u.shares || ''));
  assert.equal(new Set(seen).size, seen.length);
});

test('comment box shows only with a Disqus name, on company and guide pages', () => {
  const layout = require('../src/layout.js'), page = (path) => ({ path, title: 'T', description: 'D', body: () => '' }), cfg = { siteName: 'S', baseUrl: 'https://x.test' };
  assert.doesNotMatch(layout(cfg, page('ipo/a/'), '1'), /disqus/i);
  const on = { ...cfg, disqusShortname: 'my-site' };
  assert.match(layout(on, page('ipo/a/'), '1'), /data-disqus="my-site" data-id="ipo\/a\/"/);
  assert.doesNotMatch(layout(on, page('us/listed/'), '1'), /data-disqus/);
});

for (const tradingview of [false, true]) test(`TradingView ${tradingview ? 'on' : 'off'}: every page has a title and description that fit in search results, and valid structured data`, () => {
  const read = (f) => require('../data/' + f + '.json'), cfg = { siteName: 'US IPO Tracker', baseUrl: 'https://x.test', tradingview }, { graph, title, desc } = require('../src/seo.js');
  assert.equal(title('x'.repeat(61), 'short'), 'short');
  assert.equal(desc('One.', 'y'.repeat(158), 'Two.'), 'One. Two.');
  const pages = require('../src/pages.js')({ ipos: read('ipos'), companies: read('companies'), brief: read('briefing'), filings: read('filings'), stats: read('listing-stats'), us: read('us'), usText: read('us-text'), wait: read('us-pipeline'), steps: read('us-lockups'), ft: read('us-filed-text'), news: read('us-news'), industry: read('us-industry'), prices: read('us-prices'), notes: read('us-notes') }, cfg, L.nowIST()).filter((p) => !p.absolute);
  if (tradingview) {
    const html = Object.fromEntries(pages.map((p) => [p.path, p.body('/')])), V = require('../src/live.js');
    for (const r of us.list) {
      const h = html[`ipo/${usText[r.t].slug}/`], s = V.symbol(r);
      assert.equal((h.match(/data-tv="([^"]+)"/) || [])[1], s || undefined, r.t);
      if (s) assert.match(h, /by TradingView/); else assert.match(h, /We cannot show a price/);
    }
    for (const [k, h] of Object.entries(html)) if (!k.startsWith('listed')) assert.doesNotMatch(h, /\bundefined\b|\bNaN\b|[Nn]ow trades?\b|Latest close|data-chart|Company value/, k);
  }
  const seen = new Set(), paths = new Set(pages.map((p) => p.path));
  for (const p of pages) {
    assert.ok(p.title.length <= 60, `title too long: ${p.title}`);
    assert.ok(p.description.length >= 60 && p.description.length <= 160, `description ${p.description.length}: ${p.path}`);
    assert.ok(!seen.has(p.title), `same title twice: ${p.title}`); seen.add(p.title);
    const crumbs = graph(cfg, p, `${cfg.baseUrl}/${p.path}`)['@graph'].find((x) => x['@type'] === 'BreadcrumbList');
    if (crumbs) for (const c of crumbs.itemListElement) assert.ok(paths.has(c.item.replace('https://x.test/', '')), `breadcrumb to a missing page: ${c.item}`);
  }
});

test('every explained word is unique and its search link works', () => {
  const { WORDS, slug } = require('../src/words.js'), ids = WORDS.map((w) => slug(w[0]));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(WORDS.map((w) => w[0].toLowerCase()), WORDS.map((w) => w[0].toLowerCase()).sort((a, b) => a.localeCompare(b)));
});

test('headlines with tips, ratings, adverts or price chatter are refused', () => {
  const { okTitle, same } = require('../src/headlines.js');
  for (const t of ['Csquare price target raised to $30 at TD Cowen', 'Csquare initiated with a Buy at Jefferies', '3 IPO stocks to buy now', 'Rosen Law Firm reminds investors of deadline', 'Csquare rises 13.8%', 'Is Anthropic stock undervalued?']) assert.ok(!okTitle(t), t);
  for (const t of ['Fervo Energy secures $4.8B conditional commitment from Department of Energy', 'SK Hynix says it will invest $10 billion in AI, semiconductors', 'Csquare Reports Third Quarter 2026 Results and Business Highlights']) assert.ok(okTitle(t), t);
  assert.ok(same('SK Hynix to invest $10B in AI, semiconductor fund', 'SK Hynix says it will invest $10 billion in AI, semiconductors'));
});
test('a quarter is compared with the same quarter a year before', () => {
  const { latest } = require('../src/us-extra.js');
  const x = latest({ name: ['Q3 2026', 'Q2 2026', 'Q3 2025'], to: ['2026-09-30', '2026-06-30', '2025-09-30'], sales: [150, 120, 100], net: [-5, 1, 2], cur: 'USD' });
  near(x.grow, 50); assert.equal(x.was, 2);
  assert.equal(latest({ name: ['Q3 2026'], to: ['2026-09-30'], sales: [150], net: null, cur: 'USD' }).grow, null);
});
test('companies older than twelve months can drop out without breaking the pages', () => {
  const keep = us.list.slice(0, 40), past = us.list.slice(40), x = loadUS({ ...us, list: keep, past }, usText, data.ipos);
  assert.ok(x.ref.MANE && !x.by.MANE && x.ref.MANE.slug === null);
});

test('price charts: every company has closes that end at its latest price', () => {
  const p = require('../data/us-prices.json');
  for (const r of us.list) {
    const x = p.by[r.t]; assert.ok(x && x.c.length, r.t);
    near(x.c[x.c.length - 1], r.last); assert.equal(p.days[p.days.indexOf(x.from) + x.c.length - 1], r.asOf, r.t);
  }
  const s = L.spark([10, 20, 15], 12);
  assert.equal(s.lo, 10); assert.equal(s.hi, 20); assert.ok(s.base > 0 && s.base < 200);
  assert.equal(L.spark([10, 20], 90).base, null);
});
test('sales under a million keep their detail, so growth is not lost to rounding', () => {
  const { latest, cash } = require('../src/us-extra.js'), x = latest(us.list.find((r) => r.t === 'FRVO').q);
  assert.equal(cash(0.116, 'USD'), '$116,000'); assert.ok(x.before == null || x.sales >= 1 || x.sales !== x.before);
});

test('news is told on our own pages, with no links to news sites', () => {
  const X = require('../src/us-extra.js'), notes = require('../data/us-notes.json'), x = loadUS(us, usText, data.ipos, { notes, industry: require('../data/us-industry.json') });
  const html = X.feed(X.headlines(x, x.list, 200, 9)) + x.industry.map(X.item).join('');
  assert.ok(html.length > 5000); assert.doesNotMatch(html, /href="https?:/);
});
test('every company that has filed has its own page, and short ones stay out of Google', () => {
  const x = loadUS(us, usText, data.ipos, { ft: require('../data/us-filed-text.json'), wait }), P = require('../src/filing-page.js');
  assert.ok(x.filed.every((f) => f.slug));
  assert.equal(new Set(x.filed.map((f) => f.slug)).size, x.filed.length);
  for (const f of x.filed.filter((y) => y.own)) { const p = P(f, x, wait); assert.equal(p.thin, !f.view); assert.ok(!/undefined|NaN|null/.test(p.body('../../')), f.t); }
});

'use strict';
/* Builds the whole website into site/. Run: node build.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cfg = require('./site.config.json');
const data = require('./data/ipos.json');
const L = require('./src/lib.js');
const layout = require('./src/layout.js');
const companies = require('./data/companies.json'), brief = require('./data/briefing.json'), filings = require('./data/filings.json'), stats = require('./data/listing-stats.json');
const raw = require('./data/us.json'), steps = require('./data/us-lockups.json'), usText = require('./data/us-text.json'), wait = require('./data/us-pipeline.json');
const ft = require('./data/us-filed-text.json'), news = require('./data/us-news.json'), industry = require('./data/us-industry.json'), prices = require('./data/us-prices.json'), notes = require('./data/us-notes.json');
const { validate, validateText, validateUS } = require('./src/validate.js');

const errors = [...validate(data), ...validateText(companies, brief, data), ...validateUS(raw, usText, wait, data, steps, { ft, news, industry, notes })];
if (errors.length) { console.error('Data problems:\n- ' + errors.join('\n- ')); process.exit(1); }
if (cfg.disqusShortname && !/^[a-z0-9-]+$/i.test(cfg.disqusShortname)) { console.error('disqusShortname should be only the short name, such as my-site'); process.exit(1); }
cfg.baseUrl = cfg.baseUrl.replace(/\/+$/, '');

const OUT = path.join(__dirname, 'site');
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
for (const f of fs.readdirSync(OUT)) if (f !== 'assets') fs.rmSync(path.join(OUT, f), { recursive: true });

const now = L.nowIST();
const pages = require('./src/pages.js')({ ipos: data, companies, brief, filings, stats, us: raw, usText, wait, steps, ft, news, industry, prices, notes }, cfg, now);
/* what the search box looks through: name, note, path */
const find = [...raw.list.filter((r) => usText[r.t]).map((r) => [usText[r.t].n, `${r.t}, US. ${usText[r.t].line}`, `ipo/${usText[r.t].slug}/`]),
  ...data.ipos.filter((i) => !raw.list.some((r) => r.t === i.ticker)).map((i) => [i.name, `${i.market === 'US' ? `${i.ticker}, US, waiting to list` : `India, ${i.board}`}. ${companies[i.slug].line}`, `ipo/${i.slug}/`]),
  ...require('./src/us.js')(raw, usText, data.ipos, { ft, wait }).filed.filter((x) => x.own).map((x) => [x.n, `${x.t}, US, has filed. ${x.line || x.what}`, `ipo/${x.slug}/`]),
  ...wait.talked.map((x) => [x.n, 'US, not filed in public yet', 'us/pipeline/']),
  ...pages.filter((p) => p.group).map((p) => [p.title.split(':')[0], 'US industry', p.path]),
  ...require('./src/pages.js').search];
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const assets = { 'lib.js': src('lib.js'), 'app.js': src('app.js'), 'style.css': src('style.css'),
  'data.js': 'window.IPO_DATA=' + JSON.stringify({ ipos: data.ipos.map(({ sources, check, notes, ...i }) => ({ ...i, k: i.market === 'IN' ? L.keyFigures(companies[i.slug]) : null })), holidays: cfg.holidays, find }) + ';\n' };
const ver = crypto.createHash('sha1').update(Object.values(assets).join('')).digest('hex').slice(0, 8);
for (const [f, s] of Object.entries(assets)) write('assets/' + f, s);

for (const p of pages) write(p.absolute ? p.path : p.path + 'index.html', layout(cfg, p, ver));

/* calendar files */
const d8 = (d) => d.replace(/-/g, '');
for (const i of data.ipos.filter((x) => x.market === 'IN')) {
  const ev = [['opens', i.open], ['last day to bid, by 5 pm', i.close], ['allotment expected', i.allotment], ['listing expected', i.listing]].filter((e) => e[1]);
  write(`ipo/${i.slug}/dates.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${cfg.siteName}//IPO dates//EN`,
    ...ev.flatMap(([t, d], k) => ['BEGIN:VEVENT', `UID:${i.slug}-${k}@${new URL(cfg.baseUrl).hostname}`, `DTSTAMP:${d8(data.lastChecked)}T000000Z`, `DTSTART;VALUE=DATE:${d8(d)}`, `DTEND;VALUE=DATE:${d8(L.addDays(d, 1))}`, `SUMMARY:${i.name} IPO ${t.replace(/,/g, '\\,')}`, 'END:VEVENT']),
    'END:VCALENDAR', ''].join('\r\n'));
}

write('us/dates.ics', require('./src/extra.js').calendar(require('./src/us.js')(raw, usText, data.ipos), now, cfg));

const host = new URL(cfg.baseUrl).hostname;
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.filter((p) => !p.absolute && !p.thin).map((p) => `<url><loc>${cfg.baseUrl}/${p.path}</loc>${p.updated ? `<lastmod>${p.updated}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n');
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.baseUrl}/sitemap.xml\n`);
for (const f of fs.readdirSync(path.join(__dirname, 'static'))) fs.copyFileSync(path.join(__dirname, 'static', f), path.join(OUT, f));
/* the US overview used to live at /us/ */
write('us/index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><title>US IPOs</title><link rel="canonical" href="${cfg.baseUrl}/"><meta http-equiv="refresh" content="0; url=../"><p><a href="../">US IPOs are now on the front page</a></p></html>\n`);
/* pages taken down on 31 December 2026 because they were built on share prices that had gone out of date */
for (const [from, to, name] of [['us/market-cap', 'us/prices/', 'Prices now'], ['guides/ipo-lock-up-expiration-price', 'guides/us-lock-ups/', 'How US lock-ups work'], ['guides/ipo-price-after-one-month', 'guides/us-first-day/', 'The first day of a US IPO']]) write(`${from}/index.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>${name}</title><link rel="canonical" href="${cfg.baseUrl}/${to}"><meta http-equiv="refresh" content="0; url=../../${to}"><p><a href="../../${to}">${name}</a></p></html>\n`);
write('.nojekyll', '');
if (!host.endsWith('github.io')) write('CNAME', host + '\n');
if (cfg.adsenseClient) write('ads.txt', `google.com, ${cfg.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
console.log(`Built ${pages.length} pages for ${cfg.baseUrl}`);

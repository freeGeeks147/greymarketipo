'use strict';
/* Builds the whole website into site/. Run: node build.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cfg = require('./site.config.json');
const data = require('./data/ipos.json');
const L = require('./src/lib.js');
const layout = require('./src/layout.js');
const companies = require('./data/companies.json'), brief = require('./data/briefing.json'), filings = require('./data/filings.json'), stats = require('./data/listing-stats.json');
const raw = require('./data/us.json'), usText = require('./data/us-text.json'), wait = require('./data/us-pipeline.json');
const { validate, validateText, validateUS } = require('./src/validate.js');

const errors = [...validate(data), ...validateText(companies, brief, data), ...validateUS(raw, usText, wait, data)];
if (errors.length) { console.error('Data problems:\n- ' + errors.join('\n- ')); process.exit(1); }
if (cfg.disqusShortname && !/^[a-z0-9-]+$/i.test(cfg.disqusShortname)) { console.error('disqusShortname should be only the short name, such as my-site'); process.exit(1); }
cfg.baseUrl = cfg.baseUrl.replace(/\/+$/, '');

const OUT = path.join(__dirname, 'site');
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
for (const f of fs.readdirSync(OUT)) if (f !== 'assets') fs.rmSync(path.join(OUT, f), { recursive: true });

const now = L.nowIST();
const pages = require('./src/pages.js')({ ipos: data, companies, brief, filings, stats, us: raw, usText, wait }, cfg, now);
/* what the search box looks through: name, note, path */
const find = [...raw.list.filter((r) => usText[r.t]).map((r) => [usText[r.t].n, `${r.t}, US. ${usText[r.t].line}`, `ipo/${usText[r.t].slug}/`]),
  ...data.ipos.filter((i) => !raw.list.some((r) => r.t === i.ticker)).map((i) => [i.name, `${i.market === 'US' ? `${i.ticker}, US, waiting to list` : `India, ${i.board}`}. ${companies[i.slug].line}`, `ipo/${i.slug}/`]),
  ...wait.filed.filter((x) => !x.slug).concat(wait.talked).map((x) => [x.n, `${x.t ? x.t + ', ' : ''}US, waiting to list`, 'us/pipeline/']),
  ...pages.filter((p) => p.group).map((p) => [p.title.split(':')[0], 'US industry', p.path]),
  ...pages.filter((p) => /^(guides|tools)\/./.test(p.path)).map((p) => [p.title.split(':')[0], p.path.startsWith('g') ? 'Guide' : 'Calculator', p.path])];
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

const host = new URL(cfg.baseUrl).hostname;
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.filter((p) => !p.absolute).map((p) => `<url><loc>${cfg.baseUrl}/${p.path}</loc><lastmod>${data.lastChecked}</lastmod></url>`).join('\n') + '\n</urlset>\n');
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.baseUrl}/sitemap.xml\n`);
write('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#10241d"/><rect x="5" y="12" width="11" height="8" rx="2" fill="#22a578"/><rect x="17" y="12" width="6" height="8" rx="2" fill="#d98a00"/><rect x="24" y="12" width="4" height="8" rx="2" fill="#c07ac7"/></svg>\n');
write('.nojekyll', '');
if (!host.endsWith('github.io')) write('CNAME', host + '\n');
if (cfg.adsenseClient) write('ads.txt', `google.com, ${cfg.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
console.log(`Built ${pages.length} pages for ${cfg.baseUrl}`);

'use strict';
/* Paused on 28 Dec 2026. Stock Analysis does not allow bots or scripts to collect its data (stockanalysis.com/terms-of-use).
   Do not remove this stop to keep using that site: move the script to a source that permits automated use first. */
console.error('Paused: the price source does not allow automated collection. See the note at the top of scripts/us-update.js.');
process.exit(1);

/* Refreshes data/us.json (every company that listed in the US in the last twelve months, with prices, accounts, quarterly
   results and lock-ups, and every company that has filed and not listed), data/us-news.json (headlines and report links)
   and data/us-prices.json (closing prices for the charts).
   Run: node scripts/us-update.js [folder of saved pages]     Words are kept apart, in data/us-text.json and data/us-filed-text.json. */
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const OUT = path.join(__dirname, '..', 'data', 'us.json'), HOST = 'https://stockanalysis.com';
const NEWS = path.join(__dirname, '..', 'data', 'us-news.json'), { okTitle, report, same, about } = require('../src/headlines.js');
const PRICES = path.join(__dirname, '..', 'data', 'us-prices.json');
/* companies the guides use as examples: their figures are kept after the twelve months */
const GUIDE = ['ANT', 'BOBS', 'BSP', 'CBRS', 'CSQR', 'INIO', 'MANE', 'SPCX'];
const TODAY = new Date().toISOString().slice(0, 10), YEAR = +TODAY.slice(0, 4), SINCE = `${YEAR - 1}${TODAY.slice(4)}`, dir = process.argv[2];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, name) {
  const f = dir && path.join(dir, name + '.html');
  if (f && fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let n = 0; n < 3; n++) {
    const s = await new Promise((r) => execFile('curl', ['-sfL', '-m', '25', url], { maxBuffer: 2e7 }, (e, o) => r(e ? '' : o)));
    if (s) { if (f) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); } return s; }
    await wait(1500);
  }
  return '';
}
/* Reads one plain value (object, list, text, number) out of a page. Nothing from the page is ever run. */
function read(s, i) {
  const ws = () => { while (/\s/.test(s[i])) i++; };
  const str = () => { let j = i + 1; while (s[j] !== '"') { if (s[j] === '\\') j++; j++; } const r = s.slice(i, j + 1); i = j + 1; try { return JSON.parse(r); } catch { return r.slice(1, -1); } };
  const val = () => {
    ws();
    if (s[i] === '{') { i++; const o = {}; ws(); while (s[i] !== '}') { ws(); let k; if (s[i] === '"') k = str(); else { k = /^[\w$]+/.exec(s.slice(i, i + 90))[0]; i += k.length; } ws(); i++; o[k] = val(); ws(); if (s[i] === ',') i++; ws(); } i++; return o; }
    if (s[i] === '[') { i++; const a = []; ws(); while (s[i] !== ']') { a.push(val()); ws(); if (s[i] === ',') i++; ws(); } i++; return a; }
    if (s[i] === '"') return str();
    if (s.startsWith('void 0', i)) { i += 6; return null; }
    const t = /^[-\w.+!]+/.exec(s.slice(i, i + 60))[0]; i += t.length;
    return t === 'null' ? null : t === 'true' || t === '!0' ? true : t === 'false' || t === '!1' ? false : Number(t);
  };
  return val();
}
const after = (s, key, from = 0) => { const i = s.indexOf(key, from); return i < 0 ? null : read(s, i + key.length); };
const lists = (s, re) => [...s.matchAll(re)].flatMap((m) => read(s, m.index + m[0].length));
const m1 = (s, re) => (s.match(re) || [])[1];
const mil = (v) => (v == null ? null : Math.abs(v) >= 1e8 ? Math.round(v / 1e6) : Math.abs(v) >= 1e7 ? Math.round(v / 1e5) / 10 : Math.abs(v) >= 1e6 ? Math.round(v / 1e4) / 100 : Math.round(v / 1e3) / 1e3);

function money(s) {
  const at = s.indexOf('{id:"revenue-income"'), cb = s.indexOf('{id:"cash-debt"');
  if (at < 0) return null;
  const d = after(s, 'data:', at), t = after(s, 'ttm:', at), all = lists(s, /datekey:(?=\[)/g);
  const n = Math.max(...Object.values(d).map((v) => (v || []).length));
  const years = [...s.matchAll(/datekey:(?=\[)/g)].map((m) => read(s, m.index + 8)).filter((k) => k.length >= n).sort((a, b) => a.length - b.length)[0];
  const heads = [...new Set([...s.matchAll(/>\s*FY (20\d\d)\s*</g)].map((m) => m[1]))];
  const c = cb > 0 ? after(s, 'ttm:', cb) : null, f = lists(s, /ttm:(?=\{datekey:"[^"]+",ncfo:)/g).length ? read(s, s.search(/\{datekey:"[^"]+",ncfo:/)) : null;
  const ys = heads.length >= n ? heads.slice(0, n) : years ? years.slice(0, n).map((k) => k.slice(0, 4)) : null;
  if (!ys) return { note: [n, heads, all.length] };
  const keep = ys.map((y, k) => k).filter((k) => k < 3 && +ys[k] >= YEAR - 4).reverse(), row = (v) => (v && v.some((x) => x) ? keep.map((k) => mil(v[k])) : null);
  return { cur: m1(s, /financial:"(\w+)"/) || 'USD', years: keep.map((k) => ys[k]), sales: row(d.revenue), op: row(d.opinc), net: row(d.netinccmn),
    latest: t && { to: t.datekey, sales: mil(t.revenue), op: mil(t.opinc), net: mil(t.netinccmn) }, cash: c && mil(c.cashAndInvestments), debt: c && mil(c.debt), fcf: f && mil(f.fcf) };
}

const iso = (t) => { const d = new Date(String(t).replace(/,? \d+:.*$/, '') + ' UTC'); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
/* The last six quarters (or half years), newest first */
function quarters(s) {
  const at = s.indexOf('{id:"revenue-income"'); if (at < 0) return null;
  const d = after(s, 'data:', at), k = s.indexOf(',fiscalQuarter:', at); if (!d || k < 0) return null;
  const part = after(s, 'fiscalQuarter:', at), fy = read(s, s.lastIndexOf('fiscalYear:[', k) + 11), to = read(s, s.lastIndexOf('datekey:[', k) + 8);
  const row = (v) => (v && v.some((x) => x) ? to.slice(0, 6).map((x, i) => mil(v[i])) : null);
  return !to.length ? null : halves({ to: to.slice(0, 6), name: to.slice(0, 6).map((x, i) => `${part[i]} ${fy[i]}`), sales: row(d.revenue), op: row(d.opinc), net: row(d.netinccmn), cur: m1(s, /financial:"(\w+)"/) || 'USD' });
}
/* Some companies report every six months. The source then shows two quarters with the same figures, each half of the real one. Put them back together. */
function halves(q) {
  const n = q.to.length, eq = (v, i) => !v || v[i] === v[i + 1], out = { to: [], name: [], sales: q.sales && [], op: q.op && [], net: q.net && [], cur: q.cur };
  const twin = (i) => i + 1 < n && /^Q[24]/.test(q.name[i]) && /^Q[13]/.test(q.name[i + 1]) && (q.net || q.op) && eq(q.sales, i) && eq(q.op, i) && eq(q.net, i);
  if (!q.to.some((x, i) => twin(i))) return q;
  for (let i = 0; i < n; i++) {
    const two = twin(i), [p, y] = q.name[i].split(' ');
    if (!two && /^Q[24]/.test(p) && q.name[i + 1] !== `Q${p[1] - 1} ${y}`) continue; /* half of a half year whose other part is missing */
    out.to.push(q.to[i]); out.name.push(two ? `H${p[1] / 2} ${y}` : q.name[i]);
    for (const k of ['sales', 'op', 'net']) if (out[k]) out[k].push(q[k][i] == null ? null : two ? Math.round(q[k][i] * 2000) / 1000 : q[k][i]);
    if (two) i++;
  }
  return out;
}
/* Headlines and company reports from a company's page. Titles, dates and links only. */
/* Stories that are newer than our own summaries, with their opening lines, for whoever writes data/us-notes.json. Kept out of the repository. */
const QUEUE = [], NOTES = path.join(__dirname, '..', 'data', 'us-notes.json'), TOLD = fs.existsSync(NOTES) ? JSON.parse(fs.readFileSync(NOTES, 'utf8')) : { checked: SINCE, by: {} };
function stories(p, name, t) {
  const at = p.indexOf('news:{exp:'), v = at < 0 ? [] : after(p, 'data:', at) || [], own = about(name), news = [], reports = [];
  for (const x of v) {
    const d = iso(x.time), title = String(x.title || '').trim(), url = /^\//.test(x.url || '') ? HOST + x.url : x.url; if (!d || !/^https:\/\//.test(url || '')) continue;
    if (x.source === 'Filings') { const [kind, period] = report(title); if (kind) reports.push({ d, kind, period, url }); continue; }
    if (d >= SINCE && x.source !== 'Transcripts' && okTitle(title) && own(title) && !news.some((n) => Math.abs(new Date(n.d) - new Date(d)) < 3 * 864e5 && same(n.title, title))) {
      news.push({ d, title, src: x.source, url });
      if (d >= TOLD.checked && !(TOLD.by[t] || []).some((n) => n.url === url)) QUEUE.push(`${t} | ${d} | ${x.source} | ${title} | ${String(x.text || '').slice(0, 400)} | ${url}`);
    }
  }
  return { news: news.slice(0, 6), reports: reports.slice(0, 6) };
}

(async () => {
  const file = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f + '.json'), 'utf8')), text = file('us-text'), ft = file('us-filed-text'), wp = file('us-pipeline'), told = Object.fromEntries([...wp.filed, ...wp.withdrawn].map((o) => [o.t, o]));
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { list: [] }, was = Object.fromEntries(old.list.map((o) => [o.t, o]));
  const oldNews = fs.existsSync(NEWS) ? JSON.parse(fs.readFileSync(NEWS, 'utf8')) : { by: {} }, by = {}, prices = {}, keepPrices = {};
  const oldPrices = fs.existsSync(PRICES) ? JSON.parse(fs.readFileSync(PRICES, 'utf8')) : { by: {} };
  const [y, y0, l, f] = await Promise.all([get(`${HOST}/ipos/${YEAR}/`, 'y1'), get(`${HOST}/ipos/${YEAR - 1}/`, 'y0'), get(HOST + '/ipos/lockups/', 'lock'), get(HOST + '/ipos/filings/', 'fil')]);
  const all = [...lists(y, /\bdata:(?=\[\{s:)/g), ...lists(y0, /\bdata:(?=\[\{s:)/g)].filter((x) => x.ipoDate >= SINCE), locks = lists(l, /\b\w+Data:(?=\[\{s:)/g), filed = lists(f, /initialData:(?=\[\{s:)/g);
  if (all.length < 50) throw new Error('The list of IPOs could not be read. Nothing was changed.');
  /* $10 offers are nearly all blank-cheque companies */
  const want = all.filter((x) => x.ipoPrice && x.ipoPrice !== 10 && !x.s.includes('=')), out = [];
  const one = async (x) => {
    const u = `${HOST}/stocks/${x.s.toLowerCase()}/`, k = x.s.toLowerCase();
    const [p, h, fin, qp, st] = await Promise.all([get(u, 's/' + k), get(`${HOST}/api/symbol/s/${x.s}/history?range=1Y&period=Daily`, 's/' + k + '-d'), get(u + 'financials/', 's/' + k + '-f'), get(u + 'financials/?p=quarterly', 's/' + k + '-q'), get(u + 'statistics/', 's/' + k + '-s')]);
    if (p) by[x.s] = stories(p, (text[x.s] || {}).n || x.n, x.s); else if (oldNews.by[x.s]) by[x.s] = oldNews.by[x.s];
    const due = iso(m1(p, /earningsDate:"([^"]+)"/) || '');
    const info = Object.fromEntries((after(p, 'infoTable:') || []).map((r) => [r.t, r.v]));
    let v = []; try { v = JSON.parse(h).data.filter((d) => d.t >= x.ipoDate && d.c > 0); } catch { /* keep yesterday's */ }
    const top = v[0] || {}, first = v[v.length - 1] || {}, whole = first.t === x.ipoDate, own = (id) => +m1(st, new RegExp(`id:"${id}"[^}]*?value:"([\\d.]+)%"`)) || null;
    if (v.length) prices[x.s] = v; else if (oldPrices.by[x.s]) keepPrices[x.s] = oldPrices.by[x.s];
    if (!v.length && was[x.s]) return out.push(was[x.s]); /* page did not load: keep what we had */
    out.push({ t: x.s, n: x.n, date: x.ipoDate, offer: x.ipoPrice, last: top.c || x.ippc, asOf: top.t, chg: v.length > 1 ? top.ch : null, prev: v.length > 1 ? v[1].c : null, vol: Math.round(top.v) || null, day1: whole ? first.c : null, hi: whole ? Math.max(...v.map((d) => d.h || d.c)) : null, lo: whole ? Math.min(...v.map((d) => d.l || d.c)) : null,
      own: st ? { inst: own('sharesInstitutions'), insider: own('sharesInsiders') } : (was[x.s] || {}).own || null,
      mc: mil(+m1(p, /marketCap:(\d+)/)), staff: +(info.Employees || '').replace(/,/g, '') || null, ex: info['Stock Exchange'] || null, industry: info.Industry || null, cik: m1(p, /cik:"0*(\d+)"/) || null, fin: fin ? money(fin) : (was[x.s] || {}).fin || null, q: qp ? quarters(qp) : (was[x.s] || {}).q || null, due: due && due >= TODAY ? due : null });
  };
  for (let i = 0; i < want.length; i += 5) { await Promise.all(want.slice(i, i + 5).map(one)); if (!dir) await wait(700); }
  out.sort((a, b) => b.date.localeCompare(a.date) || a.t.localeCompare(b.t));
  const mine = new Set(out.map((o) => o.t));
  const unlocks = locks.filter((x) => x.lockupDate && mine.has(x.s)).map((x) => ({ t: x.s, date: x.lockupDate, shares: x.lockupShares, url: /^https:\/\/www\.sec\.gov\//.test(x.lockupFilingUrl || '') ? x.lockupFilingUrl : null }));
  const wasP = Object.fromEntries((old.pipeline || []).map((o) => [o.t, o])), pipeline = [], listed = new Set(all.map((x) => x.s));
  const wants = filed.filter((x) => !/^\$?10\.00$/.test(x.ipoPriceRange || '') && !/Acqui|SPAC\b/i.test(x.n) && x.filingDate >= SINCE && !listed.has(x.s));
  const filer = async (x) => {
    const p = await get(`${HOST}/stocks/${x.s.toLowerCase()}/`, 'p/' + x.s.toLowerCase());
    if (!p) return pipeline.push(wasP[x.s] || { t: x.s, n: x.n, filed: x.filingDate, range: x.ipoPriceRange || null, shares: x.sharesOffered || null });
    const info = Object.fromEntries((after(p, 'infoTable:') || []).map((r) => [r.t, r.v])), c = (after(p, 'financialChart:') || []).filter((r) => r.revenue != null || r.earnings != null).pop();
    by[x.s] = stories(p, (ft[x.s] || told[x.s] || {}).n || x.n, x.s);
    pipeline.push({ t: x.s, n: x.n, filed: x.filingDate, range: x.ipoPriceRange || null, shares: x.sharesOffered || null, paper: m1(p, /\{url:"(https:\/\/www\.sec\.gov\/Archives\/[^"]+)"[^{}]*IPO Registration Document/), industry: info.Industry || null, country: info.Country || m1(p, /country:"([^"]+)"/) || null, staff: +String(info.Employees || '').replace(/,/g, '') || null,
      cik: m1(p, /cik:"0*(\d+)"/) || null, fin: c ? { year: String(c.year), sales: mil(c.revenue), net: mil(c.earnings), cur: m1(p, /financial:"(\w+)"/) || 'USD' } : null });
  };
  for (let i = 0; i < wants.length; i += 6) { await Promise.all(wants.slice(i, i + 6).map(filer)); if (!dir) await wait(700); }
  pipeline.sort((a, b) => b.filed.localeCompare(a.filed) || a.t.localeCompare(b.t));
  if (out.length < old.list.filter((o) => o.date >= SINCE).length * 0.9) throw new Error('Far fewer companies than last time. Nothing was changed.');
  fs.writeFileSync(OUT, JSON.stringify({ since: SINCE, past: [...(old.past || []), ...old.list].filter((o) => GUIDE.includes(o.t) && !mine.has(o.t)), asOf: out.map((o) => o.asOf || '').sort().pop(), source: { name: 'Stock Analysis', url: `${HOST}/ipos/${YEAR}/` }, count: { all: all.length, filed: filed.length }, list: out, unlocks, pipeline }, null, 1).replace(/\n\s+(-?[\d.]+|null|"\d{4}")(?=,?\n)/g, ' $1').replace(/([\d"l]) *\n\s+\]/g, '$1 ]') + '\n');
  fs.writeFileSync(NEWS, JSON.stringify({ checked: TODAY, by: Object.fromEntries(Object.entries(by).filter(([, v]) => v.news.length || v.reports.length).sort(([a], [b]) => a.localeCompare(b))) }, null, 1) + '\n');
  /* closing prices, oldest first, against one list of trading days */
  const days = [...new Set([...oldPrices.days || [], ...Object.values(prices).flatMap((v) => v.map((d) => d.t))])].filter((d) => d >= SINCE).sort(), row = {};
  for (const [t, v] of Object.entries(prices)) { const on = Object.fromEntries(v.map((d) => [d.t, d.c])), a = days.indexOf(v[v.length - 1].t); row[t] = { from: days[a], c: days.slice(a, days.indexOf(v[0].t) + 1).map((d) => on[d] || null) }; }
  const lines = Object.entries({ ...keepPrices, ...row }).sort(([a], [b]) => a.localeCompare(b)).map(([t, v]) => `${JSON.stringify(t)}: ${JSON.stringify(v)}`);
  fs.writeFileSync(PRICES, `{ "days": ${JSON.stringify(days)},\n"by": {\n${lines.join(',\n')}\n} }\n`);
  fs.writeFileSync(path.join(__dirname, '..', '.news-queue.txt'), QUEUE.sort().join('\n') + '\n');
  if (QUEUE.length) console.log(`${QUEUE.length} new stories in .news-queue.txt to sum up in data/us-notes.json.`);
  const need = out.filter((o) => !text[o.t]).map((o) => o.t);
  console.log(`${out.length} companies, ${unlocks.length} lock-up dates, ${pipeline.length} filings.` + (need.length ? ` Write an entry in data/us-text.json for: ${need.join(', ')}.` : ''));
  const nf = pipeline.filter((o) => !ft[o.t] && !told[o.t]).map((o) => o.t), gone = old.list.filter((o) => !mine.has(o.t)).map((o) => o.t);
  if (nf.length) console.log(`Write an entry in data/us-filed-text.json for: ${nf.join(', ')}.`);
  if (gone.length) console.log(`Past twelve months, no longer shown: ${gone.join(', ')}. Take links to them out of the text.`);
})().catch((e) => { console.error(e.message); process.exit(1); });

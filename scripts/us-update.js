'use strict';
/* Refreshes data/us.json: every company that listed in the US this year, with prices, accounts and lock-ups.
   Run: node scripts/us-update.js [folder of saved pages]     Words are kept apart, in data/us-text.json. */
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const OUT = path.join(__dirname, '..', 'data', 'us.json'), HOST = 'https://stockanalysis.com';
const YEAR = 2026, dir = process.argv[2];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, name) {
  const f = dir && path.join(dir, name + '.html');
  if (f && fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let n = 0; n < 3; n++) {
    const s = await new Promise((r) => execFile('curl', ['-sfL', '-m', '25', url], { maxBuffer: 2e7 }, (e, o) => r(e ? '' : o)));
    if (s) { if (f) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, s); } return s; }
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
const mil = (v) => (v == null ? null : Math.abs(v) >= 1e8 ? Math.round(v / 1e6) : Math.round(v / 1e5) / 10);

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

(async () => {
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { list: [] }, was = Object.fromEntries(old.list.map((o) => [o.t, o]));
  const [y, l, f] = await Promise.all([get(`${HOST}/ipos/${YEAR}/`, 'y26'), get(HOST + '/ipos/lockups/', 'lock'), get(HOST + '/ipos/filings/', 'fil')]);
  const all = lists(y, /\bdata:(?=\[\{s:)/g), locks = lists(l, /\b\w+Data:(?=\[\{s:)/g), filed = lists(f, /initialData:(?=\[\{s:)/g);
  if (all.length < 50) throw new Error('The list of IPOs could not be read. Nothing was changed.');
  /* $10 offers are nearly all blank-cheque companies */
  const want = all.filter((x) => x.ipoPrice && x.ipoPrice !== 10 && !x.s.includes('=')), out = [];
  const one = async (x) => {
    const u = `${HOST}/stocks/${x.s.toLowerCase()}/`, k = x.s.toLowerCase();
    const [p, h, fin] = await Promise.all([get(u, 's/' + k), get(u + 'history/', 's/' + k + '-h'), get(u + 'financials/', 's/' + k + '-f')]);
    const info = Object.fromEntries((after(p, 'infoTable:') || []).map((r) => [r.t, r.v])), at = h.indexOf('data:{cols:'), v = at < 0 ? null : after(h, 'data:', at).v;
    const r = v || [[], [], [], [], []], z = r[0].length - 1, whole = r[0][z] === x.ipoDate;
    if (!v && was[x.s]) return out.push(was[x.s]); /* page did not load: keep what we had */
    out.push({ t: x.s, n: x.n, date: x.ipoDate, offer: x.ipoPrice, last: r[4][0] || x.ippc, asOf: r[0][0], day1: whole ? r[4][z] : null, hi: +m1(h, /h52:([\d.]+)/) || (whole ? Math.max(...r[2]) : null), lo: +m1(h, /l52:([\d.]+)/) || (whole ? Math.min(...r[3]) : null),
      mc: mil(+m1(p, /marketCap:(\d+)/)), staff: +(info.Employees || '').replace(/,/g, '') || null, ex: info['Stock Exchange'] || null, industry: info.Industry || null, cik: m1(p, /cik:"0*(\d+)"/) || null, fin: fin ? money(fin) : null });
  };
  for (let i = 0; i < want.length; i += 6) { await Promise.all(want.slice(i, i + 6).map(one)); if (!dir) await wait(700); }
  out.sort((a, b) => b.date.localeCompare(a.date) || a.t.localeCompare(b.t));
  const mine = new Set(out.map((o) => o.t));
  const unlocks = locks.filter((x) => x.lockupDate && mine.has(x.s)).map((x) => ({ t: x.s, date: x.lockupDate, shares: x.lockupShares, url: /^https:\/\/www\.sec\.gov\//.test(x.lockupFilingUrl || '') ? x.lockupFilingUrl : null }));
  const pipeline = filed.filter((x) => !/10\.00/.test(x.ipoPriceRange || '') && !/Acqui|SPAC\b/i.test(x.n) && x.filingDate >= `${YEAR}-07`).map((x) => ({ t: x.s, n: x.n, filed: x.filingDate, range: x.ipoPriceRange || null, shares: x.sharesOffered || null }));
  if (out.length < old.list.length * 0.9) throw new Error('Far fewer companies than last time. Nothing was changed.');
  fs.writeFileSync(OUT, JSON.stringify({ year: YEAR, asOf: out.map((o) => o.asOf || '').sort().pop(), source: { name: 'Stock Analysis', url: `${HOST}/ipos/${YEAR}/` }, count: { all: all.length, filed: filed.length }, list: out, unlocks, pipeline }, null, 1).replace(/\n\s+(-?[\d.]+|null|"\d{4}")(?=,?\n)/g, ' $1').replace(/([\d"l]) *\n\s+\]/g, '$1 ]') + '\n');
  const text = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'us-text.json'), 'utf8'));
  const need = out.filter((o) => !text[o.t]).map((o) => o.t);
  console.log(`${out.length} companies, ${unlocks.length} lock-up dates, ${pipeline.length} filings.` + (need.length ? ` Write an entry in data/us-text.json for: ${need.join(', ')}` : ''));
})().catch((e) => { console.error(e.message); process.exit(1); });

'use strict';
/* Redraws the PNG logo files in static/ from static/favicon.svg. Needs Playwright. Run only when the logo or name changes. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const S = path.join(__dirname, '..', 'static'), name = require('../site.config.json').siteName;
const svg = fs.readFileSync(path.join(S, 'favicon.svg'), 'utf8'), square = svg.replace('rx="7"', 'rx="0"');
const font = fs.readFileSync(path.join(__dirname, '../site/assets/fonts/archivo-latin.woff2')).toString('base64');
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:400 800;font-stretch:75% 125%}*{margin:0;box-sizing:border-box}svg{display:block;width:100%;height:100%}body{font-family:A;font-stretch:115%;letter-spacing:-.02em}`;
const words = name.replace(/ (\S+)$/, ' <span style="font-weight:500">$1</span>');
(async () => {
  const b = await chromium.launch();
  const shot = async (file, w, h, html, clear) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<style>${css}</style>${html}`); await p.evaluate(() => document.fonts.load('800 20px A')); await p.waitForTimeout(150); const buf = await p.screenshot({ omitBackground: !!clear }); if (file) fs.writeFileSync(path.join(S, file), buf); await p.close(); return buf; };
  const tile = (n, x) => `<div style="width:${n}px;height:${n}px">${x}</div>`;
  await shot('apple-touch-icon.png', 180, 180, tile(180, square));
  await shot('icon-512.png', 512, 512, tile(512, square));
  await shot('logo.png', 1090, 220, `<div style="display:flex;align-items:center;gap:34px;height:220px;padding:0 20px;font-weight:800;font-size:98px;color:#10241d;white-space:nowrap"><div style="width:170px;height:170px;flex:none">${svg}</div><div>${words}</div></div>`, true);
  await shot('share.png', 1200, 630, `<div style="width:1200px;height:630px;background:#10241d;color:#fff;padding:80px 84px;display:flex;flex-direction:column;justify-content:space-between"><div style="display:flex;align-items:center;gap:26px;font-weight:800;font-size:56px"><div style="width:92px;height:92px">${svg}</div><div>${words}</div></div><div style="font-weight:750;font-size:82px;line-height:1.06;max-width:980px">What every new US listing does, and what it trades at now</div><div style="font-size:33px;color:#b9cdc3;letter-spacing:0;font-stretch:100%">Prices, accounts and lock-up dates. Indian IPOs too.</div></div>`);
  /* favicon.ico holds one 48 px PNG */
  const png = await shot(null, 48, 48, tile(48, svg), true), h = Buffer.alloc(22);
  h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 48; h[7] = 48; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(S, 'favicon.ico'), Buffer.concat([h, png]));
  await b.close();
})();

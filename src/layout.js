'use strict';
const { esc } = require('./lib.js');
const TOP = [['us', 'us/', 'US IPOs'], ['in', 'india/', 'India IPOs'], ['guides', 'guides/', 'Guides'], ['tools', 'tools/', 'Calculators']];
const SUB = {
  us: [['us/', 'Overview'], ['us/listed/', 'All 2026 listings'], ['us/industries/', 'Industries'], ['us/pipeline/', 'Waiting to list'], ['us/lockups/', 'Lock-ups'], ['guides/us-ipos-from-india/', 'Buying from India']],
  in: [['india/', 'Mainboard'], ['sme/', 'SME'], ['allotment/', 'Allotment'], ['listed/', 'How they opened'], ['filings/', 'Upcoming'], ['unlocks/', 'Lock-ins'], ['compare/', 'Compare']]
};

/* page: {path, title, description, body, jsonld, script} ; path '' is home, 'india/' is /india/ */
module.exports = function layout(cfg, page, ver) {
  const depth = page.path.split('/').length - 1;
  const base = page.absolute ? new URL(cfg.baseUrl).pathname.replace(/\/?$/, '/') : '../'.repeat(depth) || './';
  const url = `${cfg.baseUrl}/${page.path}`;
  const sec = page.nav || (/^(india|sme|allotment|listed|filings|unlocks|compare)\//.test(page.path) ? 'in' : (/^(guides|tools)\//.exec(page.path) || [])[1]);
  const link = (p, t, on) => `<a href="${base}${p}"${on ? ' aria-current="page"' : ''}>${t}</a>`;
  const contact = cfg.contactEmail ? `<a href="${base}contact/">Contact</a>` : '';
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.absolute ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">\n` : ''}<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}assets/style.css?v=${ver}">
${cfg.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>\n` : ''}${page.jsonld ? `<script type="application/ld+json">${JSON.stringify(page.jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body data-base="${base}">
<a class="skip" href="#main">Skip to content</a>
<div class="notice"><div class="wrap">We are not registered with SEBI. This site shows facts, not advice on what to buy. <a href="${base}disclaimer/">Read the disclaimer</a></div></div>
<header class="top"><div class="wrap"><a class="brand" href="${base}">${esc(cfg.siteName)}<i></i></a>
<nav class="main" aria-label="Main">${TOP.map(([k, p, t]) => link(p, t, k === sec)).join('')}</nav>
<form class="find" role="search" action="${base}us/listed/" hidden><input type="search" aria-label="Find a company" placeholder="Find a company or ticker" autocomplete="off"><ul hidden></ul></form></div>
${SUB[sec] ? `<nav class="sub" aria-label="${sec === 'us' ? 'US IPOs' : 'India IPOs'}"><div class="wrap">${SUB[sec].map(([p, t]) => link(p, t, page.path === p || (p === 'us/industries/' && page.group))).join('')}</div></nav>` : ''}</header>
<main id="main" class="wrap">
${page.body(base)}
</main>
<footer><div class="wrap"><nav aria-label="Footer"><a href="${base}about/">About and sources</a><a href="${base}disclaimer/">Disclaimer</a><a href="${base}privacy/">Privacy</a><a href="${base}us/listed/">US listings</a><a href="${base}us/lockups/">US lock-ups</a><a href="${base}india/">India IPOs</a><a href="${base}guides/glossary/">Glossary</a>${contact}</nav>
<p>${esc(cfg.siteName)} is an independent information site. It is not a SEBI-registered research analyst or investment adviser, and has no link with SEBI, NSE, BSE, the SEC or any company listed here. Check every figure in the prospectus before you apply.</p></div></footer>
<script src="${base}assets/lib.js?v=${ver}"></script>
<script src="${base}assets/data.js?v=${ver}"></script>
<script src="${base}assets/app.js?v=${ver}"></script>
</body>
</html>
`;
};

'use strict';
const { esc } = require('./lib.js');
const NAV = [['', 'This week'], ['india/', 'Mainboard'], ['sme/', 'SME'], ['us/', 'US'], ['allotment/', 'Allotment'], ['listed/', 'Listings'], ['filings/', 'Upcoming'], ['guides/', 'Guides'], ['tools/', 'Calculators']];

/* page: {path, title, description, body, jsonld, script} ; path '' is home, 'india/' is /india/ */
module.exports = function layout(cfg, page, ver) {
  const depth = page.path.split('/').length - 1;
  const base = page.absolute ? new URL(cfg.baseUrl).pathname.replace(/\/?$/, '/') : '../'.repeat(depth) || './';
  const url = `${cfg.baseUrl}/${page.path}`;
  const here = (p) => (p === '' ? page.path === '' : page.path.startsWith(p));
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
<nav class="main" aria-label="Main">${NAV.map(([p, t]) => `<a href="${base}${p}"${here(p) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div></header>
<main id="main" class="wrap">
${page.body(base)}
</main>
<footer><div class="wrap"><nav aria-label="Footer"><a href="${base}about/">About and sources</a><a href="${base}disclaimer/">Disclaimer</a><a href="${base}privacy/">Privacy</a><a href="${base}compare/">Compare IPOs</a><a href="${base}unlocks/">When early investors can sell</a><a href="${base}guides/glossary/">Glossary</a>${contact}</nav>
<p>${esc(cfg.siteName)} is an independent information site. It is not a SEBI-registered research analyst or investment adviser, and has no link with SEBI, NSE, BSE, the SEC or any company listed here. Check every figure in the prospectus before you apply.</p></div></footer>
<script src="${base}assets/lib.js?v=${ver}"></script>
<script src="${base}assets/data.js?v=${ver}"></script>
<script src="${base}assets/app.js?v=${ver}"></script>
</body>
</html>
`;
};

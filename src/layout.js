'use strict';
const { esc, fmt } = require('./lib.js');
const { graph } = require('./seo.js');
/* the logo, same drawing as static/favicon.svg */
const MARK = require('fs').readFileSync(require('path').join(__dirname, '../static/favicon.svg'), 'utf8').trim().replace('<svg ', '<svg aria-hidden="true" width="30" height="30" ');
const TOP = [['us', '', 'US IPOs'], ['in', 'india/', 'India IPOs'], ['guides', 'guides/', 'Guides'], ['tools', 'tools/', 'Tools'], ['start', 'start/', 'Start here']];
const SUB = {
  us: [['', 'Overview'], ['us/listed/', 'Recent IPOs'], ...(require('../site.config.json').tradingview ? [['us/prices/', 'Prices now']] : []), ['us/pipeline/', 'Upcoming IPOs'], ['us/results/', 'Quarterly'], ['us/announcements/', 'Announcements'], ['us/news/', 'News'], ['us/industries/', 'By industry'], ['us/lockups/', 'Lock-up dates'], ['guides/us-ipos-from-india/', 'How to buy']],
  in: [['india/', 'Mainboard'], ['sme/', 'SME'], ['allotment/', 'Allotment'], ['listed/', 'Listing prices'], ['filings/', 'Upcoming'], ['unlocks/', 'Lock-in dates'], ['compare/', 'Compare']]
};

/* Pages whose own sums use the last prices we could collect. They point to the live table at the top. */
const DATED = /^(us\/market-cap|guides\/(us-ipos-2026|ipo-price-after-one-month|us-first-day|profitable-ipos-2026|us-ipos-from-india|us-ipo-gmp))\/$/;
const live = (page, base, cfg) => {
  const h = page.body(base);
  return cfg.tradingview && DATED.test(page.path) ? h.replace(/(<p class="lead">.*?<\/p>)/s, `$1<p>The prices in this page are from 24 December 2026. <a href="${base}us/prices/">See prices now</a></p>`) : h;
};

/* Comment section. Nothing loads from Disqus until the reader scrolls near it. */
const comments = (cfg, page, url) => (!cfg.disqusShortname || !/^(ipo|guides)\/./.test(page.path) || /glossary/.test(page.path) ? '' : `<section class="talk"><h2>Questions and comments</h2>
<p>Ask about the business, the dates or the accounts, or tell us about a mistake. Every comment is read before it appears.</p>
<p><b>No account needed.</b> Write your comment, enter a name and email, then tick "I'd rather post as a guest".</p>
<p><small>Not allowed: tips to buy or sell, price targets, phone numbers, and Telegram or WhatsApp links. Never post your PAN, demat or bank details. Comments are readers' own views, not ours.</small></p>
<button class="btn" type="button" data-disqus="${esc(cfg.disqusShortname)}" data-id="${esc(page.path)}" data-url="${esc(url)}" data-title="${esc(page.title)}">Read or write comments</button>
<p><small>Comments run on Disqus, which may set cookies and show ads.</small></p><div id="disqus_thread" aria-live="polite"></div><noscript><p>Comments need JavaScript.</p></noscript></section>
`);

/* page: {path, title, description, body, jsonld, script} ; path '' is home, 'india/' is /india/ */
module.exports = function layout(cfg, page, ver) {
  const depth = page.path.split('/').length - 1;
  const base = page.absolute ? new URL(cfg.baseUrl).pathname.replace(/\/?$/, '/') : '../'.repeat(depth) || './';
  const url = `${cfg.baseUrl}/${page.path}`;
  const sec = page.nav || (/^(india|sme|allotment|listed|filings|unlocks|compare)\//.test(page.path) ? 'in' : (/^(guides|tools)\//.exec(page.path) || [])[1]);
  const link = (p, t, on) => `<a href="${base}${p}"${on ? ' aria-current="page"' : ''}>${t}</a>`;
  const contact = cfg.contactEmail ? `<a href="${base}contact/">Contact</a>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>document.documentElement.className="js"</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.absolute || page.thin ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="${page.kind === 'Article' ? 'article' : 'website'}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<meta property="og:image" content="${cfg.baseUrl}/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(cfg.siteName)} logo">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b6647">
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">\n` : ''}<link rel="icon" href="${base}favicon.ico" sizes="48x48">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="preload" href="${base}assets/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/style.css?v=${ver}">
${cfg.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>\n` : ''}${!page.absolute ? `<script type="application/ld+json">${JSON.stringify(graph(cfg, page, url)).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body data-base="${base}">
<a class="skip" href="#main">Skip to content</a>
<div class="notice"><div class="wrap">We are not registered with SEBI. This site shows facts, not advice on what to buy. <a href="${base}disclaimer/">Read the disclaimer</a></div></div>
<header class="top"><div class="wrap"><a class="brand" href="${base}">${MARK}<span>${esc(cfg.siteName).replace(/ (\S+)$/, ' <span>$1</span>')}</span></a>
<nav class="main" aria-label="Main">${TOP.map(([k, p, t]) => link(p, t, k === sec)).join('')}</nav>
<form class="find" role="search" action="${base}us/listed/"><input type="search" aria-label="Find a company or a word" placeholder="Find a company or a word" autocomplete="off"><ul hidden></ul></form></div>
${SUB[sec] ? `<nav class="sub" aria-label="${sec === 'us' ? 'US IPOs' : 'India IPOs'}"><div class="wrap">${SUB[sec].map(([p, t]) => link(p, t, page.path === p || (p === 'us/industries/' && page.group) || (/lockups|announcements/.test(p) && page.path.startsWith(p)))).join('')}</div></nav>` : ''}</header>
<main id="main" class="wrap">
${live(page, base, cfg)}
${page.kind === 'Article' ? `<p class="made"><small>By ${esc(cfg.siteName)}${page.updated ? `. Updated ${fmt(page.updated, 'year')}` : ''}. Facts are gathered, and text is drafted, with the help of AI software. <a href="${base}about/">How we work and check</a></small></p>\n` : ''}${comments(cfg, page, url)}</main>
<footer><div class="wrap"><nav aria-label="Footer"><a href="${base}about/">About and sources</a><a href="${base}disclaimer/">Disclaimer</a><a href="${base}privacy/">Privacy</a><a href="${base}us/listed/">US listings</a><a href="${base}us/lockups/">US lock-ups</a><a href="${base}us/pipeline/">Upcoming US IPOs</a><a href="${base}india/">India IPOs</a><a href="${base}allotment/">IPO allotment</a><a href="${base}us/results/">Quarterly reports</a><a href="${base}us/announcements/">Company announcements</a><a href="${base}us/news/">IPO news</a><a href="${base}guides/glossary/">Glossary</a>${contact}<a href="${base}start/">New to IPOs? Start here</a></nav>
${cfg.developer ? `<p>Developed by <a href="${base}about/">${esc(cfg.developer)}</a></p>\n` : ''}<p>${esc(cfg.siteName)} is an independent information site. It is not a SEBI-registered research analyst or investment adviser, and has no link with any government, SEBI, NSE, BSE, the SEC or any company listed here. Check every figure in the prospectus before you apply.</p></div></footer>
<script src="${base}assets/lib.js?v=${ver}"></script>
<script src="${base}assets/data.js?v=${ver}"></script>
<script src="${base}assets/app.js?v=${ver}"></script>
</body>
</html>
`;
};

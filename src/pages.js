'use strict';
const L = require('./lib.js');
const { esc, fmt } = L;
const ipoPage = require('./ipo-page.js');
const { table } = ipoPage;
const U = require('./us.js'), UP = require('./us-pages.js');
const GUIDES = [...require('./guides-us.js'), ...require('./guides.js')].sort((a, b) => !!b.us - !!a.us || /from-india/.test(b.path) - /from-india/.test(a.path));
const REG = require('./registrars.json');

const TOOLS = [
  ['tools/money-planner/', 'Money planner', 'Choose the IPOs you want and see how much cash is blocked on each day.'],
  ['tools/allotment-odds/', 'Allotment odds', 'Your chance of getting a lot, with one or several family applications.'],
  ['tools/listing-profit/', 'Profit after tax and charges', 'What is left if you sell, and the price at which you break even.'],
  ['tools/us-ipo-cost/', 'US IPO cost from India', 'Tax collected at source, currency costs and the opening jump, in one sum.']
];
const guideLinks = (g) => g.map((x) => [x.path, x.name, x.blurb]);
const links = (arr, base) => `<ul class="links">${arr.map(([p, t, d]) => `<li><a href="${base}${p}">${t}</a><small>${d}</small></li>`).join('')}</ul>`;
const crumb = (base, p, t) => `<p class="crumb"><a href="${base}${p}">${t}</a></p>`;
const KEY = '<p class="key"><span><i class="k-bid"></i>Bidding open</span><span><i class="k-hold"></i>Waiting: allotment, then refunds or shares</span><span><i class="k-list"></i>Expected listing day</span></p>';
const field = (id, label, value, help, attrs = '') => `<label class="field"><span>${label}</span><input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${value}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;

/* [text](slug-or-path) in the briefing becomes a link */
const md = (t, b) => esc(t).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, x, p) => `<a href="${b}${p.includes('/') ? p : `ipo/${p}/`}">${x}</a>`);

/* Horizontal bars: how many shares opened in each range */
function spread(s, label) {
  const max = Math.max(...s.buckets.map((x) => x[1]));
  return `<div class="spread" role="img" aria-label="${label}: ${s.buckets.map(([n, c]) => `${n}, ${c}`).join('; ')}">${s.buckets.map(([n, c]) => `<div><span>${n}</span><i class="${/Down/.test(n) ? 'c2' : /Flat/.test(n) ? 'c0' : 'c1'}" style="width:${(c / max * 100).toFixed(1)}%"></i><b>${c}</b></div>`).join('')}</div>`;
}

module.exports = function pages({ ipos: data, companies: co, brief, filings, stats, us: raw, usText, wait }, cfg, now) {
  const inAll = data.ipos.filter((i) => i.market === 'IN');
  const main = inAll.filter((i) => i.board === 'Mainboard'), sme = inAll.filter((i) => i.board === 'SME');
  const us = U(raw, usText, data.ipos);
  stats = { ...stats, us: us.stats };
  const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => (k in us.stats ? Math.abs(Math.round(us.stats[k])) : _));
  const updated = `<p><small>Last checked ${fmt(data.lastChecked, 'year')}. Dates can change at short notice.</small></p>`;
  const view = (name, html) => `<div data-view="${name}">${html}</div>`;
  const P = [];
  const slugOf = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const glance = (list, b) => `<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th class="n">Income, last year</th><th class="n">Change</th><th class="n">Profit, last year</th><th class="n">Borrowings, latest</th><th class="n">Promoters hold after</th></tr></thead><tbody>${list.map((i) => [i, L.keyFigures(co[i.slug])]).filter((x) => x[1]).map(([i, k]) => `<tr><th scope="row"><a href="${b}ipo/${i.slug}/">${esc(i.name)}</a></th><td class="n" data-l="Income, last year">₹${L.num(k.income, 0)} crore</td><td class="n" data-l="Change">${L.pct(k.growth)}</td><td class="n" data-l="Profit, last year">₹${L.num(k.profit, 1)} crore</td><td class="n" data-l="Borrowings, latest">₹${L.num(k.debt, 0)} crore</td><td class="n" data-l="Promoters hold after">${k.hold ? k.hold + '%' : 'Not confirmed'}</td></tr>`).join('')}</tbody></table></div><p><small>Year to March 2026.</small></p>`;

  const ctx = { inAll, co, stats, us };
  P.push({ path: '', title: `${cfg.siteName}: US and Indian IPOs, explained`,
    description: 'Every company that listed in the US this year and every IPO open in India: what it does, what its accounts show and what the share has done.',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, url: cfg.baseUrl + '/' },
    body: (b) => `<div class="front"><article class="brief"><p class="date">${fmt(brief.date, 'year')}</p><h1>${esc(fill(brief.us.title))}</h1>
${brief.us.paras.map((p) => `<p>${md(fill(p), b)}</p>`).join('')}<p><a class="btn" href="${b}us/listed/">All ${us.list.length} US listings</a></p></article>
<aside><h2>US insiders can sell next</h2>${UP.next(us, now, 4, b)}<p><a href="${b}us/lockups/">All dates</a></p></aside></div>
<h2>US listings by industry</h2>${UP.tiles(us, b)}
<div class="cols"><section><h2>Up most since the offer</h2>${UP.ends(UP.best(us, 5), b)}</section><section><h2>Down most since the offer</h2>${UP.ends(UP.worst(us, 5), b)}</section></div>${UP.asOf(us)}
<section class="land"><p class="crumb"><a href="${b}india/">India IPOs</a></p><div class="front"><article class="brief"><h2>${esc(brief.title)}</h2>
${brief.paras.map((p) => `<p>${md(p, b)}</p>`).join('')}</article>
<aside><h2>Next dates in India</h2>${view('agenda', L.agenda(inAll, now, b))}</aside></div>
<div class="trio">${brief.more.map(([t, p]) => `<section><h2>${esc(t)}</h2><p>${md(p, b)}</p></section>`).join('')}</div>
${view('home', L.groups(inAll.filter((i) => ['open', 'soon'].includes(L.status(i, now).key)), now, b))}
<h2>When your money is tied up</h2><p>Each row runs from the first day of bidding to listing.</p><div class="panel">${view('timeline', L.timeline(inAll, now, b))}${KEY}</div>${updated}</section>
<h2>Worth a read</h2>${links(guideLinks([...GUIDES.filter((g) => g.us).slice(0, 4), ...GUIDES.filter((g) => !g.us).slice(0, 2)]), b)}
<h2>Work out your own numbers</h2>${links(TOOLS, b)}` });

  P.push({ path: 'india/', title: 'Mainboard IPOs in India: open, upcoming and recently listed', description: 'Mainboard IPOs on NSE and BSE with bidding dates, price band, smallest bid, issue size and listing date.',
    body: (b) => `<h1>Mainboard IPOs in India</h1><p class="lead">Larger companies listing on NSE and BSE. A retail bid can be up to ₹2 lakh.</p>${view('main', L.groups(main, now, b))}${updated}<p><a href="${b}compare/">Compare IPOs side by side</a></p>
<h2>The accounts at a glance</h2>${glance(main, b)}` });
  P.push({ path: 'sme/', title: 'SME IPOs in India: open and upcoming, with smallest bid', description: 'SME IPOs on NSE Emerge and BSE SME with dates, price and the smallest amount you can bid.',
    body: (b) => `<h1>SME IPOs in India</h1><p class="lead">Smaller companies on NSE Emerge and BSE SME. The smallest bid is more than ₹2 lakh, and after listing you can usually trade only in whole lots.</p>${view('sme', L.groups(sme, now, b))}${updated}
<h2>The accounts at a glance</h2>${glance(sme, b)}
<p><b>A change is coming.</b> SEBI's board approved a lower minimum bid of ₹1 lakh on 22 December 2026. The present rules apply until the new ones are notified. <a href="${b}guides/sme-ipos/">What is different about SME IPOs</a></p>` });
  P.push(...UP.pages(us, wait, data, co, cfg, now, { spread, links, table, guides: GUIDES }));
  P.push({ path: 'unlocks/', title: 'Anchor lock-in expiry dates for Indian IPOs', description: 'Dates when anchor investors are allowed to sell their shares in recent Indian IPOs.',
    body: (b) => `<h1>When anchor investors can sell</h1><p class="lead">For a time after an IPO, some shareholders may not sell. When that ends, many more shares can reach the market. For American shares, see <a href="${b}us/lockups/">US lock-up dates</a>.</p>${view('unlocks', L.unlockTable(inAll, now, b))}${updated}
<h2>How the dates work</h2><p>Anchor investors must hold half their shares for 30 days from allotment and the other half for 90 days. We count from the planned allotment date, so our dates move if allotment moves.</p><p>An unlock date means shares can be sold, not that they will be.</p>` });
  const m = stats.main, sm = stats.sme, since = `${fmt(stats.from)} to ${fmt(stats.to, 'year')}`;
  const ends = (l) => table(['Company', 'Issue price', 'Opened at', 'Difference'], l.map((x) => [`${esc(x.name)}<small>${fmt(x.date)}</small>`, '₹' + L.num(x.issue), '₹' + L.num(x.list), L.pct((x.list / x.issue - 1) * 100)]));
  P.push({ path: 'listed/', title: 'How IPOs opened in 2026: listing prices and the full spread', description: `${m.count + sm.count} IPOs listed since July 2026: how many opened above, at or below the issue price, the best, the worst and the latest listings.`,
    body: (b) => `<h1>How new shares opened</h1><p class="lead">${m.count} mainboard and ${sm.count} SME IPOs listed from ${since}. The headlines go to the ones that jump. This is all of them.</p>
<div class="cols"><section><h2>Mainboard</h2>${spread(m, 'Mainboard IPOs by opening move')}<p>${m.above} opened above the issue price, ${m.below} below and ${m.flat} exactly at it. The middle one gained ${m.median}%.</p></section>
<section><h2>SME</h2>${spread(sm, 'SME IPOs by opening move')}<p>${sm.above} opened above, ${sm.below} below and ${sm.flat} exactly at it. The middle one gained ${sm.median}%. ${sm.atCap} opened at exactly 90% above, the most allowed for an SME share.</p></section></div>
<h2>The gains have been shrinking</h2><p>The typical opening gain was largest in August and has been lower each month since on the mainboard.</p>${table(['Month', 'Mainboard IPOs', 'Middle gain', 'SME IPOs', 'Middle gain'], m.months.map((x, k) => [['July', 'August', 'September', 'October', 'November', 'December to the 24th'][k], x[1], L.pct(x[2]), sm.months[k][1], L.pct(sm.months[k][2])]))}
<h2>Then what happened?</h2><p>A good opening often did not last. Of ${m.after.openedUp} mainboard shares that opened higher and have a recent price, ${m.after.belowListing} are now below where they opened, and ${m.after.belowIssue} are below the issue price itself. So anyone who bought on the first morning is down in half of those cases.</p><p><small>Prices are not adjusted for share splits or bonus shares, which can make a few falls look larger than they were.</small></p>
<div class="cols"><section><h2>Biggest jumps, mainboard</h2>${ends(m.best)}</section><section><h2>Biggest drops, mainboard</h2>${ends(m.worst)}</section></div>
<h2>Latest listings</h2><div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>Listed</th><th class="n">Issue price</th><th class="n">Opened at</th><th class="n">Difference</th><th>Source</th></tr></thead><tbody>${data.listed.map((l) => `<tr><th scope="row">${co[slugOf(l.name)] ? `<a href="${b}ipo/${slugOf(l.name)}/">${esc(l.name)}</a>` : esc(l.name)}<small>${l.board === 'SME' ? 'SME' : 'Mainboard'}</small></th><td class="nw" data-l="Listed">${fmt(l.date, 'year')}</td><td class="n" data-l="Issue price">₹${L.num(l.issue)}</td><td class="n" data-l="Opened at">₹${L.num(l.list)}${l.other ? `<br><small>or ₹${L.num(l.other)}</small>` : ''}</td><td class="n" data-l="Difference">${L.pct((l.list / l.issue - 1) * 100)}</td><td data-l="Source"><a href="${esc(l.source.url)}" rel="nofollow noopener">${esc(l.source.name)}</a></td></tr>`).join('')}</tbody></table></div>
<h2>About these figures</h2><p>The counts are ours, worked out from the <a href="${stats.source.url}" rel="nofollow noopener">${stats.source.name}</a> list of listings. We start in July because its list has few entries before that. NSE and BSE opening prices can differ by a little; where we know of two, we show both. What past IPOs did does not tell you what the next one will do.</p>` });
  P.push({ path: 'allotment/', title: 'IPO allotment status: registrar links and dates', description: 'Check IPO allotment status: which registrar handles each current IPO, a link to its status page, and the allotment date.',
    body: (b) => `<h1>Check your allotment</h1><p class="lead">The registrar decides who gets shares, and its website is where the result appears first. Find your IPO and follow the link.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>Status</th><th>Allotment</th><th>Listing</th><th>Where to check</th></tr></thead><tbody>${[...inAll].filter((i) => i.listPrice == null).sort((x, y) => (x.allotment || '9').localeCompare(y.allotment || '9')).map((i) => `<tr><th scope="row"><a href="${b}ipo/${i.slug}/">${esc(i.name)}</a></th><td class="st" data-badge="${i.slug}">${L.badge(i, now)}</td><td class="nw" data-l="Allotment">${fmt(i.allotment, 'dow')}</td><td class="nw" data-l="Listing">${fmt(i.listing, 'dow')}</td><td data-l="Where to check">${REG[i.registrar] ? `<a href="${REG[i.registrar]}" rel="nofollow noopener">${esc(i.registrar)}</a>` : esc(i.registrar || 'Not confirmed')}</td></tr>`).join('')}</tbody></table></div>${updated}
<h2>What to do on the page</h2><ol><li>Pick the company. If it is not in the list, allotment is not finished yet.</li><li>Choose PAN, application number or demat number, and type it in.</li><li>Compare "applied" with "allotted". Zero means you were not picked.</li></ol>
<p>You can also check on the exchanges: <a href="https://www.bseindia.com/investors/appli_check.aspx" rel="nofollow noopener">BSE</a> and <a href="https://www.nseindia.com/invest/check-trades-bids-verify-ipo-bids" rel="nofollow noopener">NSE</a>. We never ask for your PAN.</p>
<h2>If the money is still blocked</h2><p>The block should go by the working day after allotment. Your bank holds it, so call the bank first. If that fails, write to the registrar with your application number, then use SEBI's complaint site, SCORES.</p><p><a href="${b}guides/how-allotment-works/">How shares are handed out</a></p>` });
  P.push({ path: 'filings/', title: 'Upcoming IPOs in India: companies that have filed with SEBI', description: 'Indian companies that recently filed draft IPO papers with SEBI, with filing dates and links to the documents.',
    body: (b) => `<h1>Waiting in line</h1><p class="lead">${filings.count.main} mainboard and ${filings.count.sme} SME companies have filed draft papers and not yet opened, by one tracker's count. These are the mainboard filings since the start of November.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>What it does</th><th>Filed</th><th class="n">Reported size</th><th>Draft prospectus</th></tr></thead><tbody>${filings.list.map(([n, w, d, z, u]) => `<tr><th scope="row">${esc(n)}</th><td${w ? ' data-l="What it does"' : ''}>${esc(w)}</td><td class="nw" data-l="Filed">${fmt(d, 'year')}</td><td class="n" data-l="Reported size">${z ? `₹${L.num(z)} crore` : 'Not reported'}</td><td data-l="Draft prospectus"><a href="https://www.sebi.gov.in/sebi_data/attachdocs/${u}" rel="nofollow noopener">Open on SEBI's site</a></td></tr>`).join('')}</tbody></table></div>
<p><small>As of ${fmt(filings.asOf, 'year')}. From <a href="${filings.source.url}" rel="nofollow noopener">${esc(filings.source.name)}</a>. We have not checked the sizes against the documents.</small></p>
<h2>How long is the wait?</h2><p>Filing is the first step, not a date. SEBI reads the draft and sends questions. Once it is satisfied, the company normally has a year to open the issue. Some wait for a better market, and some never list.</p><p>The draft leaves out the price. That comes a few days before bidding opens, in a second document called the red herring prospectus.</p><p><a href="${b}guides/glossary/">IPO words in plain English</a></p>` });
  P.push({ path: 'compare/', title: 'Compare IPOs side by side', description: 'Put up to three IPOs next to each other: dates, price band, smallest bid, issue size and where the money goes.',
    body: () => `<h1>Compare IPOs</h1><p class="lead">Choose up to three Indian IPOs.</p><div class="cols" id="cmp-pick"></div><div id="cmp" style="margin-top:1.25rem"></div><noscript><p>This page needs JavaScript.</p></noscript>` });

  P.push({ path: 'tools/', title: 'IPO calculators: blocked money, allotment odds, profit and US cost', description: 'Free IPO calculators for Indian investors. Everything runs in your browser.',
    body: (b) => `<h1>Calculators</h1><p class="lead">All sums run in your browser. Nothing you type is sent to us.</p>${links(TOOLS, b)}` });
  P.push({ path: TOOLS[0][0], title: 'IPO money planner: how much cash is blocked, and when', description: 'Choose several IPOs and see how much of your money is blocked on each day, and whether your cash covers it.',
    body: (b) => `${crumb(b, 'tools/', 'Calculators')}<h1>Money planner</h1><p class="lead">When two IPOs overlap, the same money cannot be used twice. See where you would fall short.</p>
<div class="calc" data-calc="planner"><div class="panel">${field('cash', 'Cash in your bank account (₹)', 50000)}<label class="field"><span>When will you apply?</span><select id="when"><option value="last">On the last day</option><option value="first">On the first day</option></select></label><h3>IPOs and number of applications</h3><div id="picks"></div></div>
<div class="panel out" aria-live="polite" id="out"></div></div>
<h2>How we count</h2><p>Each application is for the smallest bid at the top of the price band. Money is counted as blocked from the day you apply until the working day after allotment. If allotment has no date yet, we assume the working day after bidding closes. Each application needs a different PAN.</p>` });
  P.push({ path: TOOLS[1][0], title: 'IPO allotment chance calculator for retail and family applications', description: 'Work out your chance of getting an IPO lot from the number of applications, for one or several PANs.',
    body: (b) => `${crumb(b, 'tools/', 'Calculators')}<h1>Allotment odds</h1><p class="lead">In a full issue, retail lots go by lottery. Each PAN gets one ticket, however big the bid.</p>
<div class="calc" data-calc="odds"><div class="panel">${field('times', 'Applications for each lot available', 25, 'Use the number of retail applications divided by retail lots. If you only have the retail "times subscribed" figure, use that. Your real odds may be a little better, because some people bid for several lots.')}${field('pans', 'Applications in your family, each with its own PAN and demat account', 1, '', 'max="20"')}</div><div class="panel out" aria-live="polite" id="out"></div></div>
<h2>What this leaves out</h2><p>This is for the retail part of a mainboard IPO, assuming every form is valid. Forms with a wrong PAN, a name mismatch or a UPI request that was not approved are rejected. Two applications on one PAN are also rejected.</p>` });
  P.push({ path: TOOLS[2][0], title: 'IPO listing profit calculator after tax and charges', description: 'Work out what is left after tax and charges if you sell IPO shares, and the price at which you break even.',
    body: (b) => `${crumb(b, 'tools/', 'Calculators')}<h1>Profit after tax and charges</h1><p class="lead">Try any selling price, including one below the issue price.</p>
<div class="calc" data-calc="profit"><div class="panel">${field('issue', 'Issue price (₹)', 106)}${field('qty', 'Shares allotted', 141)}${field('sell', 'Selling price (₹)', 100, 'Your own figure. We do not predict listing prices.')}${field('fees', 'Broker and demat charges for the sale (₹)', 40, 'See your broker\'s charges list.')}</div><div class="panel out" aria-live="polite" id="out"></div></div>
<h2>How we count</h2><p>For Indian shares sold on the exchange within 12 months: securities transaction tax of 0.1% of the sale, and 20% tax plus 4% cess on the gain. We leave out surcharge, small exchange fees and losses you can set off. If you hold for more than 12 months, the rate is 12.5% on gains above ₹1.25 lakh a year.</p>` });
  P.push({ path: TOOLS[3][0], title: 'US IPO cost calculator from India: TCS, currency cost and opening price', description: 'See how many US shares your rupees buy after TCS, bank charges and the gap between offer price and first trade.',
    body: (b) => `${crumb(b, 'tools/', 'Calculators')}<h1>US IPO cost from India</h1><p class="lead">How much money you need, and how many shares it really buys.</p>
<div class="calc" data-calc="us"><div class="panel"><label class="field"><span>Fill in prices from</span><select id="pick"><option value="">My own figures</option>${us.list.filter((r) => r.first && !r.unusual).sort((x, y) => x.n.localeCompare(y.n)).map((r) => `<option value="${r.offer},${r.first}"${r.t === 'SPCX' ? ' selected' : ''}>${esc(r.n)}</option>`).join('')}</select></label>${field('amount', 'Amount to invest (₹)', 200000)}${field('sent', 'Already sent abroad this financial year (₹)', 0)}${field('rate', 'Rupees for one US dollar', 90, 'An example, not today\'s rate. Type the current one.')}${field('markup', 'Bank\'s currency markup (%)', 1.5)}${field('fee', 'Transfer fee (₹)', 1000)}${field('offer', 'Offer price ($)', 135)}${field('opening', 'Price you expect to pay ($)', 150)}</div><div class="panel out" aria-live="polite" id="out"></div></div>
<h2>How we count</h2><p>Your bank collects tax at source (TCS) of 20% on investment money sent abroad above ₹10 lakh in a financial year, counting all your transfers. We apply it only to the part above ₹10 lakh. It is not an extra tax: you can set it against your income tax or claim it back, but the money is out of your hands until then.</p><p>Tax on your gains, and the foreign asset section of your tax return, are separate. Ask a chartered accountant.</p>` });

  P.push({ path: 'guides/', title: 'IPO guides in plain English, with real examples', description: 'How to read IPO accounts, what P/E really shows, how allotment works, SME rules, applying with UPI and buying US IPOs from India.', body: (b) => `<h1>Guides</h1><p class="lead">Written around real companies and this year's IPOs, not made-up ones.</p><h2>US IPOs</h2>${links(guideLinks(GUIDES.filter((g) => g.us)), b)}<h2>Indian IPOs</h2>${links(guideLinks(GUIDES.filter((g) => !g.us)), b)}` });
  GUIDES.forEach((g) => P.push({ path: g.path, nav: g.us && /from-india/.test(g.path) ? 'us' : 'guides', title: g.title, description: g.desc, body: (b) => `${crumb(b, 'guides/', 'Guides')}<div class="read"><h1>${g.name}</h1>${g.body(b, ctx)}</div>` }));

  P.push({ path: 'about/', title: `About ${cfg.siteName} and its sources`, description: 'How we collect and check IPO facts, and what we choose not to publish.',
    body: (b) => `<h1>About and sources</h1><p>${esc(cfg.siteName)} explains IPOs in India and the US for readers in India.</p>
<h2>How we check</h2><ul><li>Every Indian IPO needs at least two different sources, which are linked on its page.</li><li>US prices, accounts and lock-up dates come mostly from one data site, Stock Analysis, which takes them from company filings. Each US page links to the filing on SEC EDGAR so you can check. The larger companies also have news sources.</li><li>If sources disagree, we use the figure most of them give and say so on the page.</li><li>If we cannot confirm something, it says "Not confirmed". We do not guess.</li></ul><p>We mostly read news reports, broker sites and websites that summarise the prospectus, not the exchanges directly, so check the prospectus before you act.</p><h2>How it is made</h2><p>The facts are gathered and the text is drafted with the help of AI software, from the sources linked on each page. If you spot a mistake, trust the prospectus.</p>
<h2>What we do not publish</h2><ul><li>Ratings, or advice to apply or stay away.</li><li>Listing price predictions.</li><li><a href="${b}guides/no-grey-market-premium/">Grey market prices</a>.</li></ul>` });
  P.push({ path: 'disclaimer/', title: 'Disclaimer', description: `${cfg.siteName} is not registered with SEBI and does not give investment advice.`,
    body: () => `<h1>Disclaimer</h1><p><b>We are not registered with SEBI</b> as a research analyst, investment adviser, broker or in any other role. We are not registered with the US SEC either.</p><p>This site gives general information from public sources. Nothing on it is investment advice, a research report, a recommendation, or an offer to buy or sell any security.</p><p>Listing an IPO here does not mean we support it. The order of IPOs follows their dates, not our opinion.</p><p>The calculators give estimates from the numbers you type. They do not predict allotment or price.</p><p>We try to be accurate, but figures can be wrong or out of date. Read the prospectus on the SEBI, exchange or SEC website, and speak to a SEBI-registered adviser if you need advice. You can lose money in an IPO.</p><p>We do not take applications, handle money, or ask for your PAN, demat or bank details. We have no Telegram or WhatsApp tips group. Anyone who says otherwise is not us.</p>` });
  P.push({ path: 'privacy/', title: 'Privacy', description: `What ${cfg.siteName} does and does not collect.`,
    body: () => `<h1>Privacy</h1><p>We have no accounts and no sign-up. What you type in the calculators, your IPO checks and your notes stay in your own browser. Clearing your browser data deletes them.</p><p>Our hosting company may keep normal server logs, such as IP addresses, to run and protect the service.</p>${cfg.adsenseClient ? '<p>We show ads from Google. Google and its partners use cookies to choose and measure ads. You can change this in <a href="https://adssettings.google.com/">Google ad settings</a>.</p>' : '<p>We do not use ads or tracking cookies.</p>'}` });
  if (cfg.contactEmail) P.push({ path: 'contact/', title: 'Contact', description: 'Report a wrong figure or ask a question.', body: () => `<h1>Contact</h1><p>Found a wrong figure? Send it with a link to the source: <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p><p>We cannot tell you whether to apply for an IPO.</p>` });
  P.push({ path: '404.html', absolute: true, title: 'Page not found', description: 'Page not found', body: (b) => `<h1>Page not found</h1><p>The IPO may have been removed or the address may be wrong.</p><p><a href="${b}">Go to the front page</a></p>` });

  data.ipos.filter((i) => i.market === 'IN' || !us.by[i.ticker]).forEach((i) => P.push(ipoPage(i, co[i.slug], data, now)));
  return P;
};

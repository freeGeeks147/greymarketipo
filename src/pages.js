'use strict';
const L = require('./lib.js');
const { esc, fmt, inr, price, band, size } = L;

const CHECKLIST = [
  ['What does the company sell, and who are its biggest customers?', 'Prospectus: "Our Business" and "Risk Factors"'],
  ['Did sales and profit grow in each of the last three years?', 'Prospectus: "Restated Financial Information"'],
  ['Does it collect cash, or only book profit?', 'Prospectus: cash flow statement, operating activities'],
  ['How much debt does it have, and will this issue repay it?', 'Prospectus: "Objects of the Offer" and "Financial Indebtedness"'],
  ['Who is selling shares, and what did they pay for them?', 'Prospectus: "Capital Structure" and "Basis for Offer Price"'],
  ['How does the price compare with listed companies in the same business?', 'Prospectus: "Basis for Offer Price"'],
  ['Are there court cases against the company or its promoters?', 'Prospectus: "Outstanding Litigation"'],
  ['What would make me sell, and what loss can I accept?', 'Your own answer. Write it down before you apply']
];
const TOOLS = [
  ['tools/money-planner/', 'Money planner', 'Choose the IPOs you want and see how much cash is blocked on each day.'],
  ['tools/allotment-odds/', 'Allotment odds', 'Your chance of getting a lot, with one or several family applications.'],
  ['tools/listing-profit/', 'Profit after tax and charges', 'What is left if you sell, and the price at which you break even.'],
  ['tools/us-ipo-cost/', 'US IPO cost from India', 'Tax collected at source, currency costs and the opening jump, in one sum.']
];
const GUIDES = [
  ['guides/no-grey-market-premium/', 'Why we do not show grey market premium', 'What SEBI said in November 2026, and what to look at instead.'],
  ['guides/how-allotment-works/', 'How IPO allotment works', 'Why a bigger bid does not help a retail applicant in a full issue.'],
  ['guides/fresh-issue-vs-offer-for-sale/', 'Fresh issue or offer for sale', 'Who gets your money when you buy shares in an IPO.'],
  ['guides/us-ipos-from-india/', 'US IPOs from India', 'What an Indian resident can and cannot do, and what it costs.']
];
const links = (arr, base) => `<ul class="links">${arr.map(([p, t, d]) => `<li><a href="${base}${p}">${t}</a><small>${d}</small></li>`).join('')}</ul>`;
const crumb = (base, p, t) => `<p class="crumb"><a href="${base}${p}">${t}</a></p>`;
const KEY = '<p class="key"><span><i class="k-bid"></i>Bidding open</span><span><i class="k-hold"></i>Waiting: allotment, then refunds or shares</span><span><i class="k-list"></i>Expected listing day</span></p>';
const field = (id, label, value, help, attrs = '') => `<label class="field"><span>${label}</span><input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${value}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;

function usTable(list, base) {
  return `<div class="scroll"><table class="stack"><thead><tr><th>Company</th><th>Status</th><th class="n">Offer price</th><th class="n">First trade</th><th class="n">Difference</th><th class="n">Raised</th><th>Started trading</th></tr></thead><tbody>${list.map((i) => `<tr><th scope="row"><a href="${base}ipo/${i.slug}/">${esc(i.name)}</a><small>${esc(i.exchange)}: ${esc(i.ticker)}</small></th><td class="st">${L.badge(i, L.nowIST())}</td><td class="n" data-l="Offer price">${band(i)}</td><td class="n" data-l="First trade">${i.listPrice ? price(i, i.listPrice) : 'Not yet'}</td><td class="n" data-l="Difference">${i.listPrice ? L.pct((i.listPrice / i.high - 1) * 100) : 'Not yet'}</td><td class="n" data-l="Raised">${size(i)}</td><td class="nw" data-l="Started trading">${i.listing ? fmt(i.listing, 'year') : 'No date set'}</td></tr>`).join('')}</tbody></table></div>`;
}

function ipoPage(i, data, cfg, now) {
  const us = i.market === 'US';
  const min = L.minAmount(i);
  const facts = us
    ? [['Offer price', band(i)], ['First trade', i.listPrice ? price(i, i.listPrice) : 'Not yet'], ['Raised', size(i)], ['Exchange', i.exchange], ['Ticker', i.ticker]]
    : [['Price band', band(i)], ['Lot', i.lot ? `${L.num(i.lot)} shares` : 'Not confirmed'], ['Smallest bid', min ? inr(min) : 'Not confirmed'], ['Issue size', size(i)], ['Type', i.board], ['Exchange', i.exchange || 'Not confirmed'], ['Registrar', i.registrar || 'Not confirmed'], ['Lead managers', i.leads || 'Not confirmed']];
  const steps = us
    ? [['Priced', i.pricedOn], ['Started trading', i.listing]]
    : [['Bidding opens', i.open], ['Bidding closes, 5 pm', i.close], ['Allotment', i.allotment], ['Listing', i.listing]];
  const total = i.fresh != null && i.ofs != null ? i.fresh + i.ofs : 0;
  const share = total ? i.fresh / total * 100 : 0;
  const s = i.subscription;
  return {
    path: `ipo/${i.slug}/`,
    title: us ? `${i.name} IPO (${i.ticker}): price, dates and lock-up` : `${i.name} IPO: dates, price band, lot size and allotment`,
    description: us ? `${i.name} IPO on ${i.exchange}: offer price ${band(i)}, amount raised, first trade and lock-up dates, with sources.`
      : `${i.name} IPO opens ${fmt(i.open, 'year')} and closes ${fmt(i.close, 'year')}. Price band ${band(i)}, lot size, allotment and listing dates, with sources.`,
    body: (base) => `${crumb(base, us ? 'us/' : i.board === 'SME' ? 'sme/' : 'india/', us ? 'US IPOs' : i.board === 'SME' ? 'SME IPOs' : 'Mainboard IPOs')}
<h1>${esc(i.name)} IPO</h1>
<p class="lead"><span data-badge="${i.slug}">${L.badge(i, now)}</span> ${esc(i.business)}</p>
<div class="panel"><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
<div class="cols">
<div class="panel"><h2>Dates</h2><ol class="steps">${steps.map(([k, d]) => `<li><span>${k}</span><b>${fmt(d, 'dow')}</b></li>`).join('')}</ol>
${us ? '' : `<p><small>Allotment and listing dates are the planned ones and can change.</small></p><p><a class="btn" href="dates.ics" download="${i.slug}-ipo.ics">Add dates to my calendar</a></p>`}</div>
${us ? (i.listPrice ? `<div class="panel"><h2>The price you could really get</h2><p>The offer price was ${price(i, i.high)}. The first trade on the exchange was at ${price(i, i.listPrice)}, which is ${L.pct((i.listPrice / i.high - 1) * 100)}.</p><p>Most small investors, and nearly everyone buying from India, buy after trading starts, so the second price is the one that applies.</p><p><a href="${base}tools/us-ipo-cost/">Work out the cost from India</a></p></div>` : '')
      : total ? `<div class="panel"><h2>Where the money goes</h2><div class="split">${i.fresh ? `<i class="k-bid" style="flex:${share}"></i>` : ''}${i.ofs ? `<i class="k-list" style="flex:${100 - share}"></i>` : ''}</div>
<p class="key"><span><i class="k-bid"></i>To the company: ₹${L.num(i.fresh)} crore (${Math.round(share)}%)</span><span><i class="k-list"></i>To selling shareholders: ₹${L.num(i.ofs)} crore (${100 - Math.round(share)}%)</span></p><p><small>Before issue costs. <a href="${base}guides/fresh-issue-vs-offer-for-sale/">What this means</a></small></p></div>` : ''}
</div>
${s ? `<h2>Bids received</h2><div class="scroll"><table><thead><tr><th>Group</th><th class="n">Times the shares on offer</th></tr></thead><tbody><tr><th scope="row">Retail, up to ₹2 lakh</th><td class="n">${s.retail}</td></tr><tr><th scope="row">Large individual and other non-institutional</th><td class="n">${s.nii}</td></tr><tr><th scope="row">Institutions</th><td class="n">${s.qib}</td></tr><tr><th scope="row">All together</th><td class="n">${s.total}</td></tr></tbody></table></div><p><small>As of ${esc(s.asOf)}. <a href="${base}tools/allotment-odds/?times=${s.retail}">See what retail bids mean for your odds</a></small></p>` : ''}
${i.notes.length ? `<h2>Good to know</h2><ul>${i.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
<div class="panel" data-checklist="${i.slug}"><h2>Your own checks before you apply</h2><p>We do not rate IPOs. These questions help you decide for yourself, and each one says where to find the answer. Your ticks and notes stay in this browser.</p>
<ul class="check">${CHECKLIST.map(([q, w], k) => `<li><label><input type="checkbox" data-k="${k}"><span>${q}</span><small>${us ? w.replace(/Prospectus: .*/, 'S-1 or final prospectus on SEC EDGAR') : w}</small></label></li>`).join('')}</ul>
<label class="field"><span>My notes</span><textarea rows="3"></textarea></label></div>
<div class="panel${i.check.length ? ' warn' : ''}"><h2>Where these figures come from</h2>
${i.check.length ? `<h3>Not settled yet</h3><ul>${i.check.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
<p>${i.sources.map((x) => `<a href="${esc(x.url)}" rel="nofollow noopener">${esc(x.name)}</a>`).join(', ')}</p><p><small>Last checked ${fmt(data.lastChecked, 'year')}. The prospectus is the final word.</small></p></div>`
  };
}

module.exports = function pages(data, cfg, now) {
  const inAll = data.ipos.filter((i) => i.market === 'IN');
  const main = inAll.filter((i) => i.board === 'Mainboard'), sme = inAll.filter((i) => i.board === 'SME');
  const us = data.ipos.filter((i) => i.market === 'US');
  const updated = `<p><small>Last checked ${fmt(data.lastChecked, 'year')}. Dates can change at short notice.</small></p>`;
  const view = (name, html) => `<div data-view="${name}">${html}</div>`;
  const P = [];

  P.push({ path: '', title: `IPO timeline: Indian and US IPO dates, prices and lock-ups | ${cfg.siteName}`,
    description: 'Every open and upcoming Indian IPO on one timeline, plus US IPOs. See when bidding closes, how long your money is blocked, and when it lists.',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, url: cfg.baseUrl + '/' },
    body: (b) => `<h1>See when each IPO takes your money, and when you get it back</h1>
<p class="lead">Indian IPOs by date, with US listings below. Facts and sources only: no ratings, no tips, no grey market prices.</p>
<div class="panel">${view('timeline', L.timeline(inAll, now, b))}${KEY}</div>${updated}
${view('home', L.groups(inAll.filter((i) => ['open', 'soon'].includes(L.status(i, now).key)), now, b))}
<h2>US IPOs</h2>${usTable(us, b)}
<h2>Work out your own numbers</h2>${links(TOOLS, b)}` });

  P.push({ path: 'india/', title: 'Mainboard IPOs in India: open, upcoming and recently listed', description: 'Mainboard IPOs on NSE and BSE with bidding dates, price band, smallest bid, issue size and listing date.',
    body: (b) => `<h1>Mainboard IPOs in India</h1><p class="lead">Larger companies listing on NSE and BSE. A retail bid can be up to ₹2 lakh.</p>${view('main', L.groups(main, now, b))}${updated}<p><a href="${b}compare/">Compare IPOs side by side</a></p>` });
  P.push({ path: 'sme/', title: 'SME IPOs in India: open and upcoming, with smallest bid', description: 'SME IPOs on NSE Emerge and BSE SME with dates, price and the smallest amount you can bid.',
    body: (b) => `<h1>SME IPOs in India</h1><p class="lead">Smaller companies on NSE Emerge and BSE SME. The smallest bid is more than ₹2 lakh, and after listing you can usually trade only in whole lots.</p>${view('sme', L.groups(sme, now, b))}${updated}` });
  P.push({ path: 'us/', title: 'US IPOs for Indian investors: offer price against first trade', description: 'Recent and filed US IPOs with offer price, first trade price, amount raised and lock-up dates, explained for investors in India.',
    body: (b) => `<h1>US IPOs</h1><p class="lead">The offer price makes the news. The first trade is what most people can actually pay, so we show both.</p>${usTable(us, b)}${updated}
<h2>Buying from India</h2><p>Indian residents can send money abroad under the RBI's Liberalised Remittance Scheme and buy once the share starts trading.</p>${links([TOOLS[3], GUIDES[3], ['unlocks/', 'Share unlocks', 'Dates when insiders are allowed to sell.']], b)}` });
  P.push({ path: 'unlocks/', title: 'IPO lock-up and anchor lock-in expiry dates: India and US', description: 'Dates when anchor investors in India and insiders in the US are allowed to sell their IPO shares.',
    body: (b) => `<h1>When early investors can sell</h1><p class="lead">For a time after an IPO, some shareholders may not sell. When that ends, many more shares can reach the market.</p>${view('unlocks', L.unlockTable(data.ipos, now, b))}${updated}
<h2>How the dates work</h2><p>In India, anchor investors must hold half their shares for 30 days from allotment and the other half for 90 days. We count from the planned allotment date, so our dates move if allotment moves.</p><p>In the US, each company sets its own lock-up in the prospectus. Many run for 180 days, and some release shares in steps.</p><p>An unlock date means shares can be sold, not that they will be.</p>` });
  P.push({ path: 'listed/', title: 'Recently listed IPOs in India: issue price and listing price', description: 'Issue price, listing price and the difference for recent mainboard IPOs in India.',
    body: () => `<h1>Recent listings</h1><p class="lead">How recent mainboard IPOs opened on their first day.</p><div class="scroll"><table><thead><tr><th>Company</th><th>Listed</th><th class="n">Issue price</th><th class="n">Listing price</th><th class="n">Difference</th><th>Source</th></tr></thead><tbody>${data.listed.map((l) => `<tr><th scope="row">${esc(l.name)}</th><td class="nw">${fmt(l.date, 'year')}</td><td class="n">₹${L.num(l.issue)}</td><td class="n">₹${L.num(l.list)}${l.other ? `<br><small>or ₹${L.num(l.other)}</small>` : ''}</td><td class="n">${L.pct((l.list / l.issue - 1) * 100)}</td><td><a href="${esc(l.source.url)}" rel="nofollow noopener">${esc(l.source.name)}</a></td></tr>`).join('')}</tbody></table></div>${updated}
<p>Where two sites show different listing prices, we show both and work out the difference from the first. Check NSE or BSE before you rely on one. This list is short and recent, so it says nothing about how the next IPO will do.</p>` });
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
<div class="calc" data-calc="us"><div class="panel"><label class="field"><span>Fill in prices from</span><select id="pick"><option value="">My own figures</option>${us.filter((i) => i.listPrice).map((i) => `<option value="${i.slug}"${i.slug === 'spacex' ? ' selected' : ''}>${esc(i.name)}</option>`).join('')}</select></label>${field('amount', 'Amount to invest (₹)', 200000)}${field('sent', 'Already sent abroad this financial year (₹)', 0)}${field('rate', 'Rupees for one US dollar', 90, 'An example, not today\'s rate. Type the current one.')}${field('markup', 'Bank\'s currency markup (%)', 1.5)}${field('fee', 'Transfer fee (₹)', 1000)}${field('offer', 'Offer price ($)', 135)}${field('opening', 'Price you expect to pay ($)', 150)}</div><div class="panel out" aria-live="polite" id="out"></div></div>
<h2>How we count</h2><p>Your bank collects tax at source (TCS) of 20% on investment money sent abroad above ₹10 lakh in a financial year, counting all your transfers. We apply it only to the part above ₹10 lakh. It is not an extra tax: you can set it against your income tax or claim it back, but the money is out of your hands until then.</p><p>Tax on your gains, and the foreign asset section of your tax return, are separate. Ask a chartered accountant.</p>` });

  P.push({ path: 'guides/', title: 'IPO guides in plain English', description: 'Short guides on allotment, offer for sale, grey market premium and buying US IPOs from India.', body: (b) => `<h1>Guides</h1>${links(GUIDES, b)}` });
  P.push({ path: GUIDES[0][0], title: 'IPO grey market premium: why we do not show it', description: 'SEBI asked the market in November 2026 to stop publishing grey market premium. What it is, why we leave it out and what to look at instead.',
    body: (b) => `${crumb(b, 'guides/', 'Guides')}<h1>Why we do not show grey market premium</h1>
<p>Grey market premium, or GMP, is the extra price people say they would pay for IPO shares before listing. These deals happen outside the exchanges. No exchange records them, and nobody has to report them truthfully.</p>
<h2>What SEBI said</h2><p>On 23 November 2026 SEBI issued press release 75/2026 about "unregulated pre-listing premium". It asked registered intermediaries and market participants to stop publishing these figures on websites, apps, email, SMS and social media. SEBI described the figures as unofficial, unverified and unregulated.</p><p><a href="https://www.sebi.gov.in/sebi_data/attachdocs/nov-2026/1795441481174.pdf" rel="noopener">SEBI press release</a>, <a href="https://www.business-standard.com/markets/news/sebi-asks-market-players-to-stop-publishing-grey-market-premiums-for-ipos-126112301145_1.html" rel="noopener">Business Standard report</a></p>
<h2>What goes wrong</h2><ul><li>Websites show different figures for the same IPO on the same day.</li><li>A few people can move the figure, because no real trade has to stand behind it.</li><li>If a private deal goes bad, you have no exchange or regulator to settle it.</li></ul>
<h2>What to look at instead</h2><ul><li>How many institutions bid, and at what price. Exchanges publish this.</li><li>Who gets the money: the company or people selling out.</li><li>The price against similar listed companies, in the prospectus under "Basis for Offer Price".</li><li>How much you would lose if it lists lower. Try our <a href="${b}tools/listing-profit/">profit calculator</a> with a price below the issue price.</li></ul>` });
  P.push({ path: GUIDES[1][0], title: 'How IPO allotment works for retail investors', description: 'How the retail lottery works in an Indian IPO, why more lots do not help, and why applications are rejected.',
    body: (b) => `${crumb(b, 'guides/', 'Guides')}<h1>How IPO allotment works</h1>
<h2>If there are enough shares</h2><p>Everyone with a valid form in the retail group gets what they asked for.</p>
<h2>If there are not enough</h2><p>The registrar runs a computer lottery. Each valid application is one ticket, and a winner gets one lot. Someone who bid for 13 lots has the same chance as someone who bid for one.</p>
<h2>What does help</h2><ul><li>Bid at the cut-off price, so your form stays valid at whatever final price is set.</li><li>Apply for one lot. More only blocks more money.</li><li>Family members can each apply with their own PAN, demat account and bank account or UPI ID.</li><li>Approve the UPI request in time. Until you do, you have not applied.</li></ul>
<h2>What gets a form rejected</h2><ul><li>Two applications on one PAN.</li><li>A name or PAN that does not match the demat account.</li><li>Paying from another person's bank account or UPI ID.</li></ul><p><a href="${b}tools/allotment-odds/">Work out your odds</a></p>` });
  P.push({ path: GUIDES[2][0], title: 'Fresh issue vs offer for sale: who gets your IPO money', description: 'In a fresh issue the company gets the money. In an offer for sale existing shareholders do. How to read the split.',
    body: (b) => `${crumb(b, 'guides/', 'Guides')}<h1>Fresh issue or offer for sale</h1>
<p>An IPO can have two parts, and they send your money to different places.</p><h2>Fresh issue</h2><p>The company creates new shares and receives the money. The prospectus must say what it is for, such as a factory or repaying a loan. Each old share then owns a smaller slice of the company.</p><h2>Offer for sale</h2><p>Existing shareholders sell shares they already own. They receive the money and the company gets none.</p>
<h2>Reading the split</h2><p>An offer for sale is not bad by itself. Early investors often sell to return money to their own funds. It does raise questions the prospectus can answer: who is selling, how much they keep, and what they paid.</p>
<h2>The split in current IPOs</h2><div class="scroll"><table><thead><tr><th>Company</th><th class="n">To the company</th><th class="n">To sellers</th></tr></thead><tbody>${inAll.filter((i) => i.fresh != null && i.ofs != null).map((i) => `<tr><th scope="row"><a href="${b}ipo/${i.slug}/">${esc(i.name)}</a></th><td class="n">${Math.round(i.fresh / (i.fresh + i.ofs) * 100)}%</td><td class="n">${100 - Math.round(i.fresh / (i.fresh + i.ofs) * 100)}%</td></tr>`).join('')}</tbody></table></div>` });
  P.push({ path: GUIDES[3][0], title: 'How to buy US IPOs from India: rules, costs and limits', description: 'What Indian residents should know before buying a newly listed US share: LRS, TCS, opening price and lock-ups.',
    body: (b) => `${crumb(b, 'guides/', 'Guides')}<h1>US IPOs from India</h1>
<h2>You will usually buy after listing</h2><p>US IPO shares at the offer price go mostly to large funds and to chosen customers of the banks and brokers running the sale. From India, you would normally buy once the share trades, at the market price. For SpaceX that meant $150 at the first trade, against an offer price of $135.</p>
<h2>Sending the money</h2><p>Residents can send money abroad under the RBI's Liberalised Remittance Scheme, which has a yearly limit of $250,000 per person. For investments, the bank collects 20% tax at source on the amount above ₹10 lakh in a financial year. You can set this against your income tax.</p>
<h2>Trading hours</h2><p>US markets open at 9:30 am New York time. That is 7:00 pm in India in the US summer and 8:00 pm in winter. A new share often starts trading some time after the market opens.</p>
<h2>After you buy</h2><p>Foreign shares go in the foreign assets section of your Indian tax return, even if you made no profit. A chartered accountant can tell you how gains are taxed for you.</p><p><a href="${b}tools/us-ipo-cost/">Work out the cost</a></p>` });

  P.push({ path: 'about/', title: `About ${cfg.siteName} and its sources`, description: 'How we collect and check IPO facts, and what we choose not to publish.',
    body: (b) => `<h1>About and sources</h1><p>${esc(cfg.siteName)} puts IPO facts in date order for investors in India, for Indian and US issues.</p>
<h2>How we check</h2><ul><li>Every IPO needs at least two different sources, which are linked on its page.</li><li>If sources disagree, we use the figure most of them give and say so on the page.</li><li>If we cannot confirm something, it says "Not confirmed". We do not guess.</li></ul><p>We mostly read news reports and broker or IPO websites, not the exchanges directly, so check the prospectus before you act.</p>
<h2>What we do not publish</h2><ul><li>Ratings, or advice to apply or stay away.</li><li>Listing price predictions.</li><li><a href="${b}guides/no-grey-market-premium/">Grey market prices</a>.</li></ul>` });
  P.push({ path: 'disclaimer/', title: 'Disclaimer', description: `${cfg.siteName} is not registered with SEBI and does not give investment advice.`,
    body: () => `<h1>Disclaimer</h1><p><b>We are not registered with SEBI</b> as a research analyst, investment adviser, broker or in any other role. We are not registered with the US SEC either.</p><p>This site gives general information from public sources. Nothing on it is investment advice, a research report, a recommendation, or an offer to buy or sell any security.</p><p>Listing an IPO here does not mean we support it. The order of IPOs follows their dates, not our opinion.</p><p>The calculators give estimates from the numbers you type. They do not predict allotment or price.</p><p>We try to be accurate, but figures can be wrong or out of date. Read the prospectus on the SEBI, exchange or SEC website, and speak to a SEBI-registered adviser if you need advice. You can lose money in an IPO.</p><p>We do not take applications, handle money, or ask for your PAN, demat or bank details. We have no Telegram or WhatsApp tips group. Anyone who says otherwise is not us.</p>` });
  P.push({ path: 'privacy/', title: 'Privacy', description: `What ${cfg.siteName} does and does not collect.`,
    body: () => `<h1>Privacy</h1><p>We have no accounts and no sign-up. What you type in the calculators, your IPO checks and your notes stay in your own browser. Clearing your browser data deletes them.</p><p>Our hosting company may keep normal server logs, such as IP addresses, to run and protect the service.</p>${cfg.adsenseClient ? '<p>We show ads from Google. Google and its partners use cookies to choose and measure ads. You can change this in <a href="https://adssettings.google.com/">Google ad settings</a>.</p>' : '<p>We do not use ads or tracking cookies.</p>'}` });
  if (cfg.contactEmail) P.push({ path: 'contact/', title: 'Contact', description: 'Report a wrong figure or ask a question.', body: () => `<h1>Contact</h1><p>Found a wrong figure? Send it with a link to the source: <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p><p>We cannot tell you whether to apply for an IPO.</p>` });
  P.push({ path: '404.html', absolute: true, title: 'Page not found', description: 'Page not found', body: (b) => `<h1>Page not found</h1><p>The IPO may have been removed or the address may be wrong.</p><p><a href="${b}">Go to the timeline</a></p>` });

  data.ipos.forEach((i) => P.push(ipoPage(i, data, cfg, now)));
  return P;
};

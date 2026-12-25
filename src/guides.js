'use strict';
/* Long-form guides. Each has path, title, blurb, page title, description and body(base, ctx). */
const L = require('./lib.js');
const { esc } = L;
const { table } = require('./ipo-page.js');
const a = (b, slug, t) => `<a href="${b}ipo/${slug}/">${t}</a>`;

const GLOSSARY = [
  ['Allotment', 'The step where the registrar decides who gets shares. It usually happens on the working day after bidding closes.'],
  ['Anchor investor', 'A large institution that buys shares the day before the IPO opens. It must hold half of them for 30 days and the rest for 90.'],
  ['ASBA', 'Applying through your bank so that the money stays in your account, blocked, until allotment. It keeps earning interest.'],
  ['Basis of allotment', 'A document from the registrar showing how many applied in each group and how shares were shared out.'],
  ['Book building', 'Setting the final price by collecting bids within a price band.'],
  ['Cut-off price', 'A tick-box for retail bidders that means "I will pay whatever final price is set". It keeps your bid valid.'],
  ['DRHP', 'Draft red herring prospectus. The first public document, filed with SEBI months before the IPO. It has no price.'],
  ['EBITDA', 'Profit before interest, tax, and the yearly write-down of machines and buildings. It is not cash in the bank.'],
  ['Face value', 'A nominal value printed on the share, such as ₹2 or ₹10. It has nothing to do with what the share is worth.'],
  ['Fixed price issue', 'An IPO with one price and no band. Common among SME issues.'],
  ['Fresh issue', 'New shares. The money goes to the company.'],
  ['Listing', 'The first day the share trades on an exchange, normally three working days after bidding closes.'],
  ['Lock-in or lock-up', 'A period during which certain shareholders may not sell.'],
  ['Lot', 'The number of shares you must bid for in multiples of. Bids are in whole lots.'],
  ['Market maker', 'A broker that must keep offering to buy and sell an SME share for a set period, so that trading does not dry up.'],
  ['Net worth, or shareholders\' funds', 'What the company owns less what it owes.'],
  ['NII or HNI', 'Non-institutional investor: anyone bidding for more than ₹2 lakh who is not an institution.'],
  ['Offer for sale', 'Existing shareholders selling. The money goes to them, not to the company.'],
  ['Order book', 'Work a company has won but not yet done.'],
  ['Price band', 'The range you can bid in, such as ₹100 to ₹106.'],
  ['Price-to-earnings, P/E', 'The value of the whole company divided by its yearly profit.'],
  ['Promoter', 'In India, the people or companies who control the business, usually the founders.'],
  ['QIB', 'Qualified institutional buyer: mutual funds, insurers, foreign funds and banks.'],
  ['Registrar', 'The firm that processes applications, runs the draw and sends out shares.'],
  ['Restated accounts', 'Past accounts redone on one consistent basis for the prospectus.'],
  ['RHP', 'Red herring prospectus. The near-final document, out a few days before the IPO opens. Read this one.'],
  ['SME platform', 'Separate sections of NSE (Emerge) and BSE for smaller companies, with larger minimum bids.'],
  ['Subscription', 'Bids received divided by shares on offer. "5 times" means five bids for every share.'],
  ['TCS', 'Tax collected at source. Your bank takes it when you send large sums abroad, and you claim it back in your return.'],
  ['UPI mandate', 'The request in your UPI app that blocks the money. Your application does not count until you approve it.']
];

const GUIDES = [
  { path: 'guides/pe-ratio/', name: 'Why two sites show different P/E for one IPO', blurb: 'Worked out for every IPO on this site.', title: 'IPO P/E ratio: why websites show different figures',
    desc: 'How the price-to-earnings figure of an IPO is worked out, why sites disagree, and both versions for each current IPO.',
    body: (b, x) => {
      const rows = x.inAll.map((i) => [i, L.valuation(x.co[i.slug])]).filter((r) => r[1]).sort((p, q) => p[0].name.localeCompare(q[0].name));
      return `<p class="lead">Neptune Holidays is priced at about 6 times earnings, or about 119 times. Both come from its own accounts.</p>
<p>The price-to-earnings ratio, or P/E, is the value of the whole company divided by one year of profit. At 20, you are paying ₹20 for each ₹1 the company earned in a year. The sum is easy. The argument is about which year.</p>
<h2>Two ways to pick the profit</h2><p><b>The last full year.</b> This is the profit in the audited year to March. It covers every season, but it can be nine months old.</p><p><b>The latest months, scaled up.</b> If a company earned ₹5 crore in a quarter, multiply by four and call it ₹20 crore. It is newer. But if that quarter was the best of the year, it flatters the company.</p>
<h2>Neptune, step by step</h2><p>At the issue price, ${a(b, 'neptune-holidays', 'Neptune Holidays')} is valued at ₹120 crore. In FY26 it earned ₹1.01 crore: 120 ÷ 1.01 is about 119. From April to June 2026 it earned ₹4.87 crore. Four times that is ₹19.5 crore, and 120 ÷ 19.5 is about 6.</p><p>April to June is peak season for hill holidays. So the 6 assumes that every quarter is summer.</p>
<h2>Both figures for each IPO here</h2>${table(['Company', 'On last full year', 'On latest months, scaled up'], rows.map(([i, v]) => [a(b, i.slug, esc(i.name)), v.pe.toFixed(1), v.latest ? v.latest.toFixed(1) : x.co[i.slug].lossInLatest ? 'Loss' : 'No later figures']))}
<p><small>We use the value of the company at the top price, counting the new shares. Listed in alphabetical order.</small></p>
<h2>What it cannot tell you</h2><ul><li>Whether the profit will last. ${a(b, 'supreet-chemicals', 'Supreet Chemicals')} had a one-off item in its latest quarter that will not show up every time.</li><li>How much debt sits behind the profit.</li><li>What is normal in that trade. A software firm and a rice mill do not belong on the same scale.</li></ul>`;
    } },
  { path: 'guides/reading-accounts/', name: 'Read an IPO\'s accounts in ten minutes', blurb: 'Five things to look for, with real companies as examples.', title: 'How to read IPO accounts: five checks with real examples',
    desc: 'Five simple checks on the accounts in an IPO prospectus, using companies that opened in December 2026.',
    body: (b) => `<p class="lead">You do not need to be an accountant. You need the page called "Summary of Restated Financial Information" and five questions.</p>
<h2>1. Did profit grow because sales grew?</h2><p>${a(b, 'utazzo-services', 'Utazzo Services')} more than quadrupled its profit in FY26, while income rose 10%. That means costs fell or margins widened. It may last or it may not, so find the line that changed.</p>
<h2>2. How much is left from each ₹100?</h2><p>Divide profit by income. ${a(b, 'shriram-food-industry', 'Shriram Food')} keeps about ₹2.35. ${a(b, 'anjali-labtech', 'Anjali Labtech')} keeps about ₹32. Thin margins leave little room for a bad month. Very fat ones attract rivals.</p>
<h2>3. Is there a one-off in the latest quarter?</h2><p>Search the document for "exceptional". At ${a(b, 'supreet-chemicals', 'Supreet Chemicals')}, ₹13.7 crore of the ₹34.3 crore pre-tax profit for April to June 2026 was a one-off.</p>
<h2>4. Is debt rising faster than sales?</h2><p>At ${a(b, 'oswal-cables', 'Oswal Cables')}, income rose 24% between FY24 and FY26, and borrowings more than doubled. Then ask what the loans paid for. A new plant is one thing; unpaid customer bills are another.</p>
<h2>5. Does the profit turn into cash?</h2><p>Find "net cash from operating activities" in the cash flow statement and put it next to profit for the same year. If profit is positive year after year and this is negative, customers may be slow to pay. ${a(b, 'transline-technologies', 'Transline')} was owed ₹113 crore in June 2026 and had another ₹147 crore of work not yet billed.</p>
<h2>A trap: comparing three months with a year</h2><p>Many summaries put a June quarter next to full years in one table. Our charts show part-years in a paler colour so that you do not read a short period as a collapse.</p>` },
  { path: 'guides/how-allotment-works/', name: 'How shares are handed out', blurb: 'The draw for small bids, and what happens to larger ones.', title: 'How IPO allotment works: retail, ₹2–10 lakh and above',
    desc: 'How the draw works in an Indian IPO for retail and larger bidders, why more lots do not help, and why applications are rejected.',
    body: (b) => `<p class="lead">In a popular IPO, a person who bids for 13 lots has the same chance as a person who bids for one.</p>
<h2>Three queues, not one</h2><p>Shares are split into groups before bidding starts, and you compete only within your group. In most mainboard issues, institutions get 50%, larger bidders 15% and retail 35%. Companies that do not meet SEBI's profit test must give institutions at least 75%, which leaves retail 10%.</p>
<h2>Retail: bids up to ₹2 lakh</h2><p>If there are enough shares, everyone gets what they asked for. If not, the registrar runs a computer draw. Each valid application is one ticket and each winner gets one lot.</p><p>Say 1,00,000 lots are set aside and 20,00,000 people apply. One in twenty gets a lot. The other nineteen get their money unblocked.</p>
<h2>₹2 lakh to ₹10 lakh, and above</h2><p>The larger-bidder share is split again: a third for bids up to ₹10 lakh and two-thirds for bids above. When there are too many bids, each part is also settled by a draw for the minimum size. Bidders here cannot use the cut-off price, and cannot cancel or lower a bid.</p>
<h2>What helps</h2><ul><li>Tick "cut-off price". If you bid lower and the final price is higher, you are out.</li><li>Bid for one lot. More only blocks more money.</li><li>Use separate PANs. Each family member can apply with their own PAN, demat account and bank account.</li><li>Approve the UPI request the same day. It lapses at 5 pm on the closing day.</li></ul>
<h2>What gets a form thrown out</h2><ul><li>Two applications on one PAN. Both are rejected.</li><li>A name or PAN that does not match the demat account.</li><li>Paying from someone else's bank account or UPI ID.</li></ul><p><a href="${b}tools/allotment-odds/">Work out your odds</a></p>` },
  { path: 'guides/apply-with-upi/', name: 'Apply for an IPO with UPI', blurb: 'From opening the app to getting your money back.', title: 'How to apply for an IPO with UPI, step by step',
    desc: 'Step by step: applying for an Indian IPO with UPI, approving the mandate, checking allotment and getting money unblocked.',
    body: (b) => `<p class="lead">It takes about five minutes. The step people miss is the last one, in the UPI app.</p>
<h2>Before you start</h2><p>You need a demat account, a PAN, and a UPI ID linked to your own bank account. UPI works for bids up to ₹5 lakh. For more, apply through your bank's website.</p>
<h2>The steps</h2><ol><li>Open your broker's app and find the IPO section.</li><li>Choose the company and the group. For up to ₹2 lakh that is retail or "individual investor".</li><li>Enter the number of lots and tick "cut-off price".</li><li>Type your UPI ID and submit.</li><li>Open your UPI app. A mandate request arrives, sometimes after a few hours. Check the name and the amount, then approve it with your PIN.</li></ol><p>The money stays in your account but you cannot spend it. If the request does not arrive by the next morning, cancel the bid and apply again.</p>
<h2>Changing your mind</h2><p>Retail bidders can change or cancel a bid until bidding closes, normally 5 pm on the last day. Brokers often stop earlier, so do not leave it to the last hour.</p>
<h2>After bidding closes</h2><p>Allotment is normally the next working day, shares or refunds the day after, and listing the day after that. If you get shares, the money is taken. If not, the block is removed. If it is still there two working days after allotment, contact your bank first, since the bank holds the block.</p>
<p>Overlapping issues can tie up the same money twice. The <a href="${b}tools/money-planner/">money planner</a> shows which days clash.</p>` },
  { path: 'guides/sme-ipos/', name: 'SME IPOs: what is different', blurb: 'Bigger bids, thinner trading and a rule change on the way.', title: 'SME IPOs in India: minimum bid, risks and the new rules',
    desc: 'What an SME IPO is and how it differs from a mainboard one: the ₹2 lakh minimum, trading in lots, wide price swings and the new SEBI rules.',
    body: (b, x) => `<p class="lead">A travel agency with 32 staff and a bag maker with two factory units are both raising money from the public this month. These are SME IPOs, and they work differently.</p>
<h2>You need more money to start</h2><p>The smallest bid today is two lots and must be more than ₹2 lakh. On 22 December 2026 SEBI's board approved cutting that to ₹1 lakh, split into four lots of about ₹25,000. It also approved trading in single shares and a rise in the minimum number of shareholders from 200 to 500. The old rules apply until SEBI notifies the new ones. <a href="https://www.businesstoday.in/markets/ipo-corner/story/sebi-cuts-sme-ipo-minimum-investment-from-rs2-lakh-to-rs1-lakh-allows-single-share-trading-575129-2026-12-22" rel="noopener">Business Today report</a></p>
<h2>Selling can be slow</h2><p>For now, SME shares trade only in whole lots. With few buyers, you may have to accept a much lower price or wait. A market maker must quote prices, but that does not promise you a good one.</p>
<h2>Less checking by SEBI</h2><p>The exchange, not SEBI, reviews an SME prospectus. Results come out every six months, not every three.</p>
<h2>First days are wilder</h2><p>Of ${x.stats.sme.count} SME shares listed since July 2026, half opened no more than ${x.stats.sme.median}% above the issue price. But ${x.stats.sme.atCap} opened at exactly 90% above, the most allowed, and ${x.stats.sme.atFloor} opened at exactly 20% below. <a href="${b}listed/">See the full picture</a></p>
<h2>Three things to look up</h2><ul><li>How big the costs are. ${a(b, 'utazzo-services', 'Utazzo Services')} expects to spend about 19% of what it raises on the issue itself.</li><li>How long the business has run at its present size.</li><li>Who bid. At ${a(b, 'neptune-holidays', 'Neptune Holidays')}, individuals took up only a quarter of their share and larger bidders filled the rest.</li></ul>` },
  { path: 'guides/fresh-issue-vs-offer-for-sale/', name: 'Fresh issue or offer for sale', blurb: 'Who gets your money, for each IPO here.', title: 'Fresh issue vs offer for sale: who gets your IPO money',
    desc: 'In a fresh issue the company gets the money. In an offer for sale existing shareholders do. How to read the split.',
    body: (b, x) => `<p class="lead">Two companies can each raise ₹400 crore on the same day, and one of them may not receive a rupee.</p>
<p>This month ${a(b, 'supreet-chemicals', 'Supreet Chemicals')} raised ₹400 crore to build a factory and repay loans. ${a(b, 'transline-technologies', 'Transline Technologies')} is raising ₹429 crore, and all of it goes to the shareholders who are selling.</p>
<h2>Fresh issue</h2><p>The company creates new shares and keeps the money. It must say what for. Because there are now more shares, each old one owns a smaller slice.</p>
<h2>Offer for sale</h2><p>Someone who already owns shares sells them to you. The number of shares does not change, and nothing reaches the company.</p>
<h2>Is an offer for sale a bad sign?</h2><p>Not by itself. A fund that backed the company ten years ago has to pay its own investors back at some point. It is different when the founders sell a large part. The prospectus shows who is selling, how much they keep and what they paid, often just a rupee or two a share.</p>
<h2>The split in IPOs on this site</h2>${table(['Company', 'To the company', 'To sellers'], x.inAll.filter((i) => i.fresh != null && i.ofs != null).map((i) => { const p = Math.round(i.fresh / (i.fresh + i.ofs) * 100); return [a(b, i.slug, esc(i.name)), p + '%', 100 - p + '%']; }))}` },
  { path: 'guides/no-grey-market-premium/', name: 'Why we do not show grey market premium', blurb: 'What SEBI said, and what to look at instead.', title: 'What is IPO GMP? Grey market premium and what SEBI said',
    desc: 'What IPO GMP (grey market premium) means, what SEBI said about it in November 2026, why we leave it out and what to look at instead.',
    body: (b) => `<p>Grey market premium, or GMP, is the extra price people say they would pay for IPO shares before listing. These deals happen outside the exchanges. No exchange records them, and nobody has to report them truthfully.</p>
<h2>What SEBI said</h2><p>On 23 November 2026 SEBI issued press release 75/2026 about "unregulated pre-listing premium". It asked registered intermediaries and market participants to stop publishing these figures on websites, apps, email, SMS and social media. SEBI described the figures as unofficial, unverified and unregulated.</p><p><a href="https://www.sebi.gov.in/sebi_data/attachdocs/nov-2026/1795441481174.pdf" rel="noopener">SEBI press release</a>, <a href="https://www.business-standard.com/markets/news/sebi-asks-market-players-to-stop-publishing-grey-market-premiums-for-ipos-126112301145_1.html" rel="noopener">Business Standard report</a></p>
<h2>What goes wrong</h2><ul><li>Websites show different figures for the same IPO on the same day.</li><li>A few people can move the figure, because no real trade has to stand behind it.</li><li>If a private deal goes bad, you have no exchange or regulator to settle it.</li></ul>
<h2>What to look at instead</h2><ul><li>How many institutions bid, and at what price. Exchanges publish this.</li><li>Who gets the money: the company or people selling out.</li><li>The price against similar listed companies, in the prospectus under "Basis for Offer Price".</li><li>How much you would lose if it lists lower. Try our <a href="${b}tools/listing-profit/">profit calculator</a> with a price below the issue price.</li></ul><p>For American listings, see <a href="${b}guides/us-ipo-gmp/">do US IPOs have a GMP?</a></p>` },
  { us: true, path: 'guides/us-ipos-from-india/', name: 'Buying US IPOs from India', blurb: 'What you can do, what it costs and when it trades.', title: 'How to buy US IPOs from India: rules, costs and limits',
    desc: 'What Indian residents should know before buying a newly listed US share: LRS, TCS, opening price and lock-ups.',
    body: (b, x) => `<p class="lead">You will almost never get the offer price. That one fact changes the sums.</p>
<h2>You buy after listing</h2><p>US IPO shares at the offer price go mostly to large funds and to chosen customers of the banks and brokers running the sale. From India you would normally buy once the share trades. For ${a(b, 'spacex', 'SpaceX')} that meant $150 at the first trade against an offer price of $135. For ${a(b, 'anthropic', 'Anthropic')} it was $111.50 against $83.</p>
<h2>How this year's new shares have done</h2><p>We looked at ${x.stats.us.count} US companies listed in 2026, leaving out offers at $10, which are nearly all blank-cheque companies. On ${L.fmt(x.stats.us.asOf)}, ${x.stats.us.below} were below their offer price and ${x.stats.us.above} were above. ${x.stats.us.halved} had lost half or more; ${x.stats.us.doubled} had more than doubled. The middle one was down ${Math.abs(x.stats.us.median).toFixed(0)}%. <a href="${x.stats.us.source.url}" rel="nofollow noopener">Prices from Stock Analysis</a></p>
<h2>Sending the money</h2><p>Residents can send money abroad under the RBI's Liberalised Remittance Scheme, up to $250,000 a year for each person. For investments, the bank collects 20% tax at source on the amount above ₹10 lakh in a financial year. You can set this against your income tax.</p>
<h2>Trading hours</h2><p>US markets open at 9:30 am New York time. That is 7:00 pm in India in the US summer and 8:00 pm in winter. A new share often starts trading some time after the market opens.</p>
<h2>Lock-ups</h2><p>Staff and early investors usually cannot sell for a time, often 180 days. When that ends, a lot of shares can reach the market. <a href="${b}us/lockups/">See the dates</a></p>
<h2>Your tax return</h2><p>Foreign shares go in the foreign assets section of your Indian return, even if you made no profit. A chartered accountant can tell you how gains are taxed for you.</p><p><a href="${b}tools/us-ipo-cost/">Work out the cost</a></p>` },
  { path: 'guides/glossary/', name: 'IPO words in plain English', blurb: `${GLOSSARY.length} terms, one or two lines each.`, title: 'IPO glossary: every term in plain English',
    desc: 'Short, plain meanings for IPO terms: ASBA, anchor, cut-off price, DRHP, RHP, NII, QIB, offer for sale and more.',
    body: () => `<dl class="points">${GLOSSARY.map(([t, d]) => `<div id="${t.toLowerCase().replace(/[^a-z]+/g, '-')}"><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` }
];
module.exports = GUIDES;

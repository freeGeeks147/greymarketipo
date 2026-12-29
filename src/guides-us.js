'use strict';
/* Guides on US IPOs. Examples come from this year's listings. */
const L = require('./lib.js');
const { table } = require('./ipo-page.js');
const { chg, usd } = require('./us-page.js');
const { esc, pct } = L;
const go = (b, r) => !r.slug ? esc(r.n) : `<a href="${b}ipo/${r.slug}/">${esc(r.n)}</a>`;

module.exports = [
  { us: true, path: 'guides/us-first-day/', name: 'Offer price, first trade, first close', blurb: 'Why the price in the news is not the price you pay.', title: 'US IPO first day: offer price, first trade, first close',
    desc: 'The difference between a US IPO\'s offer price, first trade and first close, with real examples from 2026.',
    body: (b, x) => {
      const l = x.us.list.filter((r) => r.first && r.day1 && !r.unusual).sort((p, q) => q.first / q.offer - p.first / p.offer), up = l.filter((r) => r.first > r.offer), under = up.filter((r) => r.last < r.first), c = x.us.ref.CBRS;
      return `<p class="lead">A new US share has three prices on its first day. Most headlines use the first. You can usually get only the second.</p>
<h2>The offer price</h2><p>The night before trading, the banks set one price and hand the shares to their customers, mostly large funds. ${go(b, c)} was sold at ${usd(c.offer)}.</p>
<h2>The first trade</h2><p>Next morning everyone else can bid. The exchange waits until buyers and sellers can be matched, often an hour or more after the market opens, and then the first trade happens. For ${c.n} it was ${usd(c.first)}, so someone buying then paid ${pct((c.first / c.offer - 1) * 100)} more than the funds had the night before.</p>
<h2>The first close</h2><p>This is where the day ends. ${c.n} closed at ${usd(c.day1)}: a big rise on the offer price, and a loss for anyone who bought at the first trade. News reports call that "up ${Math.round((c.day1 / c.offer - 1) * 100)}% on its first day".</p>
<h2>This year's examples</h2><p>Of ${l.length} companies where we have all three prices, ${up.length} first traded above the offer. ${x.us.tv ? `On ${L.fmt(x.us.asOf, 'year')}, ${under.length} of those ${up.length} were below that first trade.` : `${under.length} of those ${up.length} are now below that first trade.`}</p>
${x.us.tv ? table(['Company', 'Offer', 'First trade', 'First close', 'First trade to close'], l.map((r) => [go(b, r), usd(r.offer), usd(r.first), usd(r.day1), chg((r.day1 / r.first - 1) * 100)])) : table(['Company', 'Offer', 'First trade', 'First close', 'Latest', 'Since first trade'], l.map((r) => [go(b, r), usd(r.offer), usd(r.first), usd(r.day1), usd(r.last), chg((r.last / r.first - 1) * 100)]))}
<p><small>These are larger, better-known listings, not a random sample.</small></p>
<h2>What it means from India</h2><p>Your order goes in at the first trade or later. A "market" order takes whatever price is there, which can move by several dollars in seconds. A "limit" order names the most you will pay. If the price never comes down to it, you simply do not buy.</p><p><a href="${b}tools/us-ipo-cost/">Work out the full cost in rupees</a></p>`;
    } },
  { us: true, path: 'guides/us-ipo-gmp/', name: 'Do US IPOs have a GMP or a lot size?', blurb: 'Two Indian ideas that do not carry over.', title: 'US IPO GMP and lot size: do they exist?',
    desc: 'US IPOs have no GMP like Indian ones and no fixed lot size. What Americans mean by grey market, what to look at instead, and the smallest order.',
    body: (b, x) => {
      const a = x.us.ref.ANT, s = x.us.ref.SPCX, f = (r) => r.first || (r.ipo && r.ipo.listPrice);
      return `<p class="lead">No. A US IPO has no grey market premium of the Indian kind, and no fixed lot size either.</p>
<h2>Why there is no GMP</h2><p>In India there are several days between bidding and listing. Private dealers use that gap to trade applications and shares that have not been allotted yet, and the extra price they quote is called GMP.</p><p>In the US the gap is about one night. Banks set the price in the evening, hand out the shares, and trading starts the next day. There is little time for a private market to form. Anyone showing you a "US IPO GMP" is not quoting an exchange, and there is no official figure to check it against.</p><p>Some websites do let people trade stakes in private companies, or bets on them, before they list. Those are separate products. They are not the IPO shares.</p>
<h2>"Grey market" means something else in America</h2><p>There, the words usually describe shares that trade outside the exchanges with no broker publishing a price. It has nothing to do with a new listing.</p>
<h2>What you can look at instead</h2><ul><li><b>The price range.</b> The company files a range, then a final price. ${go(b, a)} showed $70 to $78 and sold at ${usd(a.offer)}. That is public, and it is in the filing.</li><li><b>The first trade.</b> ${go(b, s)} was sold at ${usd(s.offer)} and first traded at ${usd(f(s))}. ${a.n} was sold at ${usd(a.offer)} and first traded at ${usd(f(a))}. Most people can buy only from there. <a href="${b}guides/us-first-day/">How the first day works</a></li><li><b>How many shares come later.</b> <a href="${b}us/lockups/">Lock-up dates</a> are known months ahead.</li></ul>
<h2>What is the lot size?</h2><p>There is no lot. In India you bid for 141 shares, or 282, because the company fixes a lot. In the US you ask your broker for any number of shares, and once the share is trading you can buy just one. Many apps that serve Indian residents also sell part of a share. If a broker does offer you shares at the IPO price, it sets its own smallest order.</p>
<h2>So what does one share cost?</h2><p>One ${a.n} share last traded at ${usd(a.last)} and one ${s.n} share at ${usd(s.last)}, on ${L.fmt(x.us.asOf, 'year')}. Add your bank's charges and currency cost. <a href="${b}tools/us-ipo-cost/">Work it out in rupees</a></p>
<p>We do not publish GMP for Indian IPOs either. <a href="${b}guides/no-grey-market-premium/">Why not, and what SEBI said</a></p>`;
    } },
  { us: true, path: 'guides/us-lock-ups/', name: 'How US lock-ups work', blurb: 'Why a share can have many more sellers on one known day.', title: 'What is an IPO lock-up? How US lock-up dates work',
    desc: 'How US IPO lock-ups work, why some end early or in steps, and how to find the date in the prospectus.',
    body: (b, x) => {
      const u = x.us.unlocks.filter((q) => q.part).sort((p, q) => q.part - p.part).slice(0, 5);
      return `<p class="lead">In most IPOs only a small part of the company is sold. The rest belongs to founders, staff and early investors, who promise to wait before selling.</p>
<h2>Why it exists</h2><p>If everyone could sell on the first day, buyers would worry about a flood of shares. So the banks ask insiders to sign a lock-up. It is a private agreement, not a law. 180 days is the most common length.</p>
<h2>How large it can be</h2>${table(['Company', 'Date', 'Part of the company'], u.map((q) => [go(b, q.r), L.fmt(q.date, 'year'), `about ${L.num(q.part, 0)}%`]))}<p>Compare that with the shares already trading. When most of a company is freed in one day, the number that could be sold may grow several times over.</p>
<h2>It does not always end on day 180</h2><p>Some companies free part of the shares after results are published, or if the price stays above a level. ${go(b, x.us.ref.BSP)} insiders were freed in November, before the usual 180 days. ${go(b, x.us.ref.ANT)} and ${go(b, x.us.ref.SPCX)} release theirs in steps.</p>
<h2>What happens on the day</h2><p>Sometimes nothing. Everyone has known the date for months, so some people sell in advance. Large owners often sell later, in one arranged sale that is announced in a filing.</p>
<h2>Where to find the date</h2><p>Open the final prospectus on SEC EDGAR and look for "Shares Eligible for Future Sale" and "Underwriting". Both give the length and any early release. <a href="${b}us/lockups/">Our list of dates</a></p>`;
    } },
  { us: true, path: 'guides/reading-an-s-1/', name: 'How to read an S-1', blurb: 'Six parts of a 300-page document that tell you most.', title: 'How to read an S-1: the parts of a US IPO filing that matter',
    desc: 'What an S-1 is, how it differs from an F-1 and a 424B4, and six sections to read first.',
    body: (b, x) => `<p class="lead">An S-1 is the document a company files before it can sell shares in the US. It is long and written by lawyers, but you can learn a lot from six parts.</p>
<h2>Which document is which</h2>${table(['Name', 'What it is'], [['S-1', 'First filing by an American company'], ['F-1', 'The same thing for a foreign company'], ['S-1/A or F-1/A', 'A changed version. The price range usually appears in one of these'], ['424B4', 'The final version, with the real price. Read this one if it exists']]).replace(/ class="n"/g, '')}
<h2>1. The summary box called "The Offering"</h2><p>How many shares are sold, who is selling them and how many will exist afterwards. If "selling stockholders" are most of it, most of the money goes to them. At ${go(b, x.us.ref.INIO)} the company received none of it.</p>
<h2>2. Use of proceeds</h2><p>What the company will do with its share of the money. Paying off debt is different from building something new. ${go(b, x.us.ref.BOBS)} used it to repay a loan that had funded a payment to its owners.</p>
<h2>3. Risk factors</h2><p>Most are standard. Read the headings and stop at any with a name or number in it, such as "Two customers made up 86% of our revenue". The words "substantial doubt" and "going concern" mean the company may run out of money.</p>
<h2>4. Management's discussion</h2><p>Known as MD&A. This is where the company explains why sales or losses changed. Look for growth that came from buying other companies.</p>
<h2>5. Principal stockholders</h2><p>Who owns it, and how many votes they have. Some founders hold shares with ten or more votes each, so they can win any vote while owning far less than half.</p>
<h2>6. Dilution</h2><p>What earlier investors paid on average, next to what you would pay.</p>
<h2>Where to get it</h2><p>All of it is free on <a href="https://www.sec.gov/edgar/search/" rel="nofollow noopener">SEC EDGAR</a>. Every company page here links to its filing.</p>` },
  require('./year-2026.js'), ...require('./studies.js'),
  { us: true, path: 'guides/drug-company-ipos/', name: 'How to read a drug company IPO', blurb: 'No sales, no profit: what to look at instead.', title: 'Biotech IPOs explained: trial phases, cash and risks',
    desc: 'How to read a biotech IPO: what trial phases mean, how often drugs succeed, and how long the cash will last.',
    body: (b, x) => {
      const g = x.us.group.bio, f = (r) => r.fin && r.fin.cur === 'USD' && r.fin.fcf < 0 && r.fin.cash && r.fin.latest && r.fin.latest.to >= r.date && r.fin.latest.net < 0, l = g.list.filter(f).map((r) => [r, r.fin.cash / -r.fin.fcf]).sort((p, q) => q[1] - p[1]);
      return `<p class="lead">${g.list.length} of this year's ${x.us.list.length} US listings are drug developers. Almost none has a product on sale, so the usual figures say little.</p>
<h2>Where the drug has got to</h2><dl class="points"><div><dt>Phase 1</dt><dd>Is it safe? A few dozen people, often healthy volunteers.</dd></div><div><dt>Phase 2</dt><dd>Does it seem to work? Perhaps a few hundred patients. Many drugs stop here.</dd></div><div><dt>Phase 3</dt><dd>Does it work for certain, in a large group and against something else? It is slow and costly.</dd></div><div><dt>Approval</dt><dd>The regulator, the FDA in the US, reads everything and decides.</dd></div></dl>
<p>A study by the industry group BIO of trials from 2011 to 2020 found that about 8 in 100 drugs entering phase 1 were finally approved. For those entering phase 3 it was a little over half. <a href="https://www.bio.org/clinical-development-success-rates-and-contributing-factors-2011-2020" rel="nofollow noopener">BIO's report</a></p>
<h2>How long the money lasts</h2><p>Divide the cash by what the company used up in a year. When it gets low, it sells more shares, and each old share owns a smaller part.</p>
${table(['Company', 'Cash', 'Used in a year', 'Lasts about'], l.map(([r, y]) => [go(b, r), `$${L.num(r.fin.cash, 0)} million`, `$${L.num(-r.fin.fcf, 0)} million`, y > 10 ? 'Over 10 years' : `${L.num(y, 1)} years`]))}<p><small>Latest accounts, for companies whose accounts include the IPO money. Spending usually rises as trials get larger.</small></p>
<h2>When the next result is due</h2><p>One announcement can double a share or cut it to a fraction overnight. ${go(b, x.us.ref.MANE)} ${x.us.tv ? `was ${pct(x.us.ref.MANE.ret)} from its offer on ${L.fmt(x.us.asOf, 'year')}` : `is ${pct(x.us.ref.MANE.ret)} since its offer`}, mostly because of trial results. The prospectus and the company's news page say when results are expected.</p>
<h2>Who else is making it</h2><p>Several companies often chase the same target, and the first is not always the best. The "Competition" part of the prospectus names the others.</p><p><a href="${b}us/${g.slug}/">All ${g.list.length} drug and biotech listings</a></p>`;
    } }
];

'use strict';
/* Articles worked out from our own table of US IPOs. The figures are fixed when the article is written. No later share prices: they go out of date. */
const table = (h, l) => `<div class="scroll"><table class="slim"><thead><tr>${h.map((x, k) => `<th${k ? ' class="n"' : ''}>${x}</th>`).join('')}</tr></thead><tbody>${l.map((r) => `<tr>${r.map((x, k) => (k ? `<td class="n">${x}</td>` : `<th scope="row">${x}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
/* one bar cut into parts, with its key underneath: [label, count, class] */
const bar = (parts) => `<div class="split" role="img" aria-label="${parts.map(([t, n]) => `${t}: ${n}`).join(', ')}">${parts.map(([, n, k]) => `<i class="${k}" style="flex:${n}"></i>`).join('')}</div><p class="key">${parts.map(([t, n, k]) => `<span><i class="${k}"></i>${t}: <b>${n}</b></span>`).join('')}</p>`;

module.exports = [
  { us: true, date: '2026-12-31', path: 'guides/profitable-ipos-2026/', name: 'How many new companies make a profit?', blurb: 'Only 32 of 108. It depends a lot on the industry.',
    title: 'Profitable IPOs of 2026: only 32 of 108 make money', desc: 'We checked the accounts of 108 companies that listed in the US in 2026: how many make a profit, how many have no sales yet, and how it differs by industry.',
    body: (b, { us }) => { return `<p class="lead">Most companies that listed in the US in 2026 lose money. More than a quarter have not sold anything yet.</p>
${bar([['Make a profit', 32, 'k-bid'], ['Lose money, but have sales', 46, 'k-hold'], ['No sales yet', 30, 'k-list']])}
<p>We read the latest twelve months of accounts for 108 of the 110 companies we follow. The other two have none that we can use.</p>
<h2>It depends on the industry</h2>${table(['Industry', 'Companies', 'Make a profit', 'No sales yet'], [['Shops and brands', 8, 6, 0], ['Banks, payments and insurance', 10, 7, 0], ['Industry and data centres', 10, 6, 0], ['Property', 2, 1, 0], ['AI and software', 12, 5, 0], ['Energy and nuclear', 11, 3, 2], ['Space and defence', 10, 2, 0], ['Health devices and care', 5, 1, 0], ['Drugs and biotech', 30, 1, 21], ['Mining and metals', 10, 0, 7]])}
<p>Drug makers and miners are more than a third of the list, and only one of those 40 makes a profit. That is normal for them. They sell shares to pay for years of trials or drilling, and earn nothing until it works. For these, ask how long the cash will last, not what the profit is. <a href="${b}guides/drug-company-ipos/">How to read a drug company IPO</a></p>
<h2>Did buyers prefer the profitable ones?</h2><p>A little, on the first day. 23 of the 32 profitable companies closed their first day above the IPO price. So did 26 of 45 with sales and a loss, and 13 of 30 with no sales. One day says nothing about the years after it.</p>
<h2>Be careful with one year's profit</h2><p>A single sale or a one-off cost can turn a loss into a profit, or the other way round. Staff shares counted as a cost at the IPO often make the first year look worse than the business is. Each company's page shows several years side by side, so you can see whether this one is unusual.</p>
<h2>How we counted</h2><p>We used net profit or loss for the latest twelve months, or the last full year where that was all we had. Pershing Square had no IPO price of its own, so it is not in the first-day figures. We leave out $10 offers, which are nearly all shell companies.</p>
<p>Accounts come from <a href="${us.source.url}" rel="nofollow noopener">${us.source.name}</a>, which takes them from company filings. The counting is ours.</p><p><a class="btn" href="${b}us/results/">Latest quarterly reports</a> <a href="${b}guides/us-ipos-2026/">2026 in numbers</a></p>`; } }
];

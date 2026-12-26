'use strict';
/* Which headlines the site may show. The owner is not registered with SEBI, so nothing that carries a rating, a target or a tip.
   Law-firm adverts and "shares rise 3%" notes are left out too, because they tell the reader nothing. */
const TIPS = /price target|\bPT\b|target (raised|lowered|cut)|\b(initiat\w*|assum\w*|resum\w*|reinstat\w*|reiterat\w*|maintain\w*) (coverage|with|at|as)|coverage|upgrad|downgrad|outperform|underperform|overweight|underweight|\b(strong )?(buy|sell|hold)(s|ing)?\b|equal.weight|\bneutral\b|bullish|bearish|bull case|bear case|undervalued|overvalued|upside|downside|analyst|should you|worth (it|buying)|top pick|best (stock|ipo)|stocks? to (watch|own|consider)|multibagger|millionaire|motley|cathie wood|cramer|could (soar|double|triple|surge|crash|plunge)|will (soar|double|triple|surge|crash|plunge)|predict|forecast(s|ed)? .*(stock|share)|here'?s why|short (report|seller|interest|squeeze)|cautious report|\d reasons|grey market|\bGMP\b|dividend stock|a buy|the dip|options? (trading|activity|traders)|fair value|valuation|street|price prediction/i;
const ADS = /class action|shareholder (alert|rights)|investor (alert|notice|deadline)|law (firm|offices)|\bLLP\b|securities (fraud|litigation|class)|investigat\w+ (of|on behalf|claims)|deadline (alert|reminder)|lost money|losses? (in excess|exceeding|over \$)|encourages|\bP\.C\.|reminds investors|who (purchased|suffered)|lead plaintiff/i;
const NOISE = /\b(rises?|falls?|jumps?|slips?|sinks?|gains?|drops?|climbs?|slides?|trading (up|down|higher|lower)|up|down|higher|lower) (by )?[\d.]+%|movers|most active|premarket|pre-market|after-hours|shares gap|stocks? (moving|making)|trading halt|volatility|to (speak|present|participate|attend|host|ring)|fireside|conference(s)?( participation| in |$)|to report .*(results|earnings)|announces? (date|timing)|schedules|earnings call transcript|^.{0,40}\bslides:/i;
const MORE = /\b(falls?|rises?|jumps?|sinks?) -?[\d.]+%|trading resumes|\bstocks?\b(?! (exchange|split|offering))|soars|, says [A-Z]|says (Citi|Jefferies|Morgan|Goldman|H\.C\.|DF)|research says|research issues|to publish report|starts \S+ with|Positive on|inducement grants?|annual general meeting|named to|recognized (for|as|by)|awards?\b|C O R R E C T I O N|chart of the day|ETF|added to .*list|premium and a|IPO Registration Document|leaves room|picture unchanged|reports q\d eps|sees fy|consensus/i;
/* two outlets telling the same story within three days */
const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
const sum = (t) => (t.replace(/ billion/i, 'B').replace(/ million/i, 'M').match(/\$[\d.]+[BM]/i) || [])[0];
const same = (a, b) => { if (sum(a) && sum(a) === sum(b)) return true; const x = words(a), y = words(b), n = [...x].filter((w) => y.has(w)).length; return n / Math.min(x.size, y.size) >= 0.5; };
const okTitle = (t) => t.length > 12 && !MORE.test(t.replace(/common stock/ig, 'shares')) && !TIPS.test(t) && !ADS.test(t) && !NOISE.test(t);
/* company reports, kept apart from news */
const report = (t) => (t.match(/(Quarterly report|Annual report|Half-year report|Semi-annual report|Interim report|Earnings release): (.+)$/) || []).slice(1);
/* Is the headline about this company? Looks for its name, or for its best-known product. */
const PLAIN = /^(national|american|space|standard|global|general|silver|guardian|blue|york|north|south|first|united|modern|source|santa|focus|capital|option|core)$/;
const ALSO = { anthropic: /claude/i, spacex: /starlink|starship|starmind/i };
const flat = (t) => ` ${t.toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ')} `;
const about = (name) => {
  const w = flat(name).trim().split(' '), key = w[0].length < 5 || PLAIN.test(w[0]) ? w.slice(0, 2).join(' ') : w[0], also = ALSO[w[0]];
  return (t) => flat(t).includes(' ' + key) || !!(also && also.test(t));
};
module.exports = { okTitle, report, same, about };

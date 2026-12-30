/* Shared by the build (Node), the browser and the tests: dates, status, maths and
   the views that change with the date (timeline, tables, share-unlock list). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.IPO = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---- dates (all plain YYYY-MM-DD strings, read as Indian calendar days) ---- */
  function ms(d) { return Date.parse(d + 'T00:00:00Z'); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function addDays(d, n) { return iso(ms(d) + n * DAY); }
  function diff(a, b) { return Math.round((ms(b) - ms(a)) / DAY); }
  function nowIST(date) {
    var t = new Date((date || new Date()).getTime() + 330 * 60000);
    return { day: t.toISOString().slice(0, 10), min: t.getUTCHours() * 60 + t.getUTCMinutes() };
  }
  function isWorking(d, holidays) {
    var w = new Date(ms(d)).getUTCDay();
    return w !== 0 && w !== 6 && (holidays || []).indexOf(d) < 0;
  }
  function addWorking(d, n, holidays) {
    while (n > 0) { d = addDays(d, 1); if (isWorking(d, holidays)) n--; }
    return d;
  }
  function fmt(d, opt) {
    if (!d) return 'Not confirmed';
    var t = new Date(ms(d));
    return (opt === 'dow' ? DAYS[t.getUTCDay()] + ' ' : '') + t.getUTCDate() + ' ' + MONTHS[t.getUTCMonth()] +
      (opt === 'year' ? ' ' + t.getUTCFullYear() : '');
  }

  /* ---- numbers ---- */
  function num(n, dp) {
    return Number(n).toLocaleString('en-IN', { maximumFractionDigits: dp == null ? 2 : dp });
  }
  function inr(n, dp) { return (n < 0 ? '−' : '') + '₹' + num(Math.abs(n), dp == null ? 0 : dp); }
  function price(i, n) { return i.currency === 'USD' ? '$' + Number(n).toFixed(2) : '₹' + num(n); }
  function band(i) {
    if (i.high == null) return 'Not set';
    return i.low === i.high ? price(i, i.high) : price(i, i.low) + '–' + num(i.high);
  }
  function size(i) {
    if (i.size == null) return 'Not set';
    if (i.currency === 'USD') return i.size >= 1000 ? '$' + num(i.size / 1000) + ' billion' : '$' + num(i.size) + ' million';
    return '₹' + num(i.size) + ' crore';
  }
  function minAmount(i) { return i.lot && i.high ? i.lot * i.minLots * i.high : null; }
  function pct(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1) + '%'; }

  /* ---- status: worked out from the dates, so it is right even between updates ---- */
  function status(i, now) {
    if (i.market === 'US') {
      if (i.stage === 'trading') return { key: 'listed', label: 'Trading' };
      if (i.stage === 'priced') return { key: 'wait', label: 'Priced' };
      return { key: 'soon', label: 'Filed' };
    }
    var d = now.day;
    if (i.listPrice != null) return { key: 'listed', label: 'Listed' };
    if (d < i.open || (d === i.open && now.min < 600)) return { key: 'soon', label: 'Opens ' + fmt(i.open) };
    if (d < i.close || (d === i.close && now.min < 1020)) {
      return { key: 'open', label: d === i.close ? 'Last day' : 'Open' };
    }
    if (i.listing && d >= i.listing) return { key: 'wait', label: 'Listing due' };
    if (i.allotment && d > i.allotment) return { key: 'wait', label: 'Allotment done' };
    if (i.allotment && d === i.allotment) return { key: 'wait', label: 'Allotment today' };
    return { key: 'wait', label: 'Closed' };
  }
  function badge(i, now) { var s = status(i, now); return '<span class="badge ' + s.key + '">' + esc(s.label) + '</span>'; }

  /* ---- views ---- */
  function link(i, base) { return '<a href="' + base + 'ipo/' + i.slug + '/">' + esc(i.name) + '</a>'; }

  function timeline(ipos, now, base) {
    var start = addDays(now.day, -3), n = 17, end = addDays(start, n - 1);
    var rows = ipos.filter(function (i) {
      return i.open && i.open <= end && (i.listing || i.close) >= start;
    }).sort(function (a, b) { return a.close.localeCompare(b.close) || (a.board > b.board ? 1 : -1); });
    function pos(d) { return Math.max(0, Math.min(n, diff(start, d))) / n * 100; }
    function seg(cls, a, b, text) { /* a..b inclusive */
      if (b < start || a > end) return '';
      var l = pos(a), w = pos(addDays(b, 1)) - l;
      return '<i class="seg ' + cls + '" style="left:' + l.toFixed(2) + '%;width:' + w.toFixed(2) + '%" title="' + esc(text) + '"></i>';
    }
    var head = '', shade = '';
    for (var k = 0; k < n; k++) {
      var d = addDays(start, k), w = new Date(ms(d)).getUTCDay();
      head += '<span class="' + (d === now.day ? 'today' : '') + (k % 2 !== 1 ? ' alt' : '') + '">' +
        (d === now.day ? '<b>Today</b>' : '<small>' + DAYS[w].charAt(0) + '</small>') + +d.slice(8) + '</span>';
      if (w === 0 || w === 6) shade += '<i class="wk" style="left:' + (k / n * 100).toFixed(2) + '%;width:' + (100 / n).toFixed(2) + '%"></i>';
    }
    var today = '<i class="now" style="left:' + ((3.5) / n * 100).toFixed(2) + '%"></i>';
    var body = rows.map(function (i) {
      var bits = seg('bid', i.open, i.close, i.name + ': bidding ' + fmt(i.open) + ' to ' + fmt(i.close));
      if (i.listing) {
        var a = addDays(i.close, 1), b = addDays(i.listing, -1);
        if (a <= b) bits += seg('hold', a, b, i.name + ': allotment ' + fmt(i.allotment) + ', then refunds');
        bits += seg('list', i.listing, i.listing, i.name + ': expected listing ' + fmt(i.listing));
      }
      return '<div class="trow"><div class="tname">' + link(i, base) + '<small>' + (i.board === 'SME' ? 'SME, ' : '') + band(i) + '</small>' +
        '</div><div class="track">' + shade + bits + today + '</div></div>';
    }).join('');
    if (!rows.length) body = '<p class="empty">No Indian IPO has dates in this window.</p>';
    return '<div class="tl"><div class="trow thead"><div class="tname">' + fmt(start) + ' to ' + fmt(end) + '</div><div class="track days">' + head + '</div></div>' + body + '</div>';
  }

  function table(list, now, base) {
    return '<div class="scroll"><table class="ipos stack"><thead><tr><th>Company</th><th>Status</th><th>Bidding</th><th class="n">Price band</th><th class="n">Smallest bid</th><th class="n">Issue size</th><th>Listing</th></tr></thead><tbody>' +
      list.map(function (i) {
        var m = minAmount(i);
        return '<tr><th scope="row">' + link(i, base) + '<small>' + esc(i.business.replace(/\.$/, '')) + '</small></th><td class="st">' + badge(i, now) + '</td><td data-l="Bidding">' + fmt(i.open) + ' to ' + fmt(i.close) +
          '</td><td class="n" data-l="Price band">' + band(i) + '</td><td class="n" data-l="Smallest bid">' + (m ? inr(m) : 'Not confirmed') + '</td><td class="n" data-l="Issue size">' + size(i) + '</td><td data-l="Listing">' + fmt(i.listing) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function groups(list, now, base) {
    var g = [['open', 'Open for bidding'], ['soon', 'Opening soon'], ['wait', 'Closed, waiting to list'], ['listed', 'Just listed']];
    var out = g.map(function (x) {
      var l = list.filter(function (i) { return status(i, now).key === x[0]; });
      return l.length ? '<section><h2>' + x[1] + '</h2>' + table(l, now, base) + '</section>' : '';
    }).join('');
    return out || '<p class="empty">Nothing to show right now.</p>';
  }

  /* What happens on each of the next days: opening, last day, allotment, listing. */
  function agenda(ipos, now, base) {
    var kinds = [['open', 'Opens'], ['close', 'Last day to bid'], ['allotment', 'Allotment due'], ['listing', 'Lists']], out = '', shown = 0;
    for (var k = 0; k < 14 && shown < 5; k++) {
      var d = addDays(now.day, k), row = kinds.map(function (t) {
        var l = ipos.filter(function (i) { return i[t[0]] === d && !(t[0] === 'listing' && i.listPrice != null); });
        return l.length ? '<p><b>' + t[1] + ':</b> ' + l.map(function (i) { return link(i, base); }).join(', ') + '</p>' : '';
      }).join('');
      if (row) { out += '<li><h3>' + (k === 0 ? 'Today, ' : k === 1 ? 'Tomorrow, ' : '') + fmt(d, 'dow') + '</h3>' + row + '</li>'; shown++; }
    }
    return out ? '<ul class="agenda">' + out + '</ul>' : '<p class="empty">No dates announced for the next two weeks.</p>';
  }

  /* Bid sizes for each investor group, at the top price. Limits: ₹2 lakh retail, ₹10 lakh small non-institutional. */
  function lots(i) {
    if (!i.lot || !i.high) return null;
    var one = i.lot * i.high, ten = Math.floor(1000000 / one), out = [];
    if (i.board === 'SME') {
      out.push({ name: 'Individual, fixed size', lots: i.minLots }, { name: 'Larger bidder, smallest', lots: i.minLots + 1 });
      if (ten + 1 > i.minLots + 1) out.push({ name: 'Above ₹10 lakh, smallest', lots: ten + 1 });
    } else {
      var two = Math.floor(200000 / one);
      out.push({ name: 'Retail, smallest', lots: 1 }, { name: 'Retail, largest', lots: two }, { name: '₹2 lakh to ₹10 lakh, smallest', lots: two + 1 }, { name: 'Above ₹10 lakh, smallest', lots: ten + 1 });
    }
    return out;
  }
  /* Market value against the last full year, and against the latest part-year scaled to 12 months. */
  function valuation(c) {
    var a = c && c.accounts;
    if (!a || !c.mcap || !a.profit) return null;
    var full = a.lastMonths < 12 ? a.profit.length - 2 : a.profit.length - 1, last = a.profit.length - 1;
    if (a.profit[full] <= 0) return null;
    return { pe: c.mcap / a.profit[full], sales: c.mcap / a.income[full], latest: a.lastMonths < 12 && a.profit[last] > 0 ? c.mcap / (a.profit[last] * 12 / a.lastMonths) : null };
  }
  /* value of the company at the top price, against shareholders' funds after the new money comes in */
  function book(i, c) {
    var a = c && c.accounts;
    if (!a || !a.worth || !c.mcap || i.fresh == null) return null;
    var w = a.worth[a.worth.length - 1] + i.fresh;
    return w > 0 ? c.mcap / w : null;
  }
  function keyFigures(c) {
    var a = c && c.accounts, v = valuation(c);
    if (!a || !a.debt) return null;
    var n = a.profit.length - 1, f = a.lastMonths < 12 ? n - 1 : n;
    return { income: a.income[f], growth: (a.income[f] / a.income[f - 1] - 1) * 100, profit: a.profit[f], debt: a.debt[n], pe: v && v.pe, hold: c.hold && c.hold[1] };
  }
  function sources(i, c) {
    var seen = {};
    return i.sources.concat((c && c.sources) || []).filter(function (s) { return !seen[s.url] && (seen[s.url] = true); });
  }

  function unlocks(ipos) {
    var out = [];
    ipos.forEach(function (i) {
      (i.unlocks || []).forEach(function (u) { out.push({ ipo: i, date: u.date, text: u.text, est: false }); });
      if (i.market === 'IN' && i.board === 'Mainboard' && i.allotment) {
        out.push({ ipo: i, date: addDays(i.allotment, 30), text: 'First half of the anchor investors\' shares', est: true });
        out.push({ ipo: i, date: addDays(i.allotment, 90), text: 'Other half of the anchor investors\' shares', est: true });
      }
    });
    return out.sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  function unlockTable(ipos, now, base) {
    var rows = unlocks(ipos).filter(function (u) { return u.date >= now.day; });
    return '<div class="scroll"><table><thead><tr><th>Date</th><th>Company</th><th>Shares that can be sold from then</th><th>Basis</th></tr></thead><tbody>' + rows.map(function (u) {
      return '<tr><td class="nw">' + fmt(u.date, 'year') + '</td><th scope="row">' + link(u.ipo, base) + '<small>' + (u.ipo.market === 'US' ? 'US' : 'India') + '</small></th><td>' + esc(u.text) + '</td><td>' +
        (u.est ? 'Our estimate from the allotment date' : 'Reported schedule') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }

  /* ---- calculators ---- */
  /* Retail draw: one lot per successful PAN. times = valid applications per lot available. */
  function odds(times, pans) {
    var p = times > 1 ? 1 / times : 1;
    return { each: p, any: 1 - Math.pow(1 - p, pans), expected: p * pans, triesForHalf: p >= 1 ? 1 : Math.ceil(Math.log(0.5) / Math.log(1 - p)) };
  }

  /* picks: [{amount, from, release}] money is blocked from `from` up to, not including, `release` */
  function plan(picks, cash) {
    if (!picks.length) return { days: [], peak: 0, short: 0 };
    var a = picks.reduce(function (m, p) { return p.from < m ? p.from : m; }, '9999');
    var b = picks.reduce(function (m, p) { return p.release > m ? p.release : m; }, '');
    var days = [], peak = 0;
    for (var d = a; d <= b; d = addDays(d, 1)) {
      var t = picks.reduce(function (s, p) { return s + (d >= p.from && d < p.release ? p.amount : 0); }, 0);
      peak = Math.max(peak, t);
      days.push({ day: d, blocked: t, over: t > cash });
    }
    return { days: days, peak: peak, short: Math.max(0, peak - cash) };
  }
  function blockDates(i, when, holidays) {
    var allot = i.allotment || addWorking(i.close, 1, holidays);
    return { from: when === 'first' ? i.open : i.close, release: addWorking(allot, 1, holidays) };
  }

  /* Listing sale of Indian shares held under 12 months: STT 0.1% on sale, 20% tax + 4% cess on a gain. */
  function profit(o) {
    var buy = o.qty * o.issue, sell = o.qty * o.sell;
    var stt = sell * 0.001, costs = stt + o.fees;
    var gain = sell - buy - o.fees; /* STT is not deductible */
    var tax = gain > 0 ? gain * 0.208 : 0;
    return { buy: buy, sell: sell, gross: sell - buy, costs: costs, tax: tax, net: sell - buy - costs - tax,
      breakeven: breakeven(o) };
  }
  function breakeven(o) {
    /* sell - buy - fees = g; g - 0.208g = 0.001*sell */
    var buy = o.qty * o.issue;
    return 0.792 * (buy + o.fees) / (0.792 - 0.001) / o.qty;
  }

  /* Sending money abroad under LRS. TCS 20% on the part above ₹10 lakh in the financial year. */
  function usCost(o) {
    var over = Math.max(0, o.amount + o.sent - 1000000) - Math.max(0, o.sent - 1000000);
    var tcs = over * 0.2;
    var usd = Math.max(0, o.amount - o.fee) / (o.rate * (1 + o.markup / 100));
    return { tcs: tcs, needed: o.amount + tcs, usd: usd, lost: o.amount - usd * o.rate,
      atOffer: o.offer ? usd / o.offer : 0, atOpen: o.opening ? usd / o.opening : 0 };
  }

  /* line for a price chart in a 600 by 200 box; ref is a price to mark, dropped when it is far outside the range */
  function spark(c, ref) {
    var lo = Math.min.apply(null, c), hi = Math.max.apply(null, c), show = ref != null && ref >= lo - (hi - lo) * 0.6 && ref <= hi + (hi - lo) * 0.6;
    var a = show ? Math.min(lo, ref) : lo, b = show ? Math.max(hi, ref) : hi, y = function (v) { return +(b === a ? 100 : 10 + (b - v) / (b - a) * 180).toFixed(1); };
    var pts = c.map(function (v, k) { return +(c.length > 1 ? k / (c.length - 1) * 600 : 0).toFixed(1) + ' ' + y(v); });
    return { lo: lo, hi: hi, y: y, base: show ? y(ref) : null, line: 'M' + pts.join('L'), area: 'M0 200L' + pts.join('L') + 'L600 200Z' };
  }

  return { esc: esc, addDays: addDays, addWorking: addWorking, diff: diff, nowIST: nowIST, fmt: fmt, num: num, inr: inr, price: price,
    band: band, size: size, minAmount: minAmount, pct: pct, status: status, badge: badge, timeline: timeline, table: table, groups: groups,
    agenda: agenda, lots: lots, valuation: valuation, book: book, keyFigures: keyFigures, sources: sources, unlocks: unlocks, unlockTable: unlockTable, odds: odds, plan: plan, blockDates: blockDates, profit: profit, usCost: usCost, spark: spark };
});

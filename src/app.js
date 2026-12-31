/* Refreshes date-based views and runs the calculators. Pages still work without it. */
(function () {
  'use strict';
  var L = window.IPO, D = window.IPO_DATA, base = document.body.getAttribute('data-base');
  if (!L || !D) return;
  var $ = function (id) { return document.getElementById(id); };
  var IN = D.ipos.filter(function (i) { return i.market === 'IN'; });
  function bySlug(s) { return D.ipos.filter(function (i) { return i.slug === s; })[0]; }

  function refresh() {
    var now = L.nowIST();
    var key = function (i) { return L.status(i, now).key; };
    var views = {
      timeline: function () { return L.timeline(IN, now, base); },
      agenda: function () { return L.agenda(IN, now, base); },
      home: function () { return L.groups(IN.filter(function (i) { return key(i) === 'open' || key(i) === 'soon'; }), now, base); },
      main: function () { return L.groups(IN.filter(function (i) { return i.board === 'Mainboard'; }), now, base); },
      sme: function () { return L.groups(IN.filter(function (i) { return i.board === 'SME'; }), now, base); },
      unlocks: function () { return L.unlockTable(IN, now, base); }
    };
    document.querySelectorAll('[data-view]').forEach(function (el) {
      var html = views[el.getAttribute('data-view')]();
      if (el._html !== html) { el.innerHTML = html; el._html = html; }
    });
    document.querySelectorAll('[data-badge]').forEach(function (el) { el.innerHTML = L.badge(bySlug(el.getAttribute('data-badge')), now); });
  }
  refresh();
  setInterval(refresh, 60000);

  /* search box */
  var find = document.querySelector('.find');
  if (find) {
    var box = find.querySelector('input'), menu = find.querySelector('ul');
    find.hidden = false;
    var esc = L.esc, hits = [];
    var look = function () {
      var plain = function (t) { return t.toLowerCase().replace(/[-.?!']/g, ''); };
      var q = plain(box.value).trim(); q = q.replace(/^(what|how|why|is|are|does|do|the|an|a|of|meaning) (?=.)/, '').replace(/^(is|are|does|do) (?=.)/, '').replace(/^(an|a|the) (?=.)/, '').replace(/ (meaning|share price|share|ipo)$/, '');
      hits = !q ? [] : D.find.map(function (f) {
        var n = plain(f[0]), s = plain(f[1]);
        return [n === q || n === q + ' ipos' ? -1 : s.indexOf(q + ',') === 0 ? 0 : n.indexOf(q) === 0 ? 1 : (' ' + n).indexOf(' ' + q) >= 0 ? 2 : n.indexOf(q) >= 0 && q.length > 2 ? 3 : (' ' + s).indexOf(' ' + q) >= 0 && q.length > 2 ? 4 : 9, f];
      }).filter(function (h) { return h[0] < 9; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 8);
      menu.innerHTML = hits.length ? hits.map(function (h) { return '<li><a href="' + base + h[1][2] + '">' + esc(h[1][0]) + '<small>' + esc(h[1][1]) + '</small></a></li>'; }).join('') : '<li class="none">Nothing found. Try a shorter word.</li>';
      menu.hidden = !q;
    };
    box.addEventListener('input', look); box.addEventListener('focus', look);
    find.addEventListener('submit', function (e) { e.preventDefault(); look(); if (hits.length) location.href = base + hits[0][1][2]; });
    find.addEventListener('keydown', function (e) {
      var l = [box].concat([].slice.call(menu.querySelectorAll('a'))), k = l.indexOf(document.activeElement);
      if (e.key === 'Escape') { menu.hidden = true; box.focus(); menu.hidden = true; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var t = l[k + (e.key === 'ArrowDown' ? 1 : -1)]; if (t) t.focus(); }
    });
    document.addEventListener('click', function (e) { if (!find.contains(e.target)) menu.hidden = true; });
    find.addEventListener('focusout', function (e) { if (e.relatedTarget && !find.contains(e.relatedTarget)) menu.hidden = true; });
  }

  /* price chart */
  var cb = document.querySelector('[data-chart]');
  if (cb) {
    var C = JSON.parse(cb.dataset.chart), one = function (s) { return cb.querySelector(s); }, plot = one('.plot'), out = one('.read-out'), dot = one('.dot'), tag = one('.tag'), pills = cb.querySelectorAll('.pills button');
    var usd = function (v) { return '$' + v.toFixed(2); }, last = C.d.length - 1, cur, name = { 7: 'in 1 week', 1: 'in 1 month', 3: 'in 3 months', 6: 'in 6 months' };
    var back = function (m) { var t = new Date(C.d[last] + 'T00:00:00Z'); if (m === 7) t.setUTCDate(t.getUTCDate() - 7); else { var day = t.getUTCDate(); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() - m); t.setUTCDate(Math.min(day, new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate())); } var iso = t.toISOString().slice(0, 10), k = last; while (k >= 0 && C.d[k] > iso) k--; return k; };
    var tell = function (p, text) { out.innerHTML = '<b class="' + (p < 0 ? 'dn' : 'up') + '">' + L.pct(p) + '</b> ' + text; };
    var idle = function () { dot.hidden = true; var c = cur.c, f = cur.m ? c[0] : C.from; tell((c[c.length - 1] / f - 1) * 100, cur.m ? name[cur.m] : C.o ? 'since the IPO price' : 'since the first day'); };
    var show = function (m) {
      var k = m ? back(m) : 0; cur = { m: m, d: C.d.slice(k), c: C.c.slice(k) }; var s = L.spark(cur.c, C.o); cur.s = s;
      one('.line').setAttribute('d', s.line); one('.fill').setAttribute('d', s.area);
      var bl = one('.base'); bl.setAttribute('visibility', s.base == null ? 'hidden' : 'visible'); if (s.base != null) { bl.setAttribute('y1', s.base); bl.setAttribute('y2', s.base); tag.style.top = s.base / 2 + '%'; } tag.hidden = s.base == null;
      one('.when').innerHTML = '<span>' + L.fmt(cur.d[0], 'year') + '</span><span>' + L.fmt(C.d[last], 'year') + '</span>';
      pills.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.m === m)); }); idle();
    };
    var many = 0; pills.forEach(function (b) { var m = +b.dataset.m; b.hidden = !!m && back(m) < 0; if (!b.hidden) many++; b.addEventListener('click', function () { show(m); }); });
    one('.pills').hidden = many < 2; show(0);
    var point = function (e) {
      var r = plot.getBoundingClientRect(), n = cur.c.length - 1, k = Math.max(0, Math.min(n, Math.round((e.clientX - r.left) / r.width * n)));
      dot.hidden = false; dot.style.left = (n ? k / n * 100 : 0) + '%'; dot.style.top = cur.s.y(cur.c[k]) / 2 + '%';
      out.innerHTML = '<b>' + usd(cur.c[k]) + '</b> on ' + L.fmt(cur.d[k], 'year');
    };
    plot.addEventListener('pointermove', point); plot.addEventListener('pointerdown', point); plot.addEventListener('pointerleave', idle); plot.addEventListener('pointercancel', idle);
  }
  /* TradingView's price box: their script, loaded when the reader gets close to it */
  [].forEach.call(document.querySelectorAll('[data-tv]'), function (tv) {
    var fillTv = function () {
      var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches, slot = tv.querySelector('.tradingview-widget-container__widget'), t = document.createElement('script');
      var fin = tv.dataset.kind === 'financials';
      t.src = 'https://s3.tradingview.com/external-embedding/embed-widget-' + (fin ? 'financials' : 'symbol-overview') + '.js'; t.async = true;
      t.text = JSON.stringify(fin ? { symbol: tv.dataset.tv, displayMode: 'regular', isTransparent: true, colorTheme: dark ? 'dark' : 'light', locale: 'en', width: '100%', height: '100%' } : { symbols: [[tv.dataset.name, tv.dataset.tv + '|3M']], chartOnly: false, width: '100%', height: '100%', locale: 'en', colorTheme: dark ? 'dark' : 'light', autosize: true, showVolume: false, showMA: false, hideDateRanges: false, hideMarketStatus: false, hideSymbolLogo: false, scalePosition: 'right', scaleMode: 'Normal', fontSize: '12', noTimeScale: false, valuesTracking: '1', changeMode: 'price-and-percent', chartType: 'area', dateRanges: ['1w|60', '1m|1D', '3m|1D', '12m|1D'] });
      t.onerror = function () { slot.innerHTML = '<p>This box did not load. An ad blocker may be stopping it. The link below opens it on TradingView.</p>'; };
      slot.textContent = ''; tv.appendChild(t);
    };
    if ('IntersectionObserver' in window) { var seeTv = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { seeTv.disconnect(); fillTv(); } }, { rootMargin: '200px' }); seeTv.observe(tv); } else fillTv();
  });
  /* TradingView's price table, for a list of companies */
  var drawTable = function (box, g) {
    box.style.setProperty('--h', (g.l.length * 36 + 120) + 'px');
    var credit = box.querySelector('.tradingview-widget-copyright'), slot = document.createElement('div'), t = document.createElement('script');
    /* their script swaps our element for its own, so clear everything but the credit line */
    [].slice.call(box.children).forEach(function (n) { if (n !== credit) n.remove(); });
    slot.className = 'tradingview-widget-container__widget'; box.insertBefore(slot, credit);
    t.src = 'https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js'; t.async = true;
    t.text = JSON.stringify({ width: '100%', height: '100%', symbolsGroups: [{ name: g.n, symbols: g.l.map(function (x) { return { name: x[0], displayName: x[1] }; }) }], showSymbolLogo: false, isTransparent: true, colorTheme: window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', locale: 'en' });
    t.onerror = function () { slot.innerHTML = '<p>The table did not load. An ad blocker may be stopping it. Each company page has a link to its price.</p>'; };
    box.appendChild(t);
  };
  [].forEach.call(document.querySelectorAll('[data-live]'), function (box) {
    var go = function () { drawTable(box, JSON.parse(box.dataset.live)); };
    if ('IntersectionObserver' in window) { var seeT = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { seeT.disconnect(); go(); } }, { rootMargin: '200px' }); seeT.observe(box); } else go();
  });
  /* the page with every industry: buttons choose the table */
  var bd = document.querySelector('[data-board]');
  if (bd) {
    var groupsB = JSON.parse(bd.dataset.board), btn = [].slice.call(bd.querySelectorAll('button'));
    var showB = function (k) {
      var g = groupsB.filter(function (x) { return x.k === k; })[0]; if (!g) return;
      btn.forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === k)); });
      [].forEach.call(document.querySelectorAll('[data-names]'), function (d) { d.hidden = d.dataset.names !== k; });
      drawTable($('board'), g);
    };
    bd.hidden = false;
    btn.forEach(function (b) { b.addEventListener('click', function () { showB(b.value); }); });
    var fromHash = function () { var k = location.hash.slice(1); return btn.some(function (b) { return b.value === k; }) ? k : ''; };
    addEventListener('hashchange', function () { if (fromHash()) showB(fromHash()); });
    showB(fromHash() || btn[0].value);
  }
  var since = document.querySelector('[data-since]');
  if (since) {
    since.hidden = false; since.addEventListener('submit', function (e) { e.preventDefault(); });
    since.addEventListener('input', function (e) {
      if (e.target.id === 'si-c') $('si-p').value = '';
      var o = +$('si-c').value, p = parseFloat($('si-p').value), a = parseFloat($('si-a').value), c = (p / o - 1) * 100, m = function (v) { return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      $('si-o').textContent = !(p > 0 && a > 0) ? 'Type the price now to see the answer.' : m(a) + ' at the IPO price would now be ' + m(a * p / o) + '. That is ' + (Math.abs(c) < 0.05 ? 'no change' : (c > 0 ? 'up ' : 'down ') + Math.abs(c).toFixed(1) + '%') + '.';
    });
  }
  /* open a folded part when a link points at it */
  var unfold = function () { var t = location.hash.length > 1 && $(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); } };
  unfold(); addEventListener('hashchange', unfold);

  /* list of US companies: filter and sort */
  var tool = document.querySelector('[data-filter]');
  if (tool) {
    tool.hidden = false;
    var tb = document.querySelector('[data-sortable] tbody'), trs = [].slice.call(tb.rows);
    var run = function () {
      var q = $('q').value.trim().toLowerCase(), g = $('g').value, w = $('w') ? $('w').value : '', k = $('s').value, n = 0, key = k.charAt(0), dir = k.charAt(1) === '-' ? -1 : 1;
      trs.sort(function (a, b) {
        var x = a.dataset[key], y = b.dataset[key];
        if (key === 'n' || key === 'd' || key === 'l') return (x < y ? -1 : x > y ? 1 : 0) * dir;
        return x === '' ? 1 : y === '' ? -1 : (x - y) * dir;
      }).forEach(function (r) {
        var d = r.dataset, ok = (!q || d.s.indexOf(q) >= 0) && (!g || d.g === g) && (!w || (d.c !== '' && (w === 'up' ? d.c > 0 : d.c < 0)));
        r.hidden = !ok; if (ok) n++; tb.appendChild(r);
      });
      $('shown').textContent = n === trs.length ? n + ' companies' : n ? n + ' of ' + trs.length + ' companies' : 'No company matches. Clear a filter to see more.';
    };
    tool.addEventListener('input', run); tool.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  }

  /* company announcements: choose a type, 25 at a time */
  var ann = document.querySelector('[data-kinds]');
  if (ann) {
    var kb = [].slice.call(ann.querySelectorAll('button')), al = [].slice.call(document.querySelectorAll('[data-k]')), more = $('more'), kind = '', cap = 25;
    var draw = function () {
      var n = 0;
      al.forEach(function (li) { var ok = !kind || li.dataset.k === kind; if (ok) n++; li.hidden = !ok || n > cap; });
      kb.forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === kind)); });
      more.hidden = n <= cap; $('count').textContent = 'Showing ' + Math.min(n, cap) + ' of ' + n;
    };
    ann.hidden = false;
    kb.forEach(function (b) { b.addEventListener('click', function () { kind = b.value; cap = 25; draw(); }); });
    more.addEventListener('click', function () { cap += 25; draw(); });
    draw();
  }

  /* comments: loaded by the button, which the scroll watcher below presses */
  var talk = document.querySelector('[data-disqus]');
  if (talk) talk.addEventListener('click', function () {
    var d = talk.dataset, s = document.createElement('script');
    window.disqus_config = function () { this.page.identifier = d.id; this.page.url = d.url; this.page.title = d.title; };
    s.src = 'https://' + d.disqus + '.disqus.com/embed.js';
    s.setAttribute('data-timestamp', String(Date.now()));
    s.onerror = function () { $('disqus_thread').innerHTML = '<p>Comments did not load. An ad blocker may be stopping them.</p>'; talk.disabled = false; talk.textContent = 'Try again'; };
    talk.disabled = true; talk.textContent = 'Loading comments';
    s.onload = function () { talk.hidden = true; };
    document.body.appendChild(s);
  });
  /* comments open by themselves when the reader gets close to them */
  if (talk && 'IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { near.disconnect(); talk.click(); } }, { rootMargin: '300px' });
    near.observe(talk);
  }

  /* checklist */
  var cl = document.querySelector('[data-checklist]');
  if (cl) {
    var ck = 'check:' + cl.getAttribute('data-checklist'), saved = {};
    try { saved = JSON.parse(localStorage.getItem(ck)) || {}; } catch (e) { /* storage off */ }
    var boxes = cl.querySelectorAll('input'), note = cl.querySelector('textarea');
    boxes.forEach(function (b) { b.checked = (saved.done || []).indexOf(b.dataset.k) >= 0; });
    note.value = saved.note || '';
    cl.addEventListener('input', function () {
      var done = [].filter.call(boxes, function (b) { return b.checked; }).map(function (b) { return b.dataset.k; });
      try { localStorage.setItem(ck, JSON.stringify({ done: done, note: note.value })); } catch (e) { /* storage off */ }
    });
  }

  function val(id) { return Math.max(0, parseFloat($(id).value) || 0); }
  function rows(list) { return '<dl>' + list.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function big(label, v) { return '<p>' + label + '</p><p class="big">' + v + '</p>'; }
  function p100(x) { return (x * 100 >= 10 || x === 0 ? (x * 100).toFixed(0) : (x * 100).toFixed(1)) + '%'; }

  var calcs = {
    odds: function () {
      var t = val('times'), n = Math.max(1, Math.min(20, Math.round(val('pans')) || 1)), r = L.odds(t, n);
      return big(n > 1 ? 'Chance that at least one of you gets a lot' : 'Chance of getting a lot', p100(r.any)) +
        rows([['Chance for each application', t > 1 ? '1 in ' + L.num(t, 1) : 'Everyone gets shares'], ['Similar IPOs to try for an even chance of one lot, with one application', L.num(r.triesForHalf, 0)]]);
    },
    profit: function () {
      var o = { issue: val('issue'), qty: val('qty'), sell: val('sell'), fees: val('fees') };
      if (!o.issue || !o.qty) return '<p>Enter the issue price and number of shares.</p>';
      var r = L.profit(o);
      return big(r.net >= 0 ? 'You keep a profit of' : 'You lose', L.inr(Math.abs(r.net))) +
        rows([['You paid', L.inr(r.buy)], ['Sale amount', L.inr(r.sell)], ['Transaction tax and charges', L.inr(r.costs)], ['Tax on the gain', L.inr(r.tax)], ['Price at which you break even', L.inr(r.breakeven, 2)]]);
    },
    us: function () {
      var o = { amount: val('amount'), sent: val('sent'), rate: val('rate'), markup: val('markup'), fee: val('fee'), offer: val('offer'), opening: val('opening') };
      if (!o.rate) return '<p>Enter the rupee rate for one dollar.</p>';
      var r = L.usCost(o);
      return big('Money you need ready', L.inr(r.needed)) +
        rows([['Of which tax collected at source, claimable later', L.inr(r.tcs)], ['Lost to transfer fee and currency markup', L.inr(r.lost)], ['Dollars that reach your broker', '$' + r.usd.toFixed(2)], ['Shares at the offer price', L.num(r.atOffer)], ['Shares at the price you expect to pay', L.num(r.atOpen)]]);
    },
    planner: function () {
      var cash = val('cash'), when = $('when').value, picks = [];
      document.querySelectorAll('.pick').forEach(function (el) {
        var i = bySlug(el.getAttribute('data-slug')), c = Math.round(parseFloat(el.querySelector('[type=number]').value) || 0);
        if (!el.querySelector('[type=checkbox]').checked || c < 1) return;
        var b = L.blockDates(i, when, D.holidays);
        picks.push({ amount: L.minAmount(i) * c, from: b.from, release: b.release });
      });
      if (!picks.length) return '<p>Tick an IPO to see your money by day.</p>';
      var r = L.plan(picks, cash), top = Math.max(r.peak, cash) || 1;
      return big(r.short ? 'You are short by' : 'Your cash covers it. Most blocked at once', L.inr(r.short || r.peak)) +
        '<div class="bars" role="img" aria-label="Money blocked on each day. The table below has the same figures.">' + r.days.map(function (d) {
          return '<i style="height:' + (d.blocked / top * 100) + '%" title="' + L.fmt(d.day, 'dow') + ': ' + L.inr(d.blocked) + ' blocked"></i>';
        }).join('') + '<div class="cash" style="bottom:' + (cash / top * 100) + '%"><span>Your cash</span></div></div><div class="ends"><span>' + L.fmt(r.days[0].day) + '</span><span>' + L.fmt(r.days[r.days.length - 1].day) + '</span></div>' +
        rows(r.days.filter(function (d, k) { return !k || d.blocked !== r.days[k - 1].blocked; }).map(function (d) {
          return ['From ' + L.fmt(d.day, 'dow'), L.inr(d.blocked) + ' blocked' + (d.over ? ', more than you have' : '')];
        }));
    }
  };
  var form = document.querySelector('[data-calc]');
  if (form) {
    var kind = form.getAttribute('data-calc');
    if (kind === 'planner') {
      var now = L.nowIST();
      var can = IN.filter(function (i) { var k = L.status(i, now).key; return L.minAmount(i) && (k === 'open' || k === 'soon'); });
      $('picks').innerHTML = can.map(function (i, k) {
        return '<div class="pick" data-slug="' + i.slug + '"><input type="checkbox" id="p' + k + '"><label for="p' + k + '"><b>' + L.esc(i.name) + '</b><small>' + L.inr(L.minAmount(i)) + ' each, closes ' + L.fmt(i.close) + '</small></label><input type="number" min="1" max="20" value="1" aria-label="Applications for ' + L.esc(i.name) + '"></div>';
      }).join('') || '<p>No IPO with a confirmed lot size is open or coming up.</p>';
    }
    if (kind === 'odds') { var q = parseFloat(new URLSearchParams(location.search).get('times')); if (q > 0) $('times').value = q; }
    var run = function () { $('out').innerHTML = calcs[kind](); };
    form.addEventListener('input', function (e) {
      if (e.target.id === 'pick') { var v = e.target.value.split(','); if (v[1]) { $('offer').value = v[0]; $('opening').value = v[1]; } }
      run();
    });
    run();
  }

  /* compare */
  if ($('cmp')) {
    var order = IN.filter(function (i) { return i.listPrice == null; });
    $('cmp-pick').innerHTML = [0, 1, 2].map(function (n) {
      return '<label class="field"><span>IPO ' + (n + 1) + '</span><select><option value="">None</option>' + order.map(function (i, k) { return '<option value="' + i.slug + '"' + (k === n ? ' selected' : '') + '>' + L.esc(i.name) + '</option>'; }).join('') + '</select></label>';
    }).join('');
    var draw = function () {
      var list = [].map.call($('cmp-pick').querySelectorAll('select'), function (s) { return bySlug(s.value); }).filter(Boolean), nw = L.nowIST();
      var f = [['Status', function (i) { return L.badge(i, nw); }], ['Type', function (i) { return i.board; }], ['Bidding', function (i) { return L.fmt(i.open) + ' to ' + L.fmt(i.close); }], ['Allotment', function (i) { return L.fmt(i.allotment); }], ['Listing', function (i) { return L.fmt(i.listing); }], ['Price band', L.band], ['Smallest bid', function (i) { var m = L.minAmount(i); return m ? L.inr(m) : 'Not confirmed'; }], ['Issue size', L.size], ['Goes to the company', function (i) { return i.fresh == null ? 'Not confirmed' : Math.round(i.fresh / (i.fresh + i.ofs) * 100) + '%'; }],
        ['What it does', function (i) { return L.esc(i.business); }], ['Income last year', function (i) { return i.k ? '₹' + L.num(i.k.income) + ' crore' : ''; }], ['Change on the year before', function (i) { return i.k ? L.pct(i.k.growth) : ''; }], ['Profit last year', function (i) { return i.k ? '₹' + L.num(i.k.profit) + ' crore' : ''; }], ['Borrowings, latest', function (i) { return i.k ? '₹' + L.num(i.k.debt) + ' crore' : ''; }], ['Value of company, times last year\'s profit', function (i) { return i.k && i.k.pe ? i.k.pe.toFixed(1) : ''; }], ['Promoters hold after', function (i) { return i.k && i.k.hold ? i.k.hold + '%' : 'Not confirmed'; }]];
      $('cmp').innerHTML = list.length ? '<div class="scroll"><table><thead><tr><th></th>' + list.map(function (i) { return '<th><a href="' + base + 'ipo/' + i.slug + '/">' + L.esc(i.name) + '</a></th>'; }).join('') + '</tr></thead><tbody>' + f.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + list.map(function (i) { return '<td>' + r[1](i) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<p>Choose at least one IPO.</p>';
    };
    $('cmp-pick').addEventListener('input', draw);
    draw();
  }

  /* the up or down quiz: [name, slug, industry, line, sales, profit, first day, went up] */
  var qz = document.querySelector('[data-quiz]');
  if (qz) {
    var pool = JSON.parse(qz.dataset.quiz), set, at, right;
    var begin = function () {
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      set = pool.slice(0, 10); at = right = 0; ask();
    };
    var focus = function () { var h = qz.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); };
    var ask = function (said) {
      var c = set[at], ok = said == null ? null : said === c[7];
      if (ok) right++;
      qz.innerHTML = '<p class="step">Company ' + (at + 1) + ' of 10. Right so far: ' + right + '</p><h2>' + (said == null ? L.esc(c[3]) : (ok ? 'Right. ' : 'Not this time. ') + L.esc(c[0]) + ' was ' + (c[7] ? 'above' : 'below') + ' its IPO price on ' + qz.dataset.day + '.') + '</h2>' +
        (said == null ? '' : '<p>' + L.esc(c[3]) + '. <a href="' + base + 'ipo/' + c[1] + '/">Read about it</a></p>') +
        rows([['Industry', L.esc(c[2])], ['Sales in a year', c[4] || 'None yet'], ['Profit or loss', c[5] ? 'Made a profit' : 'Lost money'], ['First day of trading', c[6] > 0 ? 'Closed above the IPO price' : c[6] < 0 ? 'Closed below the IPO price' : 'Closed at the IPO price']]) +
        '<p class="pick2">' + (said == null ? '<button type="button" class="btn" data-a="1">Up</button><button type="button" class="btn" data-a="0">Down</button>' : '<button type="button" class="btn" data-next>' + (at < 9 ? 'Next company' : 'See your score') + '</button>') + '</p>';
    };
    var end = function () {
      qz.innerHTML = '<h2>You got ' + right + ' of 10</h2><p>' + (right > 7 ? 'That is well above what a coin would get. Play again and see if it lasts.' : right > 3 ? 'A coin would get about 5. This is why nobody can promise you how an IPO will do.' : 'A coin would have done better. You are in good company.') + '</p><p class="pick2"><button type="button" class="btn" data-again>Play again</button></p>';
    };
    qz.addEventListener('click', function (e) {
      var k = e.target.closest('button'); if (!k) return;
      if (k.dataset.a) ask(+k.dataset.a); else if ('again' in k.dataset) begin(); else if (++at < 10) ask(); else end();
      focus();
    });
    begin();
  }
})();

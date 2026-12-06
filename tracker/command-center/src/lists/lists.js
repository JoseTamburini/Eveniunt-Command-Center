// Eveniunt Command Center, Lists module page (work items W6 to W9 of docs/lists-spec.md): loads the one save and the data, shows "Your lists",
// makes and removes lists, and on a list's tabs To get, To craft and Wanted (and the combined view) plans every list of a character together, adds
// items, changes amounts and flags, finishes and removes them, takes the typed stock ("I have", minus, plus, "Have all"), "Made", "Bought it",
// "Get it by", the order of ways and the steps' hand-in, and shows Undo. W9 adds market prices (the shared price service, kept on this device only),
// the next window of a timed node, and the notice that the game data changed since a list was last checked. Every change goes through LISTS.store (the edit functions), and the page writes one save
// at a time, as the Submersibles page does. Nothing is read from the game: the player types what they have.
(function () {
  'use strict';
  var CC = window.CC, S = window.LISTS.store, E = window.LISTS;
  var main = document.getElementById('view'), tabsEl = document.getElementById('tabs'), statusEl = document.getElementById('lstatus');
  // SH: the page's working state. sec: the saved section as last read or written (null when none is stored); rev and base: what the next write is
  // measured against (as in subs.js). queue: edits waiting for the write in flight. undo: the last 20 changes of this visit, newest first.
  var SH = { follow: null, upd: {}, problem: null, chars: [], tracker: null, log: null, sec: null, rev: null, base: null, queue: [], busy: null, reloadLater: false, undo: [], note: '', rest: null, drafts: {},
    view: { list: null, form: false, confirm: null, bought: null, mode: 'bought', search: '', addqty: '1', tab: 'wanted', all: {}, step: null, hide: false, sheet: false, combined: false, combinedOwner: null, row: null, offers: {}, spots: {}, uses: {}, pos: {}, srcAll: {}, edit: {}, notice: false, noticeAll: false, more: null } };
  // the phone keeps its stepper in the opened row (one copy of every control: the checks and the page read one "I have" per row)
  var NARROW = window.matchMedia ? window.matchMedia('(max-width: 700px)') : { matches: false };
  // R5 (finding 15): up to 1100 px the row has no room for a stepper beside the name; it is in the opened row, as on a phone
  var MIDLESS = window.matchMedia ? window.matchMedia('(max-width: 1100px)') : { matches: false };
  // D6: what the page remembers about itself (the closed sections per list, the last open list, view and step) is kept on this device in one entry, never in the save;
  // a private window simply forgets. Every section is open until the player closes it.
  var UIKEY = 'eveniunt-lists-ui', UI = { closed: {}, last: null, alarms: {} };
  try {
    var u0 = JSON.parse(localStorage.getItem(UIKEY) || 'null');
    if (u0 && typeof u0 === 'object') { if (u0.closed && typeof u0.closed === 'object') UI.closed = u0.closed; if (u0.last && typeof u0.last === 'object') UI.last = u0.last; if (u0.alarms && typeof u0.alarms === 'object') UI.alarms = u0.alarms; }
  } catch (e) { /* private window or unreadable: forget */ }
  function uiKey() { return SH.view.combined ? 'c|' + SH.view.combinedOwner : SH.view.list || ''; }
  function secOpen(id) { var c = UI.closed[uiKey()]; return !(c && c[id]); }
  function toggleSec(id) { var k = uiKey(), c = UI.closed[k] || (UI.closed[k] = {}); if (c[id]) delete c[id]; else c[id] = 1; if (!Object.keys(c).length) delete UI.closed[k]; saveUi(); }
  function saveUi() {
    UI.last = SH.view.combined ? { combined: true, owner: SH.view.combinedOwner, tab: SH.view.tab } : SH.view.list ? { list: SH.view.list, tab: SH.view.tab, step: SH.view.step } : null;
    try { localStorage.setItem(UIKEY, JSON.stringify({ v: 1, closed: UI.closed, last: UI.last, alarms: UI.alarms })); } catch (e) { /* private window */ }
  }
  function restoreUi() {
    var l = UI.last, sc = sec(); if (!l) return;
    var tab = l.tab === 'craft' || l.tab === 'wanted' ? l.tab : 'get';
    if (l.combined) { var ids = S.combined(sc).filter(function (i) { return S.ownerOf(sc.lists[i]) === l.owner; }); if (ids.length > 1) { SH.view.combined = true; SH.view.combinedOwner = l.owner; SH.view.tab = tab === 'craft' ? 'craft' : 'get'; } return; }
    if (l.list && sc.lists[l.list]) { SH.view.list = l.list; SH.view.tab = tab; if (l.step && (sc.lists[l.list].steps || {})[l.step]) SH.view.step = l.step; }
  }
  // Q2: a section shows 40 rows, then "Show all N"
  var CAP = 40;
  function capOf(id) { return SH.view.all[uiKey() + '|' + id] ? Infinity : CAP; }
  function moreHtml(id, shown, total) { return total > shown ? '<p class="acts-row showall">' + lk('Show all ' + total, 'showall', ' data-sec="' + id + '"') + '</p>' : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  // R7: what is typed in a sheet's unsent boxes (a new step's name, a new list's name) is kept per list and sheet across a redraw (another tab's save, a resize); it is dropped when it is sent or the sheet is closed
  function draftKey(f) { return String(SH.view.sheet) + '|' + (SH.view.list || '') + '|' + f; }
  function draftOf(f) { return SH.drafts[draftKey(f)] || ''; }

  // ------------------------------------------------------------------------------------------------ preferences and small edits (W9)
  // prefs.hideDone and prefs.priceWorld live in the save (spec section 4); prices never do. These edits write one unit and add no Undo entry.
  function prefEdit(s, key, val) {
    var orig = S.norm(s), d = clone(orig);
    d.prefs = d.prefs || {};
    if (val === undefined || val === null || val === '' || val === false) delete d.prefs[key]; else d.prefs[key] = val;
    var out = S.norm(d);
    if (JSON.stringify(out.prefs[key]) === JSON.stringify(orig.prefs[key])) return { section: orig, entry: null };
    return { section: out, expect: {} };
  }
  function setListStamp(s, id) {
    var orig = S.norm(s);
    if (!orig.lists[id]) return { error: 'This list was removed on another device or in another tab.' };
    var d = clone(orig); d.lists[id].data = String(DATA.stamp || '').slice(0, 60);
    var out = S.norm(d);
    if (JSON.stringify(out.lists[id]) === JSON.stringify(orig.lists[id])) return { section: orig, entry: null };
    return { section: out, expect: {} };
  }
  function syncPrefs() { SH.view.hide = !!(SH.sec && SH.sec.prefs && SH.sec.prefs.hideDone); }

  // ------------------------------------------------------------------------------------------------ market prices (W9, spec section 6)
  // The shared price service with Lists' own two keys and query. A stored price is [cheapest listing, recent average, world, last upload]; the
  // page judges it (a price counts only when it is a positive whole number). Prices live on this device only, never in the save.
  var REGION_OF = { Elemental: 'Japan', Gaia: 'Japan', Mana: 'Japan', Meteor: 'Japan', Aether: 'North-America', Crystal: 'North-America', Dynamis: 'North-America', Primal: 'North-America', Chaos: 'Europe', Light: 'Europe', Shadow: 'Europe', Materia: 'Oceania' };
  var PLACES = ['North-America', 'Europe', 'Japan', 'Oceania'].concat(Object.keys(REGION_OF).sort());
  var PR = { busy: false, error: null, errScope: null, partial: false, tried: {}, running: null, queued: null, want: [], dirty: false };
  var PC = { raw: undefined, scope: null, c: null };
  function posInt(n) { return typeof n === 'number' && isFinite(n) && n > 0 && Math.floor(n) === n; }
  function readReply(x) {
    if (!x || typeof x !== 'object') return null; // no usable reply: recorded as "no market data", never as 0
    var ls = Array.isArray(x.listings) ? x.listings : [], l = ls[0] || null;
    var hist = (Array.isArray(x.recentHistory) ? x.recentHistory : []).map(function (h) { return h && h.pricePerUnit; }).filter(posInt);
    var avg = hist.length ? Math.round(hist.reduce(function (a, b) { return a + b; }, 0) / hist.length) : Math.round(+x.averagePrice || +x.currentAveragePrice || 0);
    return [l ? (l.pricePerUnit === undefined ? 0 : l.pricePerUnit) : null, isFinite(avg) && avg > 0 ? avg : 0, l ? String(l.worldName || x.worldName || '') : '', +x.lastUploadTime > 0 ? +x.lastUploadTime : 0];
  }
  var PS = window.PRICE.create({ cacheKey: 'eveniunt-lists-prices', triedKey: 'eveniunt-lists-prices-tried', query: '?listings=1&entries=20', read: readReply,
    tradable: function (id) { return !!DATA && (itemFlags(id) & 1) !== 0; } });
  function sharedScope() { // the place the Tracker's market page uses: one world, one data centre, or (the default) the region
    try {
      var L = ((JSON.parse(localStorage.getItem('eveniunt-tracker-ui') || '{}') || {}).ui || {}).live || {}, region = REGION_OF[L.dc];
      if (L.mscope === 'world' && L.world) return L.world;
      if (L.dc) return L.mscope === 'dc' || !region ? L.dc : region;
    } catch (e) { /* none */ }
    return 'North-America';
  }
  function placeText(k) { return String(k || '').replace('-', ' '); } // the saved key stays "North-America"; the page says "North America"
  function priceScope() { return (SH.sec && SH.sec.prefs && SH.sec.prefs.priceWorld) || sharedScope(); }
  function cache() {
    var scope = priceScope(), raw = null;
    try { raw = localStorage.getItem('eveniunt-lists-prices'); } catch (e) { /* private window */ }
    if (PC.raw === raw && PC.scope === scope) return PC.c;
    PC.raw = raw; PC.scope = scope; PC.c = PS.cached(scope); PC.map = null;
    return PC.c;
  }
  // { itemId: gil } for the engine: only a cheapest listing that is a positive whole number
  function priceMap() {
    var c = cache();
    if (!c || !c.prices) return null;
    if (!PC.map) { PC.map = {}; Object.keys(c.prices).forEach(function (id) { var v = c.prices[id]; if (Array.isArray(v) && posInt(v[0])) PC.map[id] = v[0]; }); }
    return PC.map;
  }
  function failNow() { return PR.error && PR.errScope === priceScope() ? PR.error : null; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtClock(t, now) {
    var d = new Date(t), n = new Date(now), hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, diff = Math.round((day(d) - day(n)) / 86400000);
    return diff === 0 ? hm : diff === -1 ? 'yesterday ' + hm : d.getDate() + ' ' + MON[d.getMonth()] + ' ' + hm;
  }
  function gilText(n) { return Number(n).toLocaleString('en-US') + ' gil'; }
  // V4: a price, a level or a coordinate in a facts line is a figure of the mock-up's data style (bold, the data face)
  function figHtml(n) { return '<span class="ol-fig">' + esc(typeof n === 'number' ? Number(n).toLocaleString('en-US') : n) + '</span>'; }
  function gilFig(n) { return figHtml(n) + ' gil'; }
  // What one item's price is, case by case (spec section 6; unknown is never 0): { text, gil (counted price or null), seen (fetch time or 0), kept }
  // q: the quality of the row. The shared price service asks for one price per item (the listings of every quality, the first one counted), so it cannot tell a high-quality
  // price from an ordinary one: a high-quality row never shows or adds the ordinary price (it says so, and is left out of the subtotal).
  function priceInfo(item, now, q) {
    if (q === 'hq') return { gil: null, seen: 0, hq: true, text: 'High-quality price unknown' };
    var c = cache(), v = c && c.prices ? c.prices[item] : undefined, bad = failNow(), place = placeText(priceScope());
    var sorry = 'Market prices could not be fetched; ';
    if (Array.isArray(v)) {
      var min = v[0], seen = PS.seenAt(c, item);
      if (posInt(min)) {
        return { gil: min, seen: seen, kept: !!bad, text: gilText(min) + ' before tax, ' + place + (v[2] ? ' (cheapest on ' + v[2] + ')' : '') + ', ' + (bad ? 'last seen ' : 'fetched ') + fmtClock(seen, now) + (bad ? '. ' + sorry + 'showing the last known market prices.' : '') };
      }
      if (min === null && posInt(v[1])) return { gil: null, seen: 0, text: 'No listings now; recent sales about ' + gilText(v[1]) };
      return { gil: null, seen: 0, text: 'No market price' };
    }
    if (c && c.none && c.none[item] != null) return { gil: null, seen: 0, text: 'No market data for this item' };
    if (bad) return { gil: null, seen: 0, text: 'Price not fetched. ' + sorry + 'showing no market prices.' };
    return { gil: null, seen: 0, text: PR.busy ? 'Fetching the price…' : 'Price not fetched' };
  }
  function priceRow(ln, now) {
    var pi = priceInfo(ln.item, now, ln.quality);
    var t = pi.text, i = t.indexOf(' before tax'), head = i >= 0 ? t.slice(0, i + 11) : t, more = i >= 0 ? t.slice(i + 11) : ''; // a phone shows the price; the place and the time are in the opened row
    return '<span class="price-line" data-price="' + (pi.gil || '') + '">' + esc(head).replace(/^([\d,]+) gil/, function (m, n) { return figHtml(n) + ' gil'; }) + (more ? '<span class="pl-more">' + esc(more) + '</span>' : '') + '</span>';
  }
  // "about N gil for M items; K items without a price" over the market rows the chosen lists share (spec section 6)
  function priceTotal(V, keys, sums, now) {
    var gil = 0, n = 0, none = [], seen = [], c = cache();
    keys.forEach(function (k) {
      var ln = V.plan.lines[k], pi = priceInfo(ln.item, now, ln.quality);
      if (pi.gil) { gil += pi.gil * sums[k].got; n++; seen.push(ln.item); } else none.push(itemName(ln.item) + (pi.hq ? ' (high quality)' : ''));
    });
    var oldest = PS.oldest(c, seen), part = PR.partial && PR.errScope === priceScope() ? ' Some market prices could not be fetched; those items show their last known price.' : '';
    var attrs = ' data-gil="' + gil + '" data-priced="' + n + '" data-unpriced="' + none.length + '"';
    if (!n && none.length) return '<p class="price-total"' + attrs + '>No market prices yet: ' + none.length + ' item' + (none.length === 1 ? '' : 's') + ' without a price (' + esc(none.join(', ')) + ').' + esc(part) + '</p>'; // never "about 0 gil for 0 items"
    return '<p class="price-total"' + attrs + '>Buying on the market, before tax: about ' + gilText(gil) + ' for ' + n + ' item' + (n === 1 ? '' : 's') +
      (none.length ? '; ' + none.length + ' item' + (none.length === 1 ? '' : 's') + ' without a price (' + esc(none.join(', ')) + ')' : '') + (oldest ? ' (prices seen ' + esc(fmtClock(oldest, now)) + ')' : '') + '.' + esc(part) + '</p>';
  }
  // P10: the price service is asked for every row of the shown plan that can be sold on the market (not only the market section: the opened row of a gather, merchant,
  // trade or craft row shows the price too), whatever its section is showing (closed, or past the 40 rows shown). The service makes its own batches of 100 and keeps its
  // 15-minute rule. A high-quality row is left out (the service cannot tell its price from the ordinary one); a currency is earned, not bought.
  function wantPrices(V, sums) {
    var seen = {}, out = PR.want;
    out.forEach(function (i) { seen[i] = 1; });
    function add(item) { if (!seen[item] && (itemFlags(item) & 1) && !isCurrency(item)) { seen[item] = 1; out.push(item); } }
    var mk = (V.plan.shop && V.plan.shop.market) || [], order = mk.filter(function (k) { return sums[k]; }).concat(Object.keys(sums).filter(function (k) { return mk.indexOf(k) < 0; }));
    order.forEach(function (k) {
      var ln = V.plan.lines[k], x = sums[k];
      if (!ln || !(x.need > 0) || isEarn(ln)) return;
      if (ln.quality !== 'hq') add(ln.item);
      // #543 (the line in the opened row) compares a merchant's price with the cost of the materials: the materials of a merchant-sold item that can also be crafted are asked for too
      if (ln.part === 'normal' && (ln.by === 'vendor' || ln.by === 'craft') && unitGil(ln.item) !== null) {
        var r = DATA.recipes[ln.by === 'craft' ? ln.recipe : recipesOf(ln.item)[0]];
        if (r) r[5].forEach(function (g) { add(g[0]); });
      }
    });
  }
  function placeSelect() {
    var cur = (SH.sec && SH.sec.prefs && SH.sec.prefs.priceWorld) || '';
    return '<label class="lfield"><span>Market prices from</span><select data-f="priceWorld"><option value="">' + esc(placeText(priceScope())) + ' (shared place setting)</option>' +
      PLACES.map(function (d) { return '<option' + (cur === d ? ' selected' : '') + ' value="' + esc(d) + '">' + esc(placeText(d)) + '</option>'; }).join('') + '</select></label>';
  }
  // One automatic attempt per 15 minutes per place per device (kept in device storage, so a reload honours it too); Refresh tries at once. A Refresh or a change
  // of place during a fetch is not dropped: one follow-up is kept and runs when the running fetch ends.
  function loadPrices(force) {
    var ids = PR.want || [];
    if (!ids.length || !DATA) return;
    var scope = priceScope(), now = Date.now();
    if (PR.busy) { if (force || scope !== PR.running) PR.queued = { force: !!(force || (PR.queued && PR.queued.force)) }; return; }
    var c = PS.cached(scope);
    PR.tried = PS.triedLoad(PR.tried);
    if (!force && (!PS.mayTry(PR.tried, scope, now, false) || (c && !PS.needed(c, ids, now).length))) return;
    PR.busy = true; PR.running = scope; PS.triedSave(scope, now, PR.tried);
    PS.fetchPrices(scope, ids, !!force).then(function (r) { if (scope === priceScope()) { PR.errScope = scope; PR.error = r.error || null; PR.partial = !!r.partial; } })
      .catch(function (e) { if (scope === priceScope()) { PR.errScope = scope; PR.error = (e && e.message) || 'no connection'; } })
      .then(function () {
        PR.busy = false; PR.running = null;
        var q = PR.queued; PR.queued = null;
        if (q) loadPrices(q.force);
        var ae = document.activeElement;
        if (ae && main.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) PR.dirty = true; // a redraw would take the focus from a field being typed in
        else render();
      });
  }

  // ------------------------------------------------------------------------------------------------ timed nodes (W9)
  var ET_HOUR = 175000, ET_DAY = 24 * ET_HOUR;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function etClock(ms) { return pad2(Math.floor((ms % ET_DAY) / ET_HOUR)) + ':' + pad2(Math.floor((ms % ET_HOUR) / ET_HOUR * 60)); }
  function realDur(ms) { var m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; }
  function windowText(hours, minutes, now) {
    var w = E.nextWindow(hours, minutes, now);
    if (!w) return '';
    // R7 (sixth round): the start times are the game's; the length of a window is Teamcraft's figure, not yet proved against the game's own sheet. L8: its source is said once per screen (WINDOW_SRC), not on each row
    return w.open ? 'open now, closes ' + etClock(w.closesAt) + ' Eorzea time, in about ' + realDur(w.closesAt - now) : 'opens ' + etClock(w.opensAt) + ' Eorzea time, in ' + realDur(w.opensAt - now);
  }
  // R2: the window is the shown (chosen) spot's own; the engine's merged-free `timed` only stands in for data without spots
  // the words " Eorzea time" are a span of their own: a phone's row drops them (the minutes to the window say when it is) and the opened row has the whole sentence
  function windowHtml(t) { var h = esc(t), c = h.replace(/(, closes |^opens )([0-9:]+)( Eorzea time, )/, '$1<span class="cl">$2<span class="et">$3</span></span>').replace(/\bin (about )/, 'in <span class="ab">$1</span>'); return c !== h ? c : h.replace(' Eorzea time', '<span class="et"> Eorzea time</span>'); } // E1 (mock-up): a row says "open now, closes in N min" and "opens in N min" at every width; the Eorzea clock times and "about" are in the opened row
  var WINDOW_SRC = ' Window length from Teamcraft data.';
  function windowRow(ln, now, timed) {
    timed = timed === undefined ? ln.timed : timed;
    if (!timed) return '';
    var t = windowText(timed.hours, timed.minutes, now);
    return t ? '<span class="w-window" data-hours="' + esc(timed.hours.join(',')) + '" data-mins="' + timed.minutes + '">' + windowHtml(t) + '</span>' : '';
  }
  function tickWindows() {
    var now = Date.now();
    SH.timed = currentTimed(); // the timed rows of the screen on view, whichever step it is on (To get, To craft, Wanted); the alarm watches SH.watch instead (every list)
    alarmTick(now);
    [].forEach.call(main.querySelectorAll('.w-window'), function (el) {
      var hrs = el.getAttribute('data-hours').split(',').map(Number), mins = +el.getAttribute('data-mins'), t = windowText(hrs, mins, now);
      if (t && el.textContent !== t) el.innerHTML = windowHtml(t);
      var lr = el.closest('.get-row .lr'), w = lr && E.nextWindow(hrs, mins, now); // look v2: a node that opens while the page is up changes its row's state
      if (w) { var st = w.open ? 'act' : 'wait'; if (lr.getAttribute('data-st') !== st) {
        lr.setAttribute('data-st', st);
        var role = w.open ? 'ol-r-back' : 'ol-r-out', old = w.open ? 'ol-r-out' : 'ol-r-back'; // K9: the row and its block follow the state
        [lr.parentNode, lr.querySelector('.ol-sb')].forEach(function (e) { if (e) { e.classList.remove(old); e.classList.add(role); } });
      } }
    });
  }

  // ------------------------------------------------------------------------------------------------ the patch notice (W9, spec section 6)
  function stampParts(s) { var m = /^(\d+)\.(\d+)(\S*)/.exec(String(s || '')); return m ? [+m[1], +m[2], m[3]] : null; }
  function stampNewer(a, b) { var x = stampParts(a), y = stampParts(b); if (!x || !y) return false; return x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2]; }
  function ingText(row) { var p = row[5].map(function (g) { return g[1] + ' ' + itemName(g[0]); }); return p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0] || 'nothing'; }
  function ingMap(row) { var o = {}; row[5].forEach(function (g) { o[g[0]] = (o[g[0]] || 0) + g[1]; }); return o; }
  // The entries from the list's stamp to the newest, chained by from and to; null when the stamp is not in the chain.
  function chainFrom(stampText) {
    var ents = DATA.changes || [], used = {}, cur = stampText, out = [];
    for (;;) {
      var i = -1; ents.forEach(function (e, n) { if (i < 0 && !used[n] && e && e.from === cur) i = n; });
      if (i < 0) break;
      used[i] = 1; out.push(ents[i]); cur = ents[i].to;
    }
    return out.length ? out : null;
  }
  // { lines: [...] } the differences, { plain: true } when the details are not available, or null when nothing is to be said
  function patchNotice(h, id, sc) {
    var stampText = h && h.data;
    if (!stampText || !DATA.stamp || stampText === DATA.stamp || stampNewer(stampText, DATA.stamp)) return null;
    var chain = chainFrom(stampText);
    if (!chain) return { plain: true };
    var old = Object.assign({}, DATA.recipes), seen = {};
    chain.forEach(function (e) {
      Object.keys(e.recipes || {}).forEach(function (r) { if (!seen[r]) { seen[r] = 1; if (e.recipes[r][0] == null) delete old[r]; else old[r] = e.recipes[r][0]; } });
      Object.keys(e.gone || {}).forEach(function (r) { if (!seen[r]) { seen[r] = 1; old[r] = e.gone[r]; } });
    });
    var lists = [{ id: id, steps: h.steps || {}, targets: targetsOf(sc, id).filter(function (k) { return !sc.targets[k].done; }).map(function (k) { var t = clone(sc.targets[k]); t.id = k.slice(id.length + 1); return t; }) }];
    var oldTree = E.tree(Object.assign({}, DATA, { recipes: old }), lists), newTree = E.tree(DATA, lists), lines = [];
    Object.keys(seen).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
      var o = old[r], n = DATA.recipes[r], row = o || n;
      if (!row || (o && n && JSON.stringify(o) === JSON.stringify(n))) return;
      if (!oldTree.has(row[0]) && !newTree.has(row[0]) && !(n && newTree.has(n[0]))) return;
      var nm = itemName(row[0]);
      if (o && !n) lines.push(nm + ' can no longer be crafted (it was made from ' + ingText(o) + ').');
      else if (!o && n) lines.push(nm + ' can now be crafted from ' + ingText(n) + '.'); // an added recipe (old row null, W14)
      else {
        var before = lines.length;
        if (o[1] !== n[1]) lines.push(nm + ' now makes ' + n[1] + ', was ' + o[1] + '.');
        var a = ingMap(o), b = ingMap(n);
        Object.keys(b).forEach(function (g) { if (a[g] === undefined) lines.push(nm + ' now also needs ' + b[g] + ' ' + itemName(+g) + '.'); else if (a[g] !== b[g]) lines.push(nm + ' now needs ' + b[g] + ' ' + itemName(+g) + ', was ' + a[g] + '.'); });
        Object.keys(a).forEach(function (g) { if (b[g] === undefined) lines.push(nm + ' no longer needs ' + itemName(+g) + ' (was ' + a[g] + ').'); });
        if (lines.length === before) lines.push(nm + ' has changed crafting details.');
      }
    });
    return { lines: lines };
  }
  // F4: a one-line slab under the list head ("Game data changed since this list was last checked · 3 changes in this list · Show"), opening into its lines
  function noticeHtml(h, id, sc) {
    var n = patchNotice(h, id, sc);
    if (!n) return '';
    var ok = rb('OK, noted', 'noted', '', 'lbtn-p');
    if (n.plain) return '<section class="patch-notice" role="status"><div class="pn-line"><p class="pn-t"><b>Game data changed since this list was last checked; the details for that version are not available.</b> Nothing in this list was changed.</p>' + ok + '</div></section>';
    var open = SH.view.notice, ls = n.lines, shownLines = open && !SH.view.noticeAll ? ls.slice(0, 5) : ls;
    return '<section class="patch-notice' + (open ? ' open' : '') + '" role="status"><div class="pn-line"><h2>Game data changed<span class="pn-long"> since this list was last checked</span></h2>' +
      (ls.length ? '<span class="pn-sum">' + ls.length + ' change' + (ls.length === 1 ? '' : 's') + '<span class="pn-long"> in this list</span></span>' + lk(open ? 'Hide' : 'Show', 'notice', ' aria-expanded="' + (open ? 'true' : 'false') + '"') : '<span class="pn-sum">None of the recipes this list uses changed.</span>' + ok) + '</div>' +
      (open && ls.length ? '<div class="pn-body"><ul class="patch-lines">' + shownLines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' + (ls.length > 5 && !SH.view.noticeAll ? '<p class="acts-row">' + lk('Show all ' + ls.length + ' changes', 'notice-all') + '</p>' : '') +
        '<p class="muted">Nothing in this list was changed: every wanted item, amount, setting, step, way and stock count is kept.</p><p class="acts-row">' + ok + '</p></div>' : '') + '</section>';
  }

  // data/lists.json plus `log` and `noHandOver`, built in by build.js (packed when that is smaller)
  var DATA = null, RECIPES_OF = null, NAMES = null;
  function loadData() {
    var p = window.LISTS_DATA ? Promise.resolve(window.LISTS_DATA) : CC.unpack(window.LISTS_DATA_PACKED).then(JSON.parse);
    return p.then(function (d) { DATA = d; });
  }
  function loadSave() {
    return CC.read().then(function (r) {
      SH.problem = null;
      var doc = CC.emptyDoc();
      if (r.raw != null) { try { doc = CC.checkDoc(r.raw); } catch (e) { SH.problem = e.message; return; } } // unreadable or newer: never written over
      SH.chars = doc.chars; SH.tracker = doc.modules.tracker || null; SH.sec = doc.modules.lists || null; SH.rev = r.rev; SH.base = SH.sec ? clone(SH.sec) : null; syncPrefs();
    }).catch(function (e) { SH.problem = e.message; });
  }

  // ------------------------------------------------------------------------------------------------ writing: one save at a time
  // An edit is a function of the section as it is when its turn comes: { section, entry } | { error } from LISTS.store (or LISTS.store.undo).
  // opts.undoOf: the undo entry this edit applies; opts.after(result): called once the change is saved.
  function act(f, opts) { SH.queue.push({ f: f, o: opts || {} }); return pump(); }
  function pump() {
    if (SH.busy) return SH.busy;
    if (!SH.queue.length || SH.problem) return Promise.resolve();
    var job = SH.queue.shift();
    SH.busy = Promise.resolve().then(function () { return doJob(job); }).catch(function () { /* settled in doJob */ }).then(function () {
      SH.busy = null;
      if (SH.queue.length) return pump();
      if (SH.reloadLater) { SH.reloadLater = false; return reload(); }
    });
    return SH.busy;
  }
  function dropEntry(entry) { SH.undo = SH.undo.filter(function (e) { return e !== entry; }); }
  // R3-2: an edit is applied to the tab's own copy and written with the merge and its rules as always, plus a conditional write (LI5): the units the edit changes are
  // expected to be stored as this tab saw them, so a stale tab cannot save a result worked out from an old figure nor an Undo of another tab's change.
  // Plus, minus and Have all (opts.rebase) are relative to the stock: when refused they are worked out again on the newest saved copy (three tries in all).
  // A typed stock (opts.typed) is an absolute value and keeps writing without the condition; an Undo keeps the store's own condition.
  function refresh() {
    return CC.read().then(function (r) {
      var doc = r.raw == null ? CC.emptyDoc() : CC.checkDoc(r.raw);
      SH.rev = r.rev; SH.chars = doc.chars; SH.tracker = doc.modules.tracker || null; SH.sec = doc.modules.lists || null; SH.base = SH.sec ? clone(SH.sec) : null; syncPrefs();
    });
  }
  function changedUnits(seen, result) {
    var A = CC.flatModules({ lists: seen }), B = CC.flatModules({ lists: result }), out = {};
    B.forEach(function (v, k) { if (!A.has(k) || A.get(k) !== v) out[k] = A.has(k) ? A.get(k) : null; });
    A.forEach(function (v, k) { if (!B.has(k)) out[k] = v; });
    return out;
  }
  function doJob(job, attempt) {
    attempt = attempt || 1;
    var seen = SH.sec || S.emptySection(), res = job.f(seen), isUndo = !!job.o.undoOf;
    if (res.error) {
      SH.note = res.error; SH.rest = null;
      if (isUndo) dropEntry(job.o.undoOf);
      render(); return null;
    }
    if (!res.entry && !res.expect) { if (res.capped) SH.note = S.lines.capped; render(); return null; } // nothing changed (a cleared amount keeps the old one)
    var expect = res.expect;
    if (!isUndo && !job.o.typed) { expect = changedUnits(seen, res.section); if (res.expect) Object.keys(res.expect).forEach(function (k) { expect[k] = res.expect[k]; }); }
    var figBefore = figsNow(); // P9: the figures of every row before this change, to name the rows that follow it
    return CC.writeSection('lists', res.section, { rev: SH.rev, base: SH.base, expect: expect }).then(function (r) {
      SH.rev = r.rev; SH.base = clone(r.section); SH.sec = r.section; SH.chars = r.doc.chars; SH.tracker = (r.doc.modules && r.doc.modules.tracker) || SH.tracker;
      SH.note = ''; SH.rest = null;
      if (isUndo) dropEntry(job.o.undoOf);
      else if (res.entry) { SH.undo.unshift(res.entry); if (SH.undo.length > 20) SH.undo.length = 20; }
      if (job.o.after) job.o.after(res);
      followUp(figBefore, figsNow(), job.o.item, isUndo);
      if (res.capped) SH.note = SH.note ? SH.note + ' ' + S.lines.capped : S.lines.capped; // a count was kept at 999,999
      render();
    }, function (e) {
      if (job.o.rebase && attempt < 3 && e && /another tab since/.test(e.message)) return refresh().then(function () { return doJob(job, attempt + 1); }, function () { return refused(e); }); // a relative stock change: worked out again on the newest saved copy; if the newest copy cannot be read, the refusal below says so (review R4-2: never dropped silently)
      return refused(e);
    });
    function refused(e) {
      // A refused write: show the saved copy again and say so; edits waiting behind it were made on the old copy and are dropped.
      SH.queue.length = 0;
      var elsewhere = !!(e && /on another device or in another tab/.test(e.message)); // the store's refusals (LI1 to LI5) all say so
      return CC.read().then(function (r) {
        var doc = r.raw == null ? CC.emptyDoc() : CC.checkDoc(r.raw);
        SH.rev = r.rev; SH.chars = doc.chars; SH.tracker = doc.modules.tracker || null; SH.sec = doc.modules.lists || null; SH.base = SH.sec ? clone(SH.sec) : null; syncPrefs();
        if (isUndo && elsewhere) { dropEntry(job.o.undoOf); SH.note = S.lines.undo; } else SH.note = 'Not saved on this device: ' + e.message + ' The page now shows what is saved; re-enter any unsaved edits if you still need them.';
        SH.rest = null; render();
      }).catch(function () {
        SH.problem = 'The saved data could not be reloaded after a refused save; reload the page to continue.';
        SH.note = 'Not saved on this device: ' + (e && e.message) + ' ' + SH.problem; render();
      });
    }
  }
  // No Undo for the two actions on a "Restored list": the save refuses a write that makes a wanted item without its list again (LI2), so an Undo would only be refused.
  function noUndo(res) { if (res && res.entry) dropEntry(res.entry); }
  function labeled(res, label) { if (res && res.entry) res.entry.label = label; return res; }

  // ------------------------------------------------------------------------------------------------ reading
  // List order is fixed (spec section 4): by `order`, then `made`, then the id as plain text.
  function sortedIds(lists) {
    return Object.keys(lists).sort(function (a, b) {
      var x = lists[a], y = lists[b];
      return (x.order || 0) - (y.order || 0) || (x.made || 0) - (y.made || 0) || (a < b ? -1 : a > b ? 1 : 0);
    });
  }
  function count(o) { return o ? Object.keys(o).length : 0; }
  function sec() { return SH.sec || S.emptySection(); }
  function nameOfChar(c) { if (!c) return 'No character'; var f = SH.chars.filter(function (x) { return x.id === c; })[0]; return f ? f.name : 'Character ' + c; }
  function itemName(id) { var it = DATA && DATA.items && DATA.items[id]; return it ? it[0] : 'item ' + id; }
  // Free Company workshop projects (R4): a result item of DATA.projects; its kind 0 is a submarine part, 1 an airship part
  function projectOf(item) { return (DATA && DATA.projects && DATA.projects[item]) || null; }
  function projectWord(p) { return p[0] === 1 ? 'Airship part' : 'Submarine part'; }
  var PROJ_BY_NAME = null;
  function projectKindByName(name) { // the stamp on Your lists: a list named after a part with only "Phase n" steps (the save has no field for it)
    if (!PROJ_BY_NAME) { PROJ_BY_NAME = {}; Object.keys((DATA && DATA.projects) || {}).forEach(function (id) { var it = DATA.items[id]; if (it) PROJ_BY_NAME[it[0]] = DATA.projects[id][0]; }); }
    return Object.prototype.hasOwnProperty.call(PROJ_BY_NAME, name) ? PROJ_BY_NAME[name] : null;
  }
  function projectStamp(l) {
    var k = projectKindByName(l.name), st = l.steps || {}, ids = Object.keys(st);
    if (k === null || !ids.length || !ids.every(function (i) { return /^(Part \d+, )?Phase \d+$/.test(st[i].name); })) return '';
    return ' <span class="lstamp plain proj">' + projectWord([k]) + '</span>';
  }
  function recipesOf(item) {
    if (!RECIPES_OF) {
      RECIPES_OF = {};
      Object.keys(DATA.recipes || {}).forEach(function (id) { var r = DATA.recipes[id]; (RECIPES_OF[r[0]] = RECIPES_OF[r[0]] || []).push(+id); });
      Object.keys(RECIPES_OF).forEach(function (k) { RECIPES_OF[k].sort(function (a, b) { return DATA.recipes[a][3] - DATA.recipes[b][3] || a - b; }); });
    }
    return RECIPES_OF[item] || [];
  }
  function itemFlags(item) { var it = DATA.items[item]; return it ? it[1] | 0 : 0; }
  function canHq(item) { return (itemFlags(item) & 2) !== 0; }
  function canColl(item) { return (itemFlags(item) & 4) !== 0 || recipesOf(item).some(function (r) { return (DATA.recipes[r][6] & 8) !== 0; }); }
  function search(q) {
    q = String(q || '').trim().toLowerCase();
    if (q.length < 2) return [];
    if (!NAMES) NAMES = Object.keys(DATA.items).filter(function (id) { return +id !== 1; }).map(function (id) { return [+id, DATA.items[id][0], DATA.items[id][0].toLowerCase()]; });
    var hits = NAMES.filter(function (n) { return n[2].indexOf(q) >= 0; });
    hits.sort(function (a, b) { return (a[2].indexOf(q) !== 0) - (b[2].indexOf(q) !== 0) || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0) || a[0] - b[0]; });
    return hits.slice(0, 25);
  }
  function targetsOf(sc, listId) {
    var p = listId + '.';
    return Object.keys(sc.targets).filter(function (k) { return k.slice(0, p.length) === p; }).sort(function (a, b) {
      return (sc.targets[a].at || 0) - (sc.targets[b].at || 0) || (a < b ? -1 : a > b ? 1 : 0);
    });
  }
  // The plan of one owner: every list of that owner together, in list order (spec section 5: a list is never planned alone).
  // P9: the plan is memoised per saved section, owner and price map (the engine takes its input unchanged and has no clock), so the figures kept before and after an edit
  // (the rows that followed) and the redraw that comes next work out one plan, not three
  var PLAN_MEMO = [];
  function planOf(sc, owner, noPrices) {
    var pm = noPrices ? null : priceMap(), i;
    for (i = 0; i < PLAN_MEMO.length; i++) { var m = PLAN_MEMO[i]; if (m.sc === sc && m.owner === owner && m.np === !!noPrices && m.pm === pm) return m.plan; }
    var plan = planNow(sc, owner, noPrices, pm);
    PLAN_MEMO.unshift({ sc: sc, owner: owner, np: !!noPrices, pm: pm, plan: plan }); if (PLAN_MEMO.length > 6) PLAN_MEMO.length = 6;
    return plan;
  }
  function planNow(sc, owner, noPrices, pm) {
    var st = S.stateOf(sc, owner), ids = sortedIds(sc.lists).filter(function (id) { return S.ownerOf(sc.lists[id]) === owner; });
    var lists = ids.map(function (id) {
      return { id: id, steps: sc.lists[id].steps || {}, targets: targetsOf(sc, id).map(function (k) { var t = clone(sc.targets[k]); t.id = k.slice(id.length + 1); return t; }) };
    });
    var order = sc.owners[owner] && sc.owners[owner].order;
    return E.plan(DATA, { order: order || '', ways: st.ways, have: st.have, lists: lists, prices: noPrices ? null : pm });
  }
  // the plan line a wanted item counts in (the engine's own rule: make, then collectable, then high quality, then ordinary)
  // The recipe a wanted item is planned with: its own when it is a recipe of the item, else the item's recipe of lowest level (the engine's rule).
  function recipeOfTarget(t) {
    var r = t.recipe && DATA.recipes[t.recipe];
    if (r && r[0] === t.item) return +t.recipe;
    return recipesOf(t.item)[0] || 0;
  }
  // W14: a must-craft or collectable line belongs to one recipe, so the row's own line is the one of its own recipe, never another recipe of the product
  function lineFor(plan, t) {
    var keys = plan.items[t.item] || [], want = t.make ? 'make' : t.coll ? 'coll' : t.hq ? 'hq' : 'normal', found = null, fb = null, rid = recipeOfTarget(t);
    keys.forEach(function (k) { var ln = plan.lines[k]; if (ln.part === want && (want === 'make' || want === 'coll' ? ln.recipe === rid : true) && !found) found = ln; if (ln.part === 'normal' && !fb) fb = ln; });
    // W15: a must-craft row crafted in full has no line and never borrows another recipe's line (W16: one not yet complete shows its actual plan line, as when no recipe is usable)
    if (t.make && (t.crafted || 0) >= t.qty) return found;
    var other = null; keys.forEach(function (k) { var ln = plan.lines[k]; if (!other && ln.part !== 'make' && ln.part !== 'coll') other = ln; });
    return found || fb || other;
  }
  function askedQuality(t) { return t.coll ? 'coll' : t.hq ? 'hq' : 'nq'; }
  // a must-craft wanted item's stock is counted in the quality it asks for (W14); any other row follows its plan line
  function qualityOf(t, ln) { return t.make && ln && ln.part === 'make' ? askedQuality(t) : ln && ln.quality ? ln.quality : askedQuality(t); }
  function qWord(q) { return q === 'hq' ? 'high quality' : q === 'coll' ? 'collectable' : 'ordinary'; }

  // ------------------------------------------------------------------------------------------------ plan views (W8)
  var JOBS = ['Carpenter', 'Blacksmith', 'Armorer', 'Goldsmith', 'Leatherworker', 'Weaver', 'Alchemist', 'Culinarian'], GATHER_JOBS = ['Miner', 'Botanist', 'Fisher'];
  var DEFAULT_ORDER = ['vendor', 'craft', 'gather', 'trade', 'market'];
  var WAY_TEXT = {
    vendor: 'Buy from a merchant for gil. If an ordinary merchant sells it for gil, you buy it, and the materials to craft it are left out.',
    craft: 'Craft it.', gather: 'Gather it.',
    trade: 'Trade for it with another currency (scrips, tomestones, seals, tokens). These are not counted as easy, so they come after crafting and gathering unless you move them up.',
    market: 'Buy on the market board.'
  };
  var WAY_LABEL = { vendor: 'Buy from a merchant (gil)', craft: 'Craft it', gather: 'Gather it', trade: 'Trade for other currencies', market: 'Buy on the market board', have: 'I have enough of this (do not count it)', '': 'Use the usual order' };
  // R3: Crystals (shards, crystals and clusters that are gathered) before Gather; Currencies to earn (a display group of the way "other") before Other
  var SECTIONS = [['vendor', 'Buy from a merchant'], ['crystal', 'Crystals'], ['gather', 'Gather'], ['trade', 'Trade for a currency'], ['market', 'Buy on the market'], ['earn', 'Currencies to earn'], ['other', 'Other'], ['have', 'Not in your typed stock'], ['left', 'Left over']];
  var CUR_LINE = 'This is a currency: it is earned, not bought';
  var RECORD_LINE = 'You recorded more crafts than the materials you typed cover. Check what you have.';
  var QFIELDS = ['need', 'given', 'outside', 'short', 'crafts', 'trades', 'got', 'makes'];

  function orderOf(sc, owner) {
    var o = sc.owners[owner] && sc.owners[owner].order, a = typeof o === 'string' ? o.split(/\s+/).filter(Boolean) : [];
    if (a.length !== 5) return DEFAULT_ORDER.slice();
    for (var i = 0; i < 5; i++) if (DEFAULT_ORDER.indexOf(a[i]) < 0 || a.indexOf(a[i]) !== i) return DEFAULT_ORDER.slice();
    return a;
  }
  function ownerListIds(sc, owner) { return sortedIds(sc.lists).filter(function (id) { return S.ownerOf(sc.lists[id]) === owner; }); }
  function stepIdsOf(h) { var steps = (h && h.steps) || {}; return Object.keys(steps).sort(function (a, b) { return (steps[a].n || 0) - (steps[b].n || 0) || (a < b ? -1 : a > b ? 1 : 0); }); }
  // V: what one screen shows: the plan of the whole owner (every list together) and the lists the screen is about
  function buildV(ids, owner) {
    var sc = sec();
    return { sc: sc, owner: owner, ids: ids, ownerIds: ownerListIds(sc, owner), plan: planOf(sc, owner), applied: false, char: nameOfChar(owner === 'u' ? '' : owner) };
  }
  // the shares of the chosen lists (and one step, or null for all of them) added up, per plan line
  function sumShares(plan, ids, stepId) {
    var set = {}, out = {}; ids.forEach(function (i) { set[i] = 1; });
    plan.shares.forEach(function (s) {
      if (!set[s.list] || (stepId !== null && s.step !== stepId)) return;
      Object.keys(s.lines).forEach(function (k) {
        var x = s.lines[k], o = out[k] || (out[k] = { need: 0, given: 0, outside: 0, short: 0, crafts: 0, trades: 0, got: 0, makes: 0, from: { nq: 0, hq: 0, coll: 0 } });
        QFIELDS.forEach(function (f) { o[f] += x[f]; });
        ['nq', 'hq', 'coll'].forEach(function (q) { o.from[q] += x.from[q]; });
      });
    });
    return out;
  }
  // R3: a currency that nothing here can give (tomestones, scrips, seals, tokens: the way "other") is earned, not bought, so it is counted apart from "to get"
  var CURSET = null;
  function isCurrency(item) { if (!CURSET) { CURSET = {}; (DATA.currencies || []).forEach(function (i) { CURSET[i] = 1; }); } return !!CURSET[item]; }
  function isEarn(ln) { return ln.by === 'other' && isCurrency(ln.item); }
  function isCrystal(item) { return (itemFlags(item) & 8) !== 0; }
  function figures(plan, sums) {
    var get = 0, craft = 0;
    Object.keys(sums).forEach(function (k) { var ln = plan.lines[k], x = sums[k]; if (ln.by === 'craft') craft += x.crafts; else if (isEarn(ln)) { /* a currency is never added to items or to another currency: one figure each, in curTotalsHtml */ } else if (ln.by !== 'have') get += x.got; });
    return { get: get, craft: craft };
  }
  // P10: what the trades of the shown lists ask for, one figure per currency (LISTS.currencyTotals), never a sum across currencies; in the first chapter head right under the answer band (from 1,101 px: a phone's first row stays within P3a, 273 px) and on the "Currencies to earn" head
  function curTotalsHtml(V, sums, where) {
    var t = E.currencyTotals(DATA, V.plan, sums), ids = Object.keys(t).sort(function (a, b) { return a - b; });
    if (!ids.length) return '';
    return '<p class="cur-totals" data-where="' + where + '"><span class="cur-lab">Trades need</span> ' + ids.map(function (i) {
      return '<span class="cur" data-cur="' + i + '" data-amount="' + t[i].amount + '"><b class="ol-fig">' + Number(t[i].amount).toLocaleString('en-US') + '</b> ' + esc(itemName(+i)) + '</span>';
    }).join('<span class="cur-sep" aria-hidden="true"> · </span>') + '</p>';
  }
  // stock the plan gave to lists served before the chosen ones and not chosen: "4 held for “Other list”" (E16)
  function heldFor(V, key) {
    var last = -1, by = {}, names = [];
    V.ids.forEach(function (id) { last = Math.max(last, V.ownerIds.indexOf(id)); });
    V.plan.shares.forEach(function (s) {
      var i = V.ownerIds.indexOf(s.list), x = s.lines[key];
      if (!x || V.ids.indexOf(s.list) >= 0 || i < 0 || i > last) return;
      var n = x.from.nq + x.from.hq + x.from.coll;
      if (n > 0) { if (!by[s.list]) { by[s.list] = 0; names.push(s.list); } by[s.list] += n; }
    });
    return names.map(function (id) { return by[id] + ' held for “' + ((V.sc.lists[id] && V.sc.lists[id].name) || 'Untitled list') + '”'; });
  }
  function typedOf(V, item, q) { var h = V.sc.have[V.owner + '.' + item]; return (h && h[q]) || 0; }

  // ways an item has in one quality ('normal' or 'hq'), in the default order; what the engine's own availability rule allows
  function offersFor(item, q) { return LISTS.offersFor(DATA, item, q); }
  function waysOf(V, item, q) { return LISTS.waysFor(DATA, item, q, (V.sc.ways[V.owner + '.' + item] || {}).recipe); }
  function seller(npc) { var n = DATA.npcs && DATA.npcs[npc]; return n && n[0] ? { name: n[0], zone: n[1] || '' } : { name: 'a merchant', zone: '' }; }
  function curText(cur) { return cur.map(function (c) { return c[0] === 1 ? gilText(c[1]) : c[1] + ' ' + itemName(c[0]); }).join(' and '); }
  function isCrafted(ln) { return ln.part === 'make' || ln.part === 'coll'; }
  function qWayOf(ln) { return ln.part === 'hq' ? 'hq' : 'normal'; }
  // F2: quality stamps stay on every row; the ordinary quality is the default and is not stamped. "Must craft" is the stamp of the tick "Must be crafted by me".
  function stamp(ln) {
    var t = ln.part === 'make' ? 'Must craft' : ln.part === 'coll' ? 'Collectable' : ln.part === 'hq' ? 'High quality' : '';
    return t ? ' <span class="lstamp plain">' + t + '</span>' : '';
  }
  // W11: the way a row is got, told in a word and drawn in its role (craft, gather, merchant, market); a trade is a merchant role told apart by its word
  var WAY_WORD = { vendor: ['merchant', 'Merchant'], trade: ['merchant', 'Trade'], gather: ['gather', 'Gather'], market: ['market', 'Market'] };
  function wayPill(ln, craft) { var w = craft ? ['craft', 'Craft'] : WAY_WORD[ln.by]; return w ? ' <span class="role role-' + w[0] + '">' + w[1] + '</span>' : ''; }
  // why this way (D15): the seller, "You chose this", a loop's note
  function reasonText(V, ln, x) {
    var p = [], off = ln.offer, w = V.sc.ways[V.owner + '.' + ln.item] || {};
    if (ln.by === 'vendor' && off) {
      var sl = seller(shownNpc(V, ln)), g = off.cur[0][1]; // R3: among sellers at the same price, the one in a place the plan already visits (display only)
      p.push('Sold by ' + sl.name + (sl.zone ? ' in ' + sl.zone : '') + (off.gives === 1 ? ' for ' + gilText(g) + ' each' : ': ' + off.gives + ' for ' + gilText(g)));
      if (off.rank) p.push('needs Grand Company rank ' + off.rank);
      if (ln.why === 'order' && waysOf(V, ln.item, qWayOf(ln)).indexOf('craft') >= 0) p.push('planned as bought, because a merchant comes first');
    } else if (ln.by === 'trade' && off) {
      var st = seller(off.npc);
      p.push('Traded by ' + st.name + (st.zone ? ' in ' + st.zone : '') + ': ' + curText(off.cur) + ' for ' + off.gives + ' ' + itemName(ln.item));
      if (off.rank) p.push('needs Grand Company rank ' + off.rank);
    } else if (ln.by === 'craft') {
      var r = DATA.recipes[ln.recipe];
      p.push('Crafted by ' + (JOBS[r[2]] || 'a crafter') + ', level ' + r[3]);
    } else if (ln.by === 'gather' && ln.node) {
      var cs = chosenSpot(ln.item, V);
      if (cs) { p.push('Gathered by ' + (GATHER_JOBS[cs.spot[0]] || 'a gatherer') + ', level ' + cs.spot[2] + (cs.spot[3] ? ', in ' + cs.spot[3] : '')); if (cs.why) p.push(cs.why); }
      else p.push('Gathered by ' + (GATHER_JOBS[ln.node.job] || 'a gatherer') + ', level ' + ln.node.level + ', in ' + ln.node.zone);
    } else if (ln.by === 'gather' && !ln.node && reduceOf(ln.item).length) p.push('Planned as gathering: you gather what is reduced. Amount per reduction varies, so the plan cannot count how many');
    else if (ln.by === 'market') p.push('Bought on the market board');
    else if (ln.by === 'have') p.push((x ? x.outside : ln.outside) + ' not in your typed stock: you said you already have these');
    else if (ln.by === 'other') p.push(isCurrency(ln.item) ? CUR_LINE : srcSentence(ln.item) || 'No way to get this is known');
    if (ln.part === 'make') p.push('You marked this as “Must be crafted by me”');
    if (ln.part === 'coll') p.push('Collectables are always crafted');
    if (ln.why === 'chosen' && !isCrafted(ln)) p.push('You chose this');
    if (w.by === 'market' && isCurrency(ln.item) && !isCrafted(ln)) { if (p.indexOf(CUR_LINE) < 0) p.push(CUR_LINE); } // R3: a market way stored for a currency says why it is not used
    else if (w.by && w.by !== 'have' && !isCrafted(ln) && waysOf(V, ln.item, 'normal').indexOf(w.by) < 0 && waysOf(V, ln.item, 'hq').indexOf(w.by) < 0) p.push('The way you chose is no longer available in the game data; using the usual order. Your choice is still stored');
    else if (w.by === 'trade' && w.offer && !isCrafted(ln) && ['normal', 'hq'].every(function (qq) { return !offersFor(ln.item, qq).trade.some(function (o) { return o.key === w.offer; }); })) p.push('The trade you chose is no longer in the game data; using the usual one. Your choice is still stored');
    var s = p.map(function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }).join('. ') + (p.length ? '.' : '');
    if (V.plan.cut[ln.item]) s += (s ? ' ' : '') + V.plan.cut[ln.item];
    return s;
  }
  // D-C2: a job named in a sentence ("Crafted by Weaver", "Gathered by Miner") has its picture before the name
  function withJobIcon(html) { return html.replace(new RegExp('\\b(Crafted|Gathered) by (' + JOBS.concat(GATHER_JOBS).join('|') + ')\\b'), function (m, a, j) { return a + ' by ' + jobImg(j, false, 'jd') + j; }); }
  function reasonOf(V, ln, x) {
    var s = reasonText(V, ln, x), m = /^Planned as gathering: /.exec(s);
    if (m && ln.by === 'gather' && !ln.node) return '<p class="why conn planned"><span class="cn-h">Planned as</span> Gathering: ' + withJobIcon(esc(s.slice(m[0].length))) + '</p>'; // E1 (W14): the label as drawn
    return s ? '<p class="why">' + withJobIcon(esc(s)) + '</p>' : '';
  }
  // the opened gather row lists its spots, so the first sentence (which names one of them) is left out
  function reasonRest(V, ln, x) { var s = reasonText(V, ln, x), i = s.search(/\.( |$)/), r = i < 0 ? '' : s.slice(i + 1).trim(); return r ? '<p class="why">' + withJobIcon(esc(r)) + '</p>' : ''; }
  function firstSentence(s) { var i = s.search(/\.( |$)/); return i < 0 ? s : s.slice(0, i + 1); }
  // ---- R3: vendors by place, high quality, master books, copy name ----
  // The places a plan goes to: the zone of the chosen spot of every gather row and the planned seller's place of every vendor row (rows that still
  // have something to get). A vendor row shows, among the sellers at its planned price, the one in the most visited place (engine shownSeller).
  function visitsOf(V) {
    if (V.visits) return V.visits;
    var v = {};
    V.plan.shop.gather.forEach(function (k) { var cs = chosenSpot(V.plan.lines[k].item, V), z = cs ? cs.spot[3] : V.plan.lines[k].node && V.plan.lines[k].node.zone; if (z) v[z] = (v[z] || 0) + 1; });
    V.plan.shop.vendor.forEach(function (k) { var o = V.plan.lines[k].offer, z = o && seller(o.npc).zone; if (z) v[z] = (v[z] || 0) + 1; });
    return (V.visits = v);
  }
  function shownNpc(V, ln) {
    var off = ln.offer, list = DATA.sellers && DATA.sellers[ln.item];
    if (!off || !list || !V.plan.shop) return off && off.npc;
    var own = seller(off.npc).zone, vis = Object.assign({}, visitsOf(V));
    if (own && vis[own] && V.plan.shop.vendor.some(function (k) { return V.plan.lines[k] === ln; })) vis[own]--; // the row's own place does not count for itself
    return E.shownSeller(list, off.npc, function (n) { return seller(n).zone; }, vis, function (n) { return !!(DATA.locked && DATA.locked[n + '|' + ln.item]); });
  }
  // #2479: a merchant whose shop needs a quest says so, in words (the quest's name from the data)
  function lockWords(npc, item) { var q = DATA.locked && DATA.locked[npc + '|' + item]; return q ? 'needs the quest ' + esc((DATA.questNames && DATA.questNames[q]) || 'an unlock quest') : ''; }
  function matsOf(V) { return V.mats || (V.mats = E.materialsOf(DATA, V.plan)); }
  // a material that can be had in high quality by crafting or from a merchant (the market's "high quality" is not a way the plan can make)
  function hqAble(V, item) { return canHq(item) && waysOf(V, item, 'hq').some(function (w) { return w !== 'market'; }); }
  function hqOn(V, item) { return !!(V.sc.ways[V.owner + '.' + item] || {}).hq; }
  function hqBlock(V, ln) {
    if (isCrafted(ln) || !matsOf(V)[ln.item]) return '';
    var on = hqOn(V, ln.item);
    if (!on && !hqAble(V, ln.item)) return '';
    return '<label class="chk ltick w-hq"><input type="checkbox" data-f="hqway"' + (on ? ' checked' : '') + '> Need it in high quality</label>';
  }
  // the materials of a plan that "High quality for every material" would set (not yet set, and can be had in high quality)
  function hqTodo(V) { return Object.keys(matsOf(V)).map(Number).filter(function (i) { return !hqOn(V, i) && hqAble(V, i); }).sort(function (a, b) { return a - b; }); }
  // one change, one Undo: every named material's way gets hq (the store's own setWay, its undo units joined)
  function hqAllEdit(owner) {
    return function (s) {
      var V = { sc: s, owner: owner, plan: planOf(s, owner) }, items = hqTodo(V), sec = s, units = [], i, r;
      for (i = 0; i < items.length; i++) {
        r = S.setWay(sec, owner, items[i], { hq: true });
        if (r.error) return r;
        if (r.entry) { units = units.concat(r.entry.units); sec = r.section; }
      }
      if (!units.length) return { section: s, entry: null };
      return { section: sec, entry: { label: 'Needed high quality for ' + items.length + ' material' + (items.length === 1 ? '' : 's'), units: units } };
    };
  }
  // master book, expert, specialist and stars of a recipe (data: recipe flags 2 expert, 4 specialist, 32 master book; books { recipe: bookItem })
  function bookOf(rid) { var b = DATA.books && DATA.books[rid]; return b ? { item: b, name: (DATA.bookNames && DATA.bookNames[b]) || itemName(b) } : null; }
  // the opened craft row's one sentence about the recipe: the book (and, when the Tracker says it is not ticked, that), Expert, Specialist and the stars
  function recipeFacts(rid, warn) {
    var r = DATA.recipes[rid], bk = bookOf(rid), p = [];
    if (!r) return '';
    if (bk) p.push(warn ? bk.name + ' is not ticked for ' + warn.who + ' in the Tracker' : 'Needs ' + bk.name);
    if (r[6] & 2) p.push('Expert recipe');
    if (r[6] & 4) p.push('Specialist recipe');
    if (r[4] > 0) p.push(r[4] + (r[4] === 1 ? ' star' : ' stars'));
    return p.length ? '<p class="why rfacts' + (warn ? ' bookwarn' : '') + '">' + esc(p.join('. ')) + '.</p>' : '';
  }
  // The book warning: the Tracker's "Master Crafting Books" tick of the list's character, read with the Tracker's own reader (as the crafting log does).
  // No character, no entry for the book, or the reader not loaded yet: no warning (never a guess). The reader is loaded once, then the page redraws.
  var NEED_CORE = false, CORE_TRIED = false;
  function bookWarn(V, ln) {
    var bk = bookOf(ln.recipe);
    if (!bk || V.owner === 'u') return null;
    var entry = DATA.bookTicks && DATA.bookTicks[bk.item];
    if (entry === undefined) return null;
    if (!(window.ET && window.ET.fromSaveDoc && window.ET.isTicked)) { NEED_CORE = true; return null; }
    if (!V.tstate) V.tstate = trackerState();
    return window.ET.isTicked(V.tstate, V.owner, window.ET.key('masterbooks', entry)) ? null : { name: bk.name, who: V.char };
  }
  // copy an item's name: the clipboard, else a hidden text box that is selected and copied
  function copyText(t) {
    function fallback() {
      var ta = document.createElement('textarea'), ok = false;
      ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }

  // ---- P9 "Connected" (docs/lists-rebuild-spec.md section 4): how the rows lead to each other, from LISTS.links ----
  function linksOf(V) { return V.links || (V.links = E.links(DATA, V.plan)); }
  function viewOfLine(ln) { return ln.by === 'craft' ? 'craft' : 'get'; } // a crafted line is a row of To craft, every other line a row of To get
  function lineReady(V, sums, key) { var ln = V.plan.lines[key], x = sums && sums[key]; return !!ln && (ln.by === 'have' || (x ? x.short : ln.short) === 0); }
  // the first open wanted item of the shown list whose line this is (a combined view has no Wanted view)
  function wantedKeyFor(V, ln) {
    if (V.combined || V.ids.length !== 1) return null;
    var ks = targetsOf(V.sc, V.ids[0]), i, t;
    for (i = 0; i < ks.length; i++) { t = V.sc.targets[ks[i]]; if (!t.done && t.item === ln.item && lineFor(V.plan, t) === ln) return ks[i]; }
    return null;
  }
  // a link that opens a row: a text link in the opened row, a span in a closed row (a button may not hold a button; the opened row has the same link as a real button)
  function goLink(label, to, view, real) {
    if (!to) return esc(label);
    return real === 'fact' ? flink(label, 'goto', ' data-to="' + esc(to) + '" data-view="' + view + '"') : real ? lk(label, 'goto', ' data-to="' + esc(to) + '" data-view="' + view + '"') : '<span class="lfor" data-act="goto" data-to="' + esc(to) + '" data-view="' + view + '">' + esc(label) + '</span>';
  }
  // the facts line's one link: "for Mythril Ingot", "for 3 crafts", "for the wanted item" on a material; "2 of 5 materials ready" on a craft
  function factsLink(V, key, sums) {
    var ln = V.plan.lines[key], L = linksOf(V)[key];
    if (!ln || !L) return '';
    if (ln.by === 'craft') {
      var nd = L.needs.filter(function (n) { return n.kind === 'material'; });
      if (!nd.length) return '';
      var ok = nd.filter(function (n) { return lineReady(V, sums, n.key); }).length;
      return goLink(ok + ' of ' + nd.length + ' material' + (nd.length === 1 ? '' : 's') + ' ready', key, 'craft', 'fact');
    }
    var cr = L.feeds.filter(function (f) { return f.kind === 'craft'; }), w = L.feeds.some(function (f) { return f.kind === 'wanted'; }), wk = w ? wantedKeyFor(V, ln) : null, text, to, view;
    if (!cr.length && !w) return '';
    if (cr.length === 1 && !w) { text = 'for ' + itemName(cr[0].item); to = cr[0].key; view = 'craft'; }
    else if (!cr.length) { text = 'for the wanted item'; to = wk; view = 'wanted'; }
    else { text = 'for ' + (cr.length === 1 ? itemName(cr[0].item) : cr.length + ' crafts') + (w ? ' and the wanted item' : ''); to = key; view = viewOfLine(ln); }
    return goLink(text, to, view, 'fact');
  }
  // The opened row's lists: three entries, then "N more" (as "N more spots"). The facts-line link, the lists and the price are always shown, on a phone too (as in the approved mock-ups).
  function usesCap() { return 3; }
  // "Used in" and "Made from" of the opened row: each entry a text link with its figures and state
  // P10: the price of a row that is not a market row (a market row says its own), in the opened row: "Price: 120 gil before tax, North America (cheapest on Maduin), fetched 14:02"
  // F (X5): the opened row says "817 gil, 22 min ago" (the figure bold); the before-tax text, the region, the cheapest world and the fetch time are the "Price details" line in the fold
  function agoText(seen, now) {
    var m = Math.max(0, Math.floor((now - seen) / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : h < 48 ? h + ' h ago' : d + ' days ago';
  }
  function priceShort(pi, now) { return pi.gil && !pi.kept && pi.seen ? figHtml(pi.gil) + ' gil, ' + agoText(pi.seen, now) : null; } // a failed fetch keeps its full sentence in the row
  function priceDetails(ln) {
    if (ln.quality === 'hq' || isEarn(ln) || !(itemFlags(ln.item) & 1)) return '';
    var pi = priceInfo(ln.item, Date.now(), ln.quality);
    return priceShort(pi, Date.now()) ? '<p class="why conn price-details" data-price="' + pi.gil + '"><span class="cn-h">Price details</span> ' + esc(pi.text) + '</p>' : '';
  }
  function priceText(ln, now) { var pi = priceInfo(ln.item, now, ln.quality), sh = priceShort(pi, now); return sh === null ? esc(pi.text) : sh; }
  function priceOpen(ln) {
    if (ln.by === 'market' || isEarn(ln) || !(itemFlags(ln.item) & 1)) return '';
    var pi = priceInfo(ln.item, Date.now(), ln.quality);
    return '<p class="why conn price-open" data-price="' + (pi.gil || '') + '"><span class="cn-h">Price</span> ' + priceText(ln, Date.now()) + '</p>';
  }
  // #543 (docs/lists-research.md): a merchant who sells the item for gil for less than its materials cost. The merchant price is exact; a material costs what its cheapest
  // merchant asks, else its cheapest market listing; one material without a price and no line is said (never a guess).
  function unitGil(item) { var o = offersFor(item, 'normal').gil, best = null; o.forEach(function (x) { var u = x.cur[0][1] / x.gives; if (best === null || u < best) best = u; }); return best; }
  function cheaperLine(ln) {
    if (ln.part !== 'normal' || ln.by === 'have') return '';
    var v = unitGil(ln.item), rid = ln.by === 'craft' ? ln.recipe : recipesOf(ln.item)[0], r = rid && DATA.recipes[rid];
    if (v === null || !r) return '';
    var pm = priceMap() || {}, cost = 0, i;
    for (i = 0; i < r[5].length; i++) {
      var m = r[5][i][0], u = unitGil(m), mk = pm[m], p = u !== null && (mk === undefined || u <= mk) ? u : mk;
      if (p === undefined) return '';
      cost += r[5][i][1] * p;
    }
    cost = cost / r[1];
    if (!(v < cost)) return '';
    return '<p class="why conn cheaper" data-vendor="' + Math.round(v) + '" data-craft="' + Math.round(cost) + '"><span class="cn-h">Cheaper</span> A merchant sells this for ' + gilText(Math.round(v)) + ' each; crafting it costs about ' + gilText(Math.round(cost)) + ' each in materials at the prices known now.</p>';
  }
  function connectHtml(V, key, sums) {
    var ln = V.plan.lines[key], L = linksOf(V)[key]; if (!L) return '';
    var all = !!SH.view.uses[key];
    function state(key) { var x = sums && sums[key], t = V.plan.lines[key]; return !t ? '' : t.by === 'craft' ? ((x ? x.crafts : t.crafts) > 0 ? 'to craft' : 'done') : t.by === 'have' ? 'not typed' : lineReady(V, sums, key) ? 'done' : isEarn(t) ? 'to earn' : 'to get'; }
    var used = L.feeds.map(function (f) {
      if (f.kind === 'wanted') { var wk = wantedKeyFor(V, ln); return goLink('The wanted item', wk, 'wanted', true) + ', wants ' + f.amount; }
      var x = sums && sums[f.key];
      return goLink(itemName(f.item), f.key, 'craft', true) + ' (craft), takes ' + f.amount + ', ' + (x && x.crafts > 0 ? x.crafts + ' craft' + (x.crafts === 1 ? '' : 's') + ' to do' : x ? 'done' : state(f.key));
    });
    var made = L.needs.map(function (n) {
      var t = V.plan.lines[n.key], x = sums && sums[n.key];
      return goLink(itemName(n.item), n.key, viewOfLine(t), true) + ' ×' + n.amount + (x ? ', need ' + x.need + ', have ' + typedOf(V, t.item, t.quality) : '') + ', ' + state(n.key);
    });
    function part(label, items, tag) {
      if (!items.length) return '';
      var show = all ? items : items.slice(0, usesCap());
      return '<p class="why conn" data-conn="' + tag + '"><span class="cn-h">' + label + '</span> ' + show.map(function (e) { return '<span class="cn-e">' + e + '</span>'; }).join('') +
        (items.length > usesCap() && !all ? ' ' + lk('and ' + (items.length - usesCap()) + ' more', 'uses', ' data-k="' + esc(key) + '" aria-expanded="false"') : '') + '</p>';
    }
    return part('Used in', used, 'used') + part('Made from', made, 'made') + (all && (used.length > usesCap() || made.length > usesCap()) ? '<p class="acts-row">' + lk('Show fewer', 'uses', ' data-k="' + esc(key) + '" aria-expanded="true"') + '</p>' : '');
  }

  // ================================================================================================ P11 Sources, spots and time (docs/lists-rebuild-spec.md section 7)
  // The sources of P4 (DATA.sources), in words with their kind; fish time, weather, bait, hookset and tug; a seller's and a spot's position drawn on a small grid of the zone with
  // the aetheryte; the "Timed now and next" line, the countdown on timed rows and the Alarm switch (this device only, off by default).
  var SRC_KINDS = ['reduce', 'drop', 'venture', 'desynth', 'duty', 'fate', 'voyage'];
  var SRC_WORD = { reduce: 'aetherial reduction', drop: 'monster drops', venture: 'retainer ventures', desynth: 'desynthesis', duty: 'duties', fate: 'FATEs', voyage: 'voyages' };
  function srcOf(item) { return (DATA.sources && DATA.sources[item]) || null; }
  function reduceZone(item) { var r = reduceOf(item), i, sp; for (i = 0; i < r.length; i++) { sp = spotsOf(r[i])[0]; if (sp && sp[3]) return sp[3]; } return ''; }
  function reduceOf(item) { var o = srcOf(item); return (o && o.reduce) || []; }
  function srcKinds(item) { var o = srcOf(item); return o ? SRC_KINDS.filter(function (k) { return o[k] && (o[k].length || o[k] === 1 || (o.more && o.more[k])); }) : []; }
  function listWords(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || ''; }
  // the sentence of a row the plan cannot count: where the item comes from
  function srcSentence(item) {
    var k = srcKinds(item);
    return k.length ? 'The plan does not count this: it comes from ' + listWords(k.map(function (x) { return SRC_WORD[x]; })) + '; the amount varies' : '';
  }
  // the first spot of an item that is gathered, in words, with its window: "Fisher 95, Kozama'uka, open now, in about 5 min"
  function spotWords(item, now) {
    var sp = spotsOf(item), s = sp[0];
    if (!s) return 'no node known';
    var t = s[7] && s[7].length ? windowText(s[7], s[8], now) : '';
    return (GATHER_JOBS[s[0]] || 'Gatherer') + ' ' + s[2] + (s[3] ? ', ' + s[3] : '') + (s[4] > 0 || s[5] > 0 ? ' (X ' + +s[4] + ', Y ' + +s[5] + ')' : '') + (t ? ', ' + t : s[7] && s[7].length ? '' : ', always up');
  }
  // one line per kind: { kind, label, entries: [html...], more: n (the rest the data counts), tail: html after the entries }
  // V12: a reduced item that has a row in the plan is a link to that row; one the plan has no row for stays a name (there is nowhere to go)
  function sourceLines(item, now, V) {
    var o = srcOf(item), out = [];
    if (!o) return out;
    function rest(k) { return o.more && o.more[k] ? o.more[k] : 0; }
    if (o.reduce && o.reduce.length) out.push({ kind: 'reduce', label: 'Reduce', entries: o.reduce.map(function (i) { var rk = V && V.plan.items[i] && V.plan.items[i][0], rl = rk && V.plan.lines[rk]; return rl ? goLink(itemName(i), rk, viewOfLine(rl), true).replace('class="lk"', 'class="lk src-n"') : '<span class="src-n">' + esc(itemName(i)) + '</span>'; }), more: rest('reduce'), tail: '',
      detail: o.reduce.map(function (i) { return '<span class="src-n">' + esc(itemName(i)) + '</span> <span class="src-d">(' + esc(spotWords(i, now)) + ')</span>'; }) }); // E1 (W14): the line names what is reduced, as drawn; each one's node and window are in the fold ("More for this item")
    if (o.drop && o.drop.length) out.push({ kind: 'drop', label: 'Drops', entries: o.drop.map(function (d) { return esc(d[0]) + (d[1] ? ' in ' + esc(d[1]) : ' <span class="src-d">(zone not known)</span>'); }), more: rest('drop'), tail: '' });
    if (o.venture && o.venture.length) out.push({ kind: 'venture', label: 'Venture', entries: o.venture.map(function (v) { return esc(v) + ' <span class="src-d">(retainer venture)</span>'; }), more: rest('venture'), tail: ' <span class="src-d">amount varies</span>' });
    if (o.desynth && (o.desynth.length || rest('desynth'))) out.push({ kind: 'desynth', label: 'Desynth', entries: o.desynth.map(function (i) { return esc(itemName(i)); }), more: rest('desynth'), tail: ' <span class="src-d">desynthesising them gives it; amount varies</span>' });
    if (o.duty && o.duty.length) out.push({ kind: 'duty', label: 'Duty', entries: o.duty.map(function (n) { return esc(n); }), more: rest('duty'), tail: '' });
    if (o.fate && o.fate.length) out.push({ kind: 'fate', label: 'FATE', entries: o.fate.map(function (f) { return esc(f[0]) + (f[1] ? ', ' + esc(f[1]) : '') + (f[2] ? ' <span class="src-d">(level ' + +f[2] + ')</span>' : ''); }), more: rest('fate'), tail: '' });
    if (o.voyage) out.push({ kind: 'voyage', label: 'Voyage', entries: ['voyages'], more: 0, tail: ' <span class="src-d">amount varies</span>' });
    return out;
  }
  // The opened row's sources, each kind on a line of its own. On a phone, a row that would pass its 360 px budget (P2) with them (SH.srcFold, found after the drawing) shows
  // the first entry of each kind and "and N more" (the pattern of "N more spots"); the links and the price are never folded.
  // E1 (W14): the reduced items with their node and window, in the fold
  function reduceDetail(V, ln) {
    var L = sourceLines(ln.item, Date.now(), V).filter(function (l) { return l.kind === 'reduce'; })[0];
    return L ? '<p class="why conn src-detail"><span class="cn-h">Where</span> ' + L.detail.join('; ') + ' <span class="src-d">amount per reduction varies</span></p>' : '';
  }
  function sourcesHtml(V, key, ln) {
    var lines = sourceLines(ln.item, Date.now(), V);
    if (!lines.length) return '';
    var fold = NARROW.matches && SH.srcFold && SH.srcFold[key] && !SH.view.srcAll[key] ? SH.srcFold[key] : 0; // 1: the first entry of each kind, 2: the first line only
    if (fold === 2) {
      var hidden = lines.reduce(function (n, L) { return n + L.entries.length; }, 0) - 1, L0 = lines[0];
      return '<p class="why conn src" data-src="' + L0.kind + '"><span class="cn-h">' + esc(L0.label) + '</span> <span class="cn-e src-e">' + L0.entries[0] + '</span>' + (hidden > 0 ? ' ' + lk('and ' + hidden + ' more', 'srcmore', ' data-k="' + esc(key) + '" aria-expanded="false"') : '') + '</p>';
    }
    return lines.map(function (L) {
      var shown = fold ? L.entries.slice(0, 1) : L.entries, hid = L.entries.length - shown.length;
      return '<p class="why conn src" data-src="' + L.kind + '"><span class="cn-h">' + esc(L.label) + '</span> ' + shown.map(function (e) { return '<span class="cn-e src-e">' + e + '</span>'; }).join('') +
        (L.more && !hid ? ' <span class="src-d">' + (L.entries.length ? 'and ' + L.more + ' more' : L.more + ' not named here') + '</span>' : '') + (hid ? ' ' + lk('and ' + (hid + (L.more || 0)) + ' more', 'srcmore', ' data-k="' + esc(key) + '" aria-expanded="false"') : '') + L.tail + '</p>';
    }).join('');
  }
  // the fish's facts (data/lists.json `fish`): time, weather, bait, hookset and tug (a rod fish) or shadow and speed (spearfishing), in words; a code with no meaning is not shown
  var HOOKSET = ['Normal', 'Powerful', 'Precision'], TUG = ['medium', 'big', 'light'], SPEED = ['very slow', 'slow', 'average', 'fast', 'faster', 'very fast'], SHADOW = ['small', 'normal', 'large'];
  function hookWords(hook) {
    var seen = {}, out = [];
    (hook || []).forEach(function (h) {
      var t = (HOOKSET[h[0]] ? HOOKSET[h[0]] + ' hookset' : '') + (TUG[h[1]] ? (HOOKSET[h[0]] ? ', ' : '') + TUG[h[1]] + ' tug' : '');
      if (t && !seen[t]) { seen[t] = 1; out.push(t); }
    });
    return out.join(' or ');
  }
  function fishRows(item) {
    var f = DATA.fish && DATA.fish[item], out = [];
    if (!f) return out;
    if (f.time && f.time.length === 2) out.push(['Time', pad2(f.time[0]) + ':00 to ' + pad2(f.time[1]) + ':00 Eorzea time']);
    var wn = DATA.weatherNames || {}, w = (f.weather || []).map(function (i) { return wn[i]; }).filter(Boolean), a = (f.after || []).map(function (i) { return wn[i]; }).filter(Boolean);
    if (w.length) out.push(['Weather', listWords(w) + (a.length ? ', after ' + listWords(a) : '')]);
    var h = hookWords(f.hook); if (h) out.push(['Hookset', h]); // F (X8): Hookset before Bait, as drawn
    var bn = DATA.baitNames || {}, b = (f.bait || []).map(function (i) { return bn[i] || itemName(i); });
    if (b.length) out.push(['Bait', listWords(b.slice(0, 4)) + (b.length > 4 ? ' and ' + (b.length - 4) + ' more' : '')]);
    if (SHADOW[f.shadow] || SPEED[f.speed]) out.push(['Shadow', [SHADOW[f.shadow] ? SHADOW[f.shadow] + ' shadow' : '', SPEED[f.speed] ? SPEED[f.speed] + ' swimmer' : ''].filter(Boolean).join(', ')]);
    return out;
  }
  // E1 (W12): the opened row has no node line; a fish's fishing spot (or a spearfishing node) is named once on the "Fish" line, as the mock-up draws it: "Fisher 95, Marsh Ligaka in Kozama'uka"
  function fishSpotLine(cs) {
    if (!cs || cs.spot[0] !== 2) return '';
    var s = cs.spot, nm = spotName(s);
    return nm ? '<p class="why conn fishspot"><span class="cn-h">Fish</span> ' + esc((GATHER_JOBS[2] || 'Fisher') + ' ' + s[2] + ', ' + nm + (s[3] ? ' in ' + s[3] : '')) + '</p>' : '';
  }
  function fishHtml(ln) {
    return fishRows(ln.item).map(function (r) { return '<p class="why conn fishf" data-fish="' + esc(r[0].toLowerCase()) + '"><span class="cn-h">' + esc(r[0]) + '</span> ' + esc(r[1]) + '</p>'; }).join('');
  }
  // ---- the position: a seller's or a spot's place on a small grid of the zone, with the nearest aetheryte ----
  function positionOf(V, ln, cs) {
    var zone, x, y, ae = null, who;
    if (ln.by === 'gather' && cs) {
      var s = cs.spot; if (!(s[4] > 0 || s[5] > 0) || !s[3]) return null;
      zone = s[3]; x = +s[4]; y = +s[5]; who = 'Spot';
      var a = s[6] && DATA.aetherytePos && DATA.aetherytePos[s[6]]; if (a) ae = { x: a[0], y: a[1], name: a[3] };
    } else if ((ln.by === 'vendor' || ln.by === 'trade') && ln.offer) {
      var n = DATA.npcs && DATA.npcs[shownNpc(V, ln)]; if (!n || !n[1] || !(n[2] > 0 || n[3] > 0)) return null;
      zone = n[1]; x = +n[2]; y = +n[3]; who = n[0] || 'Merchant';
      var best = null; Object.keys(DATA.aetherytePos || {}).forEach(function (id) { var q = DATA.aetherytePos[id]; if (q[2] !== zone) return; var d = Math.pow(q[0] - x, 2) + Math.pow(q[1] - y, 2); if (!best || d < best.d || (d === best.d && +id < best.id)) best = { d: d, id: +id, q: q }; });
      if (best) ae = { x: best.q[0], y: best.q[1], name: best.q[3] };
    } else return null;
    return { zone: zone, x: x, y: y, ae: ae, who: who };
  }
  function posLabel(pt) { return (pt.who === 'Spot' ? 'Spot' : 'Merchant') + ' at ' + pt.x + ', ' + pt.y + ' in ' + pt.zone + (pt.ae ? '; nearest aetheryte ' + pt.ae.name + ' at ' + pt.ae.x + ', ' + pt.ae.y : '; no aetheryte known for this zone'); }
  function gridSvg(pt) {
    var g = '', i, c = function (v) { return Math.max(0, Math.min(44, v)); };
    for (i = 1; i <= 43; i += 6) g += '<path class="pg-l" d="M' + i + ' 1V43M1 ' + i + 'H43"/>';
    var ln = pt.ae ? '<path class="pg-t" d="M' + c(pt.ae.x) + ' ' + c(pt.ae.y) + 'L' + c(pt.x) + ' ' + c(pt.y) + '"/>' : '';
    var ae = pt.ae ? '<path class="pg-ae" d="M' + c(pt.ae.x) + ' ' + (c(pt.ae.y) - 2.4) + 'l2.4 2.4l-2.4 2.4l-2.4 -2.4z"/>' : '';
    return '<svg class="pos-grid" viewBox="0 0 44 44" role="img" aria-label="' + esc(posLabel(pt)) + '"><rect class="pg-b" x="1" y="1" width="42" height="42"/>' + g + ln + ae + '<circle class="pg-s" cx="' + c(pt.x) + '" cy="' + c(pt.y) + '" r="2"/></svg>';
  }
  // on a phone the link ends the row's first sentence (the acts line holds the button and two links already, and a wrapped line costs 40 px of the 360)
  function withPosLink(html, link) { return html ? html.replace(/<\/p>$/, ' <span class="pos-lk">' + link + '</span></p>') : '<p class="why"><span class="pos-lk">' + link + '</span></p>'; }
  // V11: the grid is open as drawn from 701 px; on a phone it opens only while the opened row stays within 560 px (fitPos closes it after the drawing when it does not). A choice of the player stands either way.
  function posOn(key, ln) {
    var v = SH.view.pos[key]; if (v !== undefined) return !!v;
    SH.posDef = SH.posDef || {}; if (ln) SH.posDef[key] = ln.by === 'gather'; // E1 (V11): drawn open on a spot (gathered and fished rows), closed on a merchant row; the player's choice stands either way
    return !!SH.posDef[key] && (!NARROW.matches || !(SH.posFit && SH.posFit[key] === 'closed'));
  }
  function fitPos() {
    if (!NARROW.matches || !SH.view.row) return;
    var li = main.querySelector('li.open'); if (!li) return;
    var key = li.getAttribute('data-lk'); SH.posFit = SH.posFit || {};
    if (!key || SH.view.pos[key] !== undefined || SH.posFit[key] || !li.querySelector('.posbox')) return;
    if (li.getBoundingClientRect().height > 560) { SH.posFit[key] = 'closed'; render(); } else SH.posFit[key] = 'open'; // decided once, when the row is first opened; a list the player opens later does not close it again
  }
  function positionLink(V, key, ln, cs) {
    if (!positionOf(V, ln, cs)) return '';
    var on = posOn(key, ln);
    return rb(on ? 'Hide position' : 'Show position', 'pos', ' data-k="' + esc(key) + '" aria-expanded="' + (on ? 'true' : 'false') + '"', 'lbtn-o'); // V9: a bordered button, as drawn
  }
  function posAe(pt) { return pt.ae ? 'Aetheryte ' + esc(pt.ae.name) + ' <span class="src-d">(' + pt.ae.x + ', ' + pt.ae.y + ')</span>' : '<span class="src-d">No aetheryte known for this zone</span>'; }
  // F (X4): while the grid is closed, the position (and its aetheryte) is a line of the fold ("More for this item"), not of the row
  function posLine(V, key, ln, cs) {
    var pt = positionOf(V, ln, cs);
    if (!pt || posOn(key, ln)) return '';
    return '<p class="why conn posline" data-pos="' + esc(pt.zone) + '"><span class="cn-h">' + (pt.who === 'Spot' ? 'Spot' : 'Position') + '</span> ' + (pt.who === 'Spot' ? '' : esc(pt.who) + ' ') + '<b class="ol-fig">' + pt.x + ', ' + pt.y + '</b> in ' + esc(pt.zone) + ' <span class="src-d">·</span> ' + posAe(pt) + '</p>';
  }
  // F (X3): the grid's explanation is a line of the fold
  function gridNote(V, key, ln, cs) { return positionOf(V, ln, cs) && posOn(key, ln) ? '<p class="fine grid-note">The grid is drawn from the zone\'s map coordinates, not a picture of the map.</p>' : ''; }
  function positionBlock(V, key, ln, cs, acts) {
    var pt = positionOf(V, ln, cs);
    if (!pt) return '';
    var ae = posAe(pt);
    if (!posOn(key, ln)) return ''; // F (X4): the position line (where the grid is closed) is in the fold, see posLine
    return '<div class="posbox" data-pos="' + esc(pt.zone) + '">' + gridSvg(pt) + '<div class="pos-txt"><span class="pos-t">' + (pt.who === 'Spot' ? 'Spot' : esc(pt.who)) + ' <b class="ol-fig">' + pt.x + ', ' + pt.y + '</b> in ' + esc(pt.zone) + '</span><span class="pos-t">' + ae + '</span>' +
      (acts ? '<p class="acts-row lm-acts">' + acts + '</p>' : '') + '</div></div>'; // E1 (V11): from 701 px the row's buttons stand under the text, beside the grid, as drawn
  }
  // Q6: the scrip (or other) trade of a reduced item, one tap away
  function tradeAlt(V, ln) {
    if (ln.by !== 'gather' || ln.node || !reduceOf(ln.item).length) return '';
    var t = offersFor(ln.item, 'normal').trade; if (!t.length) return '';
    var o = t[0];
    return '<p class="why conn trade-alt"><span class="cn-h">Or trade</span> ' + esc(curText(o.cur)) + ' each' + (o.gives > 1 ? ' for ' + o.gives : '') + ' at ' + esc(seller(o.npc).name) + (seller(o.npc).zone ? ', ' + esc(seller(o.npc).zone) : '') + '</p>';
  }
  function tradeBtn(ln) { return ln.by !== 'gather' || ln.node || !reduceOf(ln.item).length || !offersFor(ln.item, 'normal').trade.length ? '' : rb('Trade instead', 'setway', ' data-by="trade"', 'lbtn-o'); }
  // U10: "Opens" (a timed node's window in words, the same text the row's facts line counts down) and "Buy" (the seller with the position, the price, the purchases and the other sellers)
  function opensLine(ln, now, tm) { var w = windowRow(ln, now, tm); return w ? '<p class="why conn opens"><span class="cn-h">Opens</span> ' + w + '</p>' : ''; }
  function buyLine(V, ln, x) {
    var off = ln.offer; if ((ln.by !== 'vendor' && ln.by !== 'trade') || !off) return '';
    var npc = ln.by === 'vendor' ? shownNpc(V, ln) : off.npc, sl = seller(npc), n = DATA.npcs && DATA.npcs[npc], pos = n && (n[2] > 0 || n[3] > 0), list = (ln.by === 'vendor' && DATA.sellers && DATA.sellers[ln.item]) || [];
    var price = ln.by === 'vendor' ? (off.gives === 1 ? gilFig(off.cur[0][1]) + ' each' : off.gives + ' for ' + gilFig(off.cur[0][1])) : esc(curText(off.cur) + (off.gives === 1 ? ' each' : ' for ' + off.gives)); // V18: the price and the position are figures, as drawn
    return '<p class="why conn buy"><span class="cn-h">Buy</span> ' + esc(sl.name) + (sl.zone ? ', ' + esc(sl.zone) + (pos ? ' ' + figHtml(+n[2] + ',') + ' ' + figHtml(+n[3]) : '') : '') + (ln.by === 'vendor' && lockWords(npc, ln.item) ? ' · ' + lockWords(npc, ln.item) : '') + ' · ' + price + (list.length > 1 ? ' · ' + (list.length - 1) + ' more seller' + (list.length === 2 ? '' : 's') : '') + '</p>';
  }
  // ---- time: the countdown is the row's window text (it moves on the 15-second tick); the line at the top of To get; the alarm ----
  var ALARM = { open: {}, fired: [] };
  function timedNow(V, sums, now) {
    var out = [];
    (V.plan.shop.gather || []).forEach(function (k) {
      var ln = V.plan.lines[k], x = sums[k]; if (!x || !(x.short > 0) || ln.by !== 'gather') return;
      var cs = spotsOf(ln.item).length ? chosenSpot(ln.item, V) : null, t = cs ? chosenTimed(cs) : ln.timed; if (!t) return;
      out.push({ item: ln.item, key: k, name: itemName(ln.item), hours: t.hours, minutes: t.minutes });
    });
    return out;
  }
  // the timed gather rows of the open list or combined view (empty on Your lists, the crafting log or a problem); with V and sums given they are the screen's own
  function currentTimed(V, sums) {
    try {
      if (SH.problem || SH.view.log) return [];
      if (!V) {
        var sc = sec(), ids, owner, h;
        if (SH.view.combined) { owner = SH.view.combinedOwner; ids = S.combined(sc).filter(function (i) { return S.ownerOf(sc.lists[i]) === owner; }); if (ids.length < 2) return []; }
        else if (SH.view.list && sc.lists[SH.view.list]) { h = sc.lists[SH.view.list]; owner = S.ownerOf(h); ids = [SH.view.list]; }
        else return [];
        V = buildV(ids, owner); sums = sumShares(V.plan, ids, SH.view.combined ? null : SH.view.step);
      }
      return timedNow(V, sums, Date.now());
    } catch (e) { return []; }
  }
  function timedLineHtml(list, now) {
    var ws = list.map(function (e) { var w = E.nextWindow(e.hours, e.minutes, now); return w ? { e: e, w: w } : null; }).filter(Boolean);
    if (!ws.length) return '';
    ws.sort(function (a, b) { return (a.w.open ? 0 : 1) - (b.w.open ? 0 : 1) || (a.w.open ? a.w.closesAt - b.w.closesAt : a.w.opensAt - b.w.opensAt) || (a.e.name < b.e.name ? -1 : 1); });
    var one = function (r) { return '<span class="lt-e" data-item="' + r.e.item + '">' + goLink(r.e.name, r.e.key, 'get', 'fact') + ' ' + (r.w.open ? 'open, closes in ' + esc(realDur(r.w.closesAt - now)) : 'opens in ' + esc(realDur(r.w.opensAt - now))) + '</span>'; };
    var cap = NARROW.matches ? 1 : 3, show = ws.slice(0, cap), more = ws.length - show.length; // F (X9): a phone shows one name and "+N" on one line, as drawn (about 52 px; P3b stands); the others are the rows' own countdowns
    return '<p class="lists-timed" role="group" aria-label="Timed now and next" data-n="' + ws.length + '"><span class="lt-lab">Timed now and next</span><span class="lt-txt">' + show.map(one).join('<span class="lt-sep" aria-hidden="true"> · </span>') + (more > 0 ? '<span class="lt-more"> · +' + more + '</span>' : '') + '</span><span class="lt-clk">Eorzea ' + etClock(now) + '</span></p>';
  }
  // P2 (360 px opened rows): the one place a source is folded. A phone's opened row that is past its budget with its sources shows the first of each kind and "and N more"
  // (decided after the drawing, once; the links and the price are never folded)
  function fitSources() {
    if (!NARROW.matches || !SH.view.row) return;
    var li = main.querySelector('li.open'); if (!li) return;
    var key = li.getAttribute('data-lk'); SH.srcFold = SH.srcFold || {};
    if (!key || SH.srcFold[key] || SH.view.srcAll[key]) return;
    if (li.getBoundingClientRect().height > 360 && li.querySelectorAll('.src .src-e').length > 1) { SH.srcFold[key] = 1; render(); li = main.querySelector('li.open'); if (li && li.getBoundingClientRect().height > 360 && li.querySelectorAll('.src .src-e').length > 1) { SH.srcFold[key] = 2; render(); } }
  }
  function alarmBlock(ln, tm) {
    if (!tm) return '';
    var on = !!UI.alarms[ln.item];
    return '<p class="why conn alarm"><span class="cn-h">Alarm</span> <label class="alarm-sw"><input type="checkbox" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-f="alarm" data-item="' + ln.item + '"' + (on ? ' checked' : '') + '> <span class="al-sw" aria-hidden="true"></span><span>Tone and flash when it opens<span class="al-note"> (this device only, while Lists is open)</span></span></label></p>';
  }
  // the alarm watches every list of the save, not the screen on view (owner ruling Q4 B: "only while Lists is open"):
  // SH.watch is the alarmed items still wanted as a gathering line in at least one list, with the window of that list's chosen spot; built on each redraw and when an alarm is switched
  function wkey(e) { return e.item + '|' + e.hours.join(',') + '|' + e.minutes; }
  function watchBuild() {
    if (SH.watchOff) { SH.watch = []; return; } // the checks' broken copy only (window.__lists.state.watchOff): nothing watched, as when the alarm followed the screen and the screen had no timed rows
    var out = [], seen = {};
    try {
      if (!SH.problem && Object.keys(UI.alarms || {}).length) {
        var sc = sec(), now = Date.now();
        Object.keys(sc.lists).forEach(function (id) {
          var V = buildV([id], S.ownerOf(sc.lists[id]));
          timedNow(V, sumShares(V.plan, [id], null), now).forEach(function (e) {
            if (!UI.alarms[e.item]) return;
            var k = wkey(e); if (seen[k]) return; seen[k] = 1; out.push(e);
            if (ALARM.open[k] === undefined) { var w = E.nextWindow(e.hours, e.minutes, now); ALARM.open[k] = !!(w && w.open); } // a window already open when watching starts never fires
          });
        });
      }
    } catch (e) { out = []; }
    Object.keys(ALARM.open).forEach(function (k) { if (!seen[k]) delete ALARM.open[k]; }); // a window no longer watched is forgotten: when it is watched again, its state is taken afresh (never a tone for a window already open)
    SH.watch = out;
  }
  function setAlarm(item, on) {
    if (on) UI.alarms[item] = 1; else delete UI.alarms[item];
    watchBuild();
    if (on) SH.watch.forEach(function (e) { if (e.item === item) { var w = E.nextWindow(e.hours, e.minutes, Date.now()); ALARM.open[wkey(e)] = !!(w && w.open); } }); // switched on while the window is open: no tone for a window that is already open
    saveUi();
  }
  var AUDIO = null; // one AudioContext for the page, made on first use and reused for every tone
  function tone() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      var ac = AUDIO || (AUDIO = new AC()); if (ac.state === 'suspended' && ac.resume) ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.35);
      return true;
    } catch (e) { return false; }
  }
  function flash(item) {
    var els = [].slice.call(main.querySelectorAll('.lists-timed .lt-e[data-item="' + item + '"], .get-row[data-item="' + item + '"] .lr')), n = 0;
    (function step() { els.forEach(function (e) { e.classList.toggle('alarm-flash', n % 2 === 0); }); if (++n <= 5) setTimeout(step, 350); else els.forEach(function (e) { e.classList.remove('alarm-flash'); }); })();
  }
  // on the tick, on every screen of Lists: the alarm of a node that has just opened (any list of the save, SH.watch; the flash only where its row or timed-line entry is on screen), then the timed line
  function alarmTick(now) {
    var firedNow = {}; // one tone, flash and record per item per tick
    (SH.watch || []).forEach(function (e) {
      var k = wkey(e), w = E.nextWindow(e.hours, e.minutes, now), open = !!(w && w.open), was = ALARM.open[k];
      ALARM.open[k] = open;
      if (UI.alarms[e.item] && open && was === false && !firedNow[e.item]) { firedNow[e.item] = 1; ALARM.fired.push({ item: e.item, at: now, tone: tone() }); flash(e.item); }
    });
    var el = main.querySelector('.lists-timed');
    if (el && SH.timed) { var h = timedLineHtml(SH.timed, now); if (h) { var t = document.createElement('div'); t.innerHTML = h; var n2 = t.firstChild; if (n2 && n2.textContent !== el.textContent) el.replaceWith(n2); } }
  }

  // what changed with an edit: the figures of every row of the shown plan (and the wanted items of the shown list) before and after it
  function figsNow() {
    var sc = sec(), owner, ids, out = {};
    if (SH.view.combined) { owner = SH.view.combinedOwner; ids = S.combined(sc).filter(function (i) { return S.ownerOf(sc.lists[i]) === owner; }); if (ids.length < 2) return null; }
    else if (SH.view.list && sc.lists[SH.view.list]) { ids = [SH.view.list]; owner = S.ownerOf(sc.lists[SH.view.list]); }
    else return null;
    var plan = planOf(sc, owner), sums = sumShares(plan, ids, null), links = E.links(DATA, plan), vv = { plan: plan };
    Object.keys(sums).forEach(function (k) {
      var x = sums[k], ln = plan.lines[k], ready = ln.by === 'craft' ? links[k].needs.filter(function (n) { return n.kind === 'material' && lineReady(vv, sums, n.key); }).length : '';
      out['l|' + k] = { item: ln.item, name: itemName(ln.item), sig: [x.need, x.given, x.outside, x.short, x.crafts, x.trades, x.got, x.makes, ready, JSON.stringify(sc.have[owner + '.' + ln.item] || 0)].join() };
    });
    if (ids.length === 1) targetsOf(sc, ids[0]).forEach(function (k) {
      var t = sc.targets[k], ln = t.done ? null : lineFor(plan, t);
      out['w|' + k] = { item: t.item, name: itemName(t.item) + ' (wanted)', sig: [t.qty, t.done ? 1 : 0, t.crafted || 0, ln ? ln.need + ',' + ln.short : ''].join() };
    });
    return out;
  }
  // The rows that followed an edit carry "updated" until the next edit; the status line names them. `item`: the row the edit was typed on (it did not "follow"). An Undo marks the rows but adds no sentence.
  function followUp(before, after, item, isUndo) {
    SH.upd = {}; SH.follow = null;
    if (!before || !after) return;
    var names = [];
    Object.keys(after).forEach(function (k) {
      if (before[k] && before[k].sig === after[k].sig) return;
      if (item !== undefined && after[k].item === item) return;
      SH.upd[k] = 1; if (names.indexOf(after[k].name) < 0) names.push(after[k].name);
    });
    if (!names.length || isUndo) return;
    var shown = names.length > 4 ? names.slice(0, 4).join(', ') + ' and ' + (names.length - 4) + ' more' : names.join(', ');
    SH.follow = { n: names.length, text: names.length + ' row' + (names.length === 1 ? '' : 's') + ' followed: ' + shown + '.' };
  }
  function updTag(k) { return SH.upd && SH.upd[k] ? ' <span class="upd">updated</span>' : ''; } // after the name (U4)
  // a link of the page that opens a row (switching view when needed) and puts the focus on it
  function secOfLine(ln) { return ln.by === 'have' ? 'have' : ln.by === 'gather' ? (isCrystal(ln.item) ? 'crystal' : 'gather') : ln.by === 'other' ? (isCurrency(ln.item) ? 'earn' : 'other') : ln.by; }
  function gotoRow(view, key) {
    var sc = sec(), rk, secId = null;
    SH.view.bought = null; SH.view.confirm = null; SH.view.step = null;
    if (view === 'wanted') { SH.view.tab = 'wanted'; rk = 'w|' + key; secId = 'wanted'; }
    else {
      var ln = planOf(sc, orderOwner()).lines[key];
      if (!ln) { SH.note = 'That row is no longer in the plan.'; render(); return; }
      SH.view.tab = view; rk = (view === 'craft' ? 'c|' : 'g|') + key; secId = view === 'craft' ? 'craft' : secOfLine(ln);
      if (view !== 'craft' && !secOpen(secId)) toggleSec(secId);
    }
    function find() { return [].filter.call(main.querySelectorAll('[data-act=row]'), function (o) { return o.getAttribute('data-rk') === rk; })[0]; }
    SH.view.row = rk; render();
    var o = find();
    if (!o) { SH.view.all[uiKey() + '|' + secId] = true; render(); o = find(); } // the row was past the 40 shown: show the whole section
    if (!o) { SH.view.row = null; SH.note = 'That row is not on this screen' + (SH.view.hide ? ' (completed rows are hidden)' : '') + '.'; render(); return; }
    o.scrollIntoView({ block: 'center' }); o.focus();
  }

  // ---- the row kit (docs/lists-look-spec.md section 3): icons, spots, the stepper and one row shell shared by To get, To craft and Wanted ----
  var CHEV = '<svg class="lchev" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M4 2l5 5-5 5"/></svg>';
  var CHEV_DOWN = '<svg class="lchev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>'; // V2: the row's opener, as drawn: down when closed, up when open
  function rb(label, act, extra, cls) { return '<button type="button" class="' + (cls || 'lbtn-o') + '" data-act="' + act + '"' + (extra || '') + '>' + esc(label) + '</button>'; }
  // D-C1, D-G1: a job's picture; the name is the picture's alt text where no name is written beside it
  var JOB_ABBR = { Carpenter: 'CRP', Blacksmith: 'BSM', Armorer: 'ARM', Goldsmith: 'GSM', Leatherworker: 'LTW', Weaver: 'WVR', Alchemist: 'ALC', Culinarian: 'CUL', Miner: 'MIN', Botanist: 'BTN', Fisher: 'FSH' };
  function jobTag(name, cls) { return name ? '<span class="jt" data-abbr="' + (JOB_ABBR[name] || '') + '">' + jobImg(name, true, cls) + '</span>' : ''; }
  function jobImg(name, alt, cls) { return name ? '<img class="jicon ' + (cls || 'jr') + '" src="classjob/' + name.toLowerCase() + '.png" alt="' + (alt ? esc(name) : '') + '" width="24" height="24">' : ''; }
  function crafterJobs(item) { var seen = {}, out = []; recipesOf(item).forEach(function (r) { var j = DATA.recipes[r][2]; if (!seen[j]) { seen[j] = 1; out.push(j); } }); return out; }
  function spotsOf(item) { return (DATA.spots && DATA.spots[item]) || []; }
  // R2: the one spot a gather row shows (engine LISTS.chosenSpot: a zone the plan's other gather rows can use first, then the lowest
  // level); the row's level, node, zone, position, aetheryte and window, the drawer's sentence and the order of the spot list use it
  // R7: the plan on screen: only the gather rows of the shown lists (the opened list, or the combined view's ticked lists) that still have something to get vote for a zone
  function chosenSpot(item, V) {
    if (!V.scope) V.scope = E.gatherScope(V.plan, sumShares(V.plan, V.ids, null));
    return E.chosenSpot(item, { spots: DATA.spots, plan: V.scope });
  }
  function chosenTimed(c) { return c.spot[7] && c.spot[7].length && c.spot[8] > 0 ? { hours: c.spot[7], minutes: c.spot[8] } : null; }
  // R7: a node has its own name row (a spearfishing node: teeming waters, swimming shadows); only a rod-fishing spot (name row 0) is named by its fishing spot
  function spotName(s) { return s[1] ? (DATA.nodeNames && DATA.nodeNames[s[1]]) || '' : s[0] === 2 ? (s[11] || 'Fishing spot') : ''; }
  // D-G1: "Lv. 5 Rocky Outcrop · Lower La Noscea (X 26, Y 21) · Aleport"; an item with no position says so and names its zone when it is known
  function spotText(s) {
    var pos = s[4] > 0 || s[5] > 0, zone = s[3] || '', nm = spotName(s), head = 'Lv. ' + s[2] + (nm ? ' ' + nm : '');
    var place = pos ? zone + ' (X ' + +s[4] + ', Y ' + +s[5] + ')' : 'No map position in the game data' + (zone ? ' · ' + zone : '');
    var ae = pos && s[6] && DATA.aetherytes && DATA.aetherytes[s[6]];
    return [head, place, ae].filter(Boolean).join(' · ');
  }
  // the row's own form of spotText: the same words, in parts so that a phone can drop the node's name and the aetheryte and keep the level, the zone and the position whole
  function spotHtml(s) {
    var pos = s[4] > 0 || s[5] > 0, zone = s[3] || '', nm = spotName(s);
    var place = pos ? esc(zone) + '<span class="sp-xy"> (X ' + +s[4] + ', Y ' + +s[5] + ')</span><span class="sp-xyc"> ' + +s[4] + ', ' + +s[5] + '</span>' : esc('No map position in the game data' + (zone ? ' · ' + zone : ''));
    var ae = pos && s[6] && DATA.aetherytes && DATA.aetherytes[s[6]];
    return 'Lv. ' + s[2] + (nm ? '<span class="sp-n"> ' + esc(nm) + '</span>' : '') + ' · ' + place + (ae ? '<span class="sp-a"> · ' + esc(ae) + '</span>' : '');
  }
  function spotExtras(s, now, noWindow) {
    var p = [];
    if (!noWindow && s[7] && s[7].length) { var t = windowText(s[7], s[8], now); if (t) p.push(t); }
    if (s[9]) p.push('needs ' + s[9]);
    if (s[10]) p.push('hidden item');
    return p.join(' · ');
  }
  // V10: the opened row names the shown spot (the first line) and keeps every other spot behind "N more spots": the mock-up's row does not repeat a node line for each node
  var SPOT_LIM = 1;
  function spotsBlock(V, ln, cs, plink) {
    var sp = spotsOf(ln.item), all = !!SH.view.spots[ln.key], now = Date.now(), lim = SPOT_LIM;
    if (!sp.length) return '';
    if (cs && cs.index) sp = [cs.spot].concat(sp.slice(0, cs.index), sp.slice(cs.index + 1)); // the shown spot first; every spot stays listed
    // W12: while the others are folded, a shown spot that the grid or the "Spot" line already places is not named again (its level and zone are in the facts line); what the line alone gives (a requirement, a hidden item) and the link to the others stay
    if (!all && cs && positionOf(V, ln, cs)) {
      var xo = spotExtras(sp[0], now, true), lko = plink || (NARROW.matches && !posOn(ln.key, ln) && spotsLink(ln)) || ''; // F (X3): with the grid open a phone's "N more spots" stands with the buttons, not between the facts
      if (xo) return '<ul class="spots"><li><span><span class="sx">' + esc(xo) + '</span>' + (lko ? ' <span class="pos-lk">' + lko + '</span>' : '') + '</span></li></ul>';
      return lko ? '<p class="why conn spots-lk"><span class="pos-lk">' + lko + '</span></p>' : '';
    }
    var h = '<ul class="spots">' + (all ? sp : sp.slice(0, lim)).map(function (s, i) {
      var x = spotExtras(s, now, NARROW.matches && i === 0 && !!chosenTimed({ spot: s })); // a phone's opened row says the shown spot's window once, on its "Opens" line (P2b)
      return '<li>' + (jobTag(GATHER_JOBS[s[0]], 'jd') || '') + '<span>' + esc(spotText(s)) + (x ? ' <span class="sx">' + esc(x) + '</span>' : '') + (i === 0 && (plink || (NARROW.matches && spotsLink(ln))) ? ' <span class="pos-lk">' + (plink || spotsLink(ln)) + '</span>' : '') + '</span></li>';
    }).join('') + '</ul>';
    return h;
  }
  // "N more spots" folds the rest past the first; it sits on the line of the drawer's other links
  function spotsLink(ln) {
    var sp = spotsOf(ln.item), all = !!SH.view.spots[ln.key], lim = SPOT_LIM;
    return sp.length > lim ? lk(all ? 'Show fewer spots' : (sp.length - lim) + (sp.length - lim === 1 ? ' more spot' : ' more spots'), 'spots', ' data-k="' + esc(ln.key) + '" aria-expanded="' + (all ? 'true' : 'false') + '"') : '';
  }
  // F5, A2: minus, the figure, plus. The row holds them from 701 px (beside "Have" and "of N"); on a phone the row holds the box only and the opened row holds minus and plus (btns)
  function stepperHtml(name, typed, q, btns) {
    var minus = '<button type="button" class="stp" data-act="minus" aria-label="One less ' + esc(name) + '">' + svg(ICO.minus, 14) + '</button>', plus = '<button type="button" class="stp" data-act="plus" aria-label="One more ' + esc(name) + '">' + svg(ICO.plus, 14) + '</button>';
    if (btns) return '<span class="stepper big btns" role="group" aria-label="One more or less">' + minus + plus + '</span>';
    var nm = 'I have, ' + esc(name) + (q === 'hq' ? ', high quality' : q === 'coll' ? ', collectable' : '');
    return '<span class="stepper" role="group" aria-label="' + nm + '">' + minus + '<label class="fld"><input type="number" inputmode="numeric" min="0" max="999999" data-f="have" data-q="' + q + '" value="' + typed + '" aria-label="' + nm + '"></label>' + plus + '</span>';
  }
  // U4: "Have", the number box (with minus and plus from 701 px) and "of N" (N is what the row needs); a phone shows the box with "of N" under it
  function haveGroup(name, typed, q, need) { return '<span class="hv"><span class="hv-lab">Have</span>' + stepperHtml(name, typed, q) + '<span class="of">of <span class="ol-fig">' + need + '</span></span></span>'; }
  // the crafted count of a must-craft or collectable row, in the place of the box
  function progHtml(mp) { return '<span class="prog"><span class="bar" aria-hidden="true"><i style="width:' + Math.round(100 * Math.min(1, mp.crafted / Math.max(1, mp.qty))) + '%"></i></span><span class="fig"><span class="ol-fig">' + mp.crafted + '</span> of <span class="ol-fig">' + mp.qty + '</span> crafted</span></span>'; }
  // a phone's opened row: minus and plus (a larger one) with the row's primary beside them
  function stepperBlock(name, typed, q, extra) { return NARROW.matches ? '<div class="inl"><span class="lab sr">One more or less</span>' + stepperHtml(name, typed, q, true) + (extra || '') + '</div>' : ''; }
  // U5: a job in words ("Blacksmith 50") with its small icon beside them (owner, 2026-12-01: both); every crafter stays listed in the opened row and the recipe picker
  function jobFacts(job, level, cls, noIcon) { return job ? '<span class="' + (cls || 'fx-j') + '">' + (noIcon ? '' : jobImg(job, false, 'jf')) + esc(job + ' ') + figHtml(level) + '</span>' : ''; }
  // a facts-line link or the opened row's link: a real button (D3), the name and facts are not inside the row's button
  function flink(label, act, extra) { return '<button type="button" class="lfor lfb" data-act="' + act + '"' + (extra || '') + '>' + esc(label) + '</button>'; }
  var CHEV_M = CHEV.replace('class="lchev"', 'class="lchev lc-m"'), CHEV_RM = CHEV_DOWN.replace('class="lchev"', 'class="lchev lc-m"'), CHEV_RD = CHEV_DOWN.replace('class="lchev"', 'class="lchev lc-d"');
  // o: cls, attrs, role (the row's one shared state role, K9), st ('act', 'wait', 'done' or empty), p (0 to 1 or null: the part typed), rk, word (the one word of the state block, U3), name, upd ("updated", after the name), stamps, l2 (the facts), link (P9: the facts line's one link, last on the line), l3, mid (the have group), done, drawer() (drawn only for the one open row, so closed rows stay cheap)
  // The row is a block / name and facts (a div: its links are real buttons) / leader / have group / the one [data-act=row] button (a chevron from 701 px, the whole name and facts on a phone, D2)
  function rowHtml(o) {
    var open = SH.view.row === o.rk, who = '<div class="who' + (o.l3 ? ' has3' : '') + (o.ocls ? ' ' + o.ocls : '') + '"><span class="l1"><span class="nm w-name">' + esc(o.name) + '</span>' + (o.upd || '') + (o.stamps || '') + '</span><span class="l2' + (o.link ? ' hasfor' : '') + '">' +
      (o.link ? '<span class="l2t">' + o.l2 + '</span><span class="lforw">' + (o.l2 ? '<span class="lsep"> · </span>' : '') + o.link + '</span>' : o.l2) + '</span>' + (o.l3 ? '<span class="l3">' + o.l3 + '</span>' : '') + CHEV_RM + '</div>';
    return '<li class="' + o.cls + ' ' + o.role + (open ? ' open' : '') + '"' + o.attrs + '><div class="lr' + (open ? ' open' : '') + (o.done ? ' done' : '') + '"' + (o.st ? ' data-st="' + o.st + '"' : '') + (o.p > 0 ? ' data-have="some" style="--p:' + Math.min(1, o.p).toFixed(2) + '"' : '') + '>' + sbHtml(o.role, o.word, '', { wordOnly: true, outline: o.done || o.outline, cls: 'cnt' }) +
      who + '<span class="lead" aria-hidden="true"></span><span class="st-col">' + (o.mid || '') + '</span>' +
      '<button type="button" class="rowbtn" data-act="row" data-rk="' + esc(o.rk) + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-label="' + (open ? 'Close ' : 'Open ') + esc(o.name) + '">' + CHEV_RD + '</button></div>' + (open ? '<div class="drawer">' + o.drawer() + '</div>' : '') + '</li>';
  }
  // U10: the opened row; o: top (the recipe picker, outside the fold), left and right (the two columns), mid (a phone's minus and plus line), prim (Have all, Show position, Trade instead), fold (itemFold)
  function drawerHtml(o) {
    var acts = o.linkInTop ? '' : '<p class="acts-row lm-acts' + (o.top ? ' lm-quiet' : '') + '">' + (o.prim || '') + o.fold.link + '</p>', right = o.right || ''; // E1 (W17): under the recipe picker the only other thing is a quiet "More for this item" link after the note
    if (o.deskActs === 'right') right += acts; // from 701 px the buttons end the right column (or stand beside the grid, 'in': already inside it)
    return (o.top || '') + '<div class="lm-cols"><div class="lm-l">' + o.left + '</div>' + (right ? '<div class="lm-r">' + right + '</div>' : '') + '</div>' + (o.mid || '') + (o.deskActs ? '' : acts) + o.fold.html;
  }
  function offerKey(o) { return o.key; }
  function offerText(o, item) { return seller(o.npc).name + ': ' + curText(o.cur) + ' for ' + o.gives + (item ? ' ' + itemName(item) : ''); }
  // "Get it by" select with its label above, "Craft it instead", the chosen trade with "Other offers (N)" (F4), the link to the order of ways; none on a must-craft or collectable row
  function wayBlock(V, ln, beside) {
    if (isCrafted(ln)) return '';
    var item = ln.item, q = qWayOf(ln), ways = waysOf(V, item, q), stored = (V.sc.ways[V.owner + '.' + item] || {}).by || '';
    var sel = stored === 'have' || ways.indexOf(stored) >= 0 ? stored : '';
    var h = '<div class="w-way"><div class="selrow"><label class="lfld"><span class="lab">Get it by<span class="fine-in"> · applies wherever ' + esc(V.char) + ' needs this item</span></span><select data-f="way">' + ['']
      .concat(ways).concat(['have']).map(function (v) { return '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + esc(WAY_LABEL[v]) + '</option>'; }).join('') + '</select></label></div>' + (beside || '');
    if (ln.by === 'trade') {
      var trades = offersFor(item, q).trade;
      if (trades.length > 1) {
        var cur = trades.filter(function (o) { return ln.offer && ln.offer.key === offerKey(o); })[0] || trades[0], open = !!SH.view.offers[ln.key];
        h += '<div class="offers"><p class="why">Chosen trade: ' + esc(offerText(cur, item)) + '</p><p class="acts-row">' + lk('Other offers (' + (trades.length - 1) + ')', 'offers', ' data-k="' + esc(ln.key) + '" aria-expanded="' + (open ? 'true' : 'false') + '"') + '</p>' +
          (open ? '<div class="radios" role="radiogroup" aria-label="Other offers">' + trades.map(function (o) {
            var k = offerKey(o);
            return '<label class="rad' + (k === offerKey(cur) ? ' on' : '') + '"><input type="radio" name="offer-' + esc(ln.key) + '" data-f="offer" value="' + k + '"' + (k === offerKey(cur) ? ' checked' : '') + '><span>' + esc(offerText(o, item)) + '</span></label>';
          }).join('') + '</div>' : '') + '</div>';
      }
    }
    return h + '</div>';
  }
  // the one wrapping line of a drawer's other actions: at most two outline buttons, then text links; "Order of ways" is in every drawer
  function wayActs(V, ln, btns, links, noCopy) {
    var craftIt = ln && !isCrafted(ln) && ln.by === 'vendor' && ln.why === 'order' && waysOf(V, ln.item, qWayOf(ln)).indexOf('craft') >= 0 ? rb('Craft it instead', 'setway', ' data-by="craft"', 'lbtn-o') : '';
    return '<p class="acts-row">' + (btns || '') + craftIt + lk('Order of ways', 'order-open') + (noCopy ? '' : lk('Copy name', 'copy')) + (links || '') + '</p>';
  }
  // owner, 2026-12-01: on a phone every opened row has one second fold, "More for this item", for the less-used actions (Made all, the quality boxes, Bought it,
  // Got it another way, Get it by); the link is returned for the row's action line, the fold's content (when it is open) for the drawer; no content, no fold
  function itemFold(mk, content) {
    var more = !!SH.view.edit[mk];
    return { link: content ? lk(more ? 'Fewer options for this item' : 'More for this item', 'edit', ' data-k="' + esc(mk) + '" aria-expanded="' + (more ? 'true' : 'false') + '"') : '', html: content && more ? '<div class="w-made">' + content + '</div>' : '' };
  }
  function boughtBox(V, rowKey, need, q) {
    if (SH.view.bought !== rowKey) return '';
    var other = SH.view.mode === 'other', earned = SH.view.mode === 'earned';
    return '<div class="w-bought"><label class="lfld"><span class="lab">' + (other ? 'How many did you get?' : earned ? 'How many did you earn?' : 'How many did you buy?') + '</span><input type="number" inputmode="numeric" min="1" max="999999" data-f="boughtn" value="' + Math.max(1, need) + '"></label><p class="fine">in ' + qWord(q) + ' quality</p><p class="acts-row">' +
      rb('Add to my stock', 'bought', '', 'lbtn-o') + lk('Cancel', 'cancel-bought') + '</p></div>';
  }
  function rowAttrs(V, key, ln, q) { return ' data-lk="' + esc(key) + '" data-item="' + ln.item + '" data-q="' + q + '" data-owner="' + esc(V.owner) + '"'; }

  // a row of To get: count block, name and facts, the stepper (desktop) and the one quiet primary; everything else in the opened row
  // K9: a row and its block take one shared state role: green can act now (buy here, a node open now), blue next or later (a node that opens later), amber waiting (a market price an hour old),
  // hatched no known way, red a failed price fetch, ink done or no state; the way (merchant, gather, market) stays a word and an icon
  function getRole(ln, nw, earn, outside, now) {
    if (outside || earn) return 'ol-r-slab';
    if (ln.by === 'other') return srcKinds(ln.item).length ? 'ol-r-slab' : 'ol-r-locked'; // P11: a row with a named source is not "no way"
    if (nw) return nw.open ? 'ol-r-back' : 'ol-r-out';
    if (ln.by === 'market') {
      var pi = priceInfo(ln.item, now, ln.quality);
      if (failNow() && !pi.gil) return 'ol-r-bad';
      if (pi.gil && pi.seen && now - pi.seen > 3600000) return 'ol-r-idle';
    }
    return 'ol-r-back';
  }
  // the facts line's parts, joined by " · "; a part that ends with the mark \u0001 carries its own separator (inside a span a phone hides) and takes none after it
  function joinFacts(a) { var h = '', glue = false; a.filter(Boolean).forEach(function (p) { var g = p.slice(-1) === '\u0001'; if (g) p = p.slice(0, -1); h += (h && !glue ? ' · ' : '') + p; glue = g; }); return h; }
  function getRow(V, key, x) {
    var ln = V.plan.lines[key], name = itemName(ln.item), q = ln.quality, typed = typedOf(V, ln.item, q), held = heldFor(V, key), now = Date.now(), outside = ln.by === 'have', covered = !outside && x.short === 0 && x.need > 0; // D8: a covered row stays and reads done
    var sp = ln.by === 'gather' ? spotsOf(ln.item) : [], cs = sp.length ? chosenSpot(ln.item, V) : null, off = ln.offer, vt = ln.by === 'vendor' || ln.by === 'trade';
    var earn = isEarn(ln), tm = ln.by === 'gather' ? (cs ? chosenTimed(cs) : ln.timed) : null, nw = tm ? E.nextWindow(tm.hours, tm.minutes, now) : null, parts = [];
    // U5: the facts, one line; a phone drops the seller, "each", the gatherer's job and level
    if (ln.by === 'vendor' && off) {
      var sl = seller(shownNpc(V, ln)), g = off.cur[0][1];
      parts.push('<span class="fx-n">' + esc(sl.name) + (sl.zone ? ', ' : '') + '</span>' + esc(sl.zone));
      parts.push(off.gives === 1 ? gilFig(g) + '<span class="fx-e"> each</span>' : off.gives + ' for ' + gilFig(g));
      if (lockWords(shownNpc(V, ln), ln.item)) parts.push(lockWords(shownNpc(V, ln), ln.item));
    } else if (ln.by === 'trade' && off) parts.push(esc(curText(off.cur)) + (off.gives === 1 ? ' each' : ' for ' + off.gives));
    else if (cs) {
      var s = cs.spot, pos = s[4] > 0 || s[5] > 0;
      parts.push(jobFacts(GATHER_JOBS[s[0]], s[2], 'fx-j fx-gj', true).replace(/<\/span>$/, ' · </span>') + '\u0001', esc(s[3] || 'No zone in the game data') + (pos ? ' ' + figHtml(+s[4] + ',') + ' ' + figHtml(+s[5]) : ''), windowRow(ln, now, chosenTimed(cs)));
    } else if (ln.by === 'market') parts.push(priceRow(ln, now));
    else if (ln.by === 'gather') parts.push(windowRow(ln, now), '<span class="dsk">' + (!ln.node && reduceOf(ln.item).length ? 'Reduction of fish and items you gather · amount per reduction varies' : esc(firstSentence(reasonText(V, ln, x)))) + '</span>'); // V12: the opened row says "Planned as gathering" once (its first line); the row's own line says what the reduction is
    else if (ln.by === 'other') parts.push('<span class="dsk">' + esc(reasonText(V, ln, x)) + '</span>');
    else if (ln.by === 'have') parts.push('<span class="dsk">' + esc(firstSentence(reasonText(V, ln, x))) + '</span>');
    if (held.length) parts.push('<span class="held">' + esc(held.join(', ')) + '</span>');
    var l2 = (V.combined ? '<span class="wp2">' + wayPill(ln, false) + '</span>' : '') + joinFacts(parts); // W10: the separator after the gatherer's job and level is inside the span a phone hides, so no "·" stands first
    var word = covered ? 'Done' : outside ? 'Not typed' : earn ? 'Earn' : ln.by === 'gather' ? (nw ? (nw.open ? 'Open' : 'Later') : 'Gather') : ln.by === 'vendor' ? 'Buy' : ln.by === 'trade' ? 'Trade' : ln.by === 'market' ? 'Market' : ln.by === 'other' ? (srcKinds(ln.item).length ? 'Other' : 'None') : 'Get';
    return rowHtml({ st: covered ? 'done' : nw ? (nw.open ? 'act' : 'wait') : '', p: x.given > 0 && x.need > 0 ? x.given / x.need : null, cls: 'line-row get-row', attrs: rowAttrs(V, key, ln, q), role: covered ? 'ol-r-slab' : getRole(ln, nw, earn, outside, now), rk: 'g|' + key, word: word, done: covered, outline: covered,
      name: name, upd: updTag('l|' + key), stamps: (V.combined ? '<span class="wp1">' + wayPill(ln, false) + '</span>' : '') + stamp(ln), l2: l2, link: factsLink(V, key, V.sums),
      mid: haveGroup(name, typed, q, x.need),
      drawer: function () {
        var pl = positionLink(V, key, ln, cs), phone = NARROW.matches, rest = vt || cs ? reasonRest(V, ln, x) : '', canAll = !outside && !covered;
        var red = ln.by === 'gather' && !ln.node && reduceOf(ln.item).length > 0; // E1 (W14): a reduction row reads Planned as, Reduce, Or trade, Used in, Price, as drawn
        // F (X3): from 701 px a row with its grid open has Opens, Alarm, the fish's facts, Used in, Price and Voyage in the left column and only the grid (with the spot, the aetheryte and the buttons) in the right, as drawn
        var inPos = !phone && !!positionOf(V, ln, cs) && posOn(key, ln);
        var left = (tm ? opensLine(ln, now, tm) : '') + alarmBlock(ln, tm) + (vt || cs ? '' : reasonOf(V, ln, x)) + (red ? sourcesHtml(V, key, ln) : '') + tradeAlt(V, ln) + fishSpotLine(cs) + fishHtml(ln) + (ln.by === 'gather' ? spotsBlock(V, ln, cs, '') : '') + connectHtml(V, key, V.sums) + buyLine(V, ln, x) + (inPos || red ? priceOpen(ln) + (red ? '' : sourcesHtml(V, key, ln)) : ''); // G (Y4): a reduction row's Price is in the left column with the other labelled lines, as drawn
        var right = inPos ? '' : (red ? '' : priceOpen(ln)) + (ln.by === 'market' ? '<p class="why conn price-open" data-price="' + (priceInfo(ln.item, now, ln.quality).gil || '') + '"><span class="cn-h">Price</span> ' + priceText(ln, now) + (ln.quality === 'hq' ? '. The market service gives the price of the ordinary item only, so none is shown or added to the subtotal.' : '') + '</p>' : '') + (red ? '' : sourcesHtml(V, key, ln));
        var fold = itemFold('m|' + key, rest + reduceDetail(V, ln) + cheaperLine(ln) + priceDetails(ln) + posLine(V, key, ln, cs) + gridNote(V, key, ln, cs) + (tm && phone ? '<p class="fine al-fine">The alarm tones and flashes on this device only, while Lists is open.</p>' : '') + wayBlock(V, ln, hqBlock(V, ln)) + wayActs(V, ln, '', ''));
        var prim = (canAll && !phone ? rb('Have all', 'haveall', ' data-n="' + x.short + '"', 'lbtn-p') : '') + pl + tradeBtn(ln) + (ln.by === 'gather' && (!phone || (!!positionOf(V, ln, cs) && posOn(key, ln))) ? spotsLink(ln) : '');
        // E1 (V11): from 701 px the buttons end the right column, under the position text and beside the grid when the grid is drawn (as in the mock-ups); a phone keeps its own line
        right += positionBlock(V, key, ln, cs, inPos ? prim + fold.link : '');
        return drawerHtml({ left: left, right: right, mid: stepperBlock(name, typed, q, canAll ? rb('Have all', 'haveall', ' data-n="' + x.short + '"', 'lbtn-p') : ''), fold: fold, prim: prim, deskActs: phone ? '' : inPos ? 'in' : 'right' });
      } });
  }
  function makeProgress(V, item, recipe) {
    var c = 0, q = 0;
    V.ids.forEach(function (lid) { targetsOf(V.sc, lid).forEach(function (k) { var t = V.sc.targets[k]; if (t.item === item && t.make && !t.done && recipeOfTarget(t) === recipe) { c += Math.min(t.crafted || 0, t.qty); q += t.qty; } }); });
    return { crafted: c, qty: q };
  }
  // The qualities the must-craft wanted items of one line (item and recipe) still ask for, the one "Made" records first: collectable, else high quality, else ordinary.
  function madeQualities(sc, owner, item, recipe) {
    var has = {};
    makeKeysOf(sc, owner, item, recipe).forEach(function (k) { var t = sc.targets[k]; if ((t.crafted || 0) < t.qty) has[askedQuality(t)] = 1; });
    return ['coll', 'hq', 'nq'].filter(function (q) { return has[q]; });
  }
  // the quality "Made" records for a line: the player's choice on the row when it is one of the asked qualities, else the first asked one
  function madeQuality(sc, owner, ln, lk) {
    if (ln.part !== 'make') return ln.quality;
    var qs = madeQualities(sc, owner, ln.item, ln.recipe), pick = (SH.view.madeQ || {})[lk];
    return pick && qs.indexOf(pick) >= 0 ? pick : qs[0] || 'nq';
  }
  // P5a: the recipe picker. An item with more than one recipe lists every one of them (job, level, what it makes, ingredients, "same ingredients as ..." where the engine flags it);
  // the player's choice is saved to ways[owner.item].recipe only (never targets[].recipe), which the engine follows for the whole list. Until a choice (or with a stored id the data no
  // longer has) the lowest level is used; a stored id is never rewritten here. Not on a must-craft or collectable line: those keep their own recipe (W14).
  function recipeCount(item) { return recipesOf(item).length; }
  function recipeStored(V, owner, item) { var st = (V.sc.ways[owner + '.' + item] || {}).recipe, r = st && DATA.recipes[st]; return r && r[0] === +item ? +st : 0; }
  function recipeLink(item, rk) { var n = recipeCount(item); return n > 1 ? flink(n + ' recipes', 'recipes', ' data-rk="' + esc(rk) + '" aria-label="' + esc(n + ' recipes for ' + itemName(item)) + '"').replace('class="lfor lfb"', 'class="lfor lfb lrc"') : ''; }
  function recipePick(V, owner, item, rk, more) { // G (Y3): from 701 px the quiet "More for this item" link (more) ends the note's line instead of having a line of its own
    var rs = E.recipesFor(DATA, item), n = rs.length; if (n < 2) return '';
    var chosen = recipeStored(V, owner, item), cur = chosen || rs[0].id, byId = {};
    var nm = function (r) { return (JOBS[r.job] || 'A crafter') + ' level ' + r.level; };
    rs.forEach(function (r) { byId[r.id] = r; });
    return '<div class="lm-pick" role="radiogroup" aria-label="Recipe for ' + esc(itemName(item)) + '" data-rk="' + esc(rk) + '"><h3 class="lm-h3">' + n + ' recipes. ' + (chosen ? 'You chose one; it is counted for this item.' : 'You choose; until you do, the lowest level is used.') + '</h3><div class="lm-rc-list' + (n > 3 ? ' many' : '') + '">' +
      rs.map(function (r, i) {
        return '<label class="lm-rc-opt' + (r.id === cur ? ' lm-on' : '') + '"><input type="radio" name="rc-' + esc(rk) + '" data-f="recipe" value="' + r.id + '"' + (r.id === cur ? ' checked' : '') + '><span class="lm-rc-who"><b>' + esc(JOBS[r.job] || 'A crafter') + '</b> level ' + r.level + (r.yield > 1 ? ', makes ' + r.yield : '') + (i === 0 ? ' <span class="lm-st">default</span>' : '') + '</span>' +
          '<span class="lm-rc-ing">' + esc(r.ingredients.map(function (g) { return itemName(g[0]) + ' ×' + g[1]; }).join(', ')) + '</span>' +
          (r.same.length ? '<span class="lm-rc-same">Same ingredients as ' + esc(r.same.map(function (id) { return nm(byId[id]); }).join(' and ')) + '</span>' : '') + '</label>';
      }).join('') + '</div><p class="fine lm-pick-hint">The choice is kept for this item on every list, and the whole list updates at once.' + (more ? ' <span class="lm-more">' + more + '</span>' : '') + '</p></div>';
  }
  // D-C1: every job that can craft the item, with its level; where their materials differ, which recipe is counted and (not on a must-craft or collectable row, which keep their own recipe) a choice
  function ingKey(rid) { return JSON.stringify((DATA.recipes[rid][5] || []).map(function (i) { return [i[0], i[1]]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })); }
  function crafterBlock(ln) {
    var rs = recipesOf(ln.item), jobs = {};
    if (ln.part !== 'make' && ln.part !== 'coll' && rs.length > 1) return ''; // the picker lists every recipe
    rs.forEach(function (r) { jobs[DATA.recipes[r][2]] = 1; });
    if (Object.keys(jobs).length < 2) return '';
    var differ = rs.some(function (r) { return ingKey(r) !== ingKey(rs[0]); }), label = function (r) { return (JOBS[DATA.recipes[r][2]] || 'A crafter') + ', level ' + DATA.recipes[r][3]; };
    var h = '<div class="w-crafters"><p class="why">Crafters: ' + rs.map(function (r) { return jobImg(JOBS[DATA.recipes[r][2]], false, 'jd') + esc(label(r)); }).join('; ') + '.</p>';
    if (differ) {
      h += '<p class="why">Materials differ by crafter; counted for ' + esc(JOBS[DATA.recipes[ln.recipe][2]] || 'a crafter') + '.</p>';
      if (ln.part !== 'make' && ln.part !== 'coll') h += '<label class="lfld"><span class="lab">Count materials for</span><select data-f="countrecipe">' + rs.map(function (r) { return '<option value="' + r + '"' + (r === ln.recipe ? ' selected' : '') + '>' + esc(label(r)) + '</option>'; }).join('') + '</select></label>';
    }
    return h + '</div>';
  }
  // look v2: a craft can be made now when its book is ticked and every material is in what the player typed (or said they have), whatever the way
  function matsInHand(V, ln) {
    if (bookWarn(V, ln)) return false;
    return DATA.recipes[ln.recipe][5].every(function (g) {
      var lines = (V.plan.items[g[0]] || []).map(function (k) { return V.plan.lines[k]; }).filter(function (l) { return l.part !== 'make' && l.part !== 'coll'; });
      return lines.length > 0 && lines.every(function (l) { return l.short === 0 || l.by === 'have'; });
    });
  }
  function craftRow(V, key, x) {
    var ln = V.plan.lines[key], name = itemName(ln.item), q = madeQuality(V.sc, V.owner, ln, key), spare = V.plan.spare[key] || 0, rowKey = 'L|' + key, mp = ln.part === 'make' ? makeProgress(V, ln.item, ln.recipe) : null;
    var mqs = ln.part === 'make' ? madeQualities(V.sc, V.owner, ln.item, ln.recipe) : [];
    var warn = bookWarn(V, ln), picker = ln.part !== 'make' && ln.part !== 'coll' && recipeCount(ln.item) > 1, rowKey2 = 'c|' + key, rr = DATA.recipes[ln.recipe];
    // W15: "makes N" only when N is more than one and no "N crafts" (the mock-ups draw neither); U12: no Master book, Expert, Specialist or stars stamp beside the name (the opened row's sentence says them; the quality stamps stay); a book that is not ticked is the block "Book" and the facts begin with "Book not ticked: <book>"
    var l2 = [warn ? '<span class="bk-f">Book not ticked: ' + esc(warn.name) + '</span>' : '', jobFacts(JOBS[rr[2]], rr[3]), x.makes > 1 ? 'makes ' + x.makes : '', spare ? 'spare: ' + spare : '', mp ? '<span class="cr">' + mp.crafted + ' of ' + mp.qty + ' crafted</span>' : ''].filter(Boolean).join(' · ');
    var fl = factsLink(V, key, V.sums), link = fl + (picker ? (fl ? '<span class="lsep"> · </span>' : '') + recipeLink(ln.item, rowKey2) : '');
    return rowHtml({ st: matsInHand(V, ln) ? 'act' : 'wait', cls: 'line-row craft-row', attrs: rowAttrs(V, key, ln, q), role: warn ? 'ol-r-locked' : matsInHand(V, ln) ? 'ol-r-back' : 'ol-r-idle', rk: 'c|' + key, word: warn ? 'Book' : matsInHand(V, ln) ? 'Make' : 'Wait', name: name,
      upd: updTag('l|' + key), stamps: (V.combined ? wayPill(ln, true) : '') + stamp(ln), l2: l2, link: link, ocls: warn ? 'bk' : '',
      mid: mp ? progHtml(mp) : haveGroup(name, typedOf(V, ln.item, q), q, x.need), // V13: the mock-up's have box on a craft row is the item's typed stock, the figure "Made" adds to (a must-craft row keeps its crafted bar)
      drawer: function () {
        var atelier = !(DATA.noHandOver || []).some(function (r) { return r === ln.recipe; }), mk = 'm|' + key;
        var madeSel = mqs.length > 1 ? '<label class="lfld"><span class="lab">Quality made</span><select data-f="madeq">' + mqs.map(function (m) { return '<option value="' + m + '"' + (m === q ? ' selected' : '') + '>' + qWord(m) + '</option>'; }).join('') + '</select></label>' : '';
        var madeBtns = (x.crafts > 0 ? rb(x.crafts > 1 ? 'Made all' : 'Made 1', 'made', ' data-crafts="' + x.crafts + '"', 'lbtn-r') : '') + (x.crafts > 1 ? rb('Made 1', 'made', ' data-crafts="1"', 'lbtn-o') : '') + rb('Bought it', 'ask-bought', ' data-mode="bought"', 'lbtn-o');
        // the fold ("More for this item") holds the quality box, "Made all", "Made 1", "Bought it", "Got it another way", the "Get it by" choice, the order of ways, "Copy name" and the Atelier link; the crafters, Used in, Made from and the price stay in view
        // R2: on a phone the recipe's facts and the crafters are in the fold (the recipe picker stays in view); V20: a row with the recipe picker shows the picker alone, the rest of the row is in the fold
        var phone = NARROW.matches, vL = reasonOf(V, ln, x), vF = recipeFacts(ln.recipe, warn), vC = crafterBlock(ln), vU = connectHtml(V, key, V.sums), vR = priceOpen(ln), vD = cheaperLine(ln) + priceDetails(ln); // F (X4, X5): "Cheaper" and the price's details are in the fold
        var foldC = (picker ? vL + vF + vC + vU + vR : phone ? vF + vC : '') + vD + madeSel + '<p class="acts-row">' + madeBtns + lk('Got it another way', 'ask-bought', ' data-mode="other"') + '</p>' + boughtBox(V, rowKey, x.short, q) + wayBlock(V, ln, hqBlock(V, ln)) + wayActs(V, ln, '', atelier ? '<a class="lk" href="../atelier/#recipe=' + ln.recipe + '">Solve in the Atelier</a>' : '');
        var fd = itemFold(mk, foldC), inTop = picker && !phone;
        return drawerHtml({ top: picker ? recipePick(V, V.owner, ln.item, rowKey2, inTop ? fd.link : '') : '', linkInTop: inTop, left: picker ? '' : vL + (phone ? '' : vF + vC) + vU, right: picker ? '' : vR, fold: fd });
      } });
  }
  function leftEntries(V) {
    var seen = {}, out = [];
    V.ids.forEach(function (id) { (V.plan.leftover[id] || []).forEach(function (e) { if (!seen[e.item]) { seen[e.item] = 1; out.push(e); } }); });
    return out;
  }
  function leftRows(V, entries) {
    var many = V.ids.length > 1, who = many ? 'these lists' : 'this list', h = '';
    entries.forEach(function (e) {
      [['nq', ''], ['hq', 'high-quality ']].forEach(function (p) {
        if (e[p[0]] > 0) h += '<li class="left-row ol-r-slab" data-item="' + e.item + '" data-n="' + e[p[0]] + '"><span class="lt">' + e[p[0]] + ' ' + p[1] + esc(itemName(e.item)) + ': no longer needed by ' + who + '. Still in your stock, and used by your other lists if they need it.</span>' + lk('Copy name', 'copy') + '</li>';
      });
    });
    return h;
  }
  // R3: which section a plan row is shown in: crystals (gathered shards, crystals and clusters) apart from Gather, currencies apart from Other
  function inSection(id, ln) {
    if (id === 'crystal') return isCrystal(ln.item);
    if (id === 'gather') return !isCrystal(ln.item);
    if (id === 'earn') return isCurrency(ln.item);
    if (id === 'other') return !isCurrency(ln.item);
    return true;
  }
  // R3: Gather by zone, then aetheryte (the chosen spot of each row), timed nodes first by the next window; Buy from a merchant by city, then seller
  // (the seller shown). The order is made when the page is drawn, never on the 15-second tick, which only rewrites the window texts.
  function routeRows(V, id, keys, sums, lim) {
    var used = 0, one = function (k) { if (used >= lim) return ''; used++; return getRow(V, k, sums[k]); };
    if (id !== 'gather' && id !== 'vendor') return keys.map(one).join('');
    var now = Date.now(), rows = keys.map(function (k) {
      var ln = V.plan.lines[k], a = '', b = '', rank = null;
      if (id === 'gather') {
        var cs = chosenSpot(ln.item, V), timed = cs ? chosenTimed(cs) : ln.timed, w = timed ? E.nextWindow(timed.hours, timed.minutes, now) : null;
        a = cs ? cs.spot[3] || '' : (ln.node && ln.node.zone) || reduceZone(ln.item);
        if (cs && (cs.spot[4] > 0 || cs.spot[5] > 0) && cs.spot[6] && DATA.aetherytes && DATA.aetherytes[cs.spot[6]]) b = DATA.aetherytes[cs.spot[6]];
        if (w) rank = (w.open ? 0 : 1) * 1e15 + (w.open ? w.closesAt : w.opensAt);
      } else { var sl = seller(shownNpc(V, ln)); a = sl.zone; b = sl.zone || sl.name !== 'a merchant' ? sl.name : ''; }
      return { key: k, a: a, b: b, rank: rank, name: itemName(ln.item) };
    });
    var subText = function (sb) { return sb.b ? (id === 'gather' ? 'Near ' : '') + sb.b : id === 'gather' ? 'No aetheryte listed' : 'Merchant not named'; };
    return E.groupRows(rows).map(function (g) {
      // a zone with one aetheryte (one seller) says it on its own head line; with several, each has a line under the head
      var many = g.subs.length > 1, lone = !many && g.subs[0].b !== '';
      var body = g.subs.map(function (sb) {
        var rs = sb.keys.map(one).join('');
        return rs ? (many ? '<li class="ae-head" data-sub="' + esc(sb.b) + '"><span class="sn">' + esc(subText(sb)) + '</span><span class="zc">' + sb.n + '</span></li>' : '') + rs : '';
      }).join('');
      return body ? '<li class="zone-head" data-zone="' + esc(g.a) + '"><h4 class="zn">' + esc(g.a || (id === 'gather' ? 'No zone in the game data' : 'Place not known')) + '</h4>' + (lone ? '<span class="zs">' + esc(subText(g.subs[0])) + '</span>' : '') + '<span class="zc">' + g.n + '</span></li>' + body : '';
    }).join('');
  }
  // the rows of one section of To get (the same walk for the page and for the answer band's count)
  // withDone: the rows the typed stock covers (D8) stay in their section, read done, and go with "Hide completed"; the counts never include them
  function sectionKeys(V, sums, id, withDone) {
    var src = id === 'have' ? V.plan.shop.outside : id === 'crystal' ? V.plan.shop.gather : id === 'earn' ? V.plan.shop.other : V.plan.shop[id];
    var keys = src.filter(function (k) { var x = sums[k]; return x && x.short > 0 && inSection(id, V.plan.lines[k]); });
    if (withDone && id !== 'have' && !SH.view.hide) { // the plan's shopping list holds only what is still short: a covered line is found among all the lines, by the way it is had
      var way = id === 'crystal' ? 'gather' : id === 'earn' ? 'other' : id;
      Object.keys(V.plan.lines).forEach(function (k) { var ln = V.plan.lines[k], x = sums[k]; if (ln.by === way && x && x.short === 0 && x.need > 0 && inSection(id, ln) && keys.indexOf(k) < 0) keys.push(k); });
    }
    return keys;
  }
  function rowsLeft(V, sums) { return SECTIONS.reduce(function (n, d) { return n + (d[0] === 'left' ? 0 : sectionKeys(V, sums, d[0]).length); }, 0); }
  var SEC_ROLE = { vendor: 'ol-r-back', crystal: 'ol-r-back', gather: 'ol-r-back', trade: 'ol-r-back', market: 'ol-r-back', earn: 'ol-r-slab', other: 'ol-r-locked', have: 'ol-r-slab', left: 'ol-r-slab' };
  function getTab(V, sums) {
    var h = '', shown = 0, blocks = '', num = 0;
    SH.timed = currentTimed(V, sums); if (!V.noticeShown) h += timedLineHtml(SH.timed, Date.now());
    SECTIONS.forEach(function (def) {
      var id = def[0], open = secOpen(id), n, rows = '', more = '', lim = capOf(id);
      if (id === 'left') {
        var ents = leftEntries(V); n = ents.length;
        if (!n) return;
        if (open) { rows = leftRows(V, ents.slice(0, lim)); more = moreHtml(id, Math.min(lim, n), n); }
      } else {
        var keys = sectionKeys(V, sums, id), all = sectionKeys(V, sums, id, true);
        n = keys.length;
        if (!all.length) return;
        shown += n;
        if (open) { rows = (id === 'market' ? '<div class="market-line">' + priceTotal(V, keys, sums, Date.now()) + lk('Refresh prices', 'prices') + '</div>' : '') + ledgerHtml(routeRows(V, id, all, sums, lim)); more = moreHtml(id, Math.min(lim, all.length), all.length); }
      }
      num++;
      blocks += '<section class="gsec ol-chap-wrap" data-sec="' + id + '">' + chapHtml({ num: num, id: id, label: def[1], open: open, n: n, role: SEC_ROLE[id], word: id === 'left' ? 'Left over' : 'Left', outline: id === 'earn' || id === 'have' || id === 'left', instr: num === 1 ? 'get' : '', sub: id === 'earn' ? curTotalsHtml(V, sums, 'head') : id === 'trade' ? curTotalsHtml(V, sums, 'trade') : '' }) + (open ? (id === 'left' ? ledgerHtml(rows) : rows) + more : '') + '</section>';
    });
    if (!shown) h += '<p class="muted empty-line"><span class="ring" aria-hidden="true"></span>Nothing left to get.</p>';
    return h + blocks + '<p class="muted fine">You type what you have. This app never reads the game.' + (blocks.indexOf('w-window') >= 0 ? WINDOW_SRC : '') + '</p>';
  }
  function craftTab(V, sums) {
    var h = '', groups = [], any = false;
    V.plan.order.forEach(function (b) {
      var keys = b.crafts.filter(function (k) { return sums[k] && sums[k].crafts > 0; });
      if (!keys.length) return;
      any = true;
      var g = groups[groups.length - 1];
      if (!g || g.job !== b.job) { g = { job: b.job, keys: [] }; groups.push(g); }
      g.keys = g.keys.concat(keys);
    });
    var total = groups.reduce(function (t, g) { return t + g.keys.length; }, 0), room = capOf('craft'), listed = 0;
    groups.forEach(function (g, i) {
      var allKeys = g.keys;
      if (room <= 0) return;
      g = { job: g.job, keys: allKeys.slice(0, room) }; room -= g.keys.length; listed += g.keys.length;
      var n = allKeys.length, nm = JOBS[g.job] || 'Crafter'; // U12: the chapter block counts rows left ("3 Left", amber; ink when none); later chapters say how many crafts they hold
      h += '<section class="cblock ol-chap-wrap" data-job="' + g.job + '">' + chapHtml({ num: i + 1, titleHtml: esc(nm), n: n, role: n ? 'ol-r-idle' : 'ol-r-slab', word: 'Left', outline: !n, instr: i === 0 ? 'craft' : '', sub: i === 0 ? '' : '<p class="ol-sub">' + n + ' craft' + (n === 1 ? '' : 's') + ' for the ' + esc(nm.toLowerCase()) + ', after what they need.</p>' }) +
        ledgerHtml(g.keys.map(function (k) { return craftRow(V, k, sums[k]); }).join('')) + '</section>';
    });
    h += moreHtml('craft', listed, total);
    var done = SH.view.hide ? [] : crafted(V).slice(0, Math.max(0, room));
    if (done.length) { any = true; h += '<section class="cblock cdone ol-chap-wrap">' + chapHtml({ num: groups.length + 1, titleHtml: 'Already crafted', n: done.length, role: 'ol-r-slab', word: 'done', outline: true, instr: groups.length ? '' : 'craft' }) + ledgerHtml(done.map(function (d) { return '<li class="line-row done ol-r-slab" data-item="' + d.item + '"><div class="lr done" data-st="done">' + sbHtml('ol-r-slab', d.qty, 'finished', { wcls: 'role role-ready', outline: true, cls: 'cnt' }) + '<div class="opener"><span class="l1"><span class="nm w-name">' + esc(itemName(d.item)) + '</span></span><span class="l2">' + d.crafted + ' of ' + d.qty + ' crafted</span></div><span class="lead" aria-hidden="true"></span><span class="st-col"></span><span class="pc">' + lk('Copy name', 'copy') + '</span></div></li>'; }).join('')) + '</section>'; }
    return (any ? '' : '<p class="muted empty-line"><span class="ring" aria-hidden="true"></span>Nothing left to craft.</p>') + h;
  }
  // must-craft items already crafted in full (not yet marked finished): the "completed" rows of To craft
  function crafted(V) {
    var out = [];
    V.ids.forEach(function (lid) { targetsOf(V.sc, lid).forEach(function (k) { var t = V.sc.targets[k]; if (t.make && !t.done && (t.crafted || 0) >= t.qty) out.push({ item: t.item, crafted: t.crafted || 0, qty: t.qty }); }); });
    return out;
  }
  // ------------------------------------------------------------------------------------------------ the kit (docs/lists-look-spec.md section 3): drawn pictures, rail, head, sheets, status line
  var ICO = {
    minus: '<path d="M3 8h10"/>', plus: '<path d="M3 8h10M8 3v10"/>', more: '<circle cx="4" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="20" cy="12" r="1.7"/>',
    lists: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>', get: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>', craft: '<path d="m14 5 5 5-9 9-5-5z"/><path d="m12 7 5 5M4 20l3-3"/>', wanted: '<path d="M5 5h14v14H5z"/><path d="m8 12 3 3 5-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    close: '<path d="M4 4l10 10M14 4L4 14"/>', chev: '<path d="M2 4l5 5 5-5"/>', up: '<path d="M3 11l5-6 5 6"/>', down: '<path d="M3 5l5 6 5-6"/>'
  };
  function svg(d, size) { var vb = d === ICO.close ? 18 : d === ICO.chev ? 14 : d === ICO.up || d === ICO.down || d === ICO.minus || d === ICO.plus ? 16 : 24; return '<svg viewBox="0 0 ' + vb + ' ' + vb + '" width="' + (size || vb) + '" height="' + (size || vb) + '" aria-hidden="true" focusable="false">' + d + '</svg>'; }
  // D-C2: the game's job icon beside the job's name (the name is written next to it, so the picture has an empty alt)
  function lk(label, act, extra) { return '<button type="button" class="lk" data-act="' + act + '"' + (extra || '') + '>' + esc(label) + '</button>'; }
  // ---- look B (docs/design-rules.md C6 to C8, K9, T7): book chapters, one ledger per section, state blocks that take one shared state role ----
  function roman(n) { var m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], o = ''; m.forEach(function (p) { while (n >= p[0]) { o += p[1]; n -= p[0]; } }); return o || 'I'; }
  // a state block: one shared state role (K9); a locked one is always hatched; o.sm is the chapter's small block, o.outline the done form
  function sbHtml(role, fig, word, o) {
    o = o || {};
    var b = '<b' + (o.wordOnly ? ' class="ol-w"' : '') + '>' + fig + '</b>', w = word ? '<i' + (o.wcls ? ' class="' + o.wcls + '"' : '') + '>' + word + '</i>' : '';
    return '<span class="ol-sb ' + role + (role === 'ol-r-locked' ? ' ol-hatch' : '') + (o.outline ? ' ol-outline' : '') + (o.sm ? ' ol-sm' : '') + (o.wf ? ' wf' : '') + (o.cls ? ' ' + o.cls : '') + '">' + (o.wf ? w + ' ' + b : b + w) + '</span>';
  }
  var CHEV_B = '<svg class="ol-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
  // the one-line instruction of a screen (spec section 4): the first chapter's italic line from 701 px, and on a phone (where the shared sheet hides that line) Lists' own element under the first chapter
  var INSTR = { get: 'Type what you have on a row; everything that needs it follows.', craft: 'In order: each craft comes after the crafts that make its materials.', wanted: 'What this list is for. Add items above; mark one done when you hold it.', home: 'Lists open on To get, with everything open.', log: 'The recipes of this page that you have not ticked in the Tracker.' };
  // o: num, id (a section that folds has a toggle), label, titleHtml, open, n, role, word, instr (the screen's key, on the first chapter only)
  function chapHtml(o) {
    var toggle = !!o.id, title = toggle ? '<button type="button" class="sec-toggle" data-act="sec" data-sec="' + o.id + '" aria-expanded="' + (o.open ? 'true' : 'false') + '"><span class="sec-title">' + esc(o.label) + '</span><span class="count sr">' + o.n + '</span></button>' : o.titleHtml;
    return '<div class="ol-chap' + (toggle && !o.open ? ' ol-closed' : '') + '"><span class="ol-num" aria-hidden="true">' + (toggle && !o.open ? CHEV_B + ' ' : '') + roman(o.num) + '</span><div class="ol-ct"><h2 class="gsec-h">' + title + '</h2>' + (o.instr ? '<p class="ol-sub">' + esc(INSTR[o.instr]) + '</p>' + (o.instr === 'home' ? '' : '<p class="lists-instr">' + esc(INSTR[o.instr]) + '</p>') : '') + (o.sub || '') + '</div>' +
      '<div class="ol-sum"' + (toggle ? ' aria-hidden="true"' : '') + '>' + (o.role ? sbHtml(o.role, o.n, o.word, { sm: true, outline: o.outline, wcls: o.wcls }) : '') + '</div></div>'; // F (X10): on a phone the instruction stands in the title column under the heading, beside the numeral, as drawn (it was a line under the whole head)
  }
  // one ledger: rows touching, dashed between them; the first row is marked so that its top rule is dropped
  function ledgerHtml(rows, cls) { return '<ul class="lines ledger' + (cls ? ' ' + cls : '') + '">' + rows.replace(/<li class="(line-row|wanted-row|left-row|log-row)/, '<li class="lfirst $1') + '</ul>'; }
  // the side rail (a bottom bar on a phone): Lists always; To get, To craft and Wanted when a list is open; To get and To craft in the combined view
  var RAIL = { kind: 'home' };
  function railHtml() {
    var R = RAIL, on = SH.view.tab;
    function item(label, ico, role, sel, n, attrs) { return '<button type="button" role="tab" class="tab ltab ' + role + '"' + attrs + ' aria-selected="' + (sel ? 'true' : 'false') + '">' + svg(ICO[ico]) + '<span class="tl">' + label + '</span><span class="tn">' + n + '</span></button>'; }
    var h = item('Your lists', 'lists', 'r-accent', R.kind === 'home', R.lists == null ? count(sec().lists) : R.lists, ' data-act="back"');
    if (R.kind === 'list' || R.kind === 'combined') {
      h += item('To get', 'get', 'r-short', on === 'get' || (R.kind === 'combined' && on !== 'craft'), R.get, ' data-act="tab" data-tab="get"') + item('To craft', 'craft', 'r-craft', on === 'craft', R.craft, ' data-act="tab" data-tab="craft"');
      if (R.kind === 'list') h += item('Wanted', 'wanted', 'r-slab', on === 'wanted', R.wanted, ' data-act="tab" data-tab="wanted"');
    }
    return h;
  }
  // the next window of a gather line (the shown spot's own, as on its row), or null
  function lineWindow(V, ln, now) {
    if (ln.by !== 'gather') return null;
    var cs = spotsOf(ln.item).length ? chosenSpot(ln.item, V) : null, t = cs ? chosenTimed(cs) : ln.timed;
    return t ? E.nextWindow(t.hours, t.minutes, now) : null;
  }
  // the answer band's blocks (as drawn): To get is rows (Open now + Later + No way is the figure of rows left; Done is the covered ones), To craft is crafts, Wanted is items
  function getCounts(V, sums) {
    var now = Date.now(), c = { open: 0, later: 0, none: 0, done: 0 };
    SECTIONS.forEach(function (d) {
      if (d[0] === 'left') return;
      sectionKeys(V, sums, d[0]).forEach(function (k) {
        var ln = V.plan.lines[k], nw = lineWindow(V, ln, now);
        if (ln.by === 'other' && !isEarn(ln) && !srcKinds(ln.item).length) c.none++;
        else if (nw && !nw.open) c.later++;
        else c.open++;
      });
    });
    Object.keys(V.plan.lines).forEach(function (k) { var ln = V.plan.lines[k], x = sums[k]; if (x && ln.by !== 'have' && ln.by !== 'craft' && x.short === 0 && x.need > 0) c.done++; });
    return c;
  }
  // R1: rows, not crafts, and from the one source the huge figure and the rail use (craftRowsLeft: the rows of the shown lists that still have a craft to do), so Can make now + Waiting is that figure
  function craftCounts(V, sums) {
    var c = { ready: 0, wait: 0, done: 0 };
    Object.keys(V.plan.lines).forEach(function (k) {
      var ln = V.plan.lines[k], x = sums && sums[k]; if (ln.by !== 'craft' || !x) return;
      if (x.crafts > 0) { if (matsInHand(V, ln)) c.ready++; else c.wait++; } else if (ln.makes > 0) c.done++;
    });
    return c;
  }
  function craftRowsLeft(V, sums) { var n = 0; V.plan.order.forEach(function (b) { b.crafts.forEach(function (k) { if (sums[k] && sums[k].crafts > 0) n++; }); }); return n; }
  function wantedCounts(V, keys) {
    var c = { ready: 0, todo: 0, done: 0 };
    keys.forEach(function (k) { var t = V.sc.targets[k]; if (t.done) c.done++; else if (wantedCovered(V, t, lineFor(V.plan, t))) c.ready++; else c.todo++; });
    return c;
  }
  function bandBlocks(V, o) {
    if (o.tab === 'craft') { var cc = craftCounts(V, V.sums); return sbHtml('ol-r-back', cc.ready, 'Can make now') + sbHtml('ol-r-idle', cc.wait, 'Waiting') + sbHtml('ol-r-slab', cc.done, 'Done', { outline: true }); }
    if (o.tab === 'wanted') { var wc = wantedCounts(V, o.keys || []); return sbHtml('ol-r-slab', wc.ready, 'Ready', { outline: true }) + sbHtml('ol-r-out', wc.todo, 'To do') + sbHtml('ol-r-slab', wc.done, 'Done', { outline: true }); }
    var gc = getCounts(V, V.sums);
    return sbHtml('ol-r-back', gc.open, 'Open now') + sbHtml('ol-r-out', gc.later, 'Later') + sbHtml('ol-r-slab', gc.done, 'Done', { outline: true }) + (gc.none > 0 ? sbHtml('ol-r-locked', gc.none, 'No way') : '');
  }
  // the list head is the answer band (C8, as drawn): the kicker of the screen, the list's full name (with a small gear: it opens List settings), an italic line, one huge figure
  // and the screen's blocks. o.tab: get | craft | wanted; o.huge: [figure, label] of the screen; o.keys: the wanted items (Wanted)
  function headHtml(V, o) {
    var f = figures(V.plan, V.plan.lines), who = V.char, stateParts = [], place = placeText(priceScope()), tab = o.tab;
    var kick = tab === 'craft' ? 'Still to craft:' : tab === 'get' ? 'Still to get:' : 'Wanted on this list:';
    var nW = V.ids.reduce(function (n, i) { return n + targetsOf(V.sc, i).length; }, 0), lead = nW + ' wanted item' + (nW === 1 ? '' : 's') + ' · ' + esc(who);
    var name = o.combined ? V.ids.map(function (i) { return V.sc.lists[i].name || 'Untitled list'; }).join(', ') : o.h.name || 'Untitled list', h1;
    if (o.combined) {
      h1 = esc(name);
      stateParts.push('<span class="st-lead">' + lead + ' · Combined view</span>', lk(SH.view.hide ? 'Show completed' : 'Hide completed', 'hide', ' aria-pressed="' + (SH.view.hide ? 'true' : 'false') + '"'), lk('Order of ways', 'sheet', ' aria-expanded="false"'), lk('Prices: ' + place, 'prices-sheet'));
    } else {
      h1 = '<button type="button" class="lh-name" data-act="settings" aria-haspopup="dialog" aria-label="List settings for ' + esc(name) + '" aria-expanded="' + (SH.view.sheet === 'settings' ? 'true' : 'false') + '"><span class="lh-nm">' + esc(name) + '</span>' + svg(ICO.gear, 20) + '</button>';
      stateParts.push(lead);
      if (SH.view.hide) stateParts.push('completed hidden');
    }
    // R6: the game-data version the plan is built on ("7.57h1", the first word of the data's stamp), last in the state line
    var gdv = String(DATA.stamp || '').split(' ')[0], stTitle = nW + ' wanted item' + (nW === 1 ? '' : 's') + ' · ' + who + ' · prices: ' + place + (gdv ? ' · game data ' + gdv : ''); // F (X1): the line is short, as drawn; the prices region and the game-data version are in its title (and in List settings)
    return '<section class="ol-slab lhead' + (o.combined ? ' combined' : '') + '"><div class="ol-sl-id"><p class="ol-kick kick">' + kick + '</p><h1 title="' + esc(name) + '"' + (o.combined ? '' : ' aria-label="' + esc(name) + '"') + '>' + h1 + '</h1><div class="lh-meta"><p class="state" title="' + esc(stTitle) + '">' + stateParts.join(o.combined ? ' ' : ' · ') + '</p></div></div>' +
      '<div class="lh-huge"><b>' + o.huge[0] + '</b><small>' + o.huge[1] + '</small></div>' +
      '<div class="lh-ans"><div class="ol-sl-ans ol-blocks tallies lists-totals" role="group" aria-label="' + esc(o.huge[1]) + ' on ' + esc(name) + '" data-get="' + f.get + '" data-craft="' + f.craft + '">' + bandBlocks(V, o) + '</div></div></section>';
  }
  // a sheet: a scrim, a dialog with a labelled close, a title over a double rule, and its footer
  function sheetHtml(title, cls, body, foot) {
    return '<div class="lscrim" data-act="sheet-close"></div><div class="lsheet ' + cls + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><button type="button" class="lx" data-act="sheet-close">' + svg(ICO.close, 14) + 'Close</button><h2>' + esc(title) + '</h2>' + body + '<div class="sfoot">' + foot + '</div></div>';
  }
  function settingsSheet(V, h, listId) {
    var sids = stepIdsOf(h), steps = h.steps || {};
    var tf = figures(V.plan, V.plan.lines);
    var body = '<p class="fine totals-line" data-get="' + tf.get + '" data-craft="' + tf.craft + '">Totals for ' + esc(V.char) + ': ' + tf.get + ' to get · ' + tf.craft + ' to craft</p><label class="lfield"><span>List name</span><input type="text" data-f="listname" maxlength="60" value="' + esc(h.name || '') + '"></label>' +
      '<label class="lfield"><span>Character</span><select data-f="listchar">' + charOptions(h.charId || '') + '</select></label>' +
      '<div class="lfield"><span>Steps</span>' + (sids.length ? '<div class="stepname">' + sids.map(function (s) { return '<div>' + esc(steps[s].name) + '</div>'; }).join('') + '</div>' : '') +
      (sids.length ? '<p class="fine steps-note">A step’s figures are its share of ' + esc(V.char) + '’s plan and can move between steps and lists; the totals for ' + esc(V.char) + ' never go up when you remove something.</p>' : '') + '<div class="add-step"><label class="lfield"><span>New step</span><input type="text" data-f="stepname" maxlength="60" value="' + esc(draftOf('stepname')) + '"></label>' + '<button type="button" class="btn lbtn-o" data-act="addstep">Add a step</button></div></div>' +
      '<div class="switch-row"><button type="button" class="swb" data-act="hide" aria-pressed="' + (SH.view.hide ? 'true' : 'false') + '">Hide completed<span class="swv">' + (SH.view.hide ? 'On' : 'Off') + '</span><span class="sw" aria-hidden="true"></span></button></div>' +
      placeSelect() + '<p class="fine gdv-line" data-gdv="' + esc(String(DATA.stamp || '').split(' ')[0]) + '">Game data <span class="ol-fig">' + esc(String(DATA.stamp || '').split(' ')[0]) + '</span></p><p class="acts-row">' + (SH.undo.length ? lk('Undo last change', 'undo', ' data-i="0" title="' + esc(SH.undo[0].label) + '"') : '') + lk('Order of ways', 'sheet', ' aria-expanded="false"') + lk('High quality for every material of all of ' + V.char + '’s lists', 'hq-all', ' title="' + esc(hqTodo(V).length ? hqTodo(V).length + ' material' + (hqTodo(V).length === 1 ? '' : 's') + ' of ' + V.char + '’s lists can be made in high quality and are not set yet; one Undo takes it all back' : 'Every material that can be made in high quality is set already') + '"') + '</p>';
    return sheetHtml('List settings', 'settings-sheet', body, '<button type="button" class="lbtn-p big" data-act="sheet-close">Done</button>');
  }
  function pricesSheet() { return sheetHtml('Market prices', 'settings-sheet', placeSelect(), '<button type="button" class="lbtn-p big" data-act="sheet-close">Done</button>'); }
  var WAY_ROLE = { vendor: 'r-merchant', craft: 'r-craft', gather: 'r-gather', trade: 'r-merchant', market: 'r-market' };
  function orderSheet(V) {
    var ord = orderOf(V.sc, V.owner);
    var body = '<p class="sentence">When an item can be got in several ways, ' + esc(V.char) + '’s lists try them in this order:</p><ol class="order-list ladder">' +
      ord.map(function (w, i) {
        return '<li data-way="' + w + '" class="rung ' + WAY_ROLE[w] + (i === 0 ? ' first' : '') + '"><span class="no">' + (i + 1) + '<span class="dot">.</span></span> <span class="tx" data-label="' + esc(WAY_LABEL[w]) + '">' + esc(WAY_TEXT[w]) + '</span> <span class="mv">' +
          '<button type="button" class="icon-b" data-act="order-up" data-way="' + w + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up: ' + esc(WAY_LABEL[w]) + '">' + svg(ICO.up, 16) + '</button>' +
          '<button type="button" class="icon-b" data-act="order-down" data-way="' + w + '"' + (i === 4 ? ' disabled' : '') + ' aria-label="Move down: ' + esc(WAY_LABEL[w]) + '">' + svg(ICO.down, 16) + '</button></span></li>';
      }).join('') + '</ol><p class="para">This order is used in all of ' + esc(V.char) + '’s lists. You can change it here, or choose a way for one item on its row, at any time. Items from the crafting log, and collectables, are always crafted.</p>';
    return sheetHtml('Order of ways', 'order-sheet', body, lk('Back to the usual order', 'order-reset') + '<button type="button" class="lbtn-p big" data-act="sheet">Close</button>');
  }
  // the open sheet of the page (kept in SH.view.sheet, so a redraw after a save keeps it open): 'settings' | 'prices' | 'order'
  function sheetFor(V, h, listId) {
    var k = SH.view.sheet;
    if (k === 'order') return orderSheet(V);
    if (k === 'prices') return pricesSheet();
    if (k === 'new') return newSheet();
    if (k === 'settings' && h) return settingsSheet(V, h, listId);
    return '';
  }
  // step tabs: each step's own share; the hand-in button and its confirm (E19, D28)
  function stepsHtml(V, h, listId) {
    var sids = stepIdsOf(h);
    if (!sids.length) return '';
    var tabs = [[null, 'All steps']].concat(sids.map(function (s) { return [s, h.steps[s].name]; }));
    var out = '<div class="lists-steps" role="tablist" aria-label="Steps">' + tabs.map(function (t) {
      var f = figures(V.plan, sumShares(V.plan, [listId], t[0])), on = SH.view.step === t[0];
      return '<button type="button" role="tab" class="btn step-tab" data-act="step" data-step="' + (t[0] === null ? '' : esc(t[0])) + '" aria-selected="' + (on ? 'true' : 'false') + '"><span class="st-name">' + esc(t[1]) + '</span> <span class="st-fig" data-get="' + f.get + '" data-craft="' + f.craft + '">' + f.get + ' to get · ' + f.craft + ' to craft</span></button>';
    }).join('') + '</div>';
    if (SH.view.step !== null && h.steps[SH.view.step]) {
      var sid = SH.view.step, ask = SH.view.confirm === 'step:' + sid;
      out += '<p class="row">' + (ask ? '' : btn('This step is handed in', 'ask-handin')) + '</p>';
      if (ask) {
        var items = [], n = 0, got = {};
        Object.keys(V.sc.targets).forEach(function (k) { if (k.slice(0, listId.length + 1) === listId + '.' && !V.sc.targets[k].done && V.plan.stepOf[k] === sid) n++; });
        V.plan.shares.forEach(function (s) {
          if (s.list !== listId || s.step !== sid) return;
          Object.keys(s.lines).forEach(function (k) { var d = s.lines[k].fromDirect, t = d.nq + d.hq + d.coll; if (t > 0) got[V.plan.lines[k].item] = (got[V.plan.lines[k].item] || 0) + t; });
        });
        Object.keys(got).forEach(function (i) { items.push(got[i] + ' ' + itemName(+i)); });
        out += '<div class="lists-confirm"><p class="ask">Hand in “' + esc(h.steps[sid].name) + '”? ' + n + ' wanted item' + (n === 1 ? '' : 's') + ' will be marked finished' +
          (items.length ? ', and this much of your stock will be taken out: ' + esc(items.join(', ')) : ', and none of your stock will be taken out') + '. If you crafted any of these without pressing Made, press Made first, so what is left over is counted.</p><p class="row">' +
          btn('Hand in', 'handin', ' data-step="' + esc(sid) + '"') + ' ' + btn('Keep', 'keep') + '</p></div>';
      }
    }
    return out;
  }


  // ------------------------------------------------------------------------------------------------ from the crafting log (W10, spec sections 6 and 7)
  // Which recipes of a crafting-log page a character has not ticked is read from the Tracker's section of the one save with the Tracker's own
  // core scripts (core/model.js and core/codec.js: ET.fromSaveDoc, ET.isTicked, ET.isExcluded), loaded when this screen first needs them. The page
  // only reads; nothing is written until Create. The log (data.log) holds the recipe ids of the Tracker's craft-* lists, one list per job.
  var LOG_JOBS = ['Carpenter', 'Blacksmith', 'Armorer', 'Goldsmith', 'Leatherworker', 'Weaver', 'Alchemist', 'Culinarian'];
  var ET_LOAD = null;
  function loadCore() {
    if (window.ET && window.ET.fromSaveDoc && window.ET.isTicked) return Promise.resolve();
    if (!ET_LOAD) ET_LOAD = ['../core/model.js', '../core/codec.js'].reduce(function (p, src) {
      return p.then(function () { return new Promise(function (ok, bad) { var el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = function () { bad(new Error('The Tracker’s reading code could not be opened.')); }; document.head.appendChild(el); }); });
    }, Promise.resolve());
    return ET_LOAD;
  }
  function trackerState() { return window.ET.fromSaveDoc({ chars: SH.chars, modules: { tracker: SH.tracker || {} } }); }
  function sectionId(job) { return 'craft-' + LOG_JOBS[job].toLowerCase(); }
  function logPages(job) { return (DATA.log && DATA.log[job]) || []; }
  // { total, missing: [recipe ids] } of one character, job and page: applicable (not marked as not applying) and not ticked
  function logCounts(charId, job, page) {
    var st = trackerState(), key = function (id) { return window.ET.key(sectionId(job), id); }, ticks = new Set(), excl = new Set();
    var pg = logPages(job)[page]; if (!pg) return { total: 0, missing: [] };
    pg[1].forEach(function (id) { if (window.ET.isTicked(st, charId, key(id))) ticks.add(id); if (window.ET.isExcluded(st, charId, key(id))) excl.add(id); });
    return { total: E.missing(DATA, new Set(), excl, job, page).length, missing: E.missing(DATA, ticks, excl, job, page) };
  }
  function openLog(o) { // o: { job, page, char } (anything may be null)
    var chars = SH.chars || [];
    SH.view.log = { job: o && o.job != null ? o.job : null, page: o && o.page != null ? o.page : null, char: o && o.char ? o.char : (chars.length === 1 ? chars[0].id : null), asked: false };
    SH.view.list = null; SH.view.combined = false; SH.view.form = false; SH.view.confirm = null; SH.view.bought = null; SH.view.sheet = false; SH.note = '';
  }
  // the Tracker's link: #from=<job 0-7>.<first recipe id of the page>&char=<cN>; read once, then removed. An unknown job or recipe opens the screen unfilled.
  function readHash() {
    var h = location.hash || '';
    if (h.indexOf('#from=') !== 0) return Promise.resolve();
    var m = /^#from=(\d+)\.(\d+)(?:&char=(c[1-8]))?$/.exec(h), o = { job: null, page: null, char: null };
    if (m) {
      var job = +m[1], rid = +m[2], pages = job < 8 ? logPages(job) : [];
      for (var i = 0; i < pages.length; i++) if (pages[i][1].indexOf(rid) >= 0) { o.job = job; o.page = i; break; }
      if (m[3] && (SH.chars || []).some(function (c) { return c.id === m[3]; })) o.char = m[3];
    }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    return loadCore().then(function () { openLog(o); render(); }, function (e) { SH.note = e.message; render(); });
  }
  function renderLog() {
    SH.timed = [];
    var V = SH.view.log, chars = SH.chars || [], job = V.job, pages = job != null ? logPages(job) : [], pg = V.page != null ? pages[V.page] : null;
    var kc = pg && V.char ? logCounts(V.char, job, V.page) : null;
    var band = '<section class="ol-slab lists-band log-band"><div class="ol-sl-id"><p class="ol-kick kick">Crafting log</p><h1>From the crafting log</h1><div class="lh-meta"><p class="state' + (kc && kc.missing.length ? ' log-count' : '') + '">' + (kc && kc.missing.length ? kc.missing.length + ' of ' + kc.total + ' not ticked in the Tracker' : pg ? esc(LOG_JOBS[job] + ': ' + pg[0]) : 'Choose a job and a page') + '</p></div></div><div class="lh-huge"><b>' + (kc ? kc.missing.length : '–') + '</b><small>recipes missing</small></div>' +
      '<div class="ol-sl-ans ol-blocks lists-counts" role="group">' + sbHtml(kc && kc.missing.length ? 'ol-r-idle' : 'ol-r-slab', kc ? kc.missing.length : '–', 'not ticked', { outline: !(kc && kc.missing.length) }) + sbHtml('ol-r-slab', kc ? kc.total : '–', 'on the page', { outline: true }) + '</div></section>';
    var h = '<section class="lists-panel log-screen">' + band + '<div class="panel-b">';
    if (!chars.length) {
      main.innerHTML = '<section class="empty-state lists-empty log-screen"><div class="es-main"><p class="es-text">Set up your characters in the Tracker first: the crafting log is read from what each character has ticked there.</p><p class="es-kick">No characters</p><h2>From the crafting log</h2><div class="es-act">' + lk('Back', 'log-cancel') + '</div></div>' +
        '<div class="es-ledger" aria-hidden="true"><svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" focusable="false"><path class="dl" d="M0 30H320M0 66H320M0 102H320M0 138H320M0 174H320M0 210H320"/><path class="dc" d="M104 40h70l-14 22h-70z"/><path class="dg" d="M134 112h86l-14 22h-86z"/><path class="dm" d="M184 76h74l-14 22h-74z"/></svg></div></section>';
      return;
    }
    h += '<form class="fields" onsubmit="return false">' +
      (V.char ? '<label class="lfield"><span>Character</span><select data-f="logchar">' + chars.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === V.char ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' : '') +
      '<label class="lfield"><span>Job</span><select data-f="logjob"><option value="">Choose a job</option>' + LOG_JOBS.map(function (n, i) { return '<option value="' + i + '"' + (i === job ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>' +
      '<label class="lfield"><span>Page</span><select data-f="logpage"' + (job == null ? ' disabled' : '') + '><option value="">Choose a page</option>' + pages.map(function (x, i) { return '<option value="' + i + '"' + (i === V.page ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join('') + '</select></label></form>';
    if (!pg) h += '<p class="muted empty-line">Choose a job and a page.</p><p class="createbar">' + lk('Back', 'log-cancel') + '</p>';
    else if (!V.char) {
      h += '<h3 class="which-h">For which character?</h3><div class="which">' + chars.map(function (c) { var n = logCounts(c.id, job, V.page).missing.length;
        return '<button type="button" class="which-row" data-act="log-char" data-char="' + esc(c.id) + '"><b>' + esc(c.name) + '</b><span class="sr">: </span><span class="nw"><span class="n">' + n + '</span> <span class="w">not ticked</span></span>' + CHEV + '</button>'; }).join('') + '</div><p class="createbar">' + lk('Back', 'log-cancel') + '</p>';
    } else {
      var k = logCounts(V.char, job, V.page);
      if (!k.missing.length) h += '<p class="log-empty empty-line">Everything on this page is ticked.</p>';
      else h += '<div class="ol-chap-wrap">' + chapHtml({ num: 1, titleHtml: 'Missing recipes', n: k.missing.length, role: 'ol-r-idle', word: 'missing' }) + ledgerHtml(k.missing.map(function (id) { return '<li class="log-row ol-r-idle">' + sbHtml('ol-r-idle', 'Craft', '', { wordOnly: true }) + '<span class="nm">' + esc(itemName(DATA.recipes[id][0])) + '</span></li>'; }).join(''), 'log-items missing') + '</div>';
      h += '<p class="createbar">' + (k.missing.length ? btn('Create', 'log-create', '', 'lbtn-p big') + ' ' : '') + lk('Back', 'log-cancel') + '</p>';
    }
    main.innerHTML = h + '</div></section><p class="muted fine">You type what you have. This app never reads the game.</p>';
  }
  // one list, one wanted item with "Must be crafted by me" and no stored way for each entry, in one change (one Undo)
  function logCreate(charId, job, page, ids) {
    var title = (logPages(job)[page] || ['Crafting log'])[0], name = LOG_JOBS[job] + ': ' + title;
    return function (s) {
      var r = S.newList(s, { name: name, charId: charId, stamp: DATA.stamp }, CTX());
      if (r.error) return r;
      var units = r.entry ? r.entry.units.slice() : [], sec = r.section, i;
      for (i = 0; i < ids.length; i++) {
        var t = S.addTarget(sec, r.id, { item: DATA.recipes[ids[i]][0], recipe: ids[i], qty: 1, make: true }, CTX());
        if (t.error) return t;
        if (t.entry) units = units.concat(t.entry.units);
        sec = t.section;
      }
      return { section: sec, entry: { label: 'Made the list “' + name + '”', units: units }, id: r.id };
    };
  }

  // ------------------------------------------------------------------------------------------------ screens
  function btn(label, act, extra, cls) { return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (extra || '') + '>' + esc(label) + '</button>'; }
  function topButtons(restored) {
    return btn('New list', 'new', '', restored ? 'lbtn-o' : 'lbtn-p') + ' ' + btn('From the crafting log', 'from-log', '', 'lbtn-o');
  }
  // U14: under the ledgers, "From the crafting log" and "Manage lists" as links on the left and the one seal "New list" on the right (a phone: the seal in a fixed bar)
  function homeBar() {
    return '<div class="lh-bar"><span class="lh-links">' + lk('From the crafting log', 'from-log') + lk('Manage lists', 'manage', ' aria-haspopup="dialog" aria-expanded="' + (SH.view.sheet === 'manage' ? 'true' : 'false') + '"') + '</span><div class="lh-acts"><button type="button" class="ol-seal" data-act="new">New list</button></div></div>';
  }
  // S1, S2: one slim status line, fixed at the bottom of the page (above the bottom bar on a phone); what it offers is a text link. It is drawn outside the page's redraw (#lstatus).
  function statusHtml() { return ''; }
  function paintStatus() {
    var h = '', err = false, u = SH.undo[0];
    if (SH.note) {
      err = /^(Not saved on this device|Undo was not done)/.test(SH.note) || SH.note === RECORD_LINE;
      h += '<span class="sent note">' + esc(SH.note) + '</span>';
    }
    if (u) h += '<span class="sent">' + esc(u.label) + '.' + (SH.follow ? ' ' : '') + '</span>' + (SH.follow ? '<span class="sent follow">' + esc(SH.follow.text) + '</span>' : '') + lk('Undo', 'undo', ' data-i="0" aria-label="Undo: ' + esc(u.label) + '"');
    if (SH.rest) h += SH.rest.ways.map(function (w) { return lk('Buy the rest too: ' + (w === 'vendor' ? 'from a merchant' : 'on the market'), 'rest', ' data-by="' + w + '"'); }).join('');
    if (SH.undo.length > 1) {
      h += '<details class="lists-earlier"><summary>Earlier changes (' + (SH.undo.length - 1) + ')</summary><ul>' + SH.undo.slice(1).map(function (e, i) {
        return '<li><span>' + esc(e.label) + '</span> ' + lk('Undo', 'undo', ' data-i="' + (i + 1) + '" aria-label="Undo: ' + esc(e.label) + '"') + '</li>';
      }).join('') + '</ul></details>';
    }
    var wasOpen = statusEl.querySelector('.lists-earlier[open]'), wasFaded = statusEl.classList.contains('faded'), same = h === lastStatus && u === lastUndo;
    lastStatus = h; lastUndo = u;
    statusEl.className = 'lists-status' + (err ? ' err' : '') + (h ? '' : ' empty') + (same && wasFaded ? ' faded' : '');
    statusEl.innerHTML = h;
    if (wasOpen) { var d = statusEl.querySelector('.lists-earlier'); if (d) d.open = true; }
    if (!same) armFade(h && !err);
  }
  // L8: the status line (and its Undo) fades 6 seconds after the last change; it stays while the pointer is on it or the focus is in it, and an error stays until the next change.
  // Undo is still offered in List settings ("Undo last change").
  var FADE_MS = 6000, fadeTimer = 0, lastStatus = '', lastUndo = null;
  function armFade(on) {
    clearTimeout(fadeTimer); statusEl.classList.remove('faded');
    if (!on) return;
    (function wait(ms) {
      fadeTimer = setTimeout(function () {
        var d = statusEl.querySelector('.lists-earlier[open]');
        if (statusEl.matches(':hover') || statusEl.contains(document.activeElement) || d) return wait(1500);
        statusEl.classList.add('faded');
      }, ms);
    })(FADE_MS);
  }
  // the new list is a sheet of the kit (its fields are the purpose fields of a create step); "Create" is its one primary
  function newSheet() {
    var chars = SH.chars || [];
    var body = '<form class="nform" data-form="new" onsubmit="return false"><label class="lfield"><span>List name</span><input type="text" data-f="newname" maxlength="60" autocomplete="off" value="' + esc(draftOf('newname')) + '"></label>' +
      '<label class="lfield"><span>Character</span><select data-f="newchar">' + chars.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('') + '<option value="">No character</option></select></label></form>';
    return sheetHtml('New list', 'settings-sheet', body, lk('Cancel', 'cancel-new') + '<button type="button" class="btn lbtn-p big" data-act="create">Create</button>');
  }
  // "12 of 40 ready": finished, crafted in full, or covered by what is typed (the whole plan, as the rows are)
  function readyCounts(sc, plans) {
    var out = {}, own = {}, keyIdx = {};
    plans = plans || {};
    Object.keys(sc.targets || {}).forEach(function (k) {
      var lid = k.split('.')[0], h = sc.lists[lid]; if (!h) return;
      var owner = S.ownerOf(h), t = sc.targets[k], o = out[lid] || (out[lid] = { ready: 0, total: 0 });
      o.total++;
      if (t.done || (t.make && (t.crafted || 0) >= t.qty)) { o.ready++; return; }
      var plan = plans[owner] || (plans[owner] = planOf(sc, owner)), ln = lineFor(plan, t);
      // R7: the stock the plan gave to THIS list counts (the first list of the character is served first), not the pooled shortage of every list together
      var sh = own[lid] || (own[lid] = sumShares(plan, [lid], null)), kx = keyIdx[owner] || (keyIdx[owner] = new Map(Object.keys(plan.lines).map(function (k) { return [plan.lines[k], k]; }))), x = ln && sh[kx.get(ln)];
      if (ln && !t.make && (x ? x.short === 0 : ln.short === 0)) o.ready++;
    });
    return out;
  }
  // W15: the character choices of a select: every character, then "No character" (the default unless `sel` names one)
  function charOptions(sel) {
    var chars = SH.chars || [], known = !sel || chars.some(function (c) { return c.id === sel; });
    return chars.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + (known ? '' : '<option value="' + esc(sel) + '" selected>' + esc(nameOfChar(sel)) + '</option>') + '<option value=""' + (sel ? '' : ' selected') + '>No character</option>';
  }
  // "Restored list" (spec section 4): wanted items whose list is missing are kept, shown here, planned by nothing until put in a list, or removed
  function orphansHtml(sc) {
    var orph = S.orphans(sc), ids = Object.keys(orph);
    return ids.map(function (id) {
      var keys = orph[id].sort(function (a, b) { return (sc.targets[a].at || 0) - (sc.targets[b].at || 0) || (a < b ? -1 : a > b ? 1 : 0); }), asking = SH.view.confirm === 'orphan:' + id;
      return '<section class="lists-group lists-restored ol-chap-wrap" data-orphan="' + esc(id) + '" aria-label="Restored list">' + chapHtml({ num: 1, titleHtml: 'Restored list', n: keys.length, role: 'ol-r-idle', word: 'wanted' }) + '<div class="rcard">' + sbHtml('ol-r-idle', keys.length, 'wanted', { cls: 'cnt' }) + '<div class="body">' +
        '<p>' + keys.length + ' wanted item' + (keys.length === 1 ? ' has' : 's have') + ' no list, which can happen after a sync with a device on an older version. They are kept, and no plan counts them until they are in a list.</p>' +
        '<ul class="restored-items">' + keys.map(function (k) { var t = sc.targets[k]; return '<li data-key="' + esc(k) + '">' + esc(itemName(t.item)) + ' × ' + t.qty + '</li>'; }).join('') + '</ul>' +
        '<label class="lfld"><span class="lab">Character</span><select data-f="restorechar">' + charOptions('') + '</select></label><p class="acts-row">' + btn('Put these in a new list', 'restore-orphans', '', 'lbtn-p') + '</p>' +
        '<p class="acts-row rm">' + (asking ? '<span class="ask">Remove these ' + keys.length + ' wanted item' + (keys.length === 1 ? '' : 's') + '?</span> ' + btn('Remove', 'remove-orphans', '', 'lbtn-o bad') + ' ' + lk('Keep', 'keep') : '<button type="button" class="lk bad" data-act="ask-remove-orphans">Remove</button>') + '</p></div></div></section>';
    }).join('');
  }
  function dayMonth(t) { var d = new Date(t); return d.getDate() + '\u00a0' + MON[d.getMonth()]; } // F (X14): the day and the month never part at a line end ("made 2 Dec")
  // the empty state of Your lists: a kicker, a display headline, the built sentence, three steps, the actions and a ruled-ledger panel that measures nothing
  function emptyState(lead, kicker, head, steps, acts, nrec) {
    var deco = '<div class="es-ledger" aria-hidden="true"><svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" focusable="false"><path class="dl" d="M0 30H320M0 66H320M0 102H320M0 138H320M0 174H320M0 210H320"/>' +
      '<path class="dc" d="M104 40h70l-14 22h-70z"/><path class="dg" d="M134 112h86l-14 22h-86z"/><path class="dm" d="M184 76h74l-14 22h-74z"/>' +
      '<path class="dk" d="M196 150h26l-10 18h-26zM232 150h26l-10 18h-26zM268 150h26l-10 18h-26z"/></svg>' + (nrec ? '<span class="lab">Your lists</span><span class="cnt-l">' + nrec.toLocaleString('en-US') + ' recipes in the game data</span>' : '') + '</div>';
    return '<section class="empty-state lists-empty"><div class="es-main"><p class="es-text">' + esc(lead) + '</p><p class="es-kick">' + esc(kicker) + '</p><h2>' + esc(head) + '</h2>' +
      (steps ? '<ol class="es-steps">' + steps.map(function (s, i) { return '<li class="es-step"><b class="' + ['r-craft', 'r-gather', 'r-market'][i] + '">' + (i + 1) + '</b><span><strong>' + esc(s[0]) + '</strong>' + esc(s[1]) + '</span></li>'; }).join('') + '</ol>' : '') + '<div class="es-act">' + acts + '</div></div>' + deco + '</section>';
  }
  function renderHome() {
    SH.timed = [];
    var sc = sec(), lists = sc.lists, ids = sortedIds(lists), restored = orphansHtml(sc), sheet = SH.view.sheet === 'new' ? newSheet() : '';
    RAIL = { kind: 'home', lists: ids.length };
    if (!ids.length) {
      if (SH.view.sheet === 'manage') SH.view.sheet = false;
      main.innerHTML = emptyState('No lists yet. Start one, or build one from the crafting-log pages you have not finished.', 'No lists yet', 'Nothing to make yet',
        [['Say what you want to make', 'Add items by name, or start from a crafting-log page.'], ['Type what you have', 'The app never reads the game.'], ['Work down the plan', 'What to get, what to craft, and in which order.']],
        topButtons(!!restored), Object.keys(DATA.recipes || {}).length) + restored + sheet;
      return;
    }
    var plans = {}, ready = readyCounts(sc, plans), ticked = S.combined(sc), tickOwner = ticked.length ? S.ownerOf(lists[ticked[0]]) : null;
    var groups = {}, order = [], nRdy = 0, nGo = 0, nDone = 0, rows = {}, rowsAll = 0;
    ids.forEach(function (id) { var c = lists[id].charId || ''; if (!groups[c]) { groups[c] = []; order.push(c); } groups[c].push(id); });
    order.sort(function (a, b) { return (a === '') - (b === '') || (a < b ? -1 : a > b ? 1 : 0); });
    // a list is done when every wanted item is finished, ready when what is typed covers all of them, going otherwise
    var kind = function (id) { var r = ready[id] || { ready: 0, total: 0 }, keys = targetsOf(sc, id), fin = keys.length > 0 && keys.every(function (k) { return sc.targets[k].done; }); return fin ? 'done' : r.total && r.ready === r.total ? 'ready' : 'going'; };
    ids.forEach(function (id) {
      var k = kind(id), owner = S.ownerOf(lists[id]), plan = plans[owner] || (plans[owner] = planOf(sc, owner));
      if (k === 'done') nDone++; else if (k === 'ready') nRdy++; else nGo++;
      rows[id] = rowsLeft({ plan: plan }, sumShares(plan, [id], null)); rowsAll += rows[id]; // rows left to get on the list: the figure of its To get screen
    });
    var ROLE_L = { ready: ['ol-r-back', 'Ready'], going: ['ol-r-out', 'Going'], done: ['ol-r-slab', 'Done'] };
    var body = order.map(function (c, ci) {
      var who = nameOfChar(c);
      return '<section class="lists-group ol-chap-wrap" aria-label="' + esc(who) + '">' + chapHtml({ num: ci + 1, titleHtml: esc(who), n: groups[c].length, role: 'ol-r-out', word: groups[c].length === 1 ? 'List' : 'Lists', instr: ci === 0 ? 'home' : '' }) +
        '<div class="lists-cards ledger">' + groups[c].map(function (id) {
        var l = lists[id], r = ready[id] || { ready: 0, total: 0 }, nm = l.name || 'Untitled list', lr = ROLE_L[kind(id)], changed = l.data && DATA.stamp && l.data !== DATA.stamp;
        return '<article class="list-card lcard ' + lr[0] + '" data-list="' + esc(id) + '">' + sbHtml(lr[0], lr[1], '', { wordOnly: true, outline: lr[0] === 'ol-r-slab', cls: 'cnt' }) +
          '<div class="mid"><h3><span class="nm lnm">' + esc(nm) + '</span>' + (changed ? '<span class="lstamp r-short">Game data changed</span>' : '') + projectStamp(l) + '</h3><p class="lfacts"><span class="ol-fig">' + r.total + '</span> item' + (r.total === 1 ? '' : 's') + ' wanted, <span class="ol-fig">' + r.ready + '</span> ready' + (l.made ? ' · <span class="lmade">made ' + dayMonth(l.made) + '</span>' : '') + '</p></div>' +
          '<span class="lead" aria-hidden="true"></span><span class="lcv" aria-hidden="true">' + CHEV_DOWN + '</span><span class="lfig"><span class="ol-fig">' + rows[id] + '</span><small>to get</small></span>' +
          '<div class="rt"><button type="button" class="lbtn-r open" data-act="open" title="' + esc(nm) + '" aria-label="Open ' + esc(nm) + '"><span class="ot">Open</span>' + CHEV_M + '</button></div></article>';
      }).join('') + '</div></section>';
    }).join('');
    var nc = order.length, band = '<section class="ol-slab lists-band"><div class="ol-sl-id"><p class="ol-kick kick">Left on every list:</p><h1>Your lists</h1><div class="lh-meta"><p class="state">' + nc + ' character' + (nc === 1 ? '' : 's') + ' · ' + ids.length + ' list' + (ids.length === 1 ? '' : 's') + '</p></div></div><div class="lh-huge"><b>' + rowsAll + '</b><small>rows left to get</small></div>' +
      '<div class="ol-sl-ans ol-blocks lists-counts" role="group" aria-label="' + nRdy + ' ready, ' + nGo + ' going, ' + nDone + ' done.">' + sbHtml(nRdy ? 'ol-r-back' : 'ol-r-slab', nRdy, 'Ready', { outline: !nRdy }) + sbHtml(nGo ? 'ol-r-out' : 'ol-r-slab', nGo, 'Going', { outline: !nGo }) + sbHtml('ol-r-slab', nDone, 'Done', { outline: true }) + '</div></section>';
    // D7: "Combined view", "In combined view" and "Remove list" are in the one "Manage lists" sheet
    if (SH.view.sheet === 'manage') sheet = manageSheet({ sc: sc, order: order, groups: groups, ticked: ticked, tickOwner: tickOwner, ready: ready });
    main.innerHTML = band + body + homeBar() + restored + '<p class="muted fine">You type what you have. This app never reads the game.</p>' + sheet;
  }
  // U14, D7: per character its name, the hint, "Combined view (n)"; per list its name, "In combined view" and "Remove list" with its question
  function manageSheet(o) {
    var lists = o.sc.lists, h = o.order.map(function (c) {
      var owner = c || 'u', who = nameOfChar(c), off = o.tickOwner !== null && o.tickOwner !== owner;
      var mine = o.ticked.filter(function (i) { return S.ownerOf(lists[i]) === owner; }).length, state = off ? 'Each character has its own stock.' : mine === 1 ? 'Tick two or more lists of one character.' : '';
      return '<section class="mg-char" data-owner="' + esc(owner) + '" aria-label="' + esc(who) + '"><h3 class="mg-h">' + esc(who) + '</h3>' + (state ? '<p class="state fine">' + state + '</p>' : '') + rb('Combined view' + (mine ? ' (' + mine + ')' : ''), 'combined', ' data-owner="' + owner + '"', 'lbtn-o') +
        '<ul class="mg-lists">' + o.groups[c].map(function (id) {
          var l = lists[id], nm = l.name || 'Untitled list', r = o.ready[id] || { ready: 0, total: 0 }, asking = SH.view.confirm === 'list:' + id;
          return '<li class="mg-list" data-list="' + esc(id) + '"><span class="mg-nm">' + esc(nm) + '</span><label class="chk tick ltick"><input type="checkbox" data-f="tick"' + (o.ticked.indexOf(id) >= 0 ? ' checked' : '') + (o.tickOwner !== null && o.tickOwner !== owner ? ' disabled' : '') + '><span>In combined view</span></label>' +
            (asking ? '<span class="cfoot"><span class="ask">Remove this list and its ' + r.total + ' wanted item' + (r.total === 1 ? '' : 's') + '?</span> ' + rb('Remove', 'remove-list', '', 'lbtn-o bad') + ' ' + lk('Keep', 'keep') + '</span>' : '<button type="button" class="lk bad" data-act="ask-remove-list" aria-label="Remove list ' + esc(nm) + '">Remove list</button>') + '</li>';
        }).join('') + '</ul></section>';
    }).join('');
    return sheetHtml('Manage lists', 'settings-sheet manage-sheet', h, '<button type="button" class="lbtn-p big" data-act="sheet-close">Done</button>');
  }
  function flagBox(key, flag, label, on) { return '<label class="chk ltick"><input type="checkbox" data-f="flag" data-flag="' + flag + '"' + (on ? ' checked' : '') + '> ' + esc(label) + '</label>'; }
  // a row of Wanted: the amount asked for on the slab, the facts, every crafter's icon, the stepper (desktop) and "Finished"; the rest in the opened row
  // L4: a wanted item the typed stock covers (or crafted in full) is ready, not wanted: it reads "ready" and offers "Mark done" (the engine's own rule, as the list cards count it)
  function wantedCovered(V, t, ln) {
    if (t.done) return false;
    if (t.make) return (t.crafted || 0) >= t.qty;
    var x = ln && V.sums && V.sums[ln.key];
    return !!ln && (x ? x.short === 0 : ln.short === 0);
  }
  // W16: an item planned without crafting says how the plan gets it, in the mock-up's words ("Reduction or a scrip trade, not crafted"); only a way the plan has or the data offers is named
  function notCraftedWords(ln) {
    if (!ln) return 'Not crafted';
    if (ln.by === 'gather' && !ln.node && reduceOf(ln.item).length) return 'Reduction' + (offersFor(ln.item, 'normal').trade.length ? ' or a scrip trade' : '') + ', not crafted';
    if (ln.by === 'gather') return 'Gathered, not crafted';
    if (ln.by === 'vendor') return 'Bought from a merchant, not crafted';
    if (ln.by === 'trade') return 'Traded for, not crafted';
    if (ln.by === 'market') return 'Bought on the market, not crafted';
    return 'Not crafted';
  }
  function renderRow(V, listId, h, key) {
    var sc = V.sc, plan = V.plan, t = sc.targets[key], owner = S.ownerOf(h), ln = t.done ? null : lineFor(plan, t), q = qualityOf(t, ln);
    var have = sc.have[owner + '.' + t.item], typed = (have && have[q]) || 0, name = itemName(t.item), recs = recipesOf(t.item), rk = 'w|' + key;
    var need = ln ? (ln.part === 'make' ? ln.need : ln.short) : 0, steps = h.steps || {}, stepIds = stepIdsOf(h), shown = ln && !(t.make && ln.part !== 'make');
    var stepName = stepIds.length ? (steps[t.step] || steps[stepIds[0]] || {}).name : '', ready = wantedCovered(V, t, ln), picker = !t.make && !t.coll && !t.done && recs.length > 1;
    var rid = t.make || t.coll ? recipeOfTarget(t) : recipeStored(V, owner, t.item) || recs[0] || 0, rr = rid && DATA.recipes[rid], mp = t.make && rr ? { crafted: Math.min(t.crafted || 0, t.qty), qty: t.qty } : null; // a must-craft item with no usable recipe cannot be crafted: it keeps the have box with the plan's need
    // U5, U13: "{Job} {level} · N recipes · Mark done" (the link only when ready); the quality words ("High quality", "Collectable", "Must craft") and the step name stay as words; no way pill and no stamp beside the name
    var gone = !DATA.items[t.item] || (t.make && !recs.length);
    var l2 = [rr ? jobFacts(JOBS[rr[2]], rr[3]) : notCraftedWords(ln), t.coll ? '<span class="fq">Collectable</span>' : t.hq ? '<span class="fq">High quality</span>' : '', t.make ? '<span class="fq">Must craft</span>' : '', gone ? '<span class="fq gone">no longer in the game data</span>' : '', mp ? '<span class="cr">' + mp.crafted + ' of ' + mp.qty + ' crafted</span>' : '', stepName ? '<span class="stepn">' + esc(stepName) + '</span>' : ''].filter(Boolean).join(' · ');
    var link = (picker ? recipeLink(t.item, rk) : '') + (ready && !t.done ? (picker ? '<span class="lsep"> · </span>' : '') + flink('Mark done', 'done') : '');
    return rowHtml({ cls: 'wanted-row' + (t.done ? ' done' : '') + (ready && !t.done ? ' wready' : ''), attrs: ' data-key="' + esc(key) + '" data-item="' + t.item + '" data-q="' + q + '" data-owner="' + esc(owner) + '"', role: t.done || ready ? 'ol-r-slab' : 'ol-r-out', rk: rk, word: t.done ? 'Done' : ready ? 'Ready' : 'To do',
      name: name, upd: updTag('w|' + key), l2: l2, link: link, done: t.done, outline: false, st: t.done ? 'done' : '', p: !t.done && t.make && t.crafted > 0 && t.qty > 0 ? t.crafted / t.qty : null,
      mid: t.done ? '' : mp ? progHtml(mp) : haveGroup(name, typed, q, ln ? ((V.sums && V.sums[ln.key]) || (V.sumsAll || (V.sumsAll = sumShares(plan, V.ids, null)))[ln.key] || ln).need : t.qty), // R2-13: this list's own share, the figure its To get row shows (not the owner-wide line)
      drawer: function () {
        var left = '';
        if (shown) left += reasonOf(V, ln, null);
        else if (t.make && !ln && !t.done && DATA.recipes[recipeOfTarget(t)]) { var orr = DATA.recipes[recipeOfTarget(t)]; left += '<p class="why own-state">' + withJobIcon('Crafted by ' + (JOBS[orr[2]] || 'a crafter') + ', level ' + orr[3] + '.') + '</p>'; } // W15: the row's own recipe and job
        var crafts = rid ? crafterBlock({ item: t.item, part: t.make ? 'make' : t.coll ? 'coll' : 'normal', recipe: rid }) : '';
        left += crafts;
        // a must-craft row shows its crafted bar in the place of the have box, so its typed stock is edited here, in the fold
        var ed = '<div class="w-edit">' + (mp && !t.done ? '<div class="lfld hv-fold"><span class="lab">Have</span>' + stepperHtml(name, typed, q) + '</div>' : '') + '<label class="lfld amt"><span class="lab">Amount</span><input type="number" inputmode="numeric" min="1" max="99999" data-f="qty" value="' + t.qty + '"></label><span class="ticks">';
        if (canHq(t.item) || t.hq) ed += flagBox(key, 'hq', 'High quality', t.hq);
        if (canColl(t.item) || t.coll) ed += flagBox(key, 'coll', 'Collectable', t.coll);
        if (recs.length || t.make) ed += flagBox(key, 'make', 'Must be crafted by me', t.make);
        ed += '</span>';
        if (stepIds.length) ed += '<label class="lfld"><span class="lab">Step</span><select data-f="step"><option value="">' + esc(steps[stepIds[0]].name) + ' (first)</option>' + stepIds.slice(1).map(function (s) {
          return '<option value="' + esc(s) + '"' + (t.step === s ? ' selected' : '') + '>' + esc(steps[s].name) + '</option>'; }).join('') + '</select></label>';
        ed += '</div>';
        // the fold holds "Get it by", "Bought it" / "Earned it", the amount, quality and step, "Mark done" (when not ready) / "Not done", the order of ways, "Copy name" and "Remove"
        var btns = t.done ? rb('Not done', 'done', '', 'lbtn-o') : (isCurrency(t.item) ? rb('Earned it', 'ask-bought', ' data-mode="earned"', 'lbtn-o') : rb('Bought it', 'ask-bought', '', 'lbtn-o')) + rb('Mark done', 'done', '', 'lbtn-o'); // R5: also here when the row is ready (the link on the row stays)
        var foldC = (shown && !isCrafted(ln) ? wayBlock(V, ln) : '') + ed + (SH.view.bought === key && !t.done ? boughtBox(V, key, need, q) : '') +
          wayActs(V, shown ? ln : null, btns, SH.view.confirm === key ? '<span class="ask">Remove this wanted item?</span> ' + rb('Remove', 'remove', '', 'lbtn-o bad') + ' ' + lk('Keep', 'keep') : '<button type="button" class="lk bad" data-act="ask-remove">Remove</button>');
        if (picker) { foldC = left + (NARROW.matches && !t.done && !mp ? stepperBlock(name, typed, q, '') : '') + foldC; left = ''; } // V20, E1 (W17): a row with the recipe picker shows the picker and its note alone; the rest, a phone's minus and plus too, is in the fold
        else if (NARROW.matches && crafts) { foldC = crafts + foldC; left = left.replace(crafts, ''); } // R2: a phone's crafters are in the fold
        var fd = itemFold('m|' + key, foldC), inTop = picker && !NARROW.matches;
        return drawerHtml({ top: picker ? recipePick(V, owner, t.item, rk, inTop ? fd.link : '') : '', linkInTop: inTop, left: left, right: '', mid: t.done || mp || picker ? '' : stepperBlock(name, typed, q, ''), fold: fd });
      } });
  }
  // a search result is a row whose whole face is the add action: the item's name, the ways it can be had, and what it is
  function hitHtml(id, name) {
    var pj = projectOf(id);
    if (pj) return '<button type="button" class="hit ol-r-seal" data-act="add-project" data-item="' + id + '" aria-label="Make a list for ' + esc(name) + '"><span class="ol-sb ol-r-seal cnt"><b>+</b><i>list</i></span><span class="opener"><span class="l1"><span class="nm">' + esc(name) + '</span> <span class="lstamp plain proj">' + projectWord(pj) + '</span></span><span class="l2">Free Company workshop project. Makes a new list with one step for each phase.</span></span></button>';
    var recs = recipesOf(id), g = DATA.gather && DATA.gather[id], r0 = recs[0] && DATA.recipes[recs[0]], off = offersFor(id, 'normal'), st = '';
    if (recs.length) st += '<span class="role role-craft">Craft</span> ';
    if (g) st += '<span class="role role-gather">Gather</span> ';
    if (off.gil.length) st += '<span class="role role-merchant">Merchant</span> ';
    else if (off.trade.length) st += '<span class="role role-merchant">Trade</span> ';
    var info = r0 ? 'Crafted by ' + (JOBS[r0[2]] || 'a crafter') + ', level ' + r0[3] + '.' : g ? 'Gathered by ' + (GATHER_JOBS[g[0]] || 'a gatherer') + ', level ' + g[1] + '.' : '';
    return '<button type="button" class="hit ol-r-seal" data-act="add" data-item="' + id + '" aria-label="Add ' + esc(name) + '"><span class="ol-sb ol-r-seal cnt"><b>+</b><i>add</i></span><span class="opener"><span class="l1"><span class="nm">' + esc(name) + '</span> ' + st + '</span><span class="l2">' + withJobIcon(esc(info)) + '</span></span></button>';
  }
  function hitsHtml() {
    var res = search(SH.view.search);
    if (SH.view.search.trim().length < 2) return '';
    return '<div class="hits ledger">' + (res.length ? res.map(function (n) { return hitHtml(n[0], n[1]); }).join('') : '<p class="muted empty-line">No item matches.</p>') + '</div>';
  }
  // U1, U15: the add box is in the page header's tool slot (index.html), shown while a list is open (not on Your lists, the log or the combined view); it is outside the page's redraw,
  // so what is typed survives it. Enter, or "Add", adds the first match once; the box clears and keeps the cursor
  var addEl = document.getElementById('addbar'), addQ = document.getElementById('addq'), addN = document.getElementById('addn');
  function paintAdd() {
    var on = !SH.problem && !SH.view.log && !SH.view.combined && !!SH.view.list && !!sec().lists[SH.view.list];
    addEl.hidden = !on;
    if (addQ.value !== SH.view.search) addQ.value = SH.view.search;
    if (addN.value !== SH.view.addqty) addN.value = SH.view.addqty;
  }
  // R9a: the amount is judged first (the store's own rule: 1 to 99,999, a fraction rounded down); a wrong amount is said and the typed name stays. The name is cleared only once the item is added,
  // and a second Enter while the first add is on its way adds nothing.
  function addAmountOk(v) { var n = v === '' || v == null ? null : Number(v); n = n !== null && isFinite(n) ? Math.floor(n) : null; return n !== null && n >= 1 && n <= 99999; }
  function addFirst() {
    var q = SH.view.search, listId = SH.view.list; if (!listId || q.trim().length < 2 || SH.adding) return;
    var res = search(q); if (!res.length) return;
    var item = res[0][0]; if (projectOf(item)) return; // a workshop project makes a list: only a click does that
    var qty = addN.value || '1', rid = recipesOf(item)[0] || 0;
    if (!addAmountOk(qty)) { SH.note = 'The amount can be 1 to 99,999.'; paintStatus(); return; }
    SH.adding = true;
    act(function (s) { return labeled(S.addTarget(s, listId, { item: item, recipe: rid, qty: qty }, CTX()), 'Added ' + itemName(item)); }, { after: function () { SH.view.search = ''; } }).then(function () { SH.adding = false; }, function () { SH.adding = false; });
  }
  function wantedTab(V, id, h, keys) {
    var shown = keys.filter(function (k) { var t = V.sc.targets[k]; return !(SH.view.hide && (t.done || wantedCovered(V, t, t.done ? null : lineFor(V.plan, t)))); }), left = keys.filter(function (k) { return !V.sc.targets[k].done; }).length, lim = capOf('wanted');
    var todo = shown.filter(function (k) { var t = V.sc.targets[k]; return !t.done && !wantedCovered(V, t, lineFor(V.plan, t)); }).length; // U13: the chapter block counts what is still to do
    return '<section class="lists-panel tab-wanted">' +
      (shown.length ? '<div class="ol-chap-wrap">' + chapHtml({ num: 1, titleHtml: 'Wanted', n: todo, role: todo ? 'ol-r-out' : 'ol-r-slab', word: 'To do', outline: !todo, instr: 'wanted' }) + ledgerHtml(shown.slice(0, lim).map(function (k) { return renderRow(V, id, h, k); }).join(''), 'wanted') + moreHtml('wanted', Math.min(lim, shown.length), shown.length) + '</div>' : '<p class="muted empty-line"><span class="ring" aria-hidden="true"></span>' + (keys.length ? 'Everything here is done or ready.' : 'Add the first item.') + '</p>') +
      '<p class="muted fine">You type what you have. This app never reads the game. Clearing an amount keeps the old amount; only Remove removes.</p></section>';
  }
  function renderList() {
    var sc = sec(), id = SH.view.list, h = sc.lists[id];
    if (!h) { SH.view.list = null; return renderHome(); }
    var owner = S.ownerOf(h), V = buildV([id], owner), keys = targetsOf(sc, id), sids = stepIdsOf(h), steps = h.steps || {};
    if (SH.view.step !== null && !steps[SH.view.step]) SH.view.step = null;
    var sums = V.sums = sumShares(V.plan, V.ids, SH.view.step), tab = SH.view.tab; wantPrices(V, sums);
    var rl = rowsLeft(V, sums);
    RAIL = { kind: 'list', get: rl, craft: craftRowsLeft(V, sums), wanted: keys.length }; // the rail counts rows, as drawn; the unit totals are on the step tabs and in List settings
    var huge = tab === 'craft' ? [craftRowsLeft(V, sums), 'crafts left'] : tab === 'get' ? [rl, 'rows left to get'] : [keys.length, keys.length === 1 ? 'item wanted' : 'items wanted'];
    V.noticeShown = !!patchNotice(h, id, sc); // the patch notice and the timed line are not both shown (P3b and P3c each hold one extra band above the rows)
    var out = '<div class="hits-box">' + hitsHtml() + '</div>' + headHtml(V, { h: h, tab: tab, keys: keys, huge: huge }) + noticeHtml(h, id, sc) + (tab === 'wanted' ? '' : stepsHtml(V, h, id));
    if (tab === 'get') out += '<section class="lists-panel tab-get">' + getTab(V, sums) + '</section>';
    else if (tab === 'craft') out += '<section class="lists-panel tab-craft">' + craftTab(V, sums) + '</section>';
    else out += wantedTab(V, id, h, keys);
    main.innerHTML = out + sheetFor(V, h, id);
  }
  // the combined view: the ticked lists of one character, each row the sum of their shares (spec section 7)
  function renderCombined() {
    var sc = sec(), owner = SH.view.combinedOwner, ids = S.combined(sc).filter(function (i) { return S.ownerOf(sc.lists[i]) === owner; });
    if (ids.length < 2) { RAIL = { kind: 'home' }; main.innerHTML = '<p class="muted empty-line lists-empty"><span class="ring" aria-hidden="true"></span>Tick two or more lists of one character.</p><p class="muted fine">Each character has its own stock.</p>'; return; }
    var V = buildV(ids, owner), sums = (V.combined = true, V.sums = sumShares(V.plan, ids, null)), wp = wantPrices(V, sums), tab = SH.view.tab === 'craft' ? 'craft' : 'get';
    RAIL = { kind: 'combined', get: rowsLeft(V, sums), craft: craftRowsLeft(V, sums) };
    main.innerHTML = headHtml(V, { combined: true, tab: tab, huge: tab === 'craft' ? [craftRowsLeft(V, sums), 'crafts left'] : [rowsLeft(V, sums), 'rows left to get'] }) + '<section class="lists-panel tab-' + tab + '">' + (tab === 'craft' ? craftTab(V, sums) : getTab(V, sums)) + '</section>' + sheetFor(V, null, null);
  }
  // an open sheet survives the redraw after a save: it is kept in SH.view.sheet, and the field in use, its caret and the sheet's scroll are put back
  function rowIdOf(el) { var li = el.closest('li[data-lk], li[data-key]'); return li ? (li.getAttribute('data-lk') ? 'lk|' + li.getAttribute('data-lk') : 'key|' + li.getAttribute('data-key')) : ''; }
  function fieldKeep() {
    var ae = document.activeElement;
    if (!ae || ae === document.body || !main.contains(ae) || ae.closest('.lsheet') || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return null;
    var txt = ae.tagName !== 'SELECT' && /^(text|search|number|tel|)$/.test(ae.type || '');
    return { f: ae.getAttribute('data-f'), row: rowIdOf(ae), q: ae.getAttribute('data-q'), val: ae.value, txt: txt, at: txt ? ae.selectionStart : null, end: txt ? ae.selectionEnd : null, sv: ae.__sv };
  }
  function viewSig() { return [SH.view.log ? 'log' : '', SH.view.combined ? 'c' : '', SH.view.list || '', SH.view.tab, SH.view.step || '', SH.view.sheet || ''].join('|'); }
  var LASTSIG = null;
  function fieldBack(k) {
    if (!k || !k.f) return;
    var cand = [].filter.call(main.querySelectorAll('[data-f="' + k.f + '"]'), function (e) { return !e.closest('.lsheet') && rowIdOf(e) === k.row && (e.getAttribute('data-q') || null) === (k.q || null); })[0];
    if (!cand || cand.disabled) return;
    if (k.txt && cand.value !== k.val) cand.value = k.val; // what was typed and not yet saved
    if (k.f === 'have') cand.__sv = k.sv === k.val ? cand.value : cand.__sv;
    cand.focus({ preventScroll: true });
    if (k.txt && k.at != null) { try { cand.setSelectionRange(k.at, k.end); } catch (e) { /* a number box has no caret to set */ } }
  }
  function render() {
    var fk = fieldKeep(), sy = window.pageYOffset || 0, sig0 = LASTSIG;
    var ae = document.activeElement, keep = null, sh = main.querySelector('.lsheet'), onRow = ae && ae.getAttribute && ae.getAttribute('data-act') === 'row' && main.contains(ae) ? ae.getAttribute('data-rk') : null; // P9: the focus stays on an opened row's opener across a redraw
    if (sh && ae && sh.contains(ae)) keep = { f: ae.getAttribute('data-f'), act: ae.getAttribute('data-act'), way: ae.getAttribute('data-way'), at: ae.selectionStart, end: ae.selectionEnd, val: ae.value };
    var top = sh ? sh.scrollTop : 0, wasSheet = sh ? SH.view.sheet : null;
    paintStatus();
    if (SH.problem) { addEl.hidden = true; SH.timed = []; SH.watch = []; RAIL = { kind: 'home' }; tabsEl.innerHTML = railHtml(); tabsEl.parentNode.classList.add('solo'); main.innerHTML = '<div class="lists-note"><b>The save cannot be used here.</b> ' + esc(SH.problem) + ' Nothing has been written over it.' + (SH.note ? ' ' + esc(SH.note) : '') + '</div>'; return; }
    if (!SH.view.sheet) SH.drafts = {}; // no sheet open, nothing kept
    PR.want = []; PR.dirty = false;
    RAIL = { kind: 'home' };
    if (SH.view.log) renderLog();
    else {
      if (SH.view.combined) renderCombined(); else if (SH.view.list) renderList(); else renderHome();
      loadPrices(false); // the one automatic attempt of this place (the service's own 15-minute gate decides)
    }
    paintAdd();
    watchBuild(); // the alarm's watch set, once per redraw (the tick only reads it)
    tabsEl.innerHTML = railHtml();
    tabsEl.parentNode.classList.toggle('solo', tabsEl.querySelectorAll('.ltab').length < 2); // finding 17: one entry is no bar and no rail
    var ns = main.querySelector('.lsheet');
    if (ns) {
      if (wasSheet === SH.view.sheet) ns.scrollTop = top;
      var t = null;
      if (keep && wasSheet === SH.view.sheet) {
        if (keep.f) t = ns.querySelector('[data-f="' + keep.f + '"]'); else if (keep.act) t = ns.querySelector('[data-act="' + keep.act + '"]' + (keep.way ? '[data-way="' + keep.way + '"]' : ''));
        if (t && t.disabled) t = null;
      }
      if (!t && !keep && wasSheet !== SH.view.sheet) t = ns.querySelector('.lx');
      if (t) { t.focus(); if (keep && t.getAttribute('data-f') && keep.at != null && t.setSelectionRange && t.type === 'text') { try { t.setSelectionRange(keep.at, keep.end); } catch (e) { /* not a text field */ } } }
    }
    fieldBack(fk);
    if (onRow && !fk) { var back = [].filter.call(main.querySelectorAll('[data-act=row]'), function (o) { return o.getAttribute('data-rk') === onRow; })[0]; if (back) back.focus({ preventScroll: true }); }
    var sig1 = viewSig(); LASTSIG = sig1;
    if (sig0 === sig1 && sy > 0 && Math.abs((window.pageYOffset || 0) - sy) > 0.5) window.scrollTo(0, sy);
    if (!SH.problem) saveUi();
    if (!SH.fitting) { SH.fitting = true; try { fitSources(); } finally { SH.fitting = false; } fitPos(); } // one decision after the other, made once the redraws of the first are done (a nested redraw does not decide)
    // R3: a craft row of a master-book recipe needs the Tracker's reader; it is loaded once, then the page is drawn again with the warnings
    if (NEED_CORE && !CORE_TRIED) { NEED_CORE = false; CORE_TRIED = true; loadCore().then(function () { render(); }, function () { /* no warning without the reader */ }); }
  }

  // ------------------------------------------------------------------------------------------------ events
  var CTX = function () { return { now: Date.now() }; };
  function rowOf(el) { var li = el.closest('[data-key]'); if (!li) return null; var key = li.getAttribute('data-key'), i = key.indexOf('.'); return { key: key, list: key.slice(0, i), tid: key.slice(i + 1), item: +li.getAttribute('data-item'), q: li.getAttribute('data-q'), el: li }; }
  // a row of any tab: its item, the stock quality, the character and (on a plan row) the line
  function ctxOf(el) {
    var li = el.closest('.wanted-row, .line-row, .left-row'); if (!li) return null;
    return { el: li, item: +li.getAttribute('data-item'), q: li.getAttribute('data-q'), owner: li.getAttribute('data-owner'), lk: li.getAttribute('data-lk'), key: li.getAttribute('data-key') };
  }
  function vendorQualities(item, q) { var tr = (DATA.trades && DATA.trades[item]) || []; return tr.some(function (o) { return o[1].length === 1 && o[1][0][0] === 1 && (o[2] ? 'hq' : 'nq') === (q === 'hq' ? 'hq' : 'nq'); }); }
  // how much of a must-craft item's output goes to which wanted items: list order, then step order (the engine's record)
  // W14: only the wanted items of the line's own recipe count (a product can have several recipes, and each has its own line).
  // W15: and only those the made quality satisfies: collectable output credits collectable items; high-quality output credits high-quality items, then ordinary ones;
  // ordinary output credits ordinary items only. Inside each group: list order, then step order; what is left of the output stays in stock.
  function creditsFor(sc, owner, item, recipe, made, quality) {
    var out = {}, left = made, groups = quality === 'coll' ? [['coll']] : quality === 'hq' ? [['hq'], ['nq']] : [['nq']];
    groups.forEach(function (want) {
      ownerListIds(sc, owner).forEach(function (lid) {
        var steps = sc.lists[lid].steps || {}, sids = stepIdsOf(sc.lists[lid]);
        var keys = targetsOf(sc, lid).filter(function (k) { var t = sc.targets[k]; return t.item === item && t.make && !t.done && recipeOfTarget(t) === recipe && want.indexOf(askedQuality(t)) >= 0; });
        var idx = function (k) { var i = sids.indexOf(sc.targets[k].step); return steps && i > 0 ? i : 0; };
        keys.sort(function (a, b) { return idx(a) - idx(b); });
        keys.forEach(function (k) { var t = sc.targets[k], c = Math.min(left, t.qty - (t.crafted || 0)); if (c > 0) { out[k] = c; left -= c; } });
      });
    });
    return out;
  }
  function makeKeysOf(sc, owner, item, recipe) {
    var out = [];
    ownerListIds(sc, owner).forEach(function (lid) { targetsOf(sc, lid).forEach(function (k) { var t = sc.targets[k]; if (t.item === item && t.make && !t.done && recipeOfTarget(t) === recipe) out.push(k); }); });
    return out;
  }
  function openList(id) { SH.view.row = null; SH.view.notice = false; SH.view.noticeAll = false; SH.view.more = null; SH.view.list = id; SH.view.combined = false; SH.view.search = ''; SH.view.confirm = null; SH.view.bought = null; SH.view.step = null; SH.view.sheet = false; SH.note = ''; }
  // one rapid double activation of a create form makes one thing: the pending flag is cleared when the write settles
  function once(p) { if (SH.forming) return; SH.forming = true; var done = function () { SH.forming = false; }; p.then(done, done); }
  function onClick(ev) {
    var b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-act'), r = rowOf(b), c = ctxOf(b), listId = SH.view.list, card = b.closest('[data-list]');
    switch (a) {
      case 'from-log': SH.view.row = null; loadCore().then(function () { openLog(null); render(); }, function (e) { SH.note = e.message; render(); }); break;
      case 'log-cancel': SH.view.log = null; render(); break;
      case 'log-char': SH.view.log.char = b.getAttribute('data-char'); render(); break;
      case 'log-create': {
        if (SH.forming) break; // review R4-1: checked before the edit is queued, as the other create actions do
        var LV = SH.view.log, ids = logCounts(LV.char, LV.job, LV.page).missing, lch = LV.char;
        once(act(logCreate(lch, LV.job, LV.page, ids), { after: function (x) { SH.view.log = null; if (x.id) openList(x.id); SH.view.tab = 'craft'; } }));
        break;
      }
      case 'manage': SH.view.sheet = 'manage'; SH.view.confirm = null; render(); break;
      case 'new': SH.view.form = true; SH.view.sheet = 'new'; render(); var nm = main.querySelector('[data-f=newname]'); if (nm) nm.focus(); break;
      case 'cancel-new': SH.view.form = false; SH.view.sheet = false; render(); refocusOpener(); break;
      case 'create': {
        var form = main.querySelector('[data-form=new]'), name = form.querySelector('[data-f=newname]').value, ch = form.querySelector('[data-f=newchar]').value || null;
        if (SH.forming) break;
        once(act(function (s) { var x = S.newList(s, { name: name, charId: ch, stamp: DATA.stamp }, CTX()); return x; }, { after: function (x) { SH.view.form = false; SH.view.sheet = false; if (x.id) openList(x.id); SH.view.tab = 'wanted'; } }));
        break;
      }
      case 'open': openList(card.getAttribute('data-list')); SH.view.tab = 'get'; render(); break;
      case 'back': SH.view.row = null; SH.view.more = null; SH.view.log = null; SH.view.sheet = false; SH.view.list = null; SH.view.combined = false; SH.view.confirm = null; SH.view.bought = null; render(); break;
      case 'combined': SH.view.row = null; SH.view.combined = true; SH.view.list = null; SH.view.combinedOwner = b.getAttribute('data-owner'); SH.view.tab = 'get'; SH.view.confirm = null; SH.view.bought = null; SH.view.sheet = false; SH.note = ''; render(); break;
      case 'tab': SH.view.tab = b.getAttribute('data-tab'); SH.view.row = null; SH.view.confirm = null; SH.view.bought = null; render(); break;
      case 'step': SH.view.step = b.getAttribute('data-step') || null; SH.view.confirm = null; render(); break;
      case 'sec': { toggleSec(b.getAttribute('data-sec')); render(); break; }
      case 'hide': { var hv = !SH.view.hide; SH.view.hide = hv; render(); act(function (s) { return prefEdit(s, 'hideDone', hv); }); break; }
      case 'prices': loadPrices(true); break;
      case 'noted': { var nid = SH.view.list; act(function (s) { return setListStamp(s, nid); }); break; }
      case 'settings': SH.view.sheet = 'settings'; render(); break;
      case 'prices-sheet': SH.view.sheet = 'prices'; render(); break;
      case 'sheet': SH.view.sheet = SH.view.sheet === 'order' ? false : 'order'; render(); if (!SH.view.sheet) refocusOpener(b); break;
      case 'sheet-close': SH.view.sheet = false; SH.view.form = false; render(); refocusOpener(b); break;
      case 'row': {
        var rk = b.getAttribute('data-rk'); SH.view.row = SH.view.row === rk ? null : rk; SH.view.bought = null; SH.view.confirm = null; render();
        [].some.call(main.querySelectorAll('[data-act=row]'), function (o) { if (o.getAttribute('data-rk') === rk) { o.focus(); return true; } return false; });
        break;
      }
      case 'recipes': { var rrk = b.getAttribute('data-rk'); SH.view.row = rrk; SH.view.bought = null; SH.view.confirm = null; render(); var pk2 = main.querySelector('.lm-pick[data-rk="' + rrk + '"] input:checked'); if (pk2) pk2.focus(); break; }
      case 'goto': gotoRow(b.getAttribute('data-view'), b.getAttribute('data-to')); break;
      case 'uses': { var uk = b.getAttribute('data-k'); SH.view.uses[uk] = !SH.view.uses[uk]; render(); break; }
      case 'pos': { var pk = b.getAttribute('data-k'); SH.view.pos[pk] = !posOn(pk, null); render(); break; }
      case 'srcmore': { var mk = b.getAttribute('data-k'); SH.view.srcAll[mk] = true; render(); break; }
      case 'spots': { var sk = b.getAttribute('data-k'); SH.view.spots[sk] = !SH.view.spots[sk]; render(); break; }
      case 'offers': { var ok2 = b.getAttribute('data-k'); SH.view.offers[ok2] = !SH.view.offers[ok2]; render(); break; }
      case 'edit': { var ek = b.getAttribute('data-k'); SH.view.edit[ek] = !SH.view.edit[ek]; render(); break; }
      case 'order-open': SH.view.sheet = 'order'; render(); break;
      case 'copy': { var cn = itemName(c.item); copyText(cn).then(function (ok) { SH.note = ok ? 'Copied ' + cn + '.' : 'Could not copy: this browser refused. The name is ' + cn + '.'; paintStatus(); }); break; }
      case 'hq-all': { var hqo = orderOwner(); act(hqAllEdit(hqo)); break; }
      case 'notice': SH.view.notice = !SH.view.notice; render(); break;
      case 'notice-all': SH.view.noticeAll = true; render(); break;
      case 'ask-remove-list': SH.view.confirm = 'list:' + card.getAttribute('data-list'); render(); break;
      case 'keep': SH.view.confirm = null; SH.view.more = null; render(); break;
      case 'ask-remove-orphans': SH.view.confirm = 'orphan:' + b.closest('[data-orphan]').getAttribute('data-orphan'); render(); break;
      case 'remove-orphans': { var oid = b.closest('[data-orphan]').getAttribute('data-orphan'); SH.view.confirm = null; act(function (s) { return S.removeOrphans(s, oid); }, { after: noUndo }); break; }
      case 'restore-orphans': { var rid2 = b.closest('[data-orphan]').getAttribute('data-orphan'); var rch = b.closest('[data-orphan]').querySelector('[data-f=restorechar]'), rchar = rch && rch.value ? rch.value : null; if (SH.forming) break; once(act(function (s) { return S.restoreList(s, rid2, CTX(), rchar); }, { after: noUndo })); break; }
      case 'remove-list': { var lid = card.getAttribute('data-list'); SH.view.confirm = null; SH.view.more = null; act(function (s) { return S.removeList(s, lid); }); break; }
      case 'add-project': {
        var pitem = +b.getAttribute('data-item'), pj = projectOf(pitem), pch = (sec().lists[listId] || {}).charId || null;
        if (!pj || SH.forming) break;
        once(act(function (s) { return S.fromProject(s, { name: itemName(pitem), charId: pch, stamp: DATA.stamp, project: pj }, CTX()); }, { after: function (x) { if (x.id) { openList(x.id); SH.view.tab = 'get'; } } }));
        break;
      }
      case 'showall': SH.view.all[uiKey() + '|' + b.getAttribute('data-sec')] = true; render(); break;
      case 'add': {
        if (SH.adding) break;
        var qty = addN.value || '1', item = +b.getAttribute('data-item'), rid = recipesOf(item)[0] || 0;
        SH.adding = true;
        act(function (s) { return labeled(S.addTarget(s, listId, { item: item, recipe: rid, qty: qty }, CTX()), 'Added ' + itemName(item)); }, { after: function () { SH.view.search = ''; } }).then(function () { SH.adding = false; }, function () { SH.adding = false; });
        break;
      }
      case 'addstep': { if (SH.forming) break; var sn = main.querySelector('[data-f=stepname]').value, dk = draftKey('stepname'); once(act(function (s) { return S.addStep(s, listId, sn, CTX()); }, { after: function () { delete SH.drafts[dk]; } })); break; }
      case 'done': { var t = sec().targets[r.key]; act(function (s) { return labeled(S.setDone(s, r.list, r.tid, !(t && t.done)), (t && t.done ? 'Marked not done: ' : 'Marked done: ') + itemName(r.item)); }); break; }
      case 'ask-remove': SH.view.confirm = r.key; render(); break;
      case 'remove': SH.view.confirm = null; act(function (s) { return labeled(S.removeTarget(s, r.list, r.tid), 'Removed ' + itemName(r.item)); }); break;
      case 'minus': case 'plus': act(function (s) { return labeled(S.adjustHave(s, c.owner, c.item, c.q, a === 'plus' ? 1 : -1), 'Changed what you have of ' + itemName(c.item)); }, { item: c.item, rebase: true }); break;
      case 'haveall': {
        // idempotent: the target is the stock shown now plus the shortfall drawn; a second click while the first is queued only asks for the same target
        var n = +b.getAttribute('data-n') || 0, hv0 = sec().have[c.owner + '.' + c.item], target = ((hv0 && hv0[c.q]) || 0) + n;
        act(function (s) { var hv = s.have && s.have[c.owner + '.' + c.item], cur = (hv && hv[c.q]) || 0; return labeled(S.setHave(s, c.owner, c.item, c.q, Math.max(cur, target)), 'Had all of ' + itemName(c.item)); }, { item: c.item, rebase: true });
        break;
      }
      case 'setway': { var by = b.getAttribute('data-by'); act(function (s) { return labeled(S.setWay(s, c.owner, c.item, { by: by, offer: null }), 'Chose how to get ' + itemName(c.item)); }); break; }
      case 'ask-bought': SH.view.bought = c.lk ? 'L|' + c.lk : c.key; SH.view.mode = b.getAttribute('data-mode') || 'bought'; render(); var bn = main.querySelector('[data-f=boughtn]'); if (bn) { bn.focus(); bn.select(); } break;
      case 'cancel-bought': SH.view.bought = null; render(); break;
      case 'bought': {
        var units = c.el.querySelector('[data-f=boughtn]').value, other = SH.view.mode === 'other', earned = SH.view.mode === 'earned', owner = c.owner, makeKeys;
        if (c.lk) makeKeys = c.lk.split('|')[1] === 'make' ? makeKeysOf(sec(), owner, c.item, +c.lk.split('|')[2]) : [];
        else { var t2 = sec().targets[c.key]; makeKeys = t2 && t2.make ? [c.key] : []; }
        SH.view.bought = null;
        act(function (s) { return labeled(S.bought(s, { owner: owner, item: c.item, quality: c.q, units: units, makeKeys: makeKeys }), (other ? 'Got ' : earned ? 'Earned ' : 'Bought ') + Math.floor(Number(units)) + ' ' + itemName(c.item) + (other ? ' another way' : '')); }, { after: function () {
          var ways = []; if (!other && !earned) { if (vendorQualities(c.item, c.q)) ways.push('vendor'); if (itemFlags(c.item) & 1) ways.push('market'); }
          SH.rest = ways.length ? { owner: owner, item: c.item, ways: ways } : null;
        } });
        break;
      }
      case 'made': {
        var times = +b.getAttribute('data-crafts') || 1, lk = c.lk, mo = c.owner;
        act(function (s) {
          var plan = planOf(s, mo), ln = plan.lines[lk];
          if (!ln || ln.by !== 'craft') return { error: 'That craft is no longer in the plan.' };
          var mq = madeQuality(s, mo, ln, lk), credits = ln.part === 'make' ? creditsFor(s, mo, ln.item, ln.recipe, times * ln.yield, mq) : {};
          return labeled(S.record(s, DATA, mo, plan, { line: ln, times: times, quality: mq, targets: credits }), 'Made ' + times + ' ' + itemName(ln.item));
        }, { after: function (res) { if (res.short && res.short.length) SH.note = RECORD_LINE; } });
        break;
      }
      case 'ask-handin': SH.view.confirm = 'step:' + SH.view.step; render(); break;
      case 'handin': {
        var stp = b.getAttribute('data-step'), ho = S.ownerOf(sec().lists[listId]), sname = (sec().lists[listId].steps[stp] || {}).name || 'a step';
        SH.view.confirm = null;
        act(function (s) { return labeled(S.finishStep(s, ho, planOf(s, ho), listId, stp), 'Handed in “' + sname + '”'); });
        break;
      }
      case 'order-up': case 'order-down': {
        var way = b.getAttribute('data-way'), oo = orderOwner();
        act(function (s) { var o = orderOf(s, oo), i = o.indexOf(way), j = a === 'order-up' ? i - 1 : i + 1; if (i < 0 || j < 0 || j > 4) return { section: s, entry: null }; o[i] = o[j]; o[j] = way; return S.setOrder(s, oo, o.join(' ')); });
        break;
      }
      case 'order-reset': { var ro = orderOwner(); act(function (s) { return S.setOrder(s, ro, DEFAULT_ORDER.join(' ')); }); break; }
      case 'rest': { var rest = SH.rest, by2 = b.getAttribute('data-by'); if (rest) act(function (s) { return labeled(S.setWay(s, rest.owner, rest.item, { by: by2 }), 'Chose how to get ' + itemName(rest.item)); }); break; }
      case 'undo': { var entry = SH.undo[+b.getAttribute('data-i')]; if (entry) act(function (s) { return S.undo(s, entry); }, { undoOf: entry }); break; }
    }
  }
  [main, tabsEl, statusEl].forEach(function (el) { el.addEventListener('click', onClick); }); // the page, the rail and the status line are three places of one screen
  // a closed sheet gives the focus back to the control that opened it; Escape closes it (A7); Tab stays inside it while it is open
  function refocusOpener() { var o = main.querySelector('[data-act=settings], [data-act=prices-sheet], [data-act=manage], [data-act=new]'); if (o) o.focus(); }
  document.addEventListener('keydown', function (ev) {
    if (!SH.view.sheet) return;
    if (ev.key === 'Escape') { SH.view.sheet = false; SH.view.form = false; render(); refocusOpener(); ev.preventDefault(); return; }
    if (ev.key !== 'Tab') return;
    var sh = main.querySelector('.lsheet'); if (!sh) return;
    var f = [].filter.call(sh.querySelectorAll('button, input, select, a[href], [tabindex]'), function (e) { return !e.disabled && e.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!sh.contains(document.activeElement)) { first.focus(); ev.preventDefault(); }
    else if (ev.shiftKey && document.activeElement === first) { last.focus(); ev.preventDefault(); }
    else if (!ev.shiftKey && document.activeElement === last) { first.focus(); ev.preventDefault(); }
  });
  function orderOwner() { return SH.view.combined ? SH.view.combinedOwner : S.ownerOf(sec().lists[SH.view.list]); }
  main.addEventListener('input', function (ev) {
    var df = ev.target.getAttribute && ev.target.getAttribute('data-f');
    if ((df === 'stepname' || df === 'newname') && SH.view.sheet) SH.drafts[draftKey(df)] = ev.target.value;
  });
  addQ.addEventListener('input', function () { SH.view.search = addQ.value; var box = main.querySelector('.hits-box'); if (box) box.innerHTML = hitsHtml(); });
  addN.addEventListener('input', function () { SH.view.addqty = addN.value; });
  [addQ, addN].forEach(function (el) { el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); addFirst(); } }); });
  addEl.addEventListener('click', function (ev) { if (ev.target.closest('[data-act=addfirst]')) { addFirst(); addQ.focus(); } });
  // one save of a have box: the same value is never saved twice (Enter and the change event that follows it)
  function commitHave(el) {
    if (el.__sv === el.value) return;
    var c = ctxOf(el); if (!c) return;
    el.__sv = el.value;
    act(function (s) { return labeled(S.setHave(s, c.owner, c.item, el.getAttribute('data-q'), el.value), 'Changed what you have of ' + itemName(c.item)); }, { item: c.item, typed: true });
  }
  main.addEventListener('keydown', function (ev) {
    var el = ev.target, f = el.getAttribute && el.getAttribute('data-f');
    if (ev.key !== 'Enter' || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (f === 'have') {
      ev.preventDefault();
      var boxes = [].filter.call(main.querySelectorAll('input[data-f=have]'), function (e) { return e.offsetParent !== null; }), nx = boxes[boxes.indexOf(el) + 1];
      commitHave(el); // saved first; the box after it takes the focus and its text is selected, so the next figure replaces it
      if (nx) { nx.focus(); try { nx.select(); } catch (e) { /* not selectable */ } }
    }
  });
  main.addEventListener('focusin', function (ev) { var el = ev.target; if (el.getAttribute && el.getAttribute('data-f') === 'have') { try { el.select(); } catch (e) { /* not selectable */ } } });
  main.addEventListener('change', function (ev) {
    var el = ev.target, f = el.getAttribute && el.getAttribute('data-f'); if (!f) return;
    var r = rowOf(el), c = ctxOf(el), listId = SH.view.list;
    if (f === 'logjob') { SH.view.log.job = el.value === '' ? null : +el.value; SH.view.log.page = null; render(); return; }
    if (f === 'logpage') { SH.view.log.page = el.value === '' ? null : +el.value; render(); return; }
    if (f === 'logchar') { SH.view.log.char = el.value; render(); return; }
    if (f === 'qty') act(function (s) { return labeled(S.setQty(s, r.list, r.tid, el.value), 'Changed an amount of ' + itemName(r.item)); });
    else if (f === 'have') commitHave(el);
    else if (f === 'flag') act(function (s) { return labeled(S.setFlag(s, r.list, r.tid, el.getAttribute('data-flag'), el.checked), 'Changed a setting of ' + itemName(r.item)); });
    else if (f === 'madeq') { (SH.view.madeQ = SH.view.madeQ || {})[c.lk] = el.value; c.el.setAttribute('data-q', el.value); }
    else if (f === 'step') act(function (s) { return labeled(S.setStep(s, r.list, r.tid, el.value), 'Moved ' + itemName(r.item) + ' to another step'); });
    else if (f === 'alarm') { el.setAttribute('aria-checked', el.checked ? 'true' : 'false'); setAlarm(+el.getAttribute('data-item'), el.checked); }
    else if (f === 'way') { var v = el.value; act(function (s) { return labeled(S.setWay(s, c.owner, c.item, { by: v || null, offer: null }), 'Chose how to get ' + itemName(c.item)); }); }
    else if (f === 'hqway') { // R3: "Need it in high quality" (the way's hq); the row stays open though its line changes quality
      var hqOnNow = el.checked, hi = c.item, was = hqOnNow ? 'normal' : 'hq', became = hqOnNow ? 'hq' : 'normal';
      act(function (s) { return labeled(S.setWay(s, c.owner, hi, { hq: hqOnNow }), (hqOnNow ? 'Needed high quality for ' : 'Went back to ordinary quality for ') + itemName(hi)); },
        { after: function () { var mv = function (k) { return k.replace('|' + hi + '|' + was + '|', '|' + hi + '|' + became + '|'); }; if (SH.view.row) SH.view.row = mv(SH.view.row); Object.keys(SH.view.edit).forEach(function (k) { if (mv(k) !== k) { SH.view.edit[mv(k)] = SH.view.edit[k]; delete SH.view.edit[k]; } }); } }); // the fold "More for this item" stays open too (its key holds the quality)
    }
    else if (f === 'recipe') { var rc = +el.value; act(function (s) { return labeled(S.setWay(s, c.owner, c.item, { recipe: rc }), 'Chose the recipe of ' + itemName(c.item) + ': ' + (JOBS[DATA.recipes[rc][2]] || 'a crafter') + ' level ' + DATA.recipes[rc][3]); }); }
    else if (f === 'countrecipe') { var cr = +el.value; act(function (s) { return labeled(S.setWay(s, c.owner, c.item, { recipe: cr }), 'Counted the materials of ' + itemName(c.item) + ' for ' + (JOBS[DATA.recipes[cr][2]] || 'a crafter')); }); }
    else if (f === 'offer') { var key = el.value; act(function (s) { return labeled(S.setWay(s, c.owner, c.item, { by: 'trade', offer: key }), 'Chose a trade for ' + itemName(c.item)); }); }
    else if (f === 'tick') { var id = el.closest('[data-list]').getAttribute('data-list'), on = el.checked; act(function (s) { return S.tickCombined(s, id, on); }); }
    else if (f === 'priceWorld') { var pw = el.value; act(function (s) { return prefEdit(s, 'priceWorld', pw); }); }
    else if (f === 'listchar') { var lc = el.value || null; act(function (s) { return S.setListChar(s, listId, lc); }); }
    else if (f === 'listname') act(function (s) { return S.renameList(s, listId, el.value); });
  });

  // another page saved (the Tracker after a cloud sync, another tab): show its change, once nothing of ours is waiting
  function reload() {
    if (SH.hold) return Promise.resolve(); // a test holds this page's copy to make it stale (__lists.hold)
    if (SH.busy || SH.queue.length) { SH.reloadLater = true; return Promise.resolve(); }
    return loadSave().then(function () { if (SH.view.list && !sec().lists[SH.view.list]) SH.view.list = null; render(); });
  }
  window.__lists = { timed: currentTimed, reload: reload, state: SH, data: function () { return DATA; }, section: function () { return SH.sec; }, hold: function (on) { SH.hold = !!on; }, combined: function () { return S.combined(sec()); }, plan: function (owner, noPrices) { return planOf(sec(), owner, noPrices); }, prices: function () { return { place: priceScope(), cache: cache(), error: failNow(), busy: PR.busy }; }, alarms: function () { return { on: UI.alarms, fired: ALARM.fired }; } };
  setInterval(tickWindows, 15000); // the minutes to a timed node's window move on without a redraw
  window.addEventListener('hashchange', function () { if (DATA && !SH.problem) readHash(); });
  if (NARROW.addEventListener) NARROW.addEventListener('change', function () { if (DATA && !SH.problem) render(); });
  if (MIDLESS.addEventListener) MIDLESS.addEventListener('change', function () { if (DATA && !SH.problem) render(); });
  if (CC) CC.onChange(reload);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reload(); });
  if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).then(function (reg) {
      reg.update().catch(function () { /* offline */ });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () { /* offline */ }); });
    }).catch(function () { /* works without offline support */ });
  }
  Promise.all([loadData(), loadSave()]).then(function () { if (!SH.problem) restoreUi(); render(); return readHash(); }).then(function () { document.documentElement.dataset.ready = '1'; })
    .catch(function (e) { main.innerHTML = '<div class="lists-note"><b>The game data could not be opened.</b> ' + esc(e && e.message) + '</div>'; });
})();

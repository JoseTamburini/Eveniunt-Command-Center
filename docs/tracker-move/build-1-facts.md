# Facts for build part 1
## Base
```
64f7f8439fd04b052dbbc18ebc2dce4ab5b0aea9
```
## Build changed files
```
none
```
## Unit tests
```
# Subtest: never recommends an action that certainly destroys the craft (regression: 25-durability recipe)
ok 25 - never recommends an action that certainly destroys the craft (regression: 25-durability recipe)
  ---
  duration_ms: 31.016276
  type: 'test'
  ...
1..25
# tests 25
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7611.056497
```
## Browser tests
```
  duration_ms: 1652.200226
  type: 'test'
  ...
# Subtest: finished craft -> next craft carries mission charges; reload restores the craft
ok 7 - finished craft -> next craft carries mission charges; reload restores the craft
  ---
  duration_ms: 2764.808148
  type: 'test'
  ...
# Subtest: works when browser storage is blocked (in-memory fallback)
ok 8 - works when browser storage is blocked (in-memory fallback)
  ---
  duration_ms: 1027.726702
  type: 'test'
  ...
# Subtest: phone layout: no horizontal scrolling, recommendation and condition buttons visible
ok 9 - phone layout: no horizontal scrolling, recommendation and condition buttons visible
  ---
  duration_ms: 787.601141
  type: 'test'
  ...
1..9
# tests 9
# suites 0
# pass 9
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 25536.986233
```
## Check ids
```
C196:true C197:true C198:true C199:true C200:true C201:true C202:true C240:true C245:false C246:false C247:false C248:false
```
## Data counts
```
sections 150 entries 48652
most groups [["craft-goldsmith",121,2254],["craft-alchemist",119,1627],["craft-carpenter",117,1588],["craft-blacksmith",115,1968],["craft-weaver",113,2004]]
mounts groups 6 has xp false
```
## migrateAliases
```
906:      ET.migrateAliases(IDX, ST); // a starting class just chosen puts first class quest ticks on its route
1022:    ST = st; ET.migrateAliases(IDX, ST); ET.saveState(ST, true); render();
1046:          ET.migrateAliases(IDX, ST); // a starting class learned from the save puts first class quest ticks on its route
1178:    var synced = function (msg) { ET.migrateAliases(IDX, ST); ST.sync.backupAt = Date.now(); ET.saveState(ST, true); render(); CLOUD.last = 'Synced at ' + new Date().toLocaleTimeString([], { hour
1247:      if (st && st.updated > ST.updated && !ET.hasPendingSave()) { ET.acceptLoaded(); ST = st; ET.migrateAliases(IDX, ST); render(); toast('Updated with changes made in another window'); }
1256:    ET.migrateAliases(IDX, ST); render(); toast('Combined with changes made in another window');
1312:      ST = st; if (ET.migrateAliases(IDX, ST)) save(); afterBoot();
```
## ui.js top
```
// Eveniunt Tracker — interface. Core logic lives in src/core (globalThis.ET); the Appearance module
// (themes, Mode/Theme/Accent/Background/Foreground, Advanced) is inserted from the Eveniunt Atelier at build time.
(function () {
  'use strict';
  var ET = globalThis.ET;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DATA = JSON.parse($('#tracker-data').textContent);
  var MAP = JSON.parse($('#desktop-map').textContent);
  var IDX = ET.indexData(DATA);
  // rows whose name repeats inside their group (portrait parts, fishing spots, FATE versions, missions) show the first
  // part of their details next to the name, so they can be told apart without opening each one
  var TWIN = new Set();
  IDX.sections.forEach(function (sec) { sec.groups.forEach(function (g) { var n = {}; g.keys.forEach(function (k) { var nm = IDX.byKey.get(k).e.n; (n[nm] = n[nm] || []).push(k); }); Object.keys(n).for
  var LX = ET.indexLinks(IDX, JSON.parse($('#links-data').textContent)); // links between entries (null if they do not fit this data)
  var RAW = new Map(DATA.sections.map(function (s) { return [s.id, s]; }));
  var SEC = new Map(IDX.sections.map(function (s) { return [s.id, s]; }));
  var HOSTED = /^https?:/.test(location.protocol);
  // inside the Command Center (hosted, not the downloaded single file): the condition that shows the back link below
  var IN_CC = HOSTED && 'serviceWorker' in navigator;
  // An app icon installed from the Tracker's own page opens here; the app starts on the Command Center's main menu
  // instead (owner report 2026-11-12: "app opens inside the tracker, not in the main menu"). Opened from the main menu
  // (which marks this tab) or in a browser tab, the Tracker opens as usual.
  (function () {
    if (!HOSTED) return;
    var installed = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (!installed) return;
    try { if (sessionStorage.getItem('eveniunt-in-app')) return; sessionStorage.setItem('eveniunt-in-app', '1'); } catch (e) { return; }
    location.replace(new URL('../', location.href).href);
  })();
  var ST = null; // tracker state (characters, ticks, exclusions, availability choices)

  // ── preferences (appearance and view; per device) ──
  var PREF_KEY = 'eveniunt-tracker-ui';
  function load() { try { return JSON.parse(localStorage.getItem(PREF_KEY) || 'null'); } catch (e) { return null; } }
  var S = { theme: (load() || {}).theme || 'system', look: null };
  var UI = Object.assign({ view: 'home', sec: null, mode: 'tick', filter: 'all', folded: {}, open: {}, showX: true }, (load() || {}).ui || {});
  if (['all', 'missing', 'done', 'unob'].indexOf(UI.filter) < 0) UI.filter = 'all';
  UI.q = ''; UI.find = ''; UI.mode = 'tick'; // the "does not apply" mode is for one sitting: a plain click always means done after a reload
```
## boot lines
```
1246:    ET.loadState(true).then(function (st) {
1310:  ET.loadState().then(function (st) {
```
## HOSTED lines
```
19:  var HOSTED = /^https?:/.test(location.protocol);
21:  var IN_CC = HOSTED && 'serviceWorker' in navigator;
26:    if (!HOSTED) return;
485:    if (IN_CC && job >= 0 && !folded && g.keys.length && cnt.some(function (x) { return x[0] < x[1]; }))
1156:    var s = ST.sync.drive, cs = ET.cloudState(), ok = HOSTED && CLOUD.cfg;
1177:    if (!HOSTED) return Promise.resolve();
1219:    if (!HOSTED || !ET.cloudState().device) { cloudIdle(); return; }
1224:    if (!HOSTED) return;
1237:    if (document.visibilityState === 'hidden') { if (ET.hasPendingSave()) ET.saveState(ST, true); if (HOSTED && ET.cloudState().device) syncCloud(false); }
1238:    else { checkOtherTab(); if (HOSTED && ET.cloudState().device && !ET.cloudState().key) syncCloud(false); } // back to the front after the hour: a fresh key, quietly
1345:    if (!HOSTED || !('serviceWorker' in navigator)) return;
```
## build.js lines
```
114:  // single values are those of the item's lowest-level spot (the plan-free choice); the page's chosen spot (LISTS.chosenSpot)
128:  if (books.missing.length) throw new Error('lists books: no single Tracker entry of the same name for the book item(s) ' + books.missing.join(', '));
```
## Files that embed model.js
```
tracker/site/index.html
tracker/src/app/ui.js
tracker/src/core/model.js
tracker/src/core/merge.js
tracker/dist/eveniunt-tracker.html
tracker/command-center/site/core/model.js
tracker/command-center/site/core/merge.js
tracker/command-center/check.js
tracker/tests/core.test.js
```
## Files with the settings list
```
tracker/site/index.html
tracker/src/app/ui.js
tracker/src/core/model.js
tracker/src/core/merge.js
tracker/dist/eveniunt-tracker.html
tracker/command-center/site/core/model.js
tracker/command-center/site/core/merge.js
tracker/command-center/check.js
tracker/tests/core.test.js
```
## core.test.js lines
```
124:  const res = ET.threeWay(ET.portable(base), ET.portable(local), ET.portable(remote));
128:  ET.applyMerge(st, res, { ['a|' + k3]: 'remote' });
336:  const res = ET.threeWay(ET.portable(base), ET.portable(st), ET.portable(base));
337:  const m = ET.applyMerge(JSON.parse(JSON.stringify(base)), res, {});
574:  const readByB = { result: ET.threeWay(b.sync.drive.base, ET.portable(b), b.sync.drive.base), fileId: 'f1', eTag: 'e1', remote: b.sync.drive.base };
991:  return ET.validateState(st);
1164:  const st = ET.newState(['A', 'B']); st.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(st);
1246:  const pc = ET.newState(['A', 'B']); pc.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(pc);
1653:  const pc = ET.newState(['A']); pc.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(pc);
1667:  const st = fullState(); st.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(st);
1686:    const res = ET.threeWay(null, ET.portable(l), ET.portable(r));
1688:    const out = ET.applyMerge(JSON.parse(JSON.stringify(l)), res, {});
1693:  const res = ET.threeWay(ET.portable(real), ET.portable(real), ET.portable(fresh));
1694:  assert.deepStrictEqual(ET.applyMerge(JSON.parse(JSON.stringify(real)), res, {}).chars.map((c) => c.name), ['Alba Eveniunt', 'Brio Eveniunt']);
1697:  assert.ok(ET.threeWay(null, ET.portable(real), ET.portable(other)).conflicts.some((c) => c.id === 'n|c1'));
1795:    const res = ET.threeWay(ET.portable(base), ET.portable(local), ET.portable(remote));
1798:    const safe = ET.applyMerge(JSON.parse(JSON.stringify(local)), res, {});
1805:    const chosenDelete = ET.applyMerge(JSON.parse(JSON.stringify(local)), res, { [conflict.id]: 'remote' });
1885:  const res = ET.threeWay(ET.portable(base), ET.portable(local), ET.portable(remote));
1891:  const noChoice = ET.applyMerge(JSON.parse(JSON.stringify(local)), res, {});
1893:  const keepLocal = ET.applyMerge(JSON.parse(JSON.stringify(local)), res, { [conflict.id]: 'local' });
1896:  const keepRemote = ET.applyMerge(JSON.parse(JSON.stringify(local)), res, { [conflict.id]: 'remote' });
1903:// R3 regressions (AUD-20261114-SETTINGS-CLOUD-INTEGRITY-R3-001): integrity choices are never applied without the owner,
1910:  const apply = (onto, res, choices) => ET.applyMerge(Object.assign(JSON.parse(JSON.stringify(st0)), { modules: { submersibles: sec(onto) } }), res, choices).modules.submersibles;
1921:  const res = ET.threeWay(port(from), port(now), port(mine));
1927:  const res2 = ET.threeWay(port(mine), port(after), port(mine));
1944:    const res = ET.threeWay(port(base), port(local), port(remote));
1958:    const post = ET.threeWay(before, before, doc);
1968:  const res = ET.threeWay(port(b), port(l), port(r));
1976:  assert.ok(!ET.threeWay(port(both), port(both), port(both)).conflicts.length);
1986:    const res = ET.threeWay(port(b), port(l), port(r));
2000:    const res = ET.threeWay(port(b), port(l), port(r));
2011:    const res = ET.threeWay(port(b), port(l), port(r));
2024:    const res = ET.threeWay(port(base), port(l), port(r));
2035:    const next = ET.threeWay(port(kept), port(kept), port(kept));
2039:  assert.ok(apply(renamed, ET.threeWay(port(base), port(renamed), port(removed)), {}).subs.s1);
2040:  assert.ok(!apply(removed, ET.threeWay(port(base), port(removed), port(renamed)), {}).fcs.f1);
2046:    const out = apply(removedAll, ET.threeWay(port(base), port(removedAll), port(added)), {});
2056:    const res = ET.threeWay(port(base), port(both), port(gone));
2156:  const pc = ET.newState(['A', 'B']); pc.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(pc);
```
## ui.test.js settings lines
```
153:  await page.evaluate(() => { window.__tracker.ST.settings.links = false; });
205:  await page.evaluate(() => { window.__tracker.ST.settings.gameOrder = true; window.__tracker.render(); });
207:  await page.evaluate(() => { window.__tracker.ST.settings.gameOrder = false; window.__tracker.render(); });
227:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
252:test('transfer code round trip through the interface', async () => {
256:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
262:  await p2.page.click('[data-act=settings]'); await p2.page.click('[data-tab=data]');
282:  // a tap on a name switches, with no trip to Settings
304:test('phone width: no sideways scroll on the overview, a long list or settings', async () => {
313:  await page.click('[data-act=settings]'); await page.click('[data-tab=look]');
314:  assert.ok(await sw() <= 390, 'settings ' + await sw());
322:  // Drive the real Appearance settings: open the theme menu and pick each theme in each mode.
323:  await page.click('[data-act=settings]'); await page.click('[data-tab=look]');
451:  await page.evaluate(() => window.__tracker.openSettings('cloud'));
472:  await page.evaluate(() => window.__tracker.openSettings('cloud'));
490:  await page.evaluate(() => window.__tracker.openSettings('cloud')); await page.click('#sync-in');
493:  await page.evaluate(() => window.__tracker.openSettings('cloud')); await page.click('#sync-out');
538:    await page.click('text=Tracker settings'); await page.click('[data-tab="data"]');
542:    await page.click('text=Tracker settings'); await page.click('[data-tab="chars"]');
597:  await other.evaluate(() => { window.__tracker.ST.settings.links = false; });
612:  for (const p of [page, other]) await p.evaluate(() => { window.__tracker.ST.settings.links = false; });
694:  await page.evaluate(() => { window.__tracker.ST.settings.links = false; });
702:test('links: Settings fills in what existing ticks prove, with a preview and Undo', async () => {
709:  await page.click('text=Tracker settings'); await page.click('[data-tab="count"]');
738:test('live pages: Up Now, Big Fish, Ocean Fishing, Timers, Field Monsters, Gold Saucer and Notifications render; settings stay', async () => {
759:  assert.ok(await page.evaluate(() => window.__tracker.UI.live.notify.on && window.__tracker.UI.live.hide && window.__tracker.UI.live.watch.length === 1), 'Live settings survive a reload');
890:  assert.equal(await same(), null, 'all 8 characters arrive exactly (characters, ticks, marks, levels, choices, settings)');
899:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
904:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
```
## check.js settings lines
```
259:        JSON.stringify(again.modules) === '["Home","Tracker","Atelier","Submersibles","Lists","Settings"]' && again.cards === 4 && real(errors).length === 0;
652:      await page.evaluate(() => window.__tracker.openSettings('cloud'));
671:      await page.evaluate(() => window.__tracker.openSettings('cloud'));
690:      await page.evaluate(() => window.__tracker.openSettings('cloud'));
695:      await page.evaluate(() => window.__tracker.openSettings('cloud')); await page.click('#sync-in');
698:      await page.evaluate(() => window.__tracker.openSettings('cloud')); await page.click('#sync-out');
715:        tabs: [...document.querySelectorAll('.tabs [data-tab]')].map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()),
772:        const ok = JSON.stringify(shell.modules) === '["Home","Tracker","Atelier","Submersibles","Lists","Settings"]' && shell.cards === 4 &&
795:        await page.click('[data-tab=setup]'); await page.click(`[data-act=edit][data-fc="${fcId}"]`);
842:        await page.click('[data-tab=setup]'); const accuracy = await page.textContent('.accuracy');
844:        const sizeText = await page.textContent('[data-size]'); await page.click('[data-tab=board]');
897:        await pp.click('[data-tab=setup]'); await pp.click('[data-act=edit]'); phone.setupFc = await wide();
949:    // ── C27 the main Settings (owner request 2026-11-12): characters and their free companies, the night rule; the Tracker
954:      await page.goto(ROOT + '#settings'); await page.waitForFunction(() => window.__settings, null, { timeout: 10000 });
957:      await page.click('#settings [data-act=first]'); await page.waitForSelector('#settings [data-set=name][data-id=c1]');
958:      await page.selectOption('#settings [data-set=count]', '2'); await page.waitForSelector('#settings [data-set=name][data-id=c2]');
959:      await page.fill('#settings [data-set=name][data-id=c1]', 'Alba Test'); await page.dispatchEvent('#settings [data-set=name][data-id=c1]', 'change'); await page.waitForTimeout(600);
960:      await page.fill('#settings [data-set=fc][data-id=c1]', 'Alpha Company'); await page.dispatchEvent('#settings [data-set=fc][data-id=c1]', 'change'); await page.waitForTimeout(600);
961:      await page.check('#settings input[name=night][value=quiet]'); await page.waitForTimeout(600);
973:      record('C27', 'The main Settings (owner request): opened from the main menu; characters and a character\'s free company typed there reach the Tracker (no first-run window) and Submersibles; 
979:    //    still opens from there; the full appearance panel in the main Settings sets the theme of every page ──
988:      // the theme, chosen in the main Settings
989:      await page.goto(ROOT + '#settings'); await page.waitForSelector('#s-appearance .look-card');
1000:      record('C28', 'An app icon installed from the Tracker\'s page opens on the main menu and the Tracker still opens from there; the main Settings has the full appearance panel (21 themes), and
1035:      await page.click('[data-tab=setup]');
1041:      const settingsLink = await page.$eval('.notify a[href="../#settings"]', (a) => a.textContent).catch(() => '');
1053:        !!perSub && perSub.alerts.length === 6 && firstPanel && duringWizard && prefs.grouping === 'sub' && /Settings/.test(settingsLink) && real(errors).length === 0;
1054:      record('C26', 'Phone notifications (step S7): the page works out the alerts with the automatic grouping (a free company still unlocking gets one alert per sub, one farming gil one alert for
1059:    // ── C29 to C40 (fault found 2026-11-13): in the main Settings, a character save must not remove free companies typed
1076:      async function openSettings(page) {
1077:        await page.goto(ROOT + '#settings'); await page.waitForFunction(() => window.__settings, null, { timeout: 10000 });
1080:      async function first(page) { await page.click('#settings [data-act=first]'); await page.waitForSelector('#settings [data-set=name][data-id=c1]'); await until(page, (d) => d.chars.length ===
1081:      async function count(page, n) { await page.selectOption('#settings [data-set=count]', String(n)); await page.waitForSelector(`#settings [data-set=name][data-id=c${n}]`); await until(page, (
1082:      const type = (page, k, id, v) => page.evaluate(({ k, id, v }) => { const el = document.querySelector(`#settings [data-set=${k}][data-id=${id}]`); el.value = v; el.dispatchEvent(new Event('c
1085:      async function night(page) { await page.check('#settings input[name=night][value=quiet]'); await until(page, (d) => d.modules.settings && d.modules.settings.notify && d.modules.settings.not
1105:        await openSettings(page); await first(page); await count(page, 2);
1111:        record('C29', 'Main Settings: a free company for character 1, then one for character 2, then a name change: the whole stored record is as before plus the name (both free companies kept)',
1119:        await openSettings(page); await first(page);
1124:        record('C30', 'Main Settings: a free company, then two name changes in a row: the whole stored record is as before plus the last name (the free company kept)',
1132:        await openSettings(page); await first(page);
1142:        record('C31', 'Main Settings: a free company, a name change, then the number of characters raised: the whole stored record is as before plus the name and a new empty character (the free c
1144:        // C34: a reload of Settings and of Submersibles shows what is stored
1146:        await page.waitForSelector('#settings [data-set=name][data-id=c2]');
1147:        const shown = await page.evaluate(() => ['c1', 'c2'].map((id) => [document.querySelector(`#settings [data-set=name][data-id=${id}]`).value, document.querySelector(`#settings [data-set=fc]
1151:        record('C34', 'After those edits, a reload of the main Settings and of Submersibles shows what is stored (the name, the free company, the new character), and the whole stored record is un
1156:      // C32: Settings open; Submersibles in a second tab adds a free company through its guided setup; then two name changes
1160:        await openSettings(page); await first(page);
1180:        record('C32', 'Main Settings open while Submersibles in another tab adds a free company with four subs; then two name changes in Settings: the whole stored record is the other tab\'s plus
1188:        await openSettings(page); await first(page);
1193:        record('C33', 'Main Settings, the reverse order: a name, then a free company, then a name: the whole stored record is as before plus the last name',
1201:        await openSettings(page); await first(page);
1206:        record('C35', 'Main Settings: the night rule, then two name changes: the whole stored record is as before plus the last name (the night rule kept)',
1210:      // C36: the Tracker in another tab ticks an entry; then two name changes in Settings
1214:        await openSettings(page); await first(page);
1221:        record('C36', 'Main Settings open while the Tracker in another tab ticks an entry; then two name changes in Settings: the whole stored record is the Tracker\'s plus the last name (the tic
1225:      // C37 and C38: another page adds a free company; Settings sets the night rule; the other page renames it (C37) or
1226:      // removes it (C38); Settings changes a name: the other page's newer change wins
1233:        await openSettings(page); await first(page);
1241:        record(id, 'Main Settings open; another page adds a free company, Settings sets the night rule, the other page ' + title + ', Settings changes a name: the whole stored record is the other
1245:      // C39: the Tracker in another tab ticks an entry; Settings adds a free company; the Tracker unticks it; Settings changes a name
```
## Links to #settings
```
tracker/src/app/ui.js:822:      '<p class="row"><button type="button" class="btn" id="start-setup">Set up characters</button><a class="btn ghost" href="../#settings">Open the Command Center’s Settin
tracker/src/app/ui.js:844:      openDialog('<button type="button" class="dlg-x" data-close aria-label="Close">×</button><h3>Welcome to the Eveniunt Tracker</h3><p class="help"><b>Already use it on an
tracker/src/app/ui.js:1284:    if (location.hash === '#settings') { history.replaceState(null, '', location.pathname + location.search); openSettings('data'); } // from the Command Center's Settings
tracker/src/core/cloud.js:58:    writeJson('session', 'eveniunt-cloud-back', location.href.split('#')[0] + (ET.CLOUD_BASE ? '#settings' : '')); // oauth.html returns where the sign-in started
tracker/command-center/src/settings.js:2:// of the app"). Opened from the main menu (#settings). The Tracker keeps its own Settings too; both change the same save.
tracker/command-center/src/settings.js:19:  var box = $('#settings'), home = $('#home');
tracker/command-center/src/settings.js:89:      '<p class="row"><button type="button" class="btn" data-act="backup"' + (ST ? '' : ' disabled') + '>Save a backup file</button><button type="button" clas
tracker/command-center/src/settings.js:357:  function isOpen() { return location.hash === '#settings'; }
tracker/command-center/src/settings.js:377:  function signIn() { configReady.then(function (c) { CFG = c; if (CFG) depart(false); else { location.hash = '#settings'; } }, function () { location.hash =
tracker/command-center/src/shell.js:64:          : (signedIn() ? '<h2>Getting started</h2><p class="muted">Signed in to cloud sync: your characters arrive with the first sync, or add them in Settings.
tracker/command-center/src/shell.js:65:            : '<h2>Start here: cloud sync</h2><p class="muted">Already use the Command Center on another device? Sign in once and everything arrives: characters,
tracker/command-center/src/submersibles/subs.js:498:      '<p class="push-status" data-push-status>Checking…</p><p class="hint">Turning notifications on or off for a device, the test and the night r
tracker/command-center/check.js:954:      await page.goto(ROOT + '#settings'); await page.waitForFunction(() => window.__settings, null, { timeout: 10000 });
tracker/command-center/check.js:957:      await page.click('#settings [data-act=first]'); await page.waitForSelector('#settings [data-set=name][data-id=c1]');
tracker/command-center/check.js:958:      await page.selectOption('#settings [data-set=count]', '2'); await page.waitForSelector('#settings [data-set=name][data-id=c2]');
tracker/command-center/check.js:959:      await page.fill('#settings [data-set=name][data-id=c1]', 'Alba Test'); await page.dispatchEvent('#settings [data-set=name][data-id=c1]', 'change'); await page
tracker/command-center/check.js:960:      await page.fill('#settings [data-set=fc][data-id=c1]', 'Alpha Company'); await page.dispatchEvent('#settings [data-set=fc][data-id=c1]', 'change'); await page
tracker/command-center/check.js:961:      await page.check('#settings input[name=night][value=quiet]'); await page.waitForTimeout(600);
tracker/command-center/check.js:989:      await page.goto(ROOT + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:1041:      const settingsLink = await page.$eval('.notify a[href="../#settings"]', (a) => a.textContent).catch(() => '');
tracker/command-center/check.js:1077:        await page.goto(ROOT + '#settings'); await page.waitForFunction(() => window.__settings, null, { timeout: 10000 });
tracker/command-center/check.js:1080:      async function first(page) { await page.click('#settings [data-act=first]'); await page.waitForSelector('#settings [data-set=name][data-id=c1]'); await until
tracker/command-center/check.js:1081:      async function count(page, n) { await page.selectOption('#settings [data-set=count]', String(n)); await page.waitForSelector(`#settings [data-set=name][data-
tracker/command-center/check.js:1082:      const type = (page, k, id, v) => page.evaluate(({ k, id, v }) => { const el = document.querySelector(`#settings [data-set=${k}][data-id=${id}]`); el.value = 
tracker/command-center/check.js:1085:      async function night(page) { await page.check('#settings input[name=night][value=quiet]'); await until(page, (d) => d.modules.settings && d.modules.settings.
tracker/command-center/check.js:1146:        await page.waitForSelector('#settings [data-set=name][data-id=c2]');
tracker/command-center/check.js:1147:        const shown = await page.evaluate(() => ['c1', 'c2'].map((id) => [document.querySelector(`#settings [data-set=name][data-id=${id}]`).value, document.queryS
tracker/command-center/check.js:1289:      const shownValue = (page, k, id) => page.evaluate(({ k, id }) => { const el = document.querySelector(`#settings [data-set=${k}][data-id=${id}]`); return el ?
tracker/command-center/check.js:1290:      const showsSoon = (page, k, id, v) => page.waitForFunction(({ k, id, v }) => { const el = document.querySelector(`#settings [data-set=${k}][data-id=${id}]`);
tracker/command-center/check.js:1292:      const message = (page) => page.evaluate(() => ((document.querySelector('#settings .set-msg') || {}).textContent || ''));
tracker/command-center/check.js:1312:      const blank = (page) => page.evaluate(() => { const m = document.querySelector('#settings .set-msg'); if (m) m.textContent = ''; });
tracker/command-center/check.js:1313:      const anyMessage = (page) => page.waitForFunction(() => ((document.querySelector('#settings .set-msg') || {}).textContent || '') !== '', null, { timeout: 100
tracker/command-center/check.js:1375:        const sel = '#settings [data-set=name][data-id=c1]';
tracker/command-center/check.js:1390:        await page.click('#settings [data-act=code]'); await page.waitForSelector('#settings [data-code] textarea');
tracker/command-center/check.js:1391:        const codeState = () => page.evaluate(() => { const t = document.querySelector('#settings [data-code] textarea'); return { shown: !!t, value: t ? t.value :
tracker/command-center/check.js:1394:          const ta = document.querySelector('#settings [data-code] textarea'); if (!ta) return false;
tracker/command-center/check.js:1419:      const nameCount = (page) => page.evaluate(() => document.querySelectorAll('#settings [data-set=name]').length);
tracker/command-center/check.js:1428:        const codeShown = () => page.evaluate(() => !!document.querySelector('#settings [data-code] textarea'));
tracker/command-center/check.js:1429:        const clearCode = () => page.evaluate(() => { document.querySelector('#settings [data-code]').innerHTML = ''; if (document.activeElement) document.activeEl
tracker/command-center/check.js:1431:          const b = await page.$('#settings [data-act=code]'); await b.scrollIntoViewIfNeeded(); const bb = await b.boundingBox();
tracker/command-center/check.js:1436:        await page.click('#settings [data-set=name][data-id=c1]'); await page.keyboard.press('End'); await page.keyboard.type(' X');
tracker/command-center/check.js:1445:        await clearCode(); await page.focus('#settings [data-act=code]');
tracker/command-center/check.js:1448:        await clearCode(); await page.focus('#settings [data-act=code]'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
tracker/command-center/check.js:1452:        await page.click('#settings [data-set=name][data-id=c2]'); await page.keyboard.press('End'); await page.keyboard.type('Brio');
tracker/command-center/check.js:1471:        const vals = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#settings [data-set=name], #settings [data-set=fc]')].map((el) => 
tracker/command-center/check.js:1473:        await page.click('#settings [data-set=name][data-id=c1]');
tracker/command-center/check.js:1492:        await page.focus('#settings [data-set=qfrom]');
tracker/command-center/check.js:1498:        await page.click('#settings [data-set=name][data-id=c1]'); await page.keyboard.press('End'); await page.keyboard.type('Y');
tracker/command-center/check.js:1525:          await page.goto(ROOT4 + '#settings'); await settled(page);
tracker/command-center/check.js:1529:          await page.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 15000 });
tracker/command-center/check.js:1542:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1548:          await page.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 15000 }).catc
tracker/command-center/check.js:1559:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1579:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1586:          const fields = await page.waitForSelector('#settings [data-set=fc][data-id=c1]', { timeout: 10000 }).then(() => true, () => false);
tracker/command-center/check.js:1602:          const syncAndWait = async () => { const e = st.state.etag.f1; await page.click('#settings [data-act=sync]'); for (let i = 0; i < 100 && st.state.etag.f1 
tracker/command-center/check.js:1612:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1618:          const waitMsg = (re) => page.waitForFunction((src) => new RegExp(src).test((document.querySelector('#settings .set-msg') || {}).textContent || ''), re, {
tracker/command-center/check.js:1625:          await page.evaluate(() => { document.querySelector('#settings .set-msg').textContent = ''; });
tracker/command-center/check.js:1627:          await page.click('#settings [data-act=sync]'); await waitMsg('disagree|Synced');
tracker/command-center/check.js:1634:          await page.evaluate(() => { document.querySelector('#settings .set-msg').textContent = ''; });
tracker/command-center/check.js:1658:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1663:          const waitMsg = () => page.waitForFunction(() => /disagree|Synced/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { 
tracker/command-center/check.js:1664:          const clearMsg = () => page.evaluate(() => { document.querySelector('#settings .set-msg').textContent = ''; });
tracker/command-center/check.js:1674:          await page.click('#settings [data-act=sync]'); await waitMsg();
tracker/command-center/check.js:1680:          await page.click('#settings [data-act=sync]'); for (let i = 0; i < 100 && st.state.etag.f1 === 'e-cora-settled'; i++) await page.waitForTimeout(100); awa
tracker/command-center/check.js:1696:          await page.goto(ROOT4 + '#settings'); await settled(page);
tracker/command-center/check.js:1713:          await page.click('#settings [data-act=signin]');
tracker/command-center/check.js:1731:          await page.goto(ROOT4 + '#settings'); await settled(page);
tracker/command-center/check.js:1745:          await page.click('#settings [data-act=signin]');
tracker/command-center/check.js:1747:          await page.click('#settings [data-act=signin]', { timeout: 2000 }).catch(() => {}); // a second press while the first is under way
tracker/command-center/check.js:1764:          await page.goto(ROOT4 + '#settings'); await settled(page);
tracker/command-center/check.js:1774:          await page.click('#settings [data-act=signin]');
tracker/command-center/check.js:1789:          await blank(page); await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:1790:          await anyMessage(page); await page.waitForFunction(() => !/Syncing/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, {
tracker/command-center/check.js:1799:        const syncedMsg = (page) => page.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { ti
tracker/command-center/check.js:1800:        const syncHere = async (page) => { await blank(page); await page.click('#settings [data-act=sync]'); const ok = await syncedMsg(page); await page.waitForTi
tracker/command-center/check.js:1833:          const b = await two.ctx.newPage(); await b.goto(ROOT4 + '#settings'); await settled(b);
tracker/command-center/check.js:1836:          await b.waitForSelector('#settings [data-set=fc][data-id=c1]', { timeout: 10000 });
tracker/command-center/check.js:1895:          await page.click('#settings [data-act=code]'); await page.waitForSelector('#settings [data-code] textarea');
tracker/command-center/check.js:1898:            const ta = document.querySelector('#settings [data-code] textarea'); if (!ta) return null;
tracker/command-center/check.js:1902:            return { same: a === b, boxes: document.querySelectorAll('#settings [data-code] textarea').length, decoded: a, stored: b };
tracker/command-center/check.js:1912:          await page.evaluate(() => { document.querySelector('#settings [data-code]').innerHTML = ''; });
tracker/command-center/check.js:1917:          await page.click('#settings [data-act=code]');
tracker/command-center/check.js:1923:          const gone = await page.evaluate(() => !document.querySelector('#settings [data-code] textarea'));
tracker/command-center/check.js:1944:          const shownCode = () => page.evaluate(() => { const ta = document.querySelector('#settings [data-code] textarea'); return ta && ta.value; });
tracker/command-center/check.js:1946:          await page.click('#settings [data-act=code]'); await page.waitForFunction(() => window.__requests66.length >= 1);
tracker/command-center/check.js:1947:          const hiddenAtStart = await page.evaluate(() => !document.querySelector('#settings [data-code] textarea'));
tracker/command-center/check.js:1949:          const hiddenForCount = await page.evaluate(() => !document.querySelector('#settings [data-code] textarea'));
tracker/command-center/check.js:1955:            const ta = document.querySelector('#settings [data-code] textarea');
tracker/command-center/check.js:1962:          await page.click('#settings [data-act=code]'); await page.waitForFunction((n) => window.__requests66.length > n, nameOld);
tracker/command-center/check.js:1964:          const hiddenForName = await page.evaluate(() => !document.querySelector('#settings [data-code] textarea'));
tracker/command-center/check.js:1968:            const ta = document.querySelector('#settings [data-code] textarea');
tracker/command-center/check.js:2019:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:2025:          await blank(page); await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:2029:          const synced = await page.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout
tracker/command-center/check.js:2064:          await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:2067:          await page.click('#settings [data-act=sync]'); await page.waitForTimeout(600);
tracker/command-center/check.js:2070:          await blank(page); await page.click('#settings [data-act=sync]');
tracker/command-center/check.js:2155:          const msg4 = (pg) => pg.evaluate(() => ((document.querySelector('#settings .set-msg') || {}).textContent || ''));
tracker/command-center/check.js:2157:            await pg.bringToFront(); await blank(pg); await pg.click('#settings [data-act=sync]');
tracker/command-center/check.js:2158:            await pg.waitForFunction(() => /Synced \d|disagree/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 2000
tracker/command-center/check.js:2162:            const pg = await ctx.newPage(); await pg.goto(ROOT4 + '#settings'); await ready4(pg); if (withChars) await first(pg);
tracker/command-center/check.js:2165:            await pg.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 20000 }).catc
tracker/command-center/check.js:2201:            await a.bringToFront(); await blank(a); await a.click('#settings [data-act=sync]');
tracker/command-center/check.js:2204:            release(); await a.waitForFunction(() => /Synced \d|disagree/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { tim
tracker/command-center/check.js:2309:        const clear = () => page.evaluate(() => { const m = document.querySelector('#settings .set-msg'); if (m) m.textContent = ''; });
tracker/command-center/check.js:2312:        const setTime = (v) => page.evaluate((v) => { const el = document.querySelector('#settings [data-set=qfrom]'); el.value = v; el.dispatchEvent(new Event('ch
tracker/command-center/check.js:2313:        const nightShown = () => page.evaluate(() => [...document.querySelectorAll('#settings input[name=night]')].filter((r) => r.checked).map((r) => r.value).joi
tracker/command-center/check.js:2316:        await clear(); await page.selectOption('#settings [data-set=count]', '2'); await page.waitForTimeout(1000); msgs.count = await message(page); msgs.countSho
tracker/command-center/check.js:2318:        await clear(); await page.check('#settings input[name=night][value=quiet]'); await page.waitForTimeout(1000); msgs.night = await message(page); shown.night
tracker/command-center/check.js:2319:        await clear(); await setTime('23:15'); await page.waitForTimeout(1000); msgs.time = await message(page); shown.time = await page.$eval('#settings [data-set
tracker/command-center/check.js:2347:        const clear = () => page.evaluate(() => { const m = document.querySelector('#settings .set-msg'); if (m) m.textContent = ''; });
tracker/command-center/check.js:2349:        await page.click('#settings [data-act=first]'); await page.waitForSelector('#settings [data-set=name][data-id=c1]'); await page.waitForTimeout(800); msgs.f
tracker/command-center/check.js:2351:        await clear(); await page.selectOption('#settings [data-set=count]', '2'); await page.waitForTimeout(800); msgs.count = await message(page);
tracker/command-center/check.js:2353:        await clear(); await page.check('#settings input[name=night][value=quiet]'); await page.waitForTimeout(800); msgs.night = await message(page);
tracker/command-center/check.js:2354:        const inPage = await page.evaluate(() => ({ names: window.__settings.state().chars.map((c) => c.name), shown: [document.querySelector('#settings [data-set=
tracker/command-center/check.js:2356:        const afterReload = await page.evaluate(() => ({ first: !!document.querySelector('#settings [data-act=first]'), names: document.querySelectorAll('#settings
tracker/command-center/check.js:5134:      await pp.goto(ROOT5 + '#settings'); await pp.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:5671:      const msgOf = (pg) => pg.evaluate(() => ((document.querySelector('#settings .set-msg') || {}).textContent || ''));
tracker/command-center/check.js:5672:      const blank = (pg) => pg.evaluate(() => { const m = document.querySelector('#settings .set-msg'); if (m) m.textContent = ''; });
tracker/command-center/check.js:5674:        await pg.bringToFront(); await blank(pg); await pg.click('#settings [data-act=sync]');
tracker/command-center/check.js:5675:        await pg.waitForFunction(() => /Synced \d|disagree/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 20000 })
tracker/command-center/check.js:5680:        const pg = await ctx.newPage(); await pg.goto(ROOT4 + '#settings'); await ready(pg);
tracker/command-center/check.js:5681:        if (withChars) { await pg.click('#settings [data-act=first]'); await pg.waitForSelector('#settings [data-set=name][data-id=c1]'); for (let i = 0; i < 100 &
tracker/command-center/check.js:5684:        await pg.waitForFunction(() => /Synced \d/.test((document.querySelector('#settings .set-msg') || {}).textContent || ''), null, { timeout: 20000 }).catch(()
tracker/command-center/check.js:7352:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:7567:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:7605:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:9040:      const PAGES96 = [['home', ''], ['settings', '#settings'], ['submersibles', 'submersibles/'], ['lists', 'lists/'], ['tracker', 'tracker/'], ['atelier', 'ateli
tracker/command-center/check.js:12897:      const PAGES = [['home', ROOT5, '#boot, .ol-hdr .ol-nav a'], ['settings', ROOT5 + '#settings', '#settings [data-set], #s-appearance'], ['tracker', ROOT5 + 't
```
## cloud.js return address
```
26:    if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol) || !f) return (cfgPromise = Promise.resolve(null));
27:    cfgPromise = f(new URL('sync-config.json', ET.CLOUD_BASE || location.href).href, { cache: 'no-cache' }).then(async (r) => {
50:  ET.cloudReturnAddress = function () { return new URL('oauth.html', ET.CLOUD_BASE || location.href).href; };
58:    writeJson('session', 'eveniunt-cloud-back', location.href.split('#')[0] + (ET.CLOUD_BASE ? '#settings' : '')); // oauth.html returns where the sign-in started
59:    const q = new URLSearchParams({ client_id: cfg.clientId, response_type: 'code', redirect_uri: ET.cloudReturnAddress(), response_mode: 'query', scope: SCOPES,
61:    location.assign(cfg.authority + '/authorize?' + q.toString());
82:    const j = await helper(cfg, fetchImpl || globalThis.fetch, '/connect', { code: ret.code, verifier: pk.verifier, redirect_uri: ET.cloudReturnAddress() });
```
## ui.js cloud and HOSTED
```
1156:    var s = ST.sync.drive, cs = ET.cloudState(), ok = HOSTED && CLOUD.cfg;
1219:    if (!HOSTED || !ET.cloudState().device) { cloudIdle(); return; }
1237:    if (document.visibilityState === 'hidden') { if (ET.hasPendingSave()) ET.saveState(ST, true); if (HOSTED && ET.cloudState().device) syncCloud(false); }
1238:    else { checkOtherTab(); if (HOSTED && ET.cloudState().device && !ET.cloudState().key) syncCloud(false); } // back to the front after the hour: a fresh key, quietly
```

# Result: B1a
Status: DONE
Head commit: 4554e02d724bc104e9a7d1bc7bf692c7c95a3b2f
Files changed: docs/tracker-move/build-1-facts.md
## Steps
0: ran `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor a78937f1ee2c686c704f77774afee4d822b2d429 HEAD && echo BASE_OK` ->
```
BASE_OK
```
0b: ran `npm ci` then `ls node_modules/playwright/package.json` then `npx playwright install chromium` ->
```
NPM_CI_EXIT=0
node_modules/playwright/package.json
PW_INSTALL_EXIT=0
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to <repo>
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` (the remedy `npx playwright install --with-deps chromium` came first, exit code 0) ->
```
BROWSER_OK
```
1: ran `git status --porcelain` ->
```
(no output)
```
2: ran `npm run build` ->
```
lists cross-check with the Atelier: compared 13892, agreed 13892, no hand-over 0
lists books: 110 of 110 master books map to a Tracker entry
lists/data.js: plain 3001169 bytes, packed 717556 bytes; kept packed
command-center/site build faccab51287c 3202.4 KB, 81 files
Submersibles module page with save.js and shell.css: 631.1 KB
```
2b: ran `git status --porcelain` after the build ->
```
(no output)
```
3: ran `npm run test:unit 2>&1 | tail -n 15` ->
```
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7611.056497
```
4: ran `npm run test:browser 2>&1 | tail -n 30` ->
```
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 25536.986233
```
5: ran `node -e "const m=require('./tracker/command-center/evidence/checks.json');const ids=m.results.map(c=>c.id);console.log(['C196','C197','C198','C199','C200','C201','C202','C240','C245','C246','C247','C248'].map(i=>i+':'+ids.includes(i)).join(' '))"` ->
```
C196:true C197:true C198:true C199:true C200:true C201:true C202:true C240:true C245:false C246:false C247:false C248:false
```
6: ran `node -e "const d=require('./tracker/data/tracker-data.json');...console.log('mounts groups',m.g.length,'has xp',JSON.stringify(m).includes('\"xp\"'))"` ->
```
sections 150 entries 48652
most groups [["craft-goldsmith",121,2254],["craft-alchemist",119,1627],["craft-carpenter",117,1588],["craft-blacksmith",115,1968],["craft-weaver",113,2004]]
mounts groups 6 has xp false
```
7a: ran `grep -n "migrateAliases" tracker/src/app/ui.js | cut -c1-200` ->
```
1046:          ET.migrateAliases(IDX, ST); // a starting class learned from the save puts first class quest ticks on its route
1178:    var synced = function (msg) { ET.migrateAliases(IDX, ST); ST.sync.backupAt = Date.now(); ET.saveState(ST, true); render(); CLOUD.last = 'Synced at ' + new Date().toLocaleTimeString([], { hour
1247:      if (st && st.updated > ST.updated && !ET.hasPendingSave()) { ET.acceptLoaded(); ST = st; ET.migrateAliases(IDX, ST); render(); toast('Updated with changes made in another window'); }
1256:    ET.migrateAliases(IDX, ST); render(); toast('Combined with changes made in another window');
1312:      ST = st; if (ET.migrateAliases(IDX, ST)) save(); afterBoot();
```
7b: ran `sed -n '1,40p' tracker/src/app/ui.js | cut -c1-200` ->
```
  function load() { try { return JSON.parse(localStorage.getItem(PREF_KEY) || 'null'); } catch (e) { return null; } }
  var S = { theme: (load() || {}).theme || 'system', look: null };
  var UI = Object.assign({ view: 'home', sec: null, mode: 'tick', filter: 'all', folded: {}, open: {}, showX: true }, (load() || {}).ui || {});
  if (['all', 'missing', 'done', 'unob'].indexOf(UI.filter) < 0) UI.filter = 'all';
  UI.q = ''; UI.find = ''; UI.mode = 'tick'; // the "does not apply" mode is for one sitting: a plain click always means done after a reload
```
7c: ran `grep -n "function boot\|boot(\|DOMContentLoaded\|loadState" tracker/src/app/ui.js | cut -c1-200` ->
```
1246:    ET.loadState(true).then(function (st) {
1310:  ET.loadState().then(function (st) {
```
8a: ran `grep -n "HOSTED\|IN_CC" tracker/src/app/ui.js | cut -c1-200` ->
```
1219:    if (!HOSTED || !ET.cloudState().device) { cloudIdle(); return; }
1224:    if (!HOSTED) return;
1237:    if (document.visibilityState === 'hidden') { if (ET.hasPendingSave()) ET.saveState(ST, true); if (HOSTED && ET.cloudState().device) syncCloud(false); }
1238:    else { checkOtherTab(); if (HOSTED && ET.cloudState().device && !ET.cloudState().key) syncCloud(false); } // back to the front after the hour: a fresh key, quietly
1345:    if (!HOSTED || !('serviceWorker' in navigator)) return;
```
8b: ran `grep -n "dist\|single\|HOSTED\|file:" tracker/command-center/build.js | cut -c1-200 | head -40` ->
```
114:  // single values are those of the item's lowest-level spot (the plan-free choice); the page's chosen spot (LISTS.chosenSpot)
128:  if (books.missing.length) throw new Error('lists books: no single Tracker entry of the same name for the book item(s) ' + books.missing.join(', '));
```
9a: ran `grep -rl "countGone" tracker crafting --include=*.html --include=*.js --exclude-dir=node_modules --exclude-dir=data` ->
```
tracker/dist/eveniunt-tracker.html
tracker/command-center/site/core/model.js
tracker/command-center/site/core/merge.js
tracker/command-center/check.js
tracker/tests/core.test.js
```
9b: ran `grep -rl "countLimited" tracker crafting --include=*.html --include=*.js --exclude-dir=node_modules --exclude-dir=data` ->
```
tracker/dist/eveniunt-tracker.html
tracker/command-center/site/core/model.js
tracker/command-center/site/core/merge.js
tracker/command-center/check.js
tracker/tests/core.test.js
```
10: ran `grep -n "validateState\|threeWay\|applyMerge\|SETTINGS" tracker/tests/core.test.js | cut -c1-200 | head -40` ->
```
2039:  assert.ok(apply(renamed, ET.threeWay(port(base), port(renamed), port(removed)), {}).subs.s1);
2040:  assert.ok(!apply(removed, ET.threeWay(port(base), port(removed), port(renamed)), {}).fcs.f1);
2046:    const out = apply(removedAll, ET.threeWay(port(base), port(removedAll), port(added)), {});
2056:    const res = ET.threeWay(port(base), port(both), port(gone));
2156:  const pc = ET.newState(['A', 'B']); pc.modules = JSON.parse(JSON.stringify(MODS)); ET.validateState(pc);
```
11: ran `grep -n "settings\|Settings\|Appearance\|transfer code\|load-backup" tracker/tests/ui.test.js | cut -c1-200 | head -60` ->
```
738:test('live pages: Up Now, Big Fish, Ocean Fishing, Timers, Field Monsters, Gold Saucer and Notifications render; settings stay', async () => {
759:  assert.ok(await page.evaluate(() => window.__tracker.UI.live.notify.on && window.__tracker.UI.live.hide && window.__tracker.UI.live.watch.length === 1), 'Live settings survive a reload');
890:  assert.equal(await same(), null, 'all 8 characters arrive exactly (characters, ticks, marks, levels, choices, settings)');
899:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
904:  await page.click('[data-act=settings]'); await page.click('[data-tab=data]');
```
12: ran `grep -n "Settings\|#settings\|openSettings\|data-tab" tracker/command-center/check.js | cut -c1-200 | head -60` ->
```
1225:      // C37 and C38: another page adds a free company; Settings sets the night rule; the other page renames it (C37) or
1226:      // removes it (C38); Settings changes a name: the other page's newer change wins
1233:        await openSettings(page); await first(page);
1241:        record(id, 'Main Settings open; another page adds a free company, Settings sets the night rule, the other page ' + title + ', Settings changes a name: the whole stored record is the other
1245:      // C39: the Tracker in another tab ticks an entry; Settings adds a free company; the Tracker unticks it; Settings changes a name
```
13: ran `grep -rn "#settings" tracker/src tracker/command-center/src tracker/tests tracker/command-center/check.js | cut -c1-200` ->
```
tracker/command-center/check.js:7352:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:7567:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:7605:          await page.goto(ROOT5 + '#settings'); await page.waitForSelector('#s-appearance .look-card');
tracker/command-center/check.js:9040:      const PAGES96 = [['home', ''], ['settings', '#settings'], ['submersibles', 'submersibles/'], ['lists', 'lists/'], ['tracker', 'tracker/'], ['atelier', 'ateli
tracker/command-center/check.js:12897:      const PAGES = [['home', ROOT5, '#boot, .ol-hdr .ol-nav a'], ['settings', ROOT5 + '#settings', '#settings [data-set], #s-appearance'], ['tracker', ROOT5 + 't
```
14a: ran `grep -n "redirect\|origin\|file:\|protocol\|HOSTED\|location" tracker/src/core/cloud.js | cut -c1-200 | head -40` ->
```
50:  ET.cloudReturnAddress = function () { return new URL('oauth.html', ET.CLOUD_BASE || location.href).href; };
58:    writeJson('session', 'eveniunt-cloud-back', location.href.split('#')[0] + (ET.CLOUD_BASE ? '#settings' : '')); // oauth.html returns where the sign-in started
59:    const q = new URLSearchParams({ client_id: cfg.clientId, response_type: 'code', redirect_uri: ET.cloudReturnAddress(), response_mode: 'query', scope: SCOPES,
61:    location.assign(cfg.authority + '/authorize?' + q.toString());
82:    const j = await helper(cfg, fetchImpl || globalThis.fetch, '/connect', { code: ret.code, verifier: pk.verifier, redirect_uri: ET.cloudReturnAddress() });
```
14b: ran `grep -n "HOSTED\|file:" tracker/src/app/ui.js | grep -i "cloud\|sign\|sync" | cut -c1-200` ->
```
1156:    var s = ST.sync.drive, cs = ET.cloudState(), ok = HOSTED && CLOUD.cfg;
1219:    if (!HOSTED || !ET.cloudState().device) { cloudIdle(); return; }
1237:    if (document.visibilityState === 'hidden') { if (ET.hasPendingSave()) ET.saveState(ST, true); if (HOSTED && ET.cloudState().device) syncCloud(false); }
1238:    else { checkOtherTab(); if (HOSTED && ET.cloudState().device && !ET.cloudState().key) syncCloud(false); } // back to the front after the hour: a fresh key, quietly
```
15: ran `git rev-parse HEAD` ->
```
64f7f8439fd04b052dbbc18ebc2dce4ab5b0aea9
```
## Acceptance
`grep -c '^## ' docs/tracker-move/build-1-facts.md` ->
```
19
```
`git status --porcelain` ->
```
?? docs/tracker-move/build-1-facts.md
```
`grep -c '/home/\|/workspace/' docs/tracker-move/build-1-facts.md` ->
```
0
```
## Self-check
- [x] Step 0c ran. The browser started, so steps 3 and 4 are the real runs and the status is DONE.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] Every step 2 to 15 has its heading and its output in the facts file (19 headings).
- [x] Only `docs/tracker-move/build-1-facts.md` and the result file were created; no built file is committed.
- [x] No personal data, key or token, no private path.
## Cannot meet
none
## Notes
The clone was shallow and step 0 failed on `git merge-base` because the base commit was not in it; the remedy of section 3 was run once (`git fetch --unshallow --no-tags origin`) and the same command then printed `BASE_OK`.
The browser did not start at first: `chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`, process exit code 127. The remedy of step 0c was run (`npx playwright install --with-deps chromium`, exit code 0, about 97 packages) and the node command then printed `BROWSER_OK`. No proxy, relay or network workaround was set up.
The first attempt at step 4 was killed by the 570-second limit of this sandbox's command runner while the first test file was still running; `npm run test:browser` was started again from the beginning and ran to the end with exit code 0, and the copy in the facts file is the tail of that complete run.
`npm run test:browser` rewrote a tracked file, `crafting/tests/screenshots/phone-crafting.png` (a regenerated screenshot). Per section 5 it was not committed: it was restored with `git checkout -- crafting/tests/screenshots/phone-crafting.png`. This is a finding, not a change of this job.
`npm run build` changed no tracked file (`git status --porcelain` was empty after it).
The facts file holds the outputs as printed; nothing in them was interpreted.
The only match of `/home/` or `/workspace/` in this result file is the text of the acceptance command itself (its grep pattern); the facts file it checks prints 0. No private path appears anywhere in the facts file or here.

// Targeted independent re-verification of the D25 restore/confirmation coverage and the
// D20-D27 mount() checks, with a corrected asynchronous harness.
// Assignment: ASG-20261215-cosmic-targeted-acceptance-vibe-work-005 (Vibe Work, GLM 5.3).
//
// T1  reproduces the assignment-004 D25 false pass with the original synchronous-finally
//     harness and proves, with call counters, that it was a false pass (zero confirm calls,
//     lock bypassed on the accepted restore).
// T2  demonstrates a GENUINE canceled restoration with the corrected harness (one real
//     confirmation dialog answered "no", persisted bytes untouched, active character and
//     status unchanged, no lock request for the canceled import).
// T3  demonstrates a GENUINE accepted restoration with a distinct backup (second dialog
//     answered "yes", the restore goes through Web Locks, persisted bytes become exactly
//     the backup bytes, active character switches to the backup's active, status updates,
//     and an independent fresh store reads the restored save back byte-identically).
// T4  negative control: with no confirmation function available at all, the import fails
//     closed (refused + surfaced) and the data is unchanged -> a hypothetical app change
//     that silently skipped confirmation would change bytes and FAIL this class of check.
// T5  negative control: with the lock unavailable during the accepted import, the restore
//     is refused and the data is unchanged; the T3 lock-count assertion (requests === 2)
//     detects a lock bypass in the happy path.
// T6  re-executes the 004 D20, D21, D22, D23, D24, D26 and D27 checks with the corrected
//     harness and instrumented lock counts.
//
// Run: node targeted-restore.test.js   (from this directory)
'use strict';
const L = require('./lib-corrected');
const P = L.P;

(async () => {
  // ---------- T1: reproduce the 004 D25 false pass ----------
  await L.run('T1: 004 D25 pattern (synchronous-finally harness) reproduces the documented false pass', async () => {
    const locks = L.lockEnv({ grant: true });
    const confirm = L.confirmEnv([false, true]);
    const storage = L.memStorage();
    await L.buggyWithGlobals({
      localStorage: storage,
      navigator: locks.navigator,
      addEventListener: () => {},
      confirm: confirm.confirm,
      location: {},
    }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Original';
      await doc._els.get('profile-create').onclick();
      const backupStore = P.store(L.memStorage(), L.index);
      backupStore.create('FromBackup');
      doc._els.get('profile-transfer').value = JSON.stringify(backupStore.read());
      const bytesBefore = storage._raw();
      await doc._els.get('profile-import').onclick(); // intended "cancel"
      // The 004 assertions passed here -- vacuously:
      L.eq(api.active().name, 'Original');
      // Instrumented proof that this was a false pass:
      L.eq(confirm.counter.calls, 0, 'no confirmation dialog was exercised');
      L.eq(doc._els.get('profile-status').textContent, 'Import refused: root.confirm is not a function');
      L.eq(storage._raw(), bytesBefore, 'bytes unchanged because the import crashed, not because it was canceled');
      globalThis.confirm = () => true; // what the 004 test did next
      await doc._els.get('profile-import').onclick();
      L.eq(api.active().name, 'FromBackup');
      L.eq(confirm.counter.calls, 0, 'the accepted restore never touched the mocked dialog either');
      L.eq(locks.counter.requests, 1, 'the accepted restore bypassed Web Locks (fallback path)');
      delete globalThis.confirm; // clean up the leaked global
    });
  });

  // ---------- T2: genuine canceled restoration ----------
  await L.run('T2: corrected harness -- genuine canceled restore (distinct backup, one real dialog)', async () => {
    const locks = L.lockEnv({ grant: true });
    const confirm = L.confirmEnv([false]);
    const storage = L.memStorage();
    await L.withGlobals({
      localStorage: storage,
      navigator: locks.navigator,
      addEventListener: () => {},
      confirm: confirm.confirm,
      location: {},
    }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Original';
      await doc._els.get('profile-create').onclick();
      L.eq(doc._els.get('profile-status').textContent, 'Character created.');
      const bytesBefore = storage._raw();
      // A distinct backup: two characters with their own stats, relic and mission records.
      const backupStore = P.store(L.memStorage(), L.index);
      backupStore.create('Backup One');
      backupStore.saveStats('CRP', { level: 91, craftsmanship: 5001, control: 4801, cp: 601, manipulation: true, heartAndSoul: false, quickInnovation: false, cosmicTool: false });
      backupStore.saveRelic('MIN', { stage: 4, data: [10, null, 0, null, null, null, null] });
      backupStore.record(496, 'gold');
      backupStore.create('Backup Two');
      const backupText = JSON.stringify(backupStore.read());
      L.ok(backupText !== bytesBefore, 'backup must differ from the live save');
      doc._els.get('profile-transfer').value = backupText;
      await doc._els.get('profile-import').onclick(); // dialog answered "no"
      L.eq(confirm.counter.calls, 1, 'exactly one confirmation dialog, genuinely answered');
      L.ok(confirm.counter.messages[0].includes('Replace all 1 local Cosmic character(s) with 2 from this backup'), 'dialog message describes the replacement');
      L.eq(locks.counter.requests, 1, 'canceled import requests no lock (create only)');
      L.eq(storage._raw(), bytesBefore, 'persisted bytes untouched by the canceled restore');
      L.eq(api.active().name, 'Original', 'active character unchanged');
      L.eq(doc._els.get('profile-status').textContent, 'Character created.', 'a cancel is silent: no error status');
      // Readback through a fresh store on the same bytes:
      L.eq(P.store(storage, L.index).read().characters.map(c => c.name), ['Original']);
    });
  });

  // ---------- T3: genuine accepted restoration ----------
  await L.run('T3: corrected harness -- accepted restore through Web Locks with byte-identical readback', async () => {
    const locks = L.lockEnv({ grant: true });
    const confirm = L.confirmEnv([false, true]);
    const storage = L.memStorage();
    await L.withGlobals({
      localStorage: storage,
      navigator: locks.navigator,
      addEventListener: () => {},
      confirm: confirm.confirm,
      location: {},
    }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Original';
      await doc._els.get('profile-create').onclick();
      const backupStore = P.store(L.memStorage(), L.index);
      backupStore.create('Backup One');
      backupStore.saveStats('CRP', { level: 91, craftsmanship: 5001, control: 4801, cp: 601, manipulation: true, heartAndSoul: false, quickInnovation: false, cosmicTool: false });
      backupStore.saveRelic('MIN', { stage: 4, data: [10, null, 0, null, null, null, null] });
      backupStore.record(496, 'gold');
      const backupOneId = backupStore.active().id;
      backupStore.create('Backup Two');
      backupStore.switch(backupOneId); // the backup's own active character is Backup One
      const backupText = JSON.stringify(backupStore.read());
      doc._els.get('profile-transfer').value = backupText;
      await doc._els.get('profile-import').onclick(); // dialog 1 -> "no" (cancel)
      await doc._els.get('profile-import').onclick(); // dialog 2 -> "yes" (accept)
      L.eq(confirm.counter.calls, 2, 'two genuine dialogs: one canceled, one accepted');
      L.eq(locks.counter.requests, 2, 'create + accepted restore both went through Web Locks');
      L.eq(locks.counter.granted, 2);
      L.ok(locks.counter.names.every(n => n === P.KEY), 'lock name is the save key');
      L.eq(storage._raw(), backupText, 'persisted bytes are now exactly the backup save');
      L.eq(api.active().name, 'Backup One', "the backup's own active character is restored as active");
      L.eq(doc._els.get('profile-status').textContent, 'Cosmic backup imported.');
      // Independent readback: a fresh store over the same bytes returns the backup save.
      const reopened = P.store(storage, L.index);
      L.eq(reopened.read(), backupStore.read(), 'full deep readback equality');
      L.eq(reopened.active().stats.CRP.craftsmanship, 5001);
      L.eq(reopened.active().relic.MIN.stage, 4);
      L.eq(reopened.active().missions, { '496': { medal: 'gold' } });
      L.eq(reopened.read().characters.map(c => c.name), ['Backup One', 'Backup Two']);
    });
  });

  // ---------- T4: negative control, missing confirmation ----------
  await L.run('T4: negative control -- no confirmation function: import fails closed, data unchanged', async () => {
    const locks = L.lockEnv({ grant: true });
    const storage = L.memStorage();
    await L.withGlobals({
      localStorage: storage,
      navigator: locks.navigator,
      addEventListener: () => {},
      confirm: undefined, // no dialog available at all
      location: {},
    }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Original';
      await doc._els.get('profile-create').onclick();
      const bytesBefore = storage._raw();
      const backupStore = P.store(L.memStorage(), L.index);
      backupStore.create('Intruder');
      doc._els.get('profile-transfer').value = JSON.stringify(backupStore.read());
      await doc._els.get('profile-import').onclick();
      L.eq(storage._raw(), bytesBefore, 'nothing replaced without a working confirmation');
      L.eq(api.active().name, 'Original');
      L.ok(doc._els.get('profile-status').textContent.startsWith('Import refused:'), 'refusal is surfaced: ' + doc._els.get('profile-status').textContent);
      // Detection capability: an app that silently skipped confirmation would have changed
      // the bytes above and failed this check.
    });
  });

  // ---------- T5: negative control, lock unavailable during the accepted restore ----------
  await L.run('T5: negative control -- lock unavailable during accepted import: restore refused, data unchanged', async () => {
    const locks = L.lockEnv({ grant: true });
    const confirm = L.confirmEnv([true]);
    const storage = L.memStorage();
    await L.withGlobals({
      localStorage: storage,
      navigator: locks.navigator,
      addEventListener: () => {},
      confirm: confirm.confirm,
      location: {},
    }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Original';
      await doc._els.get('profile-create').onclick();
      const bytesBefore = storage._raw();
      const backupStore = P.store(L.memStorage(), L.index);
      backupStore.create('Newer');
      doc._els.get('profile-transfer').value = JSON.stringify(backupStore.read());
      locks.counter.grant = false; // the lock is now held by another page
      await doc._els.get('profile-import').onclick(); // dialog -> "yes", but lock unavailable
      L.eq(confirm.counter.calls, 1);
      L.eq(locks.counter.requests, 2, 'the restore did request the lock');
      L.eq(locks.counter.granted, 1, 'but it was not granted');
      L.eq(storage._raw(), bytesBefore, 'persisted bytes untouched');
      L.eq(api.active().name, 'Original', 'active character unchanged');
      L.eq(doc._els.get('profile-status').textContent, 'Not saved: Another page is saving. Try again or reload.');
      // Detection capability: an app that bypassed the lock would have replaced the bytes
      // and failed this check; T3's requests === 2 assertion catches the silent-bypass case.
    });
  });

  // ---------- T6: D20-D24, D26, D27 re-executed with the corrected harness ----------
  await L.run('T6a (004 D20): lock granted -> write proceeds, lock requested and granted once', async () => {
    const locks = L.lockEnv({ grant: true });
    const confirm = L.confirmEnv([true]);
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: confirm.confirm, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Lock OK';
      await doc._els.get('profile-create').onclick();
      L.eq(doc._els.get('profile-status').textContent, 'Character created.');
      L.eq(api.active().name, 'Lock OK');
      L.eq(locks.counter.requests, 1);
      L.eq(locks.counter.granted, 1);
    });
  });

  await L.run('T6b (004 D21): lock unavailable -> write refused, no partial state', async () => {
    const locks = L.lockEnv({ grant: false });
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Blocked';
      await doc._els.get('profile-create').onclick();
      L.ok(doc._els.get('profile-status').textContent.startsWith('Not saved: Another page is saving'));
      L.eq(api.active(), null);
      L.eq(locks.counter.requests, 1);
      L.eq(locks.counter.granted, 0);
    });
  });

  await L.run('T6c (004 D22): SecurityError -> non-atomic fallback write proceeds', async () => {
    const locks = L.lockEnv({ rejectName: 'SecurityError' });
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Fallback';
      await doc._els.get('profile-create').onclick();
      L.eq(doc._els.get('profile-status').textContent, 'Character created.');
      L.eq(api.active().name, 'Fallback');
      L.eq(locks.counter.requests, 1);
      L.eq(locks.counter.granted, 0);
    });
  });

  await L.run('T6d (004 D23): other lock errors still fail the write', async () => {
    const locks = L.lockEnv({ rejectName: 'AbortError' });
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Nope';
      await doc._els.get('profile-create').onclick();
      L.ok(doc._els.get('profile-status').textContent.startsWith('Not saved: AbortError'));
      L.eq(api.active(), null);
    });
  });

  await L.run('T6e (004 D24): concurrent attempts serialize via the busy flag', async () => {
    const locks = L.lockEnv({ grant: true, delay: 20 });
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {}, setTimeout: f => L.realSetTimeout(f, 0) }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'First';
      const inFlight = doc._els.get('profile-create').onclick();
      doc._els.get('profile-name').value = 'Second';
      await doc._els.get('profile-create').onclick(); // second attempt while first in flight
      L.eq(doc._els.get('profile-status').textContent, 'Another save is in progress. Try again.');
      await inFlight;
      L.eq(api.active().name, 'First');
      L.eq(locks.counter.requests, 1, 'the busy refusal never reaches the lock');
      L.eq(locks.counter.granted, 1);
    });
  });

  await L.run('T6f (004 D26): export refused while a save is in progress; works afterwards', async () => {
    const locks = L.lockEnv({ grant: true, delay: 20 });
    await L.withGlobals({ localStorage: L.memStorage(), navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {}, setTimeout: f => L.realSetTimeout(f, 0) }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'Busy';
      const inFlight = doc._els.get('profile-create').onclick();
      doc._els.get('profile-export').onclick(); // during save
      L.eq(doc._els.get('profile-status').textContent, 'A save is in progress. Export after it finishes.');
      await inFlight;
      doc._els.get('profile-export').onclick();
      L.ok(doc._els.get('profile-transfer').value.includes('Busy'));
      L.eq(api.active().name, 'Busy');
    });
  });

  await L.run('T6g (004 D27): unreadable storage reports blocked without overwriting', async () => {
    await L.withGlobals({ localStorage: L.memStorage('not json at all'), addEventListener: () => {}, confirm: () => true, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      L.eq(api.active(), null);
      L.ok(doc._els.get('profile-status').textContent.includes('could not be read'));
    });
  });

  const s = L.summary('targeted-restore');
  console.log(JSON.stringify(s, null, 1));
  process.exit(s.failed ? 1 : 0);
})();

// Independent all-eleven-job verification for ASG-20261215-cosmic-targeted-acceptance-vibe-work-005
// (Vibe Work, GLM 5.3). Reviewer-owned code; shares no code with the developer's tests.
//
// Corrects and extends assignment 004's D8, which exercised only CRP and MIN stats shapes,
// while the 004 report claimed "stats validation per job (all 11 jobs)". This suite:
//   J1  per-job field semantics for all eleven jobs (CRP BSM ARM GSM LTW WVR ALC CUL MIN BTN FSH):
//       each job accepts exactly its own valid stat shape and rejects the other family's
//       fields, extra fields and missing fields;
//   J2  two characters with distinguishable valid job-specific stats and relic records for
//       all eleven jobs: no cross-job leakage, no cross-character leakage, mission isolation;
//   J3  persistence and reload: the raw persisted bytes carry every job's data and a fresh
//       store over the same bytes reads everything back identically;
//   J4  backup restoration: export/import round trip restores all eleven jobs exactly and
//       preserves unknown-versus-zero semantics through the round trip;
//   J5  mount()-level UI save paths write per-job stats through the real element handlers.
//
// Run: node all-jobs.test.js   (from this directory)
'use strict';
const L = require('./lib-corrected');
const P = L.P;
const CRAFT = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
const GATHER = ['MIN', 'BTN', 'FSH'];
const JOBS = [...CRAFT, ...GATHER];

function alphaStats(i, job) {
  return CRAFT.includes(job)
    ? { level: 90 + i, craftsmanship: 5000 + i, control: 4800 + i, cp: 600 + i, manipulation: i % 2 === 0, heartAndSoul: i % 3 === 0, quickInnovation: i % 2 === 1, cosmicTool: i % 5 === 0 }
    : { level: 100, gathering: 5000 + i, perception: 4800 + i, gp: 900 + i };
}
function betaStats(i, job) {
  return CRAFT.includes(job)
    ? { level: 80 + i, craftsmanship: 4000 + i, control: 3800 + i, cp: 500 + i, manipulation: false, heartAndSoul: false, quickInnovation: false, cosmicTool: false }
    : { level: 90, gathering: 4000 + i, perception: 3800 + i, gp: 800 + i };
}

(async () => {
  await L.run('J1: all eleven jobs accept only their own valid stat shape (corrects 004 D8 CRP/MIN-only coverage)', async () => {
    L.eq(JOBS.length, 11);
    L.eq([...P.craftJobs, ...P.gatherJobs], JOBS);
    for (const [i, job] of JOBS.entries()) {
      const valid = alphaStats(i, job);
      L.eq(P.statsOK(job, valid), true, job + ' must accept its own stats');
      const wrongFamily = betaStats(i, CRAFT.includes(job) ? 'MIN' : 'CRP');
      L.eq(P.statsOK(job, wrongFamily), false, job + ' must reject the other family\'s fields');
      L.eq(P.statsOK(job, { ...valid, extra: 1 }), false, job + ' must reject extra fields');
      const missing = { ...valid }; delete missing[Object.keys(valid)[1]];
      L.eq(P.statsOK(job, missing), false, job + ' must reject missing fields');
      if (CRAFT.includes(job)) {
        L.eq(P.statsOK(job, { ...valid, manipulation: 1 }), false, job + ' flags must be boolean');
      } else {
        L.eq(P.statsOK(job, { ...valid, gp: -1 }), false, job + ' gp must be >= 0');
      }
    }
    let threw = false;
    try { P.statsOK('XX', {}); } catch { threw = true; }
    L.eq(threw, true, 'unknown job must throw');
  });

  await L.run('J2: two characters hold distinguishable all-eleven-job records without cross-job or cross-character leakage', async () => {
    const storage = L.memStorage();
    const db = P.store(storage, L.index);
    db.create('Alpha'); const alpha = db.active().id;
    const aStats = {}, aRelic = {};
    for (const [i, job] of JOBS.entries()) {
      const s = alphaStats(i, job);
      const r = { stage: i, data: [i, null, 0, i * 2, null, null, 0] }; // unknown/zero mix
      db.saveStats(job, s); db.saveRelic(job, r);
      aStats[job] = s; aRelic[job] = r;
    }
    db.record(496, 'gold');
    L.eq(db.active().stats, aStats);
    L.eq(db.active().relic, aRelic);
    db.create('Beta'); const beta = db.active().id;
    L.eq(db.active().stats, {});
    L.eq(db.active().relic, {});
    L.eq(db.active().missions, {});
    const bStats = {}, bRelic = {};
    for (const [i, job] of JOBS.entries()) {
      const s = betaStats(i, job);
      const r = { stage: 19 - i, data: [i * 3, 0, null, 0, i, null, 0] };
      db.saveStats(job, s); db.saveRelic(job, r);
      bStats[job] = s; bRelic[job] = r;
    }
    L.eq(db.active().stats, bStats);
    L.eq(db.active().relic, bRelic);
    db.switch(alpha);
    L.eq(db.active().stats, aStats, 'Alpha eleven-job stats intact');
    L.eq(db.active().relic, aRelic, 'Alpha eleven-job relics intact');
    L.eq(db.active().missions, { '496': { medal: 'gold' } });
    for (const job of JOBS) {
      L.eq(db.active().stats[job], aStats[job], job + ' stats leaked');
      L.eq(db.active().relic[job], aRelic[job], job + ' relic leaked');
    }
    db.switch(beta);
    for (const job of JOBS) {
      L.eq(db.active().stats[job], bStats[job], job + ' Beta stats wrong');
      L.eq(db.active().relic[job], bRelic[job], job + ' Beta relic wrong');
    }
    L.eq(db.active().missions, {}, 'Beta has no mission records');
  });

  await L.run('J3: all-eleven-job data persists in raw bytes and survives reload', async () => {
    const storage = L.memStorage();
    const db = P.store(storage, L.index);
    db.create('Alpha');
    const aStats = {}, aRelic = {};
    for (const [i, job] of JOBS.entries()) {
      const s = alphaStats(i, job);
      const r = { stage: i, data: [i, null, 0, i * 2, null, null, 0] };
      db.saveStats(job, s); db.saveRelic(job, r);
      aStats[job] = s; aRelic[job] = r;
    }
    const raw = storage._raw();
    for (const job of JOBS) {
      L.ok(raw.includes('"' + job + '"'), job + ' present in persisted bytes');
      L.ok(raw.includes(String(aStats[job][Object.keys(aStats[job])[1]])), job + ' distinct value present');
    }
    const reopened = P.store(storage, L.index);
    L.eq(reopened.read(), db.read(), 'fresh store reads the identical save');
    L.eq(reopened.active().stats, aStats);
    L.eq(reopened.active().relic, aRelic);
  });

  await L.run('J4: backup export/import restores all eleven jobs exactly, preserving unknown-vs-zero', async () => {
    const storage = L.memStorage();
    const db = P.store(storage, L.index);
    db.create('Alpha');
    const aStats = {}, aRelic = {};
    for (const [i, job] of JOBS.entries()) {
      const s = alphaStats(i, job);
      const r = { stage: 8, data: [100, null, 0, 200, null, null, 0] }; // uniform stage for progress checks
      db.saveStats(job, s); db.saveRelic(job, r);
      aStats[job] = s; aRelic[job] = r;
    }
    const backup = db.export();
    db.create('Beta'); // diverge the live save from the backup
    db.saveStats('CRP', betaStats(0, 'CRP'));
    L.ok(JSON.stringify(db.read()) !== backup, 'live save diverged from backup');
    db.import(backup); // accepted restore (store-level; the dialog/lock path is T2/T3)
    L.eq(storage._raw(), JSON.stringify(JSON.parse(backup)), 'persisted bytes equal the backup save');
    L.eq(db.active().name, 'Alpha');
    for (const job of JOBS) {
      L.eq(db.active().stats[job], aStats[job], job + ' stats restored');
      L.eq(db.active().relic[job], aRelic[job], job + ' relic restored');
    }
    // Unknown-vs-zero semantics survive the round trip, per job:
    const next = P.stages[9];
    for (const job of JOBS) {
      const pr = P.relicProgress(db.active().relic[job]);
      L.eq(pr.next.name, next.name, job + ' next stage');
      L.eq(pr.remaining[0], Math.max(0, next.requirements[0] - 100), job + ' known value subtracted');
      L.eq(pr.remaining[1], null, job + ' unknown stays unknown');
      L.eq(pr.remaining[2], next.requirements[2], job + ' zero yields full remaining');
      L.eq(pr.remaining[3], Math.max(0, next.requirements[3] - 200), job + ' second known value subtracted');
    }
    // And the reloaded bytes preserve the distinction too:
    const reopened = P.store(storage, L.index);
    L.eq(reopened.active().relic, aRelic);
  });

  await L.run('J5: mount()-level UI paths save per-job stats through the real handlers', async () => {
    const locks = L.lockEnv({ grant: true });
    const storage = L.memStorage();
    await L.withGlobals({ localStorage: storage, navigator: locks.navigator, addEventListener: () => {}, confirm: () => true, location: {} }, async () => {
      const doc = L.fakeDocument();
      const api = P.mount(doc, L.craft, L.gather);
      doc._els.get('profile-name').value = 'UI';
      await doc._els.get('profile-create').onclick();
      // Gather-job stats through the gather editor (defaults to MIN):
      doc._els.get('profile-level').value = '100';
      doc._els.get('profile-gathering').value = '5432';
      doc._els.get('profile-perception').value = '4321';
      doc._els.get('profile-gp').value = '987';
      await doc._els.get('profile-gather-save').onclick();
      L.eq(doc._els.get('profile-status').textContent, 'Gathering stats saved for MIN.');
      L.eq(api.gatherStats('MIN'), { level: 100, gathering: 5432, perception: 4321, gp: 987 });
      // Switch the select to BTN: same handlers, different job, no leakage:
      doc._els.get('profile-gather-job').value = 'BTN';
      doc._els.get('profile-level').value = '99';
      doc._els.get('profile-gathering').value = '4444';
      doc._els.get('profile-perception').value = '3333';
      doc._els.get('profile-gp').value = '777';
      await doc._els.get('profile-gather-save').onclick();
      L.eq(doc._els.get('profile-status').textContent, 'Gathering stats saved for BTN.');
      L.eq(api.gatherStats('BTN'), { level: 99, gathering: 4444, perception: 3333, gp: 777 });
      L.eq(api.gatherStats('MIN'), { level: 100, gathering: 5432, perception: 4321, gp: 987 }, 'MIN untouched by the BTN save');
      // Craft-job stats through the exposed api (goes through the same lock/attempt path):
      L.ok(await api.saveCraft('CRP', { level: 90, craftsmanship: 5000, control: 4800, cp: 600, manipulation: true, heartAndSoul: false, quickInnovation: false, cosmicTool: false }));
      L.eq(doc._els.get('profile-status').textContent, 'Crafter stats saved for CRP.');
      const persisted = P.store(storage, L.index).active().stats;
      L.eq(persisted.MIN, { level: 100, gathering: 5432, perception: 4321, gp: 987 });
      L.eq(persisted.BTN, { level: 99, gathering: 4444, perception: 3333, gp: 777 });
      L.eq(persisted.CRP.craftsmanship, 5000);
      L.eq(locks.counter.requests, 4, 'create + MIN save + BTN save + CRP save each requested the lock');
      L.eq(locks.counter.granted, 4);
    });
  });

  const s = L.summary('all-jobs');
  console.log(JSON.stringify(s, null, 1));
  process.exit(s.failed ? 1 : 0);
})();

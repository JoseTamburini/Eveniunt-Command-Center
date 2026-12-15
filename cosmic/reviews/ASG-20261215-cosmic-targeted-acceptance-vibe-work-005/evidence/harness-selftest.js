// Harness self-test for ASG-20261215-cosmic-targeted-acceptance-vibe-work-005.
// Proves the corrected runner cannot produce a successful exit when a check fails:
// this file contains one passing check and one DELIBERATELY failing check, and must
// exit nonzero. Expected output: {"label":"harness-selftest","passed":1,"failed":1,...}
// and exit code 1. Run: node harness-selftest.js ; echo $?
'use strict';
const L = require('./lib-corrected');
(async () => {
  await L.run('selftest passing check', async () => { L.eq(1 + 1, 2); });
  await L.run('selftest DELIBERATE failure (must force exit 1)', async () => { L.eq(1 + 1, 3, 'intentional'); });
  const s = L.summary('harness-selftest');
  console.log(JSON.stringify(s, null, 1));
  process.exit(s.failed ? 1 : 0);
})();

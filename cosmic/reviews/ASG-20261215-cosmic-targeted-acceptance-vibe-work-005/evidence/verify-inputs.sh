#!/bin/sh
# Reproducible input verification for the ASG-20261215-cosmic-targeted-acceptance-vibe-work-005
# reviewer harness. Re-computes git blob SHA-1 (sha1("blob <len>\0" + bytes)) for every file
# the harness executes or loads, and compares against the GitHub-reported blob SHAs of exact
# candidate e3d70610d99ef66a66cb901c54f2f28a7929d714.
set -e
cd "$(dirname "$0")/.."
node - <<'EOF'
const fs = require('fs'), crypto = require('crypto');
const expected = {
  'repo/cosmic/src/profiles.js':   'fa51711d30f9c1161c4bbeefd26ab442329cffc2',
  'repo/cosmic/src/core.js':       '345c23aa91d9ebdd2dbbb1da4f065c6f72956319',
  'repo/cosmic/src/app.js':        '594acb9de28462b594bad94107517f52de628a00',
  'repo/cosmic/src/gathering.js':  '16f950c915c1d5f21ff380fc75493544d550d96f',
  'repo/cosmic/src/companion.html':'4fa8aacd6721b78416008e6c61a17d50d07931db',
  'repo/cosmic/data/gathering.json':'e7db8a2b640d18618720685c74194b370aac7846',
  'repo/cosmic/data/fisher.json': '8bcd2f3a83ff912302932c005c7aa52e550484f7',
  'repo/cosmic/tests/core.test.js':   '8225134c664ace2c37d90b38a1da15ab753c864e',
  'repo/cosmic/tests/runtime.test.js':'835d891affd7a19708d1276447edfdf6d49ccfe4',
};
let allOk = true;
for (const [f, e] of Object.entries(expected)) {
  const c = fs.readFileSync(f);
  const s = crypto.createHash('sha1').update('blob ' + c.length + '\0').update(c).digest('hex');
  const ok = s === e;
  if (!ok) allOk = false;
  console.log((ok ? 'EXACT   ' : 'MISMATCH') + ' ' + f + ' (' + c.length + ' bytes)');
}
console.log(allOk ? 'ALL INPUTS BYTE-EXACT vs candidate e3d70610d99ef66a66cb901c54f2f28a7929d714' : 'INPUT MISMATCH DETECTED');
process.exitCode = allOk ? 0 : 1;
EOF

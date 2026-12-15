# Recorded outputs (reviewer environment: Node v22.23.5, offline sandbox, 2026-12-15)

## verify-inputs.sh
```
EXACT    repo/cosmic/src/profiles.js (17995 bytes)
EXACT    repo/cosmic/src/core.js (11872 bytes)
EXACT    repo/cosmic/src/app.js (17004 bytes)
EXACT    repo/cosmic/src/gathering.js (123831 bytes)
EXACT    repo/cosmic/src/companion.html (12243 bytes)
EXACT    repo/cosmic/data/gathering.json (712406 bytes)
EXACT    repo/cosmic/data/fisher.json (32055 bytes)
EXACT    repo/cosmic/tests/core.test.js (56665 bytes)
EXACT    repo/cosmic/tests/runtime.test.js (55629 bytes)
ALL INPUTS BYTE-EXACT vs candidate e3d70610d99ef66a66cb901c54f2f28a7929d714
```

## node targeted-restore.test.js (exit code must be 0)
```
{
 "label": "targeted-restore",
 "passed": 12,
 "failed": 0,
 "failures": []
}
exit=0
```

## node all-jobs.test.js (exit code must be 0)
```
{
 "label": "all-jobs",
 "passed": 5,
 "failed": 0,
 "failures": []
}
exit=0
```

## node harness-selftest.js (deliberate failure; exit code must be 1)
```
{
 "label": "harness-selftest",
 "passed": 1,
 "failed": 1,
 "failures": [
  "selftest DELIBERATE failure (must force exit 1): intentional: 2 != 3"
 ]
}
exit=1
```

# Developer observations (not independent reviewer evidence)

Fresh GitHub reads on 2026-12-14 local time: main a83d4843767e4c4a5e188c32355af30e10a85b50, development and draft PR #25 head 03d39c1ea3095971cf243ca42615bcfde78ae4c9, 41 commits ahead and zero behind main. PR changed paths limited to cosmic/** and previously authorized .github/workflows/cosmic-companion.yml.

Exact candidate Cosmic run: https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49455842706 ; job 152240515048 concluded success, actual log 60 portable assertions, five browser/Wasm tests passed, zero failures/skips. General Checks https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49455848316 ; job 152240682710 in progress when inspected, build/unit/tuning succeeded, later steps pending. Recheck independently.

Downloaded both exact-candidate artifacts and computed SHA-256 locally:
- HTML ZIP https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49455842706/artifacts/16839704382 : 176d388421c7abed8fa433ba3f15aa865d69928df85d61073caeb4bff7741826
- Evidence ZIP https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49455842706/artifacts/16840630199 : f1d2f189dbc4eb95435024ceee4735eca7c9276aff93a8976e15452455af17ed
- Extracted eveniunt-cosmic.html 9225292 bytes SHA-256 74a70fcf865b50cd06ceaf4b7da85fe9ba752c24aa14137fb7e89f4264617879. Matches evidence sha256.txt; commit.txt matches pinned candidate. Archive hashes match GitHub metadata. Independently reproduce, do not copy as your own verified evidence.
- No additional gameplay or browser/platform tests executed for package preparation. Known coverage gaps recorded in increment 32 of cosmic/README.md. No release readiness determination.

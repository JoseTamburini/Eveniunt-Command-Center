# Tracker mock-ups (work item T1): index of the Vibe jobs

This file replaces the earlier single brief. Work item T1 of `docs/tracker-move-spec.md` (the Tracker's screens in look B
as static pages, pictures and measures, for the owner to approve before any module code changes) is split into ten small
jobs under `docs/tracker-move/vibe-jobs/`. Each job file follows `docs/vibe-brief-standard.md` and copies in every fact
it needs; Vibe reads only the job file it is given.

## Order (each job starts only after the previous one's commit "T1<x>: record the result" is on the branch)

| Job | File | Delivers | Pages after it |
| --- | --- | --- | --- |
| T1a | `vibe-jobs/T1a-fixture-and-verify.md` | `tools/fixture.mjs` (data, characters, example ticks, counts), `tools/verify.mjs` (headless page check) | 0 |
| T1b | `vibe-jobs/T1b-shared-parts.md` | `tools/parts.mjs`, `tools/pages-parts.mjs`, `tools/make-mock.mjs`, `mockups/tracker-mock.css`, page `parts` | 1 |
| T1c | `vibe-jobs/T1c-overview.md` | page `overview` | 2 |
| T1d | `vibe-jobs/T1d-section.md` | pages `section`, `section-open` | 4 |
| T1e | `vibe-jobs/T1e-eight-characters.md` | pages `section-8`, `section-8-mid`, `section-8-phone` | 7 |
| T1f | `vibe-jobs/T1f-levels-and-search.md` | pages `levels`, `search` | 9 |
| T1g | `vibe-jobs/T1g-options-and-index.md` | pages `options`, `phone-index` | 11 |
| T1h | `vibe-jobs/T1h-sheets-and-empty.md` | pages `empty`, `setup`, `settings`, `settings-file`, `conflict` | 16 |
| T1i | `vibe-jobs/T1i-shoot-and-measure.md` | `tools/shoot.mjs`, `pictures/*.png`, `pictures/measures.json` | 16 |
| T1j | `vibe-jobs/T1j-notes-and-handback.md` | `tools/notes.mjs`, `pictures/notes.md`, the hand-back | 16 |

All paths above are under `docs/tracker-move/`. Each job writes its result to its own file with `.md` replaced by
`.result.md`.

## Rules common to every job (each job file repeats the ones it needs)

- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b` (a pull request is already open; do not open
  another). Never merge, never push to `main`, never force-push.
- Write only inside `docs/tracker-move/tools/`, `docs/tracker-move/mockups/`, `docs/tracker-move/pictures/` and the
  job's own result file, and only the files the job names.
- Never touch module sources (`tracker/src/`, `crafting/`, `tracker/command-center/src/`), built copies (`dist/`,
  `site/`), `tracker/command-center/check.js`, `docs/design-rules.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`,
  `.claude/`, `.github/`, `CLAUDE.md`.
- Public repository: no personal names, e-mail addresses, private paths, keys or tokens. The eight character names are
  invented for the mock-ups.
- Pages are static, make no outside request, and load only repository files by relative path.
- Every game name and total comes from `tracker/data/tracker-data.json`; ticks, levels and typed text are examples from
  the fixture rules of T1a, and every page's foot says: "Mock-up. Figures are examples. This app reads nothing from the game."
- Only the owner's chosen options are drawn (rulings of 2026-12-10). Live is not drawn.
- When a rule cannot be met on a page: write "Cannot meet" with the rule number, the page, the measured figure and the
  reason in the result file, stop that page, and continue with the next page. Never change a rule, test or check.
- When anything else differs from the brief: stop, write ESCALATE with the step, the exact command and its exact output.

## Decisions taken while splitting (for the orchestrator and the reviewer)

1. The generator is split into importable modules (`fixture.mjs`, `parts.mjs`, one `pages-*.mjs` per job) so each job
   stays under about 300 lines. Rejected: one `make-mock.mjs` grown by every job (each job would edit a large file).
2. `tracker-mock.css` is a hand-written file each job appends a marked block to. Rejected: the generator writing the CSS
   (spec section 6 wording); the result is the same file, and a CSS file is easier for the builder to edit.
3. A small `verify.mjs` checks each page right after it is drawn (no page error, no outside request, no sideways scroll
   at 360, the band figures present and agreeing). Rejected: waiting for `shoot.mjs` in T1i to find errors.
4. **Spec correction to confirm:** spec section 6 colours the strip's pressed name `--ink` and the others `--ink-2`, but
   the strip sits inside `ol-slab`, whose background is `--slab` = `--ink` (`one-look.css` line 12), so ink text would be
   invisible. The jobs use `--on-slab` (pressed, with a 3 px `--on-slab` underline) and `--on-slab-2` (others).
5. **Spec interpretation:** "not counted" is every group's third entry (index 2 inside its group, levels excepted) in
   every figure, drawn where its group is open; spec wording "of each open group" would make figures depend on which
   groups are drawn open. Percents are rounded down, so 100% means every counted entry is done.
6. Rows inside a group keep data order (the app sorts A to Z by default); the fixture's tick rule is defined on data order.
7. The header copied from `tracker/site/index.html` keeps everything but the Index button; its empty clock gets the
   example text "02:10" so the header has no empty button (said in the notes).
8. The status line (`tr-status`) is not drawn: no page of spec section 6 shows it.

## Risks and the first thing to verify

- First: T1a's two commands on Vibe's machine (`fixture.mjs` prints "fixture OK", `verify.mjs` passes the Lists page).
  That proves Node, Playwright and the hand-over before any page is drawn.
- The phone band and first row (spec estimate 272 px against a 273 px limit) do not include the column-head row
  (24 px at 360) that the shown column's full name needs. T1i measures it; the spec's two fallbacks save 16 px; if still
  over, it goes to the owner before T3 with every option.
- The header's tool classes (`btn`, `search`, `clock`, `sync-state`) are styled by the Tracker's own CSS, which the mock
  pages do not load; the header may look plainer than the real one. The pictures show it; not a rule failure.
- Not verified while splitting: the branch's base commit (no git command was run; the orchestrator fills `BASE_TO_FILL`
  in each job before sending), the section and entry totals, the group counts of Mounts and Classes and Jobs, whether any
  section falls in no folder, and whether the builder can view PNG pictures (T1j says what to write if not).

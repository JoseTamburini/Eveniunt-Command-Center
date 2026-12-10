# Builder brief: draw the Tracker's mock-ups (work item T1)

For the builder (Mistral Vibe running DeepSeek, by the owner's decision of 2026-12-10). It is self-contained: read it,
then the files it names, and nothing else is needed. The builder is not a Claude model; Claude plans and reviews.

## The job

Draw the Tracker's screens in look B as static HTML pages, shoot them, and measure them, so the owner can approve the new
look before any module code changes. This is work item **T1** of `docs/tracker-move-spec.md` (section 6 lists the pages,
section 7 gives T1's steps and acceptance). Read these first, in this order:

1. `CLAUDE.md` (the rules of the repository; this is a public repository).
2. `docs/tracker-move-spec.md`, all of it. Section 6 is your assignment; sections 3 and 4 say what each screen is today
   and what look B asks of it; section 9 holds the owner's open questions (draw the alternatives it names side by side,
   as section 6 says).
3. `docs/design-rules.md`: look B is C6, C7, C8, T7, K9, P3a and M6. Every page must meet them; report each rule by number.
4. The pattern to follow: `docs/atelier-move/` (tools `make-mock.mjs`, `shoot.mjs`, `notes.mjs`; pages in `mock/`;
   `atelier-mock.css`) and `docs/lists-rebuild/` (same shape). The approved look-B pages are `docs/bourse/mock/*.html`
   and `docs/one-look/v3/mock/*-B.html`.

## Where to write

Only inside `docs/tracker-move/`:

- `docs/tracker-move/tools/make-mock.mjs`, `shoot.mjs`, `notes.mjs`
- `docs/tracker-move/mockups/` (the HTML pages and the Tracker's mock style sheet)
- `docs/tracker-move/pictures/` (PNG pictures, `measures.json`, `notes.md`)

Branch: `claude/tracker-look-b`. Commit there; do not open a pull request (one is already open); never push to `main`.

## Do not touch

Any module source (`tracker/src/`, `crafting/`, `tracker/command-center/src/`), any built copy (`dist/`, `site/`),
`tracker/src/core/save.js`, `tracker/command-center/check.js`, `docs/design-rules.md`, `docs/STATE.md` and the spec
itself. If the spec and a rule disagree, or a screen cannot meet a rule, stop that page and write the rule number, the
measure and the reason in `docs/tracker-move/pictures/notes.md` under "Cannot meet"; do not change a rule.

## How the pages are made

- Static pages with no behaviour, loading the built site's `fonts.css`, `shared.css`, `one-look.css` and `look.js` from
  `tracker/command-center/site/` and a mock style sheet of their own (every class prefixed `tr-`; the file is `docs/tracker-move/mockups/tracker-mock.css`; colours only through the
  theme's tokens and the shared role pointers; square corners, no shadow). Copy the way `docs/atelier-move/mock/start.html`
  does it.
- Every name and total comes from `tracker/data/tracker-data.json` (a name or total that is not there is not drawn).
  Ticks, values and typed text are examples, and each page's foot says so: "Mock-up. Figures are examples. This app reads
  nothing from the game."
- Fixture: two characters, Tamsin Reed and Joss Marlowe; the eight-character pages add six invented names (spec section 6).
- Pages: exactly the table in spec section 6 (`overview`, `section`, `section-open`, `section-8` with its `-a`/`-b`
  forms, `levels`, `search`, `options`, `phone-index` with `-a`/`-b`, `empty`, `setup`, `settings`, `conflict`,
  `live-now`, `live-bigfish`; the two Live pages only if the spec says Q6 is not option C).
- `make-mock.mjs` must be deterministic: running it twice leaves no diff.

## Pictures and measures

`shoot.mjs` uses Playwright (installed in the repository: `npm ci`, `npx playwright install chromium`; do not install it
another way). Per page: 1440 × 1000 in the default theme, light; 360 × 800 in Azure Dragoon, dark; the section, overview
and phone-index pages also at 1024, light. Write `measures.json` with the figures for C6, C7, C8, T7, K9, P1, P3a, P4, A2
and A6 beside each picture, and in `notes.md` one plain sentence per picture: "bold" or "still tame: <what>" (rule 6 of
section 12 in the design rules). No page error, no external request, no sideways scroll at 360 px.

## Hand-back (at most 15 lines, in the commit message and as the last lines of `notes.md`)

What was drawn; what was measured and what was not; every "Cannot meet"; any name or total the data did not have; the
commit. A skipped step or a failure is reported as such.

## Review

The Opus reviewer then checks your pages against the design rules and the spec. That review is by a Claude model, so it is
a same-family check of work built by another family; the owner decides from the pictures.

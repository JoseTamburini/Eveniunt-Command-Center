# Spec: an outside builder (Vibe Code), a Sonnet reviewer, an Opus planner, one plan

Status: plan only, nothing implemented. Written 2026-12-10 by the architect tier (Opus) from the owner's decisions of the
same day, including the owner's update that day (Pro subscription only, no Fable; no Haiku clerk). The companion record
for the Continuity repository is drafted there separately.

## 1. Goal and constraints

Goal: no Claude model writes code, built files or any other app file in this repository. The lineup becomes:

| Role | Who | Does | Never |
| --- | --- | --- | --- |
| Orchestrator | the session's main model (Sonnet) | decomposes, writes Vibe briefs, verifies, delegates, reports; read-only discovery of about three tool calls | build or edit app files |
| `architect` | Opus | one written spec with work items and owner questions | implement, review code |
| builder | Vibe Code, outside Claude (the owner names DeepSeek V4.1 Flash; not verified here) | every write: implementation, tests, mechanical and routine edits, built copies | design, merge, push outside its branch |
| `reviewer` | Sonnet | read-only review and debugging: findings and a proposed fix | write or apply anything |

Work that used to go to the Haiku clerk: read-only discovery or log reading of about three tool calls is done by the
orchestrator; anything that writes is a Vibe job; larger read-only digging goes to `reviewer`.

Constraints: the app stays offline-first, public, published from `main` to GitHub Pages; no game automation, no invented
game data; the shared save stays compatible; merge only on the owner's `ship`. A Claude session cannot start Vibe: the
owner starts it on a brief committed to the work branch.

## 2. What was verified, and one gap found

- `.claude/hooks/tier_guard.py` allows `architect`, `builder`, `clerk`, `reviewer` and imports `model_plan` for its
  stale-file repair and the ledger's plan field; `.claude/hooks/model_plan.py` copies `.claude/agent-sets/<max|pro>/` into
  the untracked `.claude/agents/`; `.claude/model-plan.json` says `pro`; `.claude/settings.json` wires SessionStart
  (`model_plan.py`), PreToolUse (`Agent|Task`, `onFailure: block`) and SubagentStop (`tier_guard.py`); `.gitignore` has an
  entry for the generated agents.
- Gap: `docs/model-tiers.md` (last line) says `tests/test_model_tiers.py` pins the files and hooks. **No such file exists
  in this repository** (Glob found no `test_*.py`). The hooks are untested here today. V2 adds the test.
- Not read: `.github/workflows/checks.yml`; whether CI runs any Python test is unknown (V2 "Escalate if").

## 3. Decisions (alternative rejected, one line each)

1. **One plan, no switching: delete `.claude/model-plan.json`, `.claude/hooks/model_plan.py`, the SessionStart hook entry
   and both `.claude/agent-sets/` folders; commit the two agent files directly as `.claude/agents/architect.md` and
   `.claude/agents/reviewer.md`** (tracked; remove the `.gitignore` entry). The copy-and-switch machinery existed only to
   swap the architect between Fable and Opus; with one plan it is dead code, and committed agent files are what Claude Code
   loads at start without a hook. Rejected: keeping `model_plan.py` with a single plan (code, a hook and a stale-file
   repair to maintain for nothing).
2. **A missing plan file means nothing**: no file is read; `CONTINUITY_MODEL_PLAN` is ignored and the docs say so.
   Rejected: keeping the file as a "pro" marker (a setting with no effect invites confusion).
3. **Guard allowed list: `("architect", "reviewer")`.** `builder` and `clerk` get a named refusal (text in V2); every other
   refusal stays; still fail closed. Rejected: repointing `builder` at Vibe (no Claude tool can start Vibe).
4. The ledger keeps its file and format but stops writing a `plan` field; `--report` drops the plan from its heading and
   still reads old rows. Rejected: deleting the ledger (it is the only record of delegation counts).
5. Hand-over is a brief file on the work branch, `docs/vibe-jobs/<YYYY-MM-DD>-<slug>.md`; rejected: pasting a prompt into
   Vibe (nothing durable to verify).
6. Vibe commits to that same branch (`claude/<slug>` or the one the brief names), never `main`, never merges; rejected: a
   separate Vibe branch (integrating it would be building).
7. Vibe's result is `docs/vibe-jobs/<YYYY-MM-DD>-<slug>.result.md` on the branch (head commit, files changed, each command
   with its result, DONE or ESCALATE); rejected: a result in chat.
8. Briefs and results stay in the repository as the record; rejected: deleting them before merge (they hold no personal
   data; the repository is public anyway).
9. A reviewer's proposed fix becomes a new Vibe job on the same branch (`<slug>-fix1`); one fix round, then the owner is
   asked; rejected: the orchestrator applying "small" fixes.
10. The brief is self-contained (rules, allowed paths, steps, acceptance); rejected: a new `AGENTS.md` here (whether Vibe
    reads it is unverified).

## 4. The hand-over loop

1. Orchestrator writes the brief from the architect's work item, commits it on the branch, pushes, checks the branch on
   GitHub, then tells the owner the branch, the brief path and the model to start Vibe on.
2. Brief contents: job id; branch; base commit; **allowed paths** (exact files or globs) and forbidden paths (always
   `.claude/**`, `CLAUDE.md`, `docs/model-tiers.md`, `.github/**`, `tracker/src/core/save.js`, unless the job lists them);
   steps; acceptance commands (`npm run build`, `npm run test:unit`, `npm run test:browser` as relevant); rebuild and
   commit `dist/` and `site/`; on any open choice or after two failed attempts, stop and write ESCALATE in the result;
   never merge or push elsewhere; no secrets, no game automation or invented data, no background work.
3. Owner starts Vibe on it; Vibe commits code and the result file to the branch; owner says `done`.
4. Orchestrator verifies before any review, in a scratch worktree, changing nothing on the branch:
   - the branch head equals the head named in the result file, and the result says DONE;
   - `git diff --name-only <base>..<head>` lists only allowed paths plus the result file;
   - `npm run build` leaves no change; `npm run test:unit` passes (`test:browser` / `check` when the brief lists them);
     the pull request's `Checks` are green at that head.
   Any failure: report it and write a fix brief; no review yet.
5. Orchestrator launches `reviewer` (Sonnet) on the diff. BLOCKER or MAJOR: decision 9. Clean: Ship Request.

## 5. Independence, stated plainly

- Sonnet reviewing Vibe-built work is cross-family for the build (Claude reviews non-Claude code).
- Sonnet reviewing an Opus-planned design is same-family (both Claude): a flaw both share can pass.
- Vibe's served model cannot be observed; "DeepSeek" is what the owner selects, not something any check confirms.
- DeepSeek (and any reviewer models Vibe itself uses) receives every brief and can read the repository; here that is
  public material.

## 6. Work items (ordered; every one "builder: Vibe")

**V1 — docs and brief template (first: proves the hand-over on low-risk files).** builder: Vibe.
Files: `docs/model-tiers.md`, `CLAUDE.md` (section "Models: who does which job" only), new `docs/vibe-jobs/README.md`
(brief and result templates of section 4). Steps: replace the roles table with section 1's; delete "The two plans" and
"Switching"; state decisions 1 and 2; routing: rule 1 "do small work yourself" becomes read-only discovery only; the
escalation ladder becomes Vibe job, then `reviewer` diagnoses, then `architect` on a design flaw, a fix is a new Vibe job;
add section 5; in "What enforces it", drop the clerk and plan text and the test sentence until V2 lands. Acceptance:
`git diff --name-only main...HEAD` shows only these three files plus the job's brief and result; `npm run build` leaves no
change. Escalate if: owner question 2 is still open.

**V2 — guard, agents, settings, test.** builder: Vibe.
Files: delete `.claude/hooks/model_plan.py`, `.claude/model-plan.json`, `.claude/agent-sets/` (all eight files); add
tracked `.claude/agents/architect.md` (from today's `pro/architect.md`: `model: opus`; description without "Pro plan:
Fable is not available"; work items name "builder: Vibe", no Haiku or Sonnet builder tiers) and `.claude/agents/reviewer.md`
(from today's `reviewer.md`: `model: sonnet`, "Sonnet reviewer", review of Vibe work is cross-family for the build, a
proposed fix becomes a Vibe job); delete `.claude/agents/.gitkeep`; edit `.gitignore` (remove the generated-agents entry),
`.claude/settings.json` (remove the SessionStart entry; keep PreToolUse and SubagentStop unchanged),
`.claude/hooks/tier_guard.py`; new `tests/test_model_tiers.py`.
Steps for `tier_guard.py`: `ALLOWED = ("architect", "reviewer")`; drop the `model_plan` import, the stale-file repair
and the ledger `plan` field; `root_dir()` inlined (`CLAUDE_PROJECT_DIR` or two parents up); before the generic check,
`builder` or `clerk` is refused with: "<name> is retired: no Claude model builds or edits in this repository (owner
decision 2026-12-10). Write a Vibe job brief under docs/vibe-jobs/ on the work branch and hand it to the owner; read-only
look-ups of about three tool calls are done by the orchestrator." All other refusals unchanged; still fail closed.
Test: exactly two files in `.claude/agents/` (`architect` opus, `reviewer` sonnet), both tracked; neither has
Agent/WebFetch/WebSearch; reviewer has no Edit/Write; `.claude/agent-sets/`, `model_plan.py` and `model-plan.json` absent;
guard denies `builder` and `clerk` with "retired", denies unknown names, `model`, `name`, `team_name`, `effort`, remote,
oversized brief; allows `architect` and `reviewer`; the guard process fails closed on bad input; settings wire PreToolUse
(`Agent|Task`, `onFailure: block`) and SubagentStop to `tier_guard.py` and have no SessionStart entry; `--report` reads a
ledger row that still has a `plan` field.
Acceptance: `python3 -m unittest tests/test_model_tiers.py -v` passes; piping
`{"hook_event_name":"PreToolUse","tool_name":"Agent","tool_input":{"subagent_type":"clerk","prompt":"x"}}` into
`python3 .claude/hooks/tier_guard.py` prints a deny containing "retired"; `git ls-files .claude/agents` lists the two
files; `Checks` green. Escalate if: `checks.yml` does not run Python tests (adding a step there is a workflow change; say
so in the result), or a Claude Code session on the branch does not list the two agents after a fresh start.

**V3 — record.** Not building: after `ship`, the orchestrator records what shipped and the next step in `docs/STATE.md`
(only if owner question 2 allows records).

## 7. Risks and the first thing to verify

- **First to verify (in V1):** that Vibe can commit to the named `claude/` branch and write the result file, and what model
  the Vibe session reports. Start nothing else until one round trip works.
- Existing checkouts keep an untracked, generated `.claude/agents/builder.md` and `clerk.md` after V2 until deleted by
  hand; the guard refuses them anyway. The owner's release note should say "delete them or re-clone".
- Whether Vibe can run the browser suites or `npm run check` is unknown; then CI `Checks` is the only test of record and
  must be read at the exact head.
- A Vibe job that changes `save.js` without rebuilding the Tracker, Command Center and Atelier would strip save fields;
  `Checks` refuses stale built copies, and every brief must say so.
- "Claude never builds" for the orchestrator is an instruction: the guard sees subagent launches, not the main session's
  Edit/Write (owner question 1). The `reviewer` keeps Bash and could write; instruction only.
- Every small edit now costs the owner a Vibe start and a `done`.
- Reversible: revert the pull request; nothing outside the repository changes except the owner's Vibe setup.

## 8. Owner questions (settled by the owner and not asked again: orchestrator Sonnet, one plan with Opus, no clerk)

1. **How hard to enforce "Claude never builds" for the main session?** (a) Instruction plus the orchestrator's diff check
   (Claude's commits are visible in history): no new code; a lapse is caught only afterwards. (b) Add a file-edit fence: a
   hook that refuses Claude edits outside briefs, specs and records: stronger; one more guard to maintain and test, and it
   can block legitimate record writes if mis-set. (c) Keep as is: the rule is written nowhere enforceable. Confidence: (a)
   and (b) both work; (b) is the only one that stops a lapse before it happens. Recommendation: (a) now, (b) if drift shows.
2. **What may Claude still write?** (a) Only Vibe briefs, specs, review notes and records (`docs/STATE.md`,
   `docs/vibe-jobs/`): no code, built files or app content. (b) Also small documentation edits: fewer Vibe rounds; Claude
   writes some project text. (c) Nothing at all: even records and briefs' commits go through Vibe, which needs a brief to
   write a brief and costs a round per record. (d) Keep as is: Claude builds. Recommendation: (a).

## 9. Owner's rulings (2026-12-10)

Question 1 (what Claude may still write): **A**, only briefs, specs, review notes and records; no code, built files or app
content. Question 2 (enforcing "Claude never builds"): **A**, an instruction plus the orchestrator's diff check; a file-edit
fence only if drift shows. The session's main model and orchestrator is Sonnet. Implementation (items V1 onward) has not
started; every item is a Vibe job.

## 10. Addendum: the Vibe brief standard (owner mandate 2026-12-10)

The owner asked the same day that every plan sent to Vibe be much more detailed, with clear steps, in the Eveniunt Command
Center, Continuity and MedFlow. The standard is drafted at `docs/vibe-brief-standard.md` in the Eveniunt Command Center
repository (on a work branch, not merged at the time of writing): 15 required sections in a fixed order, a blank template,
a result-file format, a commit form, a size limit (one job, about 5 files or 300 lines, else sequential jobs), and a
pre-send checklist. It supersedes the shorter brief contents of section 4, step 2, which stay valid as a subset.

**The orchestrator checks each brief against the standard's pre-send checklist before the owner starts Vibe**, and says
in its message to the owner that the checklist passed, or which line did not and why. For a large or risky job it may ask
the `reviewer` (Sonnet) to check the brief against the standard; that check is same-family and is reported as such.

**V4 — wire the standard into the rules (after V1, which edits the same two files).** builder: Vibe. The brief for it
follows the standard itself.
Files: `CLAUDE.md` (section "Models: who does which job" only: one sentence, "Every brief to Vibe follows
`docs/vibe-brief-standard.md`; the orchestrator ticks its pre-send checklist before telling the owner to start Vibe."),
`docs/model-tiers.md` (the hand-over loop: the same check as a numbered step between writing the brief and telling the
owner), `docs/vibe-jobs/README.md` (if V1 created it: replace its brief template with a pointer to the standard's
template, keeping the result format of decision 7). Acceptance: `git diff --name-only <base>..HEAD` lists only these
files plus the job's brief and result; `npm run build` leaves no change; `grep -c 'vibe-brief-standard.md' CLAUDE.md
docs/model-tiers.md` gives at least 1 for each. Escalate if: V1 has not landed; the sentence would change any other part of
`CLAUDE.md`; the standard file is not on the branch the job starts from.

# The Vibe brief standard

Owner mandate, 2026-12-10: every plan sent to Vibe (the outside builder) must be much more detailed and thorough, with
clear steps of what is expected, so the chances of it being right are higher. This standard applies to **every brief
sent to Vibe in the three repositories: Eveniunt Command Center, Continuity and MedFlow**. It is written for the
orchestrator (the Claude session that writes briefs) and checked before the owner starts Vibe.

Who reads a brief: Mistral Vibe Code running the model the owner chose at the start of the project (Claude cannot
observe it).
Write for a reader that follows literal steps well, does not guess house rules, may skip long documents, loses track in
large jobs, may say "done" without running a check, and cannot ask a question mid-job. Every rule below follows from that.

This file is public: it holds no personal names, e-mail addresses, private paths, keys or tokens, and no brief may
either.

## 1. Rules for every brief

1. **Self-contained.** A brief copies in every fact it needs: names, class names, sizes, wording, data rules, commands.
   Never "see the spec", "as discussed" or "follow the pattern" without the pattern pasted in. Never rely on Vibe having
   read a conversation, a review or an earlier brief. Point to a file only to say exactly which lines to read and why.
2. **One job, one small deliverable.** At most about 5 changed files or 300 changed lines (generated output such as
   pictures or built copies does not count, but must be named). Larger work is split into sequential jobs, each with its
   own brief, and an index stating the order. A job starts only after the previous job's commit is on the branch.
3. **Plain, short sentences.** One instruction per sentence. No jargon without a one-line definition. Banned words:
   "appropriate", "as needed", "etc.", "and so on", "if necessary", "properly", "clean up", "make sure it works",
   "similar to", "reasonable". Write the exact value instead.
4. **Numbered steps, one action each,** each with the exact command or the exact text or code to write, and the
   **expected result** of that step, so Vibe can tell it worked before going on.
5. **Exact acceptance.** Every acceptance command comes with its exact expected output (or the exact first words and
   the rule the rest must meet when a figure cannot be known in advance).
6. **Never guess, never weaken.** When a step's result differs from the brief, Vibe stops that step and writes ESCALATE
   with the exact command and its exact output. Vibe never edits a test, a check or a rule to make it pass, never skips a
   step silently, and never reports a step as done that it did not run.
7. **Allowed paths are exhaustive.** Anything not listed is forbidden. Always forbidden unless the job lists them:
   `.claude/**`, `CLAUDE.md`, `docs/model-tiers.md`, `docs/vibe-brief-standard.md`, `.github/**`, `docs/STATE.md`,
   `tracker/src/core/save.js`, every `dist/` and `site/` folder, and `main`.
8. **House rules copied in, short:** public repository (no personal data, keys or tokens); offline-first (no outside
   request added); the app never reads or automates the game and never invents game data; the shared save stays
   compatible; no background work (timers, watchers, schedules); never merge, never push to `main`, never force-push.
9. **MedFlow.** Briefs for MedFlow work follow this standard **and** MedFlow's own rules. This standard reaches MedFlow
   with the MedFlow amendment of the owner's ruling 2 (Continuity governance change of 2026-12-10); MedFlow's own files
   are not edited by this standard.

## 2. Required sections, in this order

| # | Section | What it must hold |
| --- | --- | --- |
| 1 | Goal | One sentence: what exists when the job is done. |
| 2 | Why | Two or three sentences: who needs it and what it unblocks. |
| 3 | Repository, branch, base | Repository name; branch; the base commit (full hash) the job starts from; the exact command to check it and its expected output. |
| 4 | Read first | Each file with the exact lines or section and why. Keep it short; copy facts into the brief instead where possible. |
| 5 | Allowed and forbidden paths | Exact files or folders Vibe may create or change; everything else is forbidden (rule 7). |
| 6 | Facts | The copied-in facts: names, classes, sizes, wording, data rules, numbers. Tables are fine. |
| 7 | Steps | Numbered, one action each: command or exact text/code, then "Expected:" with the result. |
| 8 | Do not | The list of things Vibe must not do in this job, always ending with rule 6. |
| 9 | Skeleton or worked example | For every non-trivial output (a file, a page, a function): a skeleton or worked example to copy. |
| 10 | Acceptance | Commands with their exact expected output, run in this order, after the last step. |
| 11 | Self-check | A tick list Vibe copies into the result file and ticks, each item a fact it can see. |
| 12 | When stuck | Stop; write ESCALATE in the result file with the step number, the exact command and the exact output; commit the result file only; do not guess a fix; never weaken a test. Plus any job-specific rule (for example "Cannot meet"). |
| 13 | Result file | Its exact path and exact format (section 4 below). |
| 14 | Commit | The exact commit message form and the push command (section 5 below). |
| 15 | Verification by the orchestrator | What Claude checks afterwards, so Vibe knows what will be checked. |

## 3. Blank template

```markdown
# <Job id>: <title>

Standard: docs/vibe-brief-standard.md (this brief follows it; you do not need to read it).

## 1. Goal
<one sentence>

## 2. Why
<two or three sentences>

## 3. Repository, branch, base
- Repository: <name>. Branch: `<branch>`. Base commit: `<full hash>`.
- Run: `git checkout <branch> && git pull --ff-only && git log -1 --format=%H%n%s`
- Expected: first line `<full hash>`, second line `<subject>`. If different: ESCALATE (step 0).

## 4. Read first
- `<path>` lines <a> to <b>: <why>.

## 5. Allowed and forbidden paths
- You may create or change only: <exact list>, and this job's result file.
- Everything else is forbidden.

## 6. Facts
<copied-in facts>

## 7. Steps
1. <one action>. Run: `<command>` / Write: <exact text>. Expected: <result>.
2. ...

## 8. Do not
- ...
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton
<code or markup to copy>

## 10. Acceptance (run in this order)
1. `<command>` -> expected output: `<exact output>`
2. `git status --porcelain` -> expected: only the allowed paths.

## 11. Self-check (copy into the result file and tick)
- [ ] ...

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix.

## 13. Result file
`<path>`, in the format below.

## 14. Commit
Message: `<Job id>: <what, imperative, under 60 characters>` then a blank line, then `Brief: <path>`,
`Result: <path>`, `Status: DONE` (or `ESCALATE`). Push: `git push origin <branch>`. Never push elsewhere.

## 15. Verification by the orchestrator
<what Claude will check>
```

## 4. The result file

Path: the brief's path with `.md` replaced by `.result.md`. Exact format:

```markdown
# Result: <Job id>
Status: DONE | ESCALATE
Head commit: <full hash of the job's last commit, filled after committing, then amended in a second commit if needed>
Files changed: <one per line>
## Steps
<step number>: ran `<command>` -> <last 5 lines of output, verbatim>
## Acceptance
<command> -> <output, verbatim>
## Self-check
<the ticked list>
## Cannot meet
<rule number, page, measured figure, reason; or "none">
## Notes
<anything the brief did not foresee, in plain sentences; or "none">
```

Because a commit cannot contain its own hash, Vibe commits the work, then writes the hash into the result file and
commits the result file as a second commit. "Head commit" then names the work commit; the orchestrator checks it.

## 5. Commit form

`<Job id>: <imperative summary under 60 characters>`, a blank line, then `Brief: <brief path>`, `Result: <result path>`,
`Status: DONE` or `Status: ESCALATE`. No personal names or e-mail addresses in the message.

### Re-run rule (every job must state it)

A job may be run twice (the first run may have been interrupted or reported ESCALATE after the work was committed).
Every job therefore says, in its commit section: "If `git log --format=%s -n 10` already shows a commit with this
job's work subject, and `git show --name-only --format= <that commit>` lists exactly the allowed files, the work is
already committed: skip the work steps and the work commit, re-run the acceptance commands (an empty `git diff` is
then correct for the 'only these files changed' check, which is applied to that commit instead), and write the result
file with that commit as 'Head commit'." The acceptance line that lists changed files is written for both cases.

## 6. Pre-send checklist (the orchestrator ticks every line before telling the owner)

- [ ] All 15 sections present, in order.
- [ ] The goal is one sentence; the job is one deliverable within about 5 files or 300 lines, or it is split with a stated order.
- [ ] Branch and full base hash filled in (no placeholder left); the check command and its expected output are given.
- [ ] Every fact the job needs is copied in; no "see the spec", "as discussed", "similar to".
- [ ] Every path, class name, command and number in the brief was verified by reading the repository or by running it.
- [ ] Allowed paths exhaustive; forbidden defaults (rule 7) not contradicted.
- [ ] Every step is one action with an exact command or text and an "Expected:" line.
- [ ] Every non-trivial output has a skeleton or worked example.
- [ ] Every acceptance command has its exact expected output.
- [ ] Self-check list, when-stuck rule, result file format, commit form and re-run rule present.
- [ ] No banned word (rule 3), no ambiguity, no personal data, keys or tokens.
- [ ] House rules (rule 8) copied in; MedFlow rule (rule 9) applied if MedFlow is touched.
- [ ] Verification by the orchestrator lists what will be checked.
- [ ] The brief is committed and pushed on the branch and checked on GitHub before the owner gets the pointer.

## 7. How the standard is enforced

1. The orchestrator checks each brief against section 6 before telling the owner to start Vibe, and says in its message
   to the owner that the checklist passed (or which line did not, and why).
2. For a large or risky job, the orchestrator may ask the `reviewer` (Opus) to check the brief against this standard
   (read-only); that check is same-family and is reported as such.
3. After Vibe reports, the orchestrator runs the brief's section 15 before any code review: head commit, changed paths,
   acceptance commands at that head. A brief that let Vibe go wrong is fixed in the next brief, and the gap is noted here.
4. Where this file lives: here for the Eveniunt Command Center; Continuity carries the same text at
   `standards/vibe-brief.md` (to be created by its governance change); MedFlow receives it with the amendment of ruling 2.

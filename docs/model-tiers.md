# Model tiers — which Claude model does which job

Decided by the owner (2026-11-13 for the Continuity workspace; applied here on request): Opus orchestrates, reviews and debugs; Fable plans architecture; Sonnet builds and tests; Haiku does routine work. Ported from the reviewed Continuity standard; this repository has no governance machinery of its own, so the rules here are short.

Decided by the owner, 2027-01-01: Opus plans and reviews, and planning and review judgement never fall to Sonnet or Haiku; **Mistral Vibe Code builds**, on the model the owner chooses at the start of each project; an internal fix loop of up to five rounds runs before any outside review; older conflicting rules and plans are replaced (section 3, items 8 to 10).

## 1. Roles

| Tier | Model | Does | Does not do |
| --- | --- | --- | --- |
| Orchestrator | the session's main model | Decomposes the request, delegates, tracks progress, consolidates, writes the final synthesis and every owner-facing report | Building of any kind; bulk searching a cheaper tier can do; on Sonnet or Haiku, planning and review judgement (section 3, item 8) |
| `architect` | Fable (max plan), Opus (pro plan) | Architecture and difficult planning: one written spec with work items and owner questions | Implement, review code, decide the owner's choices |
| Builder | Mistral Vibe Code, outside Claude, on the model the owner chooses at the start of each project from those then available | Implementation and testing of one fully specified brief (`docs/vibe-brief-standard.md`) | Design, anything the brief leaves open, merging |
| `clerk` | Haiku | Routine and repetitive work that changes no app source, test or built copy: file discovery, log reading, edits to records, format conversions | Anything that needs a choice |
| `reviewer` | Opus | Independent review of finished changes, and debugging; returns findings and a proposed fix | Write or apply code |

**The builder's model.** Before the first brief of a project (a piece of work with its own plan), the orchestrator asks the owner which of the models then available in Mistral Vibe Code to use and records the answer in the project's plan. It stays until the owner changes it. Claude cannot observe which model Vibe really ran. No Claude session or agent changes app source, tests or built copies; Claude writes briefs, specs, review notes, records and these rules.

## 2. The two plans

| | max | pro |
| --- | --- | --- |
| Orchestrator (the model the session is started on) | Opus | Sonnet, which neither builds, plans nor judges reviews (section 3, item 8) |
| `architect` | Fable | Opus |
| Builder | Mistral Vibe Code | Mistral Vibe Code |
| `clerk` | Haiku | Haiku |
| `reviewer` | Opus | Opus |

The agent files for each plan are in `.claude/agent-sets/max/` and `.claude/agent-sets/pro/`; only `architect.md` differs. `.claude/agents/*.md` is generated and untracked: edit the sets, never that folder. The sets still hold a Claude `builder.md`, which the launch guard refuses.

**Switching.** `.claude/model-plan.json` records the owner's entitlement: `max` means Fable is available, `pro` means it is not; a missing or invalid file means `pro`. The SessionStart hook `.claude/hooks/model_plan.py` picks the plan: `CONTINUITY_MODEL_PLAN` set to `max` or `pro` in the session's environment overrides everything; otherwise the file's plan is the ceiling and the session's model can only lower it (a session started on Sonnet or Haiku uses `pro`). The model never raises the plan, because a model name says nothing about what the subscription allows. The hook copies the plan's set into `.claude/agents/` and tells the session which plan is active and why. `python3 .claude/hooks/model_plan.py --show`, `--apply --plan pro` and `--check` do by hand what the hook does. When the subscription changes, set the variable or edit the file once.

## 3. Routing rules for the orchestrator

1. **Do small work yourself.** A look-up or a record of about three tool calls or fewer is done directly. Building, however small, goes to Mistral Vibe Code.
2. **Plan once, in writing.** The architect returns one spec; later tiers consume it.
3. **Escalation ladder.** `clerk` meets a choice, so the orchestrator takes the task back (item 8 applies). Vibe reports ESCALATE or fails twice on a step, so `reviewer` diagnoses. `reviewer` finds a design flaw, so `architect`. A reviewer's fix goes to Vibe in a brief.
4. **Brief and result caps.** A brief names paths and the exact ask and is under 6,000 characters. A result is at most 15 lines (clerk 10, reviewer 20): paths, counts and findings, never file contents or logs.
5. **Independence.** A Claude review of Vibe-built work comes from a different family than the builder, unless the owner chose a Claude model in Vibe; a Claude review of a Claude-written plan or text is same-family. Say which applies. Neither replaces the outside review.
6. **Wait for delegates before ending the turn.** Do not leave agents running or start schedules or subscriptions unless the owner asked.
7. **Reporting.** Say how many delegations ran per tier (`python3 .claude/hooks/tier_guard.py --report [--session <id>]`, observed counts, not verified spend) and which plan was active.
8. **Planning and review judgement stay off Sonnet and Haiku.** A plan or design that leaves a choice open goes to `architect`; an Opus or Fable orchestrator may write a routine plan itself. Every review goes to a `reviewer` that did not write, plan or direct the change. No orchestrator, whatever its model, passes, dismisses or downgrades a finding of the `reviewer` agent: one that the building side disputes is decided by a separate `reviewer` launch that reads the finding and the objection, and that launch is not a round. Under a Sonnet or Haiku orchestrator, disputed findings of an outside reviewer are judged the same way. Small work with nothing left to decide still follows item 1. The owner named the roles here: planner Opus, builder Mistral Vibe Code, reviewer a different, blind Opus agent. Under the max plan the `architect` is Fable, so the owner starts sessions here with `CONTINUITY_MODEL_PLAN=pro`.
9. **Internal fix loop, before any outside review.** Every change that gets a review goes through this loop, and the loop ends before the work goes to an outside reviewer (Codex, ChatGPT, Mistral Vibe or any other). One round is one blind review plus the fixes it leads to.
   - **Blind review.** A new `reviewer` launch reviews the whole net change each round. It gets the request, the job's own card or brief, and the diff. It does not get, and is told not to open, the builder's account or any record of earlier findings: fix cards and fix briefs, result files, filled Receipt lines, review reports, commit messages and the pull request description. File names and commit subjects do not describe findings or the round. A card, brief, spec or record that is itself the work is reviewed like any other change. A review report is committed only after the loop ends. The pull request description keeps the round count and the list of open findings, so that a later session can go on.
   - **Fix.** Every BLOCKER, MAJOR and MINOR finding of a round goes to Vibe, in one brief or in as few as rule 2 of `docs/vibe-brief-standard.md` allows. A Claude session cannot start Vibe here: the owner starts it on the brief and says `done`, so each brief costs the owner one relay. Before the first brief the orchestrator tells the owner how many relays to expect: one for each build brief, and at least one for each round with findings, for up to five rounds. The brief says whether to go on in the same Vibe session or start a fresh one; a finding that survived a fix gets a fresh one. A finding that survives two fixes, or a design flaw, goes to `architect`; a step Vibe cannot complete goes to a diagnosis (item 3). If the owner prefers not to relay, the loop stops there and the open findings are reported. Findings on briefs, specs, records and these rules are fixed by the Claude side. A choice left open in them is settled by `architect` or an Opus or Fable orchestrator. Fixes made after an outside review do not reopen this loop.
   - **Stop** when a review reports no BLOCKER, MAJOR or MINOR finding ("fixed"), or after five rounds, whichever comes first. A NOTE never starts a round. A finding overturned under item 8 does not count as left, and is listed in the report.
   - **After round five** the work may go on to outside review, with a list of what is still open and which fixes no reviewer has seen. An open BLOCKER or MAJOR ships only if the owner explicitly accepts it.
   - The loop does not replace outside review, and how many outside rounds run is still the owner's choice. Whether a Vibe review may count as the outside review of work Vibe built is for the owner to decide; until then it is reported as done with the same tool as the build, and is not called independent. In a Claude Code session this loop, with its five-round stop, takes the place of the council iterations of `AGENTS.md`, whose agents the launch guard refuses there; The Stress Test section stays and reports the loop's rounds. Vibe sessions keep the council.
10. **These rules replace older ones.** Where an older rule, spec, plan, record or draft of this repository conflicts with these rules on who plans, builds or reviews, or on how internal review repeats, these rules win and the older text is obsolete in that part only. Found so far: specs that name a Sonnet builder or a Haiku clerk for app files (for example `docs/lists-spec.md`, `docs/submersibles-s6-s4-spec.md`, `docs/bourse-spec.md`, `docs/one-look-spec.md`, `docs/one-look-foundation-spec.md`, and notes in `docs/STATE.md`); `docs/tracker-move/build-plan-1.md` (a Sonnet review of the finished pull request); draft pull request 3 (a Claude builder, and a Haiku tier that builds); draft pull request 24 (Sonnet as reviewer, a single fix round, one fixed builder model). Work already handed to a builder when these rules take effect finishes under the rules it started with.

## 4. What enforces it, and what does not

**Configured (this repository has no automated test for it):** the model written in each agent file; each agent's tool list (tool selection, not a barrier: builder and clerk have a positive allowlist; the Agent, WebFetch and WebSearch tools are removed, but Bash remains and can reach the network or start processes; the reviewer has no Edit or Write but keeps Bash); `.claude/hooks/tier_guard.py`, which refuses a launch of anything but `architect`, `clerk` and `reviewer` (the Claude `builder` is refused because Vibe builds), a `model` override, remote isolation, `name`, `team_name` or `effort` (`name` is the documented agent-team trigger; `team_name` is documented as ignored and refused as a precaution), and an oversized brief, and which refuses on unreadable input or its own errors. The hook is registered with `onFailure: "block"`, which blocks a launch when the hook cannot start, crashes or times out, on Claude Code v2.1.295 or later (documented; not tested here; what an older version does with the key is not documented).

**Not enforced:**
- The model that actually served a launch is not attested; settings or installed mods can override routing.
- That the main session does not build, that the owner was asked for the builder's model, and which model Vibe really ran: instructions and the owner's selection, not checks.
- The reviewer's read-only rule covers file tools only.
- The small-task rule, the escalation ladder, rule 8 (who plans and judges reviews), the fix loop with its five-round stop and waiting for delegates are instructions; the ledger shows drift afterwards.
- One plan per checkout: two sessions on different plans in one checkout overwrite each other.
- No automatic fallback if a model is unavailable: switch plan by hand.
- Whether a brand-new cloud container loads the generated agent files has been seen once, with a delay. If the tier agents are missing, run `python3 .claude/hooks/model_plan.py --apply` and start a new session.

The hooks are a strong check, not a proof.

# Model tiers — which Claude model does which job

Decided by the owner (2026-11-13 for the Continuity workspace; applied here on request): Opus orchestrates, reviews and debugs; Fable plans architecture; Sonnet builds and tests; Haiku does routine work. Ported from the reviewed Continuity standard; this repository has no governance machinery of its own, so the rules here are short.

Decided by the owner, 2027-01-01: planning and review judgement never fall to Sonnet or Haiku, and an internal fix loop of up to five rounds runs before any outside review (section 3, items 8 and 9).

## 1. Roles

| Tier | Model | Does | Does not do |
| --- | --- | --- | --- |
| Orchestrator | the session's main model | Decomposes the request, delegates, tracks progress, consolidates, writes the final synthesis and every owner-facing report | Bulk building or searching a cheaper tier can do; on Sonnet or Haiku, planning and review judgement (section 3, item 8) |
| `architect` | Fable (max plan), Opus (pro plan) | Architecture and difficult planning: one written spec with work items and owner questions | Implement, review code, decide the owner's choices |
| `builder` | Sonnet | Implementation and testing of a fully specified work item | Design, anything the brief leaves open |
| `clerk` | Haiku | Routine and repetitive work: file discovery, repetitive edits, log reading, fixtures, format conversions | Anything that needs a choice |
| `reviewer` | Opus | Independent review of finished changes, and debugging; returns findings and a proposed fix | Write or apply code |

## 2. The two plans

| | max | pro |
| --- | --- | --- |
| Orchestrator (the model the session is started on) | Opus | Sonnet, which also builds small and medium work directly, but neither plans nor judges reviews (section 3, item 8) |
| `architect` | Fable | Opus |
| `builder` | Sonnet | Sonnet |
| `clerk` | Haiku | Haiku |
| `reviewer` | Opus | Opus |

The agent files for each plan are in `.claude/agent-sets/max/` and `.claude/agent-sets/pro/`; only `architect.md` differs. `.claude/agents/*.md` is generated and untracked: edit the sets, never that folder.

**Switching.** `.claude/model-plan.json` records the owner's entitlement: `max` means Fable is available, `pro` means it is not; a missing or invalid file means `pro`. The SessionStart hook `.claude/hooks/model_plan.py` picks the plan: `CONTINUITY_MODEL_PLAN` set to `max` or `pro` in the session's environment overrides everything; otherwise the file's plan is the ceiling and the session's model can only lower it (a session started on Sonnet or Haiku uses `pro`). The model never raises the plan, because a model name says nothing about what the subscription allows. The hook copies the plan's set into `.claude/agents/` and tells the session which plan is active and why. `python3 .claude/hooks/model_plan.py --show`, `--apply --plan pro` and `--check` do by hand what the hook does. When the subscription changes, set the variable or edit the file once.

## 3. Routing rules for the orchestrator

1. **Do small work yourself.** A task of about three tool calls or fewer is done directly. Under pro, do not delegate to `builder` merely to relabel Sonnet work.
2. **Plan once, in writing.** The architect returns one spec; later tiers consume it.
3. **Escalation ladder.** `clerk` meets a choice, so `builder` decides. `builder` fails twice on a step, so `reviewer` diagnoses. `reviewer` finds a design flaw, so `architect`. A reviewer's fix is applied by `builder`.
4. **Brief and result caps.** A brief names paths and the exact ask and is under 6,000 characters. A result is at most 15 lines (clerk 10, reviewer 20): paths, counts and findings, never file contents or logs.
5. **Independence.** Claude reviewing Claude-built work is same-family; say so. It is not an independent audit.
6. **Wait for delegates before ending the turn.** Do not leave agents running or start schedules or subscriptions unless the owner asked.
7. **Reporting.** Say how many delegations ran per tier (`python3 .claude/hooks/tier_guard.py --report [--session <id>]`, observed counts, not verified spend) and which plan was active.
8. **Planning and review judgement stay off Sonnet and Haiku.** A plan or design that leaves a choice open goes to `architect`; an Opus or Fable orchestrator may write a routine plan itself. Every review goes to a `reviewer` that did not write, plan or direct the change. No orchestrator, whatever its model, passes, dismisses or downgrades a finding of the `reviewer` agent: one that the building side disputes is decided by a separate `reviewer` launch that reads the finding and the objection, and that launch is not a round. Small work with nothing left to decide still follows item 1.
9. **Internal fix loop, before any outside review.** Every change that gets a review goes through this loop, and the loop ends before the work goes to an outside reviewer (Codex, ChatGPT, Mistral Vibe or any other). One round is one blind review plus the fixes it leads to.
   - **Blind review.** A new `reviewer` launch reviews the whole change each round. Its brief gives the request or card, the diff and the files, never the builder's account, earlier findings or the round number. It tells the reviewer to judge the net diff and not to read commit messages. A review report is committed only after the loop ends, so that no later reviewer reads it in the diff.
   - **Fix.** Every BLOCKER, MAJOR and MINOR finding goes back to the building side (`builder`, or the Sonnet orchestrator that built it under pro). The orchestrator picks the same builder when its context helps, and a fresh one when a finding survived a fix. A finding that survives two fixes, or a design flaw, goes to `architect`; a step the builder cannot complete goes to a diagnosis (item 3).
   - **Work an outside model built.** `builder` applies the fixes. A job that must stay with the outside model gets its findings back in one batch per round through that model's normal route, and the owner is told the touches first; if the owner prefers not to relay, the loop stops there and the open findings are reported.
   - **Stop** when a review reports no BLOCKER, MAJOR or MINOR finding ("fixed"), or after five rounds, whichever comes first. A NOTE never starts a round. A finding overturned under item 8 does not count as left, and is listed in the report.
   - **After round five** the work may go on to outside review, with a list of what is still open and which fixes no reviewer has seen. An open BLOCKER or MAJOR ships only if the owner explicitly accepts it.
   - On Claude-built work the loop is same-family review (item 5). It does not replace outside review, and how many outside rounds run is still the owner's choice. In a Claude Code session this loop, with its five-round stop, takes the place of the council iterations of `AGENTS.md`, whose agents the launch guard refuses there; The Stress Test section stays and reports the loop's rounds. Vibe sessions keep the council.

## 4. What enforces it, and what does not

**Configured and checked by tests:** the model written in each agent file; each agent's tool list (tool selection, not a barrier: builder and clerk have a positive allowlist; the Agent, WebFetch and WebSearch tools are removed, but Bash remains and can reach the network or start processes; the reviewer has no Edit or Write but keeps Bash); `.claude/hooks/tier_guard.py`, which refuses a launch of anything but the four tier agents, a `model` override, remote isolation, `name`, `team_name` or `effort` (`name` is the documented agent-team trigger; `team_name` is documented as ignored and refused as a precaution), and an oversized brief, and which refuses on unreadable input or its own errors. The hook is registered with `onFailure: "block"`, which blocks a launch when the hook cannot start, crashes or times out, on Claude Code v2.1.295 or later (documented; not tested here; what an older version does with the key is not documented).

**Not enforced:**
- The model that actually served a launch is not attested; settings or installed mods can override routing.
- The reviewer's read-only rule covers file tools only.
- The small-task rule, the escalation ladder, rule 8 (who plans and judges reviews), the fix loop with its five-round stop and waiting for delegates are instructions; the ledger shows drift afterwards.
- One plan per checkout: two sessions on different plans in one checkout overwrite each other.
- No automatic fallback if a model is unavailable: switch plan by hand.
- Whether a brand-new cloud container loads the generated agent files has been seen once, with a delay. If the tier agents are missing, run `python3 .claude/hooks/model_plan.py --apply` and start a new session.

The hooks are a strong check, not a proof. `tests/test_model_tiers.py` pins the files and the hooks.

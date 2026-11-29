# Hackathon project — rules for every agent (Claude Code and Codex)

Single source of truth. CLAUDE.md just imports this file. Keep it short.

## Context
- One-day hackathon. Real start/deadline are in docs/TASKS.md (Schedule). Time is the only scarce resource. Fill in docs/BRIEF.md first.
- **Ask, don't assume.** The user makes the decisions (idea, stack, scope, cuts, time changes, external actions like submit). Propose options with a recommendation, then wait for the answer.
- Goal: a **working live demo of ONE wow moment** that judges can understand in 3 minutes. Not a complete product.
- Read `docs/BRIEF.md` (rules, judging criteria, sponsors), `docs/SPEC.md` (what we build), `docs/TASKS.md` (who owns what) before coding.

## Non-negotiables
1. **Demo path first.** Build the one click-path the judges will see; everything else is fake/mock/skip.
2. **Always deployable.** `main` must run. Small commits, push often. Never leave main broken.
3. **File ownership.** Edit only files listed for your task in docs/TASKS.md. Need another file? Say so, don't edit.
4. **No new scope.** Anything not in docs/SPEC.md goes to the "Later" list in docs/TASKS.md. Do not build it.
5. **No invented APIs.** Check real docs / run the call before relying on it (context7 MCP or curl). If unsure, say "unverified".
6. **Secrets** only in `.env` (gitignored). Never commit keys. Run `scripts/secret-scan.sh` before every push.
7. **Do not touch**: `.env`, lockfiles (unless adding a dep), `docs/BRIEF.md`.
8. Prefer boring tech already in the stack. No new framework, no rewrite, no migration mid-day.
9. When blocked >10 minutes: stop, write the blocker in docs/DECISIONS.md, pick the simplest workaround, move on.

## Team and git (two people, each with their own Claude/Codex)
- Two humans work in this repo at the same time, each with their own agents. The split of work is decided by the two humans after the brief and written in docs/TASKS.md (column "Owner" = person, plus which agent).
- **Before you start**: `git pull`, read docs/TASKS.md and docs/DECISIONS.md. Take only tasks assigned to your human.
- **Branches**: one branch per person (`feat/<name>`), never push directly to `main`. Merge into `main` one at a time: tell the other person before merging, pull `main` into your branch first, run the check command, then merge.
- **File ownership applies across people too**: edit only files owned by your human. If you need a change in a file owned by the other person, write it in docs/TASKS.md under "Requests" and ask your human to tell them.
- After finishing a task: update its status in docs/TASKS.md, add a one-line note to docs/DECISIONS.md for any non-obvious decision, push your branch.
- Cross-review is welcome: ask the other person's agent to review a merged slice (Codex reviews Claude's code, Claude reviews Codex's).
- Do not change the stack, AGENTS.md, or docs/SPEC.md without both humans agreeing.

## Stack (fill in at 10:00, then FREEZE)
- Frontend: TBD
- Backend/data: TBD
- AI: TBD (model id + where the key lives)
- Deploy: TBD (URL: TBD)

## Commands
- Dev: TBD
- Check (typecheck+lint+test, must pass before commit): TBD
- Deploy: TBD

## Definition of done for a task
Runs locally → check command passes → demo path still works (click it) → committed and pushed → line ticked in docs/TASKS.md.

## Reporting style
Short. Say what changed, what you verified (command + result), what is NOT verified. Never claim "works" without running it.

## Division of labour (Claude vs Codex)
- Claude Code: orchestration, specs, ambiguous work, UI/UX and frontend, integration, demo script.
- Codex: well-specified backend/API/data tasks, tests, refactors, and **adversarial review** of every merged slice.
- The writer never reviews their own work: Claude's code → Codex review; Codex's code → Claude review.

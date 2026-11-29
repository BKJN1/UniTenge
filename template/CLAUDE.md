@AGENTS.md

## Claude Code specifics
- You are the **orchestrator**. Skills for the day: `/hack-start` → `/hack-spec` → `/hack-build` → `/hack-verify` → `/hack-demo` → `/hack-freeze`.
- Use plan mode for anything touching >2 files. Use subagents (`reviewer`, `demo-qa`) to keep this context clean.
- Delegate to Codex with `/codex:rescue --background <task>`; review with `/codex:adversarial-review --background`.
- Do NOT enable the Codex review gate (`/codex:setup --enable-review-gate`): it can loop and drain usage.
- Parallel work: one git worktree per agent (`scripts/wt.sh <name>`), one owner per file.

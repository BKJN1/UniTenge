#!/usr/bin/env bash
# Usage: scripts/wt.sh <name>   -> creates ../<repo>-<name> on branch wt/<name> from current HEAD
# Merge back: git checkout main && git merge --no-ff wt/<name>; remove: git worktree remove ../<repo>-<name>
set -eu
name="${1:?usage: wt.sh <name>}"
repo=$(basename "$(git rev-parse --show-toplevel)")
git worktree add "../${repo}-${name}" -b "wt/${name}"
echo "Worktree ready: ../${repo}-${name} (branch wt/${name}). Open an agent session in that folder."

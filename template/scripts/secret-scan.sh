#!/usr/bin/env bash
# Run before every push. Fails if a likely secret is tracked or staged.
set -u
bad=0
pat='(sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{10,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.)'
files=$(git ls-files; git diff --cached --name-only)
if echo "$files" | grep -qE '(^|/)\.env($|\.)' && echo "$files" | grep -E '(^|/)\.env($|\.)' | grep -vq '\.example$'; then
  echo "BLOCK: .env file is tracked/staged:"; echo "$files" | grep -E '(^|/)\.env($|\.)' | grep -v '\.example$'; bad=1
fi
hits=$(echo "$files" | sort -u | xargs -r grep -nIE "$pat" 2>/dev/null | head -20)
if [ -n "$hits" ]; then echo "BLOCK: possible secrets:"; echo "$hits" | sed -E 's/(.{0,60}).*/\1.../'; bad=1; fi
[ $bad -eq 0 ] && echo "secret-scan: clean"
exit $bad

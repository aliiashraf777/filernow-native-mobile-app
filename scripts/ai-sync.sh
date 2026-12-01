# nativeApp\scripts\ai-sync.sh

#!/usr/bin/env bash
# Usage: bash scripts/ai-sync.sh [base-ref]
# Default base = last ref recorded in .ai-sync/BASE (what Claude.ai last reviewed)
set -e
mkdir -p .ai-sync
BASE="${1:-$(cat .ai-sync/BASE 2>/dev/null || echo main)}"
HEAD_SHA=$(git rev-parse --short HEAD)
BRANCH=$(git rev-parse --abbrev-ref HEAD)

{
  echo "branch: $BRANCH"
  echo "base:   $BASE"
  echo "head:   $HEAD_SHA"
  echo
  git log --oneline "$BASE"..HEAD
  echo
  git diff --stat "$BASE"..HEAD
} > .ai-sync/summary.txt

git diff "$BASE"..HEAD -- . \
  ':!*lock*' ':!assets' ':!.expo' ':!.ai-sync' > .ai-sync/changes.diff

echo "Wrote .ai-sync/summary.txt and changes.diff ($(wc -c < .ai-sync/changes.diff) bytes)"
echo "Upload both to Claude.ai, then run: bash scripts/ai-mark.sh"
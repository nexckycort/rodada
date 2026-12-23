#!/usr/bin/env bash
# Prints the next build number (M.N.0) from the mobile/v* tags. Runs from apps/mobile with GH_TOKEN set.
set -euo pipefail

major=$(sed -nE "s/^  version: '([0-9]+)\.[0-9]+\.[0-9]+',$/\1/p" app.config.ts)
last=$(gh api --paginate "repos/$GITHUB_REPOSITORY/git/matching-refs/tags/mobile/v$major." --jq '.[].ref' |
  sed 's|^refs/tags/||' | sort -V | tail -n 1)
if [ -z "$last" ]; then
  echo "$major.0.0"
  exit 0
fi
IFS=. read -r _ native _ <<< "${last#mobile/v}"
echo "$major.$((native + 1)).0"

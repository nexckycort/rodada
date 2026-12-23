#!/usr/bin/env bash
# A release build outgrows the disk and memory of a private repository's runner, which then stops responding.
# The Android SDK in /usr/local/lib/android stays.
set -euo pipefail

sudo rm -rf /usr/share/dotnet /opt/ghc /usr/local/.ghcup /usr/share/swift /usr/local/share/boost /opt/hostedtoolcache/CodeQL /usr/local/share/powershell /usr/local/julia* /opt/microsoft
sudo docker image prune --all --force > /dev/null
sudo fallocate -l 8G /swapfile-build
sudo chmod 600 /swapfile-build
sudo mkswap /swapfile-build > /dev/null
sudo swapon /swapfile-build
{ df -h /; free -h; } | tee -a "$GITHUB_STEP_SUMMARY"

#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) platform=darwin-arm64 ;;
  Darwin-x86_64) platform=darwin-x64 ;;
  Linux-aarch64) platform=linux-arm64 ;;
  Linux-x86_64) platform=linux-x64 ;;
  *) echo 'Unsupported Node distribution platform.' >&2; exit 1 ;;
esac
cache_dir="$project_root/.cache/toolchains"
archive="node-v24.20.0-$platform.tar.gz"
mkdir -p "$cache_dir"
cd "$cache_dir"
curl --fail --silent --show-error --location --retry 2 \
  'https://nodejs.org/dist/v24.20.0/SHASUMS256.txt' -o SHASUMS256.txt
curl --fail --silent --show-error --location --retry 2 \
  "https://nodejs.org/dist/v24.20.0/$archive" -o "$archive"
awk -v archive="$archive" '$2 == archive {print}' SHASUMS256.txt > selected.sha256
[[ -s selected.sha256 ]] || { echo 'Archive absent from official checksum list.' >&2; exit 1; }
shasum -a 256 -c selected.sha256
tar -xzf "$archive"
bash "$project_root/scripts/node-tool.sh"

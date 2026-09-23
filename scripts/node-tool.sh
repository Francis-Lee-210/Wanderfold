#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) platform=darwin-arm64 ;;
  Darwin-x86_64) platform=darwin-x64 ;;
  Linux-aarch64) platform=linux-arm64 ;;
  Linux-x86_64) platform=linux-x64 ;;
  *) echo 'Unsupported platform; set SWAYBOUND_NODE_BIN to a matching installation.' >&2; exit 1 ;;
esac
node_bin="${SWAYBOUND_NODE_BIN:-$project_root/.cache/toolchains/node-v24.20.0-$platform/bin}"
if [[ ! -x "$node_bin/node" ]]; then
  echo 'Node is not prepared. Run bash scripts/setup-node.sh first.' >&2
  exit 1
fi
export PATH="$node_bin:$PATH"
[[ "$(node --version)" == 'v24.20.0' ]] || { echo 'Expected Node 24.20.0.' >&2; exit 1; }
[[ "$(npm --version)" == '11.19.0' ]] || { echo 'Expected npm 11.19.0.' >&2; exit 1; }
if [[ $# == 0 ]]; then
  node --version
  npm --version
  exit 0
fi
exec "$@"

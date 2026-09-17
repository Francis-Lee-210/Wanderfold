#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
flutter_sdk="${SWAYBOUND_FLUTTER_SDK:-$project_root/.cache/toolchains/flutter}"
if [[ ! -x "$flutter_sdk/bin/flutter" ]]; then
  echo 'Set SWAYBOUND_FLUTTER_SDK to a Flutter 3.47.2 SDK, or install it in .cache/toolchains/flutter.' >&2
  exit 1
fi
export PATH="$flutter_sdk/bin:$PATH"
cd "$project_root/apps/mobile"
exec "$flutter_sdk/bin/flutter" "$@"

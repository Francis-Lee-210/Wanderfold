#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ $# -gt 1 || ( $# -eq 1 && "$1" != '--test' ) ]]; then
  echo 'Usage: build-desktop-playtest.sh [--test]' >&2
  exit 1
fi
package_config="$project_root/apps/mobile/.dart_tool/package_config.json"
flutter_sdk="${SWAYBOUND_FLUTTER_SDK:-$project_root/.cache/toolchains/flutter}"

if [[ -x "$flutter_sdk/bin/cache/dart-sdk/bin/dart" ]]; then
  dart_tool="$flutter_sdk/bin/cache/dart-sdk/bin/dart"
elif [[ -x "$flutter_sdk/bin/dart" ]]; then
  dart_tool="$flutter_sdk/bin/dart"
elif [[ -n "${SWAYBOUND_FLUTTER_SDK:-}" ]]; then
  echo 'SWAYBOUND_FLUTTER_SDK must name a Flutter SDK containing Dart.' >&2
  exit 1
elif command -v dart >/dev/null 2>&1; then
  dart_tool="$(command -v dart)"
else
  echo 'Desktop playtest needs Dart 3.13.2. Set SWAYBOUND_FLUTTER_SDK to Flutter 3.47.2 or put its Dart SDK on PATH.' >&2
  exit 1
fi

if [[ ! -f "$package_config" ]]; then
  echo 'Resolve the existing Mobile dependencies first: bash scripts/flutter-tool.sh pub get' >&2
  exit 1
fi

cd "$project_root"
if [[ "${1:-}" == '--test' ]]; then
  "$dart_tool" --packages="$package_config" apps/web/desktop-runtime/engine_test.dart
fi

build_dir="$(mktemp -d "${TMPDIR:-/tmp}/swaybound-desktop.XXXXXX")"
trap 'rm -rf "$build_dir"' EXIT
"$dart_tool" compile js -O2 --csp --no-source-maps \
  --packages="$package_config" \
  -o "$build_dir/runtime.js" \
  "$project_root/apps/web/desktop-runtime/main.dart"
mkdir -p "$project_root/apps/web/public/desktop-playtest"
mv "$build_dir/runtime.js" "$project_root/apps/web/public/desktop-playtest/runtime.js"
if [[ "${1:-}" == '--test' ]]; then
  node apps/web/desktop-runtime/bridge-smoke.mjs
fi

#!/usr/bin/env bash
set -euo pipefail
repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
flutter_bin="${SWAYBOUND_FLUTTER_SDK:-$repo_root/.cache/toolchains/flutter}/bin/flutter"
preview_root="$(mktemp -d "${TMPDIR:-/tmp}/round-door-preview.XXXXXX")"
trap 'rm -rf "$preview_root"' EXIT
mkdir -p "$preview_root/lib" "$preview_root/web"
cat > "$preview_root/pubspec.yaml" <<YAML
name: round_door_production_preview
environment:
  sdk: '>=3.11.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
  journalocracy_mobile:
    path: "$repo_root/apps/mobile"
flutter:
  uses-material-design: true
  assets:
    - packages/journalocracy_mobile/assets/levels/
    - packages/journalocracy_mobile/assets/art/round-door/
    - packages/journalocracy_mobile/assets/audio/
YAML
# The app's own rootBundle paths must remain unchanged in this isolated wrapper.
ln -s "$repo_root/apps/mobile/assets" "$preview_root/assets"
python3 - "$preview_root/pubspec.yaml" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1]);p.write_text(p.read_text().replace('packages/journalocracy_mobile/',''))
PY
cat > "$preview_root/lib/main.dart" <<'DART'
import 'package:journalocracy_mobile/round_door_main.dart' as preview;
Future<void> main() => preview.main();
DART
cat > "$preview_root/web/index.html" <<'HTML'
<!DOCTYPE html><html><head><base href="$FLUTTER_BASE_HREF"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Round Door production preview</title></head><body><script src="flutter_bootstrap.js" async></script></body></html>
HTML
cd "$preview_root"
"$flutter_bin" pub get --offline
"$flutter_bin" build web --debug --no-pub --output "$repo_root/apps/mobile/build/round-door-production-web"
printf 'Preview output: %s\n' "$repo_root/apps/mobile/build/round-door-production-web"

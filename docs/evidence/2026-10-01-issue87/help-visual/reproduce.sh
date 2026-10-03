#!/usr/bin/env bash
set -euo pipefail
evidence_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_root="$(cd "$evidence_dir/../../../.." && pwd)"
cd "$project_root"
bash scripts/node-tool.sh npm run build --workspace @journalocracy/contracts
EDITOR_HELP_EVIDENCE_DIRECTORY="${EDITOR_HELP_EVIDENCE_DIRECTORY:-$evidence_dir}" \
  bash scripts/node-tool.sh node apps/web/scripts/editor-help-browser-check.mjs

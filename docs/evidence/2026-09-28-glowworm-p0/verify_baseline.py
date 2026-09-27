"""Read-only verification of the preserved P0 files; run from any directory."""
from pathlib import Path
import hashlib
import json
import re

root = Path(__file__).resolve().parents[3]
evidence = Path(__file__).resolve().parent
baseline = json.loads((evidence / 'baseline-manifest.json').read_text())
for item in baseline['files']:
    data = (root / item['path']).read_bytes()
    assert len(data) == item['bytes'], item['path']
    assert hashlib.sha256(data).hexdigest() == item['sha256'], item['path']
for item in baseline['p1Assets']:
    path = root / 'art/glowworm-cavern/p1' / item['imageFile']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], item['id']
campaign = json.loads((root / 'apps/mobile/assets/levels/campaign.json').read_text())
assert len(campaign['levels']) == 19
assert sum(row['kind'] == 'story' for row in campaign['levels']) == 15
reserved = baseline['reservedIdentity']
assert re.fullmatch(r'[a-z][a-z0-9-]{0,63}', reserved['stageId'])
assert not any(row['id'] == reserved['stageId'] for row in campaign['levels'])
assert not any(row['chapter'] == 5 and row['number'] == 1 for row in campaign['levels'])
p1 = json.loads((root / 'art/glowworm-cavern/p1/manifest.json').read_text())
assert p1['selection']['p1Accepted']
print(f"PASS: {len(baseline['files'])} legacy file hashes; "
      f"{len(baseline['p1Assets'])} P1 images; 19 existing entries; "
      "reserved stage identity available; P1 accepted.")

"""Check immutable content against P0 while permitting reviewed runtime extensions."""
from pathlib import Path
import hashlib
import json
import subprocess
root = Path(__file__).resolve().parents[2]
baseline = json.loads((root / 'docs/evidence/2026-09-28-glowworm-p0/baseline-manifest.json').read_text())
checked = 0
for item in baseline['files']:
    name = item['path']
    if name == 'apps/mobile/assets/levels/campaign.json':
        continue
    if not (name.startswith('apps/mobile/assets/') or name.startswith('art/') or name.startswith('apps/web/public/') or name.startswith('packages/contracts/fixtures/')):
        continue
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == item['sha256'], name
    checked += 1
for item in baseline['p1Assets']:
    assert hashlib.sha256((root / 'art/glowworm-cavern/p1' / item['imageFile']).read_bytes()).hexdigest() == item['sha256'], item['id']
current = json.loads((root / 'apps/mobile/assets/levels/campaign.json').read_text())
old = baseline['campaign']
for original, actual in zip(old['levels'], current['levels'], strict=False):
    assert all(actual[key] == value for key, value in original.items()), original['id']
original_campaign = json.loads(subprocess.check_output(['git', 'show', baseline['head'] + ':apps/mobile/assets/levels/campaign.json'], cwd=root))
assert current['levels'][:19] == original_campaign['levels']
assert current['chapters'][:len(old['chapters'])] == old['chapters']
cave = next(entry for entry in current['levels'] if entry['id'] == 'glowworm-cavern')
assert cave['chapter'] == 5 and cave['number'] == 1
assert len(current['levels']) == 21
alpine = current['levels'][-1]
assert alpine['id'] == 'alpine-ascent' and (alpine['chapter'], alpine['number']) == (5, 2)
print(f'PASS: {checked} immutable hashes; 13 P1 images; 19 previous campaign entries and 4 chapter labels unchanged; Chapter 5 contains 5-1 and 5-2.')

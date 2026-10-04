import hashlib
import json
import plistlib
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[3]
mobile = root / 'apps/mobile'
app = mobile / 'build/ios/iphoneos/Runner.app'
ios = app / 'Frameworks/App.framework/flutter_assets'
apk = mobile / 'build/app/outputs/flutter-apk/app-debug.apk'
digest = lambda data: hashlib.sha256(data).hexdigest()
sources = sorted((mobile / 'assets/audio').glob('*.wav'))
assert len(sources) == 69, len(sources)
sources += sorted((mobile / 'assets/art/chapter-cues').glob('*.png'))
assert len(sources) == 72, len(sources)
sources.append(mobile / 'assets/art/chapter-cues/manifest.json')
sources += [mobile / 'assets/levels' / name for name in ['campaign.json', 'glowworm-cavern.stage.json', 'glowworm-outside.region.json']]
sources += sorted((mobile / 'assets/art/alpine-mountain-modules').glob('*'))
sources += sorted((mobile / 'assets/art/wanderfold').glob('*.png'))
retired = json.loads((root / 'art/audio/chapter5/retired-exports.json').read_text())['removed']
retired += [dict(path=e['asset']) for e in json.loads((root / 'art/audio/chapter5/retired-third-pass.json').read_text())['retired']]
retired += [dict(path=e['asset']) for e in json.loads((root / 'art/audio/chapter5/retired-fourth-pass.json').read_text())['retired']]
retired += [dict(path=f'apps/mobile/assets/levels/{name}.v2.json') for name in ['ambient-lab', 'pressure-lab', 'region-lab', 'uncover-lab', 'workshop-trial']]
verified = []
with ZipFile(apk) as archive:
    names = set(archive.namelist())
    for source in sources:
        relative = source.relative_to(mobile).as_posix()
        expected = digest(source.read_bytes())
        assert digest((ios / relative).read_bytes()) == expected, ('iOS', relative)
        assert digest(archive.read('assets/flutter_assets/' + relative)) == expected, ('Android', relative)
        verified.append(dict(asset=relative, sha256=expected))
    for item in retired:
        relative = Path(item['path']).relative_to('apps/mobile').as_posix()
        assert not (ios / relative).exists(), ('iOS retained', relative)
        assert 'assets/flutter_assets/' + relative not in names, ('Android retained', relative)
info = plistlib.loads((app / 'Info.plist').read_bytes())
assert info['CFBundleIdentifier'] == 'nz.ac.auckland.cs734.swaybound'
assert info['CFBundleDisplayName'] == 'Wanderfold'
result = dict(
    audioFiles=69, paintedCuePngs=3, homePngs=2, mountainModuleFiles=21, levelDocuments=3, retiredFilesAbsent=len(retired),
    bundleIdentifier=info['CFBundleIdentifier'], displayName=info['CFBundleDisplayName'],
    version=info['CFBundleShortVersionString'], build=info['CFBundleVersion'],
    androidApkSha256=digest(apk.read_bytes()),
    iosExecutableSha256=digest((app / 'Runner').read_bytes()),
    iosAotSha256=digest((app / 'Frameworks/App.framework/App').read_bytes()),
    verified=verified,
)
output = root / 'docs/evidence/2026-10-04-wanderfold-main-integration/native-package-audit.json'
output.write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({k:v for k,v in result.items() if k != 'verified'}, indent=2))

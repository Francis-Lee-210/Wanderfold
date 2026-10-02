#!/usr/bin/env python3
"""Capture or check the pre-remake source baseline without editing the game.

Run from any directory. The output is deliberately immutable: capture refuses
to overwrite an existing stage-baseline.json. --check compares the retained
snapshot and source hashes with this checkout, so later deltas are explicit.
"""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import subprocess


ROOT = Path(__file__).resolve().parents[2]
DEFAULT = ROOT / "docs/evidence/2026-10-02-campus-comic-baseline"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def collect():
    manifest_path = "apps/mobile/assets/levels/campaign.json"
    manifest_bytes = (ROOT / manifest_path).read_bytes()
    campaign = json.loads(manifest_bytes)
    stages = []
    snapshots = {"maps/campaign.json": manifest_bytes}
    for row in campaign["levels"]:
        if row["kind"] != "story" or row["chapter"] > 4:
            continue
        path = f'apps/mobile/assets/levels/{row["asset"]}'
        raw = (ROOT / path).read_bytes()
        document = json.loads(raw)
        snapshots[f'maps/{row["asset"]}'] = raw
        stages.append({
            **row,
            "runtimeTitle": re.sub(r"^\d+-\d+ · ",
                                   f'{row["chapter"]}-{row["number"]} · ',
                                   document["title"]),
            "sourcePath": path,
            "fileSha256": digest(raw),
            "schemaVersion": document["schemaVersion"],
            "rulesVersion": document["rulesVersion"],
            "dimensions": document["dimensions"],
            "assetPackId": document.get("assetPackId"),
            "themeId": document.get("themeId"),
            "terrainCounts": dict(Counter(document["terrain"])),
            "channels": document["channels"],
            "entities": document["entities"],
            "links": document["links"],
        })
    if len(stages) != 15:
        raise ValueError(f"Expected 15 pre-remake story stages, got {len(stages)}")
    rows = git("ls-files", "-z", "--", "apps/mobile/lib", "apps/mobile/assets",
               "apps/mobile/packages", "apps/mobile/pubspec.yaml",
               "apps/mobile/pubspec.lock", "packages/contracts/src",
               "packages/contracts/schemas", "scripts/generate-campaign-levels.mjs",
               "docs/assets/future-chapters-references").decode().split("\0")
    sources = {name: digest((ROOT / name).read_bytes()) for name in rows if name}
    return {
        "formatVersion": 1,
        "date": "2026-10-02",
        "timezone": "Pacific/Auckland",
        "sourceCommit": git("rev-parse", "HEAD").decode().strip(),
        "issue": 90,
        "scope": "Existing Chapters 1-4, before art or camera-colour changes",
        "hashNote": "contentHash is the runtime canonical JSON hash; fileSha256 hashes original file bytes. The Flutter capture verifies every canonical hash through CampaignLibrary.",
        "stages": stages,
        "regressionBoundaries": [row for row in campaign["levels"]
                                 if row["kind"] != "story" or row["chapter"] > 4],
        "sourceFiles": sources,
    }, snapshots


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = args.output.resolve()
    baseline_file = output / "stage-baseline.json"
    current, snapshots = collect()
    if args.check:
        frozen = json.loads(baseline_file.read_text())
        # HEAD may later contain documentation commits; compare content itself.
        changed = [name for name in sorted(frozen["sourceFiles"].keys() | current["sourceFiles"].keys())
                   if frozen["sourceFiles"].get(name) != current["sourceFiles"].get(name)]
        for name, data in snapshots.items():
            if (output / name).read_bytes() != data:
                changed.append(name)
        if frozen["stages"] != current["stages"]:
            changed.append("stage inventory / canonical identities / briefings")
        if frozen["regressionBoundaries"] != current["regressionBoundaries"]:
            changed.append("laboratory / Chapter 5 manifest entries")
        if changed:
            raise SystemExit("Baseline differs:\n" + "\n".join(changed))
        print(f"PASS: 15 stages, {len(snapshots)} exact snapshots, {len(current['sourceFiles'])} source hashes; no gameplay/art delta.")
        return
    if baseline_file.exists():
        raise SystemExit("Refusing to overwrite the frozen baseline; use --check or a new --output directory.")
    output.mkdir(parents=True, exist_ok=True)
    for name, data in snapshots.items():
        destination = output / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
    baseline_file.write_text(json.dumps(current, indent=2, ensure_ascii=False) + "\n")
    print(f"Captured 15 stages at {current['sourceCommit']} in {output}")


if __name__ == "__main__":
    main()

"""Verify the review collection, provenance links, and live stage coverage.

Run from the repository root: python3 art/wanderfold-avatars/verify.py
Requires Pillow, also used by the repository's existing art checks.
"""

import hashlib
import json
import re
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parent
ROOT = ART.parent.parent
manifest = json.loads((ART / "manifest.json").read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_reference(reference):
    if "path" in reference:
        path = ROOT / reference["path"]
        assert path.is_file(), f"Missing reference: {path}"
        assert digest(path) == reference["sha256"], f"Reference changed: {path}"
    else:
        # Unselected imagegen intermediates are identified in the provenance
        # record but are not delivered as usable avatar options.
        assert reference["retained"] == "tool-original"
        assert re.fullmatch(r"[0-9a-f]{64}", reference["sha256"])
        assert reference["generatedFile"].endswith(".png")


avatars = manifest["avatars"]
assert len(avatars) == 31
assert len({a["id"] for a in avatars}) == len(avatars)
assert len({a["sha256"] for a in avatars}) == len(avatars)
assert {p.name for p in (ART / "images").glob("*")} == {
    Path(a["file"]).name for a in avatars
}
check_reference(manifest["styleReference"])
prompts = set()
for avatar in avatars:
    file = ART / avatar["file"]
    assert digest(file) == avatar["sha256"], f"Image changed: {file}"
    assert file.stat().st_size == avatar["bytes"]
    with Image.open(file) as image:
        assert image.format == "PNG"
        image.verify()
    with Image.open(file) as image:
        image.load()
        assert image.size == (avatar["width"], avatar["height"]) == (1254, 1254)
        assert image.convert("RGBA").getextrema()[3] == (255, 255)
    check_reference(avatar["costumeReference"])
    for generation in avatar["generation"]:
        prompt = ART / generation["prompt"]
        prompts.add(prompt.name)
        assert digest(prompt) == generation["promptSha256"], f"Prompt changed: {prompt}"
        for reference in generation["references"]:
            check_reference(reference)
    assert avatar["generation"][-1]["outputSha256"] == avatar["sha256"]
assert {p.name for p in (ART / "prompts").glob("*")} == prompts

total_zones = 0
for chapter in manifest["chapters"]:
    stage = json.loads((ROOT / chapter["stage"]).read_text())
    expected = {s[chapter["sectionKey"]] for s in stage["sections"]}
    actual = {a["zone"] for a in avatars if a["chapter"] == chapter["id"]}
    assert set(chapter["zones"]) == expected == actual, f"Coverage drift: {chapter['id']}"
    assert chapter["count"] == sum(a["chapter"] == chapter["id"] for a in avatars)
    total_zones += len(expected)
    print(f'{chapter["id"]}: {len(expected)} / {len(expected)} stage areas; {chapter["count"]} portraits')
assert total_zones == 28

html = (ART / "index.html").read_text()
embedded = re.search(r'<script id="avatar-data" type="application/json">(.*?)</script>', html, re.S)
assert embedded and json.loads(embedded[1]) == manifest, "Preview data does not match manifest"
print("PASS: 31 unique square opaque PNGs; image/prompt/reference hashes; 28 stage areas; preview metadata.")

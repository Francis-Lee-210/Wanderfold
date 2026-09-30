# Alpine asset cleanup review — recommendations only

Audited on 2026-09-30 before adding the final evidence files. No deletion was
performed in this pass. Counts below describe the user's original **572 Git
status entries**, not the total repository file count. See the complete
[per-file inventory](file-audit.csv) for status, existence, byte size, hash,
category, recommendation and exact-copy relationships.

## Why Git still shows 572 entries

| State | Entries | Meaning |
| --- | ---: | --- |
| Modified | 47 | Existing tracked files changed. |
| Already deleted | 206 | Files removed in the preceding cleanup; they occupy no current working-tree space but Git still needs to record their deletion. |
| Untracked additions | 319 | New code, final sources, exported art and metadata. |
| **Total** | **572** | **366 of these paths still exist; 206 do not.** |

Of the 366 existing paths, 232 are PNGs. The 206 deletions include 133 historical
5-2 evidence files, 33 obsolete production files, 32 retired Mobile/Web assets,
6 proposal files, an obsolete test and the old worklog. Do not restore them just
to make the status list shorter. A later authorized commit can record the
deletions; this review does not authorize a commit.

| Existing changed files | Count | Approximate size (decimal MB) | Recommendation |
| --- | ---: | ---: | --- |
| Runtime art exports: 86 PNGs + 2 manifests | 88 | 160.42 | Keep: consumed by Mobile/Web and verified by the exporter. |
| Production master PNGs | 88 | 172.78 | Keep: canonical export sources or required mountain composition inputs. |
| Selected mountain rim/interior originals | 54 | 118.21 | Keep: all 48 rim paintings and 6 interior variants participate in the final composition. |
| Contour input plates | 4 | 94.64 | Keep until an explicitly tested alpha-only replacement is prepared. |
| Exact art prompts | 70 | 0.12 | Keep for provenance; optional consolidation would require updating references first. |
| Optional guide-generation tools | 2 | 0.007 | Can be removed if this authoring capability is no longer wanted; see below. |
| Code, tests, documents and metadata | 60 | 1.83 | Keep: game behavior, route/source identity, verification and documentation. |
| **Existing changed paths** | **366** | **Approximately 548 MB** | No unreferenced selected PNG was found. |

These are changed-path counts. The complete final asset packs also contain
unchanged files: 105 production PNG masters, 96 Mobile PNGs, 17 Web PNGs,
54 selected edge/interior PNGs, 4 contour inputs, 33 production prompts and
54 edge prompts. All retained prompt files are referenced. P1 concept art is
unchanged and remains explicitly protected by the user's retention request.

## Can be removed without changing the current game or normal build

1. **`.cache/toolchains/realesrgan/` — 32 files, 125,494,263 bytes.**
   This is the obsolete local super-resolution tool/model cache. Current
   composition and export scripts do not invoke it. It is already ignored by
   Git and therefore contributes **zero** to the 572 entries. Removing it saves
   local disk space but requires reacquiring the tool/model if the old experiment
   is ever resumed. Target only this directory; other `.cache/` children include
   application state such as the development database.
2. **`scripts/alpine/measure-painted-edge-layout.py` — 2,490 bytes.**
   Optional authoring tool that regenerates the retained `edge-layout.json`
   from contour alpha. Current application builds and the documented final
   compositor use the already-retained layout instead.
3. **`scripts/alpine/prepare-painted-edge-guides.dart` — 4,208 bytes.**
   Optional authoring tool that creates reference/annotation crops for new rim
   paintings. It is not part of application startup, art export checks or the
   final mountain bake. Removing it loses convenient guide regeneration for
   future art revisions.

The two tools are legitimate source, not junk. Removing them reduces the
original uncommitted list by only two entries and saves about 6.7 KB. Keeping
them is reasonable given their small size and value for future adjustments.

## Possible further reduction, but not by deleting files directly

- **Four contour PNGs (94.64 MB).** Only their alpha channel controls composition;
  their RGB contains a historical image that is not used in the final painting.
  They can be replaced with compact masks after updating the compositor to apply
  precisely the same alpha. Verify pixel-identical masks, route support and final
  output before removing the current plates. This reduces bytes, not file count.
- **Generated runtime copies.** Across the complete pack, all 96 Mobile PNGs
  (186.43 MB) and 17 Web PNGs (36.94 MB) are byte-identical to their production
  master counterparts. They occupy separate working-tree paths, but identical
  content is stored as the same Git blob. The current build/export/check flow
  needs these paths. Making them ignored, regenerable output would require
  updating local build, Web build, CI and clean-checkout steps before deleting
  them. Deleting them now breaks builds or asset checks. This is an optional
  pipeline refactor, not an unused-art cleanup.
- **Prompt files.** The 70 changed prompts total only 115,780 bytes. They could be
  consolidated into a structured provenance document, with every reference
  updated. This would mostly reduce path count rather than repository size;
  preserving the exact prompts remains necessary.

Do not directly delete the 54 selected originals, 9 geology inputs, 68 runtime
mountain rows, 4 low-resolution fallback previews, runtime manifests, source
registries, route anchors or composition/layout metadata. They are used for
rendering, regeneration or tests. The unused historical candidates were already
removed in the preceding cleanup.

## Other local build outputs

`apps/mobile/build/` is approximately 3.05 GB and `apps/web/dist/` approximately
74.85 MB at audit time. They are already ignored, outside the 572 entries and
regenerable. The former includes the signed application installed for this
acceptance pass; deleting it would require rebuilding before another install.
It is not necessary to remove either to clean up the branch. Neither was deleted.

The new final evidence package adds a deliberately bounded set of ten PNGs and
six text/data files. Its inventory does not include itself in the original
572-entry baseline. No art, source, cache or build-output deletion has been
executed by this review.

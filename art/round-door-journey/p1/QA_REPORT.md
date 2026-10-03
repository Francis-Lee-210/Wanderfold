# Beyond the Round Door — visual review

Date: 2026-10-01. Reviewer: Codex. User art selection is pending.

All 16 generated PNGs were visually inspected from the image tool outputs. The 12 current candidates share the established cream diamond hood and painted gouache medium. Generated boards were copied unchanged; no external image editing or upscaling was used.

| Current board | Observed result and production boundary |
| --- | --- |
| C01-A, v1 | Original hood and silhouette retained; generated bag reads as a small backpack rather than the prompted satchel. |
| C01-B, v1 | Matched page layout and hood; distinct short burgundy cape, ochre jacket and visible trousers. |
| C01-C, v1 | Diamond hood and matched sheet structure retained. Waistcoat, separate sleeves, knee breeches, leaf clasp and compact blanket/satchel make the outfit more pastoral. The generated cloak reaches nearer the knees than the prompted upper thigh; judge the actual image as the candidate. |
| C01-D, v1 | Diamond hood and matched sheet structure retained. Asymmetric slate mantle, ochre lining, layered tunic/jerkin, belt pouches and calf wraps establish a distinct wilderness silhouette. Main views carry finer clothing detail than the small scene thumbnails; costume consistency still needs a registered production master. |
| K01, v1 | Grounded round-door cottages and lateral path; wizard/traveller ratio is illustrative, to be registered in production. |
| N01 / S01, v1 | Recognisable named wizard, clear request poses; actor scale differs slightly between lineup and thumbnails. |
| K02, v2 | Right panel now shows the traveller moving away from the portal into Mordor. Door size/camera remain concept approximations. |
| K03 / H01, v2 | Four distinct states; warning glow is mostly inside the vent but still flame-shaped, so production needs a rigorously flameless warning above ground. |
| K04 / N02, v1 | Named companions are distinct; storyboard reverses the prompted crossing order (Sam leads), which is a proposal, not a frozen story decision. Control is illustrative, not a change to existing sensor semantics. |
| K05 / H02, v3 | Gap and clear landing before the forward vent are visible; vent still has a short flame despite the initial warning-only intent. Treat scene as a hazard composition, not an exact warning-state specification. |
| K06 / S02, v1 | Opening geography repeats. Sitting thumbnail shows preparation beside the chair rather than a complete sitting motion. Pose/contact continuity needs a registered rig. Two hosts are unnamed; companion attendance remains open. |
| T01, v1 | Eight material studies, including mirror/receiver and crumble. Shapes are illustrative; collision, one-way behavior and sensor interactions remain existing runtime contracts. |

## Additional protagonist candidates

C01-C and C01-D were generated with the built-in image_gen tool using A as the edit target and existing Hobbiton/Mordor concepts as setting references. Both were visually inspected. Exact prompts and original-byte provenance are recorded in the manifest. Existing artwork was not replaced.

## Targeted revisions

- K02 v2 relocates the Mordor-side portal behind the right-moving traveller, making emergence clear.
- K03/H01 v2 reduces warning-stage flame above the rim; residual flame-shaped glow inside the vent is recorded as a production concern, not called fully resolved.
- K05/H02 v2 moves the vent away from the landing but inadvertently fills the jump gap. V3 restores one open gap and preserves the broad landing buffer. The forward vent still shows a short visible flame, so this is an overall pursuit/hazard composition, not a strict warning-state reference.

Four earlier versions remain in the gallery archive and manifest. Generative edits do not promise pixel identity outside the requested region.

## Artifact validation

See [verification.json](verification.json) for exact commands and results of PNG decoding, original-byte hashes, prompt/reference integrity, local links and whitespace checks. Browser inspection is recorded separately there after previewing the finished gallery.

## Evidence boundary

No Flutter/Dart/game-runtime change was made. Game test suites, browser gameplay, sensor tests and device acceptance were not run. This package establishes viewable concepts and traceable prompts only; all production, collision, timing, save/load, animation and gameplay checks remain unverified.

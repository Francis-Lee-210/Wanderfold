# Campus comic concept selection — P1

Generated: 2026-10-02. Status: **Production direction approved: C01-A v4, K05 v2 scale and K03 v1 edge halftones**.
Related scope: [Chapters 1–4 guide](../../../docs/SWAYBOUND_CHAPTERS_1_TO_4_COMIC_ART_REMAKE_GUIDE.md).
Frozen gameplay: [P0 baseline](../../../docs/evidence/2026-10-02-campus-comic-baseline/README.md).
[Open the visual gallery](gallery.html).

## Review set

| ID | Image | Review focus |
| --- | --- | --- |
| C01-A v4 | [Hood-up student, v2 face and v3 shoes](images/c01-a-v4.png) | User-requested combination: v2 face/hair and v3 slim high-top silhouette; palette and unbranded sides retained. |
| C01-B v1 | [Hood-down student](images/c01-b-v1.png) | Visible hair, open collar and crossbody book bag; everyday campus identity. |
| K01 v2 | [Courtyard](images/k01-v2.png) | Photo-informed campus massing, daylight palette and the Firstlight Quay route. |
| K03 v1 | [ClockTower garden](images/k03-v1.png) | Complete landmark silhouette, compass mechanism hierarchy and pale stone. |
| K05 v2 | [Auckland dusk](images/k05-v2.png) | Sky Tower, skyline separation, elevator and unformed light bridge. |

The user explicitly preferred C01-A and then chose the v2 face/hair with the slimmer v3 footwear. C01-A v4 combines those choices. Earlier v1–v3 images remain available for comparison. The v3 facial/hair revision is not the current direction. The concept direction is now approved. Use K05 v2 for in-game character scale and K03 v1 for the narrow halftone edge shadow. The K03 bridge becomes a clock dial pointing to 12 while retaining its north-heading input. Environment boards still depict earlier A footwear; production uses v4. See the [selection record](selections/2026-10-02-production-direction.md).
The small traveller studies are identity-continuity proposals, not replacements for any accepted Chapter 5 hero.

## Art direction

The user explicitly named the main universe of *Spider-Man: Across the Spider-Verse* as the American-comic visual inspiration. This batch interprets that as the Miles urban-world treatment: variable-weight ink, angular cel shadows, selective halftones, cyan/magenta print offsets and warm/cool urban light. It applies those features to original campus artwork and student candidates. No film stills or real-person portraits were supplied.

K01 uses the user's courtyard photo without assigning it a building name. K03 uses the user's ClockTower photo. K05 uses the Sky Tower street photo for landmark shape; fireworks and crowds are excluded. The campus arrangements are game compositions, not verified real-world sightlines or building-interior reconstructions.

## Scope and implementation boundary

The approved approach is new art assets, limited presentation adaptation and existing gameplay code. Movement, collision, tracks, checkpoints and ordinary input rules remain authoritative. Shared Chapter 5 asset loading and useful painting operations may be reused. The camera-colour removal remains a separate gameplay change; brightness sensing is not implicitly removed.

These are flattened concept illustrations, not sprite atlases, layer exports or runnable screenshots. Existing baseline screenshots guided composition, but generated geometry and player scale are **not pixel-locked** to collision. They must not replace map data or serve as proof of unchanged gameplay.

Before production, calibrate sprite scale and foot anchors, align every deck and hazard with the existing geometry, separate background/midground/playable layers, preserve teaching feedback, simplify dense texture around controls and remove incidental generated branding/text. Some existing paper-shaped teaching objects remain placeholders in these concepts. K03 foreground foliage also needs an actual SafeArea/control-overlay check.

Hiwa was not part of the approved P1 image batch; verified exterior reference and a separate production master follow during implementation. The three standalone CG sequences, new scenic 5-3, Chapter 5 renumbering, web-editor art and runtime integration are outside this batch.

## Provenance

- Generator: built-in `image_gen.imagegen`; no CLI fallback.
- Exact prompts: [prompts/](prompts/).
- References, source generation filenames, dimensions, byte lengths and SHA-256: [manifest.json](manifest.json).
- Generated PNGs were copied byte-for-byte into this workspace; no programmatic pixel editing, crop, resampling or recompression was used.
- C01-A v2 edits the preferred v1: AJ1-inspired high-top panel construction, cream/deep-teal/rust colour blocking, and removal of prominent footwear logos across the main views, small poses and traveller inset. Its exact edit prompt is [c01-a-v2.txt](prompts/c01-a-v2.txt).
- K01 v1 is superseded by v2: removed an unsupported distant ClockTower.
- K05 v1 is superseded by v2: brought the entire Sky Tower antenna inside the frame.
- Superseded originals remain in `images/` for traceability. They are not additional review choices.

- C01-A v3 refines v2 with a narrower, lower toe/vamp silhouette and softer, more androgynous facial/hair treatment, while retaining the outfit and sheet composition. Exact edit prompt: [c01-a-v3.txt](prompts/c01-a-v3.txt).

- C01-A v4 uses v2 as the edit target and face/hair reference, and v3 solely as the footwear reference, following the user's explicit component choices. Exact prompt: [c01-a-v4.txt](prompts/c01-a-v4.txt).

## Verification

All ten images were visually inspected. The current v4 combines the v2 facial/hair direction with v3-style narrow footwear across the sheet. C01-A v3 has a more restrained fringe and softer face, with a slimmer shoe profile; the main views, portrait insets and small poses retain a consistent design. C01-A v2 shows consistent high-top colour blocking and clean side panels without a visible Swoosh or the prior N mark. The latest K01 removes the added tower; the latest K05 shows its complete antenna with sky margin. PNG metadata and hashes are checked against the original generated files, and the frozen runtime baseline was checked with the initial batch. No game implementation, device performance, animation or collision acceptance is claimed. No Flutter test rerun is needed for this image/document-only batch.

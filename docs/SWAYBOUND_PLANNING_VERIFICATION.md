# Swaybound planning and style-reference verification

Date: 2026-09-07
Scope: consolidated design documents and six original art-direction reference boards. No new game, sensor, editor, authentication, or publishing feature was implemented in this milestone.

## Document checks

- The Chinese master plan is the current consolidated product proposal; the English implementation companion uses the same five primary sensor families, proposed four chapters/sixteen levels, four optional device rooms, pending visual selection, and milestones 0-6.
- An independent read-only review identified three wording inconsistencies: a stale English-document description, ambiguous QR-token/hash storage wording, and different milestone numbering. All three were corrected before this checkpoint.
- A local reference check resolved 52 relative document/image links in README and the Swaybound documents/gallery.
- The campaign table contains exactly 16 distinct IDs from 1-1 through 4-4.
- The staged whitespace check found Markdown hard-break trailing spaces and two extra final blank lines. Metadata was converted to a list and trailing whitespace normalised; the staged check was rerun before the commit.

## Image provenance and visual review

- Six built-in image_gen calls returned six successful original concept boards, A-F. Every board was inspected in the tool output for a distinct style, a readable side-view level, a character, icon proposal, palette, and editor concept.
- All six are 1536 x 1024 PNGs. `sips -g pixelWidth -g pixelHeight docs/assets/style-exploration/*.png` confirmed their dimensions.
- Each generated original was copied into this repository without modification. Byte equality between each original and its repository copy was verified. Originals remain in the generated-images directory.
- The generation prompts are in [SWAYBOUND_STYLE_PROMPTS.md](SWAYBOUND_STYLE_PROMPTS.md); source and target mapping is in [the manifest](assets/style-exploration/manifest.json).
- These images are art references, not implementation screenshots, approved final art, or ready-made tile/sprite atlases. Final art selection remains with the user.

## Gallery UI checks

The local static gallery was served on loopback and inspected in the Codex in-app browser through CUA.

- The six direction names, descriptions, and image controls were present in the accessibility tree.
- Read-only DOM inspection confirmed all six gallery images loaded successfully with natural dimensions of 1536 x 1024.
- Selecting F showed only the Ink and Light card and changed the selected filter state.
- Opening its image displayed the modal, correct enlarged reference, accessible title, and Close button; visual screenshot inspection found no clipping of the reference.
- Closing the modal and selecting All restored the six-card comparison. The normal two-column view was visually checked at the browser's current viewport.
- The gallery tab was retained as a user-facing deliverable. The HTML and images are also usable from disk without the temporary loopback server.

## Evidence still outside this milestone

No product test suite, native build, sensor subscription, permission grant, audio/image/location sampling, physical-device test, performance test, or public deployment was run for these planning changes. Official API support, design proposals, generated reference art, and a functioning comparison gallery do not establish that the expanded product is implemented.

The sensor document distinguishes eight hardware categories and an additional optional location capability, with five families in the proposed campaign. Native support, platform restrictions, absent devices, and substitute-control paths must keep separate implementation and test statuses.

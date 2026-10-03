# Phone cinematic expansion review

**Status: 30 unselected expanded shots and two corrected overview pages.** These concept revisions support Issue #104. They are not runtime assets or completed device acceptance.

Open [the updated gallery](../index.html). Select a page, then a shot, or use **Play this page**. The complete page keeps its existing composition and proportions. A proposed camera focus then dissolves into a separate landscape illustration. Individual shots use painted scenery at the edges and cover the chosen 16:9, 19.5:9, 20:9 or 21:9 viewport.

## User feedback addressed

- Remove the teacher from S01-A and S01-B. Both corrected overview pages retain seated classmates and their original page rhythms. The expanded classroom shot also contains no teacher.
- Keep the full-page overview before entering each shot. Supply independent phone-landscape versions, with particular attention to first and last panels. All 36 gallery panel entries now have an expanded image; A/B's six shared story beats use the same six candidates, for 30 unique images.
- Correct the book-opening image: a lifted cover and a second apparent book conflicted. The first replacement made the leaf thinner but still joined it to the wrong point. The latest S03 overview and Book opens revisions move the turning leaf's inner corner to the actual central spine. The separate Paint transition shot retains its earlier candidate revision.

These requests establish revision direction, not approval of a candidate art design. `selected` remains empty.

## Artwork and framing

Each current image was generated separately from the relevant overview and, where relevant, existing environment references. Generated images are approximately 21:9 (1915 or 1916 × 821). The gallery uses normal, proportional cover display and crops peripheral scenery for narrower viewports. It does not stretch, mirror, blur-fill, or programmatically paint new pixels. Raw image outputs are retained byte for byte.

The full-page focus rectangles remain indicative editorial coordinates. Individual images can change pose, prop scale, perspective or environment relative to the source panel. The preview's dissolve illustrates the two-asset approach; it is not proof of a registered, seamless production camera move. Full-page overview margins are deliberate because the user requested the complete page first.

Two palette close-ups and the snowflake shot were corrected to remove duplicate distant protagonists. An erroneously introduced palette was removed from S01's yawn, which precedes the bookshop gift. The book-opening correction was based on the user's supplied image.

## Remaining concept review

- Some incidental palette depictions still vary in well count, geometry and scale; the explicit close-up designs remain the reference for a later exact 2×6 production pass.
- Book-cover art, room details, background lettering and incidental decoration are still generated proposals. Match the chosen production designs and repeated room layout after selection.
- Test actual phone safe insets and overlays, frame registration, reveal/spoiler masking, timings, asset sizes and playback performance during implementation. Desktop aspect-ratio previews do not establish those results.
- The orchard shot is an arrival/handoff to the still-playable orchard portion of 5-3, not a stage completion. The final book spread is a proposed painting of the journey, with lowercase `to be continued`.

## Provenance

`manifest.json` maps all 30 current images to eight overview pages and their 36 panel entries. It records hashes, dimensions, references, prompts and revision histories. `images/` contains current candidates and the superseded Book opens v2/v3; `superseded/` preserves six corrected first versions. The rejected S03 overview v2 is retained in the parent `superseded/` directory. `references/` preserves the user-supplied book image. `prompts/requests.json` preserves exact prompt strings; readable `.txt` copies strip trailing whitespace only.

Teacher-free overview images are stored in the parent `images/` directory. Original overview images remain available and the prior gallery is preserved as [overview-study-v1.html](../overview-study-v1.html). No candidate is automatically selected; no application code, gameplay, dependencies or save behavior changes.

## Verification

All generated current images and targeted corrections were visually inspected in the chat. Packaging checks passed for PNG headers, dimensions, reference existence, SHA-256 copy identity, unique IDs and the complete 36-to-30 mapping: 30 current images plus six superseded images, eight overview hashes and 36 gallery references.

Browser checks passed for all eight pages' first and last shots at 16:9 and 21:9 (32 combinations): the expanded image loaded, the viewport had the selected ratio and the image used proportional cover display. The corrected book-opening shot was visually inspected at 16:9; 19.5:9 and 20:9 controls, full-page reset, static transitions, animated focus/dissolve, automatic playback and Stop were exercised. No browser console errors were captured during the playback check. Fullscreen entry and return to the gallery were observed; the explicit exit-button click was interrupted by fullscreen already having ended, so that specific button remains unverified.

Commands run:

- `python3 /private/tmp/package-swaybound-phone.py` — passed packaging and byte-identity assertions.
- An inline `python3` validation script — passed the image/reference/hash/mapping checks above and ran `git diff --no-index --check /dev/null <file>` for all 58 text artifacts; no whitespace errors.
- `node --check /private/tmp/swaybound-phone-gallery.js` — passed syntax validation of the script extracted from the final gallery.
- `git diff --check` — passed; untracked artifact whitespace was covered separately above.

Flutter/application tests do not apply to this concept-only revision. Actual phone safe insets, uninterrupted sequence review and device performance remain unverified.

## Follow-up: central spine attachment

The user identified that the earlier thin leaf still ended on the left page instead of attaching to the book's central binding. Both [S03 overview v3](../images/s03-comic-to-gouache-v3-spine-hinge.png) and [Book opens v3](images/s03-02-book-opens-phone-v3-spine-hinge.png) were edited with built-in ImageGen. The overview's first new attempt was rejected because the inner corner remained left of the actual spine V; v3 moves it to that V beneath the painted transition. Those v3 candidates have since been superseded by the reading-orientation correction below. This correction does not select or approve either design.

Exact prompts: [overview](prompts/s03-overview-v3-spine-hinge.txt) and [Book opens](prompts/s03-02-book-opens-phone-v3-spine-hinge.txt).

Focused verification for this follow-up:

- `python3 /private/tmp/package-swaybound-spine-hinge.py` — passed copy-identity assertions and updated versioned assets, prompts, manifests and embedded gallery data.
- An inline `python3` validation script — passed both PNG signatures, dimensions, hashes, byte-identical source copies, prompt/reference existence and hashes, and S03 gallery/manifest mapping checks.
- `node --check /private/tmp/swaybound-spine-gallery.js` — passed extracted gallery-script syntax validation.
- Browser verification — after reload, S03 loaded the 1847 × 851 v3 overview and Book opens loaded the 1916 × 821 v3 expanded image with proportional cover display at 19.5:9.

The earlier broad framing checks above remain historical evidence; the incorrect hinge was a visual defect missed in the previous review.

## Follow-up: reader-facing printed artwork

The user identified that the printed book landscapes were upright to the camera and upside down to the student. Built-in ImageGen edited [S03 overview v4](../images/s03-comic-to-gouache-v4-reader-orientation.png) and [Book opens v4](images/s03-02-book-opens-phone-v4-reader-orientation.png) to rotate the printed illustrations 180 degrees in the paper plane. Printed sky and downward-pointing mountain peaks now face the camera-side edge. The turning sheet remains joined to the central spine; the room and the large magical landscape remain upright. Both images were visually inspected and the gallery references now point to v4. Older versions remain available; neither candidate is selected automatically.

Exact prompts: [S03 overview v4](prompts/s03-overview-v4-reader-orientation.txt) and [Book opens v4](prompts/s03-02-book-opens-phone-v4-reader-orientation.txt).

Verification for v4:

- `python3 /private/tmp/package-swaybound-reader-orientation.py` — passed byte-identity assertions and updated the versioned images, prompts, manifests and gallery data.
- An inline `python3` validation script — passed PNG signatures, dimensions, SHA-256 hashes, copy identity, prompt/reference checks, gallery mappings and `git diff --no-index --check /dev/null <file>` for all eight changed text artifacts.
- `node --check /private/tmp/swaybound-reader-gallery.js` — passed gallery-script syntax validation.
- `git diff --check` — passed.
- Browser verification after reload — S03 loaded its 1847 × 851 v4 overview; Book opens loaded its 1915 × 821 v4 artwork with proportional cover display at 19.5:9.

This remains a concept-art correction with no application-code changes.

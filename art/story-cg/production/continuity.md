# Continuity and accepted sequence coverage

The production package uses the confirmed compositions: eight overview pages and
thirty independent landscape shots. The guide labels its initial 14-page,
54-panel breakdown as a **proposal**. Here several adjacent actions share one
establishing shot or a deliberate cut, matching the accepted sample direction.
The following mapping makes that condensation explicit.

| Story | Ordered production coverage | Deliberate combined actions |
| --- | --- | --- |
| CG01, 2 pages / 6 shots | Campus walk; coffee; lecture; homework; yawn; moon | Morning approach shares the campus shot; listening and note-taking share the lecture shot. No teacher or lectern behind the student. |
| CG02, 2 pages / 8 shots | Shop exterior; owner greeting; cover handover; empty palette; tired homework; book opens; painted transformation; hillside arrival | Noticing the shop and entering are linked by exterior-to-owner cut. Homework, eye-rub and choosing a break lead directly to opening the book. Student and palette travel; physical book stays in dorm. |
| CG03, 1 page / 3 shots | Final shore with open palette; cyan light settles; first pigment proof | Taking out/opening the palette shares the shore shot. This follows actual ferry/shore completion. |
| CG04, 1 page / 3 shots | Summit rest; snowflake approaches second well; white pigment proof | Opening the palette shares the summit shot. Cyan remains first; opaque raised white becomes second. |
| CG05, 1 page / 4 shots | Tower traveller; full palette; regional memories; orchard hint | Opening/discovering the palette uses the tower-to-palette cut. Orchard remains a playable part of 5-3, not a newly collected pigment or a skipped stage. |
| CG06, 1 page / 6 shots | Wake; blank final spread plus magical objects; first strokes; painting both pages; stretch; complete spread | Recognition is carried by the blank-page/object proof and the cut to first strokes. The first-stroke shot establishes taking the brush. Painting includes 5-4 and the grey-robed wizard. |

## Prop corrections and invariants

- Portable palette: sage/ivory hinged case, two rows of six wells. Empty → first
  cyan → cyan plus second white → twelve colours. Do not change order when the
  camera changes. Main CG03/04 overview trays were corrected in page v2; the cyan
  light shot required v3. Light v2 is retained as a rejected intermediate and is
  not exported. Small distant depictions need to remain visually consistent;
  generated details are not an inventory or gameplay mechanic.
- Open picture book: one thin leaf attaches to the central binding. Its printed
  scenery is upright to the student and inverted to the front camera. Export
  uses the approved reader-orientation v4 shot, never the earlier whole-book turn.
- CG06 blank spread: both pages remain blank. The teal/copper gifted brush rests
  beside the filled palette before the first painting shot. Blank v2 corrects
  the prematurely held brush from the concept expansion.
- CG04 snowflake shot (player step 3/4): v3 repairs the lower-left sleeve so it
  continues from the glove to the bottom edge, in front of the mountain scenery.
  The snowflake, first cyan well and other eleven empty wells remain unchanged.
- Final book: preserve the physical left/right pages and central seam; preserve
  the full painted story and lower-right continuation text in every phone ratio.

`catalogue.json` contains all transcripts, reading order, focus rectangles,
essential bounds and holds. The player exposes the transcript independently of
raster text. The exporter and tests reject out-of-bounds geometry and phone crops
that would fail the authored essentials. Actual visual captures supplement that
mathematical check; neither replaces user physical-phone review.

The audit file records findings at the time of inspection. Subsequent corrections
and runtime integration are tracked separately; it is not an up-to-date claim
that the entire task, device installation or user acceptance has finished.

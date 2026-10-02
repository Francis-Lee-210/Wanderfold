# Swaybound Campaign Story CG Guide

**Date:** 2 October 2026

**Status:** Planning only. No CG artwork, player, replay controls or story-save implementation is delivered by this document.

**Inspected runtime baseline:** `9c0cba962358834d1951e00dee97953b857650d7`.

**Delivery order:** sample images and selection → production artwork and complete functionality → user testing on a physical phone and targeted revisions.

## 1. Purpose and scope

Tell the student's story through six authored comic or picture-book sequences, presented as landscape pages with a camera that follows their panels. The first four chapters establish everyday university life; Chapter 5 turns attention to the world into colours with which the student can finally tell their own story.

The real-world sequences use the approved campus American-comic direction: expressive panel composition, ink, Ben-Day dots and visible CMYK print misregistration. The other world uses the existing Chapter 5 gouache picture-book direction. The camera, restrained local animation and sound should bring pages to life without turning them into unrelated full-screen movie shots.

This guide plans art, direction, interaction, integration, persistence, testing and review. It does not change gameplay, generate samples, add assets, introduce a dependency or declare device acceptance. The earlier campus guide excluded independent story CGs from its implementation. This new request brings **six sequences into planning**, while their production and implementation remain later work.

### 1.1 Confirmed requirements and design proposals

| Status | Decision |
| --- | --- |
| User requirement | Six sequences, the events and visual-style changes described in sections 5–10, landscape phone presentation and panel-following camera movement. |
| User requirement | The American-comic pages may use Sound Effect Lettering; their style follows the accepted campus art and the user's Miles-universe reference from *Spider-Man: Across the Spider-Verse*. |
| User requirement | Comic and gouache sequences use their own panel/composition language, rather than the same frame template with different textures. |
| User requirement | First eligible playback starts automatically. Locked CG buttons cannot play; unlocked CGs can be replayed from the official journey. |
| User clarification | **Sky Tower → CG05 → the existing 5-3 orchard closing → 5-4.** The orchard is a narrative bridge and must remain. CG05 does not complete 5-3. |
| Existing approved baseline | C01-A v4 campus student; K05 v2 gameplay proportions; K03 v1 edge/halftone treatment; no white sticker outline; current Chapter 5 traveller and scene-specific clothes. |
| Proposed for sample review | Page/panel counts, shot framing, timing, dialogue, lettering, palette layout and soundtrack details below. They are starting designs, not previously approved artwork. |
| Proposed for implementation review | A small campaign story coordinator, a reusable page player and separately versioned story metadata. Validate these against current source before implementation. |

### 1.2 Boundaries

- Keep all fourteen retained Chapters 1–4 tutorials, their mechanics and current camera-mechanism retirement intact. Do not restore colour/brightness capture. Preserve workshop QR scanning.
- Retain all eleven current 5-3 scenes, including the orchard, and the existing 5-4 opening, original cast, gift and final-door completion.
- Keep the official journey's paper UI, shared controls, settings and stage identities. CGs are stories between or within stages, not six additional playable stages.
- Keep story assets and orchestration outside the Web editor, public map contract, workshop playtest path and independent device experiments.
- Paint collection is narrative continuity, not a new inventory, collection challenge, sensor lesson or gameplay gate.
- Do not add voice acting, localisation infrastructure, remote downloads, accounts or a new animation framework as incidental requirements. Story text must still have an accessible text representation.

## 2. Story order and exact handoffs

| ID / working title | First automatic trigger | Style | Return destination | Replay placement |
| --- | --- | --- | --- | --- |
| `cg01-campus-days` / Campus Days | A genuinely new profile chooses **Play official levels** for the first time. | American comic | Normal journey, first tutorial selected; the existing Start stage action remains. | Before 1-1 in Chapter 1. |
| `cg02-the-open-book` / The Open Book | First eligible entry to 5-1 after the retained tutorials; check all official entry paths. | Comic → gouache | Prepared 5-1 entrance, then normal gameplay. | Between 4-4 and 5-1, visible from both adjacent chapters. |
| `cg03-a-small-light` / A Small Light | Actual 5-1 completion at its final shore/exit, after the existing ferry sequence. | Gouache | Existing 5-1 completion actions; Next starts 5-2. | Between 5-1 and 5-2. |
| `cg04-snow-white` / Snow White | Actual 5-2 completion, after the existing summit/sunrise sequence. | Gouache | Existing 5-2 completion actions; Next starts 5-3. | Between 5-2 and 5-3. |
| `cg05-colours-along-the-way` / Colours Along the Way | Completed Sky Tower experience followed by the valid departure from that scene inside 5-3. | Gouache | **The existing orchard closing within the same 5-3 run.** | Attached to 5-3 as “After Sky Tower”, before the route continues to 5-4. |
| `cg06-your-own-story` / Your Own Story | Actual 5-4 completion after the paintbrush gift and entry through the final round door. | American comic, gouache artwork inside the book | Official-journey completion, then return to journey. | After 5-4. |

The CG01 destination is a proposed UX detail: the requested first Home action immediately plays the introduction, then preserves the current stage-selection flow. It must not count opening the story as a gameplay attempt. CG03/04 play before the ordinary result actions appear; players do not need to press a CG button, but retain the choice to start the next stage or leave.

### 2.1 Orchard continuity is mandatory

The inspected scenic runtime orders Sky Tower at section index 9 and the orchard at index 10. `ScenicRun.finish()` only completes the last section. Preserve that distinction:

```text
Sky Tower arrival and existing moments/panorama
  → actual Sky Tower departure becomes eligible
  → CG05: discover the completed palette
  → existing illustrated transition into the orchard
  → play the 5-3 orchard closing
  → actual orchard exit completes 5-3
  → ordinary completion / Next
  → 5-4 Beyond the Round Door, starting in its own orchard
```

Do not replace the orchard with CG05, unlock 5-4 on CG05 completion, teleport directly to 5-4, or trigger CG05 on tower arrival. Repeating the tower panorama is not a new CG trigger. The two orchard passages have distinct stage identities: 5-3 provides the approach; 5-4 begins the adventure. Preserve their intentional visual connection without merging their saved runs.

## 3. Continuity bible

### 3.1 Characters and locations

| Element | Required continuity |
| --- | --- |
| Comic student | Use the approved C01-A v4 face, hood, clothing and slim unbranded high-top silhouette. Preserve the user's ambiguous-gender direction. Do not redesign the face or introduce conspicuous branding. |
| Comic silhouette | Use coloured registration edges and controlled halftone shadow, not a white outline. K05 v2 sets the small full-body reference; close-ups may enlarge the figure deliberately. |
| Gouache traveller | Use the current 5-1 production hero as the identity reference: its diamond/folded hood, face treatment, body proportions, costume colours and equipment. Derive a turn sheet from the actual sprite, not an older rejected concept. |
| CG04 traveller | Same identity as 5-1, with only equipment/clothing actually present at the current 5-2 ending. A newly invented winter redesign would break the handoff. |
| CG05 traveller | Match the actual Sky Tower regional appearance in 5-3, including the `hero-tower-0`/tower walking family, rather than substituting a generic forest traveller. |
| Bookshop owner | A new supporting character needing sample approval; calm, welcoming and observant. Keep a stable face, apron/clothes and counter layout across shots. Do not present a real person as the owner. |
| Grey-robed wizard's gift | Match the brush already given by the current 5-4 character Orren. CG06 continues that implemented gift; it does not replace the cast or add a second gifting scene. |
| University | Use current UoA campus landmark and courtyard/Hiwa references. When visible, retain **UNIVERSITY OF AUCKLAND** with **Waipapa Taumata Rau** placed correctly beneath it on the same building. |
| Auckland | Anchor the journey with the established skyline/Sky Tower vocabulary, recognisable street scale and current city colour direction. The bookstore itself can be fictional. |
| Dormitory | One consistent room across CG01, CG02 and CG06: desk, lamp, window, chair, computer, assignment papers and book position. Keep window/desk geography stable. |

Before production, capture reference frames from the actual 5-1 entrance and exit, 5-2 ending, 5-3 tower departure and orchard entrance, and 5-4 brush/final-door sequence. Record which build and camera position produced them. Older concept sheets describe intent; the accepted current game is the handoff reference.

### 3.2 The three recurring props

**The book.** One recognisable object with consistent dimensions, spine, binding, page thickness and front/back orientation. Its front cover depicts the gouache traveller's diamond hood within a New Zealand landscape composition. Show the cover unobstructed during the handover close-up in CG02. Keep it a painted cover inside a comic scene, so the destination style appears before the transformation. No title is required; any title is a sample-stage proposal. The final left and right pages are blank when first revealed in CG06 and visibly filled by the end.

**The palette.** Use the same portable gouache palette in both styles. Recommended starting design: twelve distinct wells in two rows of six, with a hinged lid and a visible hinge/orientation marker. Number wells in source metadata from the viewer's top-left when the open palette is upright. Do not mirror filled wells when changing camera side; redraw the perspective correctly. The owner gives an entirely empty palette in CG02, CG03 fills well 1, CG04 fills well 2, CG05 reveals all wells filled, and CG06 uses that full palette. The lid/case finish distinguishes an unpainted well from opaque white paint.

**The brush.** Record handle length, colour, ferrule, bristles and any magical detail from the current 5-4 prop. Carry these into the comic desk scene. Do not substitute a generic pen, wand or unrelated brush. The book, full palette and gifted brush form the evidence that the journey happened.

### 3.3 Proposed palette map

This is an art-continuity map, not a new collection system or a claim that current scenes award inventory items. The exact shades and twelve-well layout are subject to sample approval. The first two positions and their story events are fixed requirements.

| Well | Colour / source | First explicit story state |
| --- | --- | --- |
| 1 | Luminous cyan, the glowworm light of 5-1 | CG03 fills it; retain this colour thereafter. |
| 2 | Opaque snow white, the 5-2 summit snowflake | CG04 fills it; a raised paint surface and soft shadow separate it from empty paper. |
| 3 | Kauri/fern green, Waipoua | Already present when CG05 opens the full palette. |
| 4 | Warm golden yellow, Te Paki sand | CG05 reveal/memory. |
| 5 | Clear sea blue, Abel Tasman | CG05 reveal/memory; visibly distinct from luminous cyan. |
| 6 | Sulphur yellow-green, Rotorua geothermal landscape | CG05 reveal/memory; distinct from sand yellow. |
| 7 | Coral pink, Napier architecture | CG05 reveal/memory. |
| 8 | Lake turquoise, Queenstown | CG05 reveal/memory. |
| 9 | Deep fjord green-blue, Milford | CG05 reveal/memory. |
| 10 | Deep night blue, Tekapo sky | CG05 reveal/memory. |
| 11 | Warm city amber, Auckland lights | CG05 reveal/memory. |
| 12 | Violet dusk, Sky Tower sky/light | CG05 reveal/memory. |

Do not assign a collected colour to the 5-3 orchard, which the protagonist has not yet reached at CG05. The final painted spread may also depict the later 5-4 adventure using these existing colours.

## 4. Page language, camera and phone composition

### 4.1 Two visual grammars

| Aspect | American comic: CG01, most CG02, CG06 | Gouache picture book: late CG02, CG03–05 |
| --- | --- | --- |
| Page rhythm | Deliberate rows, contrasting panel sizes, occasional angled inset or overlapping close-up. Reading order stays unambiguous. | Wide environmental spreads, one to three soft vignettes, generous illustrated breathing room and gentle visual links. |
| Borders | Inked rules and purposeful gutters; an occasional broken border can emphasise exhaustion or the portal. | Soft painted edges or quiet paper gaps; avoid enclosing every action in a heavy black box. |
| Texture | Visible Ben-Day dots, layered inks, selective CMYK offset, graphic shadow shapes. | Opaque paint, dry-brush edges, paper grain and blended painted light; do not force comic dots over it. |
| Motion | Framed holds, short directional pans, motivated punch-ins and controlled diagonal energy. | Slow drift, reveal and settling; let scenery and tiny changes carry the moment. |
| Sound lettering | Occasional hand-designed **TAP**, **SCRITCH**, **YAAAWN**, **FWOOSH**; proposed words, not required dialogue. | Prefer quiet environmental sound and small painted marks. No compulsory giant comic onomatopoeia. |
| Character emotion | Pose, cropped face/eyes, shoulders and framing. Avoid adding gender cues to convey emotion. | Head/hood angle, silhouette and breathing space; retain the game's simple face. |
| Full-page meaning | Several beats form a readable comic page even when playback isolates one panel. | Each spread also works as a finished picture-book illustration. |

Reference the user's Smart Panel idea for **guided reading of authored panels**. Do not require users to scroll a tall comic or infer panel order from an image. Camera paths and reading order are explicit metadata. Marvel's [official release notes](https://help.marvel.com/article/marvel-marvel-unlimited-release-notes-and-updates) refer to Smart Panel mode; Swaybound's timings, controls and implementation below are original proposals, not a description of Marvel's internals.

### 4.2 Master composition and aspect ratios

Use a landscape phone composition from the first sample. A proposed reference canvas is **2340 × 1080 (19.5:9)**, with resolution chosen again after actual device/decode tests. This is an authoring reference, not a mandatory logical viewport or a promise about image-generator output dimensions.

For each page, author a full-page rectangle, reading order, panel rectangles, camera focus rectangles, essential-content bounds and text-safe bounds. Store these in normalised coordinates so artwork can be exported at different resolutions without rewriting its choreography. Keep the whole composition available for an overview; panel playback deliberately focuses a portion of it.

- Validate 16:9, 19.5:9, 20:9 and 21:9 landscape viewports, left/right safe insets, the home indicator, large text and the user's physical phone.
- At the full-page view, preserve the entire page proportionally. Fill surrounding space with **authored illustrated extensions**, including continuation of scenery or a designed paper/page surround; never stretch the art or fill missing scenery with a sampled flat background colour.
- During a panel close-up, essential faces, both hands in a gift exchange, palette wells, book cover and story lettering must remain within the safe viewport. A designed close-up is allowed; accidental cropping of essential content is not.
- Keep UI controls in a reserved safe rail with adequate contrast, separate from readable story lettering. Fit or reframe the art so controls do not conceal the final “to be continued”.
- If a panel cannot fit essential content and readable text on the narrowest landscape profile, recompose or divide that panel. Do not solve it with unreadably small text or severe zoom-out.
- Choose raster/decode size from the closest camera view as well as the full page. A sharp overview can still have a blurry close-up.
- Preserve the app's current landscape policy. On a viewport/safe-area change, recompute the camera transform without restarting playback or changing the current panel.

### 4.3 Camera and timing rules

1. Establish each page briefly, then guide the eye in its authored reading order. Avoid revealing later surprise panels in an initial overview; cover unreached panels with intentional page masks or use a spoiler-safe introductory crop.
2. Move toward the subject before a reading hold. Dialogue and important lettering must settle before the timer for reading begins.
3. Use restrained easing and purposeful paths. Do not add a constant floating zoom or rapidly alternate wide and close shots.
4. Keep a page's graphic composition visible where useful. A panel player is not a slideshow of unrelated cropped images.
5. Hold prop proofs longer: the CG02 cover/empty palette, the first two paint wells, and the completed final spread.
6. At style or gameplay handoffs, align the outgoing image with the next view's hero position, horizon, lighting and direction. Use a short illustrated bridge where exact matching is impossible.
7. Reduced Motion uses static focus views and brief dissolves rather than travelling, punch-ins, parallax or flashing light. CMYK offset is an ink treatment, not oscillating RGB jitter.

Suggested starting ranges are 0.7–1.2 seconds for ordinary comic panel travel, 1.2–2 seconds for a gouache drift, and 3–6 seconds for most holds. Actual content, reading speed and device review determine final timings. All durations below exclude user pauses and are proposals.

## 5. CG01 — Campus Days

**Purpose:** establish a capable but tired UoA student whose life has become a repeated loop of classes and assignments. Show uncertainty quietly, without diagnosing the character or solving their future in a caption.

**Proposal:** three landscape pages, twelve panels, approximately 50–70 seconds.

**Start:** first new-profile Home → Play official levels.

**End:** normal journey with 1-1 selected.

| Panel | Framing and action | Camera, texture and sound direction |
| --- | --- | --- |
| P01-01 | Wide morning Auckland street; student walks toward campus with bag. Include a recognisable skyline element without making it a tourist postcard. | Establish the page, then follow the student's direction to the right. City hum; layered comic ink. |
| P01-02 | Medium view nearing the campus landmark. Student checks the time while continuing toward class. | Short pan to the hand and onward glance. Preserve approved clothing and proportions. |
| P01-03 | Café counter: ordering or receiving a takeaway coffee. | Warm colour pocket; small proposed **CLINK** or cup-contact mark. No invented recognisable café brand. |
| P01-04 | Close-up of cup in hand, class material/bag visible; the student turns back toward campus. | Match hand/cup orientation for the next page. Coffee is ordinary routine, not a magical prop. |
| P02-01 | Wide lecture-room panel, lecturer/board in the distance and student among peers. | Rows guide the eye to the protagonist. Background faces stay quiet. |
| P02-02 | Notebook/laptop and hand taking notes, dense but nonessential academic marks. | Small **SCRITCH** or keyboard rhythm. No long fabricated lecture text that must be read. |
| P02-03 | Close-up of hooded face listening; heavy eyelids and slight shoulder slump. | Hold; fatigue through expression and pose, not a gendered redesign. |
| P02-04 | Wide horizontal panel: time has moved on, the student leaves class under later light. | Longer lateral move and a visual rhyme with the morning walk establish repetition. |
| P03-01 | Dorm at night: desk lamp, screen, assignment pages and window. | Establish this exact room for CG02/06. Dense ink is reduced around the face/hands. |
| P03-02 | Side close-up writing/typing late, then a yawn. | Proposed stretched **YAAAWN** follows the panel shape; do not cover the face. |
| P03-03 | The student pauses, hand still over unfinished work, looking toward the window. | Sound thins; a slow pull away from busy desk detail. A short optional caption may express uncertainty. |
| P03-04 | Quiet final panel: student by/at the desk, moon seen through the dorm window; a little city beyond. | Settle on the relationship between small figure and moon, then hold. Keep CMYK and dots visible but calm. |

Suggested caption, if needed: “Another class. Another deadline.” Later: “What am I working towards?” These are draft English lines; samples must also test a nearly wordless version. Do not make every panel a text box. Carry the final quiet mood into the campus chapter without implying the student has already entered the magical book.

## 6. CG02 — The Open Book

**Purpose:** connect the end of the campus tutorials to the gouache journey; introduce the book and **empty palette** clearly before either gains meaning.

**Proposal:** four landscape pages, sixteen panels, approximately 70–95 seconds.

**Start:** first eligible 5-1 launch; pre-load the destination while keeping its simulation inactive.

**End:** the actual 5-1 entrance with its existing traveller design and normal player control.

| Panel | Framing and action | Camera, continuity and effect direction |
| --- | --- | --- |
| P01-01 | Student strolls through Auckland after the tutorial period, not rushing to a class. | Broad comic city panel; familiar scale and skyline. |
| P01-02 | A small bookshop catches their eye between familiar buildings. | Pan from passing pedestrians to the previously unnoticed entrance. Keep the shop original. |
| P01-03 | Student stops and looks through the window at books and warm interior light. | Push in toward the reflected hood and book shapes. A restrained lighting cue suggests curiosity. |
| P01-04 | Door opens; student steps inside. | Proposed small **DING** follows the door bell. Avoid revealing the gift cover here. |
| P02-01 | Owner looks up and greets the student across the counter. | Shared two-shot establishes their positions for the exchange. Proposed “Come in.” |
| P02-02 | Owner takes out the gouache picture book and an empty portable palette. | Move to both objects together. They are gifts; do not accidentally stage a cash purchase. |
| P02-03 | **Hero handover close-up:** comic student's hands receive the book; the cover clearly shows the diamond-hooded gouache traveller and natural scenery. | Hold 5–7 seconds. Keep the entire cover inside the safe crop, readable as a painted illustration and not obscured by fingers. |
| P02-04 | Palette opens alongside the book, showing **all wells empty**; owner and student remain spatially consistent. | Show hinge and well orientation. Optional owner line: “Notice what makes life beautiful. Your story will find its colours.” Draft wording only. |
| P03-01 | Back in the same dorm: book and palette now on the desk; student resumes an assignment. | Match the CG01 room, desk side and props. Time passes through a simple panel cut. |
| P03-02 | Student rubs their eyes and leans back slightly. | Slow close-up, quiet tired gesture. Do not imply the student is already asleep. |
| P03-03 | Student chooses a break and reaches for the book. | Hand moves clearly from assignment to cover. Optional “Just a few pages.” |
| P03-04 | Book opens in their hands/on the desk; painted colour begins to gather along the page fold. | First warm/cool gouache light; paper edges remain physical. Keep palette visible nearby. |
| P04-01 | Gouache paint-like light blooms from the pages into the comic room. | Reference the accepted 5-3 transition paintings for paint texture and coverage, without reusing an unrelated regional motif indiscriminately. Proposed **FWOOSH** may bridge the gutter. |
| P04-02 | Student and palette are drawn into the painted flow. | Deliberate visual proof that the palette accompanies them. Comic panel edges dissolve into paint; no abrupt unexplained palette appearance later. |
| P04-03 | Within the turning page/paint, the student's silhouette becomes the actual 5-1 traveller. | Match key identity/hood gesture across styles. Do not just crossfade two incompatible silhouettes or add a 5-4 cloak too early. |
| P04-04 | Gouache spread at the actual 5-1 starting location: traveller looks left, then right, puzzled. | Use the production entrance reference. Hold, align to the gameplay camera, reveal normal controls and release movement only after the handoff. |

The transition should feel like entering paint and paper, not a generic neon vortex. The book remains in the real room; the palette travels with the hero. Confirm this continuity in sample panels. The final handoff must use the actual entrance environment rather than assuming the entire level starts inside the darkest cave.

## 7. CG03 — A Small Light

**Purpose:** turn a small moment of wonder into the first remembered colour.

**Proposal:** one landscape gouache spread with four gently connected vignettes, approximately 15–22 seconds.

**Start:** 5-1's actual final completion, after travel and disembarkation.

**End:** 5-1 results, with 5-2 available through the ordinary Next action.

| Panel | Image and action | Direction |
| --- | --- | --- |
| P01-01 | Traveller stands in the **actual final shore/exit environment**, looking back briefly. | Preserve warm water/shore lighting and current equipment; do not cut to an unrelated deep-cave tableau. |
| P01-02 | Traveller takes out and opens the empty palette. | Gentle move from silhouette to hands; establish the same hinge/well order as CG02. |
| P01-03 | One luminous cyan glow approaches and settles into the first empty well. | An insect body is unnecessary; a moving painted light is enough. Follow a short, readable arc. |
| P01-04 | Close-up of the first well holding luminous cyan paint; every other well stays empty. Traveller's posture softens. | Light becomes a material pigment, with restrained glow. Hold long enough to register the change, then return to the completion flow. |

No collection button, trap or timing requirement. The palette is physically supported by the hands; the light must land in the first well rather than illuminate the entire case. Keep the page airy and painterly, with water ambience and an optional soft musical note.

## 8. CG04 — Snow White

**Purpose:** give the difficult ascent a quiet colour-memory after the existing summit reward.

**Proposal:** one landscape gouache spread with four vignettes, approximately 15–22 seconds.

**Start:** 5-2's actual completion after its summit/sunrise presentation.

**End:** 5-2 results, with 5-3 available.

| Panel | Image and action | Direction |
| --- | --- | --- |
| P01-01 | The same traveller pauses at the actual 5-2 ending, summit and lighting continuous with the existing finale. | Do not restart the climb, blizzard or sunrise sequence. Preserve the accepted silhouette and equipment. |
| P01-02 | Open palette: the first well is cyan, the second and remaining wells are empty. | Angle and spacing must let the two wells be counted reliably. |
| P01-03 | A single snowflake drifts down toward the second well. | Slow painted motion; avoid dense particle effects or a new snowfall hazard. |
| P01-04 | Snowflake becomes opaque snow-white paint in **well 2**. The first cyan remains. | A small ridge, cool edge shadow and ceramic/case contrast make white paint visibly different from an empty well. Hold, then end. |

The first two colours should be recognisable even in a small phone view. Do not use a white screen flash to communicate the transformation.

## 9. CG05 — Colours Along the Way

**Purpose:** reveal that paying attention throughout the scenic journey has already filled the palette.

**Proposal:** two landscape gouache spreads with six vignettes, approximately 25–35 seconds.

**Start:** the valid Sky Tower departure boundary in 5-3, after its required existing experience.

**End:** the existing transition and **5-3 orchard closing**, with the same run continuing.

| Panel | Image and action | Direction |
| --- | --- | --- |
| P01-01 | Establish the exact tower departure setting and the traveller in the **Sky Tower scene's clothes**. | Use the actual interior/exterior viewpoint at the chosen departure beat; do not mix the panoramic exterior with incompatible interior geometry. |
| P01-02 | Traveller brings out the palette and opens it, expecting the two earlier colours. | Quiet, curious gesture; the cover briefly hides the wells to motivate the reveal. |
| P01-03 | Close-up: **all wells are now filled**. Cyan and snow-white remain in positions 1 and 2. | Hold the full palette before showing memories. The reveal is discovery, not a rapid new collection minigame. |
| P02-01 | Soft memory vignettes link Waipoua green, Te Paki gold and clear sea blue to the corresponding wells. | Painted links and overlapping scenery, not a rigid row of comic boxes. Retain regional traveller appearances in memories if the figure is visible. |
| P02-02 | A broader memory wash suggests Rotorua, Napier, Queenstown, Milford, Tekapo and city/tower light. | Tekapo night blue is distinct from sea blue and cyan. Avoid trying to force equal-length shots of every location; the well map keeps continuity. |
| P02-03 | Return to the tower traveller with the complete palette, then a gentle visual cue toward a quieter green place. | Close the palette or carry it consistently. Hand over to the **existing orchard transition**; do not show the 5-4 completion UI or unlock 5-4 here. |

The orchard then remains playable as the calm bridge out of the city and into the round-door story. CG05 must not consume its walking segment, tourists, atmosphere, exit or checkpoint. If the story is replayed later from the journey, its final frame ends in the replay viewer; it must not launch the orchard.

## 10. CG06 — Your Own Story

**Purpose:** return the student to the real world with the means and confidence to make a story of their own. The ending changes their relationship to everyday life without claiming that all uncertainty has disappeared.

**Proposal:** three landscape comic pages, twelve panels, approximately 55–80 seconds.

**Start:** after actual 5-4 completion through the final round door, not during the feast or brush gift.

**End:** finished two-page spread, lower-right **to be continued**, then official-journey completion.

| Panel | Framing and action | Direction |
| --- | --- | --- |
| P01-01 | Comic dorm room, student asleep with head on the familiar desk. | Restore the exact room and comic outfit from CG02. A quiet visual match from the final doorway may introduce the page. |
| P01-02 | Student wakes, lifts their head and rubs their face/eyes, assuming a dream. | Proposed short “A dream?” or a wordless puzzled expression. Keep tiredness gentle. |
| P01-03 | Over-shoulder reveal: the book is open at the **last left and right blank pages**. | Both pages must be visibly blank, not covered with sketches in advance. |
| P01-04 | Close-up of the actual gifted brush beside the **fully coloured palette** and the open book. | This is the proof. Match CG05 wells and 5-4 brush shape; hold. |
| P02-01 | Student recognises the brush and palette, expression moving from surprise to understanding. | Small reaction, not a new character design. Proposed “So it was real.” is optional. |
| P02-02 | Hand takes the brush and touches the full palette. | Natural grip and contact; do not paint through the object or swap hands without a cut. |
| P02-03 | First strokes enter one blank page; they are **gouache within the comic world**. | Preserve the outer comic hands/desk while the inner image has opaque painted texture. |
| P02-04 | Wider view across both pages: Chapter 5 memories gradually become a coherent spread. | Use staged painted reveals or authored stroke layers. Avoid a generic dissolve that instantly replaces blank paper with a finished unrelated image. |
| P03-01 | Additional details connect the glowworm journey, snowy ascent, scenic travels and the round-door adventure. | The final composition includes 5-4 as well as 5-1–3. Use original current cast/locations and brush-gift memory as appropriate. |
| P03-02 | Student puts down the brush and stretches, shoulders opening compared with CG01. | Echo the earlier yawn/desk pose with a more relaxed rhythm. Keep palette and completed book present. |
| P03-03 | Camera returns to the book, moving into a clear view of the complete **left and right pages** together. | Keep the binding seam and physical page edges; do not crop one side away. |
| P03-04 | Final hold on the completed gouache spread within the comic frame; **to be continued** appears at the lower right. | Exact lowercase wording. Place inside the safe composition, away from the home indicator and player controls. Hold 6–8 seconds before the explicit finish/return action. |

### 10.1 Final spread proposal

Develop the final spread as its own approved illustration, not a collage of level screenshots. One suggested flow starts with cyan cave light on the left, rises into the white summit, winds through forests, sand, water and night sky, and arrives at the round-door journey and homecoming on the right. A small recurring traveller can connect these experiences. Keep the central book fold clear of key faces and readable silhouettes.

The inner painting stays gouache even when surrounded by comic hands, inked paper edges, registration offsets and Ben-Day shading. “to be continued” is a story ending, not a button promising an implemented sixth chapter. Finishing CG06 must not create a nonexistent next stage.

## 11. Playback, replay and accessibility

### 11.1 First playback

Automatic playback means entry at the defined story boundary without asking the player to find or press a CG button. Once inside, provide auto-advance by default, Pause/Play, Previous panel, Next panel and an explicit **Skip story** action. An optional manual-reading mode stops on each panel. These are proposed control details for sample/player review, not a change to the current scenic performances, whose existing interaction rules remain intact.

- Ignore the gameplay tap that crossed a boundary until it is released; it must not accidentally advance or skip the first panel.
- Do not use an undifferentiated whole-screen tap as immediate skip. Visible controls have at least 48 logical pixels of touch area and accessible labels.
- Story controls reuse the current paper buttons and settings vocabulary. Do not add a separate futuristic video-player theme.
- Hide movement controls and Attempt HUD while the story owns input. Pausing/reading a CG does not increment attempts or stage elapsed time.
- Close/Back during an unfinished first play offers continuation later using the saved story bookmark and the ordinary return destination. It must not silently count as watching or completing a level.
- Explicit Skip counts as a deliberate story bypass, allows the specified handoff and keeps replay unlocked. Record it separately from watching the last panel.
- Story skip does not skip the 5-3 orchard, complete 5-4 before the final door, or bypass an unearned gameplay unlock.
- A missing/failed asset presents Retry and a safe Skip story/Return action in the shared paper UI. A story load failure must not strand earned campaign progress.

### 11.2 Journey buttons

Use compact, clearly labelled **Story** / **Replay story** controls at the boundaries in section 2. Give CG05 a label such as **After Sky Tower** so it is not mistaken for the 5-3 completion. The exact button arrangement needs phone-size samples; keep stage selection and Start stage visible.

| State | Presentation and behaviour |
| --- | --- |
| Locked | Disabled control with lock and a short prerequisite, no spoiler thumbnail or playback. Tapping/accessibility activation cannot enter the viewer. |
| Unlocked, pending first play | Available in the journey; first-play automation remains tied to its correct boundary. Manually viewing it may satisfy that story's viewing obligation, but never a gameplay prerequisite. |
| Watched | Replay enabled, opens at the beginning with optional panel navigation. |
| Skipped | Replay enabled; do not falsely label it watched. |
| Legacy-unlocked | Replay enabled for previously earned boundaries; migration does not claim the player watched it. |
| Interrupted | Offer Resume story, with Replay from beginning available. Preserve the distinction between a standalone replay and a pending gameplay handoff. |

Replay is a read-only story session: it cannot overwrite a gameplay checkpoint, award a clear, alter attempts/bests, reset a palette, launch a stage, or move the campaign's last-stage selection. Closing returns to the same chapter/card and scroll position. A story shared by two chapter boundaries has one stable ID and one saved state.

### 11.3 Unlock rules

Unlock on a **validated eligible boundary**, before starting its player, and persist that entitlement:

- CG01: first official-journey entry for a fresh profile; legacy profiles may replay it.
- CG02: the normal 5-1 prerequisite is satisfied. An already earned 5-1/Chapter 5 history also proves eligibility; do not relock legacy users.
- CG03: validated 5-1 clear.
- CG04: validated 5-2 clear.
- CG05: validated Sky Tower departure inside 5-3; an existing valid orchard checkpoint or 5-3 clear also proves that the boundary was crossed.
- CG06: validated 5-4 clear. Access to 5-4 alone, a feast flag or a brush-gift frame is insufficient.

Do not infer story entitlement from filenames, arbitrary scene indices in unvalidated JSON, highest displayed chapter number or a user pressing a disabled button. Use the existing campaign compatibility rules; legacy 5-4 access by itself does not invent 5-3 completion or CG05 eligibility.

### 11.4 Sound, reading and lifecycle

Respect existing music/effects preferences. Stop or suspend gameplay audio/capture before story playback, restore only the destination scene's permitted audio afterwards, and avoid playing both soundtracks at once. Cinematics do not request microphone, camera, motion or location permission. QR camera functionality remains separate and unchanged.

Store a transcript for captions, dialogue and meaningful sound lettering in reading order. Keep essential story meaning visible without audio. Allow reading holds to pause; support larger control text without clipping artwork. Reuse the existing reduced-camera-motion preference and independently respect the platform Reduce Motion setting. Apply either enabled preference to the CG player's static-focus/dissolve mode; do not add a competing story-only motion toggle.

On backgrounding, interruption, focus loss or route disposal: stop the timeline, release input ownership, suspend audio and persist a stable page/panel bookmark. Resume into a paused story with a clear Continue action, never a sudden camera jump. Late asynchronous loads must check the active session token before changing a disposed or different viewer.

## 12. Runtime integration plan

### 12.1 Reuse and ownership

Use the repository's existing presentation/controller/domain boundaries. The current app already uses ChangeNotifier-style controllers and explicit injected loaders; a new state-management dependency is unnecessary. Follow current architecture ADRs and keep new story state outside the shared movement simulation.

| Existing component | Reuse or integration responsibility |
| --- | --- |
| `main.dart` / Home official action | Request CG01 once for a fresh story profile before opening the normal journey. Do not affect workshop/debug routes. |
| `campaign/campaign_page.dart` / `openOfficialLevel` | Central pre-stage decision for CG02 across Start, Next and eligible resume paths; preserve canPlay, checkpoint warnings and route replacement semantics. |
| Campaign completion callbacks | Persist genuine 5-1, 5-2 and 5-4 completion, then schedule CG03, CG04 or CG06 before presenting their result actions. Never simulate a second clear. |
| `gameplay/scenic/scenic_controller.dart` | Insert an awaitable CG05 boundary before committing tower → orchard transition. Leave `ScenicRun.finish()` at the orchard exit. |
| `gameplay/glowworm/gouache_assets.dart` | Reuse appropriate bounded image loading/region drawing, after checking close-up resolution and ownership. Its name does not restrict it to gouache artwork. |
| `gameplay/scenic/scenic_transition.dart` | Reuse suitable loading-cover/lifecycle ideas or a small shared primitive. It is not already a general comic page player. |
| Shared paper theme/buttons/menu styles | Match the current official campaign and Chapter 5 controls. Keep stage pause menus and story playback controls semantically distinct. |
| Existing audio/preferences services | Keep mute/volume and lifecycle consistent; use current injection/testing patterns. |

Proposed small module boundary; these files **do not exist yet**:

```text
apps/mobile/lib/story/
  story_catalogue.dart           # stable IDs, prerequisites, page definitions
  story_progress.dart            # validated story-only state
  story_storage.dart             # versioned, recoverable local persistence
  campaign_story_coordinator.dart # idempotent boundary decisions and destinations
  story_playback_controller.dart # reading order, timing, lifecycle, bookmarks
  story_player_page.dart         # paper controls and accessible transcript
  story_page_painter.dart        # authored layers and viewport transforms
```

Pure transforms and eligibility/state transitions should be testable without Flutter rendering. The widget renders controller state; it must not schedule story playback from `build()`. Use injected asset, audio and storage interfaces so tests can exercise failures deterministically.

### 12.2 Authored page metadata

Each sequence needs a stable ID, art revision, style, ordered pages, local asset paths, transcript and default reading mode. Each panel needs a stable ID, geometry, essential-content/text bounds, focal target, entry motion, hold duration and optional bounded effect/audio cues. Transition layers carry their own anchors and depth order.

Validate before use: unique IDs; finite, in-range geometry; positive bounded durations; existing local assets; camera bounds covering essential content; legal page/panel references; no unsupported event names. Use a finite allowlist of campaign handoff intents, not arbitrary route names or script execution from a manifest. Story metadata cannot mutate a gameplay world or opt public maps into official-only behaviour.

### 12.3 First-play state machine

```text
ineligible → eligible/unlocked → queued → loading → playing
                                                   ↕ paused
                                           ended / explicitly skipped
                                                   ↓
                                       handoff pending → handed off
```

Error and Return paths retain a retryable pending state. Track `watched`, `skipped`, `legacyHandled` and `pending` separately; a single boolean cannot represent them safely. Queue each sequence once per profile for automatic play. Replaying the associated stage later does not force every CG again; the journey's Replay story button remains available.

Only one story session may own the screen/input at once. Duplicate completion notifications, double taps and widget rebuilds must converge on the same boundary token. Post-clear CGs must not alter the recorded completion time by adding their reading duration.

### 12.4 CG05 transaction

1. Validate that the live 5-3 run is leaving Sky Tower after its required moment/panorama and normal exit condition.
2. Save a valid safe tower-boundary continuation using the existing scenic checkpoint format, and persist a pending story intent for `cg05-colours-along-the-way`. Suspend the run, input, timeline and scene audio.
3. Play CG05, or present its retry/skip controls. Keep the current run/art until the destination is ready.
4. When ended or explicitly skipped, record the story outcome and a **handoff-pending** intent whose destination is the orchard of the same run.
5. Use the existing covered transition/loading transaction to commit the next scenic section exactly once. Persist the valid orchard checkpoint, then clear the story handoff intent.
6. Restore normal scenic input in the orchard. Only its actual final exit records 5-3 completion and unlocks 5-4 under ordinary campaign rules.

The tower snapshot's resume contract must be inspected during implementation: if it restores before departure rather than at departure, the coordinator must validate and re-arm the boundary without replaying the entire tower moment. Do not persist arbitrary mutable runtime internals as an unofficial checkpoint. Any necessary checkpoint-version extension needs explicit compatibility tests and documentation before shipping.

On a crash between steps 4 and 5, resume the orchard handoff without replaying CG05. On a crash after the orchard checkpoint but before clearing the intent, recognise that the destination was already committed. Never advance twice into another stage. A manual CG05 replay has no such handoff intent.

## 13. Story saves, compatibility and recovery

### 13.1 Recommended persistence boundary

Keep the current campaign progress schema 3 and its completed records, bests, known migrations and future-format protection intact. Prefer a **separate versioned story sidecar** for story metadata, with the same recoverable two-slot/checksum principles and serialised writes. Do not put new unversioned fields into an existing strict decoder or weaken validation to make a new file load.

Suggested story schema 1 stores:

- stable sequence IDs and earned unlocks;
- outcome (`watched`, `skipped`, `legacyHandled`, or no handled outcome);
- last stable page/panel bookmark and compatible art revision;
- one pending automatic boundary and its validated return intent;
- a monotonically ordered write generation and the recognised campaign reset epoch.

Do not store image bytes, per-frame transforms, arbitrary widget routes, a duplicate full campaign save or a mutable inventory. Palette states are authored story continuity. Sequence revision should reset only an incompatible story bookmark, not earned clears or unlocks.

### 13.2 Reconcile two stores deliberately

Campaign and story writes cannot be assumed atomic together. For post-clear stories, save the actual gameplay clear first, then record the story intent; on reopening, reconcile a known new-profile clear with a missing automatic-story outcome. A failed campaign write continues to use the existing session-only warning/retry policy. Story failure must not hide a campaign save failure or falsely claim durable completion.

For CG05, the validated tower/ orchard checkpoint and pending handoff protocol in section 12.4 are the recovery evidence. Keep one writer queue per store and deterministic reconciliation. If a write fails, show Retry and a clearly described session-only continuation; do not silently reset all story state or repeatedly auto-open the same page in a loop.

An explicit official-journey reset must clear both campaign and story progress consistently. Use a reset transaction/epoch or equivalent durable intent so a partially completed reset cannot resurrect story unlocks. Settings and workshop data remain outside that reset. Never perform a reset merely because an update, load failure or new CG is detected.

### 13.3 Existing players at first CG-enabled launch

Initialise story metadata only after distinguishing fresh campaign state from established progress. For an established profile:

- Backfill replay unlocks from validated existing clears/access and known compatible resumes.
- Mark eligible historical automatic events as `legacyHandled`, not watched. Do not force a backlog of six CGs when opening an updated app.
- Keep future, genuinely uncrossed boundaries automatic. A player before Sky Tower still receives CG05 at departure; a valid orchard continuation remains in the orchard with CG05 unlocked for replay.
- A cleared 5-3 proves CG05 eligibility. Legacy access to 5-4 alone does not prove a scenic clear. A cleared 5-4 proves CG06 eligibility independently.
- Preserve all current stage IDs, eighteen-stage count, 5-3 eleven-scene order, 5-4 identity, bests, attempts and valid gameplay resumes.

Story-sidecar absence is not permission to erase anything. If both story slots are corrupt or use an unknown newer version, preserve their bytes, avoid forced introductory replay storms, offer explicit recovery/retry, and retain safe campaign access. Never use a failed story parse to fall back to an empty campaign save.

### 13.4 Compatibility policy

Adding external pages and a controller boundary should not require changing V2 geometry or campaign content hashes. Preserve hashes where their current generation rules allow it. If a checkpoint or stage manifest genuinely changes, use the repository's version/content-hash rules and explicit known migrations; do not claim that every old snapshot is compatible or disguise structural changes as art-only.

Test upgrades from supported campaign v1/v2/v3, a current tower checkpoint, an orchard checkpoint, a 5-3 clear, legacy 5-4 access, a 5-4 continuation and a full completed journey. New story metadata should be safely ignored by older app versions. Because an older app cannot synchronise story metadata after a reset or later play, reconcile returning to the newer app using validated campaign facts and reset evidence rather than assuming perfect downgrade continuity.

## 14. Art production and resource plan

### 14.1 Sample package — first implementation phase

Generate review samples before committing to the full asset set. Use actual production heroes and endpoint screenshots as references. Each candidate needs a full landscape-page view, its panel-focused phone view and a small contact sheet showing intended camera order. Clearly label concepts as concepts.

| Sample | Required evidence | Decision it enables |
| --- | --- | --- |
| S01 | CG01 campus/café/lecture page and dorm/moon page; one A/B comparison of page rhythm. | Comic grammar, student continuity, readable dots/CMYK and emotional tone. |
| S02 | CG02 gift page with cover close-up and visibly empty palette. | Owner design, book/cover, palette shape, hand anatomy and readable gift exchange. |
| S03 | CG02 comic-to-paint spread and final 5-1 matched frame. | Portal texture, style change and uninterrupted gameplay handoff. |
| S04 | CG03 cyan-well spread paired with CG04 white-well spread. | Quiet gouache grammar, identity/end-scene matching and clear well continuity. |
| S05 | CG05 full-palette spread with correct tower outfit and orchard handoff frame. | Collected colours, memories and preservation of the orchard bridge. |
| S06 | CG06 blank-page proof, painting-in-comic shot and finished final two-page close-up. | Reality/gouache nesting, brush continuity, final composition and continuation lettering. |

Keep alternatives focused on a real choice such as comic panel density or final-spread composition. Do not generate a large set of nearly identical costumes or replace the approved hero. Present a simple timed pan/hold prototype after the page samples if needed to judge reading rhythm; it remains a concept, not the final integration.

**Review gate:** user selects the art/page direction and any prop changes before production masters and full functionality begin. Preserve selected IDs and exact reference files in an English selection record. Rejected versions may remain traceable but must not enter the runtime bundle.

### 14.2 Production deliverables

Proposed source layout, to be created in the later production phase:

```text
art/story-cg/
  README.md
  concepts/                     # labelled samples and review contact sheets
  selections/                   # explicit accepted versions
  references/                   # source/permission and build references
  production/
    style-bible.md
    continuity.md
    prompts/
    masters/cg01/ ... cg06/
    export-manifest.json
    review/                     # actual phone-ratio/player evidence
apps/mobile/assets/art/story-cg/
  catalogue.json
  cg01/ ... cg06/                # only selected runtime exports
```

Required art includes all approved pages, panel masks/illustrated extensions, book-cover close-up, empty/two-colour/full palette states, comic and gouache prop variations, portal layers, restrained glow/snow/paint-reveal layers, the final complete two-page painting and six spoiler-safe replay thumbnails. Sound lettering has intentional placement and a text equivalent; tiny AI-rendered gibberish is not acceptable finished lettering.

Keep original generation outputs and exact prompts/reference hashes intact; derive exports reproducibly with documented dimensions, alpha handling, crop anchors and colour choices. Record modifications and distinguish generated art from current gameplay screenshot references. Use the approved Swaybound character and visual vocabulary; the named film/comic references guide stylistic qualities, not copied panels, logos, costumes or a claim of affiliation.

### 14.3 Small animation vocabulary

Prioritise authored camera paths and strong still pages. Optional layers include a blink/yawn pose change, coffee steam, window light, book-page opening, paint bloom, a moving light, snowflake drift, palette pigment settling, brush-stroke reveal and the final stretch. Each must have a clear narrative purpose and a reduced-motion alternative. Do not make every background, ink edge and gutter independently move.

Physical contacts need approved start/end poses: receiving the book, holding/opening the palette, taking the brush, touching pigment and painting paper. Avoid crude cutout rotation that separates wrists, hands, brush tips or book hinges. When a full motion cannot be produced convincingly, use a deliberate comic panel cut rather than a visibly broken tween.

### 14.4 Loading and performance

- Preflight required assets and decode the first panel before leaving the current stable screen. Prefetch only the next page or tightly bounded transition layers.
- Dispose pages no longer needed; do not retain every full-resolution sequence for the whole campaign.
- Measure decoded image bytes, peak process memory, first-panel latency, transition stalls and frame pacing on the target iPhone. PNG download size is not decoded memory.
- As an initial investigation target, budget approximately 48 MiB for active CG raster layers, then revise using actual assets/device measurements. This is a proposal, not an existing guarantee; include any simultaneous outgoing/incoming gameplay scene in the peak measurement.
- Keep loading covered by appropriate illustrated art, with a visible retry path. Do not flash a black screen or expose half-loaded layers between story and gameplay.
- Keep images sharp at authored close-up scale without decoding oversized pages unnecessarily. Use selected panel-detail exports where this is cheaper than a gigantic all-purpose atlas.
- Respect current audio and texture ownership. A closed/replayed CG cannot leak listeners, decoded images, a sensor session or an old soundtrack.

## 15. Implementation sequence and commit checkpoints

The present delivery ends with this guide, its documentation links and installation of the existing application. The following checklist is future work, not a statement that those tasks have run.

### Phase 1 — Samples and selection

1. Capture current endpoint/prop reference frames and freeze the continuity sheet.
2. Prepare landscape page thumbnails and the six sample groups in section 14.1.
3. Review CMYK/Ben-Day strength, phone legibility, panel order, book/brush/palette details and final spread.
4. Show one comic and one gouache camera-path prototype where static samples cannot answer pacing questions.
5. Record the user's selections and changes. Stop before mass production until the direction is accepted.

### Phase 2 — Production artwork and complete functionality

1. Produce approved pages, close-ups, layers, text/transcripts, thumbnails and reproducible exports. Verify provenance, bounds and continuity.
2. Implement the generic local page player, viewport transforms, controls, accessibility, bounded loading and lifecycle handling against a small vertical slice.
3. Implement story catalogue, versioned metadata, migration/reconciliation and the single campaign coordinator. Test fresh and existing profiles before enabling triggers.
4. Connect CG01/02 and the genuine post-clear CG03/04/06 boundaries; keep gameplay completion ownership unchanged.
5. Connect CG05 at tower departure with transactional resume into the existing orchard. Verify full scenic completion still requires its final exit.
6. Add locked/unlocked replay controls and verify replay has no gameplay side effects.
7. Integrate all production pages/audio, tune handoffs and reading rhythm, and run the focused plus full relevant checks.
8. Build/install the normal `lib/main.dart` application for user review. An isolated preview alone is not delivery.

Use meaningful, reversible commits after independently verified milestones: accepted source/export set, working player, persistence/trigger integration, orchard handoff, complete art/UI integration, and later device fixes where each is substantial. Combine trivial edits naturally. Do not force a two-commit limit or make dozens of cosmetic commits. Commit messages and formal records remain English.

Future branch/push/PR decisions follow the user's instruction at that implementation stage and CONTRIBUTING.md. This request authorises committing and pushing **the guide into current PR #101**, not silently shipping the planned CG implementation or merging the PR.

### Phase 3 — Physical-phone review and refinement

The user reviews the complete flow on the actual iPhone. Record the installed build, sequence/panel, trigger path, expected result, observed problem, screenshot/recording when available, fix and retest result. Prioritise corrupted/lost progress, stuck handoffs and crashes; then framing/legibility, controls and pacing; then texture/effect polish. Preserve accepted art when fixing an isolated issue.

Do not mark this phase complete from an automated capture, successful build, installation or app launch. Those are separate forms of evidence.

## 16. Verification plan and acceptance criteria

### 16.1 Required automated coverage

| Area | Acceptance evidence to produce during implementation |
| --- | --- |
| Catalogue | Exactly six stable CG identities; all assets/transcripts valid; no duplicate panel IDs or out-of-range camera/essential bounds. |
| Fresh start | First Play official levels auto-plays CG01 once; returning/launching a tutorial does not repeat it or add attempts. |
| CG02 | All eligible official 5-1 entry paths share one decision; locked entry cannot play; last frame/handoff uses the real entrance. |
| Post-clear stories | CG03/04/06 fire from real clear callbacks, only once, with actual clear/bests saved before story playback. |
| CG05 | Tower arrival/replayed panorama do not trigger it; actual departure does; end/skip goes to orchard; orchard remains required for 5-3 clear and ordinary 5-4 unlock. |
| Save interruption | Kill/reopen before playing, during a panel, after outcome, during covered transfer and after destination save. No duplicate clear, lost checkpoint or double section advance. |
| Compatibility | Supported campaign versions, tower/orchard resumes, scenic clear, legacy round-door access, full journey, corrupt/unknown future story files and failed writes. |
| Reset | Explicit reset affects campaign/story consistently; incomplete reset cannot resurrect unlocks; ordinary load failure resets nothing. |
| Replay | Every locked control refuses playback; unlocked replay/close leaves campaign bytes, bests, attempts, active continuation and selected card unchanged. |
| Interaction | Pause/manual advance/skip/Back/Resume; held inputs at entry; double taps; loading errors; late async work after disposal. |
| Lifecycle/audio | Background/focus loss freezes timeline and audio; no camera/microphone/motion request; only the destination soundtrack resumes. |
| Phone layout | Four landscape ratios, safe insets and large text; all book covers, palette wells and final two pages fit; no flat side-fill; readable lettering/controls. |
| Style continuity | Real production hero/outfits/endpoints match; consistent well positions; no white sticker outline; comic and gouache grammar remain distinct. |
| Performance | Bounded raster ownership; no unbounded cache/listener growth across repeated replays; record actual phone timings and memory separately. |
| Regression | Current official tutorials, Chapter 5, QR/PIN playtest, settings, stage saves and existing scenic performances retain their behaviour. |

### 16.2 Commands for later implementation

Run from the repository root with the documented local Flutter/Node toolchain configuration. Start with the focused story tests added by that implementation, then the relevant complete suites. The story test filenames and asset-check script are to be created later; no nonexistent test command is presented as already passing.

```sh
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --reporter expanded
python3 scripts/campus-comic/build-art.py --check
python3 scripts/scenic/build-art.py --check
bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
bash scripts/flutter-tool.sh build ios --release --no-pub --target lib/main.dart
```

Record the exact source commit, commands and results. Run any newly required story-manifest/export checks alongside these. If schema/shared-runtime code changes, extend the associated contract/desktop tests rather than treating a screenshot as proof of compatibility. Do not conflate pre-CG baseline test totals with future CG coverage.

### 16.3 User device checklist

- [ ] CG01 starts at the first official-entry action and communicates routine, tiredness and uncertainty without excessive text.
- [ ] Comic pages show the accepted hero, visible but controlled CMYK registration and Ben-Day texture.
- [ ] CG02 makes the gift cover, empty palette, return to homework, eye-rubbing, decision to rest and absorption clear.
- [ ] CG02 changes style and hero cleanly into the actual 5-1 opening, with no visible input/loading jump.
- [ ] CG03 matches the real 5-1 ending and fills only the first well with cyan.
- [ ] CG04 matches the real 5-2 ending, preserves cyan and visibly fills the second well with white.
- [ ] CG05 uses the tower outfit/location, reveals a coherent full palette, then returns to the playable orchard closing.
- [ ] The orchard still introduces 5-4 and must be completed normally.
- [ ] CG06 follows the actual final door; the desk contains the correct brush, full palette and blank left/right pages before painting begins.
- [ ] The final spread includes the Chapter 5 experiences, remains gouache inside a comic world and shows lower-right “to be continued”.
- [ ] Locked stories cannot play; all unlocked stories replay without changing stage progress.
- [ ] Interrupting/resuming a story preserves the correct panel and destination; skip never skips unrelated gameplay.
- [ ] All essential art and text are visible on the actual phone with comfortable controls and no cropped final spread or flat scene margins.
- [ ] Audio/mute, reading pace, Reduced Motion and repeated playback behave comfortably; frame pacing, memory and heat are measured where relevant.

## 17. Requirement traceability and open selections

| User requirement | Planned location |
| --- | --- |
| Landscape pages and panel-following reading | Sections 4, 11 and 12.2. |
| American comic style, CMYK, Ben-Day dots and sound lettering | Sections 3–6 and 10. |
| Campus walk, coffee, lecture, late homework, yawn, moon/uncertainty | CG01, section 5. |
| Auckland bookstore, greeting, painted cover close-up and empty palette | CG02 P01–P02, section 6. |
| Homework, rubbed eyes, opened book, paint light, absorption, changed hero | CG02 P03–P04, section 6. |
| Correct 5-1 entrance and final environment | Sections 3.1, 6 and 7. |
| Cyan in the first well and snow white in the second | Sections 3.3, 7 and 8. |
| Full regional palette at Sky Tower with matching hero | Section 9. |
| Preserve the orchard after CG05 to introduce 5-4 | Sections 2.1, 9 and 12.4. |
| Wake at desk, discover brush/palette, paint blank final spread, stretch | Section 10. |
| Gouache within the final comic page; exact continuation text | Sections 10 and 10.1. |
| First automatic play and locked/unlocked repeat viewing | Sections 2 and 11–13. |
| Samples first, then full art/functionality, then user phone testing | Sections 14–16. |

The six story events, their ordering and orchard preservation are requirements. The page counts, working titles, dialogue, twelve-well colour map, exact controls/timings, new owner design and final painted composition remain explicit sample-stage selections. Performance targets and storage/module design remain implementation proposals to validate, not promises of tested behaviour.

## 18. Source references

Current source takes precedence over historical concept/isolated-preview status lines. These references establish the inspected baseline, not that CG implementation already exists:

- [Contribution workflow](../CONTRIBUTING.md), [mobile application](../apps/mobile/README.md) and [official campaign behaviour](SWAYBOUND_CAMPAIGN.md).
- [Campus remake guide](SWAYBOUND_CHAPTERS_1_TO_4_COMIC_ART_REMAKE_GUIDE.md), [approved campus selection](../art/campus-comic/p1/selections/2026-10-02-production-direction.md) and [production record](../art/campus-comic/production/README.md).
- [Glowworm guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) and [current production art](../art/glowworm-cavern/production/README.md).
- [Alpine guide](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md) and [production art](../art/alpine-ascent/production/README.md).
- [Scenic journey guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md), [refinement specification](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md) and [current refinement implementation](SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md).
- [Current 5-4 guide](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md), [round-door production record](../art/round-door-journey/production/README.md) and [reuse report](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md).
- [Campaign route integration](../apps/mobile/lib/campaign/campaign_page.dart), [progress model](../apps/mobile/lib/campaign/campaign_progress.dart) and [recoverable storage](../apps/mobile/lib/campaign/campaign_storage.dart).
- [Scenic controller](../apps/mobile/lib/gameplay/scenic/scenic_controller.dart), [scenic run/section completion](../apps/mobile/lib/gameplay/scenic/scenic_run.dart) and [glowworm ferry/shore state](../apps/mobile/lib/gameplay/glowworm/sectioned_run.dart).
- [Current campus integration evidence](evidence/2026-10-02-campus-official-integration/README.md), which distinguishes automated captures, release build, installation and actual user acceptance.

The original first-release documents describe a smaller historical MVP. This guide adds a later campaign-story plan under the user's explicit request; it does not silently amend public contracts or accepted architecture decisions.

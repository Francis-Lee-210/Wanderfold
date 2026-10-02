# Swaybound 5-3 Scenic Journey: Playtest Refinement Specification

Date: 2026-10-02 (Pacific/Auckland). Issue: #91.

Stage: **5-3 · The Colours Along the Way** (`nz-scenic-journey`).

Status: **Requirements specification; implementation and iPhone delivery recorded separately.** This document preserves the user's requested design in English. See the linked implementation and verification records for actual results; user acceptance on a physical device remains distinct.

Initial repair update: the [Sky Tower movement and downstream progression record](evidence/2026-10-02-sky-tower-progression/README.md) documents the fixed-composition rendering repair, automated checks and iPhone delivery. That evidence remains the baseline repair, separate from the later refinement. Current implementation and verification are recorded in the [refinement implementation record](SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md); final visual acceptance remains the user's device playtest.

Latest design addition — 2026-10-02: Sections 5.10–5.11 now specify the user's Sky Tower exterior-night panorama and the separate orchard closing scene with disappearing modern-day tourists. This replaces the earlier placeholder for future tower design and the existing green-hill ending. Latest clarifications also require the Auckland countdown directly on the tower shaft, and a central-church Interact trigger for Tekapo's aurora followed by walking to the right endpoint. Preserve the already-produced telescope and meteor sequence. Implementation evidence is linked above. The later device-feedback requirements below preserve the existing plant-growth and geothermal performances, restore fixed interaction markers, correct actor/prop contact, and replace procedural curtains and Auckland overlays with generated full-scene animation frames.

## 1. Authority, scope, and relationship to existing documents

This specification supplements the [original scenic journey guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md). Where they conflict, the requirements in this document take precedence for the next revision of 5-3. The [implementation handoff](SWAYBOUND_SCENIC_IMPLEMENTATION.md) describes the existing build and its earlier verification; it is not evidence that these refinements are complete.

The purpose of the revision is to make the journey concise, visually complete, and centred on distinct scenic experiences. Each scene should reach its memorable interaction quickly. The route should then move promptly to the next scene, subject to the specific sequences below.

### 1.1 Requirements that replace the earlier design

| Earlier rule or implementation | Revised requirement |
| --- | --- |
| Long walking corridors and an earlier proposed 12–16 minute overall journey | Substantially shorten each scene. Do not retain empty travel to meet an old duration target. No replacement total duration has been specified. |
| A Jump button plus separate interaction and performance-exit buttons | Replace Jump with one Interact button. Remove the separate interaction and exit-interaction controls. |
| Small player-controlled jumps in scenic scenes | The protagonist cannot jump anywhere in the new 5-3. |
| Performances can be skipped or stopped with Continue walking | Performances finish naturally. The player cannot choose to cancel or skip an interaction. |
| An interaction becomes unavailable after its first use | Support repeated interaction at applicable locations after the previous performance finishes. |
| Two generic optional moments in every scene | Use each scene's specified count and sequence. Waipoua, Rotorua, and Napier each have exactly one interaction location. |
| Player-controlled surfing | Abel Tasman surfing becomes a fixed, non-interruptible story sequence with a dedicated open-sea background. |
| Queenstown as another walk-and-bench scene | Play the seated rock-and-mountain sequence on entry, then transition automatically. |
| Milford controlled only by horizontal touch movement, with a far landing | Reuse rightward device-tilt rowing. Sail out of the right edge of the screen and transition directly. |
| Particle-based meteor or fireworks presentation | Use newly painted background frames for Tekapo's meteors and Auckland's fireworks; also create Tekapo's aurora background animation. |
| Auckland · A familiar city | Rename this scene to **Auckland · The sky city**. |
| Sky Tower telescope and bench moments, followed by an in-room hillside overlay | Remove both props and their interactions. One central Interact trigger moves the camera outside for a local night view, a rightward pan, and a full panorama, followed automatically by the next scene. |
| `view-hills-v1.png` and the existing hill-ending interaction | Retire that production image and ending. Create a separate closing scene matching the opening of 5-4, with modern-day tourists disappearing as the protagonist walks right; complete 5-3 only when the protagonist reaches the far-right edge alone. |

### 1.2 Continuing constraints

- Keep the established Chapter 5 **gouache** style and approved scene-specific clothing, character identity, skin colour, and hood direction.
- Keep 5-3 free of traps, damage, death challenges, dangerous water, or timing penalties. Auckland's countdown is a visual performance, not a player deadline.
- Keep the existing order through Auckland street and the Sky Tower interior, which remain separate scenes. Follow the tower with the new orchard closing scene in Section 5.11, replacing its former green-hill tail. This creates eleven presentation scenes; the runtime section layout is an implementation choice.
- Keep the original round-door journey as **5-4**, with stable identity `round-door-journey` and its existing progression records.
- Preserve approved concept art, including scene concepts and multi-scene character concept sheets. New production frames do not replace those references.
- Do not expand this work into the Web level editor, public level contracts, or a new backend feature.
- The Chapters 1–4 American-comic art remake is separate. The three standalone narrative CG sequences remain outside this revision: university study/exhaustion, the bookshop and entry into the picture book, and the return to reality followed by painting the final pages.

These are later official-campaign requirements. They do not rewrite the historical [first-release MVP](FIRST_RELEASE_MVP.md) or remove jumping from other stages.

## 2. Global pacing and interaction design

### 2.1 Short approach, meaningful experience, short departure

For ordinary walking scenes, use this rhythm:

```text
Arrival → brief walk → scenic interaction → brief departure → themed transition
```

- Place the scene's main interaction close enough to arrival that the player reaches it after a short walk.
- Remove long stretches that repeat the same view without adding a new experience.
- After the interaction, keep the remaining route to the next scene short.
- Shorten the authored route and reposition its actors, interaction anchors, camera range, checkpoints, and exit together. Increasing movement speed alone does not satisfy the request.
- Allow time for the actual performance to read clearly. Shorter travel does not mean rushing the character, music, fireworks, or sky animation.
- Do not add an extra walk or confirmation after a scene that explicitly ends with an automatic transition.
- Do not choose new fixed distances or durations as if the user had supplied them. Tune these during implementation and device review.

The scene-specific rules in Section 5 override this default rhythm. Queenstown starts with its performance immediately; Milford ends by sailing off-screen; Tekapo ends at the far-right path endpoint after its aurora interaction; Auckland ends after the fireworks; Sky Tower ends after the full exterior night panorama. The final orchard has a short walking sequence with disappearing tourists and no required interaction.

### 2.2 One Interact button replaces Jump

- Use the existing Jump control's position as the new **Interact** control in 5-3, respecting the current control layout and handedness preferences.
- Remove the separate Board, Disembark, Take a moment, and Continue walking button widgets. Contextual actions may use the single Interact control and a short contextual hint; they must not create extra action buttons.
- Keep interaction markers at fixed authored world positions, choosing a contrasting dot colour for each scene and a light/dark outline so they remain visible against its painted background. They must not follow the protagonist’s head. Te Paki must show the empty sandboard with its boarding marker before interaction.
- Interact starts a nearby scenic action, boards an available vehicle, performs the explicitly required end-of-ride dismount, or puts down a carried board, according to the current scene state.
- Disable player jumping at the gameplay-input boundary, including touch, keyboard, and any other supported control path. Removing the visible Jump label alone is insufficient.
- Keep left/right walking where that scene allows walking. Automatic sequences own character motion while they are running.
- An Interact press during an active performance must not cancel it, skip to its end, launch a second copy, or queue an unintended later action.
- At a location without a valid interaction, pressing Interact must not jump or leave the player in a movement-locked state.
- Define keyboard/controller equivalents consistently during implementation; this specification does not prescribe a new physical key assignment.

### 2.3 Natural completion and repeated interaction

Once started, an interaction plays to its authored end. Remove the existing in-scene option to leave the interaction early, including any equivalent keyboard skip path.

Where the scene remains playable after an interaction, pressing Interact again at the same location must allow the player to enjoy it again. A saved “seen” flag may record progress, but must not permanently consume the interaction or disable its hotspot. Repeated performances must return the character and props to coherent start/end states without duplicating actors or audio.

The user's explicit terminal sequences are exceptions to remaining in the same scene: Queenstown's seated sequence, Milford's off-screen departure, Auckland's fireworks, and Sky Tower's exterior night panorama proceed directly to their next transition. Tekapo restores walking after the church interaction; its far-right endpoint starts the transition. The orchard's far-right endpoint completes the stage. Do not add a replay prompt or waiting phase that contradicts those endings. These sequences can be experienced again by replaying the scene or stage. The detailed repeat policy for Abel Tasman's complete multi-part surfing sequence remains a tuning/design detail; the player must at least be able to perform every required contextual action in order using the same button.

Pause and backgrounding must freeze the current sequence and resume it coherently. They must not silently skip the performance or count it as completed. Normal application lifecycle handling remains available; removing an interaction-exit control does not justify an unresponsive application.

### 2.4 Framing, support, and scale

Repeated feedback identifies backgrounds that are cropped too aggressively and show too little change during travel. Rework framing per scene rather than applying the same zoom and foreground baseline everywhere.

- Show the full approved background composition in the normal establishing view, rather than keeping only a magnified central crop. Deliberate performance close-ups may temporarily crop the view; Te Paki's complete reveal is specifically required at its endpoint. Avoid arbitrary cuts to the sky, mountain tops, shore, observation platform, or other requested visual content.
- Preserve image aspect ratios. Do not stretch backgrounds to force them into the viewport.
- Make progression visible through suitable camera movement, background travel, and layer motion. Waipoua in particular must no longer feel like the character is walking against an almost unchanged crop.
- Validate the framing in actual landscape phone viewports, including the user's iPhone. A complete source PNG does not prove that the runtime displays its full composition.
- Anchor feet, seats, hulls, boards, and NPCs to the painted surfaces they visibly occupy. Reframing must move the corresponding support and contact anchors consistently.
- Keep controls readable without raising all scenery or cropping the landscape simply to reserve a large empty foreground band.

## 3. Character animation revision

### 3.1 Additional walking frames for every outfit

The current walking is too stiff, and some frames show feet facing left while the protagonist walks right. Generate additional walking frames for each scene's character outfit, including the separate Auckland street and formal Sky Tower outfits.

- Produce a coherent walk cycle with distinct contact, weight-transfer, passing, and recovery poses. Do not merely duplicate existing static poses or move the whole sprite up and down.
- Keep both feet anatomically consistent with the direction of travel. A right-facing cycle must not contain a reversed foot or leg copied from a left-facing pose.
- Keep stride length, body scale, head position, clothing proportions, and foot-contact height consistent across frames.
- Coordinate arm swing, leg motion, and modest clothing movement. Prevent sliding feet, abrupt frame-to-frame pivots, and visible changes in limb length.
- Test animation at actual in-game size and speed, including starting, stopping, and permitted leftward walking. Review the cycle in motion as well as on a contact sheet.
- The exact number of new frames and playback rate are not specified by the user. Select them through a representative animation test before producing the full wardrobe set.

**Walking cadence refinement:** Trial slower frame changes across all walking outfits while preserving the protagonist’s ordinary movement speed. This is an animation pacing adjustment, not a longer or slower walking route.

### 3.2 Identity and reference requirements

Use the [approved wardrobe references](../art/nz-scenic-journey/p1/SELECTION.md) and [Chapter 5 visual baseline](../art/nz-scenic-journey/p1/STYLE_BIBLE.md), subject to the newer control and scene requirements in this specification.

- Match the original side-facing hood/head angle in [traveller-alpine-v1.png](../art/alpine-ascent/production/masters/traveller-alpine-v1.png), also respecting the established 5-1 and original round-door traveller.
- The normal walk faces right. The hood must not acquire the previously rejected central crack, split, or incorrect front-facing construction.
- A front-facing or viewer-facing pose belongs only to the designated stationary performance pose, corresponding to the previously accepted eighth-pose exception. New walking frames must all retain the appropriate side view; the old eight-pose layout is not a limit on walk-cycle length.
- Keep exposed skin consistent with the approved R04/R05 reference. Preserve actual gloves and the established dark hood interior.
- Keep scene-appropriate clothing: forest exploration, sand clothing, beach shirt and shorts, and formal tower attire, with the accepted outfits for the other scenes.
- Do not introduce the future 5-4 magical cloak or paintbrush.

## 4. Revised scene sequence

| Order | Scene | Main experience and departure |
| --- | --- | --- |
| 1 | Waipoua · Between the giants | Short boardwalk approach, one repeatable forest interaction, short walk to transition. |
| 2 | Te Paki · The sea beyond | Early boarding, faster dune reveal, full background visible at the endpoint, Interact to leave the sandboard, prompt departure. |
| 3 | Abel Tasman · Carried by the tide | Shore arrival, automatic open-sea surfing, automatic board-carry walk to a bench, Interact to put the board down, short exit walk. |
| 4 | Rotorua · The earth breathes | Short bespoke geothermal boardwalk, one repeatable interaction, short departure. |
| 5 | Napier · A paper city at dusk | Walk on the existing painted promenade, one close-up accordion-and-guitar performance with the protagonist dancing, short departure. |
| 6 | Queenstown · Room to breathe | Immediate seated animation on the rock in the background, pointing at the mountains, then automatic transition. |
| 7 | Milford · Beneath the falls | Short dock approach, board a boat already on the water, tilt right to row, sail out of the right edge, then automatic transition. |
| 8 | Tekapo · A sky full of stories | Telescope interaction with painted meteor frames, short walk to the centrally framed church, Interact for the aurora, then walk to the far-right endpoint. |
| 9 | Auckland · The sky city | Start on the painted observation platform; Interact starts the tower-screen countdown and painted fireworks animation; transition automatically. |
| 10 | Sky Tower · All the roads | Short walk to the centre, Interact, camera moves outside to a matching night view, local framing, rightward pan, full panorama, automatic transition. |
| 11 | Orchard closing scene (display title not yet specified) | Match 5-4's opening watermill orchard and reuse its walking path; take a brief walk at normal speed as modern-day tourists disappear; at the far-right edge the protagonist is alone and 5-3 ends. |

## 5. Detailed scene requirements

### 5.1 Waipoua · Between the giants

**Reference:** [SC-K01 forest concept](../art/nz-scenic-journey/p1/images/sc-k01-waipoua-forest-v1.png).

**Reported issues:** The walkway sits too high, foreground vegetation does not sit against the bottom edge, background movement is difficult to perceive, the background appears incomplete, and the walkway's repeated pieces have visibly misaligned joins.

**Required composition and movement:**

1. Lower the walkway so that its **lower edge meets the bottom edge of the screen**. Keep the protagonist supported by its upper walking surface.
2. Place the bottoms of foreground plants against the bottom of the screen as well. Keep these foreground plants fixed while the protagonist walks; preserve the existing subtle background movement and the kiwi movement. Avoid plants appearing to float above an empty lower strip.
3. Use the resulting space to show more of the forest background and the scale of the trees.
4. Rework background scale and camera travel so the intended composition is visible and walking produces perceptible visual progression.
5. Make the walkway read as one continuous path. Align its perspective, plank thickness, upper surface, and edges across any joins; visible offsets between repeated pieces are unacceptable.
6. Add **a small number of kiwi birds walking past near the protagonist**. These are local living details, distinct from the outgoing kiwi/fern transition. They do not block movement or act as hazards.
7. Retain **exactly one interaction location**. Keep the forest/nature activity associated with that location; do not retain a second generic hotspot elsewhere in the scene.

**Preserved performance:** Keep the original visible plant-growth animation at the single hotspot, with the seedling growing in front of the path and remaining unobscured by foreground ferns. A crouching protagonist alone does not satisfy this interaction.

**Flow:** Arrival → short walk on the lowered continuous boardwalk → Interact for the single forest moment → natural completion and optional repeat → short walk → kiwi/fern transition to Te Paki.

**Acceptance:** The walkway and vegetation meet the viewport's lower edge; the forest composition is substantially more visible; camera travel is perceptible; joins are aligned; a few kiwi pass beside the traveller; one interaction can be used again; the exit follows shortly afterwards.

### 5.2 Te Paki · The sea beyond

**Reported issues:** Foreground plants are inappropriate here, the background is cropped, and the receding foreground dune lowers too slowly and still hides roughly half the background at its final height.

1. Remove the foreground vegetation from this scene.
2. Correct background scale and framing so the complete intended dune/sea composition can be revealed.
3. Preserve the successful idea of the foreground sand becoming lower as the protagonist advances.
4. Make that lowering happen much sooner along the shortened route.
5. Continue lowering the foreground sand until it no longer conceals the intended background composition at the endpoint. Stopping halfway down the background does not satisfy the reveal.
6. Keep a credible supported sandboarding route while the visual obstruction recedes. Do not make the player appear unsupported when the foreground drops away.
7. Keep the empty sandboard at the same scale and orientation as the board in occupied riding poses, before boarding and after dismounting. At the end of the sandboarding route, the player presses the new **Interact** button to leave the sandboard. This is the authored end-of-ride action, not an early performance-cancel option.
8. After dismounting, reach the next transition promptly without another long walking corridor.

**Flow:** Short approach → Interact to board → sandboarding with an accelerated foreground reveal → endpoint with the full intended background visible → Interact to dismount → prompt sand-dust transition to Abel Tasman.

The user has not requested that Te Paki become an automatic cinematic. Retain its current general travel-control approach where compatible with the new no-jump rule; exact speed and reveal timings remain tuning values.

### 5.3 Abel Tasman · Carried by the tide

**Reported issues:** Semi-transparent surf foam follows the protagonist even while they are off the board; the riding position does not convincingly sit on the sea; the background is cropped; and the existing shore structure looks like a reused asset rather than a seaside pier.

**Required sequence:**

1. **Shore arrival.** Start on the shore with the existing coastal background. Correct its framing so its full intended composition is visible. Do not draw the board-following surf foam around the walking protagonist.
2. **Boarding.** After a brief approach, use Interact to get onto the surfboard. Keep a coherent character-to-board contact animation.
3. **Fixed surfing story.** Boarding starts an authored surfing sequence. The player cannot steer the surfing movement or choose to interrupt it. The protagonist surfs forward across the sea.
4. **Dedicated open-sea background.** Paint a new background specifically for this part of the sequence: sea, distant islands, and distant mountains. **No beach or sandy shore should be visible in this surfing shot.** Keep the existing shoreline background for the shore portions rather than repurposing it as the sea shot.
5. **Water contact and waves.** Move the surfing presentation slightly lower so the board rests convincingly on the wave surface. Improve the authored wave crest, foam, spray, wake, board pitch, and body balance together. Take advantage of fixed timing to make the surf animation convincing. A translucent oval following the character is insufficient.
6. **Return and board carry.** After surfing finishes, animate the protagonist carrying the surfboard and walking toward a bench. The carried board must stay in the hands with consistent scale and grip; do not replace this passage with an empty-handed walk or a teleport.
7. **Put the board down.** At the end of the carry sequence, the player presses Interact to put down the surfboard and enter normal walking. This required action remains player-triggered.
8. **Short departure.** Walk only a short distance before the wave transition to Rotorua.

**New pier asset:** Create a wooden seaside pier with some barnacles on its coastal surfaces. Give it suitable supports, perspective, shoreline contact, and an accessible walking surface. Do not reuse the current generic shore bridge or the new Milford pier unchanged.

**Acceptance:** No surf foam follows the character ashore; the surfing shot contains sea and distant islands/mountains without a beach; steering is disabled during surfing; board and feet contact the water correctly; the carry-to-bench and put-down actions are visible; the new barnacled pier is used; the departure is brief.

### 5.4 Rotorua · The earth breathes

1. Remake the walkway specifically for this geothermal setting. Its materials, structure, perspective, and painted treatment must belong beside the pools and steam, rather than looking like an unchanged generic path.
2. Correct background scale and framing so the geothermal composition is fully represented in the viewport.
3. Keep **exactly one interaction location** and place it after a short approach.
4. Use the existing geothermal/steam-reveal idea at that single location. The user has not requested a new puzzle or several separate steam controls.
5. Let the interaction finish naturally and remain repeatable while the player stays at the location.
6. Keep the walk from the interaction to the steam transition short.

**Acceptance:** The path is visibly appropriate for the scene, feet contact it correctly, the pools and important background forms are not lost to the crop, and only one interaction hotspot remains.

**Preserved performance:** Retain Rotorua’s original nine-second steam-clearing reveal, its gentle camera emphasis, and the protagonist’s late viewing/waving pose. Reducing the hotspot count and replacing the path do not authorize removing or shortening this established interaction.

**Latest visibility correction:** Steam must be plainly visible before and during
the opening of the interaction. Use layered painted billows with a clear
dense-to-clear change, then reveal the colourful pools gradually. Preserve the
nine-second duration, one repeatable hotspot, camera emphasis, bench and late
traveller pose. This is a visibility correction, not a replacement interaction.

### 5.5 Napier · A paper city at dusk

**Reference:** [view-napier-v1.png](../art/nz-scenic-journey/production/masters/view-napier-v1.png).

1. Place the protagonist **directly on the walkway already painted into the background**. Align movement and support to that walkway instead of laying an unrelated foreground route over it.
2. Keep both the protagonist and NPCs grounded. Their feet must meet the same credible ground plane without floating or sinking.
3. Correct relative scale: the protagonist, accordion player, guitar player, and other visible people must be proportionate to one another and to the street.
4. Keep **exactly one interaction location** near the start of the shortened scene.
5. On Interact, move to a **close-up within the same scene**. Retain enough environmental context to understand where all three performers stand.
6. Animate the NPC with the **accordion** and the NPC with the **guitar** playing their instruments. Animate the protagonist **dancing beside them**.
7. Create and play an **accordion-and-guitar duet melody** for this performance. Both instruments must be audible as musical parts. A generic town ambience loop does not meet this requirement.
8. Coordinate the musicians' playing gestures and the protagonist's dance with the duet. Avoid static musicians under unrelated music.
9. At the natural end, return to a coherent walking composition. The same interaction can be played again. A short walk then reaches the next transition.

**Required production work:** Grounding/scale adjustments; accordion performance frames; guitar performance frames; protagonist dance frames; close-up camera composition; original duet audio with a clear beginning and end.

**Acceptance:** No actor floats; sizes are consistent; the close-up includes the two instrumentalists and dancing protagonist; the duet accompanies the performance; repeat playback works without overlapping audio or duplicate NPCs.

### 5.6 Queenstown · Room to breathe

**Reference:** [view-queenstown-v1.png](../art/nz-scenic-journey/production/masters/view-queenstown-v1.png).

1. Remove the added foreground footholds/platforms, bench, and plants.
2. On entering this scene, **immediately start** the animation of the protagonist sitting on the **rock already depicted in the background**.
3. Animate the protagonist pointing toward the distant mountains. Keep the seated body, hands, and gaze aligned to the rock and mountain direction.
4. Use the background rock itself as the visual seat. Do not introduce a replacement bench or a floating foreground seat.
5. Let this short scenic performance complete naturally.
6. At its end, trigger the transition to Milford automatically. Do not add a walking segment, an interaction-start button press, an exit-interaction button, or another confirmation.

**Flow:** Scene reveal → seated rock-and-mountain animation → transition → Milford.

**Acceptance:** The scene begins with the intended seated composition, no removed foreground props remain, the pointing action reads clearly, and the transition follows the completed animation without further input.

### 5.7 Milford · Beneath the falls

1. Create a **separate new wooden pier without barnacles**. This is a distinct asset from the barnacled Abel Tasman seaside pier.
2. Keep the bench in this scene and anchor it convincingly to the dock/shore.
3. Place the boat **in the water before the player interacts**. Boarding must not make the boat suddenly appear.
4. Put the boat's hull at the correct waterline before, during, and after boarding. The seated protagonist and oars must move with it; the boat must not hover above the fjord.
5. **Begin close to the dock**, with the bench feet on the wooden deck and the boat immediately alongside its edge. After boarding, gradually pull the camera farther back. Reduce the on-screen scale of the **boat, pier, and protagonist together** so the mountains feel enormous.
6. Show the complete intended fjord background, including the mountains and waterfall composition. Avoid zooming in so far that the scenery's scale is lost.
7. Use Interact to board after a short approach. Once aboard, **reuse the earlier rightward device-tilt rowing control**. This supersedes the existing touch-only horizontal-rowing presentation for the intended iPhone experience.
8. Only rightward tilt may propel the boat. Leftward tilt must never reverse it, and the arrow fallback must obey the same one-way rule. Reuse the established tilt ownership, neutral handling, and lifecycle behaviour where applicable. Do not treat tilting as a timed challenge or introduce a failure state. Non-sensor testing or accessibility fallback details remain an implementation decision; they must not replace the requested real-device tilt behaviour.
9. Let the boat travel toward the right edge of the screen and **continue until it disappears off-screen**. Camera behaviour must permit that departure instead of keeping the boat permanently centred.
10. Trigger the next transition directly after the boat leaves the screen. Do not add a far-bank docking, disembarking, or walking phase.

**Flow:** Near dock view with grounded bench and adjacent floating boat → brief approach and Interact → gradual camera pullback to the complete fjord → rightward-only tilt-controlled rowing → boat exits screen right → waterfall transition to Tekapo.

**Acceptance:** The two scenes use visibly distinct piers; the bench remains; the boat is visible on the water before boarding; the wide composition establishes mountain scale; rightward physical tilt moves the boat; sailing off-screen triggers the transition without another action.

### 5.8 Tekapo · A sky full of stories

1. Lower the foreground rocky path and remove the foreground plants, opening more of the lake and sky composition.
2. Put the **astronomical telescope first** along the route. The player reaches it after a brief walk and uses Interact.
3. Create **additional painted background frames** showing meteors moving across the sky. Use those frames to animate the meteor event. Do not use particle animation as the meteor implementation.
4. Preserve the lake, mountains, and other static background forms between frames so the sky moves without the landscape changing shape or shifting position.
5. Let the telescope interaction finish naturally. Its hotspot remains repeatable while the player stays there.
6. After the telescope, provide a **short walk to the Church of the Good Shepherd**. Do not reverse the order or place the church before the telescope interaction.
7. At the church trigger point, the Church of the Good Shepherd must be positioned in the **middle of the path and screen**. The player must press the shared **Interact** button to start the **background aurora animation**; arrival alone must not start it. Pull the camera back to reveal a broader composition while keeping the church recognisable.
8. Once the aurora finishes naturally, **restore ordinary walking**. The player walks to the **far-right edge of the path/screen**, which is the scene endpoint and starts the transition to Auckland. There is no exit-interaction button and no automatic transition immediately after the aurora.

**Surface-contact refinement:** Lower the telescope feet and church foundation slightly into the gravel. Preserve the rock texture’s original proportions and detail with small repeated, aligned sections; never squeeze the complete texture into a wide shallow strip. Retain both the telescope/meteor and church/aurora sequences.

**Flow:** Lower rocky path → telescope/meteor interaction → brief walk → centrally framed church → Interact → wider camera/aurora → walking resumes → far-right endpoint → transition.

Latest user clarification: preserve the already-produced telescope and painted meteor sequence. The church is a second, explicit Interact trigger, and its completed aurora releases movement for the final departure walk. These requirements supersede the earlier automatic church-arrival or post-aurora departure options.

**Acceptance:** Telescope precedes church; the path is lower and foreground plants are absent; meteors are visibly animated through painted frames; the aurora has its own authored background animation and wider camera; arrival alone does not start the aurora; completing it restores walking; only the far-right endpoint starts the next transition.

### 5.9 Auckland · The sky city

**Reference:** [view-street-v1.png](../art/nz-scenic-journey/production/masters/view-street-v1.png).

**Required name:** **Auckland · The sky city**. Replace the displayed “Auckland · A familiar city” title wherever this scene is identified to the player. A display-name change must not reassign campaign or save identity.

1. Create a new background that matches `view-street-v1.png` in composition and artwork, **except that the Sky Tower is not launching fireworks yet**.
2. Preserve the tower, buildings, observation platform, bystanders, camera angle, lighting character, and established gouache treatment. Do not remove the platform or people as happened in an earlier rejected production image.
3. Start the protagonist **directly on the observation platform painted into this background**. Do not require a long street approach or add a mismatched floating platform.
4. Pressing Interact starts the performance.
5. Display the countdown **3 → 2 → 1** on the decorative illuminated screen area directly **on the lower shaft/body of the Sky Tower itself**. It must read as part of the tower, not as a floating HUD timer or a label beside the protagonist.
6. After 1, play the fireworks show using **additional painted background frames**. Keep the overall scene consistent with `view-street-v1.png` throughout the sequence.
7. Show a coherent progression of fireworks rather than swapping unrelated paintings. Keep static landmarks and bystanders registered between frames; avoid buildings shifting, the terrace disappearing, or the tower changing shape.
8. Let the fireworks show finish naturally. The user cannot cancel it through a separate exit button or another Interact press.
9. At its end, automatically trigger the transition to the Sky Tower interior. Do not require another walk or confirmation.

**Whole-scene frames and local climax:** Generate each countdown numeral into a full city painting, directly on the lower tower-shaft display. Use complete painted backgrounds for launch, bloom, climax and ending so fireworks illuminate both the sky and the buildings, trees, terrace paving and spectators. Retain and actually show the original `view-street-v1.png` as a middle performance beat. Follow it with fully exploded, round, spreading blooms concentrated around Sky Tower, not fireworks covering the whole sky. Keep the successful warm reflected illumination even outside that local burst footprint. Derive the ending frame from this corrected peak: the same local blooms fall into sparse embers and dim afterglow, then return to calm night. Do not render runtime digit text or substitute a transparent fireworks overlay for these full paintings.

**Flow:** Firework-free platform view → Interact → tower-screen countdown from 3 to 1 → painted fireworks sequence → automatic interior transition.

**Acceptance:** The title is correct; the base scene has no premature fireworks; the platform and bystanders remain; the countdown appears on the lower tower screen; full-scene painted fireworks include the original view, a local tower-centred expanded climax and its matching illuminated afterglow while preserving the source composition; the sequence finishes and advances without a movement lock. Use approximately one second per digit. The exact show duration remains a tuning choice; the fully expanded peak must have a readable hold before its matching afterglow.

### 5.10 Sky Tower · All the roads

**Reference:** The exterior night view visible through the windows in [view-tower-v1.png](../art/nz-scenic-journey/production/masters/view-tower-v1.png).

**Progression baseline:** The earlier apparent movement stall was traced to the fixed background and following-camera combination. The initial repair and downstream checks are recorded separately in the [repair evidence](evidence/2026-10-02-sky-tower-progression/README.md). Preserve visible movement and reachable exits while implementing the new design below. The repair's automated checks and installation do not establish acceptance of this new performance.

**Required composition and sequence:**

1. Remove the astronomical telescope and the bench from this scene, including their existing interaction hotspots. Do not leave invisible triggers or obsolete prompts at those positions.
2. Keep the observation-deck setting and the approved formal protagonist outfit. After a short walk, the player reaches **the centre of the scene**.
3. Place **one interaction location at the centre**. Pressing the shared Interact button begins the authored viewing sequence; merely walking past must not silently start it.
4. Move the camera **outside the window**, shifting the focus from the interior and protagonist to the exterior night landscape. The protagonist must disappear on the same frame that the exterior view begins to appear, establishing first-person perspective throughout the crossfade; do not wait for the exterior to become fully opaque. Make this a coherent camera transition from the existing view.
5. Create a dedicated exterior night-view composition that matches the scenery visible through `view-tower-v1.png`: the same city, harbour, distant landforms, landmark relationships, night lighting, colours, and gouache treatment. It must feel like looking out through that window, not switching to an unrelated city panorama. The outside shot should show the landscape without the interior window frame obstructing it.
6. Begin outside with **a partial/local view** of that night landscape.
7. **Pan the camera to the right** across the night view. The scene artwork must support that travel without exposed edges, abrupt jumps, inconsistent landmarks, or a visibly stretched backdrop.
8. After the rightward pan, **pull back to show the complete night panorama**. Preserve this explicit order: local view first, rightward travel second, full view last. Do not begin with the full panorama or omit the final wide reveal.
9. Once the full panorama has been presented, automatically play the transition into the new orchard closing scene in Section 5.11. Do not return to an extra tower walk, restore the removed telescope/bench interactions, or ask for another Interact press.
10. The viewing performance finishes naturally and cannot be cancelled or skipped. Normal pause/background handling still freezes and restores it coherently. This is an automatic departure sequence, so it does not offer an in-place repeat before leaving.

**Flow:** Tower arrival → brief walk to the centre → Interact → camera moves outside → local night view → rightward pan → complete night panorama → automatic transition to the orchard closing scene.

**Acceptance:** No telescope, bench, or old hotspot remains; the central Interact trigger is reachable; the exterior art matches the view through the approved windows; the three exterior shots occur in the specified order; and the sequence transitions exactly once without locking movement or completing 5-3 early. Camera travel distance, shot duration, and transition motif remain tuning choices.

### 5.11 Orchard closing scene — modern visitors disappear

**Reference:** The scene encountered immediately on entering **5-4 · Beyond the Round Door**, **The watermill orchard**. See the [5-4 guide](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md) and the existing [daytime village master](../art/round-door-journey/production/masters/meadow-village-day-v2.png). This scene remains part of **5-3** until its final exit; it does not start or complete the playable 5-4 course on the player's behalf.

**Replacement and artwork:**

1. Delete the current **`view-hills-v1.png` production artwork** and remove the old hillside overlay/ending and its associated interaction behaviour when implementing this replacement. Update runtime references, exports, and production-gallery entries so the retired image is no longer used. Preserve approved scene and multi-scene concept references; they are not part of this deletion.
2. Generate a new scene that matches the environment and visual composition at the **opening of the current 5-4**, while adding **several tourists in modern clothing**. Keep the same Chapter 5 gouache style and a recognisable connection to The watermill orchard, rather than substituting another generic hill landscape.
3. Reuse suitable scenery from The watermill orchard where useful, including its landscape, orchard, buildings, watermill, and decorative fittings. Reuse the visual assets without importing the playable obstacle course or its mechanism state.
   **Reuse the supported walking path/ground from 5-4's opening for the protagonist's footing.** Select and arrange its safe path segments into a short continuous route with matching perspective and foot contact. This path reuse is required; it must not import the original course's full length, gaps, traps, or mechanisms.
4. Stage the modern visitors at appropriate sizes and with credible ground contact. Keep them visually separate from the protagonist so their progressive disappearance can be authored cleanly. They are scenic characters, not blocking colliders or interaction targets.
5. Prepare the clean underlying environment and independently removable tourist layers, or equivalent registered artwork states, so visitors can disappear without leaving erased patches, silhouettes, or changes in the scenery. This is a production safeguard for the requested effect, not a new story event.

**Required movement and ending:**

1. Enter this scene directly after Sky Tower's completed panorama and transition, with the modern-day tourists initially visible.
2. Let the player **walk the protagonist forward/right at normal walking speed** along a short, continuous, safe path reused from 5-4's opening. This independent closing scene must remain **brief**. **Do not deliberately slow the protagonist** to prolong the ending, and do not retain a long route merely because the scene is separate. Keep movement perceptible and supported throughout.
3. As the protagonist advances, the tourists **gradually disappear**. Tie this progression to the protagonist's forward travel, so it tells the story during the walk instead of removing everyone at arrival or waiting for an unrelated timer.
   Fit the disappearance staging into that brief, normal-speed walk. Adjust tourist placement and disappearance timing to the short route; do not lengthen the route, reduce movement speed, or add an idle wait to finish the effect.
4. By the time the protagonist reaches **the far-right edge of the screen**, every tourist has disappeared and **only the protagonist remains**. The disappearance must be visibly staged across the approach; ordinary camera scrolling that merely moves a still-populated crowd off-screen is not a substitute for the requested effect.
5. Reaching that rightmost endpoint alone **ends 5-3** through the normal completion flow, with one completion event and the normal 5-4 unlock/handoff. Do not end 5-3 when the panorama finishes, when this scene loads, or while tourists remain visible.
6. This closing scene has **no scenic interaction requirement, traps, hazards, puzzles, or mechanisms**. Do not carry over the deleted hill interaction or require Interact at the final edge. In particular, do not import the 5-4 sluice/float puzzle, delivery-barrel/cart encounters, or gaps requiring jumping. The global no-jump rule still applies.
7. The actual 5-4 opening remains its existing playable stage. Sharing scenery does not change its maps, obstacles, gifts, completion record, or save identity.

**Flow:** Tower transition → familiar watermill-orchard setting with modern tourists → brief rightward walk at normal speed on the reused 5-4 path as visitors progressively disappear → far-right endpoint with the protagonist alone → 5-3 completion → normal access to 5-4.

**Acceptance:** The replacement clearly matches 5-4's opening and reuses its supported walking path. The scene is brief at normal protagonist movement speed, with no deliberate slowdown, padded distance, or wait for the disappearance effect. Modern tourists are present at arrival, disappear progressively during forward travel, and are all absent before the endpoint completes the level. Only the protagonist remains as a visible character in that final shot. No retired hill artwork, old hill hotspot, trap, or gameplay mechanism is active. The closing scene's displayed title, visitor count, disappearance treatment, and exact short distance are not yet specified.

### 5.12 Generated painted transitions

Replace the procedural particle curtains, repeated kiwi cutouts, synthetic foam and coloured rectangles with generated gouache animation keyframes. The wave cover and cream-foam-to-steam reveal must closely follow the approved `SC-T01-W` concept (`art/nz-scenic-journey/p1/images/sc-t01-w-wave-to-steam-v1.png`). Match its broad turquoise/cream curls, pale mint mist and picture-book brushwork in both phases. Other transitions retain their respective forest/kiwi, sand, geothermal steam, Napier paper/confetti, lake mist, waterfall, starry sky, city light and orchard leaf themes in the same style.

Each transition uses authored frames for covering, full opaque cover, material evolution and reveal. A simple moving clip boundary may reveal those paintings, but visible transition content must come from the generated frames. Fully cover the outgoing scene while loading; retain that transition’s frames after committing the incoming scene so the reveal continues coherently. Pause/background interruption must preserve the same timing and transactional scene commit. Nearby walking kiwi inside Waipoua remain ordinary scene details and are not removed by this transition replacement.

**Approved widescreen refinement:** Preserve the current approved paintings;
do not redesign or redraw the transition set. Precisely separate the four
approximately 836 × 470 source cells without neighbouring-cell bleed. Outpaint
only their left and right edges, keeping each original composition centred,
to produce independent frames around 2.17:1 for the 874 × 402 phone test
viewport. Check every result against its source for composition, palette,
brushwork, object count and invisible outpaint joins. Retain the original
atlases and concepts. Save the final per-frame PNGs, exact prompts and source
crop provenance in the production artwork pack.

Decode each independent frame at sufficient resolution rather than shrinking
the entire four-cell atlas to 1024 pixels first. Preserve image proportions and
the complete composition; do not stretch a 16:9 cell across the phone. At other
viewport ratios, keep the complete painting uniformly scaled with a painted
surround if needed. The loading curtain must still cover the entire viewport.

Target **approximately 4.8 seconds** per transition: **1.1 seconds to cover**,
**2.6 seconds to show the four frames**, and **1.1 seconds to reveal** the next
scene. Each frame, including the first and last, gets a full-screen hold;
crossfades occur between those holds. A late decode extends the last opaque
hold safely instead of skipping frames, looping the sequence or revealing
unloaded artwork. Pause freezes all phases. Incoming art must retain the
outgoing transition's independent frame set through the reveal.

## 6. Production deliverables

### 6.1 Artwork and animation inventory

| Deliverable | Required content |
| --- | --- |
| Expanded wardrobe walk cycles | Additional side-view walking frames for every scene outfit; correct right-facing feet, stable hood construction, scale, and contact anchors. |
| Waipoua path and local life | Continuous aligned boardwalk presentation based on SC-K01; bottom-aligned plants; a few nearby walking kiwi. |
| Te Paki reveal | Reframed background and faster-lowering foreground dune that fully reveals the intended background at the endpoint; no foreground plants. |
| Abel Tasman sea plate | New open-sea background containing sea, distant islands, and mountains, with no beach. |
| Abel Tasman surf sequence | Boarding, authored forward surfing, improved waves/foam/contact, return, board-carry walk toward the bench, and player-triggered board put-down. |
| Abel Tasman pier | New seaside timber pier with some barnacles. |
| Rotorua walkway | A new or remade geothermal-appropriate walkway with proper support and perspective. |
| Napier performance | Accordion-player animation, guitar-player animation, protagonist dance, grounded scale relationships, and a close-up camera sequence. |
| Queenstown rock performance | Seated and mountain-pointing animation on the existing background rock; removal of the added footholds, bench, and plants. |
| Milford pier and boat staging | A separate new timber pier without barnacles; retained bench; visible moored boat; correct waterline and small-boat/large-mountain framing. |
| Tekapo sky sequences | Registered painted meteor background frames and an authored aurora background animation, with telescope-first/church-second staging, an explicit church Interact trigger, central church framing, and a final walk to the right endpoint. |
| Auckland base and show | Firework-free derivative of the accepted street background; lower-tower countdown from 3 through 1; registered painted fireworks frames preserving the platform and people. |
| Sky Tower panorama | Remove the telescope and bench; retain one central interaction; create exterior night art matching `view-tower-v1.png` and the camera sequence from local view through rightward pan to full panorama, then transition automatically. |
| Orchard closing scene | New composition matching the opening of 5-4 with modern tourists, a clean environment and removable visitor layers/states; progressive disappearance during a brief normal-speed walk; solitary far-right completion. Reuse the opening's supported walking path and suitable orchard scenery without its traps or mechanisms. |
| Retired hill-ending assets | Remove `view-hills-v1.png` from production use and remove its old overlay/interaction references. Preserve approved concept collections and update affected manifests, exports, and gallery records. |

For multi-frame background production, keep the static composition locked between frames. New frames must not introduce landmark drift, changing perspective, unintended disappearing people, texture flicker, or unintended rescaling. The orchard tourists' explicitly authored disappearance is an intentional exception; its scenery must remain stable. Sky Tower's deliberate pan and pullback must preserve a coherent landscape. Derive variants from the accepted master/reference rather than treating each frame as a new composition.

Keep source masters, prompts, references, revision identifiers, and export metadata. Preserve approved concepts. Confirm representative motion and framing on a phone before generating a large batch. Frame counts, image sizes, atlas layout, decode strategy, and texture-memory limits are engineering choices to be measured, not user-specified numbers.

### 6.2 Audio

The explicitly requested new musical asset is the **Napier accordion-and-guitar duet**. Compose/produce it as a performance cue with both instruments recognisable, synchronised to the playing and dancing sequence. Repeating the interaction must restart or replay it cleanly, without layered copies of the previous cue.

Keep appropriate existing environmental audio elsewhere, adjusting it to the revised timing. Surf sound should follow the authored surf sequence, rowing sound should follow the paddle/water motion, and fireworks sound should follow the painted show. Existing volume/music/effects settings and lifecycle pause behaviour remain applicable. The user has not specified a new musical score for every region.

## 7. State, progression, and save behaviour

The following are implementation safeguards derived from the requested design, rather than additional story beats:

- Give walking, boarding, automatic performance, manual vehicle travel, endpoint action, and transition phases clear ownership of movement and Interact input.
- Every performance must have a reachable natural end. On completion, explicitly release its movement lock or start the specified transition once.
- Repeated Interact presses must not create overlapping sequences, duplicate music, or stale callbacks that relock the character later.
- A completed interaction's saved state must not disable its repeatable hotspot. Separate “has been seen” from “can be used now.”
- Do not depend on a jump to reach an exit, board a vehicle, recover a support position, or escape a stuck state.
- Stop and neutralise tilt capture on pause, backgrounding, leaving Milford, or closing the stage. A late sensor event must not move the player in the next scene.
- Preserve the established opaque themed transition contract: keep the outgoing scene until the cover is complete and the next scene is ready, then commit the change once. Shorter routes require earlier asset preparation; do not hide slow loading by extending walking distance.
- Save stable sequence boundaries and coherent support positions. Do not restore a half-boarded character, a missing surfboard, a floating boat, or a permanently locked performance.
- Reconcile existing scenic checkpoints with shortened/repositioned routes. Provide a validated mapping or an explicit safe recovery within the same intended scene; preserve unrelated progress and explain any invalidated scenic continuation.
- Replace the old tower/hill-tail continuation boundary with validated restoration for the tower panorama and the separate orchard closing scene. Restoring a late orchard checkpoint must produce the corresponding tourist visibility state; it must not repopulate the final shot or trigger completion while visitors remain. Define how backtracking affects disappearance consistently during implementation; do not let input reversal bypass the final solitary endpoint.
- Keep all previous 5-4 clears, access rights, and valid continuations attached to `round-door-journey`. Do not mark 5-3 complete merely to bypass a blocker.
- Completing an intermediate performance or leaving an intermediate scene is not completion of the whole stage. Sky Tower's full panorama triggers only the orchard transition. Keep one final 5-3 completion event at the orchard's far-right endpoint, after all tourists have disappeared.

Use the existing shared movement, input, audio, asset, and persistence foundations described in the original guide and [Chapter 5 reuse report](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md). Scene-specific camera and animation changes do not require a new physics engine or changes to ordinary stages' jump controls.

## 8. Implementation order and review gates

This section describes the remaining implementation sequence, using the separately delivered movement repair as its baseline. Documenting the new design does not implement or verify it.

1. **Retain the progression repair as a baseline.** The initial Sky Tower repair has been checked and delivered separately. Preserve its input-to-visible-movement and continuation guarantees while applying the newly supplied tower and orchard design. Earlier Waipoua/Auckland reports and downstream progression remain regression targets.
2. **Establish the shared interaction and pacing revision.** Replace Jump with Interact, remove the extra buttons and skip path, implement repeatable applicable moments, and shorten scene routes while retaining the exceptions in Section 5.
3. **Validate representative motion and framing.** Produce a representative improved walking cycle, resolve support/scale anchors, and prove that the revised background composition works at phone aspect ratios before multiplying assets.
4. **Implement regional batches.** Complete Waipoua/Te Paki; Abel Tasman/Rotorua; Napier/Queenstown; Milford/Tekapo; Auckland; then Sky Tower and the orchard closing scene. Each batch must include its full entry, interaction where applicable, departure, transition, and safe restoration behaviour. Keep the tower/orchard redesign separate from the earlier movement-fix commit.
5. **Verify the continuous journey.** Traverse all eleven presentation scenes from a normal start and from existing/new continuations; verify the tower panorama-to-orchard transition, solitary orchard endpoint, 5-3 completion and the 5-4 handoff; install for the user's full test.
6. **Tune from the user's device feedback.** The tower and orchard design is now specified; their actual visual, pacing, and interaction acceptance remains a later device-review step, like the other revised scenes.

Make local commits when a meaningful stage is complete and has passed its relevant checks. Keep useful rollback points without committing every small edit or forcing all work into two oversized commits. The standing restrictions remain: **do not push, open a pull request, or merge**. This document does not authorise publishing the work.

## 9. Acceptance and verification matrix

The matrix below defines the required acceptance scenarios. See the [implementation record](SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md) for implemented coverage, exact checks, visual evidence and remaining physical-device acceptance; the matrix alone is not proof of verification.

| ID | Acceptance scenario |
| --- | --- |
| G01 | Each walking scene with an interaction reaches it after a brief approach and its exit shortly afterwards; the interaction-free orchard uses a short closing walk; no scene adds padding to preserve the earlier total-duration target. |
| G02 | The former Jump position contains the only Interact control; no separate interaction/exit-interaction buttons remain; no input path produces a player jump in 5-3. |
| G03 | A running performance cannot be skipped/cancelled; repeated button presses cannot overlap or queue unintended actions; normal pause/resume preserves its state. |
| G04 | Applicable completed interactions can be played again; explicitly automatic terminal scenes leave promptly instead of offering an extra replay/exit step. |
| G05 | Every outfit's walking cycle is visibly smoother, has consistent feet and hood direction, and maintains ground contact at gameplay size. |
| W01 | Waipoua follows SC-K01: low continuous boardwalk, plants attached to the bottom edge, fuller moving background, nearby kiwi, and one repeatable hotspot. |
| D01 | Te Paki has no foreground plants, reveals the complete background sooner, reaches a fully revealed endpoint, and uses Interact to leave the sandboard. |
| B01 | Abel Tasman begins ashore without character-following surf foam and uses a newly made barnacled seaside pier. |
| B02 | The automatic surf shot uses the new beach-free sea/island/mountain background, convincing low water contact, and improved waves and body motion. |
| B03 | Surfing leads into the board-carry walk toward a bench; Interact puts the board down; a short walk reaches the next transition. |
| R01 | Rotorua has its own appropriate walkway, a complete intended background composition, and only one repeatable interaction. |
| N01 | Napier's protagonist and NPCs stand on the background promenade at correct relative scale; the one interaction gives a close-up duet and dance with both instruments audible. |
| Q01 | Queenstown removes added platforms/bench/plants, starts seated on the background rock, points toward the mountains, and transitions automatically. |
| M01 | Milford starts near a separate barnacle-free pier with the bench grounded on its deck and the boat immediately adjacent in the water; after boarding, gradual pullback reveals the full mountain scale without a boat-position jump. |
| M02 | Leftward tilt cannot reverse the boat. On the physical iPhone, rightward tilt rows the boat until it disappears off the right edge, triggering transition without a far landing or dismount. |
| T01 | Tekapo's lowered rocky path has no foreground plants; telescope interaction precedes the short walk to the church; meteors use painted background frames. |
| T02 | The church is central at its trigger; Interact starts the wider aurora shot; walking resumes after its natural end and the far-right endpoint triggers departure. The telescope and meteor sequence remain intact. |
| A01 | The displayed name is Auckland · The sky city; the firework-free base retains the source platform, people, and overall composition. |
| A02 | Interact triggers lower-tower-screen digits 3 through 1, then composition-consistent painted fireworks frames, then the automatic tower-interior transition. |
| S01 | Sky Tower entry, central interaction, pause/resume, continuation, panorama-to-orchard transition, final orchard exit, stage completion, and later progression have no unresolved movement lock. |
| S02 | The initial repair evidence remains distinct from device acceptance of the newly specified tower panorama and orchard ending. |
| S03 | Sky Tower contains no telescope, bench, or associated old hotspot; a short walk reaches one central Interact trigger. |
| S04 | The camera moves outside to night art matching the approved window view, shows a local view, pans right, then reveals the complete panorama in that order. |
| S05 | The full night panorama triggers the orchard transition automatically and exactly once, without an extra walk/button, a return to the old hill overlay, or premature 5-3 completion. |
| O01 | The orchard closing scene matches the opening of 5-4 and adds modern-day tourists; reused scenery introduces no traps, puzzles, mechanisms, or required jump. |
| O02 | Tourists are visible at arrival and progressively disappear as the protagonist walks forward; at the far-right edge all are gone and only the protagonist remains. |
| O03 | The solitary far-right endpoint completes 5-3 exactly once without an interaction; the normal 5-4 handoff and its existing progress remain intact. |
| O04 | `view-hills-v1.png` and its obsolete ending/interaction are retired from production use; references and gallery entries are updated while approved concepts remain preserved. |
| O05 | The closing scene reuses 5-4's supported walking path and remains brief at normal walking speed; tourist disappearance fits the short route without slowing the protagonist, padding the route, or adding a wait. |
| X01 | Generated gouache transition frames replace procedural particles and repeated kiwi cutouts; the wave/steam phases match SC-T01-W. All transitions survive delayed loading and lifecycle interruption; outgoing inputs cannot leak into the next scene; progress is committed only once. |
| X02 | Existing and new saves recover safely on shortened routes; unrelated campaign progress and 5-4 identity/access remain intact. |

### 9.1 Implementation checks

Use targeted unit/widget tests for the revised state and input rules, especially natural performance completion, repeated interaction, endpoint actions, tilt ownership, and recovery. Cover the tower's ordered camera sequence and automatic orchard entry, travel-linked tourist disappearance, pause/restore and reversal, and completion only at the empty far-right endpoint. Add regression cases that reproduce actual movement locks. Existing tests that only teleport directly to exits are not sufficient evidence for the complete input-to-transition journey.

From the repository root, relevant existing validation entry points include:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh analyze
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic test/campaign
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

Run affected shared-runtime and asset-export checks when those areas change. Before device delivery, build the integrated `lib/main.dart` target and verify installation/launch. Record the exact commands, commit, device, results, and any unrun checks in the implementation evidence.

For visual acceptance, capture the representative entry, interaction where applicable, and exit of each revised scene, plus motion recordings for walking, surfing, the duet/dance, rowing, meteors, aurora, fireworks, the tower's exterior pan/full-view reveal, and the orchard tourists' disappearance. Compare the exterior panorama against the night scenery in `view-tower-v1.png` and the orchard against the actual 5-4 opening. Measure background-frame loading and memory on the phone. Automated tests, successful installation, and the user's full playtest are separate evidence categories.

### 9.2 Details deliberately left open

The user has not specified exact approach/exit distances, per-scene durations, walk-cycle frame counts, cinematic frame rates, tilt thresholds, camera coordinates, countdown cadence, duet length, or fireworks/aurora durations. For the new ending, the tower-pan speed and extent, wide-view hold time, transition motif, orchard scene title, number and clothing details of tourists, disappearance treatment, and backtracking policy also remain open. These are tuning decisions, not missing permission to document the design. The church trigger and post-aurora walk are explicitly fixed by the latest user clarification. The repeat boundary of the full surfing sequence remains a tuning detail subject to the sequence requirements above.

Do not use these open values to change the required scene order, reintroduce jumping or skip controls, add long travel, remove requested art, or regress the repaired Sky Tower progression while producing the new visuals.

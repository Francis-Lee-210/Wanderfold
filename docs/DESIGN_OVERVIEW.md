# Wanderfold design overview

This is a concise account of the team's documented design intent and the
implementation described by the README's
[combined source baseline](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline).
It does not turn an
unmerged plan, a concept image or a device launch into completed functionality.

## A journey from observation to creation

The story concept begins with a university student moving through everyday
campus life. A book opens a painted world in which attention to light, movement,
sound and place becomes a way to collect the colours for a personal story.
The ending connects that experience to creating something of one's own. This
narrative also connects the product's two roles: playing an authored world on a
phone and constructing a new one in the desktop workshop.

Chapters 1–4 contain fourteen retained tutorials with Auckland campus comic
art. Ink, halftone and deliberately offset print colours distinguish everyday
life from Chapter 5's softer gouache world. Chapter 5 contains four longer
experiences with different pacing:

| Stage | Experience and design purpose |
| --- | --- |
| 5-1, Glowworm Cavern | Explore light, sound, caves and a river journey; readable mechanisms gradually give way to an observational passage. |
| 5-2, Alpine Ascent | Climb through changing weather, rest at camp and reach sunrise; touch movement and deliberate voice/tilt actions have distinct roles. |
| 5-3, The Colours Along the Way | Travel through New Zealand scenes with safe interactions, sandboarding, surfing and rowing; Interact replaces Jump. The orchard remains the bridge to the following adventure. |
| 5-4, Beyond the Round Door | Combine traversal, environmental mechanisms and cooperation with the original cast; the paintbrush gift and final door connect to the wider creative theme. |

These are fictional game spaces inspired by locations, not real travel routes
or physical climbing instructions. Stage content, checkpoints and unlocks are
separate from optional cinematics. The current source implements the six-sequence comic/picture-book player,
transcripts, automatic story handoffs, replay and local story progress. The
required order is **Sky Tower departure → CG05 → playable 5-3 orchard → actual
5-3 completion → 5-4**. This is verified against the campaign coordinator and
scenic controller, not inferred from production artwork. Physical-device
acceptance remains a separate check; follow the [walkthrough](MOBILE_WALKTHROUGH.md).

## Why a phone and a desktop application

Players need comfortable touch movement and access to real device input.
Creators need room for a palette, a large canvas, properties, connections and
precise editing. Mobile therefore owns the native adventure; React Web owns
creation, accounts and community. Both use the same backend for fixed snapshots
and results. The browser's player helps an author iterate quickly using equivalent
inputs, while a physical-phone run tests how the same stage feels with sensors.

A Working Draft, a named Saved Version, a temporary Level Snapshot and an
Approved Version serve different purposes. Explicit saving and immutable
snapshots make a report traceable to the map actually played. Later edits do
not silently change an existing phone test or an approved community version.

Web now concentrates new authoring on **Glowworm, Alpine and Round Door**, with
eight scenes across those three themes. Their artwork provides a setting while
the author supplies terrain, start/exit and mechanisms. Paper Theatre remains a
Mobile experience; retiring its Web editor and previews does not remove the
campus story or convert existing saved content. Legacy Pixel maps retain their
existing Web support without becoming a fourth new-stage theme. The
[compatibility guide](WEB_MOBILE_TEST_GUIDE.md#content-compatibility) explains
these boundaries for people opening older work.

## Interaction principles

- Teach one interaction clearly before combining it with others. Put calibration
  and permission requests in an understandable context; display the input source
  and capability failures rather than manufacturing success.
  A brief audio/headphones notice introduces the journey, while a separate quiet
  microphone preparation measures the surroundings and, where relevant, restored
  music. Players wait for readiness before making the requested sound.
- Keep touch movement separate from sensor-driven mechanisms. Gold activation
  regions and context hints explain when a mechanism accepts input.
- Let a phone be held naturally. Floating controls, adjustable sizes/opacities,
  control-side mirroring and reduced motion support different users. These are
  design provisions, not a claim that a formal accessibility study is complete.
- Preserve local progress and meaningful retries. Checkpoints, explicit restart
  choices and recoverable settings reduce accidental loss. Restarting an app
  must not be confused with resetting a journey or clearing its storage.
- Preserve each scene's identity while sharing its runtime. Theme artwork is
  presentation; physical hazards and rules come from authored components.
- Separate genuine hardware input, browser equivalents and synthetic test input
  in evidence. A control slider cannot prove microphone or gyroscope reliability.

## Design records and their status

The following records explain the choices and their evolution. Their dates,
prototype proposals and later superseding notes matter.

- [Original master plan and its English implementation companion](SWAYBOUND_IMPLEMENTATION_PLAN.md): historical scope and architectural intent.
- [Campus comic art guide](SWAYBOUND_CHAPTERS_1_TO_4_COMIC_ART_REMAKE_GUIDE.md): university references, print language and tutorial preservation.
- [Glowworm guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) and [Alpine guide](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md): bilingual design/production records.
- [Scenic journey guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md), [later refinement](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md) and [implementation handoff](SWAYBOUND_SCENIC_IMPLEMENTATION.md): distinguish initial proposals from later interaction choices.
- [Beyond the Round Door](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md): the current numbering of the historical round-door design.
- [Story CG plan](SWAYBOUND_STORY_CG_GUIDE.md): cinematic intent and exact handoffs, with its own implementation boundary.
- [Mobile redesign](WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md): painted Home, Wanderfold branding, floating controls and menus.
- [Web optimization](WEB_OPTIMIZATION_SPEC.md): desktop authoring, recovery and cross-device workflows.
- [Domain glossary](../CONTEXT.md) and [ADRs](adr/): canonical terms, deterministic simulation and stage/runtime boundaries.

The explanation above reflects the owner's story and design discussions and
these repository records. It does not invent interviews, user-study results,
performance measurements or unanimous team approval not documented elsewhere.

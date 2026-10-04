# Mobile walkthrough and Easter eggs

[README](../README.md) · [Installation](DEPLOYED_MOBILE_TESTING.md) ·
[Web + Mobile test cases](WEB_MOBILE_TEST_GUIDE.md) · [Design](DESIGN_OVERVIEW.md)

**Spoilers:** this guide describes every official stage, its solution, story
handoffs and hidden encounters. It is an English player guide and a manual test
checklist. It does not certify that every device has passed the route.

## Version and scope

This guide targets the Mobile behavior delivered in **#142** and retained when
**#145** removes Paper Theatre from Web. There are **18 official stages: 14 campus stages and four Chapter
5 journeys**. Follow the displayed stage name if an older build uses different
chapter labels. The raw assets retain legacy titles **2-3 Prism Observatory** and **2-4 Chime
Relay**, but `OfficialLevel.title` rewrites their runtime prefixes to **2-2**
and **2-3**. The walkthrough uses those current displayed numbers.

The [shared version baseline](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline)
records the inspected revisions and how to obtain the combined final source.
#142 was inspected at `d779e17` and subsequently merged; an app installed before
that change does not update itself when the repository changes. #145's Web
retirement does **not** remove the campus campaign, its Paper artwork, its
supported mechanisms or existing Mobile content. See
[remaining device limitations](#build-behavior-and-remaining-limits) when reporting
a problem as fixed.

## Before the journey

1. Install the native Android/iOS app using the linked installation guide.
   Offline official levels need no Web login. For Workshop levels, use the
   recommended deployed [Wanderfold website](https://wanderfold.app) and the
   app's default API address; see the round-trip test guide.
2. Play in landscape. Use the on-screen movement control and action button.
   Hold Jump longer for a higher jump and release for a shorter jump. The
   scenic journey replaces jumping with **Interact**; climbing adds vertical
   movement. Do not infer a missing action from a different stage's controls.
3. Keep the phone in a comfortable grip. Gold marks identify sensor stations;
   ferries and elevators carry their own control area. Read the yellow input
   hint and tap it when access or recovery is requested.
4. Allow microphone access when the game asks. Motion/compass availability
   depends on hardware and the OS; an emulator or desktop preview does not
   prove a physical sensor works. Camera access is for scanning Workshop QR
   codes, not for an official colour/brightness puzzle.
5. Prefer headphones at a comfortable volume, especially in listening stages.
   Loud speaker playback, talking during calibration, blocked microphones or
   another app recording audio can prevent readiness. A silent/denied sensor
   is never a successful quiet input.

Choose **Play Official Levels** from Home. A centred message, **Turn on sound or
wear headphones for the best experience.**, appears for two foreground seconds
on every entry; it is not a microphone permission or calibration screen. On a
fresh journey, watch or explicitly skip CG01, then select **1-1 · Firstlight Quay**
and **Start stage**. Complete stages in sequence to unlock later ones. This guide
does not require an edited save or a developer shortcut to reach Chapter 5.

## Exactly when to stay quiet

> **When you see “Keep quiet 2s” or “Stay quiet for 2 s”, stay as quiet as
> possible.** The game is measuring background sound. Avoid talking, clapping,
> tapping the phone or covering/rubbing its microphone. Wait for the preparation
> hint to finish before making the sound required by the puzzle. If the hint
> continues while music returns, keep quiet through that phase too.

A microphone session first measures its background for **two seconds of usable
input**. When music and microphone run together, music is temporarily quieter,
then returns to its previous level over about **400 ms**, followed by a further
measurement with that music playing. Keep quiet through **Stay quiet while
music returns.** and wait until preparation clears. The full process can take
longer than two seconds; the on-screen state, not elapsed wall-clock time,
determines readiness.

After pausing, resuming, changing a listening region or restarting capture, watch
for calibration again. Do not clap repeatedly while it is still preparing. If
speaker pickup is too loud, follow the request to lower volume or use headphones
and retry. A checkpoint melody may wait until preparation finishes. These
temporary music changes do not overwrite your saved volume settings.

| Stage / location | When to wait quietly | What to do after readiness |
| --- | --- | --- |
| 2-3 Chime Relay | On the gold sound-terrace mark | Make a soft steady sound to fill the bellows. |
| 3-1 Echo Workshop | At **each** of the two listening marks | First: two beats about 1 s apart. Second: three beats about 1.2 s apart. |
| 3-2 Quiet Gallery | At the bellows mark, then again at the crystal mark | First use a soft voice; at the crystal **continue staying quiet** until it charges. |
| 3-3 Rhythm Theatre | On the upper listening terrace | Three soft beats about 1 s apart. |
| 4-3 Resonant Isles | At the rhythm lantern before boarding | Two soft beats about 0.5 s apart, then use tilt on the ferry. |
| 4-4 Homeward Light | At the listening mark after the prism crossing | Two soft beats about 0.5 s apart. |
| 5-1 Glowworm Cavern | On entering the cave entrance and deep-cavern microphone regions; again after capture restarts | Short sounds light the headlamp and call guiding glowworms. The hillside, optional meeting room and final ferry do not need microphone gameplay. |
| 5-2 Alpine Ascent | On entering **first snow, upper mountain and protected cliff**, and after capture restarts | Short sounds operate torch/pitons; a comfortable sustained voice resists wind on the exposed snow slope. Foothills, camp and summit do not require a microphone. |
| 5-4 Round-door Journey | During the **Passage for friends** rescue section when microphone capture starts | Short sounds call the echo beast between banks. Other sections use touch/motion/story actions. |
| 5-3 Scenic Journey | No microphone preparation required | Walk, use Interact and row; enjoy the scenery. |

In Chapters 1–4, the world continues while a listening station prepares: stand
on its safe gold mark. In Chapter 5's microphone regions, the current controllers
withhold simulation steps while sound is preparing. An apparently motionless
traveller alongside **Stay quiet…** can be calibration, not a frozen game.
If it never becomes ready, use [recovery](#if-a-mechanism-does-not-respond).

## Mechanism reference

| What you see | Purpose and action | Success signal / common mistake |
| --- | --- | --- |
| Rest lantern | Touch it to save the latest safe checkpoint and relevant solved mechanism state. | A later fall returns here; **Retry / Restart stage** can reset more progress than returning to a rest point. |
| Thin ledge | Jump up through it and land on its top. | The drawn underside is not a solid ceiling. |
| Red thorns, deep gaps, pointed stone | Avoid through jumping, timing or sliding as indicated. | Death/attempt count increases and the saved checkpoint returns. |
| Folding bridge | Stand on the gold mark, calibrate, tilt as the arrow shows and hold its alignment. | A closed clasp indicates a stable crossing. An unfinished moving board may not support you. |
| Ferry / elevator | Board first, calibrate your grip, centre briefly to release the berth, then tilt right/left or forward/back. | Centring stops travel and a berth catches it. An empty docked vehicle does not follow the phone. |
| Compass bridge | Hold the phone flat and turn in the horizontal plane toward north. | Hold the clock hand within the gold north arc; rotating the screen like a steering wheel is a different input. |
| Prism / mirror | Calibrate the current grip, then rotate relative to it and align the reflected beam with its receiver. | Hold until bridge sections form and lock. This is not magnetic north. |
| Bellows | After quiet calibration, make a soft steady sound. | Full bellows locks the door open and capture stops. Shouting is unnecessary. |
| Rhythm gate | After calibration, make separate soft beats at the requested intervals. | Allow sound to fall between beats; a continuous tone is not multiple beats. |
| Quiet crystal | Calibrate, then remain quiet while it charges. | Missing/denied input never substitutes for measured quiet. |
| Timed steady bridge | Keep the phone still until charge completes. | Cross during its temporary hold; unlike a clasped bridge it can expire. |
| Cracking ledge / falling-rock warning | Keep moving over fragile surfaces; wait for falling hazards on stable ground. | Do not wait on a crumbling ledge to inspect the next obstacle. |
| Slide sign | Enter the indicated region, establish a fresh neutral grip, then tilt right. | All six 5-1 Slide areas use rightward-only V1 control. Starting while already tilted can leave the action waiting for neutral; follow the local exit/jump hint. |
| Thermal and cloak | Jump into the updraft, hold Jump to unfold the cloak, release to descend. | Applies in 5-4 after receiving the cloak; it is not a universal flying ability. |
| Pressure plate / watermill | Stand on the plate to divert a vent, or use the sluice's forward tilt to raise water. | Watch the linked part of the world before crossing. |

## Chapters 1–4: the complete campus route

The numbered steps below follow the bundled campaign briefings. Stage names follow the runtime numbering; stable names identify the same
stages if an older build still shows the legacy Chapter 2 prefixes.


### 1-1 · Firstlight Quay

Find your footing, learn the ledges, and light the way.

1. Tap or hold Jump while moving. Release sooner for a shorter jump; hold to reach the raised ledges.
2. The thin paper ledges let you jump through from below, then catch you as you fall.
3. Touch the rest lantern before the red spikes. A fall or a spike sends you back to that lantern; Retry starts the whole room again.
4. Use the upper ledge or jump over the spike, then cross the small gap and reach the exit light.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 1-2 · Sway Channel

Board a paper ferry, release its berth with a deliberate tilt, and dock at the far shore.

1. Walk onto the ferry at the end of the starting shore. Its gold control area travels with the boat; only a traveller standing on its deck can drive it.
2. The yellow hint shows when phone tilt is ready. If access is needed, tap that hint. Hold your comfortable playing grip still for calibration, centre briefly, then tilt right to leave the berth. The boat carries you across; centring stops it partway.
3. The far berth catches the ferry automatically. Walk off onto the shore and continue to the exit; an empty boat stays docked even if you keep tilting.
4. To sail back, step ashore and board again, centre briefly, then tilt left. Falling restores the rest lantern and the boat saved there. Retry starts the room again.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 1-3 · Foldlift Walk

Ride a tilt elevator to the ridge, then use ordinary held jumps between the columns.

1. Walk from the first lantern onto the elevator. Stop near the middle of its deck. Its gold control area moves with you.
2. Watch the yellow hint while your comfortable playing grip calibrates; tap the hint only if access is needed. Once ready, centre briefly to release the dock, then tilt forward to rise or back to descend. Centring stops the elevator.
3. The upper floor catches the elevator. Keep the phone centred, move toward the right edge and jump to the broad column and its rest lantern.
4. Use normal held jumps to reach the next two higher columns and the exit. The deep pits are lined with spikes and return you to the upper lantern for a short retry.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 1-4 · Folding Crossing

Lower a hinged paper bridge, hold its alignment, then cross at your own pace.

1. Walk to the first rest lantern and stand on the gold shore mark. Phone tilt starts there when access is available; tap the yellow hint if access is needed. Hold your comfortable grip still until calibration finishes.
2. Tilt gently to the right, following the arrow. The board lowers smoothly. Hold it against the far shore until the gold clasp closes; the bridge changes directly in the running game.
3. The locked board stays flat without further tilt. Walk across the six-tile river and touch the far lantern. Jump the single low block and walk to the exit.
4. Before locking, the moving board cannot support you. Leaving the gold mark or pausing stops capture; returning to the mark in active play restarts available input. A fall restores the last lantern and its saved bridge state. Retry returns the bridge upright.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 2-1 · North Garden

Point the clock hand to 12 (north). Hold the gold arc to lock the bridge across the garden.

1. Walk to the rest lantern at the near shore and stand on its gold mark. Hold the phone flat and wait for the yellow hint to show ready input; tap it if access is needed. The clock shows 12 (north) at the top, 6 at the bottom, 9 at the left and 3 at the right.
2. Turn the phone in the horizontal plane like a compass. Aim the hand into the gold arc at 12 (north); anywhere within 30 degrees counts. The clock hand and central board turn together. Hold in the arc for 1 second to fill the ring, then the board settles level with both banks and the clasps close.
3. Once locked, the bridge stays flat after you turn away. Walk across, touch the far lantern, jump the single low block and enter the exit. Missing, weak or off-target readings reset an unfinished hold.
4. The unlatched board and clock ring do not support the traveller. The thorn-lined gap returns you to the latest lantern. The far lantern saves the locked bridge; Retry resets the room. Return to the gold mark after pausing or leaving if the bridge is unfinished.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 2-2 · Prism Observatory

Turn a mirror toward its receiver and watch the light form the bridge in front of you.

1. Stand on the gold mark beside the light source. Hold a comfortable playing grip while phone rotation calibrates. Watch the yellow hint for readiness; tap it if access is needed.
2. Rotate gently left from that grip and aim the reflected beam at the receiver on the far bank. A full phone turn can sweep the beam around the scene. This is a relative turn from your starting grip, not a compass bearing.
3. Hold the light on the receiver until all bridge sections unfold and lock. The bridge stays open when phone input stops. Walk across the eight-cell bridge and touch the far lantern.
4. Jump over the single thorn, then jump the final short break and reach the exit.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 2-3 · Chime Relay

Reach the sound terrace and use one brief, soft sound to open the bellows route.

1. Jump the low block and climb the shallow steps to the sound lantern. Stand on its gold mark. If microphone access is needed, tap the yellow hint and allow it. When **Keep quiet 2s / Stay quiet for 2 s** appears, stay as quiet as possible until preparation finishes. The game keeps running.
2. Make a soft, steady sound and watch the paper bellows expand. Once full, it locks and opens the door directly in the world. Microphone capture stops automatically; the door stays open without more sound.
3. Touch the relay lantern before the short gap, jump to the far shore and touch the landing lantern. Jump over the single thorn to the exit. A fall restores the latest lantern with its saved mechanism state.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

**Known Android report:** an unsolicited **Take a breath** pause remains unresolved
in #142's delivery record. Use the offered Continue/retry action and record the
device, location and whether it recurs. It is not an extra puzzle requirement or
proof that calibration succeeded.

### 3-1 · Echo Workshop

Pause at two listening stations and open the workshop crossings with gentle rhythms.

1. Stand on the first gold listening mark. Tap the yellow hint if microphone access is needed, then stay as quiet as possible through **Keep quiet 2s / Stay quiet for 2 s** until preparation finishes. Watch the rhythm mechanism in the running world.
2. Make two soft beats about one second apart, within 0.4 seconds either way. Let the sound fall between beats. The first gate opens when the rhythm locks, and microphone capture stops automatically. Continue without more sound.
3. Pass the first rest lantern and climb to the second gold listening mark. Capture starts there again; remain as quiet as possible until the new preparation hint finishes, then make three soft beats about 1.2 seconds apart, within 0.4 seconds. The second gate opens and capture stops when the rhythm locks. A missing reading or missed interval resets an unfinished rhythm.
4. Touch the second lantern, jump over the thorns, then take a running jump across the two-cell gap to the exit. A thorn or fall restores the last lantern and its saved gates; Retry clears both rhythms.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 3-2 · Quiet Gallery

Compare a soft voice with quiet, then charge the crystal before crossing the gallery.

1. Stand on the first gold mark. Tap the yellow hint if microphone access is needed, then stay as quiet as possible through **Keep quiet 2s / Stay quiet for 2 s** until preparation finishes. The game keeps running.
2. Make a comfortable soft sound and watch the bellows fill. Hold it steady until the first door opens. The bellows locks and microphone capture stops automatically; no shouting or further sound is needed.
3. Touch the first lantern, jump the low block and climb onto the crystal terrace. Stand on its gold mark and remain as quiet as possible until preparation finishes. Continue staying quiet until the crystal is fully lit; its gate opens and capture stops automatically.
4. Missing, denied, calibrating or unreliable microphone input never counts as quiet. Follow the yellow hint if input needs attention. Both completed gates stay open after sampling stops.
5. Touch the second lantern. Step back along the safe terrace for a run-up, then jump over the thorns onto the thin ledge and across the final gap. A death restores the lantern and saved gates; Retry clears the voice and quiet results.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 3-3 · Rhythm Theatre

Climb the theatre terraces and open the final curtain with a gentle rhythm.

1. Walk through the open theatre and climb the two shallow steps. Touch each rest lantern before continuing.
2. Stand on the gold listening mark at the upper terrace. Tap the yellow hint if microphone access is needed. Stay as quiet as possible while **Keep quiet 2s / Stay quiet for 2 s** is displayed and wait until preparation finishes.
3. Make three soft beats about one second apart, within 0.4 seconds. The rhythm opens the final curtain and stops microphone capture when locked.
4. Pass the final lantern, jump the thorns and reach the exit. A death restores the last lantern and its saved rhythm; Retry restarts the stage.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 4-1 · Campus Lift

Board the campus elevator, ride up and cross the ridge.

1. Walk along the campus path and touch the lift lantern. Walk onto the elevator to enter its gold control area.
2. Onboard, hold a comfortable grip while phone tilt calibrates. When the yellow hint shows ready input, centre briefly, then tilt forward to rise. The upper floor catches the elevator automatically.
3. From the right edge of the stopped elevator, jump onto the ridge and its lantern. Use normal held jumps across the last two shallow gaps to the exit. Falling after the ridge restores the elevator state saved at that lantern.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 4-2 · Needle Walk

Reflect light to form a permanent bridge, then steady the separate timed paper crossing.

1. Stand on the gold mark at the prism lantern on the starting shore. Hold a comfortable playing grip while phone rotation calibrates; tap the yellow hint if access is needed. Once ready, rotate right until the reflected light reaches the receiver.
2. Hold the light until every section of the prism bridge forms and locks. The bridge remains open after input stops. Walk across and touch the bridge lantern.
3. The separate steady bridge is now enabled. Stand on its gold mark and wait for ready input, then hold the phone still for the 0.6-second charge. Watch the paper sections form in the world.
4. This second bridge has a 3.5-second hold and does not lock permanently. Cross promptly and touch the far lantern. If it expires before crossing, return to the gold mark and hold still to recharge.
5. Jump the final two-cell rise and reach the exit.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 4-3 · Resonant Isles

Wake the ferry with two quiet beats, then ride it between the islands.

1. Stand on the gold mark at the rhythm lantern. Tap the yellow hint if microphone access is needed, then stay as quiet as possible until the preparation hint finishes. Only then make two soft beats about half a second apart. The rhythm locks, enables the ferry and stops microphone capture automatically.
2. Walk onto the ferry at the launch edge. Hold a comfortable grip while phone tilt calibrates, centre briefly, then tilt right to leave the berth. The gold control area follows the boat.
3. The far berth catches the ferry. Walk off onto the middle island and touch its lantern; the empty boat stays docked even if you keep tilting.
4. Jump the short break to the higher shore, touch its lantern and jump over the single thorn to the exit. A fall before the island restores the launch lantern with the rhythm solved and the boat back at its saved berth.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

### 4-4 · Homeward Light

Ride the lift, reflect light and keep a rhythm through the final city terraces.

1. Walk onto the starting elevator. Hold a comfortable grip while phone tilt calibrates; tap the yellow hint if access is needed. Once ready, centre briefly, then tilt forward to rise. The upper floor catches the elevator.
2. Jump right from its stopped deck onto the prism terrace and touch the lantern. Stand on the gold mark and hold your grip steady for calibration. Rotate right until the beam reaches the receiver and hold until all bridge sections unfold and lock.
3. The prism bridge stays open after input stops. Cross it, touch the next lantern and continue to the gold listening mark.
4. Tap the yellow hint if microphone access is needed. During **Keep quiet 2s / Stay quiet for 2 s**, stay as quiet as possible until preparation finishes, then make two soft beats about half a second apart. The rhythm locks and opens its door directly in the world. Capture stops automatically; pass the door and jump onto the upper terrace.
5. Follow the upper terrace toward the city skyline and touch the harbour lantern.
6. Jump the last break to the higher landing, then jump over the thorn and walk into the exit. Later lanterns retain earlier completed actions. Retry resets the room.

**Expected completion:** enter the exit light, receive the completion panel, and confirm that the next stage is available. A checkpoint alone is not a clear.

## 5-1: Glowworm Cavern

**Goal:** travel from the sheep hillside through the cave and reach the far
riverbank. The four regions contain six rest lanterns. CG02 introduces the
journey; clearing the stage leads to CG03, **A Small Light**.

1. **Hillside / outside the cave.** Climb the sheep trail. At gold slide arrows,
   enter the marked reach, hold neutral, then tilt right. Repeat that fresh
   neutral-to-right sequence at each new slide; keeping the phone tilted while
   approaching is not sufficient. Lower and clasp the folding bridge. At the
   compass puzzle, follow the north cue; if already aligned, turn away and back
   to establish the intended input. Cross only after the mechanism is locked.
2. **Cave entrance.** During **Keep quiet 2s / Stay quiet for 2 s**, stay as quiet
   as possible and wait through any music-restoration hint before trying to move.
   Make a short sound to light the headlamp and wake the larger guiding swarm.
   The tiny glowworms already on the roof are scenery, not a failed trigger.
   Use slide regions to pass under low pointed stone and silk; keep moving
   over cracking ledges. Touch the lanterns before continuing.
3. **Optional meeting detour.** From the start of this second region, walk
   **left along the ground to the far-left opening** instead of continuing
   right. This enters a quiet room with four familiar visitors and a planning
   table. Explore it, then walk to the **right-hand exit** to return to the
   parked cave route. See [Easter eggs](#easter-eggs-and-quiet-details).
4. **Deep cavern.** Re-establish quiet microphone readiness on entering. Use
   light and the marked slide/jump routes to navigate the darkness. At the
   mirror, rotate like a steering wheel, aim at the receiver and wait until
   the wooden crossing extends. Reach the final safe lantern before the river.
5. **Underground river.** Board the ferry and tilt right as instructed. Let the
   waiting guide take over. This becomes a scenic voyage; stop trying to drive
   it through repeated sensor input. Enjoy the roof of living lights. After
   arrival, walk right onto the bank to trigger completion.

**Expected:** the boat scene reaches its arrival state, the traveller walks
ashore, the stage clears and CG03 becomes available. Boarding alone does not
complete the stage. Leaving the optional room neither clears the stage nor
consumes the normal checkpoint.

The six authored Slide areas remain part of this route. #142 removes selected
overlapping spikes near their approaches, not the slide puzzles themselves.
Do not look for a left/bidirectional Slide setting: that component variant was
withdrawn. A microphone error after the ferry or when opening 5-2 should follow
the [recovery sequence](#if-a-mechanism-does-not-respond), with the handoff and
checkpoint recorded if it repeats.

## 5-2: Alpine Ascent

**Goal:** climb through six regions to sunrise. CG04, **Snow White**, follows
actual summit completion.

1. **Rain on the foothills.** Cross cracking stones without lingering. Pebbles
   warn of falling rock; wait on a stable ledge, let the hazard fall, then cross.
2. **The first snow.** Stay as quiet as possible during **Keep quiet 2s / Stay
   quiet for 2 s** and any music-restoration phase, until preparation completes. A
   short sound lights the torch. Rotate the mirror until its beam meets the
   receiver; hold until the light bridge forms, then cross.
3. **A warm welcome.** Approach the mountaineer at the sheltered camp. Let the
   hospitality scene finish; it is a deliberate pause in the ascent.
4. **Above the shelter.** Wait quietly again when listening resumes. Let the
   large snowball pass before crossing. Move over crumbling ground. On the
   exposed snow slope, maintain a comfortable voice while walking uphill to
   resist the wind; brief pauses for breath are supported. Voice resistance
   ends when jumping or climbing, so do not use it as a substitute for movement.
5. **A thread of safety.** After sound is ready, use **Up / Down** to climb the
   wall. Make a short sound **beside a piton** to secure the rope. Hold the
   horizontal direction and Jump to leave the wall: first right, then left
   between the peaks. If the rope catches you, hold Up to regain the wall.
   Sound secures protection; it does not move the climber up the wall.
6. **First light.** Walk to the summit and let the sunrise finish. Wait for the
   completion/story handoff before selecting the next stage.

**Expected:** camp and sunrise return control or advance as designed; a secured
rope provides the recovery described by the hint; the summit completes once.
Android uses compact controls and menus in this source. If a control is obscured,
check Settings → Controls and record the device, orientation and build; a hidden
button is not a requirement to complete the climb by voice.

## 5-3: Scenic Journey

**Goal:** experience eleven connected places. This is a calm, supported route
without jumping or trap challenges. Use **Interact** when the hint is available;
walk close to the visible interaction point first. Let an owned performance
finish before trying to move again. Some moments can be enjoyed again.

| Order | Place | Required route and interaction | Expected result |
| --- | --- | --- | --- |
| 1 | Waipoua Forest | Walk to the forest interaction point and press Interact. Finish the moment, then continue right. | The forest moment completes and departure becomes possible. |
| 2 | Te Paki dunes | Interact near the board to mount it. Travel right down the slope. Stop near the far landing and Interact to step off. | The traveller returns to walking; staying on the board does not finish departure. |
| 3 | Abel Tasman beach | Interact to surf. Let the sequence finish; carry the board to the indicated resting spot and Interact to put it down. | The board is placed and the walking route opens. |
| 4 | Rotorua | Interact at the lookout and wait through the steam/lake reveal. | The complete reveal marks the moment; continue right. |
| 5 | Napier | Interact with the musicians and listen through the performance. | The song moment completes before departure. |
| 6 | Queenstown | Walk through the safe passage to the right. | No hidden button, jump or sound puzzle is required. |
| 7 | Milford Sound | Interact at the boat. Calibrate a neutral grip and tilt right to row; follow any explicitly offered on-screen fallback if motion is unavailable. | The boat reaches the far landing and the traveller returns ashore. |
| 8 | Lake Tekapo | Interact at the telescope first for the meteor moment, then near the church for the aurora. | Telescope precedes church; after the aurora, continue right. |
| 9 | Auckland street | Interact at the terrace; wait for the countdown and fireworks. | The performance finishes and the onward route resumes. |
| 10 | Sky Tower | Walk to the central viewing point and Interact for the harbour panorama. After the moment, continue toward departure. | A valid departure triggers CG05, **Colours Along the Way**; arriving at the tower alone does not. |
| 11 | Orchard | After CG05, play the orchard passage. Let the four cameo visitors approach, greet and leave. Continue along the path to the exit. | Only the orchard's actual exit clears 5-3 and unlocks 5-4. |

**Critical story order:** Sky Tower departure → CG05 → **playable orchard** →
orchard completion → 5-4. Replaying CG05 is not a way to clear the orchard. If a
save resumes around this handoff, check that the orchard is still played and
that the stage is not marked complete early.

## 5-4: Round-door Journey

**Goal:** travel through seven regions, help the companions, return to the feast
and receive a final gift. These are original characters, including Orren, Brin
and Tavi. CG06, **Your Own Story**, follows the ending.

1. **Village watermill and orchard.** At the sluice, hold neutral, then tilt
   forward to raise the water and float. Jump across. Use the long raised
   refuges to avoid the orchard's moving deliveries before continuing right.
2. **The threshold.** Approach Orren by the green round door. Let the encounter
   and cloak gift finish. The cloak is needed for the thermal routes ahead.
3. **Ash and wind.** Observe each vent's warning, active and cooling phases.
   Cross after a safe phase begins. Jump into rising wind and **hold Jump** to
   unfold the cloak; release to descend. Stand on the stone pressure plate to
   seal one vent and divert pressure to the next, then use the changed route.
4. **Obsidian causeway.** Tilt to lower bridges, rotate a mirror toward its
   receiver, and keep moving over cracking shelves. Landing on the first island
   starts rising lava: cross all three shelves promptly. Heed falling-rock
   warnings and wait only on stable safe ground.
5. **Passage for friends.** During **Keep quiet 2s / Stay quiet for 2 s**, stay as
   quiet as possible until listening input is ready, including any music-restoration phase.
   Join both counterweights and tilt to operate the cooperative bridge. Clap
   softly or make a short sound to call the echo beast back to the opposite
   bank. Cross the upper shelf above the ground fire. Lower the final bridge,
   cross together, then operate its **far-bank crank with a left tilt** to close
   it. Wait for the companions' acknowledgement. Merely reaching the far bank
   without closing the bridge does not finish the encounter.
6. **The return.** Jump into the updraft and hold Jump to glide above vents and
   volcanic spikes. Release to land beside the **square obsidian portal**.
7. **The feast.** Approach and join the table. Allow the sitting, food and toast
   sequence to finish. After standing, walk toward Orren at the front table;
   let the brush gift complete. Once control returns, walk through the final
   round door. The banquet itself is not the final completion trigger.

**Expected:** the rescue acknowledges the closed bridge, the final gift is shown,
the exit clears the stage and CG06 becomes available. Check checkpoint recovery
without bypassing the rescue, feast or last door.

## Easter eggs and quiet details

| Location | How to find it | What to observe |
| --- | --- | --- |
| 5-1 cave entrance detour | At the start of the second region, walk left to the ground-level opening. Exit the side room to the right. | Bear, Ursula, Francis and Pebble at a planning meeting; the table, board and small character animations. The cave simulation waits outside. |
| 5-3 orchard | Continue into the playable orchard after CG05. | The four visitors walk through in a queue. Nearby greetings briefly own movement; wait for each greeting instead of treating it as a stuck joystick. The route waits until all visitors have exited. |
| 5-4 banquet | Look at the guest table during the feast. | Recurring cameos, Ursula's small paw movement and Pebble's flight detail. These are visual/story rewards, not a secret input combination. |
| Pebble's appearance | Look for the seagull cameo in these scenes. | Its concept comes from the credited `mijia237` contribution; see [asset provenance](../art/easter-eggs/mijia237-seagull/provenance.md). |
| 5-2 camp and summit | Approach the host / summit and let the scene play. | Hospitality and sunrise punctuate the climb. They are authored story moments, not collectible items. |
| 5-3 repeatable viewpoints | Return to an enabled Interact spot after its performance. | Enjoy the forest, lookout, musicians or telescope again where the runtime allows it; repeating a view must not duplicate completion or unlocks. |

The target source includes the scene/cameo loading and staging fixes from #142.
An actor implemented in source is not proof that every installed build renders
it correctly. Use any offered artwork retry first. Capture the stage, build and
screenshot if a table or visitor remains absent, clipped or replaced by placeholder
geometry. Keep the save and report the issue rather than treating missing art as
a secret passage.

## The six stories and replay

| Story | Normal trigger |
| --- | --- |
| CG01 — Campus Days | First official-journey entry, before the chapter selection. |
| CG02 — The Open Book | First entry to 5-1. |
| CG03 — A Small Light | Actual 5-1 completion. |
| CG04 — Snow White | Actual 5-2 completion. |
| CG05 — Colours Along the Way | Valid 5-3 Sky Tower departure, before the playable orchard. |
| CG06 — Your Own Story | Actual 5-4 completion. |

The current source includes a story player, transcript, panel navigation,
autoplay pause, skip confirmation, replay access and saved story progress.
Watch or explicitly skip a story; do not close the app to emulate completion.
On **Android**, open the **book icon / Story gallery** in **Your journey** to view
unlocked sequences on their own page. On **iOS**, use the journey's story replay
strip. Replays should not change
campaign completion or bypass a stage. If artwork fails, use **Retry page** or
the offered **Skip story / Return** action. A save failure offers **Retry saving**
or **Continue for this session**; the latter does not prove durable persistence.

## If a mechanism does not respond

1. Read the exact hint. Confirm you are on the gold mark, on the vehicle, beside
   the piton or within Interact reach; a correct input elsewhere may do nothing.
2. Wait for ready input. Remain quiet for microphone calibration; hold a steady
   grip for motion calibration. For repeated beats, let the sound fall between
   onsets. Use a soft clap/tap/voice, not sustained loud shouting.
3. If access was denied, enable it for Wanderfold in the phone's app/privacy
   settings. Return to the game and follow its retry/start prompt. An OS may
   require relaunching after a permission change.
4. Follow **Stop / Start**, retry capture or resume if offered. If the message
   requests a restart, leave/reopen the stage or restart the game, then allow
   calibration to finish. Prefer the latest rest point over restarting the
   entire stage. Do not reset all campaign progress as a sensor fix.
5. If it recurs, record device, OS, build/commit, stage and region, exact error,
   permission state, headphone/speaker route and whether pause/resume preceded
   it. Attach a short recording if possible. Restarting is a recovery attempt,
   **not evidence that the defect is fixed**.

See the [full troubleshooting table](WEB_MOBILE_TEST_GUIDE.md#troubleshooting-across-components)
for QR, network, pending result uploads, account and local-server failures.

<a id="pending-pr-142-checklist"></a>

## Build behavior and remaining limits

The target source includes the following changes. Assess them against the actual
installed build and record an observation rather than copying a PR's test totals:

- The entry notice lasts two foreground seconds; microphone preparation is a
  separate process and can take longer while music returns and is measured.
- Android chapter/stage selection and pause/settings layouts adapt to short
  landscape screens. Settings groups are **Controls**, **Audio and haptics**,
  and **Motion and sensors**. Control adjustment retains explicit Save, Undo
  and dirty-Back choices. Story gallery placement differs from iOS as described above.
- Stage titles, attempt counters and death notices use white text. Official
  landing sound effects are silent by design; a silent landing alone is not
  evidence that all game audio is broken. Haptic settings and hardware are separate.
- Relative motion, capture handoff and Android audio-focus fixes are in source.
  Repeat actual pause/background and 5-1 → 5-2 transitions when assessing them;
  recurring **Sensor operation failed / Stop–start** remains a reportable failure.
- Artwork loading and cameos should follow the route above. Preserve the
  **Sky Tower → CG05 → playable orchard → 5-4** order when checking progression.
- All six official Slide reaches retain the fresh-neutral, rightward V1 action.
  Web's theme retirement does not remove these Mobile puzzles.
- Physical microphone pickup, post-ferry haptic sensation, comfortable tilt,
  repeated native stage handoffs and frame pacing remain device acceptance work.
  The Android 2-3 unsolicited **Take a breath** report is still unresolved.

No new device session was performed for this documentation revision. A successful
build, automated suite or earlier installation does not establish these physical
observations. Preserve progress during an in-place update; do not uninstall or
edit a save merely to make the demonstration start at a later stage.

## Source references and test record

The route is grounded in the [campaign manifest](../apps/mobile/assets/levels/campaign.json),
Chapter 5 stage manifests in the same directory, and the current
[Mobile runtime](../apps/mobile/lib/gameplay/). Story triggers are in
[campaign_page.dart](../apps/mobile/lib/campaign/campaign_page.dart); cameo
behaviour is in [easter_eggs](../apps/mobile/lib/gameplay/easter_eggs/).

For each stage record: build SHA, device/OS, fresh or resumed save, permissions,
calibration result, mechanisms solved, checkpoint restore, final completion,
story handoff and defects. Expected outcomes above are a checklist, not a
completed test report. Use the [shared evidence template](WEB_MOBILE_TEST_GUIDE.md#record-the-result).

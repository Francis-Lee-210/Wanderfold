# First integrated Swaybound level page

Captured from the actual iPhone 16e simulator, iOS 26.3, device `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`, on 2026-09-08. The source is included in the same local commit as this record. This is an initial V1 integration room, not campaign or completed-product acceptance.

## Observed

- The Swaybound entrance loaded, Begin opened the bundled V1 room, and the player and landing surface were visible above the bottom control region.
- Pause displayed the actual pause overlay; Continue returned to the room; Exit returned to the entrance.
- Initial inspection caught a camera bug: mutating the vector returned by `Viewfinder.position` did not update its transform. The code now sets the position property, adds smoothing/dead zones and verifies actual movement in tests. These screenshots show the corrected build.
- `flutter build ios --simulator --debug --no-pub` passed and the resulting app was installed/launched. The final rebuild took 8.5 seconds. `flutter build apk --debug --no-pub` passed in 9.0 seconds; Android launch remains unverified.
- Full mobile analysis passed and all 73 tests passed, including four new page/adapter tests covering actual movement-to-completion, retry, pause/touch clearing, keyboard rules, pending input, frame cap and camera position.

## Limits

Computer-use AX button actions worked, but coordinate drags repeatedly failed with `noWindowsAvailable`; sending individual `d` key events did not visibly move the traveller. No simulator touch playthrough is claimed. Widget tests drive input through the real screen/adapter and reach completion, but are explicitly distinct from that missing simulator interaction check. No API result receipt exists yet.

The art is a reusable procedural paper **trial**. Its token palette is ink `#223C42`, paper `#F0E6D2`, mist `#B9CDCB`, moss `#5C8B7A`, light `#EAB85F`, danger `#AA5250`. The entrance signature is a paper platform suspended inside a theatre arch; surrounding UI is kept quiet. The title requests the system Georgia face, while body/controls use the platform default; a bundled, licensed cross-platform font selection remains outstanding. Geometry and art remain separate. Hazards currently render explicit hit regions; production directional art, animation/audio and the same-pack three-map editor gate remain outstanding.

## Screenshots

![Swaybound entrance](ios-home.png)

![First fold with corrected camera and controls](ios-level.png)

![Paused first fold](ios-pause.png)

# Auckland crowd source

`misjoc-crowd-400590.wav` is the build input for the gentle Auckland cheering
loop. It is a mono, 22050 Hz, 16-bit PCM decode of **Small crowd cheering** by
**misjoc**, published 25 August 2017 on Freesound under **CC0 1.0**.

- Source and verified licence: https://freesound.org/people/misjoc/sounds/400590/
- Licence: https://creativecommons.org/publicdomain/zero/1.0/
- Public preview: https://cdn.freesound.org/previews/400/400590_3372256-lq.mp3
- Retrieved: 4 October 2026, for Issue #117.
- The author's description identifies a cheering concert audience recorded
  with Zoom H6 microphones. This is an ambience effect, not an Auckland field
  recording. No spoken transcript, song or location authenticity is implied.

Decode the public preview with `ffmpeg -i INPUT.mp3 -ar 22050 -ac 1
-c:a pcm_s16le misjoc-crowd-400590.wav`. The checked-in PCM master makes routine
builds/checks network-free and independent of MP3 decoder differences.
`scripts/scenic/build-audio.py` peak-normalizes, fades and spaces three quiet
cheers across 24 seconds. It does not mix sea, traffic, noise or music into it.
The runtime export is `scenic-city.wav`; this source is not packaged in Mobile.

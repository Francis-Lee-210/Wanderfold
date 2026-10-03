# P2 cave-water audition / 洞穴水声试听

The 4 October 2026 device-feedback revision keeps the six droplets and 32-second
loop, reduces the broadband stream, and gives the drops more relative space.
The current `glowworm-cave-water-quiet-v2` export has a -25.19 dBFS peak,
-38.44 dBFS RMS and a 2.12 dB maximum 50 ms rise over the median. Earlier iPhone
acceptance below describes the previous export; the quieter revision still
requires an owner listening check. Other Chapter 5 regions now use their own
[soundscape routes](../../audio/chapter5/README.md).

The 2026-09-28 user direction is to replace cave music with water and dripping.
This first audition contains a quiet continuous water bed and six soft droplets
with short echoes in a 32-second stereo loop, with no melody or percussion.
The P2 cave and scenic rooms use this file; the outdoor slope room retains its
existing music. The user accepted iPhone sound/playback coexistence after the
v2 detector retest; final production auditory quality remains a later review.

2026-09-28 用户提出洞内采用水流和滴水。本版为 32 秒立体声循环，包含持续柔和水声、
六次轻滴水及短回声，没有旋律或打击节拍。P2 洞穴与观景船区域使用该素材，洞外坡地
保留原音乐。用户已确认 v2 检测器下的 iPhone 声音与外放共存通过；正式成品听感仍待后续审核。

- Source / 母版：`generate.mjs` (fixed-seed procedural synthesis / 固定种子程序合成).
- Export / 导出：`apps/mobile/assets/audio/glowworm-cave-water.wav` at repo root.
- Provenance / 来源：Original synthesis by Codex for this project; no field recordings,
  third-party samples or downloaded audio. / 为本项目原创合成，无实地录音、外部采样或下载音频。
- This is an audition asset, not a claim of natural recording realism. / 这是试听素材，
  尚不声称达到自然录音的真实感。

From the repository root / 从项目根目录：

```sh
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node art/glowworm-cavern/p2-audio/generate.mjs
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node art/glowworm-cavern/p2-audio/generate.mjs --check
```

The existing Flutter `assets/audio/` declaration includes the export automatically;
no new package, toolchain, native project or lockfile is required. The manifest
records hashes, PCM format, duration, peak/RMS, loop boundary and 50 ms dynamics.
The maximum 50 ms RMS rise above the loop median is about 2.12 dB in the asset.
That figure is **not** a microphone false-trigger measurement: speaker response,
room acoustics, system voice processing and calibration still affect live input.

现有 Flutter 资源目录自动包含新导出文件，无需新依赖或锁文件变更。清单保存哈希、
格式、时长、峰值/RMS、循环边界和 50ms 动态；素材自身最大 50ms RMS 增幅相对中位数
约 2.12dB。这不是麦克风误触发测试，扬声器、房间、系统语音处理及校准仍影响真机输入。

Listen at a comfortable device volume, with `Water ON`. Compare quiet listening
and ordinary short player sounds, including while tilting. Do not use silence
or headphones as a substitute for passing the intended speaker-use scenario.
The subsequent isolated v2 detector addresses near-zero reset and diagnostics;
its implementation, limitations and user-reported acceptance are recorded in
[P2 evidence](../../../docs/evidence/2026-09-28-glowworm-p2/README.md).

以舒适音量打开 Water ON，分别测试安静聆听、普通短声及倾斜时发声；不能以静音或耳机
代替预期的外放场景验收。后续独立 v2 检测器已处理近零重置及诊断提示；实现、限制和
用户报告的验收结果见 [P2 证据](../../../docs/evidence/2026-09-28-glowworm-p2/README.md)。

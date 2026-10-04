# Workshop controls review

Baseline: `9e450a3b9f9f095913c1b291a4d2d18e25ae2a48`.
Reviewed head: `0d56395ce9300059a1cf368f6099ebaccd5e943d`.
Final Main integration checkpoint: `8dfe2c940c04fc81c8663a008bd9fd2511570cb1`.
Browser verification checkpoint: `f11320d597d9e547374b7c0873ad7641c93ce29a`
on Main `1bd0071be54d57c771dd854560b4ee4c3cc9950e`.

Two independent Codex reviewers refreshed the fixed range on separate Standards
and Spec axes. The previously reviewed UI implementation is byte-identical;
the final delta integrates upstream avatars and records compatibility and
focused verification. This review-record commit changes documentation only.
Neither reviewer ran additional tests, builds or browsers.

## Standards

**0 actionable documented-standard violations. 0 actionable heuristic smells.**

The README conflict retains both the Sensor/Theme instructions and upstream
Account avatars section. All 22 current source hashes, 19 additional Main source
hashes, four compiled hashes and seven art hashes match. The earlier 12/3/7
render/capability inputs and actual Dart runtime remain unchanged.

Original browser reports and their 24 screenshots are preserved. All 17 Sensor
sources match; nine of ten Theme sources match. Only upstream App account
callbacks changed. The supplement explicitly describes compatibility auditing,
without relabeling prior reports as new full-HEAD browser acceptance. The earlier
keyboard-label clipping and screenshot-reference findings remain resolved.

## Spec

**0 actionable findings.**

The two requested behaviors and `WEB_OPTIMIZATION_SPEC.md` remain satisfied:
Sensor controls is simplified and scrolls independently while the player remains
fixed; Theme and scene is clearly clickable and settings begin 8px beneath it.
Category keyboard visibility/manual activation, theme conversion, material space
and narrow-screen guidance remain as previously verified.

Avatar production files are inherited from Main and add no feature scope to this
PR. Their account callback, PublicationPanel prop, default fixture avatar and
scoped styles do not alter the requested UI paths.

## Verification and merge requirements

The latest full local attempt accurately records **exit 1**: 1312 Web tests
passed and five exceeded their unchanged default 5000ms limit. Assets, audio,
lint, types, seven local-service checks, 75 API tests and 86 contract tests passed.
The two relevant WorkshopConnection/WorkshopGuide files were retried with one
worker and default timeouts: five tests passed. The affected Web application and
compiled Dart runtime built successfully.

The three remaining LearnPage/CommunityDiscovery timeouts were not repeated;
they remain a local verification gap. The earlier successful full check and
browser matrices stay attached to their original `1bd0071` source checkpoint.
The [evidence record](./README.md) distinguishes those results, current source
compatibility and focused checks. Neither reviewer claims a complete latest-head
local full-check pass.

Final exact-head PR CI, one independent non-author teammate approval and
confirmation of the README conflict resolution remain requirements before merge.
Codex review does not replace teammate approval. Fixtures do not establish avatar
saving/cross-tab account acceptance, all-theme Ferry V2, physical-phone sensing
or production acceptance. The reused Flutter audit is not a new device capture.

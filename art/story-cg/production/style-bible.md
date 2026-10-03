# Production style and export contract

The accepted direction is recorded in `../selections/2026-10-03-production-direction.md`.
The user confirmed the new production artwork again on 3 October 2026.

- Comic world: the selected black-haired student, cream hood, teal overshirt,
  orange backpack; expressive ink, CMYK offsets and Ben-Day dots. Unequal,
  angled panels establish the page rhythm. Lettering is limited to readable
  existing marks such as TAP, YAAAWN and FWOOSH, with transcript equivalents.
- Painted world: opaque matte gouache, textured scenery and soft connected
  vignettes. Preserve the chapter's diamond hood and each scene's established
  costume. No rigid black comic grid is added to the painted pages.
- Presentation: show each complete page, guide focus toward its next panel, then
  dissolve to that panel's separately illustrated landscape shot. The wide shot
  has natural surrounding scenery. It is not a stretched narrow page crop.
- Reduced motion and manual reading use deliberate cuts. Physical hand/brush/book
  actions are authored poses, not rotations of disconnected cutouts.
- Final lettering is exactly `to be continued`, within the final painted spread.

## Export and ownership

Run `python3 scripts/story-cg/build-art.py` from the repository root; add `--check`
to verify byte-for-byte reproducibility. The exporter reads selected concept
and production sources, retains original PNG channels and copies pixels without
resampling. `export-manifest.json` records source, runtime path, dimensions and
SHA-256. Source outputs and versioned corrections remain outside the runtime set.

Runtime sources are approximately 1846–1916 pixels wide, not 3840-pixel masters.
Do not claim a requested generation size as an observed output size.

The player decodes at most 1920 pixels wide without upscaling. It owns its decoded
images directly, disposes outgoing pages/shots, and preloads the first shot with
the initial page. At most an outgoing and incoming page/shot pair overlap during
loading. Six replay thumbnails reuse each story's first independent shot at a
144-pixel decode width; locked controls load no spoiler artwork. Production
screenshots and measured phone memory remain distinct evidence.

All production illustrations were generated with built-in image_gen from the
selected repository references. Film/comic examples supplied stylistic qualities,
not copied panels, logos, superhero costumes or a claim of affiliation. Exact
prompts, original generated paths and reference paths are retained in `prompts/`,
`generation-results.json`, `correction-results.json` and the concept manifest.
The earlier reference captures are existing repository gameplay evidence; they
are not new screenshots of the CG player.

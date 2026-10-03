# Chapter 5 Easter Egg Character Prompt Guide

Use this folder to prepare teammate-designed cameo characters for Swaybound's
Chapter 5. The shared requirement is the chapter's **hand-painted gouache
picture-book style**. Each teammate supplies their own character's appearance,
clothing, personality and identifying details; those details define the character.
This guide does not invent those details or add a cameo to the game automatically.

For the four-person brief-and-prompt submission, follow
[section 6: shared-branch collaboration](#6-shared-branch-collaboration-issue-99).

All four designs have now been received. The local production phase of
[Issue #99](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/99)
adds animation and encounters to 5-1, 5-3 and 5-4. See the
[production pack](production/README.md) and
[implementation/review guide](../../docs/SWAYBOUND_EASTER_EGGS_IMPLEMENTATION.md).
The shared submission instructions below describe the earlier collection phase;
production work uses `feat/99-chapter-5-teammate-cameos` and is currently local only.

## 1. Complete the character brief

Copy the following brief into `<character-id>/brief.md`. Use a short lowercase
ID with hyphens, for example a chosen character name. Replace every bracketed
placeholder; explicitly write `none` where appropriate. Mark undecided details
`TBC` rather than silently asking the generator to invent them.

```text
Character ID and creator: [chosen ID; teammate name]
Character concept: [person, animal, imaginary creature, etc.]
Age/age range and body proportions: [creator's description]
Skin/fur/feather colour: [precise description and reference if available]
Face and identifying features: [shape, eyes, expression, marks, etc.]
Hair/headwear: [shape, colour, length; none if absent]
Clothing: [each garment, material, colour and fit]
Footwear: [type and colour]
Accessories/held objects: [item, hand/side, size; none if absent]
Personality and default expression: [creator's details]
Action/pose: [standing, walking, sitting, playing an instrument, etc.]
Facing/gaze: [right/left profile or three-quarter view; camera gaze only if wanted]
Scene and role: [proposed chapter scene and what the cameo does; TBC if undecided]
Must preserve: [the features that make this character recognisable]
Must avoid: [unwanted features, clothing or expressions]
Appearance references: [files; explain exactly what each reference establishes]
Unresolved decisions: [TBC items to resolve before the final generation]
```

Do not infer identity, skin tone or other personal characteristics from a name.
If a supplied detail is ambiguous, resolve it with its creator. The main
traveller's paper hood, hidden face, skin tone and outfits are **not** universal
requirements for Easter egg characters. Copy them only if that creator explicitly
requests them. Likewise, the traveller's eight-pose convention does not impose
eight poses on every cameo.

## 2. Select references and keep their roles separate

Use an existing chapter image as a **style reference**, plus the teammate's brief
and supplied images as **appearance references**. A style reference establishes
paint, texture, colour treatment and visual weight; it must not replace the
teammate's design with the traveller or a background NPC.

Repository style references, relative to this file:

- [Scenic forest painting](../nz-scenic-journey/production/masters/view-forest-v1.png): layered gouache vegetation, matte pigment and soft picture-book lighting.
- [Napier painting](../nz-scenic-journey/production/masters/view-napier-v1.png): warm/cool colour blocks, architectural brushwork and the chapter's world treatment.
- [Alpine traveller atlas](../alpine-ascent/production/masters/traveller-alpine-v1.png): character paint treatment and side-view readability only; do not inherit this character's hood, face or costume unless requested.
- [Scenic production gallery](../nz-scenic-journey/production/index.html): additional scene and character style comparisons.

Choose one or two relevant style images rather than unrelated references from
every chapter. Keep realistic photo references labelled as appearance-only so
they do not turn the output into a photograph.

## 3. Assemble the English generation prompt

Paste the completed brief into the template below. Replace the placeholders with
the creator's actual details. Keep the shared style paragraph, but do not keep
unrequested example accessories or actions. Attach the referenced images when
generating; filenames alone are not an image input.

```text
Use case: illustration-story.
Asset type: Swaybound Chapter 5 Easter egg character concept.

Input images:
Image 1 — STYLE ONLY: [selected existing Chapter 5 artwork].
Image 2 — CHARACTER APPEARANCE: [creator-supplied reference, if provided].
[List other references and their exact role, or omit them.]

Character identity and appearance:
[Paste the approved species/body/skin or fur/face/hair/headwear details.]

Clothing and accessories:
[Paste the approved garment, footwear and prop details, including colours.]

Pose, expression and gaze:
[Paste the creator's chosen action, personality, facing direction and gaze.]

Style/medium:
Match the existing Chapter 5 hand-painted gouache picture-book artwork:
opaque matte pigment, visible irregular brush strokes, subtle paper grain,
soft layered colour blocks, restrained painted light and shadow, and a clear
silhouette at mobile-game scale. Match the reference's brushwork and visual
weight while preserving this character's own supplied design.

Composition:
One complete character, with head, hands, shoes and all held items fully inside
the image. Leave comfortable padding. Use [creator-approved view/pose].
For a production cutout, use a genuinely transparent background; no floor,
scenery, UI, labels or painted checkerboard. For a concept with scenery, use
only [the explicitly requested setting] instead of transparency.

Identity invariants:
[List the creator's must-preserve features.]
Do not copy the main traveller's hood, facial concealment, skin tone or outfit
from a style reference unless explicitly listed above as part of this design.

Avoid:
Photorealism, glossy 3D rendering, vector-flat graphics, thick American-comic
ink outlines, text, watermarks, cropped limbs, extra fingers/limbs, floating
accessories, and [the creator's specific unwanted features].
```

For a later correction, attach the latest approved character as the **edit
target** and state `Change only [specific defect]; preserve all other approved
identity, clothing, pose, colour and brushwork.` Do not restart with an unrelated
character each time.

## 4. Prepare production poses only after the design is agreed

The number of frames follows the intended cameo action. For a walking cameo,
request an ordered walk cycle with contact, down, passing and up poses and a
consistent foot baseline. State the travel direction explicitly: when walking
right, the head, torso and feet should read as right-facing throughout. Keep
body scale, clothing details, colours, prop hand and light direction stable.
Do not turn every pose toward the camera. A front-facing greeting is a separate
optional pose, only if requested for that character.

For a sprite sheet, specify the exact rows/columns, ordering, equal cell sizes,
padding and transparent background. Inspect actual generated frame boundaries
before cropping; do not assume every painted figure respects an ideal grid.
Independent PNG poses are also acceptable. Do not stretch a character to fit a
cell or use another pose's loose accessory as the foot baseline.

## 5. Review and hand over

Check the result beside both the creator's brief and the chapter style reference:

- The creator's identity, colours, costume and requested objects are correct.
- Brushwork reads as the same gouache world, without copying the traveller's identity.
- Full silhouette and feet are visible; no loose body fragments or accidental clipping.
- Facing, hand/prop placement, body scale and grounded contact remain consistent across poses.
- The character stays readable against its proposed scene at phone size.
- Production cutouts contain real alpha transparency rather than a coloured or checkerboard background.

Suggested folder layout once a teammate supplies a design:

```text
art/easter-eggs/
  README.md
  <character-id>/
    brief.md
    references/       # supplied references approved for repository storage
    prompts/          # exact generation/edit prompts, versioned
    concepts/         # candidate concepts, clearly marked unapproved/approved
    approved/         # selected original images and production poses
    provenance.md     # tool, date, reference roles, selected output, approval notes
```

Hand over the completed brief, exact prompt, selected original PNGs and a note
identifying which design the creator approved. Record generation as AI-assisted;
do not describe generated artwork as manually painted. Keep rejected candidates
out of the game's asset manifest. Runtime placement, interaction, dialogue,
animation and asset registration are separate implementation work and are not
authorized merely by adding a prompt or image to this folder.

## 6. Shared-branch collaboration (Issue #99)

Track this task in [Issue #99](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/99).
All four members use the same branch: `docs/99-easter-egg-character-briefs`.
The coordinator created it from the latest `main` after opening the issue.
Each member must commit and push these two files using their own Git identity:

```text
art/easter-eggs/<character-id>/brief.md
art/easter-eggs/<character-id>/prompts/character-v1.md
```

Complete the brief using section 1 and the English prompt using sections 2–3.
Replace template placeholders, use `none` where appropriate, and mark genuinely
undecided details `TBC` in both files rather than inventing them. Resolve those
details with the creator before final generation. This task requires the brief
and prompt; generated images and production poses are optional later work.

### A. Agree on separate directories

- Before editing, comment on Issue #99 with your name and chosen character ID.
  Use a unique lowercase, hyphen-separated ID, preferably prefixed with your
  GitHub handle, such as `your-handle-cameo`. Check the other claims first; the
  coordinator confirms four distinct IDs before contributors create files.
- Only edit your own `art/easter-eggs/<character-id>/` directory. Keep reference
  uploads there too. Do not rename or modify another person's files.
- The coordinator maintains this shared README. Record progress in your issue
  comment rather than having four people edit a shared checklist in this file.
- Separate directories prevent normal content conflicts. Git can still reject
  simultaneous pushes; use the rebase-and-retry steps below. No workflow can
  guarantee zero conflicts if people edit the same files.

### B. Join the existing branch

Use Terminal on macOS/Linux or **Git Bash** on Windows. Commands below run from
the repository root. You need repository write access and your own authenticated
GitHub account. If you do not have a clone, run this once:

```bash
git clone https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy.git
cd project-implementation-journalocracy
```

For an existing clone, open its repository folder in your terminal. Check that
`origin` is the course repository above and that `git status --short` is empty.
If you have unfinished work, finish it on its own branch or stash it there and
restore it when you return to that branch. Do not carry unrelated changes into
this branch. Verify that the displayed Git identity belongs to you:

```bash
git remote -v
git status --short
git config user.name
git config user.email
git fetch origin
git switch --track -c docs/99-easter-egg-character-briefs origin/docs/99-easter-egg-character-briefs
```

The last command is for your **first checkout only**. If the local branch already
exists, use this instead; do not create a separate branch from `main`:

```bash
git switch docs/99-easter-egg-character-briefs
```

Before starting each editing session, synchronise with the shared branch while
your working tree is clean. Check that `git branch --show-current` prints
`docs/99-easter-egg-character-briefs`:

```bash
git branch --show-current
git fetch origin
git rebase origin/docs/99-easter-egg-character-briefs
```

**Rebase onto the remote issue branch, not `origin/main`.** This replays only your
unpublished local commits on top of your teammates' latest shared work. Never
amend, reorder, squash or rebase commits that have already been pushed. If Git
reports an error or a conflict, stop and use section E before continuing.

### C. Create or upload your files, then commit

Set `character_id` to your confirmed ID, replacing the example below. Set it again
if you open a new terminal. Creating these empty files is only preparation; open
them in your editor and fill them using the templates above before committing.
If you already prepared the files elsewhere, copy them into these exact paths:

```bash
character_id="your-handle-cameo"
mkdir -p "art/easter-eggs/$character_id/prompts"
touch "art/easter-eggs/$character_id/brief.md"
touch "art/easter-eggs/$character_id/prompts/character-v1.md"
```

Optional appearance references belong in your own `references/` directory and
must be approved for repository storage. Identify their exact role in the brief
and prompt. Existing chapter style images can be referenced by repository path;
they do not need to be duplicated. Attach the actual images when generating.

After editing, review the brief, prompt, references and unresolved decisions.
Stage **only your character directory**, rather than using `git add .` or
`git add -A`. Ensure the entire staged file list contains only your intended
files; if it includes anything else, stop and correct the staging first:

```bash
git status --short
git diff --check
git add -- "art/easter-eggs/$character_id/"
git diff --cached --name-only
git diff --cached --check
git diff --cached
git commit -m "docs(art): add $character_id brief and prompt (#99)"
```

Run the commands step by step and proceed only when each check succeeds. An
empty file or unchanged template is not a completed submission. The next step
requires a clean working tree, so commit your intended files before rebasing.

### D. Rebase first, then push; retry if someone pushes first

**After every local commit and before every push**, fetch the latest shared
branch and rebase. Confirm the branch name and an empty `git status --short`:

```bash
git branch --show-current
git status --short
git fetch origin
git rebase origin/docs/99-easter-egg-character-briefs
git diff --check origin/docs/99-easter-egg-character-briefs HEAD
git diff --stat origin/docs/99-easter-egg-character-briefs HEAD
git push origin docs/99-easter-egg-character-briefs
```

If push is rejected with `fetch first` or `non-fast-forward`, a teammate may have
pushed between your fetch and push. Your local commit is still safe. With a clean
working tree, repeat this sequence until an ordinary push succeeds:

```bash
git fetch origin
git rebase origin/docs/99-easter-egg-character-briefs
git diff --check origin/docs/99-easter-egg-character-briefs HEAD
git push origin docs/99-easter-egg-character-briefs
```

If rebase stops, resolve it using section E before attempting push. For an
authentication, permission or network error, fix that specific problem rather
than blindly retrying. **Never use `--force` or `--force-with-lease`, reset the
branch to discard commits, or delete/recreate the remote branch.** The remote
history must keep all four members' work. Use a new commit for later corrections.

After a successful push, verify your files are present in the remote branch:

```bash
git fetch origin
git log -1 --format="%h %an %s" origin/docs/99-easter-egg-character-briefs -- "art/easter-eggs/$character_id/"
git ls-tree -r --name-only origin/docs/99-easter-egg-character-briefs -- "art/easter-eggs/$character_id/"
git status --short --branch
```

Update your Issue #99 comment with your character path, pushed commit and any
remaining `TBC` decisions. A clean local working tree alone does not prove that
your files were pushed; confirm both required paths in the remote listing.

### E. If rebase reports a real file conflict

Stop and inspect the conflicting paths:

```bash
git status
git diff --name-only --diff-filter=U
```

Discuss the conflict with the affected file's owner, as required by
[CONTRIBUTING.md](../../CONTRIBUTING.md). Do not blindly choose `ours` or `theirs`.
Edit each conflicted file to preserve the agreed content and remove conflict
markers. Replace the quoted example path below with the actual resolved path,
stage only those resolved files, and continue:

```bash
git add -- "art/easter-eggs/<character-id>/<resolved-file>"
git diff --cached --check
git rebase --continue
```

Repeat for each stopped commit and review the result. If you cannot confidently
resolve it, abort the in-progress rebase and coordinate with the owner:

```bash
git rebase --abort
```

Abort returns the branch to its state before this rebase, preserving your earlier
local commits. After a successful resolution, recheck both required files and
repeat section D, because the remote branch may have advanced while you worked.

### F. Coordinator handover and later main updates

Keep this issue and branch open until all four submissions have been reviewed.
If newer `main` changes are needed, the coordinator starts from a clean working
tree, synchronises the issue branch, then **merges** main without rewriting any
published history:

```bash
git switch docs/99-easter-egg-character-briefs
git fetch origin
git merge --ff-only origin/docs/99-easter-egg-character-briefs
git merge origin/main
git diff --check
git push origin docs/99-easter-egg-character-briefs
```

Coordinate this maintenance window so contributors pause pushes. If the
fast-forward fails, stop and inspect local unpublished work first. If the final
push is rejected after the main merge, fetch and **merge the remote issue branch**
before retrying; retain the main merge instead of rebasing it:

```bash
git fetch origin
git merge origin/docs/99-easter-egg-character-briefs
git diff --check
git push origin docs/99-easter-egg-character-briefs
```

Resolve any merge conflicts with the affected owner before proceeding. When all
four submissions are ready, the coordinator opens one PR to `main`, links #99,
records validation, and follows the normal review and squash-merge rules. The
current CI policy selects full application checks for `art/` paths, including
this README; record actual check results before merging. Do not push directly to
`main`, close the issue after only the README update, or reuse this branch after
it is merged.

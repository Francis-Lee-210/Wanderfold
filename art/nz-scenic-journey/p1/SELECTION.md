# Scenic journey — direction and wardrobe decisions

Decision date: 2026-10-02. Issue #91. Recorded from direct user feedback in this
chat. All presented concepts, including SC-T01-W, are now approved. The user
explicitly authorised production art and the complete playable 5-3 on this date.
This authorises implementation using the established direction in the remaining
regions; it does not claim device playtesting or acceptance of finished gameplay.

Latest instruction (English translation): “All concept art is now confirmed. Proceed with the next planned step: make production art, move the existing 5-3 to 5-4, and build the complete new 5-3 stage.”

Checked local milestone commits are authorised. No push, PR or merge is part of
this work. Earlier pending-review statements below are retained as decision
history and are superseded by this production authorisation.

## User feedback (English translations)

> I want different character outfits for different scenes: slightly formal clothing inside Sky Tower, explorer clothing in the forest, suitable clothing for sand, a short-sleeved beach shirt and shorts on the beach, and so on. I am happy with the other scene concepts.

Follow-up after the four wardrobe sheets were presented:

> I am happy with these, but some character images have skin-colour issues. Use R04 and R05 as the skin-colour reference.

The ten garment designs were accepted with a request to match exposed skin to
R04/R05. The subsequent confirmation accepts the corrected current versions:

> The concept art is confirmed. Use this style to make one of the transition concepts I described for my review.

The five presented environment directions and four current wardrobe sheets,
including the skin corrections, are now confirmed concept references. The new
transition sheet requested in the same message remains a separate proposal.

## Accepted environment directions

The five environment concepts presented for review are retained:

| Board | Exact reviewed version | Decision |
| --- | --- | --- |
| SC-K01 | `sc-k01-waipoua-forest-v1` | Keep forest composition, giant-tree scale, colour and supported boardwalk. |
| SC-K02 | `sc-k02-te-paki-sandboard-v1` | Keep dunes, ocean reveal and prone-sandboarding direction. |
| SC-K03 | `sc-k03-abel-tasman-surf-v2` | Keep bay, surfing composition and palette. The v1 backpack revision stays superseded. |
| SC-K09 | `sc-k09-auckland-street-fireworks-v1` | Keep the photograph-derived street/fireworks direction. |
| SC-K09B | `sc-k09b-auckland-observation-deck-v1` | Keep the enclosed observation-deck mood and composition. |

Their current PNGs remain unchanged. Clothing shown in these images is
provisional and can follow the now-confirmed wardrobe sheets. Approval does not
verify Sky Tower window geometry or the stylized city/harbour geography.
Rotorua, Napier, Queenstown, Milford and Tekapo environment boards have not yet
been presented; they are not silently included in this approval.

## Confirmed wardrobe policy

- One traveller throughout: cream angular diamond hood, small dark face,
  consistent compact body and the established opaque gouache medium.
- Use a distinct outfit for each scene, rather than one A/B base uniform for
  the whole journey. SC-C01-A/B remain historical identity/style references.
- Forest: explorer clothing. Dunes: light sand-appropriate clothing. Beach:
  short-sleeved beach shirt and beach shorts. Tower interior: slightly formal
  dress. These categories come directly from the user.
- Extend that approach to the remaining regions. The specific colours, cuts
  and accessories below were design proposals and were accepted in the
  follow-up, subject to the skin-colour correction.
- Separate the Auckland street and tower-interior outfits. Change clothes
  during a covered transition; keep the same hood and body throughout.

## Accepted wardrobe designs — skin correction follow-up

Initially reviewed garment versions: SC-C02-01 v1, SC-C02-02 v1, SC-C02-03 v1
and SC-C02-04 v2. The subsequent confirmation accepts **SC-C02-01 v3,
SC-C02-02 v1, SC-C02-03 v1 and SC-C02-04 v3**. Earlier erroneous exposed-skin
versions remain superseded.

| Board / region | Accepted outfit | Original design basis |
| --- | --- | --- |
| SC-C02-01 / R01 Waipoua | Olive utility vest, cream shirt, hiking trousers/boots, small daypack. | User-requested explorer category; proposed cut/palette. |
| SC-C02-01 / R02 Te Paki | Sand long-sleeve overshirt, terracotta tapered trousers, low sand shoes; no pack or trailing scarf. | User-requested sand clothing; proposed cut/palette. |
| SC-C02-01 / R03 Abel Tasman | Turquoise leaf-pattern short-sleeve beach shirt, coral beach shorts, bare feet for surfing. | User-requested shirt/shorts; proposed pattern/palette. |
| SC-C02-02 / R04 Rotorua | Mist-blue light windbreaker, cream inner layer, cropped walking trousers and closed shoes. | Contextual extension for warm, misty boardwalk sightseeing. |
| SC-C02-02 / R05 Napier | Coral waistcoat, ivory rolled-sleeve shirt, chocolate trousers and neat low shoes. | Contextual Art Deco city extension. |
| SC-C02-02 / R06 Queenstown | Oatmeal knit, lake-blue gilet, tucked russet scarf and walking boots. | Contextual lakeside layering extension. |
| SC-C02-03 / R07 Milford | Short rain jacket with an orange-red life jacket outside, waterproof trousers and deck shoes. | Contextual rowing/rain extension; distinct layers and free arms. |
| SC-C02-03 / R08 Tekapo | Plum padded short coat, tucked scarf, mittens and warm boots. | Contextual lake/night-sky extension. |
| SC-C02-04 / R09 street | Charcoal-blue short city jacket, amber knit and cognac low shoes. | Contextual urban evening extension. |
| SC-C02-04 / R09 tower | Midnight-navy suit, ivory shirt, light waistcoat, small burgundy bow tie and dress shoes. | User-requested slightly formal category; proposed suit interpretation. |

Each sheet provides front and right-profile views for wardrobe comparison.
These are static design studies; clothing approval will not establish walking,
boarding, seated rowing or transition animation correctness. No magical cloak
or paintbrush appears before the existing 5-4 gift sequence.

## Canonical exposed-skin reference and correction audit

Canonical source: `images/sc-c02-02-geothermal-napier-queenstown-v1.png`,
specifically the light warm skin at R04's neck/ankles and R05's wrists. Their
brown leather gloves are not skin; the dark hood interior remains a stylized
shadow. The baseline image itself is retained without regeneration.

| Sheet | Inspection and action |
| --- | --- |
| SC-C02-01 | Correct R03's dark bare arms, hands, lower legs and feet in front/profile views; align any actual small R01/R02 skin gaps. Preserve leather gloves, socks and all clothing. New v3; restores the original green socks after the first skin pass. |
| SC-C02-02 | R04/R05 is the selected reference; R06 has covered/gloved limbs. Keep v1 unchanged. |
| SC-C02-03 | Rainwear/life jacket and warm coat cover the body; dark hands are gloves/mittens. Keep v1 unchanged. |
| SC-C02-04 | Correct the ungloved tower-outfit hands/wrists in front/profile views. Preserve the street outfit's brown leather gloves. New v3. |

The skin corrections are now confirmed. The accepted garments, current skin
versions and environment directions do not need to be reselected. Remaining
environment keyframes and motion/transport studies are future work; none are
silently completed by approving these static clothes.

## Transition proposal — awaiting selection

SC-T01-W is one six-panel wave-to-steam concept sheet for R03 Abel Tasman to
R04 Rotorua / Wai-O-Tapu. It is the first part of the guide's SC-T01 scope;
the sand-dust and kiwi/fern transitions have not been drawn yet.

Read left to right across the top row, then the bottom row: beach landing;
wave enters from the left; full wave cover; fully covered foam-to-mist phase;
new scene reveals from the left as the curtain moves right; geothermal arrival.
The traveller changes from the accepted beach clothes to R04 clothes behind
full cover. The middle cover is intended to accommodate loading without a black
screen; this static painting is not runtime coverage or animation evidence.

The R04 environment is an illustrative destination preview for this transition,
not the separate SC-K04 environment keyframe or a pre-approved regional design.
The concept's wave is a foreground viewing mask, not a dangerous wave striking
the traveller. Review the painted medium, sweep direction, cover appearance and
foam-to-steam continuity. Transition duration and loading behaviour remain to
be implemented and verified later.

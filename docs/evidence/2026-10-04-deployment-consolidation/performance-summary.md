# Generated performance observations

Baseline: `21adeadc89a3155402e4e984ad74aeed06e7c0f4`. Branch: `6a21c3ae173468e7a3ebe860292a6b7bd1372d96`.
Measurement version: 2. Harness SHA-256: `bff2b2ec06531d674b68a48d476ae46981c7d0bdfcf2c58541aebedd67374d68`.

Npm lock SHA-256: baseline `77ad68e590ae341ff021c4204c00bad75b00bfee866c854905d2765a11da92da`; branch `e2e85b6e3d4ede4661563cfff6a85876de2896a1dc563f067d601767b93edd2c`.
Each revision installs its own locked application dependencies. The harness, browser and toolchain are held constant. Different locks make this a whole-revision comparison, not a claim about code-only performance effects.

Each range is the minimum–maximum of two per-run medians. Each median is the middle of three sorted response times for the same action and fixture. Round only the displayed endpoints to one decimal place; do not pool the six samples or average medians.

| Action | Representative baseline / branch (ms) | Maximum baseline / branch (ms) |
| --- | ---: | ---: |
| Category | 60.7–66.0 / 62.9–68.5 | 101.6–113.2 / 228.3–229.9 |
| Paint | 159.2–165.1 / 167.1–167.3 | 223.3–230.5 / 436.9–452.9 |
| Drag preview | 99.0–101.8 / 119.3–119.4 | 95.0–95.6 / 620.4–630.6 |
| Resize preview | 72.0–73.9 / 89.1–100.7 | 74.7–75.2 / 234.0–241.8 |
| Undo | 48.8–48.8 / 48.6–49.2 | 49.3–49.4 / 98.9–115.4 |
| Rendered preview opening | 126.1–126.2 / 123.3–124.4 | 147.0–147.3 / 197.3–198.6 |

Largest observed action frame gap across all four runs:
- representative: 16.8 ms.
- maximum: 183.3 ms.

Response times include automation and readiness checks. Rendered preview opening is not comparable to the superseded dialog-shell metric. These observations do not accept numeric budgets or establish statistical significance.

Source files: [performance-baseline.json](performance-baseline.json), [performance-baseline-repeat.json](performance-baseline-repeat.json), [performance.json](performance.json), [performance-after-repeat.json](performance-after-repeat.json).

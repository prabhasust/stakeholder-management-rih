# Clarifications pending — F-052 Theme version 3, light slate theme on every screen

**Needs input.** Raised at specify, 8 Dec 2026, with no person available (`prompts/clarify-headless.md`). Each default
below is applied in `spec.md`, marked `(assumed - pending review)`. None is a person's decision. The product owner
confirms or changes each one at G2.

## Q1 — What size, weight and colour does text the owner did not name take?

**Why it matters**: the owner sized five text roles (design-system.md §0.2). Screens also have row titles, button and
tab labels, form labels, table headers, chips and pills, KPI labels and the user's role. Without a rule, each screen
would pick its own, and some would keep a version 2 size.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Map every other text to the owner's sizes, weights and colours by the table in FR-003: titles of cards, panels and dialogs as section headings (13/500); row titles, labels and table headers at 12/500 in the heading colour; inputs, breadcrumb and cells at 12/400; chips and pills at 11/500; dates, hints and KPI labels at 11/400 | Uses only the owner's values; keeps a visible difference between a row title and its body text |
| B | Everything the owner did not name is body text (12/400, `#596779`) or metadata (11/400, `#667085`) | Flatter; row titles and labels lose their weight, so lists read as one block |
| C | The owner names each kind | Exact, but waits for the owner |

**Recommended default**: A. It uses only the owner's own sizes, weights and colours and is one table to change.

## Q2 — The owner's secondary colour fails on tinted surfaces. What is used there?

**Why it matters**: `#667085` reaches about 5.0:1 on white, 4.6:1 on the canvas and the sidebar, but only about
4.2:1 on `#E3ECF7`, 4.3:1 on the table header `#ECEFF5`, 4.4:1 on the chip `#EDF0F6` and 4.4:1 on the attention pill
`#FBF1D7` (agent's hand calculation, Inferred). Small text needs 4.5:1 (NFR-UX-03). The contrast report would fail.

| Option | Answer | Implications |
|---|---|---|
| A (default) | On a tinted surface, secondary text takes the owner's body colour `#596779` (4.8:1 or better on every tinted surface) | The owner's values are never changed; metadata on a tinted surface is slightly darker |
| B | One darker secondary colour everywhere | Changes an owner value |
| C | No secondary text on a tinted surface; it moves off the surface | Changes the layout, which the owner ruled out |

**Recommended default**: A. Most restrictive, keeps every owner value and every layout box.

## Q3 — Where do the dark and contrast values come from?

**Why it matters**: the owner's reference is light only. F-051's dark and contrast sets are deep green and amber, so
they would not match version 3. Every role needs a value in each set (F-050 FR-004).

| Option | Answer | Implications |
|---|---|---|
| A (default) | Derive them from the light roles in the same slate and navy family, one value per role; the plan lists each beside its light value; the contrast report proves every pair; the G5 screenshots show them | All three sets look like version 3; the owner sees the values at G3 and G5 |
| B | Keep F-051's dark and contrast values | Dark and contrast stay deep green and amber: not "every screen follows this theme" |
| C | The owner supplies them | Exact, but waits for the owner |

**Recommended default**: A. Closest to the owner's rule that all screens follow the theme; cheap to change (values only).

## Q4 — Who reviews the screens in the middle of the build?

**Why it matters**: F-051 stopped in the middle of the build for a screenshot review. The owner judges by the screens,
but waiting for the owner mid-build stalls the feature.

| Option | Answer | Implications |
|---|---|---|
| A (default) | After the shell, Home, the stakeholder list with its panel and the person page are themed, the coordinator compares their screenshots (1440 and 390, light) with the version 3 target before the proof of the other screens; the owner reviews the working screens at G5 | One review early, no wait for the owner |
| B | The owner reviews mid-build | Catches taste issues earlier; the build waits |
| C | No mid-build review | Fastest; a wrong look is found only at G5 |

**Recommended default**: A. Catches a wrong look early without waiting; the owner still decides at G5.

## Q5 — When is the version 3 design target drawn?

**Why it matters**: the brief asks for the target to be redrawn. It is the acceptance picture, so the owner should see
it before screens change.

| Option | Answer | Implications |
|---|---|---|
| A (default) | In the plan stage, in the feature folder, and in the G3 pack | The owner sees the picture before any build task |
| B | As the first build task | The owner sees it only at the mid-build review or G5 |

**Recommended default**: A. The owner judges by the picture; showing it at G3 is cheapest to correct.

## Not a question: the baseline departure (OI-F052-01)

FS §9.2 lists `font.size.body` "14–16 px" and `color.text` "Near-black". The owner's decision sets body text to 12 px
in `#596779`. The owner's values are exact, so this is recorded as an owner decision (as F-051's sentence case was) and
raised in the G2 pack for the owner to confirm. A baseline change note for FS §9.2 is the baseline owner's.

assumed=5 open=0

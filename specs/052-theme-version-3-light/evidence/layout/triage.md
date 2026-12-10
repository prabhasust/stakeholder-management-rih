# Layout differences, sorted (F-052 T029, phase 1 review item 1)

**Needs input.** 8 December 2026. `compare.md` has **230 failing differences** (239 at the end of phase 1). T029 asks for
0, so it is **not ticked**. No failing difference is a change of width, padding or gap any more.

`after.json` was captured on the working tree (its `commit` field is the last snapshot commit, not these changes). It does
not hold the F-023 risk screens, which arrive with the base merge.

## Fixed in this run

| Defect | Fix |
|---|---|
| The privacy notice shrank from 618 to 520 px, because it was as wide as its words | `base.css` and `layout.css`: it keeps 617.97 px, and still fits a phone |
| The "remove interaction" confirm step shrank from 848 to 731 px for the same reason | `interactions.css`: its row keeps 848.25 px while the step is open |

## What is left

| Group | Count | What it is | Evidence | Proposal |
|---|---|---|---|---|
| Height, under 0.5 px | about 60 | Rounding of pinned line boxes added up down a long page; the largest is 0.16 px | `compare.md` rows with before and after within 0.16 px | Accept, or let the comparison treat under 0.5 px as equal. It still fails a 1 px change |
| Height, shorter | about 110 | Smaller text wraps onto fewer lines, and the boxes around it follow (history rows, list name cells, Home column, long pages) | For example a history row: 2 lines to 1, 56.63 to 26.58 px. The comparison's line count misses these | Accept: FR-011 allows a height that follows its text |
| Height, taller | 10 | Organisation cards: the status and facts now fit beside the name, so the name column is 274 px instead of 587 and the organisation name takes 2 lines. The card itself is **shorter** (148 to 110 px) and the list width is unchanged (680.66 px) | `register-organisation-page`, `-cards`, `-move-dialog` | Coordinator to look at the pictures and decide |
| Margin | 6 | The removed list's heading is for screen readers only (1 × 1 px); its margin is 18.675 px instead of 16.6 | The card around it has the same height | Accept: nothing is drawn |
| Corner radius | 4 | The loading card of the list (new, T021) and the current "Home" tint in the bottom bar (T015) | Intended | Accept |
| Words or order | 33 | See below | See below | Accept, or retake "before" from the base after the merge |

## The 33 "words or order" entries

None can come from this feature's code: since `0f299759`, the only change outside styles in `apps/`, `services/`,
`mocks/` and `data/` is `BottomBar.tsx` (marks Home as current) and `apply-tokens.ts` (colours)
(`git diff --stat`, observed).

| Entries | What differs | Shown by |
|---|---|---|
| Home count "76" then "35"; list starts "IC" then "AR"; owner picker names | The data held by the mocks at the moment of measuring | The **before** capture disagrees with itself on one commit for one user: `shell-home` says 35 and `shell-command-palette` 76; `register-stakeholder-list` starts "AR" and `register-stakeholder-panel` "IC". The run logs an `internal_people_sync` that writes 43 people while tests run (inferred cause) |
| Interaction source panel: "10:57 am" then "4:01 pm" | A date the mock gives for the source | Inferred from the same code argument; not shown by a second capture |
| `framework-organisation-page` | "Before" was measured while the history was still loading | 244 elements before, 1205 after |
| `style-guide` | The style guide prints each token's value, and the values are new | `#F6F4EE` then `#F2F6FC` |

## Not changed

The comparison script and its tolerance are as they were at G4. Changing what it counts as failing is the coordinator's
decision, not the builder's.

# Moved out of F-051: the board view and the risk matrix

**Ready for review.**

**Source**: FR-045 (spec, G2-approved `e8e1218eda3d`); G2 record condition 1 (`governance/approvals/051-design-system-families-for/G2.yaml`, 7 Dec 2026): "If the plan estimates more than 40 tasks, FR-004, FR-005, Story 1 scenarios 6 to 9 and their parts of SC-001, FR-023, FR-029 and FR-030 move out together, recorded in `review/moved-out.md`, and the plan says so. They are then F-021's and F-023's to specify; F-051 does not claim them."

## Why

The plan's task estimate (`plan.md`, "Task estimate and the 40-task cap") is **42 tasks** with the board and the matrix, and **38** without them. 42 is more than 40, so FR-045 applies. Story 0 is not cut.

## What moves, and to which feature

| F-051 id (part) | What moves | Goes to | Baseline ids it serves |
|---|---|---|---|
| FR-004 (whole) | Board view: columns Open, In progress, Overdue, Done; card content; "Show as table"; pointer and keyboard "Move to…"; "On this page a move changes nothing in the hub."; column paging with "Show all <n> in the table" (Q5) | F-021 (commitments, S8) | FS §9.4 S8, FS-COM-05, FS-ACC-02 (board move), FE-12 |
| FR-005 (whole) | Risk matrix: 5 × 5 grid, counts in words, shades from the sequential palette with the rating in words, table twin; the "rating" allow-list (Q2) as it applies to the matrix | F-023 (risks, S11) | FS §9.4 S11, FS-RSK-01, FS 5.2 (likelihood, consequence) |
| Story 1 scenarios 6, 7, 8, 9 | Board and matrix acceptance | F-021 (6 to 8), F-023 (9) | as above |
| SC-001 (part) | "100% of board and matrix views have a table twin with the same items in the same order" | F-021, F-023 | as above |
| FR-018 (part) | The board and matrix halves: "under 768 a board or matrix opens in its table twin" (P-03); Story 3 scenario 8; edge case "At under 768 CSS pixels a board or matrix is shown" | F-021, F-023 | FS §9.7 |
| FR-019 (part) | "a board move MUST appear or change at once" under reduced motion | F-021 | NFR-UX-01 |
| FR-023 (part) | Style-guide "Work record" section: the board and matrix patterns | F-021, F-023 | — |
| FR-024 (part) | Contrast pairs "the matrix shades against their words" | F-023 | NFR-UX-03 |
| FR-028 (part) | The board-move refused case (F-050 threat T-12) | F-021 | FS-ACC-02 |
| FR-029 (part) | Pack cases: "a board column holding more commitments than one page"; "a matrix cell holding two or more risks, and empty cells" | F-021, F-023 | SYN-GEN-03 |
| FR-030 (part) | Answer-key entries: "the board column of each commitment and which users are offered a move"; "the matrix cell of each risk and each cell's count in words" | F-021, F-023 | SYN-KEY-01 |
| Edge cases | "A matrix cell holds no risk…"; "A board column or matrix cell holds more items than fit…"; the board half of "A commitment's status is Done but its due date has passed: it sits in Done" | F-021, F-023 | — |

## What stays in F-051

Everything else in Story 1: header highlights (FR-001), related lists (FR-002), the saved-views place (FR-003), the quick-view drawer (FR-006) and the pinned groups (FR-007, including the Done-with-a-past-date case: it is not pinned as overdue). Story 0 is whole. The inline-edit offer of FR-002 keeps "a seeded user who may edit a commitment and one who may not" in the FR-029 pack, because FR-002 still uses it.

## What is already in the pack and stays there

Pack 2.9.0 already holds `DS-BOARD-1` to `DS-BOARD-6` and `DS-RISK-1` to `DS-RISK-10` (`data/synthetic/config/design-system-plan.json`, F-050 FR-050). F-051 neither removes nor changes them; the pinned-order tests of FR-007 use the `DS-BOARD-*` commitments as list rows. F-021 and F-023 may use them when they specify the board and the matrix.

## What F-021 and F-023 need to do

They have not agreed to this scope yet. The roadmap entries (`features.yml`) are human-owned; this file is the hand-off. **Action for the roadmap owner (product owner)**: add to the F-021 and F-023 briefs "the board view (was F-051 FR-004)" and "the risk matrix (was F-051 FR-005)", with the rows above. Until then F-051 does not claim them, and the traceability check lists them as carried here.

F-050's notes for the board stand for F-021: the board column rule (`specs/050-design-system-and-modern/implementation-notes.md`, "board column rule"); the spec review's pass-1 point that Overdue and Done may not be valid move targets is for F-021 to decide.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `governance/approvals/051-design-system-families-for/G2.yaml` | 7 Dec 2026 | `294b0e93da01` |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 case list | `5b8a75dc4309` |
| `specs/050-design-system-and-modern/implementation-notes.md` | F-050 | `a5f6748041ee` |

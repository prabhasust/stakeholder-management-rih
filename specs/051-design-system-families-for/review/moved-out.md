# Moved out of F-051: the family stories (plan feedback 1, 7 Dec 2026)

**Ready for review.**

**Source**: plan feedback 1, section 1 (`review/plan-feedback-1.md`): F-051 becomes the theme feature. Theme work across every screen is about 35 tasks; with Stories 1 to 6 it is well over the 40-task cap, and those stories add nothing a user sees today (their components appear only on the style guide until F-016, F-021, F-023 and F-035 use them). This replaces the earlier record, which moved only the board and the matrix (G2 condition 1, FR-045 of the G2-approved spec `e8e1218eda3d`).

The id numbers below are those of the first F-051 spec (`e8e1218eda3d`). F-051 does not claim any of them. Every one is listed in the traceability check as carried to the feature named.

## What moves, and to which feature

| F-051 id (first spec) | What moves | Goes to | Baseline ids it serves |
|---|---|---|---|
| Story 1 and FR-001 to FR-003, FR-006, FR-007 | Work-record family: header highlights, related lists, the saved-views place, the quick-view drawer, the pinned groups. Q1 (position facts) travels with them | F-021 (commitments) and F-022 / F-023 as they adopt them | FS §9.4 S8 to S12, FS-COM-03, FS-POS-07, FS-ACC-02, FS-ACC-05, FS-RPT-06 |
| FR-004 (whole), Story 1 sc. 6 to 8, Q5 | Board view | F-021 | FS §9.4 S8, FS-COM-05, FE-12 |
| FR-005 (whole), Story 1 sc. 9, Q2 | Risk matrix and the "rating" allow-list | F-023 | FS §9.4 S11, FS-RSK-01 |
| Story 2 and FR-008 to FR-014, FR-020, Q3, Q4 | Light social feed family: feed card, composer with the BRU-14 reminder, notes, acknowledgements, system entry, captured item, preview text, trust strip on the feed card and drawer surfaces | F-035 (activity feed), with the timeline parts available to F-016 | FS §9.4 S2, S6, S7, S21, FS-SOC-01 to 06, BRU-02, BRU-12, BRU-14, NFR-PRV-04, NFR-SEC-D08 |
| Story 3 and FR-015, FR-028 | Command bar refinements ("Search and create", three groups, Cmd+K, refusal tests T-11 and T-12). The existing Ctrl-K palette stays as it is; the header search box opens it | The feature the product owner names for record search | FS §9.3, NFR-UX-05 |
| FR-017, FR-018, FR-019 | Ask pane frame, widths, reduced motion for the frame and drawer | F-028 owns its pane. F-051 only restyles it (FR-056) | FS §9.3, §9.7, F-010 FR-009 |
| Story 4 and FR-022, FR-023 | Adoption guide and the families' style-guide sections | Replaced by the short "Use the theme" section (FR-058) | FE-26, NFR-UX-07 |
| FR-029 to FR-031 (family parts), Story 6 (family parts) | Pack cases, answer-key entries and sample parts for the families, including the `FAM-DUE-*`, `FAM-HDR-*`, `FAM-FEED-*`, `FAM-MENT-*`, `FAM-CMD-*` and `FAM-TRUST-1` cases | The features above, each when it adopts its family | SYN-GEN-03, SYN-KEY-01 |
| SC-001 to SC-005, SC-009, parts of SC-006, SC-007, SC-010, SC-011 | Success criteria of the moved stories | The features above | — |
| Edge cases of the moved stories | Matrix and board edges, feed edges, Ctrl-K edges, quick-view edge | The features above | — |
| Spec review pass 1 and 2 items answered by R-17 | Board move targets, cancelled commitments, drawer key facts, notification text, "Go to record", BRU-14 width | Carried to the same features with their stories | — |

## What stays in F-051

Story 0, expanded to every screen and the design target (FR-016, FR-021, FR-032 to FR-058, NFR-001 to NFR-003); the proof of the theme (FR-024 to FR-027); and the pack, answer key and sample for the theme's cases (FR-029 to FR-031).

## What is already in the pack and stays there

Pack 2.9.0 already holds `DS-BOARD-1` to `DS-BOARD-6`, `DS-RISK-1` to `DS-RISK-10`, `DS-FEED-*`, `DS-CAP-*`, `DS-ROLE-1`, `DS-CONV-1` and `DS-MASK-1` (`data/synthetic/config/design-system-plan.json`, F-050 FR-050). F-051 neither removes nor changes them. The receiving features may use them.

## What the receiving features need to do

None of them has agreed to this scope yet. The roadmap entries (`features.yml`) are human-owned; this file is the hand-off. **Action for the roadmap owner (product owner)**: add to the briefs of F-021 ("the work-record family, the board view", was F-051 FR-001 to FR-007), F-022 and F-023 ("the risk matrix", was F-051 FR-005), F-035 ("the light social feed family", was F-051 FR-008 to FR-014, FR-020), F-016 (may use the timeline parts), and to the feature the product owner names for record search ("command bar refinements, was F-051 FR-015, FR-028"). Until then F-051 does not claim them.

F-050's notes for the board stand for F-021: the board column rule (`specs/050-design-system-and-modern/implementation-notes.md`, "board column rule").

## Designs already written that go with them

The plan feedback round removed from F-051's plan and contract: `contracts/families-ui.md` sections 3 to 5, 7 and 8 (work-record family, feed family, Ask pane frame, family style-guide sections and the adoption guide). Their text is kept in git history at the commit before this round (`e90b42d`) for the receiving features to start from.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1, 7 Dec 2026 | `5f57798b88f6` |
| `specs/051-design-system-families-for/spec.md` | first spec, G2-approved (ids used above) | `e8e1218eda3d` |
| `governance/approvals/051-design-system-families-for/G2.yaml` | 7 Dec 2026 | `294b0e93da01` |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 case list | `5b8a75dc4309` |
| `specs/050-design-system-and-modern/implementation-notes.md` | F-050 | `a5f6748041ee` |

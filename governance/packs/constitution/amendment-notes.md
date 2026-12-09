# Constitution Amendment Notes: F-052 Replanning (Theme version 3, light slate theme on every screen)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The F-041 amendment (1.5.0 → 1.6.0, P10
answer-key rule) is already in both files; this round adds nothing to it.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md`: **no Convergence phase.** Build phase 1 (T001 to T018) and build phase 2 (T019 to
  T033), all ticked. Phase 2 was planned at G4 and started after the dated phase-1 review.
- `review/convergence-feedback-1.md` (build phase 2 as approved) and `-2.md` (base merge of F-023
  and F-041; T029 ticked on the coordinator's layout decision; merge fallout on the risk matrix).
- `reviews/pr-review.md` (pass 1, 3 blocking) and `review/pr-feedback-1.md` (one fix round).
- `implementation-notes.md` (failing runs seen first, changed look assertions, decisions, checks)
  and `analysis.md` "Constitution alignment" (no MUST conflict; P10 and P21 checked).
- Earlier replanning notes for F-023 (`69cd7d77`) and F-016 (`bd5e26dc`), to count earlier
  instances of each lesson.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Secondary lines left at 12 px, not the owner's 11 px meta role; pictures recorded as "met" | pr-review blocking 1; pr-feedback-1 item 1 | P21 (1.5.0) caught it: the reviewer compared pictures with `design/target.html` and found the gap after tests passed, which is the case P21 names. Fixed test first. **The rule worked** |
| Phone text area 12 px (`font: inherit` beat the 16 px rule) | pr-review blocking 2 | Feature correctness against FR-026. One instance; read from the CSS cascade, now checked |
| F-023 screens that reached the base after the spec were not all on the screen list; pictures predated the merge | pr-review blocking 3; pr-feedback-1 item 3 | FR-013 and the spec's edge case already required it, and P21 requires pictures of the started system for every changed screen. Second instance of out-of-date pictures (F-023 T096, T098 was the first); both times P21 was applied at the code gate and the pictures were retaken before merge. Not a failure the principles **did not prevent**. **PROPOSAL** (for a person, not constitution text): a cross-cutting feature's tasks include "retake all pictures after the last base merge" |
| A check's viewport changed from 1280 × 800 to 1440 × 900 and 390 × 844 | notes, "Changed look assertions" (T019) | Not a move to make a check pass: the sizes are the ones `contracts/theme-v3-ui.md` §6 names, recorded under FR-017. P21's last sentence holds |
| 230 layout differences accepted against SC-002's 0 px | `evidence/layout/coordinator-decision.md` | A recorded decision with reasons, which P21 allows ("fixed or recorded as a decision"). Feature scope, decided under DLG-001 |
| One commit per task not kept (`git commit` refused in a round; snapshot job commits) | notes "Not done, and why"; pr-review "Worth fixing" | AGENTS.md process rule and the run harness, as in F-041 (R-09). Not constitution text |
| Commits after the last secret scan not scanned | pr-review "Worth fixing" | Process at the code gate; Article 8.2 already ties approval to exact versions. Same as F-023 B2 |
| Whole browser run: 94 failures under load, passed alone | notes T031 | Covered by WVR-E2E-01 and DEC-TEST-LOAD-01. Environment, not a rule gap |
| Test first | notes "Failing runs seen before the code" | P10 1.1.1 kept: each task's first failing run is recorded with command and failure. **The rule worked** |

## Decisions every later feature must follow

F-052 makes `design/design-system.md` version 3 the design reference (light slate theme, 12 px
body, 11 px meta role, interface family for titles, navy button), removes the profile's body text
size override, and extends the token-use check to font weights and families. P21 already names
`design/design-system.md` as the reference without a version, so later screens follow version 3
through P21 and P3 (reuse tokens and shared components). P16 already keeps client looks as
profile settings. These are design-reference and contract facts (CR-F052-01, CR-F052-02), not
constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the earlier no-change replannings (F-007 to F-028, F-050).
- Follow-ups for a person, not this file: the phone command palette off the right edge at 390 px
  (older than F-052, an exception to FR-019); the six out-of-date `shell-not-ready-risks-*`
  pictures, if any are still present; OI-F052-01 (baseline change note, G7).
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The "Sources used" table of the
  constitution cites `design/design-system.md` version 2 as the source of P21; that is provenance
  of when P21 was written and stays correct.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/052-theme-version-3-light/spec.md` | As merged (`144e7658`) | `fef2170da7a6` |
| `specs/052-theme-version-3-light/plan.md` | As merged | `da6822c0957f` |
| `specs/052-theme-version-3-light/tasks.md` | As merged | `045842b83c73` |
| `specs/052-theme-version-3-light/analysis.md` | As merged | `d7d79480f05a` |
| `specs/052-theme-version-3-light/implementation-notes.md` | As merged | `e61513cadcfe` |
| `specs/052-theme-version-3-light/review/convergence-feedback-1.md` | As merged | `cc05ea6ddd0b` |
| `specs/052-theme-version-3-light/review/convergence-feedback-2.md` | As merged | `383c2bb1a4b5` |
| `specs/052-theme-version-3-light/review/pr-feedback-1.md` | As merged | `85e281f8ddec` |
| `specs/052-theme-version-3-light/reviews/pr-review.md` | Pass 1, as merged | `4c3395621e7f` |
| `specs/052-theme-version-3-light/evidence/layout/coordinator-decision.md` | As merged | `0f64e58bb595` |
| `governance/packs/constitution/amendment-notes.md` (F-023 `69cd7d77`, F-016 `bd5e26dc`, F-028 `c5b2c440`) | As committed | see git |

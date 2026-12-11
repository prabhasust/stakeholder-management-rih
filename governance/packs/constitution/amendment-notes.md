# Constitution Amendment Notes: F-033 Replanning (Migration, import and knowledge capture)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**).

**For a person to look at first:** follow-up 1 below. Accepting or rejecting AI proposals in a
knowledge session is ticked as built, but nobody can reach it in the started system, and the code
gate does not say so.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- In full: `analysis.md`, `reviews/pr-review.md`, the three `pr-feedback` files,
  `sandbox-handoff.md`, the pictures' `differences.md`, the G5 pack, the G3 to G5 records, DLG-001.
- In part: `implementation-notes.md` (from "T107 full run" to the end, and the reading guide),
  `tasks.md` (headings and open tasks), `change-requests.md` (status lines).
- Not read: `spec.md` and `plan.md`.
- `tasks.md` has no Convergence phase, so there were no convergence gaps to learn from (follow-up 3).

Run in this stage: `check_gate.py` (G0, baseline, F-033 G3 and G5: passed) and
`check_traceability.py` (failed on FS-R2-18 only, Release 2). No test was run; test results below
come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| A part works only when a test wires it by hand, and is not reported | Follow-up 1 | P10 already says this is "reported as a gap, never as done", and the analysis (H5) warned of it. A lapse in applying a rule, not a missing rule |
| People's names written as plain text skipped name screening | Notes, two 11 Dec fixes | The existing leak test found it. The fix sends every name through one screening step. One feature; FR-015 and SYN-SAF-01 already require it |
| That failure was recorded for three rounds as an earlier feature's ("Nothing F-033 wrote contains that name") | Rounds 25 to 27 | It was F-033's. A6 rule 3 already separates Observed from Inferred. One instance |
| A missed budget was kept behind a test marked as expected to fail | Round 25, B2 | P10 and P12 **worked**: the review blocked it, and the budgets were met unchanged |
| New pack items broke other features' tests that fix the whole pack | "Fix: earlier tests" | Recurring (also F-018, F-020, F-024, F-026, F-040). A test-design fault; follow-up 5 |
| Pack version, ports, rule id and section number clashed at the base merge | "Base merge" | Recurring, from features built side by side. Covered by P3 and WVR-SEED-01, as the F-020 and F-037 notes say |
| Build rounds stopped on seed records and refused commands | Stop notes, feedback 1 and 2 | Tooling. Covered by WVR-SEED-01 and DEC-SDDC-PR80-01 |
| Page bugs and sideways scrolling found only in the browser | Round 25 | P10 and P21 **worked**: found and fixed |

## Decisions every later feature must follow

None needs constitution text. The steward-driven steps, one workbook per list and the shared call
guard are F-033's design; a later feature reuses them under P3.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Product owner and architect: name who connects F-033 to F-020.** F-033's AI door was held
     "until F-020 merges" (DEC-F033-01). F-020 has merged, but only tests call
     `bindProposalSource`, so the started system always answers `ai_unavailable` (**Observed**).
     Open as a result: T082 (FR-022, FR-023, FR-055, SC-013, part of FR-025; FS-KCS-02 and
     FS-MIG-05). Also affected: deciding a proposal (FR-024, T085, T086), which is ticked.
  2. **Product owner: engagers cannot export any list.** "Own saved view" matches nothing, because
     F-027's saved views are not mapped to it (DEC-F033-COORD-06). This was chosen as the
     restrictive option. It needs a carrier if FS-MIG-06 is to work for engagers.
  3. **Code gate: items the records do not settle** (**Observed**).
     - Convergence was approved on 10 Dec with 0 of 107 tasks built and never ran on the built
       feature. No G6 record is on file; that note sits inside `G4.yaml`.
     - The last review on file (pass 3) says "Not ready, 4 blocking". Feedback 3 and G5 deal with
       them; no later independent pass is on file. Decide with the same point on F-020, F-037 and F-040.
     - `G4.yaml` names a person as approver with the agent's login. DLG-001 says the agent's
       decisions are recorded as claude-coordinator.
     - The G5 pack still describes 95 of 107 tasks and recommends against passing.
     - T101 and T107 stay unticked because no full green run is on file; G5 accepts targeted re-runs.
  4. **Record-keeping.** No DEC-F033 decision is in `DECISIONS.md`; the security lead's answers
     (CR-F033-02 part E, CR-F033-05) exist only in G5's notes, and all seven change requests read
     "Proposed". No cost decision on 107 tasks against an estimate of 40 was found (P14). Picture
     differences D1 to D5 are recorded but await the product owner's answer (P21).
  5. **PROPOSAL, pack owner:** tests that fix every earlier pack item should check only their own
     feature's items. Repeated from F-020; now a recurring cost in six features. If no one takes
     this on and it recurs, the next replanning should weigh a rule, as F-041 did for P10.
  6. **Housekeeping, from G5:** plan documents still say ports 3449 and 3450 and RS-25 (now 3453,
     3454 and RS-29); OneNote page storing has no label pacing; CAP-02 and CAP-12 pictures fail on
     the base. The permission-register entries OI-01 and the locations OI-03 are due before any
     sandbox run.
- Still open from earlier rounds: F-020's follow-ups 1 to 6 (git `0eb6902d2`; the first needs the
  security lead), F-040's 1 to 6 (git `ca60989339`), F-037's 1 to 7 (git `d7ca45821e`), F-027's
  1 to 7 (git `57643318d2`; the first needs the security lead), F-024's 1 to 5 (git `f184cbd117`),
  and Part C rule 6 saying the roadmap "is not present in this checkout" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/033-migration-import-and-knowledge/tasks.md` | As merged (`b874ba765`) | `7de0920bc8ad` |
| `specs/033-migration-import-and-knowledge/analysis.md` | As merged | `0f20fb1fb661` |
| `specs/033-migration-import-and-knowledge/implementation-notes.md` | As merged | `02347f8ad6ab` |
| `specs/033-migration-import-and-knowledge/reviews/pr-review.md` | Pass 3, as merged | `045d06b98dcf` |
| `specs/033-migration-import-and-knowledge/review/pr-feedback-1.md`, `-2.md`, `-3.md` | As merged | `e2155c90f894`, `31dcac8f6742`, `b4d7e121f975` |
| `specs/033-migration-import-and-knowledge/sandbox-handoff.md` | As merged | `682eb7402e40` |
| `specs/033-migration-import-and-knowledge/evidence/pictures/differences.md`, `architecture/change-requests.md` | As merged | not hashed |
| `governance/approvals/033-migration-import-and-knowledge/G3.yaml` | 2026-12-11 | `a748026dab80` |
| `governance/approvals/033-migration-import-and-knowledge/G4.yaml` | 2026-12-10 | `87dc1c4cd64e` |
| `governance/approvals/033-migration-import-and-knowledge/G5.yaml` | 2026-12-11 | `b80de10984db` |
| `governance/packs/F-033/G5-pack.md` | As merged | `88b4f6a34066` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `governance/decisions/DECISIONS.md` | As merged | `9cae46f503cd` |
| `services/bff/src/knowledge/proposal-source.ts`, `knowledge-doors.ts` | As merged | see git `b874ba765` |

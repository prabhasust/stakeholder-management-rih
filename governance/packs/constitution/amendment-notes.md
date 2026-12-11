# Constitution Amendment Notes: F-040 Replanning (Azure integration services connector)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-ups 1 and 2 below. Other features' contracts changed with
no change request on file, and the code gate again replaced the product owner's approval notes.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `implementation-notes.md`, `analysis.md` and `reviews/pr-review.md` in full; `tasks.md` in part,
  with Phases 11 and 12: Convergence (T046 to T050).
- `review/`: spec feedback 2, plan feedback 2, tasks feedback 1. The F-040 change requests.
- The G3, G4 and G5 records, with the earlier G3 and G4 in git; the G6 pack (first 90 lines);
  DLG-001; WVR-SEED-01.
- `spec.md` was not read, and `plan.md` only for its decision table.

Run in this stage: `check_gate.py` (G0, baseline, F-040 G4 and G5: passed; G3 of F-004, F-006,
F-008, F-009 and F-048: failed, follow-up 1) and `check_traceability.py` (failed, follow-up 6).
No test was run; test results below come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Mock parts written before their tests | T046 | P10 **worked**: reported as a gap, then closed with 16 mutations, each seen to fail |
| Only one test read the answer key | T048 | The 1.6.0 rule in P10 **worked**: convergence found the gap, and 43 cases now compare with the key. First feature checked since the rule; too early to change it |
| `health()` skipped the request limit and the request id | T047 | One feature; convergence caught it |
| Old wording left in documents | T049, T050 | Housekeeping |
| The plan borrowed the directory connector's identity | Plan feedback, B1 | P6 and the review **worked**: CON-22 has its own identity |
| Message seed built on unanswered ring-fence questions | Spec and plan feedback (OI-04, OI-05) | P7 **worked**: the connector sends nothing until `general` is recorded in the catalogue |
| Raising the pack version needs edits to F-006's and F-009's contracts | "Round 2 stop" | Recurring (F-026, F-040). P3 already asks for a change request; a design fault in those contracts (follow-up 1) |
| Mock port, pack version, review ids, section numbers and seed rule id clashed at the base merges | "Base merge 11 Dec" | Recurring, from features built side by side. Covered by P3 and WVR-SEED-01, as F-037's notes say |
| The code review is older than the last code commits | Follow-up 4 | Recurring. Article 6 already asks for an independent review; a driver check would help, more wording would not |
| Tests fail at the 5 s limit under load | G5 record | Recurring; a test-settings matter, with its owner in G5 |

## Decisions every later feature must follow

None needs constitution text. The separate identity for CON-22 (ADR-F040-04) applies P6. The
caller-held duplicate list and the retry rule (DEC-F040-03, DEC-F040-11) concern this connector;
a later feature that publishes or receives messages reads its port contract (P3, P5).

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Tech lead: other features' contracts.**
     - The pack version is a fixed value in three contracts of F-006 and F-009. Round 2 stopped
       and asked for a change request. The code gate then moved them to 2.22.0, but F-040's change
       requests do not name them, and G5 does not mention it (**Observed**).
     - G3 is stale for F-004, F-006, F-008, F-009 and F-048 (**Observed**). F-040 is only one
       cause. CR-F040-01 and -02 left re-approval or acceptance to G5; G5 mentions neither.
     - **PROPOSAL:** let the three contracts accept any version number, with the existing test
       that all seeds match `config/pack.json` as the check. Raises then touch no other feature.
  2. **Product owner: approval records replaced at the code gate**, as in F-037's follow-1. For
     F-040 this removed the product owner's G3 and G4 notes; git `0458819ca5` (G3) and
     `d189e383e4` (G4) hold them. Treat as still in force:
     - DEC-F040-05 (permissions) is approved, and OI-03 (region) and OI-06 (limits) recorded,
       before any sandbox run;
     - both the catalogue entry for `general` and `SYS020_APPROVED_DATA_CLASSES` change, with
       review, before anything is sent;
     - the 5 contract lint errors stay exceptions until a person decides the rule for vendor
       contracts.
  3. **Wrong port in documents.** The messaging mock is on 3451. `quickstart.md`, `uat.md`,
     `data-model.md`, `plan.md`, `research.md` and the OpenAPI contract still say 3448, which is
     now F-041's SaaS mock. UAT-040-01 would open the wrong mock, so fix that one first.
  4. **Code review after the merge.** The only pass on file is from 10 Dec, before both base
     merges of 11 Dec. Decide with F-037's follow-up 3.
  5. **Open boxes.** G5 says T042 and T043 are done in substance, so `tasks.md` and the notes
     still read as unfinished. T050 is not done.
  6. **Traceability fails** for FS-NOT-02 to FS-NOT-05, which no test names (**Observed**). The
     notes give reasons, but the check is red on merged work.
- Still open from earlier rounds: F-037's follow-ups 1 to 7 (git `d7ca45821e`), F-027's 1 to 7
  (git `57643318d2`; the first needs the security lead), F-024's 1 to 5 (git `f184cbd117`), and
  Part C rule 6 saying the roadmap "is not present in this checkout" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/040-azure-integration-services-connector/tasks.md` | As merged (`b43552c8c9`) | `ff5bca965d7e` |
| `specs/040-azure-integration-services-connector/analysis.md` | As merged | `89c00ae273f0` |
| `specs/040-azure-integration-services-connector/implementation-notes.md` | As merged | `1e4c5c40c0ae` |
| `specs/040-azure-integration-services-connector/reviews/pr-review.md` | Pass 1, as merged | `e07e2902bb41` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-2.md` | As merged | `aa011615131b` |
| `specs/040-azure-integration-services-connector/review/plan-feedback-2.md` | As merged | `ac8fc5623775` |
| `specs/040-azure-integration-services-connector/review/tasks-feedback-1.md` | As merged | `542e8ae40d9f` |
| `specs/040-azure-integration-services-connector/architecture/change-requests.md` | As merged | not hashed |
| `governance/approvals/040-azure-integration-services-connector/G3.yaml` | 2026-12-11; earlier at `0458819ca5` | `bbfa32e0518c` |
| `governance/approvals/040-azure-integration-services-connector/G4.yaml` | 2026-12-11; earlier at `d189e383e4` | `7fecdc768332` |
| `governance/approvals/040-azure-integration-services-connector/G5.yaml` | 2026-12-11 | `a8b0430a7f39` |
| `governance/packs/040-azure-integration-services-connector/G6-pack.md` | As merged | `016933b64d07` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `governance/decisions/WVR-SEED-01-version-only-seed-records.md` | Approved 2026-12-11 | not hashed |
| `tools/sdd_governed.py`, `scripts/local-system/`, `connectors/azure-integration/settings.ts` | As merged | see git `b43552c8c9` |

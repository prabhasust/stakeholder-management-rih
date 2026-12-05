# Constitution Amendment Notes: F-013 Replanning (Record screens framework)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## What makes F-013 different from F-009

F-013 is the first feature planned under 1.4.0. Its plan's Constitution Check cites 1.4.0
(`plan.md` line 68 and Sources used, **Observed**). It applied the P3 reuse rule: it names what
it reused, what it defines for the first time, and CR-F013-01/02 on other features' artifacts.
It also applied the P10 served-when-started rule: every door is served by the started system,
reached through the helper and run by the probe, and GAP-F013-01 is reported as a gap. So F-013
tests the 1.4.0 rules in use, not only on paper.

## Evidence reviewed

- `tasks.md` Phase 11: Convergence (T038 to T040).
- `review/convergence-feedback-1.md`, `review/pr-feedback-1.md` (blocking B1 to B9) and
  `reviews/pr-review.md` pass 2 (1 blocking: the e2e suite was not run).
- `implementation-notes.md`: the plan's Constitution Check, the PR feedback 1 round, and "For a
  person".

## Lessons looked at and not amended

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Edits to other features' files were made without a change request: F-002's `retry.ts` (`>` to `>=`), and eight edits to F-004, F-010, F-043 and F-009 files | Convergence T038 and T040; PR review B1 and B9 | P3 1.4.0 ("a change to the existing one goes through a change request on the owning feature's artifact") and Article 8 rule 2 already require this. The tasks.md rule said so too. Convergence found the edits, and the owners decided on each one (CR-F013-04, decision 9). The rules held and the check found the gap. This is a builder lapse, not a missing rule |
| A test of another feature was weakened: the `waitFor` timeout in F-010's `use-shell-session` test was widened to get a pass | PR feedback 1 decision 9; T040 | P10 already says "do not weaken or remove a test to get a pass". The person withdrew the change and the cause was fixed. Together with F-009's `BACKEND_400_NOT_DECLARED`, this is the second case. Both were caught by review under the existing wording, so the gap is in the controls, not the text. **PROPOSAL:** add an E06 or CI check that flags edits to test files owned by another feature |
| The probe did not run the record doors against the started system | PR review B8 | This is exactly what P10 1.4.0 requires ("a door that returns records is also run by the access probe"). The plan committed to it and the review held the build to it. The rule worked. F-013 now builds the control the W1 and F-009 rounds proposed: one system definition (`scripts/local-system/system-definition.ts`) and a probe that reports `recordDoors=not-tested` and exits 1. Later features reuse these under P3, so no new wording is needed |
| Lookup and choice filter values reached the record store unchecked, which allowed injection | PR review B3 | One instance. The fix is a shared mapping rule (`acceptsValue`/`literalOf` in `connectors/record-store/mapping.ts`) that later doors reuse under P3. Input handling belongs in the security standard, not the constitution (P6 and the standards library). **PROPOSAL:** the security lead considers adding an "input values reach a store only through the shared mapping" line to the services or security standard |
| Opinion fields could be asked for through the search door | PR review B4; CR-F013-05 | P7 ("search") and P8 (opinion about a person) already cover this. The fix reads the canonical model, so it adds no second list |
| The answer key had no masked field, so the masking tests could not fail | PR review B7 | P10 ("a test never seen to fail does not meet this principle") already covers this. One instance, and a `checkKey` rule now guards it |
| The e2e suite was not run (ports 3000 and 5173 in use) | PR review pass 2 blocking | A6 rule 2 and P10 already require a check that did not run to be reported as `not run`, and it was. This is an environment issue for a person, not a rule gap |
| Cross-feature decisions (CR-F013-01 to 06) | `change-requests.md` | The P3 1.4.0 change-request route was used and worked as written |

## Decisions every later feature must follow

F-013 creates shared modules: the system definition, the record-door conventions
(`contracts/record-door-conventions.md`), `record-door-problems.ts` and the shared screen
components. P3 1.4.0 already requires later plans to reuse them and to name them in their
Constitution Check. These are feature artifacts, not principles, so no constitution text is needed.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009 and F-010 replannings.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/013-record-screens-framework/plan.md` | As merged (`2a8d9e9`) | `9b1632e95216` |
| `specs/013-record-screens-framework/tasks.md` | As merged | `9f927dd0eea1` |
| `specs/013-record-screens-framework/implementation-notes.md` | As merged | `991dc533e10f` |
| `specs/013-record-screens-framework/change-requests.md` | As merged | `870a599809f4` |
| `specs/013-record-screens-framework/review/convergence-feedback-1.md` | As merged | `2e2581a04df2` |
| `specs/013-record-screens-framework/review/pr-feedback-1.md` | As merged | `dc98da098b97` |
| `specs/013-record-screens-framework/reviews/pr-review.md` | Pass 2, as merged | `33d935d03df2` |

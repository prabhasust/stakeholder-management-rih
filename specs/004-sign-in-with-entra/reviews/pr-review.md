# Independent review: pr gate

Pass: 4

Blocking findings: 0

Gates before this one: G4 checked with `check_gate.py --no-chain`; it passed (WVR-001 waiver noted). I relied on that record. G3 reports STALE for `data-model.md`, `plan.md`, `quickstart.md`, `research.md` and `contracts/identity-seed.schema.json`. These are the expected stale approvals for plan documents the run updated (see "Stale approvals"). I did not run G5.

## Stale approvals to list first
- G3 STALE: `data-model.md`, `plan.md`, `quickstart.md`, `research.md` (edited in pr feedback #3 to match the build, as the feedback asked) and `contracts/identity-seed.schema.json` (changed in pr feedback #2). A person re-approves them at this gate.
- G4: passes. `tasks.md` differs from the approved version only in checkbox lines (Observed: `git diff HEAD --stat` shows 26 lines changed in and out, which is the 26 ticks).
- The run also touched F-048's pack schema (G3 of F-048). The G5 pack lists it for its owner.

## Earlier findings (pass 3) and pr feedback #3
| # | Finding | Status |
|---|---|---|
| Feedback 1 | Reword the header of `mocks/shared/seed-review-check.ts` | **Fixed.** Lines 1-5 now say a person writes the record, the check refuses the seed without it, and it runs wherever a generated seed is loaded. |
| Feedback 2 | Bring plan documents into line, or record in the notes | **Fixed.** The notes (pr feedback #3, item 2) state each document edited and that the notes are the record for T105, T119 and T120. |
| Feedback 3 | `nameScreening` status | **Handled by explanation, not a change.** The seed still reads `not_screened`. The notes (item 3) say why and put the choice to the reviewer. See the table for approvers. |
| T125 | Run generate, confirm `approved`, run tests | **Fixed.** Done and verified below. `tasks.md` has no unticked task. |
| Pass 3 worth-fixing items (foundation-scan narrowing, no dependency-cruiser rule for `@azure/msal-*`, identity-mock contract gap, `start:local` untested, red runs for T037-T044, T105-T112, T140, T141) | Not changed in this round. They were disclosed and are for the approver. None is new or blocking. |

## Blocking
None.

## Worth fixing
- `start:local` on the real seed (no `--identity-seed`) was not run; the notes and pack say so. The three real-seed test files load the seed through the same review check, so the risk is small. A person should run it once before relying on it.
- Tests-first for T037-T044, T105-T112, T140 and T141: no red run recorded for some of them (carried over from pass 3).
- `generation-log.json` keeps the superseded `GEN-001` entry with `outcome: pending`. This is harmless (the loader looks up the seed's own id) and is explained in the notes.
- Plan documents and `tasks.md` text still differ for T105, T119 and T120 (job title scope, fault fixtures in `records`, pack 2.1.0 not 1.1.0). `tasks.md` may change only by ticks, so the notes are the record. This is accepted by the feedback's own alternative.

## Checked and found sound
- **Observed this session:** `npm run build` (foundation: all placeholders build-accepted), `npm run lint` and `npm run type-check` exited cleanly. `npm test`: 187 files passed, 872 tests passed, 0 failed, 0 skipped. In pass 3 there were 7 skipped; they now run on the real seed. `check_traceability.py` passed: no requirement without a test, and no task without trace IDs.
- **Observed:** `npm run generate` repeated. It reported `Generated srih-local-pack 2.1.0: 40 government people, 12 Evoenergy accounts, 150 interactions`. `data/synthetic/seeds/sys-001.json` kept the same file hash before and after (`dc911df4c0…`). `generation-log.json` shows `GEN-002` `review.outcome: "approved"` with `recordSha256` `9fb3fbe5…`, and the record file `directory-review-GEN-002.yaml` exists. The seed hash in the log equals the one the notes cite (`4811379b…`).
- **Not run by me:** `npm run test:e2e` (pack and notes report 22 of 22, on the e2e seed), gitleaks, `start:local`, and the residency and graph-scope checks this pass. I ran them in pass 3 and nothing under their scope changed in this round (only comments and plan documents).
- **Output counted against the specification (pass 3, seed hash now confirmed unchanged by the generate run above):** `sys-001.json` holds 70 `user` items (45 Evo-Sim and 25 Gov-Sim), 12 groups, 97 memberships, 1 access plant and 2 fault fixtures. This matches FR-024, FR-025 and SYN 5.3.
- **Fail-closed review control:** `seed-review-check.ts` refuses on five conditions. The tests for it ran this pass and passed.
- **Human-owned files:** the pr-feedback-3 change touched only a code comment in `mocks/`, plan documents and notes. I found no edit to `AGENTS.md`, `CLAUDE.md` or `.github/` by the run. I did not run the double-diff rule on `governance/` because the base branch variables are not readable from this session; this is the same limit as pass 3.
- No real data, secret or `live` connector seen in what I read.

## Assumed defaults for the approver
| Default | Where | Why it is acceptable |
|---|---|---|
| `nameScreening.status` stays `not_screened` | notes, pr feedback #3 item 3 | It is the cautious value, and the seed is already barred from a client showcase. Changing it would change the seed hash and void the approved review record. The approver chooses: accept as built, or ask for a name screen, then `test_list_only`, then `GEN-003` and a new record. |
| Fault fixtures inside `records`; no separate `faults.yaml` | notes | Follows pr-feedback-2. |
| Personas are viewers on every directory item; the user is dropped from P-02 | notes | Required by F-048's access-plant test. |
| `seedSha256` added to the log | notes | Lets a build tell a repeat from a change. No scope added. |
| Gov-Sim job titles come from F-048's cast plan | G5 pack 4.3 | No baseline table names one. |
| H6 (SYS-001 residency in the catalogue) still undecided | notes | The known limit (DG-10) stands, and the approver owns it. |

## Verdict
Ready for human decision: 0 blocking. All 141 tasks are ticked, and the pass-3 gap of 7 skipped tests is closed.

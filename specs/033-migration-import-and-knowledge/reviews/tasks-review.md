# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed: `tasks.md` (107 tasks) as changed since pass 1 (`git diff` of `tasks.md` read in full), against `review/tasks-feedback-1.md`, the pass 1 review, E05 and the tasks items of `prompts/author-self-check.md`. I did not re-run the gate check or `check_traceability`; I relied on the pass 1 record (**Observed** there: G3 passed).

## Earlier findings

| Pass 1 finding | State |
|---|---|
| Blocking 1: CR authority claim (`tasks.md:18`) | **Fixed.** The line now names which CRs the coordinator G3 approval under DLG-001 decides, says CR-F033-02 part E is built as the most restrictive interim and goes to the security lead at the code gate, lists CR-F033-05 for the same lead, and says the CR and ADR files stay Proposed. This is what the coordinator's feedback asked for. The T063 half is only partly fixed; see Worth fixing 1. |
| Blocking 2: F-020 dependency | **Fixed.** "Decision at G4" (`tasks.md:31`) states build now, AI part held, merge only after F-020, wire the AI part afterwards. It names T082, the `ProposalSource` binding from T085, and the AI wording of T066 and T083 as waiting. |
| Q5 "final" | **Fixed at line 30**, not at T002 (Worth fixing 2). |
| Task count against cost model | **Fixed.** `tasks.md:32` makes it an open item for the product owner. |
| Proposal decision path (T086, T106) | **Not fixed**, and not in the coordinator's list (Worth fixing 3). |
| Stale-approval list lacks `notes-workbooks-ports.md` | **Fixed** (`tasks.md:20`). |
| T017 and T019 content types 17 to 20 | **Fixed.** |
| T035 empty-file case and T036 two duplicate kinds | **Fixed.** |
| T104 managed-identity retrieval | **Fixed.** |
| T032, T039, T062 one after another | **Fixed** in the Phase 4 dependency line. See Worth fixing 4. |
| T097 and T095 pass first time; plan pilot counts | Accepted as before. |

I found nothing in the changed text that breaks a requirement, weakens a control or adds scope.

## Blocking
- None.

## Worth fixing
1. `tasks.md:21` against T063 (`tasks.md:252`): the "Approved contracts" rule makes any change to an approved contract a stop. T063 edits F-018's `specs/018-capture/contracts/capture-bff.openapi.yaml`. The coordinator now decides CR-F033-03, but line 21 has no exception for it. An implementer following the text stops at T063. Fix: add "except T063, under CR-F033-03" to line 21, or note in T063 that the stop rule does not apply.
2. `tasks.md:100` (T002): still says "Q5 option A final". Line 30 now says it is not yet recorded. Fix: reword to "option A, interim, owner to confirm at the code gate". The same applies to any "final" in T106.
3. Proposal decision path (T085, T086, T106; analysis H5): while the `ProposalSource` seam is unbound, `decideSessionProposal` is not reached from the start path. Plan P10 says to report this. Fix: one sentence in T086 and T106, and a line in the pack.
4. `tasks.md:451`: Phase 7 is said to "not depend on Phases 5 or 6", which sits badly with the new rule that T062 follows T039 (Phase 5). Fix: say that T062 waits for T039 only.
5. `analysis.md` still lists H1 to H5 as open. They are now decided or accepted in `tasks.md`. Re-run or annotate at the next analysis, so the pack does not show stale findings.

## Checked and found sound
- Tests come before code in each phase, and each requirement has a test task before its build task. The changes added no task and removed none.
- The added test cases assert behaviour: T035 empty file gives 400 naming `file` and no batch; T036 covers a duplicate of a hub record and a duplicate inside one batch against the answer key with a case count above 0; T017 and T019 check content types 17 to 20.
- Access rules still have grant and refusal tests. Both connectors keep contract, five-fault, class-filter and request-id tests. Synthetic data only. Sandbox-only items go to a person in T091 and T104.
- No task writes a human-owned file. Q5 option A is the most restrictive. The AI parts stay held and a skipped suite is never counted as passing.
- The change only touches `tasks.md`, as the coordinator's feedback required. No CR or ADR file was edited.

## Assumed defaults for the approver

| Default | Where | Effect |
|---|---|---|
| A-T1 `health()` stubs until T092 and T093 | `tasks.md:27` | Tests fail first against the stubs |
| A-T2 `writeListTable` stub refuses `unavailable` | `tasks.md:28` | Replaced by T072 |
| A-T3 every door answers 501 until built; T095 fails on any 501 | `tasks.md:29` | No door counted built early |
| Q5 option A (general and general-personal only) | `tasks.md:30` | Owner records it at the code gate |
| Build now, AI part held, merge after F-020 | `tasks.md:31` | Approving G4 confirms it |
| 107 tasks against the cost model's 40 | `tasks.md:32` | Cost owner decides; open item |

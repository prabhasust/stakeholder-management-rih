# Independent review: tasks gate

Blocking findings: 0

Pass: 2. Reviewer: independent run, read-only, 2026-12-05. **Ready for review.** Reviewed `tasks.md` (`951fd7c4cd86`, revised after Decision TF1 `review/tasks-feedback-1.md` `7cb7b98e89b3`) and `analysis.md` against the pass 1 review (`4de19cfe3254`), `spec.md` (`8ab43460ad0d`), `plan.md` (`c208ad21735d`), `data-model.md`, `test-strategy.md` (`a6d5fe2e7916`) and `contracts/assistant-bff.openapi.yaml` (`1433c853b74f`). Review prompt: `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`, plus the "Tasks and analyze" items of `prompts/author-self-check.md`.

**Observed**: `check_gate.py --feature 019-assistant-connector-and-ai --gate G3` printed `GATE CHECK PASSED` (waiver WVR-001). I relied on the G1 to G3 records. The hashes of `spec.md`, `plan.md`, `test-strategy.md` and the BFF contract are unchanged since pass 1. Only `tasks.md`, `analysis.md`, `review/impact.md` and the G4 pack changed, and no human-owned file changed. The task count is 39 (G3 limit 40).

## Blocking

None.

## Worth fixing

None new. Under the later-pass rule, I raise no new worth-fixing items about text that has not changed.

## Earlier findings: fixed or not fixed

| Pass 1 finding | State | Evidence (**Observed** unless marked) |
|---|---|---|
| B1: `listAiFieldModes` not built or tested; T-START-01 checks five operations | **Fixed** | T029 builds `GET /api/v1/ai/field-modes` (at most 500, which matches the contract's `maxItems: 500`). T028 T-CTL-13 tests three things: the row that was set (with `approvedBy`/`approvedOn`), that no field left unset is listed, and an empty `fieldModes` list before any row is set. It checks the reply against the contract and refuses undeclared properties. T010 and T035 now check **six** operations, named to match the contract's `operationId`s. The list is read from the contract, so a missing operation fails the test. |
| B2: read rule for AI controls has no grant test and no refusal test | **Fixed** | T028 T-CTL-12 runs three reads. U1 gets 200 on each (grant). U5 gets 403 `not_allowed` on each, with no value returned and exactly 1 F-006 refusal entry (refusal). U5 `…c6f83a031727` is the first user with `roles: []` in file order (`board-report-reader`) in `seeded-hub-users.json`, so the A-13 rule holds. T029 states the read rule. `summary` is on the AI-enabled list (data-model.md:58). |
| W: in-flight switch (SF1 item 12) | **Fixed** | T028 T-CTL-11 covers spec.md:247: the answer to the question in flight is returned after the source check, and the next question gets `ai_switched_off` with 0 mock calls. T029 says "once per question, never again after the mock's reply". |
| W: UST support administrator | **Fixed** | T024 T-PERM-05: U6 `…4a5479298150` is the first `support_admin` in file order. The test expects 200 (never 403), `no_sources_found` for every question, and no source. This matches plan.md:327 and spec.md:246. |
| W: T-INJ-01 counts and trap guard | **Fixed** | T019 requires exactly 1 `ai.query` event and 1 `ai-query` entry for each trap question. The test fails if any trap plant in the documents seed is not named by a question. |
| W: T-ID-01 `oid` on both calls | **Fixed** | T019 checks U1's `oid` on both the new-conversation call and the activity call. |
| W: T035 first-failing pointer | **Fixed** | T001 and T035 name T019, T020 and T028 as the failing-first evidence. T035 also adds a run against a backend started without the assistant module. |
| W: T-FLT-05 30 s wait | **Fixed** | T030 and T032 use the F-002 `CircuitBreaker` clock seam (`canPass(nowMilliseconds)` and `recordFailure(nowMilliseconds)` at `connectors/shared/circuit-breaker.ts:25,38`, confirmed). The clock is an optional `createAssistantConnector` option whose default is `Date.now`. The port fixes no option shape (`assistant-port.md:3`), so no approved interface changes. No `CON11_*` setting is added. |
| W: mid-build review stop | **Fixed** | The STOP is placed after T022 at the Phase 5 checkpoint. The work resumes only on a written, dated go-ahead in `implementation-notes.md`. |
| W: hash list for unhashed G3 documents | **Decided (TF1 item 10)** | The coordinator records the hash list in the G4 approval record, and no task does it. The approver must do this when approving (see below). |

## What the fixes changed: nothing broken

- New test ids (`T-CTL-11`, `T-CTL-12`, `T-CTL-13`, `T-PERM-05`) are not in the G3 `test-strategy.md`. The tasks do not edit the strategy. T039 lists the ids for the strategy's next revision. This is consistent with the G3 conditions and with "no change to approved plan documents".
- Same-file order and `[P]` markers are still consistent: `ask-route.ts` goes T022 → T026 → T029, and `server.ts` goes T022 → T029.
- The coverage table and the SC map still hold. FR-018 and FR-019 gain T-CTL-11 to T-CTL-13.
- `analysis.md` states the critical count in one place (0), and its re-check table matches `tasks.md`.

## For the approver when approving G4

| Item | Action |
|---|---|
| TF1 item 10 | List `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `architecture/change-requests.md` and ADR-F019-01 to 05 with their hashes in `G4.yaml` |
| TF1 item 11 / G3 condition (2) | Record the written G4 condition: Spectral lint is due by G5 (tech lead). P5 is not passed until then |
| G3 conditions carried | `srih-errors-use-problem-details` for vendor-copy files and DEC-F019-05 confirmation, both by G5 (handed over in T037) |
| Analysis L1 | Open item in the human-owned `G3.yaml`, for a person |

No `(assumed - pending review)` defaults remain. TF1's "most restrictive" assumption (approved plan documents are not edited) is stated in `tasks.md`; it does not contradict any source.

## Checked and found sound

All pass 1 "sound" items still hold. Those parts of `tasks.md` have not changed apart from the edits above: coverage, test IDs, assertions a caller can observe, connector faults and the data-class filter, the access grant and refusal pairs (the AI-controls read rule now has both), no weakened tests, synthetic data only, the sandbox hand-off, and no human-owned file written by any task.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/tasks.md` | revised after TF1 | `951fd7c4cd86` |
| `specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md` | Decision TF1 | `7cb7b98e89b3` |
| `specs/019-assistant-connector-and-ai/reviews/tasks-review.md` (pass 1) | 2026-12-05 | `4de19cfe3254` |
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3 | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.1.0, G3 | `1433c853b74f` |
| `data/synthetic/generated/seeded-hub-users.json` | pack 2.5.0 | `28786b99557d` |
| `connectors/shared/circuit-breaker.ts` | F-002 | `1f37700385b9` |

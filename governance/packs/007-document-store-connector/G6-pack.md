**Ready for review.** PR feedback 1 has been applied. Every blocking item (1 to 4) was built test first, and each test was seen failing before the fix. Item 5 (Spectral) is moved to G7 as the product owner decided. All the small items are done except T100: its test line is met, but no cause was found, so a person decides whether to close it.

# G6 pack — 007-document-store-connector — prepared by agent for human review

Stage: code gate (pr), PR feedback 1 applied on 2026-12-03 on the worktree `sdd/F-007` at `bd66299` plus the uncommitted files below. Simulated mode only. Nothing is committed (the coordinator commits). The agent prepared this pack and approves nothing.

## 1. What you are approving

Every item of `review/pr-feedback-1.md`, item by item, with its first failing run: `implementation-notes.md` §9. Impact on other artifacts and features: `review/impact.md` (top section).

| File | SHA-256 (12) | Change |
|---|---|---|
| `connectors/document-store/move-across-scopes.ts` | `c1fc022281ce` | Item 1c: a 404 after this call's own DELETE means "removed"; a confirming read when the budget ends after a DELETE. Item 1d: look for the staged copy before repeating a copy |
| `connectors/document-store/move-repeat.ts` | `e700aee137bb` | `MoveBudget.onRepeat` (the real `retryCount`) |
| `connectors/document-store/extra-fields.ts` | `955fd4b89960` | New. Item 2: the data-class filter plus the `ListItemFields` fit (name, type, 255 characters, 20 fields) |
| `connectors/document-store/document-store-connector.ts` | `a1239fd3e6a1` | Item 2: `applyLabels` still called when the fields update fails. The real `retryCount`; line-85 formatting |
| `connectors/document-store/quick-xor-hash.ts` | `1095650e5263` | Header corrected |
| `mocks/document-store/faults.ts`, `server.ts`, `store.ts`, `audit-events.ts`, `SPEC.md` | `527c59a77eba`, `86f30715c50d`, `765cac82b48d`, `07026de41895`, `eee0c400295b` | Item 1a: the `lateReply` run setting. `slow` still applies a write after the caller leaves. T099: new files shared with the linked SYS-010 run |
| `mocks/sys-010-audit-labels/state.ts`, `audit-recorder.ts` | `fd58ba946aa4`, `8cf979181b99` | T099: run-created documents can be labelled (additive; F-008's contract unchanged) |
| `mocks/ring-fence-probe/document-door-run.ts`, `probe.ts` | `769dea072002`, `b5cf2c27f3de` | Item 4 (T098): `npm run probe` runs the four document doors |
| `services/bff/src/documents/documents-gateway.ts` | `887636439bc2` | Item 1e: event and alert sent separately, each failure logged, the journal always returned |
| Tests: `document-store-move-late-reply.test.ts` (new), `unit/document-store-move-remove-late.test.ts` (new), `documents-gateway-move.test.ts`, `document-store-data-class.test.ts`, `document-store-faults.test.ts`, `document-store-audit.test.ts`, `security/document-store-ring-fence-probe.test.ts` | see Sources | Items 1 to 4, `retryCount`, T099 |
| `specs/007-document-store-connector/implementation-notes.md` | `344878c5b2f3` | Status line, §4, §4a T080, §4d, §4g, §7 (RD-03/RD-04 reasons), §8, new §9 (with the continuation run) |
| `specs/007-document-store-connector/tasks.md` | `610b6a5f47ed` | T096 to T099 ticked; nothing else |
| `specs/007-document-store-connector/review/impact.md` | `5330cbdaab44` | PR feedback 1 section |
| This pack | — | Rewritten |

**Gate state:** not re-run (`prompts/apply-feedback.md`: stale approvals are expected). G3 STALE for `plan.md` and the 1.1.0 contract, as in the previous pack; a person re-approves them at this gate. No plan document was edited in this round. The ones now behind the code are listed in `review/impact.md`: `mock-specification.md`, `test-strategy.md` and `connector-specification.md`.

## 2. Summary in five lines

1. Cross-scope move: a DELETE or copy that timed out but was applied now ends `moved` or held (`held_unreachable`), never a bare `bad_data`. A new mock fault, `lateReply`, proves it.
2. Store: a field that does not fit `ListItemFields` is dropped and named before any call. A failed fields update no longer leaves a file unlabelled.
3. `npm run probe` runs the four document doors for one user per placeholder scope: `documentDoors=pass`. A test-only leak makes the probe run fail.
4. The gateway always returns the held move's journal, even when its event or its alert fails. `retryCount` is the real count. The SYS-010 label events are checked end to end.
5. Full suite (**Observed**): the continuation run made five more full runs. Four had 0 failed of 3,608 tests. One had 5 load time-outs in F-006's hosting-template tests, which passed when run alone. T-SET-03 has passed in all 16 full runs. Its cause is still not found, so T100 stays open.

## 3. Trace coverage

| Item | Requirement | Status (simulated, **Observed**) |
|---|---|---|
| 1a to 1e | FR-006, FR-010, FR-034 (event), Story 6 s2 | Met. Tests in `document-store-move-late-reply`, `document-store-move-remove-late`, `documents-gateway-move` and T-FLT-02 |
| 2 (T097) | FR-035, FR-010, FR-016, SC-013 | Met. T-DCF-02, 4 cases |
| 3 (T096) | FR-016, P10 | Met. The T-DCF-01 case failed with the drop removed |
| 4 (T098) | FR-019, US7-s12, NFR-RF-04 | Met. Two probe CLI cases; `npm run probe` shows `documentDoors=pass` |
| T099 | FR-034, FS-ACC-08 | Met in simulated mode. A move **up** a level only (OQ-F007-LOWER) |
| `retryCount` | NFR-INT-05 diagnostics | Met. Two cases |
| T100 | FR-008, SC-012 | Test line met (5 back-to-back full runs). Cause not found; **left unticked** |

**Traceability** (`check_traceability.py --feature 007 --stage implement`, **Observed**): FAILED only on the six carried IDs (FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-AI-04, NFR-DAT-04). Their carriers are in implementation notes §4f, and the G4 note accepted them. No requirement lacks a task.

**Sandbox-only evidence, still to be run by a person** (`sandbox-handoff.md`): unchanged from the previous pack. Every access, label and audit result here comes from mocks and is early warning only.

## 4. Review results

The reviewer's points are answered in implementation notes §9. Reviewer notes (differences from the feedback's text):
- T098: the document doors have their own report file, because F-043's `ProbeReport` contract allows no added rows.
- T097: when both the fields update and the label fail, the fields failure is returned.
- T-FLT-02: one assertion's meaning changed.
- `lateReply` is missing from `mock-specification.md`.
- A secret-scan-safe test value.

No independent E-review was run by the agent.

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| **OQ-F007-LOWER** (new): a move to a lower level asks for a lower label with no justification, which SYS-010 refuses. Options a, b, c are in notes §8; the recommendation is (b), the caller supplies it | Product owner, with the F-006 and F-008 owners, before the first sandbox run |
| **T100**: accept the evidence (16 of 16 full runs and 6 of 6 alone; no F-007 cause found, notes §9 continuation run) and tick it, or ask for more | Tech lead |
| **Spectral lint**: deadline moved to **G7** with the product CI (H-item) | Tech lead |
| F-010 shell test intermittent ("calls at most once in 60 seconds", failed in run B). Not F-007's; notes §8 | F-010 owner |
| Plan documents behind the code (`review/impact.md`) | Person who re-approves G3 at this gate |
| [Confirm] list item fields permission and columns | Security lead, before the first sandbox run |
| Security scan: no confirmed command (carried to G7) | Tech lead |

## 6. Changes since last review

All the code, mock, test and notes changes listed in §1. No spec, plan, contract or seed changed.

## 7. Agent self-check

- No human-owned file was edited. Nothing was committed or approved. `tasks.md` has only ticks.
- Each new test was seen failing before its fix (notes §9).
- Checks run this session (**Observed**, 2026-12-03, after the last code edit):

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run type-check` | exit 0 |
| `npm test` | Continuation run, five full runs (G to K): G, H, J and K had 3,606 passed, 2 skipped and 0 failed. Run I had 5 failed, all F-006 hosting-template load time-outs, and those files passed alone (20 of 20). The earlier round: run F had 0 failed, and run B had 1 failure (the F-010 shell test) |
| `npm run probe` | `result=incomplete` (F-043's doors `not-tested`, accepted at G4); `documentDoors=pass`; exit 1 because of `incomplete` |
| `check_residency.py` | PASSED (0 region problems, 12 unrecorded locations) |
| `check_graph_scopes.py` | PASSED |
| `check_traceability.py` | FAILED on the six carried IDs only |
| Security scan | **not run** (no command) |
| End-to-end suite, `start:local` | **not run** in this session |

- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve the code gate once a person has:
- decided T100 and OQ-F007-LOWER;
- re-approved the stale plan documents with the impact list in `review/impact.md`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/review/pr-feedback-1.md` | PR feedback 1 | `5279b2c3eb65` |
| `specs/007-document-store-connector/spec.md` | re-approved at G4 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | G3 STALE (expected) | `c8c160772b3f` |
| `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml` | 1.1.0, G3 STALE (expected) | `481394dc3a9d` |
| `specs/007-document-store-connector/tasks.md` | G4 + ticks | `610b6a5f47ed` |
| `specs/007-document-store-connector/implementation-notes.md` | this round | `344878c5b2f3` |
| `.specify/memory/constitution.md` | current | `37cd950b5362` |
| `tests/integration/document-store-audit.test.ts` | this round | `706b92c48cf1` |
| `tests/integration/document-store-data-class.test.ts` | this round | `645fd65cf3ae` |
| `tests/integration/document-store-faults.test.ts` | this round | `d6e2caad6d6d` |
| `tests/integration/documents-gateway-move.test.ts` | this round | `0b82cbf3d331` |
| `tests/integration/document-store-move-late-reply.test.ts` | new | `3df293930485` |
| `tests/unit/document-store-move-remove-late.test.ts` | new | `3c4680e16b15` |
| `tests/security/document-store-ring-fence-probe.test.ts` | this round | `d6726578c2ca` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |

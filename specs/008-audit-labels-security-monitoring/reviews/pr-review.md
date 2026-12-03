# Independent review: pr gate

Pass: 2. Feature F-008. Followed `E06-code-review.prompt.md`, checking the fixes for `review/pr-feedback-1.md` against the pass 1 findings.

Blocking findings: 0

**First item for the approver (stale approvals, expected).** `check_gate.py --gate G4 --feature 008` reports G2 STALE (`spec.md`), G3 STALE (`cost-model.md`, `data-model.md`, `plan.md`, `research.md`, `threat-model.md`, `contracts/audit-labels-mock.openapi.yaml`, `contracts/elevation-api.openapi.yaml`, `contracts/pack-additions.schema.json`) and G4 STALE (`tasks.md`). This is the expected set for this stage. The person re-approves them at this gate. The F-005 `record-store-webapi.openapi.yaml` also changed (1.1.0), and the G6 pack lists what changed and why. I relied on the earlier approval records for G0 to G4.

**Not run.** I could not run `vitest` in this session, because the command needed approval. Test results are **Inferred**, from `implementation-notes.md` and the G6 pack. The coordinator observed 2,821 passing tests, type-check, lint and build clean (`pr-feedback-1.md`). I **Observed** the following by reading the files and grepping.

## Earlier findings
| Pass 1 finding | State |
|---|---|
| Blocking: test-first (P10) undecided | **Fixed.** `implementation-notes.md` ("Test-first (P10): every task with no assertion-level red run") has one table with the evidence kind and disposition of each task. The eight behaviour-critical tasks (T063, T067 to T071, T089, T104) each have a deliberate break, a recorded assertion failure and a restored pass. The rest are marked accepted, as the reviewer decided. |
| Sensitivity of forwarded audit events | **Fixed.** The `general` default is gone, and `classifier` is a required dependency (`audit-forwarding.ts:36`). `record-audit-classifier.ts` reads the record's scope and sensitivity through CON-08. A missing, unreadable or unusable record gives `restricted` plus a detail code, and never `general`. A test file exists (`audit-forwarding-classifier.test.ts`). |
| `hub_admin` vs `hub_administrator` | **Fixed.** No `hub_admin` remains in `packages`, `services`, `connectors`, `mocks`, `data`, `apps` or `tests`. It stays only in review history and the T043 task text. |
| Traceability, 9 requirements | **Accepted by the person** (feedback). The check stays failing and the G6 pack says so. |
| F-005 contract version | **Fixed.** It is 1.1.0 and the pinning tests are updated. |
| Look-then-write | **Fixed.** `x-alternate-key` is on four tables, the adapters read the mock's 412 as "already written", and the required step is in `srih-security-tables.md`. A concurrency test was added. |
| SYS-011 list 503 | **Fixed.** The mock now sends 503, and TS-EVT-05 clears the fault first. |
| BFF maps and idempotency | **Fixed.** Old entries are dropped on each call, and a replay with a different body gets 409. The 409 is declared in the contract. |
| Refusal with no audit event | **Fixed.** `readOne` and `endEarly` write `access.denied` with `door` and `requestId`. The reply stays 404. |
| SIEM address path | **Fixed.** The sample in `threshold-rules.test.ts` has no path. |
| Circular dependency in `run-manager`/`status` | **Accepted**, and it goes to the next replanning. |
| Uncommitted work and the G6 pack's scan line | The commit is for the coordinator to make. The pack now keeps `scan` as **not run**. |

## Blocking
None.

## Worth fixing
- **T071 gap (noted in the P10 table).** No test covers a request submitted exactly at the end of the report period (`to`). The implementer found this and did not fix it. A person decides whether to add the test.
- **T089 access plants.** The deliberate break was not caught by the access-plants test (TS-AUD-02), which goes through `visibleTo`. The label-read test caught it instead. Consider one assertion that fails if `mayBeSeenBy` is wrong.
- **Classifier is not composed anywhere yet.** `createRecordAuditClassifier` is used only by its test, and nothing calls `startForwardAuditEvents`. This is safe because the classifier is required by type, so the job cannot start without one. Whoever mounts the background service must pass it. Record this in `handoff.md` if it is not already there.
- **New `action=` codes.** `restricted_record_not_found` and `restricted_record_unreadable` reuse the `action` key. This is a PROPOSAL in the notes, and the person confirms it by approving.
- **Replay window.** The 24-hour idempotency window is an ASSUMPTION (research R-17), with no approved source figure.
- **T043 task text.** It still says `hub_admin`. The implementer changed `tasks.md` by ticks only, so a person updates the word at re-approval.
- **No scanners.** Spectral and gitleaks are not installed, so the contract lint and the scan are not run. This is accepted and the status must keep `scan` as not run.
- **Commits.** The tree is uncommitted and the branch has `wip(...)` commits rather than one commit per task. Commit task by task, and add the "How to read this change" note to the PR description. The note exists in `implementation-notes.md`.

## Assumed defaults for the approver
| Default | Where | Note |
|---|---|---|
| 16 audit events, 9 labels, 1 access plant | D-OD3-7, D-PLT | Recorded decision |
| Reply window 24 h | `elevation-routes.ts` | ASSUMPTION |
| Rate limit 60 per minute | `elevation-routes.ts` | PROPOSAL |
| `action=restricted_record_*` codes | `record-audit-classifier.ts` | PROPOSAL |

## Checked and found sound
- All nine feedback items and the "accepted, record only" items are reflected in the notes and the code I read.
- The classifier fails closed for an unreadable or unknown record.
- Append-only audit (RS-14) and the adapters' column refusal are unchanged from pass 1.
- No change to `AGENTS.md`, `.github/` or `.claude/` that I could attribute to this run. I checked only the files named in the diff status and against `main`. `SDD_BASE_REF` was not available to me.
- Each deliberate break produced an assertion-level failure with a quoted message, so the tests do not pass vacuously.

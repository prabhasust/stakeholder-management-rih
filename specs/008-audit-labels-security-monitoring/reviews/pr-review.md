# Independent review: pr gate

Pass: 1. Feature F-008. Followed `E06-code-review.prompt.md` and the Implement list in `prompts/author-self-check.md`.

Blocking findings: 1

**First item for the approver (stale approvals, expected).** `check_gate.py --gate G4` reports G2 STALE (`spec.md`), G3 STALE (`cost-model.md`, `data-model.md`, `plan.md`, `research.md`, `threat-model.md`, `contracts/audit-labels-mock.openapi.yaml`, `contracts/pack-additions.schema.json`) and G4 STALE (`tasks.md`). I read the G6 pack against these:
- `data-model.md` and `cost-model.md` are plan documents that the tasks told the implementer to edit (T123, T116).
- `tasks.md` is ticks only. I counted 124 ticked and 0 unticked. Its hash matches the G6 pack (`bb7b4e407162`).
- `spec.md` changed through feedback decisions D-OD3-1 to D-OD3-7, D-PLT and the `support_admin` rename. Its hash matches the pack (`11d96dce33bf`).
- `plan.md`, `research.md`, `threat-model.md` and the two contract files are stale too. I did not diff each of them against its approved version. The approver should check them when re-approving.
- F-005's `record-store-webapi.openapi.yaml` was also changed, under CR-F008-03. Its G3 is not reopened, so the person re-approves it here.

I relied on the earlier approval records for G0 to G4. The G5 approval is for the person to write after reading this.

**Not run.** I could not run `vitest`, `tsc` or `eslint` in this session, because each needed approval. Test results below come from the G6 pack and `implementation-notes.md` and are **Inferred** for this review. The notes also record a verification run that failed to start: vitest loaded a config from outside the worktree (`tests/helpers/global-setup.ts`). That run was never confirmed green.

## Blocking
- **Test-first (constitution P10, v1.1.1) is not settled.** The constitution now says a test written after its code, or never seen to fail, is "a P10 gap for the code gate to decide, never a pass". `implementation-notes.md` records several such gaps, and the G6 pack lists only some of them.
  - G6 pack section 4 item 6 names T104 (import-level red only), CON-12 and the forward job.
  - `implementation-notes.md` (T062 to T085 run) also records T062 and T064 to T066 with no red run at all, and T067 to T069 and T071 written with their code and first run when it existed.
  - The same file records T005 to T007 as written by an earlier run and never seen to fail, and T089 and T093 code written before T089 first ran.
  - The "red" evidence for several of these is retroactive (moving the module aside after the fact, import-level only). T041 to T048 and T104 are import-level too.
  - No consolidated list exists for a person to rule on. Approving as it stands would accept an undecided MUST.
  Fix: add one table to the G6 pack or `implementation-notes.md` of every task with no assertion-level red run. For each, give task, evidence kind (none / import-level / retroactive) and a proposed disposition (accept / re-run test against a deliberately broken implementation). Then have the approver record the decision. Alternatively, for the behaviour-critical tasks (T063, T067 to T071, T089, T104), temporarily break the code, record the assertion failure, restore it, and record the result.

## Worth fixing
- **Uncommitted work.** The working tree has about 51 modified and 11 untracked files. These include all of feedback 4: the three Dataverse adapters, `table-privileges.ts` (RS-14), four canonical-model schemas, `dataverse-adapters.test.ts` and the F-005 contract edit. The branch's last commits are `wip(...)` commits, not one commit per task (`T### [FR-###] summary`, AGENTS.md). A reviewer or CI cannot see this code as a PR until it is committed, so commit it task by task before merge. The "How to read this change" note exists in `implementation-notes.md`, but a PR description is still needed.
- **Sensitivity of forwarded audit events (FR-021, FR-016).** `packages/security-domain/src/events/audit-forwarding.ts` (`DEFAULT_CLASSIFIER`) labels every forwarded audit event scope `hub` and sensitivity `general`. `services/background/src/jobs/forward-audit-events.ts` only passes dependencies through, and no code supplies a `classifier`. So a read of a restricted document would reach the monitoring tool labelled `general`. `implementation-notes.md` records this as an OPEN QUESTION for T094, and it was never closed. Wire a classifier built from `sensitivityLabels` in settings, or make the job fail to start without one. Add a test with a restricted label that fails today.
- **Role name `hub_admin`.** F-006 names the role `hub_administrator`; this feature still uses `hub_admin` (the `AdminRole` value, the staff persona, the `adminRole=` detail value in FR-010). The same mismatch was just fixed for `support_admin` and `compliance_reviewer`. Decide now, because the alert rule `admin-restricted-read` reads this value. Changing it later breaks the rule silently.
- **Traceability check still fails.** `check_traceability.py --feature 008 --stage implement` reports 9 requirements with no citing test: FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-INT-01, NFR-INT-02, NFR-RF-05, NFR-SEC-L04, NFR-SEC-S08. The explanations (out of scope with a named carrier; approval record at G7) are reasonable and no citation was faked. The person must still decide whether the gate accepts a failing check, or whether the spec's coverage table should mark these "out of scope" so the check agrees.
- **Contract lint not run.** Spectral is not installed (OD-4), so none of the OpenAPI changes were linted. The F-005 contract gained four entity sets (a public API change) but stayed at version 1.0.0. An additive change would normally be 1.1.0. The notes say a test pins 1.0.0, but that is the implementer's choice and not a source rule. The person should say which.
- **Look-then-write in the adapters** (`dataverse-outbox.ts` `insert`, and the elevation store's `appendRequest` and `appendStep`). They check for the key, then create. Two concurrent writers can both pass the check and write a duplicate audit step or outbox event. The notes say the real tables need an alternate key. That belongs in `infra/dataverse/proposed/srih-security-tables.md` as a required step, not only in `handoff.md`.
- **SYS-011 list routes vs the contract.** The contract allows 503 on the lists while the mock is down. The mock never sends it (`implementation-notes.md` OPEN QUESTION, T044/T046). The mock therefore does not match its contract in that mode. Decide: change the test to clear the fault before reading, or change the contract.
- **BFF in-memory state** (`elevation-routes.ts`). The `windows` and `replies` maps grow with each caller and idempotency key and are never pruned. A replayed `Idempotency-Key` with a different body returns the first answer without comparison. Both are documented as in-memory and not mounted, so this matters only when F-004 mounts the routes. Add pruning and a body match before then.
- **A refusal with no audit event.** In `elevation-routes.ts` `readOne`, a caller reading someone else's request gets a 404 and no `access.denied` event. `endEarly` does the same for a request belonging to another caller. FR-010 requires an event with `door` and `requestId` for a refused call. Both cases are deliberately indistinguishable from "not found", so log an event without changing the reply.
- **SIEM address path.** `connectors/security-monitoring` appends `/siem/events` to the address setting, but a sample setting in `threshold-rules.test.ts` ends in `/siem` (notes, T057 point 8). A real setting written that way would double the path. Fix one of the two.
- **Circular dependency** `mocks/shared/run-manager.ts` <-> `status.ts` (F-002 code) is excluded from `f008-boundary.test.ts`. It is recorded in `handoff.md`, and a person should accept it or schedule the fix.
- **G6 pack says "Ready for review" with "done for the tasks"**, and the status block lists the build and scan checks. The scan line says "not run as a separate command" and no secret scanner is installed (`gitleaks`). The status must keep `scan` as not run, not ✔.

## Assumed defaults for the approver
| Default | Where | Note |
|---|---|---|
| 16 audit events, 9 labels, 1 access plant instead of 31 / 20 plants | D-OD3-7, D-PLT | A person's recorded decision (OD-3 decision 7). The counts in the produced files match: 16 `AUDIT-nnn` ids in `seeds/sys-010.json`; the 10 event types are all present in `inputs/sys-011-events.json`. |
| No `Sites.Selected`; label calls delegated | CR-F008-02, ADR-003 | Recorded person decision. |
| Rate limit 60 calls a minute per caller | `elevation-routes.ts` | PROPOSAL, in memory. |
| Jitter 0.2, back-off 30 s | `connectors/security-monitoring`, dispatch job | Source gives none. |

## Checked and found sound
- **Protected files.** The only human-owned files that differ from `main` are `.specify/memory/constitution.md`, `agent.env`, `governance/semantics/integration-catalogue.yaml` and `governance/standards/graph-permission-register.yaml`. They come from commits by people (OD-2/OD-3 approvals, constitution 1.1.1, the factory setup). I found no run-made change in `AGENTS.md`, `.github/`, `.claude/`, `governance/baseline/`, `governance/harness/`, `governance/gates/` or `governance/approvals/`. `SDD_BASE_REF` was not available to me, so this check is against `main` only.
- **Elevation route authorization.** `elevation-routes.ts` checks the role on submit and report, takes the caller only from the validated token, limits the body to 4 KB, and refuses undeclared properties. Reading someone else's request returns the same 404 as a missing one. Update and delete on a request return 405 and are logged. `end-early.ts` only lets the requester end their own elevation.
- **Append-only audit.** RS-14 (`mocks/record-store/table-privileges.ts`) refuses every delete and any update of the two audit tables, and allows only the four delivery columns on the outbox and two on the cursor. The adapters also refuse other columns before sending (`refuseOtherColumns`).
- **Error handling and logs.** `StoreCallFailed` names the operation and category, never a value. The reason text never leaves the hub.
- **Generated output vs the spec.** I counted the produced files against the decided counts: 16 audit items, 10 of 10 event types, and the six fixtures. The spec's "read from the pack" rule (D-PLT) is followed. The G6 pack's `tasks.md`, `spec.md`, `data-model.md` and `implementation-notes.md` hashes match the files.
- **Residency and scopes.** The G6 pack reports 0 region problems and 0 Graph-scope problems, and I found no connector set to live and no scope outside the register.
- **Test strength (sampled).** `dataverse-adapters.test.ts` calls the real adapters against the records mock and asserts the store's refusals (403) and the stored values. It does not only check that functions exist.
- **Task-text differences.** `implementation-notes.md` ("Differences between the task text and what was built") and the G6 pack's section 5 record every difference, and each traces to a recorded decision.

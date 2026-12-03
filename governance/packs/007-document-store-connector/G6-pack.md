**Needs input.**

# G6 pack — 007-document-store-connector — prepared by agent for human review

Stage: convergence feedback 1 and 2 applied (2026-12-03; feedback 2 repeats feedback 1 word for word). **93 of 95 tasks ticked.** T068 is now built and ticked. T027 is built, but its test line also asks for "`npm test` passes in full", which waits on the identity review the feedback chose to leave pending. T092 ran every command; `npm test` and `start:local` do not fully pass, so it stays unticked. Simulated mode only. No commit (the coordinator commits). Prepared by the agent; it approves nothing. This pack replaces the earlier G5-named pack as the convergence-gate pack.

## 1. What you are approving

Worktree `sdd/F-007`, not committed (last commit `d61dae9`).

| File | SHA-256 (12) |
|---|---|
| `specs/007-document-store-connector/tasks.md` (ticks only: T068) | `2d215b5c93b6` |
| `specs/007-document-store-connector/implementation-notes.md` | `d87da06ee37b` |
| `specs/007-document-store-connector/release-notes.md` | `a4e8664f5c21` |
| `specs/007-document-store-connector/review/impact.md` | `8d236bd97f20` |
| `connectors/document-store/document-store-connector.ts` | `5afd8dc08f61` |
| `connectors/document-store/graph-operations.ts` | `d162cf7500ac` |
| `mocks/document-store/operations.ts` | `122c76a55d71` |
| `mocks/document-store/server.ts` | `3c97ae963275` |
| `mocks/document-store/store.ts` | `dea1a7864d4d` |
| `mocks/document-store/audit-events.ts` | `59dc35db7cf1` |
| `mocks/document-store/description.ts` | `33ed67987262` |
| `data/synthetic/document-labels.ts` | `0ef876f25066` |
| `data/synthetic/seeds/sys-010.json` (regenerated) | `90f4e5b06608` |
| `data/synthetic/directory/generation-log.json` (`GEN-005` pending, unchanged by this run) | `f2cf416a6951` |
| `vitest.documents-offline.config.ts` | `7e40cedc72de` |
| `tests/contract/document-label-drive-ids.test.ts` (new) | `22010c9c630f` |
| `tests/integration/document-store-data-class.test.ts` | `4971b1209618` |
| `tests/integration/documents-mock-operations.test.ts` | `48271b304c13` |
| `tests/integration/documents-mock-audit-events.test.ts` | `1dd1dc63358b` |
| `tests/integration/document-store-audit.test.ts` (comment only) | `3c0a34e69ac2` |
| `tests/integration/local-start.test.ts` | `de782fb9bfbc` |
| `tests/contract/documents-contract-files.test.ts` | `704300cc3766` |

The generator also rewrote `data/synthetic/generated/pack.json`, `pack-additions.json`, `canonical-hashes.json` and `answer-key/answer-key.json`.

**Plan documents and other features' contracts to re-approve with this gate:**

| File | SHA-256 (12) | Why |
|---|---|---|
| `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml` | `481394dc3a9d` | 1.1.0: `updateListItemFields`, `ListItemFields` (feedback item 2) |
| `specs/007-document-store-connector/mock-specification.md` | `6e8662956c3a` | Audit event and what is kept (item 2) |
| `specs/007-document-store-connector/connector-specification.md` | `39560437e3de` | §3 and §5 name the new operation (item 2) |
| `specs/007-document-store-connector/test-strategy.md` | `292cccdba9d5` | T-MCK-09 note (item 1) |
| `specs/007-document-store-connector/plan.md` | `c8c160772b3f` | Unchanged this run; still STALE from implement (DS-10 wording) |
| `docs/architecture/architecture.md` | `2cb1d0a88468` | Sequence 1 list item fields step and failure; `sys-010` layout |
| **F-008** `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` (F-008's G3) | `713f965dcb1b` | CR-F007-02, additive |
| **F-048** `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (F-048's contract file) | `0348b7c1b1f1` | CR-F007-02, additive |

`check_gate.py --feature 007 --gate G4` (**Observed**): fails only with G3 STALE for `plan.md` and `document-store-graph.openapi.yaml`, the expected staleness above.

## 2. Summary in five lines

1. **Item 1 (CR-F007-02):** both schemas accept `drive-{scope}` and `sim-{itemId}` as well as the old forms, and a new test checks both forms. The generator now gives `sys-010` one drive per scope with the `sys-004` ids, so T018 passes in full.
2. **Item 2 (T068):** kept `general`, `sensitive` and `restricted` fields are sent as the file's `listItem.fields` (`PATCH …/listItem/fields`) through the contract, the mock and the connector. The other four classes are dropped and named in `omittedFieldNames`. Each test failed first.
3. **Item 3:** the pack is regenerated at 2.4.0 with the identity generation left `pending`. The coordinator re-merges after F-010 and regenerates as `GEN-006`, and a person writes the review record before G5. No review record was written by the agent.
4. **Item 4:** none of the six uncited IDs is covered by an F-007 test, so no citation was added. Each one's carrier is recorded in implementation notes §4f.
5. **Item 5:** the local-start test now puts the records and documents mocks on free ports. **Item 6:** every T092 command ran, and each result is recorded in §4d.

## 3. Trace coverage

- Covered: every FR and NFR has a task, and every task has trace IDs. FR-016 / SC-011 and FR-033 / SC-014 are now fully covered by tests.
- `check_traceability.py --feature 007 --stage implement`: **FAILED** on six IDs with no citing test: FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-AI-04, NFR-DAT-04. Each is out of scope, with its carrier named (F-019 and F-028, F-018, F-024, F-008). The checker has no way to record a carrier, so a person accepts these at the gate.
- Still open: NFR-002 headroom (F-036), T-PAR-01 (a person, sandbox), threat I-05 (residual risk, security lead).

## 4. Review results

No independent E-review was run. The agent did not arrange its own review.

Agent findings for the reviewer:
- **Reviewer note (item 1):** the feedback widens F-048's `itemIdInDrive` only. F-048's `driveId` is also required and also held `SIM-DRIVE-nn`, so it was widened the same way; without it the pack fails F-048's contract.
- **Addition beyond the feedback (item 2):** a kept field whose value is not text, a number or true/false is dropped and named. Without this, SharePoint would refuse it after the file is stored.
- The connector-level T-MCK-09 test still sends label calls to the CON-12 double. An item created during a run is not in F-008's label store, so the `applyLabels` events of a connector sequence are not checked end to end (see the test-strategy note).

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| Identity review record for the regenerated generation (`GEN-006` after the F-010 re-merge), before G5 | The person named by F-004; the coordinator regenerates first |
| [Confirm] list item fields: the library columns, and the delegated permission (Graph documents `Sites.ReadWrite.All` for updating a list item; the proposed register entry names `Files.ReadWrite.All`) | Security lead (DEC-F007-03), before the first sandbox run |
| Port 5173 held on the build machine (`tls-web-dev-server` fails) | Coordinator |
| Spectral lint of the contract files; security scan not available | Tech lead |
| I-05 residual risk; the other `sandbox-handoff.md` items | As listed there |

## 6. Changes since last review

All in §1. `tasks.md` changed by one tick (T068).

## 7. Agent self-check

- No commit or push. No human-owned file edited: no review record, no register, nothing under `governance/approvals`. No dependency added. No test skipped or weakened. One test's hard-coded ids (`SIM-ITEM-001`) were replaced by a read from the seed, with the same assertion. Synthetic data only.
- Checks run this session (**Observed**, 2026-12-03):
  - build, lint and type check pass; generate and validate pass; `check_residency.py` and `check_graph_scopes.py` pass.
  - `npm test`: 392 files passed and 10 failed (11 tests). 5 failures are the pending identity review. 6 come from the machine: port 5173 in use, and five-second timeouts under load that pass when the files run alone.
  - `probe`: `incomplete` (as before). `start:local`: fails on the pending review.
  - Security scan: **not run**.
  - The governance scripts ran as `python3 …`, because `uv run` was refused by session permissions.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Review the change now. Approve once the identity review record exists for the regenerated generation. At that point T027 and T092 can be ticked, after `npm test` passes (with port 5173 free). Also accept the six carried traceability IDs and decide the list item fields permission [Confirm].

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/review/convergence-feedback-2.md` | convergence feedback 2 | (untracked) |
| `specs/007-document-store-connector/tasks.md` | G4, boxes ticked | `2d215b5c93b6` |
| `specs/007-document-store-connector/implementation-notes.md` | this run | `d87da06ee37b` |

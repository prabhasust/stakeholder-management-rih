# G5 pack — 007-document-store-connector — prepared by agent for human review

**Needs input.** 92 of 95 tasks are built and ticked. Three stay open, for reasons a person must settle: **T027** (blocked by G02-F007-01), **T068** (open question OQ-F007-DCF) and **T092** (the final run cannot pass until H-F007-01 and G02-F007-01 are settled). Simulated mode only. Nothing is committed, pushed or deployed. A continuation run on 2026-12-03 found none of the three blockers decided, re-ran every check and saw the same results (implementation-notes §4d). Traceability at implement **fails** on six IDs no test names: five carried by other features and NFR-AI-04, which needs a person's decision (implementation-notes §8; report in `specs/007-document-store-connector/traceability.md`).

## 1. What you are approving

Code and documents as left in the worktree on branch `sdd/F-007` (not committed; the last commit is `949e66d`).

| File | SHA-256 (12) |
|---|---|
| `specs/007-document-store-connector/tasks.md` (ticks only) | `aa8d97dad45f` |
| `specs/007-document-store-connector/implementation-notes.md` | `c92ac058cbd9` |
| `specs/007-document-store-connector/sandbox-handoff.md` | `5d0e40820a98` |
| `specs/007-document-store-connector/run-book.md` | `e2428e992dbf` |
| `specs/007-document-store-connector/release-notes.md` | `26f76cc9751f` |
| `connectors/document-store/document-store-connector.ts` | `568b774ad65e` |
| `connectors/document-store/move-across-scopes.ts` | `ab14ad854858` |
| `connectors/document-store/move-within-library.ts` | `a6dbae54347d` |
| `connectors/document-store/move-repeat.ts` | `f7ef2029b4bb` |
| `connectors/document-store/folder-set-up.ts` | `7452d42d1922` |
| `connectors/document-store/access-checks.ts` | `ba7b4a7a2331` |
| `connectors/document-store/graph-client.ts` | `82c23bac9cef` |
| `connectors/document-store/graph-operations.ts` | `f2ba5a606776` |
| `connectors/document-store/store-once.ts` | `e8920c7539d8` |
| `connectors/document-store/folder-directory.ts` | `88a42b67a61d` |
| `connectors/document-store/vendor-errors.ts` | `06d654c96dc1` |
| `connectors/document-store/failure.ts` | `e00756faf8f9` |
| `connectors/document-store/index.ts` | `62ac6ff8a70f` |
| `connectors/document-store/SPEC.md` | `a3f4049f1282` |
| `services/bff/src/documents/documents-gateway.ts` | `5fc7d2038b8a` |
| `mocks/document-store/server.ts` (service token on `listDrives`, `listChildren`) | `cd11b1141165` |
| `mocks/document-store/SPEC.md` | `1176de81e969` |
| `vitest.documents-offline.config.ts` | `5e265b9dcd5f` |
| `tests/helpers/document-store-harness.ts` | `b1845891befc` |
| `tests/helpers/documents-service-log-guard.ts` | `aba8875a2a41` |

**Plan documents changed in implement, to re-approve here** (each was asked for by the approved tasks or the G4 decisions):

| File | SHA-256 (12) | Why |
|---|---|---|
| `specs/007-document-store-connector/plan.md` | `c8c160772b3f` | T001 spec hash; G4 decision 3 (DS-10 wording, lines 14, 63, 208) |
| `specs/007-document-store-connector/test-strategy.md` | `d3a6f94ac9f0` | G4 decisions 2 (T-MCK-09 event list) and 3 (T-MCK-03) |
| `docs/architecture/architecture.md` | `c014ed4ce7b7` | T080: corrected against the code |

`check_gate.py --feature 007 --gate G4` (**Observed**): fails only with "G3: STALE — plan.md changed after approval". That is the expected staleness above.

The full list of new and changed files is in `release-notes.md` and in implementation notes §7.

## 2. Summary in five lines

1. CON-05 stores, lists, reads, downloads and moves files in SharePoint as the signed-in user, against the documents mock; the service identity is used for folder set-up only.
2. A move across scopes copies into `_srih-move`, labels through CON-12, removes the old item with the user's own `DELETE` after a remove check (DS-10), then promotes. It repeats within 840,000 ms and otherwise returns `IncompleteMove`.
3. The gateway reads the parent through CON-08, sends one `flow.failed` event and one alert for a move that did not complete, and shows a held move as `moving`.
4. Folder set-up reports drift and never changes a permission. It is refused outside simulated mode until OI-02 is approved.
5. A service-call guard now runs in every connector test's teardown. The F-007 suites pass offline, and the diagnostics carry no file name, content, token or download address.

## 3. Trace coverage

- Covered: the tasks' traceability table (FR-001 to FR-037, NFR-001 to NFR-004). Every threat-model row maps to a passing test (implementation notes §4b), except **I-05**, which is open as a residual risk for the security lead.
- Missing or partial:
  - **FR-016 / SC-011**, the "kept fields sent" part (T068, OQ-F007-DCF).
  - **FR-027 / FR-033**, the `sys-010` layout (T027, G02-F007-01).
  - **NFR-002** headroom (moved to F-036, DEC-F007-13).
  - T-PAR-01 (a person, sandbox).

## 4. Review results

No independent E-review has been run on this pack. The agent did not arrange its own review (A1 rule 11).

The agent's own findings, for the reviewer:
- One intermittent failure: T-SET-03 failed in 1 of 4 full-suite runs and passed alone. Not investigated further.
- Mock correction at T063: the mock accepted the service token on too few set-up calls; one security test changed its example route, with the assertion kept (implementation notes §4a).
- `npm run probe` does not run the four document doors; they are run by `tests/security/document-store-ring-fence-probe.test.ts`. Quickstart step 9 says otherwise.

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| OQ-F007-DCF: the contract has no carrier for kept metadata fields (T068) | Product owner, with the architect |
| G02-F007-01: SYS-010 drive layout (T027) | Product owner, with F-008's and F-048's owners |
| H-F007-01: GEN-005 identity seed review record (blocks `start:local` and 5 earlier-feature tests) | The person named by F-004 |
| Spectral lint of the three contract files, **deadline G5** | Tech lead |
| I-05 residual risk | Security lead |
| Register entries DEC-F007-03, DEC-F007-04; OI-02; [Confirm] facts; OI-F007-RB; audit feed; encryption at rest | See `sandbox-handoff.md` (owners and gates are the agent's **Proposal**) |
| Generator text "Evoenergy accounts" (earlier feature, unchanged here): check against the no-real-names rule | Data owner |

## 6. Changes since last approval

G4 approved the tasks. Since then, implementation has been done, plus the plan-document changes in §1. `tasks.md` changed by ticks only.

## 7. Agent self-check

- Rules: no commit, push or pull request. No human-owned file edited. No dependency added. No test deleted, skipped or weakened. Synthetic data only. No connector set to `sandbox` or `live`.
- The implement list of `prompts/author-self-check.md` was applied. Each test task failed first, or passed first with a mutation check recorded (implementation notes §4). Nothing unsafe is reachable: `live`, non-Australian locations, http and unapproved set-up are refused.
- Checks (**Observed**, 2026-12-03):
  - passed: build, lint, type check, `check_residency.py`, `check_graph_scopes.py`, `generate`, `validate`;
  - `npm test`: 396 files passed, 5 failed (7 tests). All 7 are known blockers: G02-F007-01 and H-F007-01;
  - `probe`: `incomplete`;
  - `start:local`: failed on H-F007-01;
  - security scan: **not run** (no command; gitleaks not installed);
  - Spectral: **not run**.
- Stop events: none. Injection suspects: none.
- Agent context file update (Spec Kit step) skipped: `AGENTS.md` and `CLAUDE.md` are not the agent's to write.

## 8. Recommendation (the agent's, not a decision)

Do not approve G5 yet:
1. Decide OQ-F007-DCF.
2. Settle G02-F007-01 and H-F007-01, so that T027 and T092 can be finished.
3. Run Spectral, which is due by G5.

The rest of the change can be reviewed now.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/tasks.md` | G4, boxes ticked | `aa8d97dad45f` |
| `specs/007-document-store-connector/connector-specification.md` | G4 | `ef1859e3d4dd` |
| `specs/007-document-store-connector/threat-model.md` | G4 | `df4efe3cd757` |
| `governance/approvals/007-document-store-connector/G4.yaml` | G4 | read, not changed |

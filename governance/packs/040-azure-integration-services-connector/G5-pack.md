Needs input

# G5 pack — 040-azure-integration-services-connector — prepared by agent for human review

**Do not approve G5 yet.** 43 of 45 tasks are done and the checks pass. T042 (raise the pack version) and T043 (final run) are open: the base branch must be merged into `sdd/F-040` first (§2).

Results are **Observed** on 2026-12-08 unless marked **Inferred**. A later continuation run changed no code and re-ran everything in §3 except the full `npm test`, traceability and contract lint, with the same results (F-040 suites with the scan: 28 files, 298 passed). The implementer made no commit; the sdd driver's `wip` snapshots hold the work. Simulated mode only.

## 1. What changed, in five lines

1. Connector CON-22 (`connectors/azure-integration/`): publish to a queue or topic, receive, settle, list held-aside messages, start a listed workflow.
2. It fails closed: no data class is recorded for SYS-020, so **it sends nothing today**. Live is refused; sandbox needs a person's recorded approvals.
3. A messaging mock on loopback HTTPS, a seed built by script (6 records, 18 messages, 2 fault fixtures) and answer-key entries.
4. CON-22's own service identity in the identity mock; the shared request limiter can be made without data classes.
5. No new package, no screen, no cloud resource.

## 2. What you need to do first

**Observed:** `chore/sdd-factory-setup` now holds F-016 at pack `2.12.0`, with review records `GEN-018` and `GEN-009-R8` approved. This branch's generation log ends at `GEN-017` and `GEN-009-R7`, so raising the pack here would reuse those two ids with different seed hashes.

| Step | Who |
|---|---|
| 1. Merge `chore/sdd-factory-setup` into `sdd/F-040` (conflicts expected where both changed the generator; regenerate generated files) | product owner, or whoever they name (DLG-001 does not name F-040) |
| 2. Run T042: pack `2.13.0`; list the two new record paths and hashes (expected `GEN-019`, `GEN-009-R9`) | agent |
| 3. Write the two seed review records | product owner |
| 4. Run T043 and refresh this pack | agent |

The pack stays at `2.11.0` meanwhile, so this branch starts and tests normally.

## 3. Evidence

| Check | Result |
|---|---|
| `build`, `lint`, `type-check` | pass |
| Changed tests (`--changed chore/sdd-factory-setup`) | 411 files; 3,232 passed, 19 skipped, 2 todo |
| Full `npm test -- --maxWorkers=3` (once) | 845 files: 844 passed, 1 failed; 7,402 passed, 1 failed, 19 skipped, 4 todo |
| The failure | `tests/security/foundation-scan.test.ts` read a made-up lock token in this feature's tests as a secret (a real failure, not load). Fixed in the test data; scan unchanged; the scan and the F-040 unit and integration suites then passed |
| Browser smoke set (7 specs, WVR-E2E-01) | 55 passed, 2 skipped. No full end-to-end run: no shell, theme, framework or access-model change |
| `check_residency.py` | passed; 12 unrecorded-location warnings |
| `check_graph_scopes.py` | passed |
| Secret scan | the repository's own scan test passes; **`gitleaks` not run** (needs a person) |
| Contract lint | **not run** (Spectral not installed); 5 recorded exceptions |
| Traceability | every FR and NFR-001 to NFR-004 has tests; the script still ends FAILED for 13 other ids no test names, each explained in the notes ("Traceability") |
| Load and speed runs | none (WVR-PERF-01) |

**Inferred:** a mock is early warning, never proof. Nothing here shows how the real Azure services, their permissions or encryption behave.

## 4. How to read this change

Start with `specs/040-azure-integration-services-connector/implementation-notes.md`, "How to read this change": reading order, one line per module and where each rule lives. In short: `port.ts` → `index.ts` and `settings.ts` → `messaging-connector.ts` → sending (`outgoing-checks.ts`, `mapping.ts`) → receiving (`receive.ts`, `held-aside.ts`) → the mock's `server.ts` and `rules.ts` → `data/synthetic/messaging-events.ts`.

## 5. Please check

1. **Two decisions taken by default** (notes): a message both ring-fenced and unapproved is refused for the data class first; the factory takes three options beyond the data model's list. Plus T042 left open (§2).
2. **CR-F040-02** (two pack schemas gained values) rests on an assumption that you accept it here.
3. **Test-first was not followed** for the mock's state and rule modules; they were checked afterwards by mutation (notes, "First failing run").
4. **`plan.md` summary** still says the held-aside move happens "while a data class is approved"; the code and other documents say `general` (G3 correction 5).
5. **Not from this feature:** `tests/unit/zz-debug-t016.test.ts`, a temporary F-014 probe, is still on the base and runs in every full run.

## 6. Approved files changed (G3 shows STALE; re-approve at G5)

SHA-256, first 12 characters. `spec.md` is unchanged (`9975a6e7c998`).

| File (`specs/040-…/` unless a full path) | SHA-256 |
|---|---|
| `plan.md` | 0c066a46ad6a |
| `data-model.md` | 9abe432c6394 |
| `quickstart.md` | 89072ca523ad |
| `threat-model.md` | 35b99024a6f8 |
| `contracts/azure-integration-services.openapi.yaml` | 0495aa8025d3 |
| `contracts/messaging-port.md` | 8cc211f9ef47 |
| `connector-specification.md`, `mock-specification.md`, `test-strategy.md` | f9f23d4dcae3, bcde2eed3c1e, 0154eccffaa5 |
| `architecture/change-requests.md` | 40b6fe1cc223 |
| `docs/architecture/architecture.md` | 52899d78f273 |
| `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` (CR-F040-01; F-004 re-approval) | dab16af1a32f |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (CR-F040-02) | 362fc8c52b8e |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` (CR-F040-02) | da1057f4bdb1 |

## 7. Main files

| File | SHA-256 |
|---|---|
| `connectors/azure-integration/`: `port.ts`, `index.ts`, `settings.ts` | a11324c0f4e9, 67f757be0861, 76b799d37df7 |
| `messaging-connector.ts`, `outgoing-checks.ts`, `mapping.ts` | caef9a2759b2, 1634f2dafc86, b9330d80d537 |
| `receive.ts`, `held-aside.ts`, `locks.ts`, `duplicates.ts` | 158dc47c3f26, caec8ff5c700, 0371f74ee25e, 9ca16c566be3 |
| `vendor-call.ts`, `service-bus-client.ts`, `workflow-client.ts` | 0c219fc1ef1e, 65cedcfad5de, dcbd16f01750 |
| `service-token.ts`, `vendor-errors.ts`, `outcome.ts` | 2cffc845c53e, f5f767b8dead, 2df4e01cf7d2 |
| `mocks/azure-integration/`: `server.ts`, `rules.ts`, `operations.ts` | 0dc1161fdd13, de4587da1a06, ca2575299353 |
| `data/synthetic/`: `messaging-events.ts`, `messaging-seed.ts`, `messaging-answer-key.ts`, `seeds/sys-020.json` | cc8f67bab2f1, 98afd69ffd74, 0bc4da0624f1, 4fdfecfb5ee3 |
| `mocks/identity/oidc-routes.ts`, `connectors/shared/types.ts`, `scripts/simulated-messaging-services.ts` | 2d7ddfb8d866, 0e0541569645, 35dccd14098a |
| `implementation-notes.md`, `traceability.md` | e8d2c4cd9218, 122838396e8f |
| `sandbox-handoff.md`, `runbook.md`, `release-notes.md` | 08065bcbfcf2, 895abc55c55e, ac44eb2c225f |
| `tasks.md` (boxes ticked only) | 2b776e15ec34 |

The full list: `git diff --name-status chore/sdd-factory-setup...sdd/F-040`.

## 8. For a person, at or after G5

Run `gitleaks detect --config .gitleaks.toml`; re-approve F-004's contract; the sandbox run (`sandbox-handoff.md`); OI-F040-07 (no semantics mapping specification for SYS-020).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | approved | 9975a6e7c998 |
| `specs/040-azure-integration-services-connector/plan.md` | as updated by the tasks | 0c066a46ad6a |
| `specs/040-azure-integration-services-connector/tasks.md` | boxes ticked | 2b776e15ec34 |

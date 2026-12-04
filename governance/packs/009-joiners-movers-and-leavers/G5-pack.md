# G5 pack — 009-joiners-movers-and-leavers — prepared by agent for human review

**Blocked.** Implementation is **partial**: 55 of 60 tasks are ticked. The 5 open tasks are blocked on decisions only
a person can take:
- **G02** (T052, T055): two approved sources conflict on what an elevated support administrator may see;
- **G03** (T046, T048): F-043's engine cannot play the pack's scenario files;
- **GEN-010** (T035 e2e part): the regenerated identity seed waits for its review record.

Everything else is built and tested in simulated mode. Approve, reject, or decide the three items in §5 and send the
open tasks back to implement.

Every result below is **Observed** on 2026-12-04 in this session unless it is marked **Inferred**. The implementer made
no commit; the sdd driver's `wip` snapshots hold the work.

## 1. What you are approving

SHA-256 hashes, first 12 characters (`shasum -a 256`), of the files as left. The full list of changed files is
`git diff --name-status 5c6dedd` (the pre-implement base). Read in the order of `implementation-notes.md`, "How to read
this change".

| File | What it is | SHA-256 |
|---|---|---|
| `services/bff/src/auth/auth-decision.ts` | Step 5a: `confirmMembership`; confirmed groups replace the token's | 622f74a9f142 |
| `services/bff/src/directory-access/confirm-membership.ts` | The five membership rules (pure) | fb82e747d793 |
| `services/bff/src/directory-access/directory-pickup.ts` | Scheduled, all-or-nothing directory read | 6a946c777b05 |
| `services/bff/src/directory-access/access-change-events.ts` | `permission.change` and `flow.failed` through F-008's outbox | 8123ce0af66f |
| `services/bff/src/directory-access/pickup-health.ts`, `pickup-health-timer.ts` | Late pick-up warning on its own timer | 6f6f97323b43, 25a5b932956e |
| `services/bff/src/directory-access/support-access.ts` | `supportAccessFor`, `applySupportAccess` | 2d7103d619cb |
| `services/bff/src/access/access-request.ts` | Records path applies the support step | 327feb9259a9 |
| `services/bff/src/documents/documents-gateway.ts` | Confirmed groups per folder; support step before any CON-05 call | 2bca9ddd4d8d |
| `services/bff/src/job-control/relay.ts` | Job-control relay (match, decide, forward) | ac042241ca83 |
| `services/bff/src/server.ts` | Membership refusals; relay routes when the profile has `jobControl` | ac769e522da2 |
| `services/bff/src/start-backend.ts` | Wires pick-up, health timer, outbox, relay and elevation check; returns `pickupHealth`, `supportAccess` | be36a851d167 |
| `connectors/entra-directory/directory-connector.ts`, `README.md` | CON-01 `listGroupMemberAccounts`, `getUserAccount`, `refusedGroupIds` | d23ae20501a9, 4a0c899a8aea |
| `mocks/identity/identity-engine-intake.ts`, `identity-run-state.ts` | Identity mock 1.1.0: changes and engine intake | 8f584879633d, 9d763c5fa765 |
| `mocks/sys-012-privileged-access/state.ts`, `pam-engine-intake.ts` | `onSupportGroupChange` hook; `pam.request` intake | c6ac29da43fd, f88ec51b646f |
| `mocks/scenario-engine/target-map.ts`, `run-controller.ts` | Job triggers receive the tick's simulated time (optional) | 4dbf52a48ade, af7124a2ea36 |
| `scripts/start-local.ts`, `local-hub-clock.ts`, `hub-job-triggers.ts`, `local-security-jobs.ts`, `pam-identity-bridge.ts` | Local landscape: hub clock, triggers, F-008 jobs, PAM-to-identity bridge | 616a7bfe0149, 34a5167fd887, 4332f7ceb453, 9dfe8dca5689, 236208d83712 |
| `apps/web/src/shared/api/bff-client.ts` | One forced refresh and retry on `token_predates_change` | 6986cf383ab6 |
| `data/synthetic/seeds/sys-001-changes.json`, `sys-001.json` | Pack 2.5.0 change records; identity seed regenerated (GEN-010) | 552e380fe3cf, e325f29b242c |
| `vitest.offline.config.ts` | F-009 suites in the offline run (TS-F009-OFF-01) | 61c53305cbe3 |
| `docs/runbook-f009.md`, `docs/release-notes/f-009.md` | Run book, release notes draft | 79be653a5ca8, 2d7f75cfc38f |
| `specs/009-joiners-movers-and-leavers/handoff.md` | Sandbox run (§1) and hand-off list for people (§2, 13 items) | 3558f668478a |
| `specs/009-joiners-movers-and-leavers/tasks.md` | Boxes ticked only | 9b6edd9cc473 |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | How to read this change, assumptions, P10 table, NFR and threat results, progress | 3048a7fb1ebe |

**Plan documents changed by approved tasks** (G3 reports the first three STALE; re-approve here):
- `data-model.md` (T002, 953d958fc1e8);
- `contracts/directory-access-port.md` (T002, 544a6d4f40ea);
- `contracts/bff-job-control-relay.openapi.yaml` (T003, 9b79c7799f97);
- `docs/architecture/architecture.md` F-009 section (T056, 7c52498d8cac): checked against the code; three corrections.

**Other features' approved files changed** (re-approval needed):
- `specs/004-sign-in-with-entra/connector-specification-con-01.md` (ee56546f85c2) and
  `mock-specification-identity.md` (74e7cae71d2d): the F-009 delta rows were copied in as "Added by F-009" blocks
  (T056). One row differs from the delta, as built: the identity mock's change route is test control, so fault modes
  do not block it.
- `specs/006-access-model/contracts/access-answer-key.schema.json`: `packVersion` 2.5.0.
- `specs/010-web-app-shell/contracts/environment-profile.schema.json`: `directoryPickup` and `jobControl` (T006).
- **`tests/integration/bff-outbound-calls.test.ts` (F-004, 2b2d3c701b8c):** the exact list of backend files that may
  call out now names the job-control relay as well (approved by DEC-F009-04 (b), ADR-006, CR-F009-03). A new case checks
  that the relay builds its one address from the profile's `jobControl.baseUrl`. **Reviewer: confirm this is not a
  weakening.**
- Other existing tests: see `implementation-notes.md`, "Existing tests changed". No assertion was weakened.

## 2. Summary in five lines

1. **Built (FR-001 to FR-016, FR-020 to FR-025):**
   - hub access follows the directory within one hour and fails closed (503 at 60 minutes);
   - the leaver, joiner and mover paths cover records, documents and job control;
   - one `permission.change` per change, and one `flow.failed` plus a "Flow failure" alert at 30 minutes, including when the pick-up stops.
2. **Built (FR-013, FR-017 partly):** on-demand triggers, the local hub clock, F-008 jobs in the local landscape, and the PAM-to-identity bridge.
3. **Blocked, G02:**
   - the support step is wired and fails closed;
   - an elevated support administrator still reaches nothing, because F-006 D5 gives `support_admin` no business view;
   - 4 tests fail until a person decides.
4. **Blocked, G03:** the pack's scenario files cannot run through F-043's engine: the cast has no change users, and there are no actions for FR-019 items 6 to 8.
5. **Checks:**
   - build, lint, type check, validate, residency and Graph scopes pass;
   - the security suite passes;
   - the full test run has 9 failing cases, all explained (§4);
   - the scan was not run.

## 3. Trace coverage

`python3 governance/scripts/check_traceability.py --feature 009 --stage implement --report specs/009-joiners-movers-and-leavers/traceability.md` → **TRACEABILITY FAILED**:
- requirements without tasks: none;
- tasks without trace ids: none;
- ids in tasks but not in spec: none;
- **requirements without tests: FS-DQ-03, FS-R2-18.** Both are out of scope and carried: FS-DQ-03 to F-031, FS-R2-18 to Release 2 (`implementation-notes.md`, "Out of scope or carried"). A person decides whether the report should accept carried ids.

## 4. Review results

No independent E-review has run on this state.

- `npm test` (full): 548 files; 540 passed, 6 files failed. Every failure is explained:
  - `bff-outbound-calls`: fixed by naming the relay (§1); it passes on rerun.
  - `f009-elevation`: 4 cases fail on **G02**. ELV-01, -04, -06, -07, -08 and the fail-closed cases pass.
  - The **GEN-010** review blocks `records-seed-version`, `records-offline`, `local-start-simulation` (2 cases) and `local-start-f008`.
- `npm test -- tests/security`: 57 files, 359 passed.
- Offline run (TS-F009-OFF-01): 76 of 78 files pass with every non-loopback connection refused. The 2 failures are G02 and GEN-010.
- Threat model: T-01 to T-23 and P-01 to P-06 are ticked against passing tests, except:
  - T-13 is an accepted decision (DEC-F009-03);
  - **T-15** stays open on G02 (`implementation-notes.md`, "Security checks and threat model").
- NFR rows are recorded as Observed in `implementation-notes.md`, "NFR verification". NFR-002's axe e2e is **not run** (GEN-010).

## 5. Assumptions and open questions (owners)

All assumptions are in `implementation-notes.md`, "Decisions taken by default". The decisions needed are in
`handoff.md` §2:
- **G02 (T052, T055).** F-009 FR-026 conflicts with F-006 D5. Recommended: (a) F-006 adds a view-only business grant
  while elevated. Owners: product owner, security lead.
- **G03 (T046, T048).** F-043's cast and its `identity.change` actions. Recommended: (a) extend F-043. Owners: product
  owner, tech lead.
- **GEN-010 and GEN-009-R1 review records.** Owner: data owner.
- **`environments/` profiles (DEC-F009-07), Graph `$select` check (DEC-F009-08), P-04 register, glossary terms, T-21
  private network, F-008 PAM spec row.** Owners: as listed in handoff §2.
- **P10 gaps.** These tests were written after their code: T019 to T021, T029's integration part and T030, T025 to
  T028 (mitigated by a no-seam check), T042 and T043 (mitigated by a mutation run). The details are in the P10 table.
  Owner: reviewer.
- **Secret scan:** not run, because it is pipeline-only. Owner: platform.

## 6. Changes since last approval

This pack replaces the earlier partial G5 pack (33 of 60 tasks). Since then:
- T025 to T028, T032 to T034 and T039 to T045 are done;
- T047, T049 to T051, T053, T054 and T056 to T060 are done;
- T046, T048, T052 and T055 are now **Blocked** on G03 and G02.

## 7. Agent self-check

- **Rules followed:**
  - no commit, push or branch;
  - no human-owned file edited; `governance/packs/` is not on the human-owned list;
  - `tasks.md` changed only by ticking boxes;
  - synthetic data only;
  - no live connector, no tenant and no new Graph scope.
- **Checks run this session:** `npm run build` ✔, `lint` ✔, `type-check` ✔, `validate` ✔, `check_residency.py` ✔
  (warnings only), `check_graph_scopes.py` ✔, `npm test` (failures in §4), traceability ✘ (2 carried ids).
- **Gate check:** G3 is STALE only for the three plan documents of T002 and T003, which is allowed.
- **Stop events:** G02 and G03 notes recorded (not stopped: the other tasks went on).
- **Injection suspects:** none.
- **Implement list:**
  - pack counts are checked by `f009-pack.test.ts` (14 change records);
  - behaviour is followed to the caller's response (integration suites per story);
  - contracts are checked structurally;
  - unsafe paths are refused (support group, live mode, no elevation, no `directoryPickup`);
  - the known gaps are the P10 gaps listed in §5.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G5 yet.**
1. Decide G02 and G03.
2. Record the GEN-010 and GEN-009-R1 reviews.
3. Re-run implement for T035, T046, T048, T052 and T055.

Meanwhile, the built parts can be reviewed now, in the order of "How to read this change".

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/tasks.md` | G4-approved, boxes ticked | 9b6edd9cc473 |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 + T002 | 953d958fc1e8 |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | this run | 3048a7fb1ebe |
| `specs/009-joiners-movers-and-leavers/handoff.md` | this run | 3558f668478a |

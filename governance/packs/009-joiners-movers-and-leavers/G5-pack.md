# G5 pack — 009-joiners-movers-and-leavers — prepared by agent for human review

**Ready for review.** All 60 tasks are ticked. The five that were blocked (T035, T046, T048, T052, T055) were built in
the convergence round under convergence feedback 1 and the G4 conditions:
- GEN-010 and GEN-009-R1 are reviewed;
- G02 was decided as option (a), CR-F009-04;
- G03 was decided as option (a), CR-F009-05.

The full test run, the full end-to-end run, build, lint, type check and validate all pass. The secret scan was not
run, and traceability lists two out-of-scope ids; both are carried to G7 by the G4 conditions.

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
| `services/bff/src/directory-access/support-access.ts` | `supportAccessFor`, `applySupportAccess` (sets the elevation mark) | 65a8d5cd6d34 |
| `services/bff/src/access/access-request.ts` | Records path applies the support step | d9160fe2e7f3 |
| `services/bff/src/documents/documents-gateway.ts` | Confirmed groups per folder; support step before any CON-05 call | 9f85a6d084c6 |
| `services/bff/src/job-control/relay.ts` | Job-control relay (match, decide, forward) | ac042241ca83 |
| `services/bff/src/server.ts` | Membership refusals; relay routes when the profile has `jobControl` | ac769e522da2 |
| `services/bff/src/start-backend.ts` | Wires pick-up, health timer, outbox, relay and elevation check | be36a851d167 |
| `packages/access-model/role-rights.ts`, `decide-action.ts`, `areas.ts`, `user-access.ts` (F-006) | **CR-F009-04**: `support_admin` views business records only `while-elevated` | c5274422bee1, c4df6ae1514f, e93e2a3dcbc2, 3d29006b9e33 |
| `connectors/entra-directory/directory-connector.ts`, `README.md` | CON-01 `listGroupMemberAccounts`, `getUserAccount`, `refusedGroupIds` | d23ae20501a9, 4a0c899a8aea |
| `mocks/identity/identity-engine-intake.ts`, `identity-run-state.ts` | Identity mock 1.1.0: changes and engine intake, `planned` action | 55b161d69c60, 9d763c5fa765 |
| `mocks/sys-012-privileged-access/state.ts`, `pam-engine-intake.ts` | `onSupportGroupChange` hook; `pam.request` intake | c6ac29da43fd, f88ec51b646f |
| `mocks/scenario-engine/event-catalogue.ts`, `mock-control-client.ts`, `target-map.ts`, `run-controller.ts` (F-043) | **CR-F009-05**: `planned` action; seedless SYS-012 run; tick time to job triggers | 488b47644ebf, bf40b4d48cb7, 4dbf52a48ade, af7124a2ea36 |
| `mocks/shared/run-manager.ts` | `systemIdForSeed`: a seedless run stands for its system (`seedless-sys-012` → SYS-012) | 271130895bf6 |
| `data/synthetic/simulation-cast.ts`, `data/synthetic/directory/generate-change-scenarios.ts` | **CR-F009-05**: cast additions; the generated scenario files (T048) | a700dd3b00bb, efcc35932267 |
| `tests/scenarios/f009/every-change-kind.yaml`, `elevation-approved.yaml`, `-overlap`, `-removal-fails`, `-never-approved` | Generated, never hand-written | 77e06c564406, e5b36d774402, 46df437ce9cc, 59e5177b518f, 4bccb77530fd |
| `scripts/start-local.ts`, `local-hub-clock.ts`, `hub-job-triggers.ts`, `local-security-jobs.ts`, `pam-identity-bridge.ts` | Local landscape | 616a7bfe0149, 34a5167fd887, 4332f7ceb453, 9dfe8dca5689, 236208d83712 |
| `apps/web/src/shared/api/bff-client.ts` | One forced refresh and retry on `token_predates_change` | 6986cf383ab6 |
| `data/synthetic/seeds/sys-001-changes.json`, `sys-001.json` | Pack 2.5.0 change records (GEN-009-R1); identity seed (GEN-010), both reviewed | 552e380fe3cf, e325f29b242c |
| `tests/integration/f009-every-change-kind.test.ts`, `f009-elevation.test.ts`, `tests/support/f009-scenario-landscape.ts` | T046, T052 | 85d2c9e026c3, c3ff73a1bcce, dad05485d98c |
| `tests/e2e/global-setup.ts` (F-010 harness) | e2e profile keeps only groups the generated seed holds (§4) | 2983a7890c87 |
| `vitest.offline.config.ts` | F-009 suites in the offline run | 61c53305cbe3 |
| `docs/runbook-f009.md`, `docs/release-notes/f-009.md` | Run book, release notes draft | a4d71c02d166, c36015811c0c |
| `specs/009-joiners-movers-and-leavers/change-requests.md` | CR-F009-04 and CR-F009-05, before and after | 3dc5c324fb23 |
| `specs/009-joiners-movers-and-leavers/handoff.md` | Sandbox run (§1) and hand-off list (§2) | c8f940027b2d |
| `specs/009-joiners-movers-and-leavers/tasks.md` | Boxes ticked only (60 of 60) | 89c053df825b |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | How to read this change, assumptions, P10 table, NFR and threat results, progress | 8c556f3af3a8 |

**Plan documents changed by approved tasks** (G3 reports them STALE; re-approve here):
- `data-model.md` (T002, 953d958fc1e8);
- `contracts/directory-access-port.md` (T002, 544a6d4f40ea);
- `contracts/bff-job-control-relay.openapi.yaml` (T003, 9b79c7799f97);
- `contracts/identity-mock-directory-changes.openapi.yaml` (T048, CR-F009-05, f9f998ddc979);
- `docs/architecture/architecture.md` F-009 section (T056; convergence round: the "as built" note now describes
  CR-F009-04 and CR-F009-05; 8a9c933bd168).

**Other features' approved files changed** (re-approval needed):
- **F-006 (CR-F009-04, accepted by the F-006 owner):** the four access-model files above. F-006's tests pass unchanged
  apart from the new cases (G4 condition).
- **F-043 (CR-F009-05, accepted by the F-043 owner, additive):** `specs/043-scenario-engine-and-simulation/contracts/`
  `scenario.schema.json` (d9ab7ce17ae9), `simulation-cast.schema.json` (50a0fd9e407a),
  `mock-control-extensions.openapi.yaml` (fb8cc871aeb9). F-043's tests pass unchanged apart from the new cases (G4
  condition).
- `specs/004-sign-in-with-entra/connector-specification-con-01.md` (ee56546f85c2) and `mock-specification-identity.md`
  (74e7cae71d2d): the "Added by F-009" blocks (T056).
- `specs/006-access-model/contracts/access-answer-key.schema.json`: `packVersion` 2.5.0.
- `specs/010-web-app-shell/contracts/environment-profile.schema.json`: `directoryPickup` and `jobControl` (T006).
- **`tests/integration/bff-outbound-calls.test.ts` (F-004, 2b2d3c701b8c):** the exact list of backend files that may
  call out also names the job-control relay (DEC-F009-04 (b), ADR-006, CR-F009-03). **Reviewer: confirm this is not a
  weakening.**
- **`tests/e2e/global-setup.ts` (F-010 harness):** see §4. **Reviewer: confirm this is not a weakening.**
- Other existing tests: see `implementation-notes.md`, "Existing tests changed". No assertion was weakened.

## 2. Summary in five lines

1. **Built (FR-001 to FR-016, FR-020 to FR-025):** hub access follows the directory within one hour and fails closed. Leaver, joiner and mover paths cover records, documents and job control. Events and the late pick-up alert go through F-008.
2. **Built (FR-013, FR-017 to FR-019, SC-009):** on-demand triggers, the local hub clock, and the pack's generated scenario files. Each of the five engine run reports is 100% actual = expected, result `pass`.
3. **Built (FR-026 to FR-029, SC-013; CR-F009-04):** an elevated UST support administrator views, and never exports, changes or deletes, exactly the elevation's scopes and levels. Access ends at the approved or early end. The SIEM mock holds the start and end, and one restricted read raises exactly one alert.
4. **Fixed in this round:**
   - the engine's events never reached the privileged access mock's seedless run (`systemIdForSeed`);
   - the e2e harness's profile named two groups the generated seed lacks, so every e2e request was 503.
5. **Checks:**
   - `npm test`: 552 of 552 files pass;
   - `npm run test:e2e`: 200 passed, 1 skipped;
   - build, lint, type check, validate, residency and Graph scopes pass;
   - not run: the offline run and the secret scan.

## 3. Trace coverage

`python3 governance/scripts/check_traceability.py --feature 009 --stage implement` → **TRACEABILITY FAILED**, for these
only:
- requirements without tests: **FS-DQ-03, FS-R2-18**. Both are out of scope and carried: FS-DQ-03 to F-031, FS-R2-18
  to Release 2 (`implementation-notes.md`, "Out of scope or carried").
- NFR-DAT-09 and SYN-PRN-02 now trace.
- Requirements without tasks, tasks without ids, and ids not in the spec: none.

## 4. Review results

No independent E-review has run on this state.

- `npm test` (full): **552 of 552 files pass**.
- `npm run test:e2e`: **200 passed, 1 skipped**, including TS-F009-MSG-01 (3 states, 0 axe violations) and F-010's
  `shell-faults.spec.ts`.
  - *Found and fixed:* before the fix, `shell-faults.spec.ts` failed 6 cases. The e2e start uses the fixture profile,
    whose hub groups include two groups that only F-004's small test seed holds. With the generated seed, F-009's
    all-or-nothing pick-up refused every read, so every request got 503.
  - The harness now keeps only seeded groups in its run-only profile. The fail-closed rule is unchanged and stays
    tested by `f009-fail-closed.test.ts`.
  - The same applies to `npm run start:local` with no placed profile (`implementation-notes.md`, Waiting for a person;
    `handoff.md` item 4).
- T046: the engine plays `every-change-kind.yaml` and the four elevation files in step mode against the local
  landscape. Every expectation passes and every step plays (`f009-every-change-kind.test.ts`, 8 cases).
- T052: 17 cases pass. The 3 new cases (F-008's own record, the SIEM mock and the alert) failed **Observed** with the
  support step removed, then passed.
- Not run this session: the offline run (TS-F009-OFF-01; its command needs a permission this session does not have).
  Its files are in the full run.
- Threat model: T-01 to T-23 and P-01 to P-06 are ticked against passing tests. **T-15 is now ticked** (ELV-03 opens at
  minute 69 and refuses at 70 and at an early end). T-13 is an accepted decision (DEC-F009-03).

## 5. Assumptions and open questions (owners)

All assumptions are in `implementation-notes.md`, "Decisions taken by default". This round added five, each taken under
convergence feedback 1 item 4:
- history records are traced and not replayed;
- the scenario writer is its own module;
- T046's sandbox half is a dry-run parse plus the engine's refusal;
- the privileged access roster uses person ids;
- ELV-03 and ELV-05 use F-008's own record with the answer key's scopes.

Still for people (`handoff.md` §2):
- **Re-approve:** F-006's access model (CR-F009-04) and F-043's contracts (CR-F009-05). Owners: the F-006 and F-043
  owners and the security lead.
- **`environments/` profiles:** list only groups the directory holds (DEC-F009-07). Owner: tech lead.
- **Graph `$select` check, P-04 register, glossary terms, T-21 private network, F-008 PAM spec row:** as listed.
- **G4 carry item 2:** FR-006's lasting role-group change has no separate pack case; this is a gap for a later pack.
- **P10 gaps** (tests written after their code): T019 to T021, T029's integration part and T030, T025 to T028, T042
  and T043, and T052's new block. Each is mitigated by a no-seam or mutation run (P10 table). Owner: reviewer.
- **Carried to G7:** the secret scan (pipeline only), and traceability for FS-DQ-03 and FS-R2-18.

## 6. Changes since last approval

This pack replaces the "Blocked, 55 of 60" G5 pack. Since then:
- T035, T046, T048, T052 and T055 are done;
- CR-F009-04 and CR-F009-05 are recorded with before and after;
- `systemIdForSeed` and the e2e harness profile are fixed;
- the run book, release notes, architecture note and hand-off list match the decided state.

## 7. Agent self-check

- **Rules followed:**
  - no commit, push, branch or pull request (implement guardrails; the coordinator snapshots);
  - no human-owned file edited;
  - `tasks.md` changed only by ticking boxes;
  - synthetic data only;
  - no live connector, no tenant and no new Graph scope.
- **Checks run this session:** `npm run build` ✔, `lint` ✔, `type-check` ✔, `validate` ✔, `npm test` ✔ (552 files),
  `npm run test:e2e` ✔, `check_residency.py` ✔ (warnings only), `check_graph_scopes.py` ✔, traceability ✘ (2 carried
  ids). Not run: offline run, secret scan.
- **Gate check:** G3 is STALE only for plan documents the approved tasks changed, which is allowed (AGENTS.md).
- **Injection suspects:** none.

## 8. Recommendation (the agent's, not a decision)

1. Review in the order of "How to read this change".
2. Re-approve the stale plan documents and the F-006 and F-043 files.
3. Confirm that the two test changes flagged in §1 (`bff-outbound-calls`, `global-setup`) are not weakenings.

Then approve or reject G5.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/tasks.md` | G4-approved, boxes ticked | 89c053df825b |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 + T002 | 953d958fc1e8 |
| `specs/009-joiners-movers-and-leavers/review/convergence-feedback-1.md` | decision of record for this round | n/a (read) |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | this run | 8c556f3af3a8 |
| `specs/009-joiners-movers-and-leavers/change-requests.md` | this run | 3dc5c324fb23 |
| `specs/009-joiners-movers-and-leavers/handoff.md` | this run | c8f940027b2d |

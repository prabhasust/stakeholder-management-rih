# G6 pack — 009-joiners-movers-and-leavers — prepared by agent for human review

**Blocked.** Convergence pass 1 (2026-12-04): **not converged, and no task appended.** 55 of 60 tasks are ticked. Every remaining gap is already carried by one of the five open tasks: T035, T046, T048, T052 and T055. Each waits on a decision only a person can take (G02, G03, GEN-010). A new task would duplicate those, so `tasks.md` is unchanged. The agent prepared this pack and approves nothing. It made no commit.

Gate state at the start: `check_gate.py --feature 009 --gate G4` reports G3 STALE for `data-model.md`, `contracts/directory-access-port.md` and `contracts/bff-job-control-relay.openapi.yaml`. This is the expected case: T002 and T003 told the implementer to update exactly those files. A person re-approves them. **Not verified:** whether the G5 PR was merged by a human. The branch `sdd/F-009` ends in `wip` snapshots, no G5 approval record exists, and `gh` needs approval in this run. The G5 pack itself recommends "do not approve G5 yet". **A person confirms G5 before relying on this pack.**

Evidence below is **Observed** in this session unless it is marked **Inferred**. Every run was in **simulated** mode.

## 1. What you are approving

| File | What it is | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/uat.md` | D09 draft: 16 scenarios (UAT-010, UAT-011 and UAT-013 to UAT-016 held or carried; UAT-004 web part held) | `61e6ea48022b` |
| `governance/packs/009-joiners-movers-and-leavers/G6-pack.md` | This pack | — |
| `specs/009-joiners-movers-and-leavers/tasks.md` | **Unchanged** by converge | `9b6edd9cc473` |

Plan documents changed by approved tasks (re-approve): `data-model.md` (`953d958fc1e8`), `contracts/directory-access-port.md` (`544a6d4f40ea`), `contracts/bff-job-control-relay.openapi.yaml` (`9b79c7799f97`). Other features' files changed are as listed in the G5 pack §1, including F-004's `bff-outbound-calls.test.ts`.

## 2. Summary in five lines

1. Stories 1 to 4 are met in simulated mode. Hub access follows the directory within the hour and fails closed at 60 minutes. Records, documents and job control are covered. Events and the late pick-up alert are built and tested.
2. Story 5 is partly met. The mock change operation, CON-01 reads, faults and on-demand triggers are built. **The pack's scenario files do not exist** (T046, T048; G03).
3. Story 6 is partly met. The support step is wired and fails closed. **An elevated support administrator still reaches nothing**, so 4 tests fail (T052, T055; G02).
4. FR-008's web end-to-end and axe check has not run (T035; GEN-010 review record).
5. Converge found no gap beyond these five open tasks, and nothing that contradicts the spec or the constitution.

## 3. Trace coverage

`check_traceability.py --feature 009 --stage implement` → **TRACEABILITY FAILED**:
- requirements without tasks: none;
- tasks without trace ids: none;
- **requirements without tests: FS-DQ-03 and FS-R2-18.** Both are out of scope and carried (to F-031 and to Release 2). A person decides whether the report should accept carried IDs.

### Classification of each requirement

| Requirement | Status | Evidence (mode) |
|---|---|---|
| FR-001 to FR-007, FR-009 to FR-016, FR-020 to FR-025 | **met** | Integration, unit, contract and security suites pass (simulated). Code spot checks: `confirm-membership.ts` (rules 1 to 5, refused at 60:00); `relay.ts` (`tokenFor`, never the backend's bearer); `bff-client.ts` (one forced refresh) |
| FR-008 | **partial** | Strings and the unit test `access-refused.test.tsx` pass. The e2e and axe part waits on GEN-010 (T035) |
| FR-017 | **partial** | Identity engine intake and local triggers are built. Scenario files are missing (T048, G03) |
| FR-018 | **partial** | `handoff.md` §1 is written. Same-meaning scenario files are missing (T046). The sandbox run is a person's |
| FR-019 | **partial** | 14 change records generated (GEN-01). No engine scenario files (T048) |
| FR-026, FR-028 | **partial** | Fail-closed cases pass (ELV-01, -06, -07, -08). Elevated access fails: ELV-02 ×2, ELV-03 (open half), ELV-05 (G02) |
| FR-027, FR-029 | **met (simulated)** | MCK-05 bridge test and ELV-04 pass |
| SC-001 to SC-008, SC-010 to SC-012 | **met (simulated)** | As above |
| SC-009, SC-013 | **missing** | T046 and T048 (G03); T052 and T055 (G02) |
| NFRs listed in `tasks.md` | met per `implementation-notes.md` "NFR verification", except NFR-002 (axe e2e not run) and NFR-INT-11 (sandbox by a person) | Simulated |
| Extra (unrequested) | **none** | Each change to another feature's file traces to a task, an ADR or a CR (G5 pack §1) |

## 4. Review results

No independent E-review ran on this state.

**Convergence findings:**

| ID | Gap | Severity | Source | Carried by |
|---|---|---|---|---|
| F1 | missing | HIGH | FR-026, FR-028, SC-013 | T052, T055 (G02) |
| F2 | missing | HIGH | FR-017 to FR-019, SC-009 | T046, T048 (G03) |
| F3 | partial | MEDIUM | FR-008, NFR-UX-09 | T035 (GEN-010) |
| F4 | outside scope | LOW | suite health | `tests/infra/hosting-template-*` (F-011) time out at 5 s under full-suite load and pass alone in 4.7 s. F-009 changed no `infra/` file. **Inferred** as a timing flake; owner F-011 |

**Checks run in this session:**

| Check | Result |
|---|---|
| `npm run build` | ✔ |
| `npm run lint` | ✔ |
| `npm run type-check` | ✔ The first run failed only on the git-ignored `__probe/probe.ts` files that `root-quality-commands.test.ts` writes during `npm test`. It passed when re-run after the suite finished |
| `npm test` (full) | ✘ 8 of 548 files failed, 538 passed, 2 skipped. G02: `f009-elevation` (4 cases). GEN-010: `records-seed-version`, `records-offline`, `local-start-simulation` (2), `local-start-f008`. Flake F4: the 3 infra files, which pass alone (3 of 3) |
| `check_residency.py` | ✔ 0 region problems; 12 unrecorded locations (already present) |
| `check_graph_scopes.py` | ✔ 0 problems |
| `check_traceability.py` | ✘ 2 carried IDs (§3) |
| Secret scan | not run (pipeline only) |

**Mode of evidence:** all of it comes from simulated mode (mocks). Under NFR-INT-11, evidence about access rules, Microsoft platform limits and the real directory counts only from sandbox. **Still to run by a person in sandbox:** IT-02, IT-03, IT-04 and IT-115 (`handoff.md` §1, after DEC-F009-08). IT-24, IT-36 and IT-74 have no sandbox in this build (SYS-012 `sandbox: none`) and are carried to F-036 and the client Test environment.

## 5. Assumptions and open questions (owners)

- **G02 (T052, T055):** F-009 FR-026 conflicts with F-006 D5. Owners: product owner, security lead.
- **G03 (T046, T048):** the F-043 cast and its `identity.change` actions. Owners: product owner, tech lead.
- **GEN-010 and GEN-009-R1 review records:** owner, data owner.
- **G5 merge state:** not verifiable from this worktree. Owner: tech lead.
- **P10 gaps:** tests written after their code for T019 to T021, T025 to T030 and T042 to T043 (`implementation-notes.md`, "First failing runs"). The constitution leaves this for the code gate to decide. Owner: reviewer.
- **F4 infra test timeouts:** owner, F-011 / tech lead.
- The remaining hand-off items are in `handoff.md` §2 (13 items).

## 6. Changes since last approval

This is the first G6 pack for F-009. Since the G5 pack, no decision record has appeared for G02, G03 or GEN-010 (checked in `governance/approvals/` and `governance/decisions/`). No code changed in this pass.

## 7. Agent self-check

- **Rules followed:** no code, spec or plan edited; `tasks.md` not changed; no human-owned file edited; no commit; synthetic data only; no live connector, no tenant.
- **Hook run:** `before_converge` → `speckit.govgates.check` (G4), with the expected STALE noted above.
- `check-prerequisites.sh` could not execute (permission denied). Paths were taken from `specs/009-joiners-movers-and-leavers/`.
- **Stop events:** none in this pass.
- **Injection suspects:** none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6 yet.**
1. Decide G02 and G03.
2. Record the GEN-010 and GEN-009-R1 reviews.
3. Re-run `/speckit-implement` for T035, T046, T048, T052 and T055, then converge again.

Stories 1 to 4 can be reviewed and run in UAT now (UAT-001 to UAT-009 and UAT-012).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/plan.md` | G3 approved | `46a531946b71` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | G4 approved, ticks only | `9b6edd9cc473` |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 + T002 | `953d958fc1e8` |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | implement run (working tree) | `fe1dc4f6e9bd` |
| `specs/009-joiners-movers-and-leavers/handoff.md` | implement run | `3558f668478a` |
| `governance/packs/009-joiners-movers-and-leavers/G5-pack.md` | implement run | `cd8d0c352bc1` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |

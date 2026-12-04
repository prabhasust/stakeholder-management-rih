# G6 pack — 009-joiners-movers-and-leavers — prepared by agent for human review

**Ready for review.** Convergence pass 2 (2026-12-04): **not converged, one task appended** (Phase 10, T061). All 60 tasks
from G4 are ticked. The five tasks pass 1 left blocked (T035, T046, T048, T052, T055) are built, and their tests pass.
One gap is left. Six job-control relay operations return a 400 that `bff-job-control-relay.openapi.yaml` does not
declare (T061; it needs a contract change request first). The agent prepared this pack and approves nothing. It made no
commit.

**Gate state at the start.** `check_gate.py --feature F-009 --gate G4` reports G3 STALE for four plan documents, and
nothing else:
- `data-model.md` and `contracts/directory-access-port.md` (T002)
- `contracts/bff-job-control-relay.openapi.yaml` (T003)
- `contracts/identity-mock-directory-changes.openapi.yaml` (T048 under CR-F009-05). The product owner accepted this CR
  in `review/convergence-feedback-1.md` item 3, and it adds the `planned` action. T048's own text does not name the
  contract file, so **the approver should confirm that CR-F009-05 covers it.**

All four are listed in `implementation-notes.md` "Plan documents updated", and a person re-approves them at the code
gate. **Not verified:** whether a G5 PR was merged by a human. `sdd/F-009` ends in `wip` snapshots, there is no G5
approval record, and the driver runs converge before the merge (as in pass 1).

Evidence below is **Observed** in this session unless it is marked **Inferred**. Every run was in **simulated** mode.

## 1. What you are approving

| File | What it is | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/tasks.md` | Phase 10 appended (T061). Nothing above it changed | `d75b4034ceeb` |
| `specs/009-joiners-movers-and-leavers/uat.md` | D09 draft, pass 1's holds lifted: UAT-001 to UAT-014 runnable in simulated mode, UAT-015 a person's sandbox run, UAT-016 carried | `10880bab511d` |
| `governance/packs/009-joiners-movers-and-leavers/G6-pack.md` | This pack (replaces pass 1's) | — |

Plan documents to re-approve (G3 STALE): `data-model.md` (`953d958fc1e8`), `contracts/directory-access-port.md`
(`544a6d4f40ea`), `contracts/bff-job-control-relay.openapi.yaml` (`9b79c7799f97`),
`contracts/identity-mock-directory-changes.openapi.yaml` (`f9f998ddc979`). Other features' files changed under
CR-F009-04 (F-006 access model) and CR-F009-05 (F-043 cast, catalogue and schemas) are listed in `change-requests.md`
and the G5 pack §1. Their owners' G3 approvals go stale and are re-approved at the code gate.

## 2. Summary in five lines

1. Stories 1 to 4 are met in simulated mode: the hour, fail closed at 60 minutes, records, documents, job control,
   events and the late pick-up alert.
2. Story 5 is met: five generated scenario files (`tests/scenarios/f009/`), each with a run report of 100% actual =
   expected (T046, T048, CR-F009-05).
3. Story 6 is met: an elevated support administrator can view (and only view) the elevation's scopes and levels, and
   is refused when not elevated, at the end, or after an early end (T052, T055, CR-F009-04).
4. FR-008's web end-to-end and axe check passed (T035, run by the implementer at 16:15, 0 violations).
5. One gap is left: the relay contract leaves out the backend 400 on six operations (T061, MEDIUM).

## 3. Trace coverage

`check_traceability.py --feature 009 --stage implement` → **TRACEABILITY FAILED** on one item only. Requirements without
tests: **FS-DQ-03, FS-R2-18**. Both are out of scope and carried (F-031; Release 2). Requirements without tasks, tasks
without IDs and IDs not in the spec: none.

### Classification of each requirement

| Requirement | Status | Evidence (mode) |
|---|---|---|
| FR-001, FR-003 to FR-016, FR-020 to FR-025 | **met** | Full suite passes (simulated). Code checks: `confirm-membership.ts`, `relay.ts` (`tokenFor`), `bff-client.ts` (one forced refresh) |
| FR-002 | **met, contract gap** | Leaver refusals pass (JOB-01..03). The relay contract leaves out six backend 400s → **T061** |
| FR-008, NFR-UX-09 | **met** | `access-refused.test.tsx` (5); `f009-messages.spec.ts` (3, axe 0), Observed by the implementer at 16:15; not re-run in this session |
| FR-017 to FR-019, SC-009 | **met (simulated)** | `tests/scenarios/f009/` holds 5 files; `f009-every-change-kind.test.ts` passes in the full run |
| FR-026 to FR-029, SC-013 | **met (simulated)** | `role-rights.ts:98` `business while-elevated` (view only); `f009-elevation.test.ts` (17) passes in the full run |
| SC-001 to SC-008, SC-010 to SC-012 | **met (simulated)** | As above |
| FR-006 (lasting role-group change) | **met, pack gap noted** | ROLE-01/02 share the acting-role records, as decided at G4 (carry item 2). No task: this is the G4 approver's decision |
| NFRs in `tasks.md` | met per `implementation-notes.md` "NFR verification" | NFR-INT-11 is evidence from a person's sandbox run |
| Extra (unrequested) | **none** | Each change outside F-009's files traces to a task, an ADR or CR-F009-01..05 |

## 4. Review results

No independent E-review ran on this state.

**Convergence findings:**

| ID | Gap | Severity | Source | Evidence | Remaining work |
|---|---|---|---|---|---|
| F1 | contradicts | MEDIUM | FR-002; plan contract `bff-job-control-relay.openapi.yaml`; TS-F009-JOB-04 | `tests/contract/bff-job-control-relay.test.ts:66` excuses 6 operations (`BACKEND_400_NOT_DECLARED`) whose backend 400 is not in the contract | **T061**: a contract CR, then declare the 400 and remove the exemption |
| F2 | outside scope | LOW | suite health | First full run: 6 failed tests in 5 files, `use-shell-session.test.tsx` (F-010) among them. Second run: only that one failed. Fourth run: 552 of 552 pass. The other four failing files in run 1 were not captured. **Inferred** to be load timing flakes, as pass 1 saw (F-010, F-011) | None appended: no F-009 requirement. Owner: tech lead |

**Checks run in this session:**

| Check | Result |
|---|---|
| `npm run build` | ✔ |
| `npm run lint` | ✔ |
| `npm run type-check` | ✔ (run after the suite finished) |
| `npm test` (full) | ✔ 552 of 552 files on the final run (exit 0). Earlier runs: ✘ 6 tests failed, then ✘ 1 (flake, F2); one more run was stopped at its time limit |
| `npm run validate` | ✔ |
| `check_residency.py` | ✔ 0 region problems; 12 unrecorded locations (already present) |
| `check_graph_scopes.py` | ✔ 0 problems |
| `check_traceability.py` | ✘ only the 2 carried IDs (§3) |
| `npm run test:e2e` | not run in this session (implementer: 200 passed, 1 skipped at 16:19) |
| Secret scan | not run (pipeline only) |

**Mode of evidence.** All of it comes from simulated mode (mocks). Under NFR-INT-11, evidence about access rules, the
real directory and Microsoft platform limits counts only from sandbox. **Still to run by a person in sandbox:** IT-02,
IT-03, IT-04 and IT-115 (`handoff.md` §1, after DEC-F009-08; UAT-015). IT-24, IT-36 and IT-74 have no sandbox in this
build (SYS-012 `sandbox: none`) and are carried to F-036 and the client Test environment (UAT-016).

## 5. Assumptions and open questions (owners)

- **T061 contract CR:** accept or refuse adding `BadRequest` to the six relay operations. Owners: architect, product
  owner.
- **CR-F009-05 and the identity mock contract:** confirm that it covers the change to
  `identity-mock-directory-changes.openapi.yaml` (§ Gate state). Owner: product owner.
- **Re-approvals at the code gate:** F-009 G3 (4 files above); F-006 G3 (CR-F009-04); F-043 G3 (CR-F009-05). Also F-006's
  `access-answer-key.schema.json` packVersion and F-004's `bff-outbound-calls.test.ts` (G5 pack §1).
- **G5 merge state:** not verifiable from this worktree. Owner: tech lead.
- **P10 gaps:** tests written after their code for T019 to T021, T025 to T030, T042 to T043 and part of T052. Each is
  stated in `implementation-notes.md` "First failing runs", most with a swap-and-revert check. Owner: reviewer.
- **F2 timing flakes:** owner tech lead / F-010 and F-011 owners.
- **Local start on the fixture profile** answers 503 to everyone until a person places a profile that lists only groups
  the directory holds (`implementation-notes.md` "Waiting for a person").

## 6. Changes since last approval

Pass 1's G6 pack recommended "do not approve". Since then the GEN-010 and GEN-009-R1 review records were committed, and
G02 and G03 were decided (`review/convergence-feedback-1.md`; CR-F009-04 and CR-F009-05). T035, T046, T048, T052 and
T055 were built and ticked. This pass changed `tasks.md` (Phase 10 appended), `uat.md` (holds lifted) and this pack.
It changed no code.

## 7. Agent self-check

- **Rules followed:** no code, spec or plan edited; above Phase 10, `tasks.md` is byte-for-byte the same; no human-owned
  file edited; no commit; synthetic data only; no live connector, no tenant.
- **Hook run:** `before_converge` → `speckit.govgates.check` (G4). It reported the expected STALE (§ Gate state), which
  AGENTS.md allows at this stage.
- **`check-prerequisites.sh`:** not run (needs approval in this run). Paths come from `.specify/feature.json`.
- **Stop events:** none. **Injection suspects:** none.

## 8. Recommendation (the agent's, not a decision)

**Approve G6 with conditions, or hold for T061.** Stories 1 to 6 are met in simulated mode. The one gap is a missing
contract declaration; the backend's behaviour fails closed and is tested.
1. Decide the T061 contract CR. If accepted, run `/speckit-implement` for T061 and then converge again.
2. Re-approve the stale plan documents and the other features' G3s at the code gate.
3. People run UAT-001 to UAT-014 (simulated), and UAT-015 in sandbox.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/plan.md` | G3 approved | `46a531946b71` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | G4 approved, ticks + Phase 10 | `d75b4034ceeb` |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 + T002 | `953d958fc1e8` |
| `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml` | G3 + T003 | `9b79c7799f97` |
| `specs/009-joiners-movers-and-leavers/contracts/identity-mock-directory-changes.openapi.yaml` | G3 + T048 | `f9f998ddc979` |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | implement run | `8c556f3af3a8` |
| `specs/009-joiners-movers-and-leavers/change-requests.md` | CR-F009-04, -05 | `3dc5c324fb23` |
| `specs/009-joiners-movers-and-leavers/handoff.md` | implement run | `c8f940027b2d` |
| `governance/packs/009-joiners-movers-and-leavers/G5-pack.md` | implement run | `b602aa8abad2` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |

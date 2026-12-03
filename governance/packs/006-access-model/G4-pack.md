# G4 pack — 006-access-model — prepared by agent for human review

**Blocked.** The analysis found **1 critical finding** (C1, constitution P6). Under the skill's rule, a critical finding blocks G4. This pack asks for the decision that unblocks it. This pack does not approve anything.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/006-access-model/tasks.md` | `4dc7f3faa7c002142238753f3cf716d3857c0f72b7c98f24cf7a59ddd1a7afac` |
| `specs/006-access-model/analysis.md` (also `governance/packs/006-access-model/analysis-report.md`) | `43244cf246cc143c5105766f934c3c65d1ffbc6bd60a721b84c9a3228ce1e5cc` |

No stale approvals: G3 passes, and every hash in the tasks.md "Sources used" table matches the current file (**Observed**).

## 2. Summary in five lines

1. There are 114 tasks in 9 phases. Story 5 (test data) is built first, and every build task has a failing test task with a lower number.
2. All 40 requirements (FR-001 to FR-038, NFR-001, NFR-002) and SC-001 to SC-019 have tasks. `check_traceability.py` reported **TRACEABILITY PASSED** (**Observed**).
3. **C1 (CRITICAL)**: the plan's service-identity log write and count-only query rest on constitution **1.2.0** P6. That version exists only as an unapproved proposal on `sdd/R-F-008`. This branch and G1 hold **1.1.1**, whose P6 does not allow it.
4. **HIGH**: H1, `access.repair` is not a SIM §5.2 event type. H2, FR-009's "record's platform owner is the owning team" has no task. H3, T073 edits F-004's contract without a recorded approval of that change request.
5. Four MEDIUM and five LOW findings; none of them blocks.

## 3. Trace coverage

- `check_traceability.py --feature 006 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
- `check_gate.py --baseline`: **Observed** PASSED. `check_gate.py --gate G3`: **Observed** PASSED.
- Coverage is 100% by task. FR-009 is only partly covered (H2).

## 4. Decisions for you

| # | Item | Options |
|---|---|---|
| 1 | **C1**: constitution P6 on this branch is 1.1.1 | (a) Approve constitution 1.2.0 at G1 (R-F-008), merge it to `main`, and bring it onto `sdd/F-006`. Then T002 and T103 cite 1.2.0 P6, with no other change. (b) Change the design so every write acts as the user. This needs a spec change, because FR-015 then cannot log a user with no role. |
| 2 | **H1**: repair event type | (a) Use SIM's `admin.action` with `repair=` in `detail`. The plan, data-model AM-16, T013 and T066 change. (b) Raise G02 to add `access.repair` to SIM §5.2. |
| 3 | **H2**: FR-009 platform owner | (a) Add a record-owner check to T107, to T078's sandbox mode and, in simulated mode, to T055. (b) Name the DEC-F005-02 feature as carrier in T111. |
| 4 | **H3**: F-004 contract change (T073) | Record in the G4 notes that the additive optional `identity.repairAdministratorGroupId` (DEC-F006-10, ADR-001) and the overage app-registration change request are approved. Otherwise the implementer may stop at T073. |

The MEDIUM items (M1 end-early roles, M2 seeded-user count, M3 T100 never seen to fail, M4 F-008 role identifiers) can be fixed in the same pass.

Still owed and not due at this gate: DEC-F006-17 (real Dataverse solution, next replanning); DEC-F006-04 shape confirmation (before sandbox); F-010 merge order (before G5); DEC-F006-18 dependency-cruiser rule (a person installs `pipeline/proposed/F-006-layering-rule.md`).

## 5. Process note

**Observed**: `specs/006-access-model/`, `governance/approvals/006-access-model/`, `governance/packs/006-access-model/` and `pipeline/proposed/F-006-layering-rule.md` are untracked, and `docs/architecture/architecture.md` is modified. Commit them on `sdd/F-006` before implement, so that the G4 hashes refer to committed files. I did not commit.

## 6. Agent self-check

- Files written: `specs/006-access-model/analysis.md`, `governance/packs/006-access-model/analysis-report.md` and this pack. `spec.md`, `plan.md` and `tasks.md` are unchanged.
- **Not run**: `.specify/scripts/bash/check-prerequisites.sh` (it needed an approval); Spectral (G3 decision 6).
- Read outside this checkout's working tree: `git show` of `.specify/memory/constitution.md` on `main` and `sdd/R-F-008`, used only to establish C1.
- Stop events: none. INJECTION-SUSPECT: none.

Waiting for human decision on G4.

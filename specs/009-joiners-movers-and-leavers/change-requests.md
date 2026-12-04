# Change requests — F-009 Joiners, movers and leavers

**Ready for review.** Two change requests (F14, `governance/templates/F14-change-request.md` v2.1.0), each raised and
accepted in convergence feedback 1 (`review/convergence-feedback-1.md`, items 2 and 3). Both are built on this branch.
CR-F009-01 to CR-F009-03 were raised at plan stage and are recorded in `plan.md` and ADR-004/ADR-006. Labels:
**Source** (with id), **Decision**, **Observed**, **Inferred**, **Assumption**.

---

# Change request CR-F009-04 — a support administrator views business records only while elevated (G02)

- **Raised by** and date: implementer agent session (G02 stop, "Waiting for a person" in `implementation-notes.md`),
  2026-12-04.
- **What changes** (IDs, files): F-006 decision D5 as built in `packages/access-model/role-rights.ts`; F-006's
  decision (`decide-action.ts`), allowed areas (`areas.ts`) and user access (`user-access.ts`); F-009's support step
  (`services/bff/src/directory-access/support-access.ts`, `access/access-request.ts`, the documents gateway).
- **Why**: two approved sources disagreed.
  - **Source** F-009 FR-026 and Story 6 scenario 2: during an active elevation the support administrator is admitted
    "with the elevation's scopes and sensitivity levels".
  - **Source** F-006 D5 (`role-rights.ts`): "The hub administrator, compliance reviewer and support administrator hold
    no right on the business class." With no `view` grant, replacing scopes and clearance opened nothing.
- **Decision** (product owner, as the F-006 owner, convergence feedback 1 item 2, 2026-12-04): option (a), view only.
- **Before**: `support_admin.view = [technical, configuration]`. An elevated support administrator reached 0 business
  records (**Observed** at the time: ELV-02, ELV-03 open half and ELV-05 failed `expected [] to deeply equal [ …(3) ]`).
- **After**:
  - `support_admin.view = [technical, configuration, business while-elevated]`. A new grant condition
    `while-elevated` holds only when the request's access carries `elevatedForSupport: true`.
  - Only F-009's support step sets that mark, and only when F-008's check answers `elevated` for this request. The
    request's scopes and clearance are then replaced by the elevation's. Access worked out from the token's groups never
    carries the mark.
  - `grantHeld` is asked by the role step before the store call and by the allowed areas, so a support administrator
    with no elevation is refused before the store is asked and is shown no business area.
  - No `export`, `create`, `edit`, `approve` or `delete` grant on the business class was added. Export by an elevated
    administrator gets F-006's missing-record reply (`not_found`), and storing or moving a document is refused
    `not_allowed` with 0 CON-05 calls.
- **Tests** (**Observed** passing, 2026-12-04): `tests/unit/access-support-elevation.test.ts` (7);
  `tests/integration/f009-elevation.test.ts` (17: elevated → the elevation's records and documents; not elevated,
  ended or never approved → 403 `not_allowed`, no `record.read`; export refused; the F-008 record and SIEM mock block);
  F-006's access suites pass unchanged apart from the new cases (full `npm test`, 552 files).
- **Gates to re-approve**: F-006 G3 (access model) at the code gate; F-009 G5.

---

# Change request CR-F009-05 — the scenario engine plays a planned change record (G03)

- **Raised by** and date: implementer agent session (G03 stop, "Waiting for a person"), 2026-12-04.
- **What changes** (IDs, files): F-043's generated cast (`data/synthetic/simulation-cast.ts`,
  `contracts/simulation-cast.schema.json`), its event catalogue and scenario schema (`mocks/scenario-engine/event-catalogue.ts`,
  `types.ts`, `contracts/scenario.schema.json`, `contracts/mock-control-extensions.openapi.yaml`); the identity mock's
  engine intake (`mocks/identity/identity-engine-intake.ts`); the engine's run for a seedless backend
  (`mocks/scenario-engine/mock-control-client.ts`, `mocks/shared/run-manager.ts` `systemIdForSeed`).
- **Why**: SC-009 asks for one engine run that plays every change kind of FR-019. **Observed** before: the cast held 9
  people and none of the pack's change users or support administrators (`unknown-person`). `identity.change` had only
  joiner, mover and leaver, so FR-019 items 6 to 8 could not be played.
- **Decision** (product owner, as the F-043 owner, convergence feedback 1 item 3, 2026-12-04): option (a), additive.
- **Before**: cast of 9 (`PERSON-001` to `-009`); `identity.change` actions `joiner | mover | leaver`; the engine asked
  mock control for a seeded `sys-012` run, which does not exist.
- **After**:
  - The generator adds every change record's user and the two seeded UST support administrators to the cast. They are
    marked with role `directory-change-user` or `support-administrator` and use the identity seed's own
    simulation-domain address (a third, additive address form in the cast schema).
  - `identity.change` gains action `planned` (`user`, `change`: `^CHG-SIM-[0-9]{3}$`). The identity intake plays that
    change record by id and refuses an unknown id, a history record or a user mismatch.
  - The engine makes a seedless run for SYS-012, as F-008's own tests do.
  - `systemIdForSeed("seedless-sys-012")` now answers `SYS-012`, so the engine's `pam.request` reaches the privileged
    access mock's intake. **Observed**: before this fix every elevation step was `target-not-present` (501).
  - The generated files in `tests/scenarios/f009/`: `every-change-kind.yaml` and four `elevation-*.yaml` (T048).
- **Tests** (**Observed** passing, 2026-12-04): `tests/unit/f009-engine-planned-change.test.ts` (12),
  `tests/integration/identity-engine-intake.test.ts` (13), `tests/integration/f009-engine-seedless-run.test.ts` (3),
  `tests/unit/simulation-cast.test.ts` (11), `tests/unit/f009-pack.test.ts` (25),
  `tests/integration/f009-every-change-kind.test.ts` (8: each of the five run reports 100% actual = expected, result
  `pass`). F-043's suites pass unchanged apart from the new cases (full `npm test`, 552 files).
- **Gates to re-approve**: F-043 G3 (contracts) at the code gate; F-009 G5.

# CR-F023-02 — Access model (F-006): escalation grant, table classes, ring-fencing registry

**Status**: Approved as proposed, as an **interim** approval (plan feedback 1, 7 Dec 2026, coordinator under DLG-001;
DEC-F023-02): `approve` `risk-escalation` for SRIH S&E Lead only; flagged for the security lead's review at G5. **Owning
feature**: F-006 (merged). Additive.

## Part A — Escalation grant (research R-07)
- `packages/access-model/role-rights.ts`: `se_lead` gains `approve` on class `business` with condition
  `risk-escalation`. No other role changes. The condition is decided in `decide-action.ts` as true only for a
  `srih_risk` record (the pattern of CR-F014-06 part A's `unverified-stakeholder`).
- `specs/006-access-model/data-model.md` section 3 (the role rights as data): the new grant.
- No grant row in `mocks/record-store/role-rights-copy.ts`: the mock judges `view` only. Its table classes for the new
  tables are in CR-F023-01.
- F-023 escalates or clears only when `decideAction(user, "edit", risk)` allows **and** (`risk.responsiblePerson ===
  user.hubUserId` **or** `decideAction(user, "approve", risk)` allows with this grant). No F-023 code tests a role name
  (TS-37).

## Part B — Table classes
- `packages/access-model/kind-classes.ts`: `srih_riskescalation`, `srih_escalationevent`, `srih_riskrelation` →
  `business`. A missing class grants nothing (P7 fail closed), so without this row every F-023 write to them would be
  refused.

## Part C — Ring-fencing registry
- `tests/security/ring-fencing-surfaces.ts`: `builtBy` union gains `"F-023"`; F-023's surfaces are a separate list,
  `RISK_SURFACES` (as F-014's `REGISTER_SURFACES`), because F-006's pack names `RING_FENCING_SURFACES` exactly. List in
  `ring-fencing-residency.md`.

## Tests
TS-12 (who may escalate and clear), TS-37 (no role name), TS-03 and TS-04 (registry and probe). F-006's suites stay green.

## Rollback
Revert; without the grant only owners could escalate (fails closed).

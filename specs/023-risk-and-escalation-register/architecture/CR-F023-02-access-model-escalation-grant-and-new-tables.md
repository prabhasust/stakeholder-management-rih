# CR-F023-02 — Access model (F-006): escalation grant, table classes, ring-fencing registry

**Status**: Proposed (G3). **Owning feature**: F-006 (merged). **Decision**: DEC-F023-02 (product owner as F-006 owner;
security lead consulted). Additive.

## Part A — Escalation grant (research R-07)
- `packages/access-model/role-rights.ts`: `se_lead` gains `approve` on class `business` with condition
  `risk-escalation`. No other role changes. The condition is decided in `decide-action.ts` as true only for a
  `srih_risk` record (the pattern of CR-F014-06 part A's `unverified-stakeholder`).
- `mocks/record-store/role-rights-copy.ts`: the same row (the mock's copy).
- F-023 escalates or clears only when `decideAction(user, "edit", risk)` allows **and** (`risk.responsiblePerson ===
  user.hubUserId` **or** `decideAction(user, "approve", risk)` allows with this grant). No F-023 code tests a role name
  (TS-37).

## Part B — Table classes
- `packages/access-model/kind-classes.ts`: `srih_riskescalation`, `srih_escalationevent`, `srih_riskrelation` →
  `business`. A missing class grants nothing (P7 fail closed), so without this row every F-023 write to them would be
  refused.

## Part C — Ring-fencing registry
- `tests/security/ring-fencing-surfaces.ts`: `builtBy` union gains `"F-023"`; F-023's surfaces are added (list in
  `ring-fencing-residency.md`).

## Tests
TS-12 (who may escalate and clear), TS-37 (no role name), TS-03 and TS-04 (registry and probe). F-006's suites stay green.

## Rollback
Revert; without the grant only owners could escalate (fails closed).

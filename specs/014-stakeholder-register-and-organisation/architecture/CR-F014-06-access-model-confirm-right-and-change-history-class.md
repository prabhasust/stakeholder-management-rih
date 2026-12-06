# CR-F014-06 — Access model (F-006): the confirm right in the rights matrix

**Needs input.** Change request on F-006's merged access model, raised by F-014 at the plan stage under plan
feedback 1 item 13. Decision **DEC-F014-14**; owner: product owner as F-006 owner, security lead consulted
(WVR-001); decided at G3. Additive: no existing grant is removed, no role, scope, data class or action is added.

**Plan feedback 2 (5 Dec 2026), item 1:** part B (the store's change history as class `report`, for a compliance
reviewer's history door) is **removed** with that door. Only part A remains. The file keeps its earlier name so the
links to it from other documents still work. The compliance reviewer's history read is designed with F-006 by the
feature named under OI-F014-08.

## Why (Observed in this branch)

| Part | F-014 need | F-006 today | Gap |
|---|---|---|---|
| A | Only SRIH Data Steward who may update the record confirms an unverified record (FR-025, Q4 decided A) | `role-rights.ts` header: "Code reads this table and never branches on a role name"; no grant expresses "confirm" | F-014 would have to test the role name `data_steward` (the plan's earlier `steward_only` rule), a second definition of a right (P3; R-03) |

## Change

| Part | Artifact | Change |
|---|---|---|
| A | `packages/access-model/role-rights.ts` | new `GrantCondition` `unverified-stakeholder`: an Organisation or Person whose `verified` is `false`. `data_steward.approve` gains `on("business", "unverified-stakeholder")`. No other role changes |
| A | `packages/access-model/decide-action.ts` `RecordFacts` | optional `verified`; the condition is met when the table is in `STAKEHOLDER_TABLES` and `verified === false` |
| A | `services/bff/src/access/record-facts.ts` | `factsOf` reads `verified` |
| A | records mock `role-rights-copy.ts` | the same grant in its copy (early warning only) |

The confirm door asks `decideAction(user, "approve", facts)` and `decideAction(user, "edit", facts)`. It does not test
a role name. `kind-classes.ts` is not changed.

## Options considered

1. **A grant condition on the existing `approve` action (chosen).** Uses the matrix as it is meant to be used; no
   change to F-006's public `Action` enum.
2. A new action `confirm`: changes F-006's public `Action` enum, `allowedActions` and every contract that references
   it (a public interface change). Rejected as larger.
3. A role-name check in F-014, with a recorded reason: what the plan had; rejected by plan feedback 1 item 13.

## Effects to check

- `getMyAccess` (`areas.ts`) lists `approve` under `business` for SRIH Data Steward; no area depends on `approve`, so
  the areas are unchanged. The F-006 access answer key's `actions` entry for the data steward changes by that one
  value; every other answer stays as it is.
- `allowedActions` on an unverified stakeholder includes `approve` for a data steward; the register screens use
  `registerActions.mayConfirm`, not `allowedActions`, for the button.

## Tests (F-014 task, test first)

- A: every role × confirm on an unverified person and organisation → allowed only for a data steward who may edit
  it; on a verified record → `approve` refused for every role; the F-006 access answer key passes with the one
  changed value.

## Rollback

Revert this CR's commits. The confirm door then refuses every user (fail closed); nothing else changes.

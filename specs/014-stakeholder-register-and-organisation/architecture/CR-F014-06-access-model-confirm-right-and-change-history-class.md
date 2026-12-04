# CR-F014-06 — Access model (F-006): the confirm right and the change-history class in the rights matrix

**Needs input.** Change request on F-006's merged access model, raised by F-014 at the plan stage under plan
feedback 1 items 3 and 13. Decision **DEC-F014-14**; owner: product owner as F-006 owner, security lead consulted
(WVR-001); decided at G3. Additive: no existing grant is removed, no role, scope, data class or action is added.

## Why (Observed in this branch)

| Part | F-014 need | F-006 today | Gap |
|---|---|---|---|
| A | Only SRIH Data Steward who may update the record confirms an unverified record (FR-025, Q4 decided A) | `role-rights.ts` header: "Code reads this table and never branches on a role name"; no grant expresses "confirm" | F-014 would have to test the role name `data_steward` (the plan's earlier `steward_only` rule), a second definition of a right (P3; R-03) |
| B | The raw change history (class `security`) is shown to compliance reviewers only (data-classification-privacy-standard v2.4.0; DEC-F014-13) | `kind-classes.ts` maps `srih_accesslogentry` to `report`; the compliance reviewer holds `view` on `report`; no row for the store's audit | the history door would have to test a role name, as the access-log route does with its reader constant |

## Change

| Part | Artifact | Change |
|---|---|---|
| A | `packages/access-model/role-rights.ts` | new `GrantCondition` `unverified-stakeholder`: an Organisation or Person whose `verified` is `false`. `data_steward.approve` gains `on("business", "unverified-stakeholder")`. No other role changes |
| A | `packages/access-model/decide-action.ts` `RecordFacts` | optional `verified`; the condition is met when the table is in `STAKEHOLDER_TABLES` and `verified === false` |
| A | `services/bff/src/access/record-facts.ts` | `factsOf` reads `verified` |
| A | records mock `role-rights-copy.ts` | the same grant in its copy (early warning only) |
| B | `packages/access-model/kind-classes.ts` | row `audit: "report"` (the store's change history), beside `srih_accesslogentry` |
| B | records mock | the change-history read allowed to the compliance reviewer persona only, by the same class rule |

The confirm door asks `decideAction(user, "approve", facts)` and `decideAction(user, "edit", facts)`; the history door
asks for `view` on the `audit` kind before any record is read. Neither tests a role name.

## Options considered

1. **A grant condition on the existing `approve` action, and a class row (chosen).** Uses the matrix as it is meant
   to be used; no change to F-006's public `Action` or `KindClass` enums.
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
- B: `view` on `audit` → allowed only for the compliance reviewer; every business role refused at the role step.

## Rollback

Revert this CR's commits. The confirm and history doors then refuse every user (fail closed); nothing else changes.

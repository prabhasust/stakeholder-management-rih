# CR-F014-04 — Access model (F-006): internal people are read by all, changed by no user

**Needs input.** Change request on F-006's merged access model, raised under G2 decision 1 ("If F-006 has no such
scope, the plan raises a change request against F-006 instead of inventing one"). Decision **DEC-F014-04**; owner:
product owner as F-006 owner, security lead consulted (WVR-001); decided at G3.

## Why (Observed)

- The scope exists: `Scope` includes `hub-wide` (`packages/access-model/vocabulary.ts:17-20`), visible to every role
  holder whose `hubWideClearance` (default `general`) meets the level (`visibility.ts:12`). So "every signed-in hub
  user may read" holds for a `hub-wide`, `general` record. **No new scope is defined.**
- "But not change" does not hold: `decideAction` applies the normal grants, so SRIH S&E Lead and SRIH Data Steward
  could edit or archive an internal person, and its paired user holds "own" rights through `responsiblePerson`
  (`decide-action.ts:59-61`). That is an access rule, so it belongs in F-006's one decision (constitution P7).

## Change

| Part | Artifact | Change |
|---|---|---|
| A | `packages/access-model/decide-action.ts` `RecordFacts` | optional `personType` |
| A | `decideAction` | for `table === "contact"` and `personType === "internal"`: `create`, `edit`, `delete` → refusal `directory_owned` (receipt `action`) for every user; `view` unchanged |
| A | `services/bff/src/access/record-facts.ts` | `factsOf` reads `personType` (and the proposed fields on create) |
| A | `vocabulary.ts` `RefusalReason` | add `directory_owned` |
| A | records mock `role-rights-copy.ts` | the same rule in its copy (early warning only) |
| B | `tests/security/ring-fencing-surfaces.ts` | `builtBy` type accepts `"F-014"` (registry of surfaces; F-014 adds its rows) |

The directory-sync identity is not a user and is not decided by `decideAction`; RS-18 (CR-F014-01 part C) limits it.

## Tests

Every role × {create, edit, delete} on an internal person → refused `directory_owned`; view by every business role at
`general` → allowed; the F-006 access answer key passes unchanged for every other record.

## Rollback

Revert; internal people become editable by S&E Lead, Data Steward and their own user. F-014's domain refusal
(FR-011) still refuses through the register doors.

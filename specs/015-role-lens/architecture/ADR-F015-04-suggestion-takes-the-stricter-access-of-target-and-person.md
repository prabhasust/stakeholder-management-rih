# ADR-F015-04 — A role suggestion names its person and takes the stricter access of interaction and person

**Status**: Built in the mock at the implement stage (11 Dec 2026); was Proposed at plan stage. **Not proved on the real store** (DEC-F015-03: see `evidence/sandbox-handoff.md`). Approval stays with its approvers at G5. **Decides OI-F015-07.** Approvers: architect and security lead at G3, with the
compliance owner for the D14 assessment. **Source**: FR-010, FR-014, Story 5 sc. 11, SC-004; constitution P7; research R-10.

## Context
A suggestion log entry (`srih_aisuggestion`) takes its access from its target record alone (`child-of`). Its person is
inside the text of `suggestedValue`, so the store cannot hide the entry from a reader who may open the interaction but
not the person. FR-014 requires every reader (screens, routes, reports, exports, AI sources) to give the person and role
only to a user who may open both, before and after the outcome. Reports and AI sources read the store, not the backend.

## Decision
- Add the lookup column `suggestedPerson` to `srih_aisuggestion` (required when `field` is `roles`); a role suggestion's
  `suggestedValue` holds only the role id.
- New store rule **RS-31**: a row with `suggestedPerson` set takes the stricter sensitivity of its target and its person,
  and their shared scope or both scopes (as RS-03 for a link), and is hidden with its target when that is another user's
  draft (as RS-20). The real rule is reviewed by the security lead before it is built (DEC-F015-03); the records mock
  copies it as early warning (NFR-INT-11).
- RS-31 refuses a role suggestion with no person, a later change of its person or target, and a change to a recorded
  outcome.
- **A later scope or sensitivity change keeps the rule**: `srih_ChangeScopeAndSensitivity` re-sets by RS-31 every
  suggestion whose target **or** suggested person moves (today it copies the target's values and never looks at the
  person). The real action is reviewed with the rule (DEC-F015-03).
- The backend also checks, as the user, that the person opens before showing a suggestion (defence in depth).
- F-020 writes `suggestedPerson` when it creates a role suggestion (OI-F015-06, carried to F-020).
Change request: CR-F015-03 part A (canonical schema, table rules, CON-08, records mock, Dataverse column).

## Options considered
1. **Store rule on a person column (chosen)**: binds every reader, including later report, export and AI sources.
2. Backend-only check: binds only the backend's doors; F-027 and F-028 would need their own copy (against P3, P7).
3. Person encoded in `suggestedValue` text: the store cannot apply access to text.
4. A separate table for role suggestions: a second log beside FS 5.2's `srih_aisuggestion`.

## Consequences
A schema change on a merged table (additive column, new rule): a G3 change request. The mock result is early warning
only; proof comes from the real store in sandbox (a person, NFR-INT-11).

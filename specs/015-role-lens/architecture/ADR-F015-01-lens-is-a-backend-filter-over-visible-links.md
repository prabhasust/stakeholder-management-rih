# ADR-F015-01 — The lens is a backend filter over links read as the user

**Status**: Built in simulated mode at the implement stage (11 Dec 2026); was Proposed at plan stage. Approval stays with its approvers at G5. **Source**: FR-001, FR-004, FR-009, FR-010; research R-03, R-05, R-06.

## Context
The lens must narrow every list of the six record types to records where someone held a chosen role, counting only
links the user may open, before any cut or page, and never storing the result (FR-001, FR-004, FR-010). Links take the
stricter access of their record and person (RS-03), so a user may open a record but not all its links.

## Decision
- The backend-for-frontend works out the match at request time over links it reads **as the signed-in user** through
  CON-08. One shared module, `services/bff/src/role-lens/` (`lens-input.ts` validates the two parameters; `lens-match.ts`
  holds I-LENS-1; `lens-choices.ts` builds the offered roles), is used by every list door.
- The timeline reuses F-016's existing role post-filter (`interaction-entry-kind.ts:110-114`), adding the lens roles to
  it; no second predicate.
- The person and organisation "Summary" lists get one new door, `listLinkedRecords`; the paged lists take two query
  parameters.

## Options considered
1. **Backend filter over visible links (chosen)**: hidden links never reach the backend's result, so nothing can count
   them; one rule in one module.
2. Filter in the browser: the backend cuts lists at 100 and pages them, so the browser would filter a cut list (breaks
   SC-001), and it would need every link.
3. An OData `any()` filter in each store query: fastest at scale, but the Dataverse form on a polymorphic lookup is
   unproved (same gap as OI-F016-01); kept as OI-F015-08 for F-021 to F-024.
4. A stored "roles held" field on each record: forbidden by FR-001 ("MUST NOT be stored") and drifts from the links.

## Consequences
Extra store reads per filtered list (budgets in `nfr-verification-plan.md`). Later list features call the same module.

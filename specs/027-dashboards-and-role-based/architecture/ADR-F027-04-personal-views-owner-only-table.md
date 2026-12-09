# ADR-F027-04: Personal views are rows of an owner-only Dataverse table

**Ready for review (G3).** **Status:** Proposed. **Owner:** architect; security lead. **Date:** 2026-12-09. **Source:**
FR-021 to FR-023; A-09, A-12; D12; P20; F-018 CR-F018-02 A (owner-only rule, records mock RS-21); DEC-F027-15;
CR-F027-01, CR-F027-02.

**Context.** A personal view (a named set of filters on one list, with an optional chart column) must be private to its
owner, the hub administrator included, survive across sessions and devices, and be an access-controlled surface (A-12).
Custom components keep no business records (D12).

**Decision.** A new table `srih_personalview` (canonical `personal-view`, `data-model.md` §8.1) with
`x-owner-column: responsiblePerson`, so F-018's owner-only rule (`isAnotherUsersRow`, RS-21) applies to every read and
write. Kind class `business` with a new grant condition `personal-view` giving `view`, `create`, `edit` and `delete` to
the six business roles only. Scope `hub-wide` and sensitivity `general`, set by the backend. Saved values that name a
record are stored as ids with their table and re-checked as the owner on every reopen (§8.2). Delete is archive.

**Consequences.** One generic rule protects the table; the hub administrator, compliance reviewer and support
administrator cannot keep or see personal views. Two change requests on merged features (F-005, F-006). The table holds
only F-027 rows, so a rollback archives them first.

**Alternatives.** Browser storage (refused: not private on a shared device, not across devices, outside the access
rule); the `srih_setting` table (refused: configuration rows readable by every role holder); Dataverse's own personal-view
entity (refused: it holds model-driven queries the hub's lists do not use, and the records mock does not copy it).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `packages/access-model/visibility.ts`, `kind-classes.ts`, `role-rights.ts` | F-006, F-018 | not hashed (read for names) |

# ADR-F034-06: Manual measure results in an append-only table (CR-04)

**Status:** Proposed (G3). **Owner:** architect. **Date:** 2026-12-08.

## Context

FR-027 lets the hub administrator enter a result for the six-week question and the permission tests: met or not met, the date, who checked, and a note. The page shows the latest result. Every result is kept and logged, and none is overwritten.

## Decision

1. **New table `srih_measureresult`** with the fields of `data-model.md` §6, class `totals` (administrator create and view only).
2. **Never changed or deleted:** the BFF has no change door, and the store refuses a change or delete (mock rule RS-22). The real store's security role grants create and read only. That role is DEC-F005-02's solution feature.
3. **"Who checked" is text,** 1 to 200 characters. The administrator holds no business rights and cannot read the people list.
4. **The door is `POST /api/v1/admin/success-measures/{measure}/results`.** It is logged with values (CR-05) and sends `admin.action` (CR-02).

## Consequences

- **The history is in the store and in the log,** and the page shows the latest.
- **A typed name is personal data** (general-personal). In the pack it is an invented seeded user's name, and D12 covers it.

## Alternatives considered

- **Setting rows.** Overwritten on each change, against FR-027.
- **The access log only.** The administrator cannot read it, so the page could not show the latest.
- **A hub user reference.** It needs a people read the administrator does not have.

## Sources

Spec FR-027 (G2 `b3e4a85065f0`); `packages/access-model/role-rights.ts:85-92` (Observed).

Ready for review

# Impact of spec gate feedback 1

## Files in this feature

No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `tasks.md` or `analysis.md` exists yet, so nothing downstream is out of date. `checklists/requirements.md` and `governance/packs/018-capture/G2-pack.md` were refreshed with this change. `reviews/spec-review.md` (pass 1) reviewed the earlier `spec.md`.

## What the plan must now carry

| Change | Earlier feature touched | Spec |
|---|---|---|
| CON-03: shared meeting identity; read one chosen event for a user not opted in (change request) | F-017 | FR-020, FR-038, OI-09 |
| Owner-only capture items in the access rule and record store mock | F-006, F-005 | FR-041, OI-10 |
| New fields and records: note text, shared identity, pointer, opt-in, read point, rate record, waiting references | F-005 (schema, ADR) | FR-019, FR-027, A-02 |
| Shared identity on the interaction; "note" source type | F-016 | FR-020, Story 6 sc. 3 |
| Outlook add-in package and its sign-in registration | F-004 | FR-039, OI-02 |
| No calendar subscriptions or notifications; matching only on the signed-in app's request | F-012, F-017 (operations unused) | FR-009 |
| Retry for "label not applied" without a label call (may need a CON-05 change) | F-007 | FR-021 |
| Profile page; "Capture" in the phone bottom bar | F-010 | FR-006, FR-026 |

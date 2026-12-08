# Impact of tasks gate feedback 1 (8 Dec 2026)

- `spec.md`, `plan.md`, `data-model.md`, `contracts/` and `test-strategy.md` are unchanged.
- `tasks.md` changed (no new task, no renumbering). `analysis.md`, its copy under `governance/packs/018-capture/`,
  `traceability.md` and the G4 pack were refreshed to match.
- `reviews/tasks-review.md` (pass 1) reviewed `tasks.md` before these changes.
- The added test assertions (access refusals at confirm, kept replies, meeting review, body scan, T-18 limits) are held
  in `tasks.md` only; `test-strategy.md` does not list them.

# Impact of plan gate feedback 2 (8 Dec 2026, history)

- `spec.md` is unchanged. No `tasks.md` or `analysis.md` exists, so nothing later is out of date.
- Plan, data model, contracts, quickstart, research, ADR-F018-02 to -04, change requests, test strategy, threat model,
  privacy, ring-fencing, NFR plan, checklists, architecture §16 and the G3 pack were updated.
- **For tasks**: TS-48 and TS-49 are new; the calendar matching switch comes before any matching or opt-in task; if the
  security lead says yes, one task sets the constant to `true`.
- **For the next spec edit**: FR-041 and Story 3 sc. 17 are amended for the opt-in table **if the security lead says
  yes** (DEC-F018-27). The file cap no longer departs from FR-021; the caps on people remain against FR-004 and FR-011.
- **Not delivered while DEC-F018-27 has no yes**: FR-006, FR-008, FR-009, FR-012, SC-002 (built and tested, not
  switched on).

# Impact of plan gate feedback 1 (8 Dec 2026, history)

- `spec.md` is unchanged. No `tasks.md` or `analysis.md` exists, so nothing later is out of date.
- The G3 pack, `docs/architecture/architecture.md` §16, the threat model, privacy, ring-fencing, connector, cost and NFR
  documents were updated with the plan. `reviews/plan-review.md` (pass 1) reviewed the files before these changes.
- **For tasks**: TS-47 is new; 16 operations; the Outlook add-in tasks depend on the DEC-F018-13 answer, and
  `readChosenEvent` on DEC-F018-05, both due at G3.
- **For the next spec edit** (no re-approval asked now): FR-041 and Story 3 sc. 17 (opt-in labels, if DEC-F018-27 is
  approved) and the narrowed opt-in rule; the caps of DEC-F018-15 against FR-004, FR-011 and FR-021.

# Impact of spec gate feedback 1 and 2 (history)

## Files in this feature

No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `tasks.md` or `analysis.md` exists yet, so nothing downstream is out of date. `checklists/requirements.md` and `governance/packs/018-capture/G2-pack.md` were refreshed with this change. `reviews/spec-review.md` (pass 2) reviewed the `spec.md` before feedback 2 was applied.

## What the plan must now carry

| Change | Earlier feature touched | Spec |
|---|---|---|
| CON-03: shared meeting identity; read one chosen event for a user not opted in (change request) | F-017 | FR-020, FR-038, OI-09 |
| **N1 interim**: F-016's write door accepts a "calendar event" source only from the confirming user's own capture item for that meeting; "View source" stays unavailable for meetings (DEC-F016-09, CR-F016-06 not taken up) | F-016 (write door) | FR-016, OI-11 |
| Owner-only access rule and record store mock for capture items, opt-in records, read points, rate records and waiting attachment references, each with scope and sensitivity | F-006, F-005 | FR-041, OI-10 |
| Access-log entry for reads of restricted or ring-fenced capture records | F-008 | FR-045 |
| "Add notes" needs the column profile | F-006 (setting) | FR-025, FR-042 |
| "Already recorded" check again at confirm | F-016 | FR-020 |
| New fields and records: note text, shared identity, pointer, opt-in, read point, rate record, waiting references | F-005 (schema, ADR) | FR-019, FR-027, A-02 |
| Shared identity on the interaction; "note" source type | F-016 | FR-020, Story 6 sc. 3 |
| Capture's confirm is refused outside simulated mode wherever F-016's is (DEC-F016-CR09), so a person cannot run confirm in the sandbox until its conditions are met | F-016 | FR-016 |
| Outlook add-in package and its sign-in registration | F-004 | FR-039, OI-02 |
| No calendar subscriptions or notifications; matching only on the signed-in app's request | F-012, F-017 (operations unused) | FR-009 |
| Retry for "label not applied" without a label call (may need a CON-05 change); document shown only to the confirming user until labelled | F-007 | FR-021 |
| Profile page; "Capture" in the phone bottom bar | F-010 | FR-006, FR-026 |

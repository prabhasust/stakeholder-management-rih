# Changes made to spec.md at the plan gate (F-012)

**Source**: `review/plan-feedback-1.md`, decision DEC-F012-05 (option b), 2026-12-01. The spec is re-approved at this gate (G2 record `c8719ebfe1dd` covers the earlier text, spec hash `6f912603a308`).

| # | Where in `spec.md` | Before | After | Why |
|---|---|---|---|---|
| 1 | US2 scenario 8 | The run history records the discard, the reason and when, with a reference to the audit record | The run history records the discard, a fixed reason category and when, with a reference to the audit record; the free text of the reason is kept only in the audit log | DEC-F012-05 |
| 2 | FR-004 | Run history holds a reference to the audit record for a send-back or discard | Same, plus: for a discard a fixed reason category; the free-text reason is kept only in the audit-log record | DEC-F012-05 |
| 3 | SC-008 | Discards appear in the audit log with the person's identifier and in the run history with a reference | Discards appear in the audit log with the person's identifier and the free-text reason, and in the run history with a reference, a fixed reason category and no identifier of a person | DEC-F012-05 |

Nothing else in `spec.md` changed. FR-005 and the Actors table still say "discards it with a recorded reason"; this stays true (the category is recorded in both places, the text in the audit log).

Downstream files changed to match: `contracts/job-control.openapi.yaml` (`DiscardRequest`, `DiscardReasonCategory`, `HeldAsideAction`), `contracts/job-events.schema.json` (`AuditRecord`), `data-model.md`, `threat-model.md` P-05, `test-strategy.md` TS-14, `ring-fencing-residency.md` point 2, `docs/architecture/architecture.md` S5.

**Proposal for the product owner**: the five category values (`duplicate-of-another-item`, `source-record-withdrawn`, `source-data-unusable`, `no-longer-needed`, `other`) are the agent's; change the list if the business needs others.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/review/plan-feedback-1.md` | Feedback 1 | see G3 pack |
| `governance/approvals/012-background-service-and-scheduled/G2.yaml` | 2026-12-01 | `c8719ebfe1dd` |

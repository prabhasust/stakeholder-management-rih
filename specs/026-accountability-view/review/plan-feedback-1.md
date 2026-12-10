# plan gate feedback #1

G3 (plan) returned for one revision for F-026 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 1): Show all n in the table can open a different set from the n it states. Under the rule that column replaces status, the Open column link with status due-soon opens the whole Open column. Fix: column replaces status only when status is all-open, and status applies in every other case (or the Closed column link sends status=all). Update data-model.md section 5, the contract (ColumnFilter, StatusFilter), ADR-F026-03 decision 5, research R-04, DEC-F026-01, TS-09 and the answer key so the count shown always equals the rows the link opens (FR-009, Story 3 sc. 3).

Also fix (Worth fixing of the review):
1. Threat model: add a row for the cursor (replayed by another user or edited) with its control, the cursor bound to the user and the query as F-013 does, and a pass and fail test; and a row for an unknown, repeated or oversized query parameter.
2. Threat model: one line on mock confusion (E03 check 10): F-026 adds no mock, mock tokens work only on mocks, and the records mock is never deployed to a client.
3. List package.json in the source tree and the simplicity check (new script test:perf:accountability, extended generate:api-types).
4. nfr-verification-plan.md: one line that sandbox timing of the up to 31 sequential store pages is a person run, with the parallel option named if it is slow.
6. State in one line how the UI address names (view=table, column) map to the contract (arrange=column, column).
7. Say distinct items in the Scale row of the plan.

Item 5 (the access log records every restricted row read, up to 1,000 per table, even when not shown) stays as disclosed. It errs towards more logging; the coordinator carries it to the product owner as security lead at the code gate.

Note: F-025 and F-027 also plan pack 2.17.0. The pack version is settled at merge time in merge order; keep the version a single value that is easy to change.

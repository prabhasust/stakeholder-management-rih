# Spec changes after G2: F-042

The spec was approved at G2 on 2026-12-05 at SHA-256 `497fee7cf753…` (`governance/approvals/042-data-warehouse-database-and/G2.yaml`). The plan stage changed it only as listed below. G2 is therefore stale by design, and approving G3 re-approves the spec.

| # | Where | Change | Why |
|---|---|---|---|
| 1 | Clarifications, spec feedback 2 session, A-07 line | "hub-wide clearance Sensitive" is replaced. The executive is now named as cleared to Sensitive in Network and Sensitive in Retail-facing, the file holds no hub-wide clearance, and the pack version reads 2.10.0 | G2 approval note, item 2 |
| 2 | US1-3 | Adds a paragraph. With the executive cleared to Sensitive, the requester's access removes restricted records before the connector's filter. So the filter is also tested (a) as a seeded executive cleared to Ministerial – restricted (pack level `restricted`) in both scopes, and (b) with the 4 plants given to the connector directly | G2 approval note, item 1 |
| 3 | SC-003 | States which runs measure the connector's own filter: the restricted-cleared executive, and the plants given directly. Runs as the Sensitive executive do not count | G2 approval note, item 1 |
| 4 | US3-2 | Adds one sentence: the 4 reporting plants are given to the reporting connector directly | Consistency with SC-003, which covers both targets (G2 note item 1) |
| 5 | US4-17, FR-028 | "when the plan starts" becomes "when the implement stage starts". The observed base version is 2.10.0, giving 2.11.0, and is re-read before the generator is changed | **Observed**: the base moved from 2.5.0 to 2.10.0 between specify and plan (F-017, F-014, F-019, F-050 and F-028 each took a minor). The rule stays the same: one minor above the base. Fixing the number at plan stage would go stale again before implement (as it did for F-007 and F-028) |

No requirement, acceptance outcome or success criterion is widened. No `[NEEDS CLARIFICATION]` marker is added.

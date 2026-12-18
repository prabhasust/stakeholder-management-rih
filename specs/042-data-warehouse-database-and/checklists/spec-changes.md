# Spec changes after G2: F-042

The spec was approved at G2 on 2026-12-05 at SHA-256 `497fee7cf753…` (`governance/approvals/042-data-warehouse-database-and/G2.yaml`). The plan stage changed it only as listed below. G2 is therefore stale by design. Rows 1 to 5 are the plan-stage edits; rows 6 to 12 follow plan feedback and are for the product owner to re-approve at G2, with the plan.

| # | Where | Change | Why |
|---|---|---|---|
| 1 | Clarifications, spec feedback 2 session, A-07 line | "hub-wide clearance Sensitive" is replaced. The executive is now named as cleared to Sensitive in Network and Sensitive in Retail-facing, the file holds no hub-wide clearance, and the pack version reads 2.10.0 | G2 approval note, item 2 |
| 2 | US1-3 | Adds a paragraph. With the executive cleared to Sensitive, the requester's access removes restricted records before the connector's filter. So the filter is also tested (a) as a seeded executive cleared to Ministerial – restricted (pack level `restricted`) in both scopes, and (b) with the 4 plants given to the connector directly | G2 approval note, item 1 |
| 3 | SC-003 | States which runs measure the connector's own filter: the restricted-cleared executive, and the plants given directly. Runs as the Sensitive executive do not count | G2 approval note, item 1 |
| 4 | US3-2 | Adds one sentence: the 4 reporting plants are given to the reporting connector directly | Consistency with SC-003, which covers both targets (G2 note item 1) |
| 5 | US4-17, FR-028 | "when the plan starts" becomes "when the implement stage starts". The observed base version is 2.10.0, giving 2.11.0, and is re-read before the generator is changed | **Observed**: the base moved from 2.5.0 to 2.10.0 between specify and plan (F-017, F-014, F-019, F-050 and F-028 each took a minor). The rule stays the same: one minor above the base. Fixing the number at plan stage would go stale again before implement (as it did for F-007 and F-028) |

## After plan feedback 1 and 2 (2026-12-08): for the product owner at G2

Rows 6 to 13 apply the product owner's plan-gate decisions (row 13 is from plan feedback 3). Every one narrows what is sent or adds a check.

| # | Where | Change | Why |
|---|---|---|---|
| 6 | Clarifications: new "plan feedback" session; Q4 | Retail-facing (ring-fenced) records stay in the seeds only as records that must never be received. Loads and pushes are exports; a push is a full snapshot | **Decided (PF1)**: the data classification standard outranks Q4 |
| 7 | FR-026, US4-13 | The warehouse and reporting seeds mark restricted, ring-fenced and opinion-holding records as never received | Same |
| 8 | FR-001, US1-1, US1-10 | A load needs the export right, is logged, and leaves out restricted, ring-fenced and opinion-holding records | **Decided (PF1)** B2, ring-fence, B6 |
| 9 | FR-009, US3-7 | A push needs the export right and is a full snapshot; a person who may not see the audience is refused with no call; a person who may, with no rows, empties the dataset | **Decided (PF1)** B2, B7 |
| 10 | FR-012, US1-3 | A record holding an opinion value is left out whole | **Decided (PF1)** B6 |
| 11 | FR-029, US5-2 | The answer key holds a checksum over values that do not change between runs | **Decided (PF1)** B5 |
| 12 | Scope coverage table | Adds FS-ACC-02, FS-ACC-08, NFR-SEC-L01, NFR-SEC-D05 | **Decided (PF1)** B2 |
| 13 | FR-009, new US3-8; open items table (OI-01 row) | A push is refused, logged, with no call, when the export right removes any record inside the report's audience. The open-items row for OI-01 records DEC-F042-OI01 (nothing approved yet; due before any sandbox run) | **Decided (PF3)** N2; **DEC-F042-OI01** (N1) |

No requirement, acceptance outcome or success criterion is widened. No `[NEEDS CLARIFICATION]` marker is added.

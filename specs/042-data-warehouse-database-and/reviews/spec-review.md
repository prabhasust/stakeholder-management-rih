# Independent review: spec gate

Pass: 3

Reviewed: `specs/042-data-warehouse-database-and/spec.md` (sha256 `497fee7cf753…`), `clarifications-pending.md` (`a631814f48df…`), `review/impact.md`, `governance/packs/042-data-warehouse-database-and/G2-pack.md` (revision 3). Checked against pass 2 of this review, `review/spec-feedback-2.md` (FB2), E01 and the baseline. The pack's hashes for `spec.md` and `clarifications-pending.md` match the files (**Observed**). Relied on `check_gate.py --gate G0 --gate G1` passing (**Observed**, waiver WVR-001 noted). No human-owned file was changed by the run (`git status`: only the spec folder and the pack folder are new, **Observed**). FB2 is word for word FB1 apart from its heading (**Observed**, `diff`), so it gives no new decision on the pass-2 findings. The spec settles them under FB1's rule "apply the most restrictive option and record it as an assumption". That reading is reasonable, and approving the gate confirms it.

Blocking findings: 0

## Earlier findings (pass 2)

| # | Finding | State |
|---|---|---|
| B1 | Whose records a load or push carries | **Fixed.** A-07: FR-001 and FR-009 limit a load to the requesting person's access, and a push to the audience ∩ the requester. US1-1 and US3-1 run as the seeded executive cleared to Sensitive in both scopes. US1-10 (Network General person) and US3-7 (Retail-facing person, expects zero rows) add a less-access case. FR-029 and US5-2/US5-3 key the answer key by test and requesting person. SC-014 and FR-030 are extended. Every persona named exists in `seeded-hub-users.json` (**Observed**): the executive with `network: sensitive, retail-facing: sensitive` (one of four executives, unambiguous by clearance), Network-only General engagers and Retail-facing-only engagers. |
| W1 | SYS-001 touchpoint said "service tokens" | **Fixed** (touchpoint row now "the signed-in person's tokens … no service tokens"). |
| W2 | Hub-wide records in the warehouse seed | **Fixed.** A-08 keeps the FB1 decision's "both scopes" and excludes Network-and-Retail-facing (1) and hub-wide (23) records. Those counts match `pack.json` (**Observed**: 401 network, 198 retail-facing, 23 hub-wide, 1 network-and-retail-facing). FR-026 and US4-13 say the count test fails if one appears. This matches FB1 item 9 and SYN 8.3 ("Derived from the pilot hub records"). |
| W3 | Backend-for-frontend filter test could not fail | **Fixed.** A-09 and US2-12: the database mock's own filter is switched off by a test-only scenario, and FR-007a requires a test with rows the user must not be given. |

## Blocking

None.

## Worth fixing

1. `spec.md` US1-3 and SC-003 (effect of the new A-07 on unchanged text): US1-1 now runs as the executive cleared to **Sensitive**, so the warehouse plants that are Ministerial – restricted *records* are removed by the requester's access before they reach the connector's data class filter. US1-3 does not name its requesting person. If it reuses the US1-1 person, the plant test passes even when the connector's `restricted` filter is missing. US7-4 still proves the field-level filter, so the control is specified and tested, but the SYN 9.6 record plants no longer prove it. Fix: in US1-3, have the load asked for by the seeded executive cleared to Restricted in both scopes (persona `executive`, `network: restricted, retail-facing: restricted`, **Observed**). That way the restricted plants reach the connector and only the data class filter can stop them. Add the same person to the answer key entries for the plants (FR-029).
2. `spec.md` line 39 (Clarifications, FB2 session) says "hub-wide clearance Sensitive; **Observed** in `seeded-hub-users.json`". That file has no hub-wide clearance for any user: the clearance map holds only `network` and `retail-facing` (**Observed**, `grep -c hub-wide` = 0). This doesn't change what gets built, because A-08 keeps hub-wide records out of the warehouse seed. Fix: delete the parenthetical, or label it as an Assumption.

## Assumed defaults for the approver

None. `clarifications-pending.md` reads `assumed=0 open=0` (**Observed**); Q1 to Q7 are decided by FB1, which FB2 repeats. The points the decisions left open are settled under the "most restrictive" rule and listed for confirmation at G3:

| ID | Assumption | Reviewer note |
|---|---|---|
| A-04 | Test-only Australian location next to the test-only `general` list | Sound |
| A-05 | CON-24 and CON-26 act as the signed-in person; no service identity | Sound |
| A-06 | Database rows carry scope and sensitivity, with at least one of each kind the tests need | Sound |
| A-07 | A load or push is limited by the requester's access; tests use the Sensitive-in-both executive and a person with less access | Sound as a control; see worth-fixing item 1 for its effect on the plant test |
| A-08 | Warehouse seed holds Network and Retail-facing records only | Sound; consistent with the FB1 decision; widening needs a change request |
| A-09 | Test-only scenario switches off the database mock's own filter | Sound; mocks are never deployed (SIM-MCK-18), so the scenario cannot reach a client environment |

## Checked and found sound

- All pass-2 findings (1 blocking, 3 worth fixing) are applied (table above). The fixes add no data class, service identity, cost or scope, and edit no human-owned file.
- FR-001 and FR-009 are consistent with the Actors table, A-05 and A-07. The executive load test no longer conflicts with the "acting as the user" reading.
- US1-10 and US3-7 are testable, with a stated expected result and a fail condition, and they use personas that exist in the pack.
- FR-026 and US4-13 give a single count definition (kind × scope × sensitivity) that a test can compute from the pack. `impact.md` carries it to the plan.
- No `[NEEDS CLARIFICATION]` markers and no "(assumed - pending review)" lines remain (**Observed**, grep).
- The G2 pack (revision 3) lists the changes, its hashes are current, and it points to this review as pass 3.
- E01 checks 1 to 9 still hold as at pass 2: sources cited by ID, no technology choices, actors, data classes and touchpoints filled, governance flags answered, nothing out of scope added.

Ready for review

# G2 pack — F-042 Data Warehouse, Database and Reporting Tool Connectors — prepared by agent for human review (revision 3, after spec feedback 2)

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | `497fee7cf753e140a07990824b379861515d57e39fd3011c16e97221d351cb17` |
| `specs/042-data-warehouse-database-and/checklists/requirements.md` | `74055c75ebd4dadfbfe37f77bd1e10bd487cf38815d42e0e04350ec587c5e6cc` |
| `specs/042-data-warehouse-database-and/clarifications-pending.md` | `a631814f48dfc932229f54117e03e659d47edfacf620f0e1f1cd448c7735aac4` |
| `.specify/feature.json` | `d6b4fcd6fe5c7d41f8cbf75c1225f3cffba0933408e5eb71a29b68e3f9ffea47` |

Hashes produced by `python3 governance/scripts/check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

- F-042 specifies three connectors, each with its mock: CON-24 loads interaction, commitment and risk rows to the client's data warehouse (SYS-016) with scope, sensitivity, source record and load time, only those the person who asks may see (A-07), safe to re-run and reconciled by count and checksum; CON-25 reads project and site reference data from a client database (SYS-025) page by page with named queries only, through the backend-for-frontend, acting as the signed-in user, giving each user only the rows their scope and sensitivity allow, and keeping no copy; CON-26 sends a report's rows to a reporting tool other than Power BI (SYS-026), only the rows both the report's audience and the person who asks may see, and reads report status.
- Restricted records and prohibited fields never leave the hub (Source); opinion fields never leave either (Proposal P-06 for the compliance owner). Dropped fields are logged as name, class and record ID only, never the value. **The catalogue approves no data class for any of the three targets today**, so each connector refuses all work in every environment, simulated mode included, with "blocked: no approved data class (OI-01)". **Manifest decision 3 is not met for these three connectors until OI-01**; the product owner must accept that (OI-04).
- Each connector: shared interface and errors, time limits and retries (the backend-for-frontend reference path has its own 1-second limit inside a 1.5-second budget, P-05), five fault tests, one request id end to end, live refused, sandbox refused where none exists, Australia-only target. No service identity is added (Q7); the identity for no-user work is open item OI-03.
- Three new mocks follow SIM sections 5.10 to 5.12 and the common mock rules; the three seeds are rebuilt by script from the pack (warehouse: every General or Sensitive interaction, commitment and risk from the Network and Retail-facing scopes, none from the Network-and-Retail-facing or hub-wide scopes (A-08), Ministerial – restricted only as excluded items; database: 300 reference rows with scope and sensitivity; reporting: one executive report's rows from both scopes; 4 filter plants per sending target; 2 fault fixtures each); pack version raised one minor; every seeded item gets an answer-key entry (SYN-KEY-06).
- Out of scope: live use (brief), the assistant seed SYN-SEED-06 (F-019), certification before live (NFR-INT-12), mock hub hosting (F-011). Deferred: the SIM 5.10 scheduled load (F-012), SIM 3.2 service identity (OI-03), SYN-EXT-05.

## 3. Trace coverage

**Inferred** from the spec's coverage table (counted by reading the table): 70 rows. 50 in, 10 partial, 7 out of scope, 3 deferred. Every brief ID is present: CON-24, CON-25, CON-26, SIM sections 5.10, 5.11, 5.12, SYN-SEED-01 to SYN-SEED-05 and SYN-KEY-06 (in), SYN-SEED-06 (out, F-019).

- Out: IT-43/45/46 (direct calls to Microsoft services), SIM-CON-09 and NFR-INT-12 (certification before live), SIM-MCK-02 (F-011), SYN-SEED-06 (F-019), NFR-INT-02 (live approvals), live use.
- Partial: IT-82 and NFR-PERF-02 (backend-for-frontend budget here; the page is a later feature's), manifest decision 3 (not met until OI-01), IT-40 and SIM-SBX-01 to 03, SYN-CHK-18, FS-RPT-04 (Power BI is F-027), NFR-INT-11, NFR-PERF-10, NFR-RF-01/04 (three new surfaces).
- Deferred: SIM 5.10 "Reached by: A scheduled load" (F-012), SIM 3.2 service-identity row for CON-21 to CON-26 (OI-03), SYN-EXT-05 (until a product is named).
- Added this revision: manifest decisions 2 (in) and 3 (partial); handling table and DC-08 for log content (in).

## 4. Review results

- **Observed**: the quality checklist passes on every item (iteration 3); `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "(assumed - pending review)" lines.
- **Independent review**: `specs/042-data-warehouse-database-and/reviews/spec-review.md` (pass 2, `034282ee9ad2`). It found all pass-1 findings fixed, and raised 1 new blocking finding (whose records a load or push carries) and 3 worth-fixing findings (the SYS-001 touchpoint wording, hub-wide records in the warehouse seed, and a backend-for-frontend filter test that could not fail). Spec feedback 2 (`review/spec-feedback-2.md`, `4014d4d451c6`) restates feedback 1's decision and asks for every review finding to be applied with the most restrictive option. All four are applied in this revision (see section 6); a reviewer should re-run the independent review as pass 3 on these files.
- **Observed**: the `prompts/author-self-check.md` specify list was applied again after the changes; manifest decisions 2, 3, 4 and 6 are applied (decision 3 recorded as not met for these three connectors, with the owner's acceptance as OI-04).

## 5. Assumptions and open questions

All seven questions are **decided** by spec feedback 1, which feedback 2 restates; none remains assumed. `assumed=0 open=0`.

| Question | Decision (FB1) |
|---|---|
| Q1 Data classes while the catalogue lists none | Fail closed in every environment, simulated included; console shows "blocked: no approved data class (OI-01)"; tests use a test-only `general` list |
| Q2 Report audience | Recorded scopes and highest sensitivity; the hub filters; seeded report is Network at General |
| Q3 What starts a load or push | On request only; SIM 5.10 schedule deferred to F-012 |
| Q4 Seed sizes | As FR-026; warehouse seed by scope and sensitivity level |
| Q5 Re-run safety | Hub-chosen load id; same id replaces; hub keeps count, checksum and result only |
| Q6 Ring-fence on reference rows | The backend-for-frontend applies the app's scope and sensitivity rules to each reference row |
| Q7 CON-25 identity for US2 | Acts as the signed-in user; no service identity added |

Points feedback 1 left open, decided by its "most restrictive" rule and recorded as assumptions (confirm at G3): A-04 test-only Australian location in tests; A-05 CON-24 and CON-26 also act as the signed-in person; A-06 database rows carry scope and sensitivity with at least one row of each kind the ring-fence tests need.

Findings of review pass 2 that feedback 2 settles by its "most restrictive" rule, recorded as assumptions (confirm at G3): A-07 a load or push is limited by the access of the person who asks (tests use the pack's seeded executive cleared to Sensitive in both scopes, and a person with less access); A-08 the warehouse seed keeps the decided Q4 scopes and holds no Network-and-Retail-facing or hub-wide record; A-09 the backend-for-frontend filter is also tested with the database mock's own filter switched off by a test-only scenario.

Open items for people:

| Item | Owner | Due |
|---|---|---|
| OI-01: approve data classes and record processing locations for SYS-016, SYS-025, SYS-026 in `integration-catalogue.yaml` (proposed `general`). Dependency of F-047 | Architect; compliance owner | Before F-047 can show these connectors working; before any sandbox or live use |
| OI-02: name a vendor test system for CON-26, if any (SIM Q11) | Product owner | When a product is named |
| OI-03: identity for no-user work, CON-24 to CON-26 (SIM 3.2 against SIM-CON-06 and NFR-SEC-A11; both texts in the spec) | Architect | Before any feature runs a read or load with no user present |
| OI-04: accept that manifest decision 3 is not met for CON-24, CON-25, CON-26 until OI-01 | Product owner | Before F-047's G2 and before G7 |
| P-01 to P-06 (location "not recorded" = not Australia; pack version raise; test-only limiter; load and push in the ring-fencing pack; 1.5-second backend-for-frontend budget; absolute opinion ban) | Architect; product owner; compliance owner | G3 |
| Eight proposed glossary terms (Key Entities) | Product owner | G3 |
| Assessments: D14 ring-fencing and residency; D11 connector specification for CON-24, CON-25, CON-26; E09 for WVR-002 build-time content; `REG-001`, `REG-002`, `REG-003`, `REG-009`, `REG-010` applicability | Compliance owner; architect; security lead | Before G3 |

## 6. Changes since last submission

Revision 1 was rejected by spec feedback 1. Changes, by feedback item:

1. Q1 kept fail closed; decisions 2 and 3 added to sources and coverage; decision 3 stated as not met until OI-01; OI-01 a dependency of F-047; OI-04 acceptance; refusal reason "blocked: no approved data class (OI-01)" in US1-7, US2-8, US3-6, FR-012; SC-011 reworded; P-01 applied to mocks (FR-018).
2. Q6 added; FR-007a, US2-9, US2-10, SC-012; reference read in FR-030; "hub-wide general" removed from the Actors table and A-02.
3. Q7 added; FR-007b, US2-11; FR-015 reason changed; Actors service-identity rows removed; OI-03 with both texts; D11 states the no-user identity is not decided (US7-8, FR-015).
4. Coverage row for SIM 5.10 "Reached by", deferred to F-012.
5. SC-005, US2-4, FR-007 restated as a 1.5-second backend-for-frontend budget with its own 1-second limit (P-05); FR-014 excludes that path; IT-82 and NFR-PERF-02 partial.
6. Absolute `opinion` ban labelled Proposal P-06 in FR-012, Edge Cases, Key Entities, data table; `prohibited` and `restricted` stay Source.
7. Dropped-field log holds field name, class and record ID only (US1-3, US3-2, US7-4, FR-012); SC-013 and a test.
8. NFR-PRV-04 row restated; export rule cited to the handling table and DS-13.
9. Q4, US4-13, FR-026 state the warehouse seed by scope and sensitivity level; count test uses that definition.
10. Key Entities listed as proposed glossary terms, owner product owner (Report audience added).
11. This section and section 4 point to the independent review.
12. Q2 to Q5 recorded as decided.

Revision 2 was rejected by spec feedback 2. Feedback 2 has the same decision text as feedback 1, and items 1 to 12 above still hold. The changes in revision 3 apply the findings of independent review pass 2:

13. Blocking finding: FR-001 and FR-009 limit a load or push to what the person who asks may see (A-07). US1-1 and US3-1 name the test person, the pack's seeded executive cleared to Sensitive in both scopes. New US1-10 and US3-7 test a person with less access. US5-2, US5-3 and FR-029 key the answer key by test and requesting person. FR-030 and new SC-014 cover these cases. The Actors table is updated to match.
14. Worth fixing 1: the SYS-001 touchpoint now says the mock identity service issues the signed-in person's tokens.
15. Worth fixing 2: FR-026, US4-13 and Q4 state that the warehouse seed holds no Network-and-Retail-facing or hub-wide record (A-08). This keeps the decided "both scopes".
16. Worth fixing 3: new US2-12, with FR-007a extended, tests the backend-for-frontend filter with the database mock's own filter off (A-09).
17. Sources: feedback 2, review pass 2, and the pack files checked (`seeded-hub-users.json`, `pack.json`) are added with hashes.

`review/impact.md` lists the plan-stage effects; no downstream artifact exists yet.

## 7. Agent self-check

- Rules followed: only manifest baseline IDs used; no human-owned file edited (catalogue, glossary untouched); no technology choice in the spec; every FR carries `(src: ID @ doc vN)`; facts, decisions, assumptions and proposals labelled.
- Sources: as listed in the spec's "Sources used" table, with path, version and 12-character hash.
- Stop events: none. Injection suspects: none.
- Not run: build, test, lint, type check and scan. No code changed at this stage. `check_gate.py` gate checks were not rerun for this revision (applying feedback is not a gated stage).

## 8. Recommendation (the agent's recommendation, not a decision)

Approve G2 if the revision matches feedback 1 and 2 and the review's pass 3 finds nothing left. Before G3, the product owner should record OI-04 (acceptance against manifest decision 3), and the architect should look at P-05 (the 1.5-second budget), A-05 and A-07 (loads and pushes act as, and are limited by, the person who asks), and A-08 (hub-wide records left out of the warehouse seed).

G2: not approved. Only the approval record under `governance/approvals/` records the decision.

Waiting for human decision on G2.

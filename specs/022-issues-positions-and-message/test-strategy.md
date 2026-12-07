# Test strategy (D07): F-022

Every test is written and seen to fail before the code that makes it pass (P10), and asserts what a caller observes
(a reply, a refusal, a value). Test data only from the generator and its answer key (FR-029, NFR-004). Suites: Vitest
unit, contract, integration, security and system (through `startSystem()`, the one start command); Playwright through
the started web app; axe. Mode: simulated. Sandbox runs are listed for a person (`sandbox-handoff.md`, at implement).

## Tests

| Id | Suite | What the caller observes (pass) | Fail | Covers |
|---|---|---|---|---|
| T-CTR-01 | contract | Every new and changed contract file parses; every response body in the tests validates against it with undeclared properties refused (ajv, `tests/support/contract-validator.ts`) | parse error or an extra property accepted | P5, DEC-F022-06 |
| T-START-01 | system | Each of the 25 operations in `issues-positions-bff.openapi.yaml` answers through `startSystem()` (not 501), and is in `served-contracts.ts` | 501 or missing | FR-026, P10 |
| T-ISS-01 | system | Create an issue of each type: 201, status `open`, owner = caller, scope and sensitivity set; empty title/state of play → 400 naming the field; value outside the list → 400 | saved, or field not named | FR-001; Story 1 sc. 1, 9 |
| T-ISS-02 | system | Link a person with one matching role: 200; no role → 400 naming `role`; wrong side → 409 `role_side_mismatch`; hidden target → 400 `link_target_not_found` identical to a missing id | link made or bodies differ | FR-002; Story 1 sc. 4, 9 |
| T-ISS-03 | system | Issue page lists people (role, organisation), interactions, positions with current approved wording or "none"; hidden ones absent and not counted | any hidden item or count | FR-004, FR-007; Story 1 sc. 2, 5 |
| T-ISS-04 | system | List filters (type, status, stakeholder role, client role) and search (title, state of play) equal the answer key for every seeded user | any difference | FR-005; SC-001 |
| T-ISS-05 | system | Close → `closed`, still listed with "Closed", `isOpenIssue` false; reopen → `open`, found by state-of-play search | otherwise | FR-003; Story 1 sc. 8, 10 |
| T-ISS-06 | system | Prefill from an interaction gives its people with roles; create with `fromInteraction` links them | missing link | FR-008 |
| T-ISS-07 | security | Every role and service identity: no delete door exists; generic delete refused; record remains | deleted | FR-009 |
| T-REC-01 | system + e2e | A person's and an organisation's record page show each linked issue's type and state of play as the answer key records | missing or extra | FR-006; SC-002 |
| T-LIB-01 | system | Create position as Engager, S&E Lead, Data Steward: 201, position `never-approved`, v1 `draft`, authors [caller]; as Relationship Owner only: 403, nothing made | otherwise | FR-010; Story 3 sc. 1, 11 |
| T-LIB-02 | system | Library search and filters (issue, roles, type, status incl. Discarded, overdue-mine) equal the answer key per user | difference | FR-011, FR-014; SC-001 |
| T-LIB-03 | system + e2e | Card shows title, type, issue, status, review date, "Review overdue", badge; page shows approved wording with the approved mark, number, date, history newest first | missing field | FR-011, FR-012, FR-036 |
| T-LIB-04 | system | Approved v3 with open v4: non-audience sees "Approved" only, filtered under Approved; audience sees the marker too | marker shown to non-audience | FR-014; Story 2 sc. 5, 8 |
| T-LIB-05 | system | Retired position: "Retired", no current version, history only, no new version possible | otherwise | FR-021; Story 2 sc. 6 |
| T-APR-01 | system | Submit by owner or author with an eligible approver: `in-review`, submitter, time and fingerprint recorded, `positionEvent submitted` logged; no or ineligible approver → 409 | otherwise | FR-015; Story 3 sc. 2 |
| T-APR-02 | system | Name approver: non-owner, self, ineligible, or while In review → refused, unchanged; owner naming an eligible approver for a never-approved Draft → 200, audited | otherwise | FR-013; Story 3 sc. 12 |
| T-APR-03 | system | Every author (not only the submitter), whatever their roles, approving → 409 `own_draft`, nothing changes | approved | FR-016; Story 3 sc. 4; SC-003 |
| T-APR-04 | security | Another SRIH Approver, or the named approver through any door, changing approver, review date, links, classification, wording or retiring → refused | changed | FR-016; Story 3 sc. 5, 13 |
| T-APR-05 | system | Named approver approves: next number with no gap, locked, current, approvedBy/On, previous stays locked history, review date = approval + 3 months | any field wrong | FR-017, FR-022; Story 3 sc. 3; Story 5 sc. 1; SC-003, SC-007 |
| T-APR-06 | system | Return needs a comment (400 without); version `draft`, comment shown to owner and authors only, `returned` logged | comment visible to others | FR-017; Story 3 sc. 6 |
| T-APR-07 | integration | Content altered behind the routes, or an older `submissionNumber` → 409, nothing approved, attempt logged without wording | approved | FR-016; Story 3 sc. 15 |
| T-APR-08 | system | Owner's return to draft only when approver ineligible (first version and later; after the owner raised sensitivity); refused while eligible, without reason, to anyone else; content unchanged | otherwise | FR-038; Story 3 sc. 19, 20 |
| T-APR-09 | integration | Approve and return at the same moment: one succeeds, the other 412; retried approve with the same key takes effect once, one number | both or half | FR-024; Story 3 sc. 10 |
| T-APR-10 | system | Edit of approved position makes a new Draft from the current approved wording; approved stays current; title/type/issue change goes into the open Draft; refused while In review | otherwise | FR-020; Story 3 sc. 7, 18 |
| T-APR-11 | system | Retire: only with current approved and no open version; never-approved and open → refused | otherwise | FR-021; Story 3 sc. 8, 17 |
| T-TAMPER-01 | security | Each of the 9 roles and each listed service identity: 0 changes to in-review or approved content by any route (doors, generic doors, connector direct) | ≥ 1 | FR-020; NFR-003; SC-004 |
| T-DRF-01 | security | Draft-only position: every non-audience user finds nothing by search, filter, list, count or direct link (404 = missing) | any sign | FR-019; Story 4 sc. 1 |
| T-DRF-02 | system | In review: named approver sees "In review — not approved"; others outside the audience do not | otherwise | FR-019; Story 4 sc. 2 |
| T-DRF-03 | e2e | Draft and in-review wording never carries the approved mark; badge separate | approved mark on draft | FR-019; Story 4 sc. 3 |
| T-DRF-04 | security | Phrase planted only in a draft, an in-review and a discarded version: absent for non-audience users from generic read, record search, change feed, export, change history | found | FR-035; Story 4 sc. 8; SC-006 |
| T-DRF-05 | security | Making, editing, discarding an open version changes nothing a non-audience user observes (position row version, history, list, counts) | difference | FR-035 |
| T-DRF-06 | system | Non-audience user with the update right: every position change → 409 with exactly the blocked message; owner change refused even to the audience while open | other text or change | FR-033; Story 4 sc. 5 |
| T-DRF-07 | system | S&E Lead blind discard of a Draft: Discarded, hidden, audited, no text in any reply, new version can start; In review → refused with the blocked message; never-approved → 404 | otherwise | FR-034; Story 4 sc. 6, 7 |
| T-DRF-08 | system | Owner or author discards own Draft; never-approved with every version discarded shows "Discarded" to owner and authors (of any version) under the Discarded filter; only the owner starts a new draft | otherwise | FR-014, FR-034; Story 4 sc. 9 |
| T-REV-01 | system | Overdue (not retired, date before today Canberra time) shows "Review overdue"; retired and future do not; owner's overdue filter lists it | otherwise | FR-023; SC-007 |
| T-REV-02 | system | Changing the review date creates no version and unlocks none; blocked outside the audience | otherwise | FR-022; Story 5 sc. 3 |
| T-WORD-01 | unit + system | `wording-to-use.ts` returns the current approved version for every pack position, none for never-approved and retired | other version | FR-018; SC-005 |
| T-ASK-01 | integration (assistant mock) | Ask questions answered only by a draft, in-review, discarded, earlier or retired phrase return no source from them (SCK-07) | cited | FR-035; Story 4 sc. 8 |
| T-AUDIT-01 | integration | Each create, change, link, decision, discard, retirement, approver change, refused approval, tamper attempt and restricted read has one entry (user, time, record, no wording); a retry adds none | missing, duplicated or with wording | FR-024, FR-037; X1; SC-009 |
| T-CON-01 | contract | Each new and changed CON-08 operation passes its contract test in simulated mode (listed for sandbox) | fail | FR-026 |
| T-CON-02 | contract | Five fault modes per operation: down, slow (10 s), throttled (429), bad data, duplicate → the contract's reply, nothing half done; screens show what happened and what to do | partial write or wrong message | FR-025, FR-026; X2; SC-012 |
| T-CON-03 | security | Mock parity: the access model and the mock give the same answer for every role × action × status × audience case | difference | CR-F022-01, CR-F022-03 |
| T-FENCE-01 | security | Ring-fencing pack over every F-022 surface: 0 canaries outside scope; probe runs every record-returning door | ≥ 1 | FR-007; SC-001 |
| T-FENCE-02 | security | Restricted and ring-fenced reads on F-022 doors are access-logged (one entry per request) | missing | FR-037 |
| T-LIM-01 | system | Input limits on every operation (lengths, enums, array sizes, 24,000-character limit on the three content routes, 4,000 elsewhere) → 400 before any read | accepted | Contract completeness |
| T-STEP7-01 | system (scenario engine) | Showcase step 7 on the pricing position: return v4 with a comment, submit, approve → v4 locked and current, v3 history; also by hand in e2e | otherwise | FR-027; SC-008 |
| T-PACK-01 | unit | Pack holds every FR-030 case, each with an answer-key entry written before the item (log order) | missing | FR-029, FR-030; SC-011 |
| T-PACK-02 | unit | Two builds identical; seeds match items and counts; Local pack counts reconcile within 5% | differ | FR-031 |
| T-PACK-03 | unit | Safety: simulated marking, cast-only names, no identifiers, SAF-F022-01 (hypothetical wording); writing audit entry per new text | problem found | FR-032 |
| T-PACK-04 | unit | Seed at T: allowed types and statuses; exactly 1 position awaiting approval; earlier tests in `data-model.md` §8 pass; no product code imports the answer key or mocks | otherwise | FR-028; Story 6 sc. 4 |
| T-PACK-05 | integration | "(test)" cases are created through the hub from generator inputs and are absent from the seed | seeded | Story 6 sc. 5 |
| T-A11Y-01 | e2e | axe at 1280, 1024 and 375 px on the four screens: 0 level AA failures | ≥ 1 | NFR-002; X5 |
| T-KBD-01 | e2e | Every action reachable by keyboard with visible focus; status words present | missing | NFR-002 |
| T-WORDS-01 | unit | Every message in UI-05 says what happened and what to do; dates "27 Nov 2026"; no "scope" | violation | FR-025 |
| T-SPEED-01 | e2e (quick check) | One timed load of each new page ≤ 3 s and each search ≤ 5 s on the Local pack (WVR-PERF-01) | over | NFR-001; X4; SC-010 |
| T-OFF-01 | system | Simulated suite passes with no tenant and no internet | fails | NFR-004; X6 |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-ISS-04, T-LIB-02, T-FENCE-01 |
| SC-002 | T-REC-01 |
| SC-003 | T-APR-02, T-APR-03, T-APR-05, T-APR-06, T-APR-07, T-APR-08 |
| SC-004 | T-TAMPER-01, T-APR-10 |
| SC-005 | T-WORD-01 |
| SC-006 | T-DRF-01 to T-DRF-08, T-ASK-01, T-LIB-04 |
| SC-007 | T-REV-01, T-APR-05 |
| SC-008 | T-STEP7-01 |
| SC-009 | T-AUDIT-01, T-APR-09 |
| SC-010 | T-SPEED-01 |
| SC-011 | T-PACK-01 to T-PACK-03 |
| SC-012 | T-CON-01, T-CON-02, T-START-01 |

## Not proven here (sandbox, by a person)
RS-20 to RS-24 and the bound actions in Dataverse; the tamper test against the real store; ring-fencing on real
services (GTE-INT-06).

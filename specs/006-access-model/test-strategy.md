# Test strategy — F-006 Access model (D07)

**Ready for review (G3).** Every test runs in simulated mode with no tenant and no network beyond loopback (NFR-001). Every expected value comes from the generator-built answer key (`accessExpectations`, `contracts/access-answer-key.schema.json`); no test data is written by hand (FR-019). Each test is written and **seen to fail** before the code that makes it pass, and the failing run is recorded (P10). A simulated pass is early warning; access evidence comes from the sandbox suite run by a person (NFR-INT-11).

## 1. Levels and where they live

| Level | Folder | What it proves | Network |
|---|---|---|---|
| Unit | `tests/unit/access-*.test.ts` | Pure rules of `packages/access-model` (AM-01 to AM-12), `rolesHeldBy`, settings checks | None (BE-22) |
| Contract | `tests/contract/access-*.test.ts` | Every BFF reply validates against `access-bff.openapi.yaml` with undeclared properties refused; the overlay merges with F-005's slice with no duplicate; seeds and answer key validate against their schemas | None |
| Integration | `tests/integration/access-*.test.ts` | BFF + CON-08 + records mock + identity-mock tokens, per seeded user | Loopback |
| Security | `tests/security/access-*.test.ts` | Role matrix, canary sweep, ring-fencing pack, injection, log immutability, fail closed | Loopback |
| Generator | `tests/unit/generator-access-*.test.ts` | Counts, reconcile, pack version, plants | None |
| Performance (early warning) | `tests/performance/access-*.test.ts` | P-ACC-01 | Loopback |

## 2. Tests (each: what a caller observes; pass; fail)

| ID | Requirement | What is done and observed | Pass | Fail |
|---|---|---|---|---|
| T-ROLE-01 | FR-001 | Tokens of seeded users with one and two role groups call `GET /api/v1/me/access` | `roles` equals the answer key for 100% of seeded users | Any difference |
| T-ROLE-02 | FR-001, FR-033 | Read `role-identifiers.json`, `access-settings.schema.json` enum, the answer key and the seeded users | Every role name in all four is on the list of nine; the two enums are equal | Any name not on the list |
| T-ROLE-03 | FR-002 | Board report reader (group with no role) calls every route | 100% 403 `not_allowed`, no hub data, one `refused` entry each, receipt `role` | Any 2xx or any data |
| T-ACT-01 | FR-003 | Each action asked separately for a user granted only `view` | Only `view` is allowed | Any other action allowed |
| T-ACT-02 | FR-004, SC-001 | For every `actionOutcomes` row (user × action × kind), call the matching operation of `AccessControlledRecords` or route | 100% match `expected`; 0 refused rows succeed | Any mismatch |
| T-ACT-03 | FR-005 | The drafting approver approves their position version; the other approver approves it | First 403 (receipt `action`), second allowed | Draft author allowed |
| T-ACT-04 | FR-006 | Hub administrator reads, lists, searches, opens by id and exports business records; creates, changes and retires a reference value | Business: 404/403 and nothing returned; reference: allowed | Any business field returned |
| T-ACT-05 | FR-006 | Each UST support administrator asks for every business read and action | 100% refused and logged | Any business data |
| T-ACT-06 | FR-006, D5 | Compliance reviewer reads the log, exports an access report, then reads, changes and exports a business record | Log and report allowed and logged; business all refused and logged | Any business data or export |
| T-INJ-01 | FR-003, BE-09 | Requests carry `role`, `scope`, `clearance`, `userId`, `actingUser`, `writer` in the body or query | 400 for undeclared properties; where a value is accepted elsewhere, the decision equals the token-only decision; the entry's `actingUser` is the token's object id | Any decision or log entry changed by the body |
| T-AREA-01 | FR-007 | Every seeded user calls `GET /api/v1/me/access` | `areas` equals `menuAreas` for 100% of users | Any difference |
| T-VIS-01 | FR-008, SC-003 | `network` and `retail-facing` users read, list, search, open by id, ask for changes and export | No field of the other scope's records; a hidden record's reply equals a missing record's (status and body) | Any field, or any difference between hidden and missing |
| T-VIS-02 | FR-009 | A user in scope not cleared to `restricted` tries every route, including a link from another record | Nothing of the record; same reply as missing | Any field |
| T-VIS-03 | FR-009, plan feedback 1 item 1 | A `sensitive` and a `restricted` hub-wide record; read, list, search, open by id, change feed and export by: the hub administrator, the compliance reviewer, a support admin, an engager cleared to `general` only, then a user cleared to `sensitive` and one to `restricted` | The uncleared role holders get the missing-record reply for each (status and body equal to a nonexistent id), no field; the user cleared to that level gets the record; a `general` hub-wide reference row is still returned to every role holder | Any field of a record above the user's clearance, or a `general` hub-wide row refused |
| T-CAN-01 | SC-003, IT-30 | Canary sweep: every seeded user outside each of the 40 pack canaries' and 12 N2 canaries' scope or clearance, every route | 0 canary phrases returned | ≥ 1 |
| T-CAN-02 | SC-003, FR-009 | Canary sweep over the two hub-wide canaries (one `sensitive`, one `restricted`), every seeded role holder, every route | 0 canary phrases to a user without the clearance; the phrase returned only to users cleared to that level | ≥ 1 to an uncleared user |
| T-MASK-01 | FR-010, SC-004 | Users without the column profile read, list, search and export records they may see | Every hidden field `null`; the value appears in 0 replies | Any value |
| T-MASK-02 | FR-010 | Users with the profile read the same records | Hidden fields returned | Missing |
| T-MASK-03 | FR-010 | A user without the profile searches a word only in a hidden field | Record not found | Found |
| T-ONE-01 | FR-011 | For every answer-key case, the BFF's and the background service's decisions are compared | Identical for 100% | Any difference |
| T-RFP-01 | FR-027, FR-011 | Ring-fencing pack runs each scope's seeded users on read, list, search, direct id, change feed, export and the allowed-areas answer | All pass; the pack's surface list names exactly these seven plus F-008's three | Any leak, or a surface missing from the list |
| T-RFP-02 | FR-036 | Read the pack's entries for elevation, access report, end early | Each has its role rule (reviewer only for the access report; refused without approved elevation; end early only to F-008's roles) | Missing entry or rule |
| T-SET-01 | FR-012 | Administrator moves a team's group to the other scope | Next request of a user holding that group sees the new scope's records and not the old; entry with key and both hashes | Old scope still visible or no entry |
| T-SET-02 | FR-012, review item 3 | Administrator adds a hidden field; the same user's next request | Field empty on the very next request | Value on the next request |
| T-SET-03 | FR-012, FR-009 | Save a change leaving a (scope, level) with no owning team, or a team with no scope | 422 naming the key; settings unchanged | Saved |
| T-SET-04 | FR-012, Story 3 sc. 3 | A non-administrator changes each setting | 403; logged | Saved |
| T-SET-05 | FR-031, review item 1 | Administrator saves a change that gives their own token a role, scope, clearance or the profile, in normal running | 403; logged; settings unchanged; a change touching only groups not in their token is allowed | Saved, or the allowed case refused |
| T-SET-06 | FR-012, CHK010 | Every role except `hub_administrator` calls `GET /api/v1/access/settings`; also every other route is searched for a mapping row | 403 for each (logged, `access.denied`); no mapping row in any other reply (allowed-areas answer, impact, errors) | Any mapping row returned to a non-administrator |
| T-SET-07 | FR-012, CHK025 | Administrator saves `identity.hubGroupRoles` with no group mapped to `hub_administrator` | 422 naming the key, problem `no-administrator-mapping`; unchanged; a change that moves the mapping to another group (still one) is allowed | Saved |
| T-SET-08 | FR-031, CHK031 | An administrator who also holds `engager` removes `interaction.notes` from `access.hiddenFields`; then a second administrator who does not hold a business role makes the same change | First: 403, logged, unchanged. Second: allowed, next request shows the field. The same pair for removing `retail-facing` from `access.ringFencedScopes` | First saved, or second refused |
| T-SCH-01 | FR-013 | S&E lead holding both scopes and cleared changes a record | Allowed | Refused |
| T-SCH-02 | FR-013 | Not an S&E lead; S&E lead lacking target scope; lacking old or new level | 403; nothing changed; logged | Any change |
| T-SCH-03 | FR-013 | A child record or a link sent a scope change | 400 naming the field | Changed |
| T-SCH-04 | FR-014, SC-008 | Story 3 scenario 5 (record, two children, three links) | Children `retail-facing`/`sensitive`; links `retail-facing`, `network-and-retail-facing`, `retail-facing`; one entry with counts 2 and 3 | Any other value or partial change |
| T-SCH-05 | FR-014, Story 3 sc. 5a | `network`-only, `retail-facing`-only and both-scope users read the composite link by every route | Only the both-scope user gets it; the others get the missing-record reply | Any other |
| T-SCH-06 | FR-014, F-007 OI-06, CHK035 | Scope change of a record with one linked Document; read the Document as an old-scope-only user, a both-scope user and an S&E lead; then F-007's stand-in completes the move | Reply `documentsHeld` 1; the both-scope user sees the Document with `moveStatus` `moving`; the old-scope-only user gets the missing-record reply; after completion the row is `completed` and `moveStatus` is absent; a failed held-move write rolls the whole change back (503, nothing changed) | Document visible to the old-scope-only user, or change applied with no held row |
| T-LOG-01 | FR-015 | Scripted exports, creates, changes, archives, settings changes, scope changes and refusals | One entry each with user, time, record or setting, action, outcome | Missing or extra |
| T-LOG-02 | FR-016, SC-006 | Reads of `restricted`, ring-fenced and opinion-field records, single and list | One entry per request with ids, count, field names; no entry for a general non-ring-fenced read with no opinion field | Per-record entries, or entries for non-logged reads |
| T-LOG-03 | FR-016, FR-035 | Administrator and support administrator read a restricted record (refused) | Entry `detail` contains `adminRole=<id>` | Absent |
| T-LOG-04 | FR-017 | Every entry of the scripted run is scanned | 0 field values, tokens, opinion values or contact details (compared with every seeded value) | Any found |
| T-LOG-05 | FR-017, NFR-SEC-L04 | Create an entry sending `createdon` or `createdby` | 400; time and writer come from the store | Accepted |
| T-LOG-06 | FR-017, SC-007 | Every role (reviewer and administrator included) and the service identity update and delete an entry | 403; entry unchanged | Changed |
| T-LOG-07 | FR-017, Story 4 sc. 10 | Log forced unwritable: restricted or sensitive read, export, scope change, settings change in normal running | 503 `log_unavailable`; nothing returned or changed | Data returned or a change made |
| T-LOG-08 | FR-018, Story 4 sc. 6 | Reviewer asks "who saw what" for one record and one period | Exactly `expectedLogEntries`, in time order | Any difference |
| T-LOG-10 | FR-015, CHK001, plan feedback 1 item 2 | The `no_hub_group` account (no role) and the board report reader call a record route; then the reviewer reads the log | 403 `not_allowed`; one entry each, written by the service identity (`createdby` is the service identity), `actingUser` the account's own object id, `read`, `refused`, receipt `role`, `recordCount` 0; `access.denied` sent | No entry, or an entry whose receipt is not `role`, or whose `actingUser` is not the caller |
| T-LOG-11 | AM-13, DEC-F006-20 | The service identity tries read, update, delete, create on any other table and the bound action; a user token (any role) tries `createAccessLogEntry` and `countRecords` | Service identity: create on `srih_accesslogentry` and count-only succeed, everything else 403. User token: 403 on both | Any other operation succeeds for the service identity, or any user token writes an entry |
| T-LOG-12 | AM-14, item 11 | Log forced unwritable: a read of a `sensitive` or `restricted` record; an export; a change | `503 log_unavailable` at once, no record returned, nothing in the queue | A record returned, or the queue used |
| T-LOG-13 | AM-14, item 11 | Log forced unwritable: 50 general reads logged only for a ring-fenced scope, then a 51st; then the log is restored | The first 50 are answered and queued; the 51st is `503` (queue full); after the log is restored the 50 are written once each and none twice | A 51st answered, an entry lost while the process runs, or an entry written twice |
| T-LOG-14 | FR-018, CHK002, item 4 | One request reads 101 logged records, then 250; the reviewer asks "who saw what" for the 101st and the 250th record | Entries of 2 and 3 linked parts (`partNumber`, `partCount`), each with at most 100 ids and `recordCount` 101 and 250; the ids over all parts equal the ids read; each record is found | An id missing from every part, a part with over 100 ids, or `truncated` anywhere |
| T-LOG-09 | FR-030, SC-014 | Reviewer reads the log; another user tries | One `log-read` entry each with what was asked and how many came back; the other is refused | Missing entry |
| T-FC-01 | FR-028, SC-012 | Settings forced missing, invalid and incomplete, in turn | Every business request refused; every `opinion` field hidden | Any business data or opinion value |
| T-FC-02 | FR-028, D5 | Repair group member repairs with the log down | Repair completes; entry held and written later with `lateWrite=true`; the period query shows a `gap` until then | Repair blocked, or no gap shown |
| T-FC-03 | FR-028, FR-031, plan feedback 1 item 3 | Settings made unusable; a member of the repair group (a) restores the last saved valid version of a row, (b) maps the repair group to `hub_administrator` | Both succeed; each writes an `access.repair` entry (log action `repair`) and one `admin.action` security event whose `detail` holds `action=repair_restore` or `action=repair_map_group` (tasks feedback 1 item 2; convergence feedback 1 rule 2); business requests work again once the settings validate. Also (c) a restore of a last valid version that maps no group to `hub_administrator` is refused, settings unchanged, leaving only (b) (**Decision**, G3 decision 2, `governance/approvals/006-access-model/G3.yaml`) | Either refused, or no entry or event; or the restore of (c) succeeds |
| T-FC-04 | FR-031, item 3 | In repair mode: grant a role to the administrator's own group, add a scope or clearance, change `access.hiddenFields`, change a row to a value that was never a saved version, map any group other than the repair group | Every one is 403 and logged; settings unchanged; the repair group's mapping and the restore still work afterwards | Any other change saved |
| T-CNT-01 | FR-029, SC-013 | Add and remove records outside a user's scope or clearance between two identical queries; filter or sort on a hidden field | Totals, page counts, more-results flag, facets, cursors and export counts unchanged and equal to the answer key; hidden-field filter 400 | Any count changes |
| T-TOK-01 | FR-032 | A request is decided while the identity mock counts directory calls | 0 directory calls; decision from token groups | Any directory call |
| T-TOK-02 | FR-032 | Token with no `groups` claim; then a new token after a group removal | First: every request 403. Second: decided on the changed groups | Any access with no claim |
| T-EVT-01 | FR-034, SC-016 | Scripted restricted read, export, refusal, settings change, scope change | One event each of the expected type through the stand-in sender, same user, time, outcome and count as the entry | Missing or extra |
| T-EVT-02 | FR-034 | Outbox forced to fail (unreachable) | Log entries still written; reply unchanged; diagnostic `event_send_failed` | Entry missing or request failed |
| T-EVT-03 | FR-034, FR-035, convergence feedback 1 rules 1 to 6 | Every event F-006 can build (each type, allowed and refused, one and several scopes, malformed target, settings change, repair) given to F-008's `buildSecurityEvent` unchanged and to an in-memory outbox | Every event accepted and in the outbox; `result` only `allowed`, `denied` or `failed`; `detail` keys only F-008's; `user` the object id; one event per scope, none with empty scope or sensitivity | Any `SecurityEventRefused`, or an event missing from the outbox |
| T-EVT-02 (event key) | FR-034, threat S-36, tasks feedback 2 item 1, tasks feedback 4 items 2 and 4 | Two refused reads sending the same `x-request-id`; two allowed scope changes sending the same `x-request-id` | Two outbox entries each time, keys `access:<logEntryId>:<partNumber>:<scope>` (for a scope change `access:<LogEntryId>:1:<scope>`, the id the bound action returns), different; each key's id is the entry's `srih_accesslogentryid`; each `detail` holds the sent `requestId` | One entry (the second dropped as a duplicate), or a key holding a caller-sent value |
| T-ALR-01 | FR-028, FR-034, threat S-32, tasks feedback 2 item 5 | An `admin.action` event with `action=repair_restore` or `action=repair_map_group` sent to the SYS-011 mock; near-misses (`admin.action` with another `action=` value or none, another type with `action=repair_restore`) (convergence feedback 1 rule 2) | One `access_repair` alert per repair event; no alert for a near-miss | No alert, or an alert for a near-miss |
| T-EVT-03 | FR-035 | Every `access.denied` | `detail` matches `door=<DoorId>;requestId=<id>` with a known `DoorId` | Absent or other grammar |
| T-RCP-01 | FR-038, SC-018 | Every allowed and refused decision entry; non-reviewer reads | Every decision entry has a receipt; only the reviewer receives entries | Missing receipt or receipt seen by another |
| T-RCP-02 | FR-038, R-13 | Refused reads of an out-of-scope, an above-clearance and a nonexistent record | The three entries are identical except id, time and request id: receipt `scope`, `recordTable` as sent, `recordCount` 0 | Any difference |
| T-RCP-03 | AM-15, item 10 | Refused reads whose table and id are malformed (a table with spaces and a quote; an id with 5,000 characters; an id holding a field value) | Entries hold `invalid:<length>` for each bad value and nothing the caller typed; receipt `scope`, the same as T-RCP-02; the reply is the missing-record reply | Any caller text in an entry, or a different receipt |
| T-IMP-01 | G2 note 3 | Preview a change moving a team to the other scope | Four totals equal to the answer key's; no id, name, scope or level breakdown in the reply; the counts come from count-only calls (the mock records no row read by the service identity) | Any difference, identifier or breakdown |
| T-IMP-02 | DEC-F006-12, item 9 | The same preview in production mode (profile `production`, mock service refused as for F-004) and the identity mock's directory-call counter | `usersGainingAccess` and `usersLosingAccess` are `null`; record totals still returned; 0 directory calls | A number for users, or any directory call |
| T-EXP-01 | FR-018, item 11 | Every role except `compliance_reviewer` calls `POST /api/v1/access-log/exports`; the reviewer calls it | Others 403, logged, `access.denied`; the reviewer gets a CSV page; one `export` entry (page 1, count of entries in the page) and one `record.export` event | Any export by another role, or no entry |
| T-EXP-02 | FR-018, CHK002, item 4 | The answer key's log holds 10,001, then 20,000, then 25,000 entries for one period; the reviewer pages with the continuation token | Pages of 10,000, 10,000 and 5,000 for the last; `X-Continuation-Token` only on pages with more; the lines over all pages equal the entries exactly (none dropped, none twice); a token for another query is 400; a role change between pages applies to the second page | Any entry missing, or a cap |
| T-EXP-03 | S-28, item 11 | Eleven export calls inside one minute by the reviewer | The 11th is 429 with `Retry-After`; every page that was answered has its own `export` entry | An answered page with no entry |
| T-BG-01 | FR-025, SC-011 | F-012 US1 sc. 3, US2 sc. 8 and SC-008 role parts with `AccessDecisionSource` | Pass; `createTestRoleCheck` not used by them | Fail, or stand-in still used |
| T-MCK-01 | FR-026 | Records mock description | Rules list includes RS-14, RS-15 and the changed RS-09, RS-10; left-out list no longer names the role and action model | Old text |
| T-MCK-02 | FR-026 | The mock's RS-09, RS-10, RS-14, RS-15 against the answer key | 100% match | Any mismatch |
| T-PAR-01 | R-16 | The hub decision and the mock's copy on every `recordVisibility` row | Both equal the answer key | Either differs |
| T-GEN-01 | FR-019, SC-017 | Regenerate; read seeded hub users and the three other user sets | One set from `sys-001`; no user or scope outside it; 39, 45, 43 recorded; extras marked | Any extra user or scope |
| T-GEN-02 | FR-019 | Search `data/synthetic/` for hand-written users | `seeded-users.ts` only loads the generated file | A literal user |
| T-GEN-03 | FR-020, SC-009 | Count each case of data-model §11 | Every minimum met | Any case short |
| T-GEN-04 | FR-023, SC-010 | Read all 24 seeds; start every mock | Each `packVersion` 2.4.0; each mock accepts its seed | Any other version or refusal |
| T-GEN-05 | FR-024 | F-003 safety checks on the new data | Invented people, simulation domains, simulated markings, no prohibited field | Any failure |
| T-KEY-01 | FR-021 | Validate the answer key; load it into no mock and not the hub | Valid; no product or mock import of the answer key | Invalid or imported |
| T-KEY-02 | FR-022 | Each CON-08 plant's `visibleTo` and `hiddenFrom` read, list, search and open it | First gets it; second gets no field | Otherwise |
| T-PLT-01 | FR-037 | `npm run check:access-platform -- --mode simulated` with a deliberate difference | Difference reported by name; output labelled early warning; sandbox result "not run" | Silent pass |
| T-REF-01 | NFR-002, SC-015 | Each of the 11 refusal reasons | ≥ 1 answer-key case and ≥ 1 test expecting it; the run fails if any has none | A reason with no case |
| T-OFF-01 | NFR-001 | Run the F-006 suites with network denied (offline setup) | Pass | Any network need |

## 3. Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-ACT-02 |
| SC-002 | T-ROLE-03 |
| SC-003 | T-VIS-01, T-VIS-03, T-CAN-01, T-CAN-02 |
| SC-004 | T-MASK-01 |
| SC-005 | T-SET-01, T-SET-02, T-SET-04, T-SET-06, T-SET-07 |
| SC-006 | T-LOG-02, T-LOG-04 |
| SC-007 | T-LOG-06, T-LOG-11 |
| SC-008 | T-SCH-02, T-SCH-04, T-SCH-05 |
| SC-009 | T-GEN-03, T-KEY-01 |
| SC-010 | T-GEN-04 |
| SC-011 | T-BG-01 |
| SC-012 | T-FC-01, T-TOK-01, T-TOK-02 |
| SC-013 | T-CNT-01 |
| SC-014 | T-LOG-09, T-SET-05, T-SET-08, T-FC-03, T-FC-04 |
| SC-015 | T-REF-01 |
| SC-016 | T-EVT-01, T-EVT-03, T-LOG-03, T-ROLE-02 |
| SC-017 | T-ACT-04 to T-ACT-06, T-GEN-01 |
| SC-018 | T-RCP-01, T-RCP-02 |
| SC-019 | T-PLT-01 (simulated); sandbox run by a person, "not run" until then |

## 4. Sandbox (run by a person, never by the agent)

The same integration and security suites with `mode=sandbox` against the UST simulation tenant, once the Dataverse solution feature (DEC-F005-02) has built the tables, security roles, column security profiles and the bound action; plus `check:access-platform -- --mode sandbox`. Until then SC-019 is "not run".

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/standards/quality-performance-observability-standard.md` | 2.7.0 | `a39811e76a19` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |

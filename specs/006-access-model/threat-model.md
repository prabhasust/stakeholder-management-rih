# Threat model — F-006 Access model (D04)

**Ready for review (G3).** Drafted by the agent; the security lead reviews. STRIDE per element of the data-flow below, LINDDUN for the new data flows, plus connector and AI cases. Every threat has a control and a test with its pass and fail criterion (test-strategy.md §2 holds the full criteria; the short form is repeated here).

## 1. Elements and data flows

| Id | Element | Trust boundary crossed |
|---|---|---|
| E1 | Browser (web app) → BFF routes | Internet / user device → hub service |
| E2 | `packages/access-model` (pure, in-process) | none |
| E3 | BFF → CON-08 → record store (settings, records, log, bound action) | hub service → Dataverse (network, TLS ≥ 1.2, delegated token) |
| E4 | BFF → `SecurityEventSender` (F-008) | hub → security monitoring path |
| E5 | Background service → access-model and settings | hub service → Dataverse |
| E6 | Access log table (`srih_accesslogentry`) | store |
| E7 | Settings rows (`srih_setting`) | store |
| E8 | Pack generator, seeds, answer key | build time; tests only |

## 2. Security threats (STRIDE)

| # | Element | STRIDE | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|---|
| S-01 | E1 | Spoofing | A body or query names another user, role, scope or clearance | Decision uses the token only; contracts refuse undeclared properties (BE-09) | T-INJ-01: decision equals token-only decision / any change |
| S-02 | E1 | Spoofing | Token with no `groups` claim (overage) is treated as "no restriction" | Missing claim → no role → refuse (AM-01, F-004 FR-034) | T-TOK-02: every request 403 / any access |
| S-03 | E1 | Elevation | A user's stale token keeps a removed group | Accepted residual (D2): effect on next token; leaver timing F-009 | T-TOK-02 second part: new token decided on changed groups / old groups used |
| S-04 | E2 | Elevation | Union of roles lets a draft author approve their own draft | `own_draft` refuses whatever roles grant (AM-03) | T-ACT-03: author refused / allowed |
| S-05 | E2, E7 | Elevation | Settings unreadable or partly invalid yield an open default | Fail closed (AM-10): refuse all business requests; all opinion fields hidden | T-FC-01: 100% refused / any data |
| S-06 | E7 | Elevation | Administrator edits a mapping to give their own account a role, scope, clearance or the column profile, including during a repair while the log is down | AM-09 on every change; in repair only the two changes of AM-16 are allowed (see S-32) | T-SET-05: 403 in normal running; T-FC-04: 403 for any other change in repair / saved |
| S-07 | E7 | Tampering | Settings changed directly in the store by a non-administrator | Store: `srih_setting` write only by the administrator role (DEC-F005-01); hub refuses non-administrators | T-SET-04: 403 / saved; sandbox check FR-037 |
| S-08 | E7 | Denial of service | Administrator saves a rule set with a (scope, level) with no owning team, locking users out | Incomplete set refused 422 (AM-08) | T-SET-03: 422, unchanged / saved |
| S-09 | E3 | Information disclosure | Hidden record found by id, list, search, change feed, count or export | Store enforces as user; hub re-checks every row; same 404 for hidden and missing; counts over visible rows | T-VIS-01, T-CAN-01, T-CNT-01: zero leaks / any |
| S-10 | E3 | Information disclosure | Hidden field reaches the browser through a reply, export, search match, filter or sort | Store masks; hub masks again; hidden-field filter or sort refused | T-MASK-01, T-MASK-03, T-CNT-01: null, not found, 400 / value, found, accepted |
| S-11 | E3 | Information disclosure | Hub administrator or UST support reads business records by any route | No business right in the rights table; store roles copy it | T-ACT-04, T-ACT-05: nothing returned / any field |
| S-12 | E3 | Tampering | Half-applied scope change leaves a child or link more visible than its parent | One store transaction (RS-14); RS-13 refuses PATCH | T-SCH-04: all or nothing changed / partial |
| S-13 | E3 | Elevation | A non-S&E-lead or an S&E lead without the target scope or clearance moves a record into or out of a scope | AM-07 in BFF; store action restricted (RS-14) | T-SCH-02: 403 unchanged / changed |
| S-14 | E6 | Repudiation | An action completes with no log entry | Write before reply; `log_unavailable` stops it (FR-017) | T-LOG-07: 503 and nothing done / data or change |
| S-15 | E6 | Tampering | Caller forges the time or author of an entry | `createdon`, `createdby` set by the store; sent values refused | T-LOG-05: 400 / accepted |
| S-16 | E6 | Tampering | Any hub role edits or deletes an entry | RS-15; no update or delete privilege | T-LOG-06: 403, unchanged / changed |
| S-17 | E6 | Tampering | A user writes misleading entries directly through the Web API (content, not time or author) | **Narrowed in plan feedback 1:** only the backend service identity may create an entry, a signed-in user's token gets 403 (RS-15), so a user cannot write one at all. What remains is the BFF's own content, bounded by the field allow-list, AM-15 and the `detail` grammar | T-LOG-05 (time and writer store-set), T-LOG-06 (no change or delete), T-LOG-11 (user token refused) / any user-written entry |
| S-18 | E6 | Information disclosure | Log entry holds a field value, token, opinion value or contact detail | Field allow-list; `detail` grammar pattern; contract | T-LOG-04: zero values / any |
| S-19 | E6 | Information disclosure | A non-reviewer reads the log or receipts | Table read only by the reviewer; route refused | T-RCP-01, T-LOG-09: refused / entries returned |
| S-20 | E6 | Information disclosure | Receipt or entry reveals whether a refused record exists | One receipt `scope` and the id as sent for hidden and missing (R-13) | T-RCP-02: identical / any difference |
| S-21 | E4 | Repudiation | Event sending fails and the security team never sees a refusal | The log is the record; F-008's sender reconciles from it; failure diagnostic | T-EVT-02: entry kept / entry missing |
| S-22 | E4 | Information disclosure | An event carries a field value | Event built from the entry's allowed fields only | T-EVT-01 with T-LOG-04 scan / any value |
| S-23 | E5 | Elevation | Background job action allowed by the old `callerKind` path after switching | `AccessDecisionSource` replaces it; stand-in removed | T-BG-01: pass, stand-in unused / used |
| S-24 | E8 | Information disclosure | Answer key loaded into the hub or a mock (the oracle becomes the rule) | No import; test proves it (SYN-KEY-04) | T-KEY-01: no import / import |
| S-25 | E3 | Spoofing | Mock token accepted outside simulated mode | F-004 mock-token guard unchanged | F-004 tests stay green |
| S-26 | E3, E6 | Elevation | The backend service identity (create-only on the log, count-only for the preview) is used for anything else, or a user token is accepted where the service identity is required | The store refuses the service identity every other operation; the log and count operations refuse a user token; `ServiceCallContext` cannot be built from a user's token | T-LOG-11: service identity refused read, update, delete and every other table; user token refused on both operations / any accepted |
| S-27 | E3 | Information disclosure | The impact preview's count-only queries reveal how many records exist in a scope or level the administrator may not see | Totals only, summed in the BFF; no breakdown by scope or level leaves it; user totals null in production; directory never called | T-IMP-01, T-IMP-02: four totals, no per-cell value, nulls in production mode / any breakdown or any directory call |
| S-28 | E1 | Elevation, Denial of service | `POST /api/v1/access-log/exports`: a non-reviewer exports "who saw what", or any caller floods it to load the log with export entries or the store with reads | Only `compliance_reviewer` (AM-02 on the `report` class); page size 10,000, paged by continuation token valid 15 minutes; every page is logged and sent as `record.export`; at most 10 calls per minute per user | T-EXP-01 (others 403, logged, `access.denied`), T-EXP-02 (101 entries more than a page are all returned across pages, none dropped), T-EXP-03 (the 11th call in a minute is 429; every page has an entry) / any export by another role, any entry dropped, any page unlogged |
| S-29 | E6 | Denial of service, Repudiation | Log-write load or failure: a flood of requests makes writes fail so reads complete unlogged, or fills the queue | Sensitive or restricted read, export, change and scope change fail closed (503); a general read is held in the bounded queue of 50 and retried; a full queue fails closed; F-004's rate limit applies to every path; payload-free diagnostics `log_unavailable` and `queue_full` | T-LOG-07, T-LOG-12 (restricted read with the log down: 503, no record), T-LOG-13 (51st general read with the log down: 503) / any record returned with no entry written or queued |
| S-30 | E3 | Information disclosure | A `sensitive` or `restricted` hub-wide record is returned to any role holder because "hub-wide needs only a role" | Clearance tested for every scope, hub-wide included (`hubWideClearance`); the store enforces it too (RS-09) | T-VIS-03, T-CAN-02: the hub administrator, the compliance reviewer and a `general`-cleared engager get the missing-record reply for each canary; a cleared user gets it / any canary phrase to an uncleared user |
| S-31 | E1, E6 | Tampering | A caller puts text, a field value or an injected key into the log through the table or id of a refused read | `recordTable` and `recordIds` checked against the table-name and uuid patterns; a value that does not match is written as `invalid:<length>` (AM-15); the `detail` grammar is fixed | T-RCP-03: malformed table and ids produce `invalid:<length>`, receipt `scope`, same as the other three cases / any caller text in the log |
| S-32 | E7 | Elevation | A repair (settings unreadable) is used to change settings other than restoring them: grants a role, rewrites a mapping | AM-16: only restore the last saved valid version, or map the repair group to `hub_administrator`; every other change refused; every repair logged `access.repair` and sent as the SIM 5.2 event `admin.action` with `action=repair_restore` or `action=repair_map_group` in `detail` (tasks feedback 1 item 2; F-008's grammar, convergence feedback 1 rule 2); the SYS-011 mock raises the single-event alert `access_repair` on it (tasks feedback 2 item 5; built by this feature, T116) | T-FC-03 (both allowed repairs succeed), T-FC-04 (any other change in repair mode is refused, and a repair raises the event), T115 (an `admin.action` with `action=repair_restore` or `action=repair_map_group` raises one `access_repair` alert; near-misses raise none) / any other change saved, a repair with no event, or a repair event with no alert |
| S-33 | E7 | Denial of service | A change removes every group mapped to `hub_administrator`, or widens the acting administrator's own access by removing a hidden field or a ring-fenced scope while holding another role | AM-08 refuses a result with no administrator mapping; AM-09(b) refuses a widening change by the acting administrator, a second administrator makes it | T-SET-07 (422 naming the key, unchanged), T-SET-08 (403, unchanged; the second administrator's change is allowed) / saved |
| S-34 | E3 | Information disclosure | A `GET /api/v1/access/settings` by a non-administrator returns group mappings (who holds which scope) | Administrator-only route; the BFF alone reads the rows to decide; no other route returns a mapping row | T-SET-06: every non-administrator role gets 403, no mapping returned / any row |
| S-35 | E3 | Information disclosure | A document of a moved record stays readable in the old scope until F-007 moves it | A held `IncompleteMove` per linked Document; the Document is visible only to users who can see both scopes while it is `moving` | T-SCH-06: the old-scope-only user gets the missing-record reply, the both-scope user gets it with `moveStatus` `moving`, after F-007's stand-in completes the move the row is `completed` / any field to the old-scope-only user |
| S-36 | E4 | Repudiation, Tampering | A caller sends a chosen `x-request-id` (for example one already used) so that F-008's outbox treats a new refusal's event as a duplicate and drops it, hiding repeated refusals from the security team | The outbox key is `access:<logEntryId>:<partNumber>`, from an id the BFF generates per access-log entry (`newId()`), as F-008 does (`bff-refusal:${newId()}`, `audit:${record.id}`); the caller's request id is only in `detail` for correlation (**Decision**, tasks feedback 2 item 1; data-model §9) | T-EVT-02 event-key case (T013): two refused reads sending the same `x-request-id` give two outbox entries with different keys / one entry, or any key holding a caller-sent value |

## 3. Privacy threats (LINDDUN) for the new data flows

| # | Flow | LINDDUN | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|---|
| L-01 | Access log (E6) | Linkability, identifiability | The log builds a profile of each hub user's reading habits | Logged reads limited to Q1's three cases (FR-016); one entry per request; reviewer-only; retention decided by the compliance owner (A-07) | T-LOG-02: no entry for non-logged reads / entry written |
| L-02 | Access log (E6) | Disclosure of information | Opinion values about stakeholders copied into the log | Field names only, never values (FR-017, DC-08) | T-LOG-04 / any value |
| L-03 | Log reads (E6) | Unawareness, non-compliance | The reviewer's own reads of who saw what go unrecorded | Log reads are logged (FR-030) | T-LOG-09 / missing |
| L-04 | Settings → user access (E7) | Identifiability | A user's roles, scopes and clearance (general-personal, P-04) are stored or logged | Worked out per request, never stored; not in any entry beyond `adminRole=` | T-LOG-04 scan includes role lists / found |
| L-05 | Impact preview | Disclosure | The preview reveals which users or records are affected | Totals only (R-12); no breakdown; user totals null in production | T-IMP-01, T-IMP-02: four totals / any identifier or breakdown |
| L-06 | Security events (E4) | Disclosure | Events leave the hub with record content | No field value; F-008 decides the destination inside the client environment | T-EVT-01 / value found |
| L-07 | Access report export (E1, E6) | Disclosure, Non-compliance | The export is a bulk copy of who read what; it is paged and may be kept outside the hub | Reviewer only; every page logged and sent as an event; no field value in any line; the report is of the log and holds ids only; retention of exports is for the compliance owner (A-07) | T-EXP-01, T-LOG-04 scan over the report / any non-reviewer, any value |
| L-08 | Access log, `actingUser` (E6) | Identifiability | The acting user is held in a column the service identity writes, so a mistaken identity would attribute reads to the wrong person | `actingUser` is set from the verified token's object id only, never from the body, query or a header; `unknown` for a token that failed verification | T-LOG-10 (the account's own object id is recorded), T-INJ-01 extended (a body `actingUser` is 400) / any other value |
| L-09 | Impact preview (E3) | Disclosure | A user count in production would require a directory call to every user's groups | Production user totals are `null`; the directory is never called | T-IMP-02 / any directory call |

## 4. Connector and AI cases

- **Connector**: CON-08 failure modes are F-005's; F-006 adds `log_unavailable` (S-14) and the bound action's 412 (conflict, nothing changed). No new connector.
- **AI**: no AI runs. FS-ACC-06 (F-019) must call `packages/access-model`; an AI surface not in the ring-fencing pack is a gap for F-019 to close (T-RFP-01 lists the surfaces that exist).

## 5. Residual risks for the security lead

| Risk | Why it remains | Owner | Gate |
|---|---|---|---|
| All access evidence is simulated until the real Dataverse solution exists | DEC-F005-02 / DEC-F006-17 | Product owner | Next replanning |
| Stale token keeps removed groups until reissued (S-03) | D2 | Security lead | Accepted at G2 (D2) |
| Directly written log content (S-17) | Narrowed by plan feedback 1: only the backend service identity may create, so a signed-in user can no longer write an entry through the Web API. What remains is the BFF's own content, limited by the field allow-list and AM-15 | Security lead | Sandbox run |
| **Documents of a moved record (CHK035)** | F-005 gives Document no parent, so a scope change does not move the file. F-006 holds the metadata move (`IncompleteMove`, S-35) but the file in SharePoint stays where it was until F-007 moves it with its record | **F-007** (its cross-scope move carries documents with their record) | **Next replanning** (add to the roadmap entry for F-007) |
| General-read entries lost on restart | An entry waiting in the bounded queue (at most 50, general reads only) is lost if the process restarts before it is written; the platform's audit (F-008, CON-12) is the second record | Security lead | **Accepted at G3** by the security lead (G3 decision 3, `governance/approvals/006-access-model/G3.yaml`): at most 50 general-read entries, never a `sensitive` or `restricted` one; production monitoring F-011 |
| Timing differences between refused, not found and allowed (CHK036) | No requirement and the simulated suite cannot test timing | Security lead | Sandbox run |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |

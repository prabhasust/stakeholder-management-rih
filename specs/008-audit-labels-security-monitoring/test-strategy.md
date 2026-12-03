# Test strategy — F-008

**Status:** Ready for review (G3). Owner: test lead (QA lead role).

## Levels and suites

| Level | Suite | Runs | Counts as evidence for |
|---|---|---|---|
| Unit (no network) | simulated | every change | rules in `packages/security-domain`, alert rules, mapping, detail grammar, settings |
| Contract | simulated | every change | each mock and the BFF against its file in `contracts/`, undeclared properties refused |
| Simulation (mocks on loopback, fake clock, five fault modes) | simulated | every change | connector behaviour, no loss, lifecycle; **early warning only** for access rules (NFR-INT-11) |
| Sandbox (CON-12 against the simulation tenant) | sandbox, run by a person | nightly and each release candidate | parity (NFR-004); real label and audit behaviour |
| Access and ring-fencing | simulated now, sandbox later | every change | early warning; real evidence is F-006's ring-fencing pack in sandbox (GTE-RF-01, GTE-INT-06) |
| Security | simulated | every change | tokens, live refusal, data class, immutability |
| Pack | simulated | every change | seed, inputs, counts, determinism, safety |
| End to end, accessibility, AI, performance | — | — | Not applicable here: no screen, no AI; only the start-up budget (TS-MOCK-06) |

**Test-first:** each test below is written and seen to fail before the code that makes it pass, and asserts what a caller observes (a response, a refusal, a count, a value). Test names start with the trace ID, for example `it("US1-15 FR-004: approval at minute 61 gives no access", …)`.

**Test data:** only the pack additions built by script (FR-034, FR-037) and the SYS-010 seed. No hand-written fixture except the six fault fixtures, which the generator also builds.

## Test catalogue (IDs used in plan.md and threat-model.md)

### Elevation lifecycle (`tests/integration/elevation-lifecycle.test.ts`, unit tests for the rules)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-ELEV-01 | US1-1 | `hasActiveElevation` false for a support admin with no approval |
| TS-ELEV-02 | US1-2 | 201 `awaiting_approval`; no access; one `privilege.elevated step=requested` at the SIEM mock |
| TS-ELEV-02b | T-BFF-01 | body with `user` → 400; record holds the token's `directoryId` |
| TS-ELEV-02c | T-BFF-02 | engager token → 403 and one `access.denied` |
| TS-ELEV-03 | US1-3 | no reason → 400 `missingField=reason`; no minutes → 400 `missingField=minutes`; a reason of exactly 500 characters after trimming → 201; 501 → 400 `missingField=reason` (D-RSN); nothing stored on any 400, so the access report does not list the request; a body over 4 KB → 413 and nothing stored; a malformed `requestId` on read or end → 400 |
| TS-ELEV-04 | US1-4 | approval at minute 0+x → start = approval time, end = +60; PAM status shows support member added; one `privilege_elevation` alert |
| TS-ELEV-06 | US1-6 | deny → outcome `refused`; event at SIEM mock |
| TS-ELEV-07 | US1-7 | `approval_never_arrives` → `lapsed` at minute M; never active |
| TS-ELEV-08 | US1-8 | at `approvedEnd` the check answers no; `ended` event; SIEM status page shows start and end |
| TS-ELEV-09 | US1-9 | `removal_fails` → check answers no at `approvedEnd`; `removal_failed` event |
| TS-ELEV-10 | US1-10 | end early → check answers no from that moment; `ended_early` event |
| TS-ELEV-12 | US1-12 | role not on list → 422 `role_not_on_list`; logged |
| TS-ELEV-13 | P-06 | unknown tool request → never active; one `unmatched` event (an event only, no step row). A tool request stamped earlier than the last read but made visible after it is still listed by the stored cursor and sends one `unmatched` event (D-CUR) |
| TS-ELEV-14 | US1-14 | M+1 → 422 `over_maximum` with `maximumMinutes`; exactly M → 201 |
| TS-ELEV-15 | US1-15 | 60-minute request: approval read at 50 → active [50, 110); at 60 and 61 → mock refuses; with check off → hub refuses (by its own clock) |
| TS-ELEV-16 | US1-16 | SIEM down at approval → elevation starts; after recovery request, approval and start events each arrive once |
| TS-ELEV-17 | T-BFF-04 | 429 with `Retry-After` past the caller limit |
| TS-ELEV-18 | US1-18 | full lifecycle → each step once, `source=srih-hub`; PAM mock sent nothing to SIEM; one alert |
| TS-ELEV-19 | P-05 | two overlapping elevations → each reported; check yes while either is in time; `openedBy` is the union |
| TS-ELEV-20 | US1-19, FR-001 | active elevation → `hasActiveElevation` returns `active: true` with exactly the role's scopes and levels; two overlapping → the union; none → `active: false` with empty lists |

### Hub approval check (`tests/unit/approval-check.test.ts`, integration with `approval_check_off`)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-APPR-01 | US1-5 support-group approver (incl. requester, incl. also in approver group) | mock refuses; with check off hub outcome `approval_refused_by_hub`; check false; event logged |
| TS-APPR-02 | US1-13 approver outside the group | same as above |
| TS-APPR-03 | requester approves own request | `approver_is_requester` |
| TS-APPR-04 | D-LAPSE boundary | `S <= A < S + M` accepted; `A = S + M` and later refused |
| TS-APPR-05 | D-CLK, FR-003 | the hub's clock decides: the tool reports `decidedAt` inside the window but the hub's read is at `S + M` → refused `approval_after_lapse`; the reverse (tool time late, hub read in time) → accepted; the step keeps `toolDecidedAt` as evidence and start and end use the hub's read time |
| TS-APPR-06 | D-WIN, FR-004 | 60-minute request approved at minute 59 (hub read) → active from 59 to 119, never beyond 2M − 1 = 119 minutes from submission |

### Access report and immutability (`tests/integration/access-report.test.ts`)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-RPT-01 | US1-11 | every played elevation and every refused, lapsed, over-maximum request listed with all FR-008 fields; count equals played |
| TS-RPT-02 | US1-17 change/delete | PUT, PATCH, DELETE → 405 with `Allow: GET` for hub admin and support admin during an elevation; one `access.denied` each with `door=bff;requestId=…`; the request and step tables are unchanged. The audit tables only (the outbox is working state and is not in this test) |
| TS-RPT-02b | D-STO, T-STO-01 | the in-memory audit adapter has no update or delete method and refuses one if called; a lapse, an approval and a failed CON-14 call each add a step row and leave the request row byte-identical |
| TS-RPT-05 | D-STO | the outcome in the view and the report is derived: a request with steps `lapsed` then `approval_refused_by_hub` reads as `lapsed` (first terminal step wins) and lists both steps; the same rows always give the same outcome |
| TS-OBX-01 | D-STO | the outbox accepts an update of `status`, `attempts`, `nextAttemptAt`, `lastErrorCategory` and refuses an update of `event` or `eventKey`; no delete |
| TS-OBX-02 | D-CUR | the cursor table accepts an update of `cursor` and `updatedAt` and refuses an update of `feed`; no delete; the stored value is the tool's string, passed back unchanged |
| TS-RPT-03 | US1-17 reader | non-reviewer → 403 (report) / 404 (request), logged |
| TS-RPT-04 | US1-17 retention | no value set → retention reads 7 years; period outside → 400 |

### Security events and dispatch

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-EVT-01 | US2-1, SC-001 | 10 of 10 types arrive once with all nine fields; `user` has no `@` |
| TS-EVT-02 | FR-010 | an event with an extra field is refused by the builder and by the mock (400) |
| TS-EVT-03 | US2-2 | detail with free text or unknown key refused; received-fields holds only `security`. **Added (plan feedback 3):** a detail carrying `reason=` (any value) is refused by the event builder before the outbox, and by the monitoring mock with 400; nothing is stored |
| TS-EVT-03b | P-03 | no received event contains the request's reason text |
| TS-EVT-04 | FR-007 | each step maps to one `privilege.elevated` event with `record.table=srih_elevationrequest` |
| TS-EVT-05 | US2-3, SC-002 | SIEM down 30 minutes (fake clock) → received count equals sent count |
| TS-EVT-06 | US2-4, duplicate | 429 → wait ≥ `Retry-After`; duplicate mode → each event stored once |
| TS-EVT-07 | US2-13, FR-010, P-17 | a refused BFF call (non-support requester, change attempt) → one `access.denied` at the SIEM mock with `door=bff;requestId=<the call's correlation id>`; no extra field in the event; a detail with `door` and no `requestId` (or the reverse) is refused by the builder before the outbox, and by the mock with 400 |
| TS-ATT-01 | US1-20 (Proposed), FR-003 | a support-group member's refused approval → the next read lists it; one `access.denied` for the approver with `action=approve_elevation;refusal=approver_in_support_group` reaches the SIEM mock; a second read adds none |
| TS-ATT-02 | US1-20 (Proposed) | the mock's `GET /pam/approval-attempts` lists only refused attempts after the `cursor` given and returns a new `cursor`; with the mock throttled the job keeps its stored cursor, retries and loses none; accepted attempts are never listed. **Added (D-CUR):** an attempt the mock stamped earlier than the last read but recorded after it is still listed on the next read with the stored cursor, and its `access.denied` is sent once (a second read adds none) |
| TS-CUR-01 | D-CUR | the cursor is stored only after every page of a read is queued: a read that fails on page 2 leaves the stored cursor unchanged and the next read lists the same range again; an omitted cursor on the first read lists all; a cursor the tool did not issue → 400 |
| TS-CUR-02 | D-CUR-400 | hub-side: the mock answers 400 to the stored cursor (set to a value it did not issue) → the hub clears the stored cursor, re-reads from the first page and sends no event twice (items already seen are ignored by `eventKey`); the new cursor is stored only after the whole re-read is queued; a second 400 on the re-read (no cursor sent) is held as bad_data and the cursor stays absent; the same for `GET /pam/requests` (no second step row for an approval already recorded) |

### SIEM mock rules (`tests/unit/siem-rules/*.test.ts`)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-SIEM-01 | US2-5 default | 501 rows alert; 500 none |
| TS-SIEM-02 | US2-5 setting 1,000 | 501 none; 1,001 alert |
| TS-SIEM-03 | US2-6 | 5 denials in 10 minutes alert; 4 none; 5 over >10 minutes none |
| TS-SIEM-04 | US2-7 elevation start | one alert |
| TS-SIEM-05 | US2-7 admin restricted read | one alert for `support_admin` and for `hub_administrator` |
| TS-SIEM-06 | US2-7 AI permission test failure | one alert |
| TS-SIEM-07 | US2-7 flow failure | one alert |
| TS-SIEM-08 | US2-12 negatives | four near-miss events → 0 alerts |
| TS-SIEM-09 | US2-8 | alert record names rule and triggering events; channel message on record and status page |
| TS-SIEM-10 | US2-9 | filter by type, user, window returns exactly the matching events |

### Audit and labels

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-AUD-01 | US3-1, SC-005 | 31 audit events read match the answer key with 0 differences |
| TS-AUD-02 | US3-5 | non-permitted caller refused; each of the 20 plants returned to the permitted caller only |
| TS-AUD-03 | US3-6 | throttled → waits ≥ `Retry-After`; duplicate → taken once; none lost |
| TS-AUD-04 | US2-11 | every audit event read is forwarded once to the SIEM mock; audit mock sent nothing to SIEM |
| TS-LBL-01 | US3-2 | sensitivity labels map one to one to the three levels; retention labels listed |
| TS-LBL-02 | US3-3 | applied labels read back identical |
| TS-LBL-03 | US3-4 | unmapped label → refused; labels unchanged; no call made |
| TS-LBL-04 | US3-7 | permitted caller gets labels; other caller not found |

### Connectors (each of CON-12, CON-13, CON-14)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-CONN-01 | FR-022 | `health()`, `capabilities()` list the operations; every failure is one of nine categories |
| TS-CONN-FAULT | US4-8, SC-008 | down, slow (10 s vs 5 s time-out), throttled, bad data, duplicate → shared category; 0 items lost |
| TS-CONN-MODE | US4-9 | live refused in simulation; CON-12 moves simulated ↔ sandbox by one setting |
| TS-CONN-MAP | FR-026 | `mapping.ts` round-trip tests |
| TS-CONN-DC | US4-11 | a field of an unapproved class is not sent; mock received-fields confirms |
| TS-CONN-RID | US4-10 | the request identifier appears in the mock request log |
| TS-CONN-LOC | US2-10 | location recorded outside Australia → cannot enable |

### Mocks

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-MOCK-01 | FR-028 | each operation in each mock contract responds as declared |
| TS-MOCK-02 | FR-029 | reset returns to starting state; request log readable |
| TS-MOCK-03 | FR-031 | Graph field names, paging and error body; 429 carries `Retry-After` |
| TS-MOCK-04 | US4-12 | a real-looking token refused by all three; a mock token refused outside the mock |
| TS-MOCK-05 | FR-029 | status page shows what was received |
| TS-MOCK-06 | US4-1, SC-006 | `npm run start:local` → all mocks ready under 300 s, no network |
| TS-MOCK-07 | US4-16 | each status states `mockVersion` and `copiesInterface` |
| TS-PAM-02 | FR-003 | mock refuses each bad approval and logs the attempt |
| TS-PAM-03 | FR-006 | support group member added on approval, removed at end |
| TS-PAM-04 | FR-030 | three PAM fault modes behave as specified |
| TS-PAM-05 | P-16 (Proposed) | `GET /pam/approval-attempts` and `GET /pam/requests` answer as their contract declares (`cursor` in and out), including 401 for a non-mock token and 429 with `Retry-After` when throttled |

### Pack (`tests/unit/f008-pack.test.ts`)

| ID | Scenario | Pass criterion |
|---|---|---|
| TS-PACK-01 | US4-2 | SYS-010 seed built by script; every item has scope, sensitivity, responsible person, permitted viewers; pack version recorded; offsets from T |
| TS-PACK-02 | US4-3 | seed from another pack version refused at start |
| TS-PACK-03 | US4-4 | no item outside the pack except fixtures; SYN-CHK-15, 16 green |
| TS-PACK-04 | SYN-TIM-01 | dates re-based to the run's T |
| TS-PACK-05 | US4-5 | no seed for SYS-011/012; inputs cover 10 types, thresholds, negatives, every US1 outcome |
| TS-PACK-06 | US4-6 | every item used by a connector test has `seededBackends` and expected results; answer key not under any product path |
| TS-PACK-07 | US4-7, SC-007 | exactly 20 access plants; exactly 2 fault fixtures per mock, outside volume counts; 31 audit events; 8 staff accounts |
| TS-PACK-08 | US4-13 | every item marked simulated; staff accounts have no personal name; name screening passes |
| TS-PACK-09 | US4-17, NFR-005 | two builds byte-identical |
| TS-SET-01 | T-CFG-01 | invalid settings → start refused with the field named |
| TS-SBX-01 | US4-14, NFR-004 | person runs CON-12 contract tests in sandbox; results equal simulated |

## Coverage and sign-off

Every FR, NFR and acceptance scenario maps to at least one ID above (plan "Requirement-to-design map"). Line coverage is not a target; the requirement map is. Excluded: live mode, real SIEM and PAM products (NFR-002). Sign-off: test lead at G4 (tasks) and G5 (code); sandbox results by the person who ran them at G6.

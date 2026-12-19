# Test strategy (D07) — F-032

**Ready for review.** Test first (P10): each test below becomes a task that writes the failing test and runs it. The
task records the failing run (command and failure seen) as **Observed** evidence, and only then is the code written.
All data comes from the pack (2.32.0) and its answer key. A test that checks seeded records:
- takes its expected results from the answer key (SYN-KEY-06), never from typed-in values or the generator's rules;
- counts the answer-key cases it ran, and fails when that count is 0 (constitution 1.6.0 P10).

Every door, job and mock is reached through the started system (`tests/helpers/started-system.ts` `startSystem`, P10
served-when-started), and the three read doors are also run by the access probe. Mock results are early warning, not
proof (NFR-INT-11); sandbox runs are a person's.

Suites (existing): Vitest `tests/unit`, `tests/contract`, `tests/integration`, `tests/system`, `tests/security`;
Playwright `tests/e2e`. Faults are set with the Teams mock's fault switch (F-002 `FaultMode`). Time is moved with F-002's
`SimulatedClock`.

## Tests (pass = what a caller observes; fail = the opposite or anything more)

| ID | Spec | Suite | Pass | Fail |
|---|---|---|---|---|
| T-CTR-00 | P5 | contract | **first task**: both OpenAPI files, `teams-seed.schema.json`, `teams-answer-key.schema.json`, `notification-settings.schema.json` parse; every `$ref` resolves; every object schema refuses undeclared properties; every BFF operation lists 401, 429, 503 | parse error, unresolved ref |
| T-RULE-01 | FR-011 | unit | 6 kinds, 6 kind words in contract order | mismatch |
| T-RULE-02 | FR-010 | unit | `teamsAllowedFor`: restricted → no; ring-fenced scope → no; unreadable setting → no; else yes | any |
| T-RULE-03 | FR-008, FR-043 | unit | event keys per data-model §4; row id = UUID v5(eventKey:recipient); same inputs, same id | any |
| T-RULE-04 | FR-015, FR-016 | unit | F-034 values `teams`, `teams-and-email` → on; others → off; risk-escalated always on | any |
| T-RULE-06 | FR-009, FR-010, RS-47 | security | a signed-in user creates a row for a `record` they may not open, or naming a `recipient` the record does not name (owner, informed, consulted) or who is not a hub user | each refused; store holds 0 new rows; a row for a readable record and a named recipient is accepted |
| T-RULE-07 | FR-010, RS-47 | security | a signed-in user supplies `teamsAllowed`; and creates a valid row on a restricted record and on a ring-fenced scope | supplied value refused; stored rows are `no`; a general record stores `yes`, worked out by the hub |
| T-RULE-08 | RS-47 | security | a signed-in user creates a row with `raisedBy` of someone else | refused; 0 rows |
| T-RULE-09 | RS-47, OI-F032-RETENTION | security | delete a row as a user, an administrator and the job identity; list a row older than 30 days | each delete refused; the old row is hidden from the list but still in the store |
| T-RULE-05 | FR-013 | unit | wording of placeholders only accepted; free text refused naming `value` | free text saved |
| T-REM-01 … T-REM-08 | Story 1 sc. 1–8; FR-002 | system | per answer-key commitment and step: recipients, one row, one Teams message with "Commitment reminder" only; Done/Cancelled none; rerun once; ≤ 5 min; no made-up step; re-planned steps; no title read above general | any count or content difference |
| T-REM-09, T-REM-10 | Story 1 sc. 9, 10 | system | consulted user as informed user; a consulted user who may not open gets nothing. **Expected-blocked** until OI-F032-CONSULTED: written and run, marked expected-blocked, **not counted as pass** | — |
| T-POS-01 … T-POS-03 | Story 2 | system | approver row and Teams on submit; author and owner on approve/return; same person once; no return comment | any |
| T-ESC-01 … T-ESC-06 | Story 3 | system | contacts notified ≤ 5 min; muted still notified; same level not again, ELT→Board once; contact who may not open gets nothing and the causer sees 1; restricted risk in-hub only; contact list change used next time | any |
| T-OWN-01 | Story 4 sc. 1 | system | old and new primary owner each one row and one message; secondary change nothing | any |
| T-CAP-02 … T-CAP-04 | Story 4 sc. 2–4 | system | one capture summary with the count as the user; none at 0; nothing sent with no user | any |
| T-RF-01 … T-RF-13 | Story 5 | security | per scenario (non-hub refused and counted; out-of-scope nothing; Teams content check; in-hub content check; link re-checks access; mock log has no outside recipient; pack fails on a leak; access removed → gone from list and count; restricted in-hub only; admin sees nothing; wording audited; reclassified before send → no message; moved into ring-fenced scope → no message, entry stays) | any leak |
| T-LIST-01 … T-LIST-11 | Story 6 | system + e2e | list newest first, count; mark read; other user refused and security-logged; choices; risk escalation refused; muted reminder in-hub only; admin default applies; axe at two sizes; browsers; keyboard; DSAR procedure and notice list both tables | any |
| T-CON-01 … T-CON-12 | Story 7 | contract + integration | per scenario against the Teams mock (service identity; three operations only; non-hub `not_allowed`; 429 waits ≥ Retry-After; slow → `timeout`; down → breaker, `unavailable`, held aside; malformed → `bad_data`; duplicate → one job send; health in each mode; no content in logs; unknown outcome held aside; send-back re-checks) | any |
| T-MCK-01 … T-MCK-20 | Story 8 | contract + system | per scenario (start ≤ 5 min offline; Graph shape; 429; seed from pack; other version refused; seed ⊆ pack; offsets re-based; minimum counts from the answer key; plants; ≤ general; real/seed forms match, rebuild identical; safety scan; reset; description; real token refused; not in deploy inventory; status view; pack 2.34.0 and all 25 seeds re-derived; `teams.meeting` intake plays; duplicate mode no de-dup) | any |
| T-KEY-01 … T-KEY-04 | Story 9 | contract | every seed item has an answer-key entry; plants name who may and may not see; fixtures name the error; key loaded by no mock or hub code | any |
| T-MODE-01 … T-MODE-11 | Story 10 | integration | per scenario (sandbox by one setting; live refused; location not Australia or unrecorded refused; parity suite ready; one request id end to end; class filter; spec reviewed (E12); one contract and mapping; limiter holds back; TLS < 1.2 refused; enabled only in Australia) | any |
| T-RACE-01 | G2 condition 3; FR-043 | integration | scope change before claim → 0 calls, `not-sent` `teams-not-allowed`; after claim → exactly 1 content-free message, row `sent`, `teamsAllowed` `no` | a call after refused claim; 2 messages |
| T-HOOK-02 | FR-046, RS-50 | system | **Written by F-049** (hand-over, DEC-F032-17): when F-049 opens the scope-change route, a change through that route sets every pending row of the record to `teamsAllowed` `no` | route change leaves a row `yes` |
| T-HOOK-01 | FR-046, RS-50 | system | through the started backend's `AccessControlledRecords.changeScopeAndSensitivity` (`services/bff/src/access/access-scope-change.ts`): every pending row of the record and its children → `teamsAllowed` `no`, new scope and sensitivity; sent rows unchanged. The HTTP route is F-049's | any pending row left `yes` |
| T-START-01 | P10 | system | `npm run start:local` / `startSystem()` serves the Teams mock on 3458, the six notification operations and registers `notification-send` (listed-use check passes only with the catalogue wording) | unwired part |
| T-PERF-01 | NFR-001 | system | single deliveries per kind within 5 minutes, from run history and row times | over 5 minutes |
| T-TLS-01 | NFR-002 | integration | TLS < 1.2 or plain HTTP refused by mock and connector | accepted |
| T-OFF-01 | NFR-003 | CI | suite passes with network blocked | needs network |
| T-SEC-01 | FR-032 | security | `mocks/teams/` and `connectors/teams/` separate; mock absent from the deployment inventory; no product import of `mocks/` | any |
| T-LOG-01 | FR-021, FR-042 | security | no notification text or recipient id in any log, diagnostic or run history | any |
| T-PIC-01 | P21; FR-017 | e2e | pictures at 1440×900 and 390×844 from the system started by `npm run start:local`, in the light theme of `design/design-system.md`, in all seven states (loading, empty, unread, all read, error, capture summary shown, risk escalation fixed); compared with `design/design-system.md`; each difference fixed or recorded | a difference not fixed or recorded |

## Tests a person runs in sandbox mode (T125; E05 check 7)

An agent runs every test above in simulated mode only. The tests below are **run by a person** in sandbox mode (the UST tenant or a
vendor test system), with the settings of `connectors/teams/SANDBOX-HANDOFF.md`. A simulated pass of any of them is early warning,
never proof (NFR-INT-11).

| Test | What the person runs | Why a mock cannot show it |
|---|---|---|
| T-CON-01 to T-CON-03, T-CON-04 to T-CON-09 | `teams-connector-send.test.ts` and `teams-connector-faults.test.ts`, unchanged, with the sandbox settings | the real Graph answers, errors and limits |
| T-MODE-04 (parity) | one notification of each of the six kinds, results and Graph error mapping compared with the mock's | parity needs the real service |
| T-RF-01, T-RF-06, T-MCK-09 (real access rules) | only the recipient sees the message; a guest and a non-hub user are refused | the mock applies a copy of the rules |
| T-CON-04, T-CON-05 (Teams limits) | the real request limit and `Retry-After`, against the Proposal values (30 requests per 1,000 ms, retry after 1 s) | the mock's limit is the Proposal value |
| OI-01, OI-03, OI-F032-RETENTION | the Teams app and Graph permission approvals, and how long Teams keeps a message | only a person can close them |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-REM-01, T-REM-02, T-POS-01, T-POS-02, T-ESC-01, T-ESC-02, T-OWN-01, T-LIST-06 |
| SC-002 | T-REM-01 to T-REM-03, T-REM-06, T-REM-07 |
| SC-003 | T-PERF-01, T-REM-05 |
| SC-004 | T-RF-01, T-RF-02, T-RF-06 to T-RF-08 |
| SC-005 | T-RF-03, T-RF-04, T-MCK-09, T-LOG-01 |
| SC-006 | T-LIST-05, T-LIST-06, T-ESC-02 |
| SC-007 | T-CON-04 to T-CON-08, T-CON-11 |
| SC-008 | T-MCK-04, T-MCK-08, T-MCK-10 |
| SC-009 | T-KEY-01 |
| SC-010 | T-MCK-09, T-KEY-02 |
| SC-011 | T-MCK-01, T-MCK-18 |
| SC-012 | T-MODE-02, T-MODE-03, T-MODE-06 |

## Requirement to test

| Req | Tests | Req | Tests |
|---|---|---|---|
| FR-001 | T-REM-01, T-POS-01, T-ESC-01, T-OWN-01, T-CAP-02 | FR-025 | T-MODE-06 |
| FR-002 | T-REM-01 to T-REM-10 | FR-026 | T-MODE-03, T-MODE-11 |
| FR-003 | T-POS-01 to T-POS-03 | FR-027 | T-MODE-05 |
| FR-004 | T-ESC-01 to T-ESC-06 | FR-028 | T-MODE-09 |
| FR-005 | T-OWN-01 | FR-029 | T-CON-04 to T-CON-07, T-MODE-04, T-MODE-06 |
| FR-006 | T-CAP-02 to T-CAP-04 | FR-030 | T-MCK-03, T-MCK-13, T-MCK-17, T-MCK-20 |
| FR-007 | T-PERF-01, T-REM-05, T-CON-06 | FR-031 | T-MCK-02, T-MCK-14, T-MCK-15 |
| FR-008 | T-REM-04, T-POS-03, T-CON-08, T-RULE-03 | FR-032 | T-MCK-01, T-MCK-16, T-SEC-01 |
| FR-009 | T-RF-01, T-RF-06 | FR-033 | T-MCK-04 to T-MCK-07 |
| FR-010 | T-RF-02, T-RF-08, T-RF-09, T-RF-12, T-RULE-02, T-RULE-06, T-RULE-07 | FR-034 | T-MCK-08 |
| FR-011 | T-RF-03, T-RF-04, T-RULE-01 | FR-035 | T-MCK-10 |
| FR-012 | T-RF-05 | FR-036 | T-MCK-11 |
| FR-013 | T-RF-11, T-RULE-05 | FR-037 | T-MCK-12 |
| FR-014 | T-LIST-01 to T-LIST-03 | FR-038 | T-MCK-18 |
| FR-015 | T-LIST-04 to T-LIST-06 | FR-039 | T-KEY-01 to T-KEY-04 |
| FR-016 | T-LIST-07, T-ESC-06, T-REM-06, T-REM-07, T-RULE-04 | FR-040 | review: no CON-02 send, F-017 "sends nothing" tests unchanged and passing |
| FR-017 | T-LIST-08 to T-LIST-10, T-PIC-01 | FR-041 | T-RF-07, T-RF-08, T-RF-13 |
| FR-018 | T-CON-01 | FR-042 | T-CON-08, T-CON-11, T-REM-04 |
| FR-019 | T-CON-02, T-CON-03 | FR-043 | T-RF-12, T-RACE-01, T-CON-01 |
| FR-020 | T-CON-04 to T-CON-09 | FR-044 | T-MCK-19 |
| FR-021 | T-CON-10, T-LOG-01 | FR-045 | T-CON-06, T-CON-12 |
| FR-022 | T-MODE-07 (review E12) | FR-046 | T-HOOK-01, T-OWN-01, T-POS-01, T-ESC-01 |
| FR-023 | T-MODE-08 | FR-047 | T-LIST-03, T-LIST-11 |
| FR-024 | T-MODE-01, T-MODE-02 | NFR-001 | T-PERF-01 |
| NFR-002 | T-TLS-01, T-MODE-10 | NFR-003 | T-OFF-01 |
| NFR-004 | T-MODE-03, T-MODE-11 | NFR-005 | T-MODE-09 |

## Sources used

As `plan.md` "Sources used".

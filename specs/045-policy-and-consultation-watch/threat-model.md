# Threat model (D04): F-045 Policy and consultation watch

**Status**: Draft for the security lead (G3; GTE-SEC-03). **Method**: STRIDE per element; LINDDUN for the new data
flows; connector cases. Each threat has a control and a test with a pass and fail criterion (tests in
`test-strategy.md`). Mock results are early warning only (P18).

## Elements and trust boundaries

| Id | Element | Boundary |
|---|---|---|
| E1 | Watch screens and page sections (browser) | B1 browser ↔ BFF (user token) |
| E2 | F-045 doors in `services/bff` (suggestion rule, receipt reader) | B1; B2 BFF ↔ CON-08 as the signed-in user |
| E3 | Watch read job in `services/background` | B4 job ↔ CON-08 as `MOCK-RECORDS-POLICY-WATCH-PERSONA`; B5 job ↔ CON-15 as its service persona |
| E4 | CON-08 and the records mock (five tables, RS-W1 to RS-W6) | B2, B4 |
| E5 | CON-16 call from the BFF | B6 BFF ↔ portal (CON-16 service persona; receipt id only) |
| E6 | Feeds mock, portal mock (F-037) | B5, B6 |
| E7 | Access log (F-006) | B3 BFF ↔ CON-08 as the access-log identity |
| E8 | F-034 settings (approved sources) | B1, B2 |
| E9 | Engine grants in process (ADR-F045-04) | in process |

## STRIDE

| # | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| S1 | E2 | Spoofing: a body names another user as decider | Identity from the validated token only; undeclared properties refused | T-CTR-01, T-AUD-01 | Pass: 400 on a body `decidedBy`; fail: entry for another user |
| S2 | E3 | Spoofing: another job or user uses the watch persona | Branded context only from `createPolicyWatchCallContext`; persona token issued to the job only | T-SVC-03 | Pass: no other code path compiles with it; fail: any |
| T1 | E4 | Tampering: a user edits a watch item's title, dates, scope | RS-W2: only the watch persona writes items; fixed fields never change | T-SVC-03, T-FENCE-01 | Pass: user write 403; fail: accepted |
| T2 | E4 | Tampering: two decisions for one pair | RS-W4 unique key | T-SUG-07 | Pass: one row; fail: two |
| T3 | E2 | Tampering: accept a target that is no longer suggestible | Rule evaluated again at accept | T-SUG-08 | Pass: 409 `not_suggested`; fail: link |
| T4 | E8 | Tampering: a real source added to the approved list | `limits.allowed` (CR-F045-05); CON-15 approved list and location check (F-037) | T-SRC-02, T-SRC-01 | Pass: 400 and logged, no request; fail: listed or called |
| T5 | E2, E4 | Tampering by side effect: `getWatchItem` is a GET that stores a status for a Q4 user, so a replayed or prefetched GET (browser prefetch, a crafted link, a script) makes repeated writes and log entries | Only `getWatchItem` stores, only for Q4; stores only when the status changed or the stored time is 5 minutes old; `listWatchItems` never stores; the log entry is written first and a failed log write stores nothing (DEC-F045-22) | T-RCP-09, T-RCP-10, T-RCP-11 | Pass: at most one store and one entry per change or per 5 minutes; none from the list; log failure stores nothing; fail: a store per request |
| T6 | E2, E4 | Tampering: a failure between the link and the decision leaves an accepted pair that no user can finish | Link first (idempotent by pair), then the decision; the next accept completes it (DEC-F045-23) | T-SUG-10 | Pass: one link, one decision after the next accept; fail: stuck or doubled |
| R1 | E7 | Repudiation: accept, reject, link, unlink, receipt or refusal with no record | Access-log entry per event (data-model §7), fail closed `log_unavailable` | T-AUD-01 | Pass: one entry each; fail: missing |
| I1 | E2 | Disclosure: suggestions reveal a hidden issue or person, or its count | Rule runs as the caller; counts only over openable records | T-SUG-04, T-FENCE-01 | Pass: no trace; fail: any |
| I2 | E2 | Disclosure: hand-link reply differs for hidden and missing targets | Same 400 `link_target_not_found` body | T-LNK-01 | Pass: identical bodies; fail: differ |
| I3 | E4 | Disclosure through decision or link rows of a hidden target | `pair-stricter` scope; row only to a caller who may open both ends | T-FENCE-01 | Pass: absent; fail: present |
| I4 | E5 | Disclosure: receipt id in logs, problem bodies or diagnostics | DEC-F037-16 kept: never logged; problem detail fixed text | T-AUD-01, T-RCP-05 | Pass: 0 occurrences in logs; fail: any |
| I5 | E5, E6 | Disclosure: hub data sent to a public source | Only `public` query values and receipt id (F-037 FR-010) | T-DCF-01 | Pass: only listed fields; fail: any other |
| I6 | E1 | Disclosure: receipt id shown to read-only roles | Returned only to Q4 callers (DEC-F045-08) | T-RCP-04 | Pass: absent for Executive; fail: present |
| D1 | E5 | Denial: list opens trigger unbounded portal calls | ≤ 10 CON-16 calls per list request whatever the rows; one credential, one call per receipt in the started system; showcase extra tries counted apart; CON-16 breaker and limiter | T-RCP-08, T-SPEED-03, T-SPEED-04 | Pass: ≤ 10 per list; fail: more |
| D3 | E2, E4 | Denial: each list or item open runs the per-viewer suggestion rule as the caller, up to 50 people and 50 issues per item and a page of up to 50 rows, so a user (or a script) can drive many store reads | Reads batched per page, not per row; at most 50 people and 50 issues per item (DEC-F045-13); pageSize ≤ 50; budgets 10 (list), 9 or 11 (item), 13 (decide); per-client rate limit (F-004) | T-SPEED-02, T-SPEED-05 | Pass: store calls equal the budget and do not grow with rows; fail: calls grow with rows |
| D2 | E3 | Denial: overlapping reads double items | F-012 one-run lock; unique key | T-READ-04 | Pass: skipped-overlap; fail: two runs |
| E1a | E3 | Elevation: the no-user job reads people, issues, links or receipts, calls CON-16, or writes any hub record other than watch items and its read position (an access-log entry included) | RS-W1, port type, no `DecidedSight`, no access-log writer for the job; a refused source is logged only in the job's operational log (DEC-F045-21) | T-SVC-01, T-SVC-03, T-RCP-06, T-SRC-01 | Pass: 0 such calls and no new row in any other table; fail: any |
| E2a | E2 | Elevation: a read-only role decides, links or stores a status | Q4 check (403); status stored only for Q4 (DEC-F045-04) | T-SUG-05, T-RCP-04 | Pass: 403 / not stored; fail: done |
| E3a | E9 | Elevation: an engine grant leaks or reads another run | In process only; never logged; one run per credential | T-SHOW-01 (log scan) | Pass: no grant in logs or replies; fail: any |

## Connector cases

| # | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|
| C1 | Live or unapproved source used in simulation | `selectConnectorMode`, approved lists (F-037) | T-MODE-01, T-SRC-01 | Pass: refused with no request; fail: any request |
| C2 | Hub lodges at the portal | No lodge operation; portal refuses the hub identity (PP-02) | T-OPS-01 | Pass: 0 writes from the hub in the portal log; fail: any |
| C3 | Feed text treated as instructions | Content is data; rendered as text | T-INJ-01 | Pass: shown as text, nothing changes; fail: any action or HTML rendering |
| C4 | Item lost or doubled at a fault | Position saved after full store; unique key | T-FLT-01, T-FLT-02, T-READ-01 | Pass: every item once after recovery; fail: missing or doubled |

## Privacy threats (LINDDUN; new flows: suggestion of people by organisation, person links, receipts)

| # | Category | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| L1 | Linking | Public items linked to named officials build a profile of a person | Links only by a person's action; one role; no score or rank; only work details already held (NFR-PRV-02); privacy assessment P-03 | T-SUG-01 | Pass: no link without a decision; fail: any |
| L2 | Identifying | Person suggestions shown to users who may not open the person | Rule as the caller | T-FENCE-01 | Pass: none; fail: any |
| L3 | Non-repudiation (over-recording) | Rejections record who rejected a person | Decision rows `general-personal` for the decider only; no reason text | T-AUD-01 | Pass: no free text; fail: present |
| L4 | Detecting | Suggestion counts reveal hidden people | Counts only over openable records | T-SUG-04 | Pass: equal to visible list; fail: more |
| L5 | Data disclosure | Person names sent to a public source | Outbound fields fixed | T-DCF-01 | Pass: none; fail: any |
| L6 | Unawareness / non-compliance | Rule-made suggestions about people under REG-004 / DC-09 | For the compliance owner (`privacy-assessment.md`) | — | Decision recorded before G3 passes |

## Sources used

See `plan.md` "Sources used".

# Threat model (D04): Notifications (F-032)

**Ready for review (G3).** Drafted for the security lead. STRIDE for security and LINDDUN for privacy, plus connector
cases. Every threat has a control and a test; the pass and fail criteria are below and in `test-strategy.md`. Simulated
evidence is early warning only (CF-21, NFR-INT-11): real row security, real Teams permissions and real Teams limits
are proved in sandbox mode by a person.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Header notifications control and profile section (`apps/web/src/features/notifications/`) | B1 browser → backend (user token) |
| E2 Notification doors (`services/bff/src/api/notification-doors.ts`, `notifications/*`) | B1; B2 backend → CON-08 as the signed-in user |
| E3 `notificationRowsFor` (`services/bff/src/notifications/raise.ts`), called inside F-014 `changePrimaryOwnerDoor`, F-022 `changePositionState`, F-023 `escalateWrites` | B2, as the causing user, in the owning change set |
| E4 `srih_notification`, `srih_notificationchoice` and store rules RS-47 to RS-51, including the scope-change action (RS-50) | inside SYS-006 (records mock copies the rules) |
| E5 `notification-send` job (`services/background/src/jobs/notification-send.ts`) | B3 background service → CON-08 under the listed reminder read and the notification job's SYS-006 use, which is not yet listed (OI-F032-SVC-OUTBOX, OI-F032-CONSULTED); B4 background service → CON-04 |
| E6 CON-04 (`connectors/teams/`) | B4 connector → Teams or its mock (HTTPS, TLS ≥ 1.2, service identity) |
| E7 Teams mock (`mocks/teams/`, 127.0.0.1:3458) | B5 test process, scenario engine → mock (loopback) |
| E8 Pack generator, Teams seed, answer key | B6 repository → mocks (build time; synthetic only) |

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|
| S-01 | E2 | A user reads another user's list by naming them | No door takes a user id except `recipient`, which must equal the caller; RS-48 party-only rows | T-LIST-03 | 403, nothing read, one security-log entry without content | any row of another user returned, or no log entry |
| S-02 | E3, E4 | A user writes a notification row that claims someone else caused it | RS-47: create only with `raisedBy` = caller; the BFF sets it from the token | T-RULE-03, T-RULE-08, T-POS-01 | store refuses a row whose `raisedBy` is not the caller | row accepted |
| S-06 | E4 | A user creates a row directly in the store naming a `recipient` or `record` of their choice | RS-47: the caller may open `record` and `recipient` is a hub user the record names (owner, informed or consulted) | T-RULE-06 | store refuses a row whose `record` the caller may not open, or whose `recipient` the record does not name; nothing written | row accepted |
| S-07 | E4 | A user creates a row with `teamsAllowed` `yes` on a restricted or ring-fenced record, to prompt Teams | RS-47: the hub works out `teamsAllowed` with `teamsAllowedFor` at creation; a supplied value is refused | T-RULE-07 | a row carrying `teamsAllowed` is refused; a valid row on a restricted record is stored `no` | any row stored `yes` for a restricted or ring-fenced record |
| S-03 | E5 | The job reads business records with a service identity and filters afterwards (MS-18) | The job reads only `srih_notification` columns listed in RS-48, choices (RS-51) and the listed reminder read; the F-012 catalogue check refuses a service use not listed | T-CON-01, T-START-01 | job registered only with the listed words; a read of any other table by the job identity is refused | any business table read by the job |
| S-04 | E6 | CON-04 sends as a user, or with a wider permission | Identity `service` only, one operation, no scope literal while OI-01 is open (DEC-F032-14) | T-CON-02, `check_graph_scopes.py` | capabilities list = send, health, capabilities | any other operation or a user identity |
| S-05 | E7 | A real token accepted by the mock, or a mock token used on Teams | Mock accepts only its own run-bound tokens of kind `service` (TM-01) | T-MCK-15 | real-looking token → 401 | accepted |
| T-01 | E4 | `teamsAllowed` turned back from `no` to `yes` | RS-50 only writer; no `no → yes` move | T-HOOK-01, T-RF-12 | `conflict` on any `no → yes` | changed |
| T-02 | E4, E5 | Reclassification races the send (G2 condition 3) | Single decision point: conditional claim RS-49 with the row version; RS-50 in the scope-change transaction; accepted window = one call ≤ 30,000 ms, content-free | T-RACE-01 | change before claim → 0 calls; change after claim → exactly 1 content-free message, row `sent`, `teamsAllowed` `no` | a call after a refused claim, or 2 messages |
| T-03 | E6 | A tampered or malformed vendor reply is taken as sent | Contract validation; malformed → `bad_data`, never `sent` | T-CON-07 | `bad_data`, row `held-aside` | row `sent` |
| R-01 | E3, E5 | A refused recipient or a dropped field leaves no trace, or the trace names the person | Counts and reason categories only in run history; payload-free diagnostics (F-002) | T-RF-01, T-LOG-01 | count present; no id, name or address in any log | a recipient value in a log |
| I-01 | E6 | A record fact leaks into Teams, where hub access rules do not apply (A-05) | Body schema: kind words (enum) and one fixed link; data-class filter keeps `general` only plus `userId` (OI-02) | T-RF-03, T-MODE-06, T-MCK-09 | 0 messages beyond kind words and the link; 0 plant values | any title, name, date, badge or record link |
| I-02 | E2 | The list or count shows a record the viewer may no longer open | Each row's record read as the caller at every read; unreadable rows dropped | T-RF-08, T-LIST-01 | entry neither listed nor counted | listed or counted |
| I-03 | E3 | A notification reaches a hub user who may not open the record | `accessOfNamedUser` + `mayOpen` before a row is made | T-RF-02, T-ESC-04 | no row, no Teams message; causer told a count | any row |
| I-04 | E3, E5 | A restricted or ring-fenced record prompts in Teams | `teamsAllowedFor`: `restricted` or ring-fenced scope → `no`; unreadable setting → every scope ring-fenced | T-RF-09, T-ESC-05, T-RULE-02 | in-hub entry only | any Teams call |
| I-05 | E6 | A message to someone outside the tenant (P19) | Hub-user check in the raise step, the job and CON-04 (fail closed); no address input, only a directory id | T-CON-03, T-RF-06 | `not_allowed`, mock received nothing | mock request log holds a non-hub recipient |
| I-06 | E7 | Mock status view shows text or recipients | Status view counts only (P-04) | T-MCK-17 | counts only | text or recipient shown |
| D-01 | E5 | Teams down or throttled loses or floods notifications | Retries with back-off, Retry-After honoured, breaker 5 / 30,000 ms, held aside with no automatic retry; own request limiter | T-CON-04 to T-CON-06, T-MODE-09 | waits ≥ Retry-After; `held-aside`; no lost item | lost item or tight loop |
| D-02 | E2 | A large list makes the count slow | Count reads at most 200 rows (`notification.countReadLimit`) | T-LIST-01 | `atLeast: true` above the limit | unbounded read |
| E-01 | E4 | An administrator reads other users' notifications | No administrator right on RS-48 rows; run history holds counts only (NFR-RF-03) | T-RF-10 | refused, nothing shown | content or another list shown |
| E-02 | E2 | A user turns off risk escalation | Choice input excludes `risk-escalated`; RS-51 refuses it | T-LIST-05 | 400 `risk_escalation_fixed` | saved |
| C-01 | E6, E5 | A send times out after Teams may have accepted it, and is resent | `outcome-unknown`, held aside, no automatic resend | T-CON-11 | one send, row `outcome-unknown` | a second call |
| C-02 | E6, E7 | Duplicate replies double a notification | The job's row state (RS-49), not the connector or mock, prevents a second send | T-CON-08, T-MCK-20 | one job send per event, recipient and channel | two job sends |
| C-03 | E8 | Seed carries data above `general`, real-looking identifiers or names | Generator class cap; item check; safety scan | T-MCK-10, T-MCK-12 | 0 items above `general`; 0 findings | any |

## Privacy threats (LINDDUN), per new data flow

| ID | Flow | Threat | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|
| L-01 | Raise → `srih_notification` | Linkability: the row ties a person to a record they may not see later | Row holds references only; list re-decides access at every read | T-RF-08 | entry hidden after access loss | still listed |
| L-02 | Job → CON-04 → Teams | Identifiability: Teams learns which person is linked to which record | Teams message carries no record reference or fact | T-RF-03 | content check passes | any record reference |
| N-01 | Row creation | Non-repudiation is wanted (who caused it) but must not become a profile | `raisedBy` visible to no reader (not in the list reply) | T-RF-04 | no name in an item | a name |
| D-01 | List, count | Detectability: the count reveals a hidden record exists | Count over readable records only | T-RF-08, T-LIST-01 | count excludes hidden | includes hidden |
| D-02 | Raise (causer reply) | The causer learns who could not be notified | Count only, never who | T-ESC-04 | number only | identity |
| U-01 | Channel choices | Unawareness: users not told notifications and choices are kept | Notice and DSAR procedure updated (FR-047, DC-10, DC-11) | T-LIST-11 | procedure lists both tables; notice states it | missing |
| C-01 | All flows | Non-compliance: retention unlimited | `notification.listRetentionDays` (Proposal 30) hides older rows from the list; nothing is deleted (no deletion job: a no-user service use the catalogue does not list); store retention is OI-F032-RETENTION (compliance owner, before sandbox) | T-LIST-01, T-RULE-09 | rows older than the window not shown; the store has no delete path for any caller or job | shown, or any delete accepted |
| Di-01 | Logs, run history | Disclosure: recipient ids in logs | Run history validator refuses ids; payload-free diagnostics | T-LOG-01 | 0 ids | any id |

## Residual risks for the security lead

- **RR-01** The accepted window of T-02 (one content-free message, at most 30,000 ms after a claim). Owner: security
  lead, accept or refuse before G5.
- **RR-02** A user calling the store directly could make an event without its notification rows (as F-023's T-22).
  Closed for rows a user could create: RS-47 refuses a row unless `raisedBy` is the caller, the caller may open `record`
  and `recipient` is a hub user the record names, and `teamsAllowed` is the hub's (S-06, S-07). What stays is the
  missing-row case only. The real store's rule is CR-F032-01's sandbox hand-off. Owner: security lead.
- **RR-03** The Teams permission and resource-specific consent (OI-01, DEC-F032-15).

## Sources used

As `plan.md` "Sources used".

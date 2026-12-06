# Threat model (D04): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3).** Drafted for the security lead; STRIDE for security, LINDDUN for privacy, plus connector and AI cases. Each threat has a control and a test with its pass and fail criterion in `test-strategy.md`. Simulated evidence is early warning only (CF-21, NFR-INT-11).

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 BFF mail and calendar gateways (`services/bff/src/outlook/`) | B1 backend → connector (in process, the user's token) |
| E2 CON-02, CON-03 (`connectors/outlook-mail/`, `connectors/outlook-calendar/`) | B2 connector → Outlook or mock (HTTPS, TLS ≥ 1.2, delegated token) |
| E3 Mail and calendar mocks | B3 test process / engine → mock (loopback); B4 calendar mock → receiving address (loopback HTTPS, no token) |
| E4 Caller's receiving route (F-018; test receiver here) → `takeNotification` | B5 Outlook → hub receiving address (internet in sandbox; no token; client state is the check) |
| E5 Pack generator, seeds, answer key | B6 repository → mocks (build time; synthetic only) |

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| S-01 | E2 | A service identity or application permission reads every mailbox and filters afterwards | No service path in either port; `identity.kind` must be `signed-in`; `/me` paths only; no scope literal and no application entry (register bans application use of the mail and calendar read scopes) | T-ID-01, T-ID-03, T-OPS-01, T-OPS-02; `check_graph_scopes.py` |
| S-02 | E2 | A background job reads a calendar with no user present using a stored grant or offline token | No token store, no offline-access scope; no token → `unauthorised` before any request (Q2) | T-ID-03 |
| S-03 | E3 | A real token accepted by a mock, or a mock token working on a real system | Mocks accept only their own run-bound tokens; refuse JWTs and the `application` kind | T-ID-02, T-ID-04 |
| S-04 | B5 | A forged notification (another subscription, a guessed address) makes the hub read | `takeNotification` checks each entry against the caller's `lookup(subscriptionRef)`: unknown subscription, a client state that differs (constant-time compare) or `null` → that entry refused; reads still need the user's own token | T-SUB-02 (a)–(c), (e) |
| S-08 | B5 | A body mixing entries for several users applies one user's client state or opt-in state to another's entries, losing valid entries or accepting an opted-out user's | Per-entry lookup and check; one entry's refusal never refuses another; the caller never parses the Graph body | T-SUB-02 (c)–(e) |
| S-05 | B4 | The calendar mock is used to call arbitrary addresses | The mock calls only `https://127.0.0.1:*` or `https://localhost:*` | T-SUB-01 (refusal case) |
| S-06 | E2 | A caller-supplied change point, cursor or a vendor `nextLink` sends the user's token to another host (SSRF / token leak) | Change point holds only a delta token and window; the URL is rebuilt from the setting; links followed only on the same origin | T-CHG-02 |
| S-07 | E3 | The receiving address is caller-controlled | The address is a setting (`CON03_NOTIFICATION_ADDRESS`), not an input | T-SUB-01 |
| T-01 | E2 | A tampered vendor reply (extra fields, wrong types) flows into the hub | Contract validation on every reply; undeclared properties dropped; failure → `bad_data`, nothing passed on | T-CTR-01, T-CTR-02, T-FLT-04 |
| R-01 | E2 | A refused notification or opted-out call leaves no trace | One payload-free diagnostic per refusal (operation, outcome, rule id, request id) | T-SUB-02, T-OPT-01, T-RID-01 |
| I-01 | E2 | Another user's message or event revealed, or its existence revealed | Own mailbox/calendar paths; one `not_found` answer for missing and hidden (P-01) | T-ACC-02, T-ACC-03, T-ACC-04, T-CAN-01 |
| I-02 | E2 | A private, confidential or personal event leaks by any route (list, read, delta, notification) | Skip in one function used by every route; unknown marking skipped; notifications carry the reference only. A delta `removed` entry bypasses the skip carrying only `eventRef` and `changeType`, the same as a `deleted` notification (DEC-F017-21, security lead confirms before G5); nothing else bypasses it | T-PRV-01, T-PRV-02, T-SUB-05, T-CHG-01 |
| I-03 | E1, E2, E3 | Content in logs, telemetry or status views | Payload-free diagnostics; status views counts only | T-LOG-01, T-MCK-06 |
| I-04 | E2 | A field of a class the target may not receive is sent | F-002 data-class filter on every outgoing body | T-DCF-01 |
| I-05 | E2 | The connector keeps a copy of mail or events | No cache, queue or store; state report shows breaker and limiter only | T-STL-01 |
| D-01 | E2 | Throttling storms or a tight retry loop | Per-user limiter, `Retry-After` honoured, 2 retries, breaker | T-FLT-01, T-FLT-03, T-RATE-01 |
| D-02 | E2 | A huge notification body or page exhausts memory | Body ≤ 65,536 bytes, ≤ 100 entries; pages ≤ 100; window ≤ 31 days | T-SUB-02 (limit case), T-CTR-02 |
| D-03 | E2 | A very large attachment exhausts memory | Ceiling `CON02_ATTACHMENT_CEILING_BYTES` = 4,194,304 bytes (**Proposal** value, DEC-F017-19; the architect confirms before G5): checked on the listed size before any `getAttachment`, and on the decoded content; above it → `bad_data` `attachment_too_large`, nothing returned | T-ATT-03 |
| D-04 | E4 | A caller's lookup that hangs or fails stalls or opens the notification check Time limit per lookup (`CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, Proposal 1,000 ms, DEC-F017-23): a lookup that rejects or has not settled in time refuses that entry (`unknown_subscription`, fail closed) and other entries are checked as usual; the lookup is called at most once per distinct subscription in a body of ≤ 100 entries, all together | T-SUB-02 (b) and (g) |
| E-01 | E1 | A caller reaches another user's data by passing their token reference | Gateways take the signed-in user from the validated F-004 token only; the simulated mapping is per `oid` | T-ACC-02, T-RID-01 |
| E-02 | E2 | Live mode or a non-Australian target enabled by setting | Factory refuses `live` in simulation and any location other than `Australia` | T-MODE-02, T-LOC-01 |

## Connector and AI cases

| ID | Case | Control | Test |
|---|---|---|---|
| C-01 | Hidden instructions in an email or attachment (injection traps) | Content treated as data: returned unchanged; nothing in the connector or mock parses instructions; AI use is F-020's | T-INJ-01 |
| C-02 | The mock's access copy hides a real-platform gap | Stated in each connector specification §10; sandbox parity by a person; evidence comes from real services | T-PAR-01 (person) |
| C-03 | Delta token expires at Outlook (410) and changes in the gap are missed | Reported `bad_data` `delta_expired`, nothing passed on; the caller re-reads the window (DEC-F017-20, decided at plan feedback 2). **Residual**: an event changed and then moved out of the window in the gap is not seen; goes to the security lead to accept before G5 | T-CHG-03 (stubbed 410: `bad_data`, `delta_expired`, nothing passed on); real token lifetime: sandbox check by a person (DEC-F017-11) |
| C-04 | Opt-out removal fails and notifications keep arriving | Shared error to the caller; entries whose lookup answers `opted_out` refused until expiry (P-06) | T-OPT-02 |
| C-05 | Build-time content writing by the coding agent (WVR-002) | Synthetic only; cast names only; safety checks | T-SEED-09 |

## Privacy threats (LINDDUN) for the new data flows

| ID | Category | Flow | Threat | Control | Test |
|---|---|---|---|---|---|
| L-01 | Linkability | Calendar reads | Events linked across users to profile who meets whom | Own calendar only; no cross-user read; matching is F-018's (assessment there) | T-ACC-03 |
| L-02 | Identifiability | Attendee data | Personal addresses or extra attendee detail read | Name, work email and response only (BRU-13) | T-EVT-01 |
| L-03 | Non-repudiation / detectability | Private events | The existence of a private meeting inferred | `readEvent` returns `not_found`; lists give a skipped count only | T-PRV-01 |
| L-04 | Disclosure | Mail body and attachments | Sensitive content leaves the tenant or lands in logs | Australia-only target (FR-018); no content in logs | T-LOC-01, T-LOG-01 |
| L-05 | Unawareness | Mailbox reads | User unaware what is read | Only the message the user chose to save is read (Q1); calendar reads only after opt-in, passed on every call | T-OPS-01, T-OPT-01 |
| L-06 | Non-compliance | Opt-out | Reads continue after opt-out | Refusal on `opted_out`; subscription removal; failure path P-06; per-entry opt-in check on notifications | T-OPT-01, T-OPT-02, T-SUB-02 (d) |
| L-07 | Detectability | Deletions in a change read | The reference of a deleted private event is passed on | Only `eventRef` and `changeType`, which a `deleted` notification already carries; no content, time or marking (DEC-F017-21) | T-PRV-02, T-CHG-01 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `docs/architecture/architecture.md` | after this change (§10) | see the G3 pack |

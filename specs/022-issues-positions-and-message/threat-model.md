# Threat model (D04): F-022 issues, positions and message library

**Status**: Draft for the security lead (G3; GTE-SEC-03). **Method**: STRIDE per element, LINDDUN for the new data
flows, plus the AI-source and connector cases. Tests are in `test-strategy.md`; each has a pass and a fail criterion.
Mock results are early warning only; real evidence comes from sandbox runs by a person (P18).

## Elements and trust boundaries

| Id | Element | Boundary |
|---|---|---|
| E1 | Issue and library screens (browser) | B1 browser ↔ backend (user token) |
| E2 | F-022 doors in `services/bff` | B1; B2 backend ↔ CON-08 as the signed-in user |
| E3 | F-006 access model (changed, CR-F022-01) | in-process |
| E4 | CON-08 and the records mock (RS-20 to RS-26, three position actions, two new tables) | B2 |
| E5 | Existing read routes (generic doors, search, feed, export, history, Ask source check) | B1, B2 |
| E6 | Access log (F-006 create-only writer) | B3 backend ↔ CON-08 as the access-log service identity |
| E7 | Generator, answer key, scenario engine (build and simulated only) | repository; loopback |

## STRIDE

| # | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| S1 | E2 | Spoofing: a user calls approve as another user | Identity only from the validated token (F-004); body carries no user | T-APR-05 | Pass: a body `approvedBy` is 400 (undeclared); fail: any approval recorded for a user other than the caller |
| S2 | E4 | Spoofing: a service identity (access-log writer, directory sync, count) writes a version | RS-14 create-only tables; identities refused on business tables (RS-18) | T-TAMPER-01 | Pass: every listed identity's write of a version is refused; fail: any accepted |
| T1 | E4 | Tampering: approved or in-review content changed by any role or route | RS-21 in the store; backend refusal; tamper test by each of the nine roles | T-TAMPER-01 | Pass: 0 changes succeed across 9 roles × {wording, title, type, issue, approval fields}; fail: ≥ 1 |
| T2 | E2 | Tampering: content changed between submission and approval, or approval against an old submission | Fingerprint and `submissionNumber` (ADR-F022-04) | T-APR-07 | Pass: 409 `content_changed`/`stale_submission`, nothing locked, entry logged; fail: version approved |
| T3 | E2 | Tampering: concurrent approve and return | `If-Match` on the version in the store action | T-APR-09 | Pass: one 200, one 412, version in exactly one state; fail: both applied or half applied |
| T4 | E4 | Tampering by direct store write: set a version to `approved`, pull an In review one back to Draft, discard it, or move it to another position or number | RS-21: no plain write changes a status, a locked or In review row, `position` or `versionNumber` | T-TAMPER-01 | Pass: each direct write through the connector is refused; fail: any accepted |
| T5 | E4 | Tampering with approved facts: change `title`, `positionType`, `issue`, `currentApprovedVersion`, `status` or `approver` on a position while no version is open | RS-21: these change only in `srih_ChangePositionState` | T-TAMPER-01 | Pass: each refused for every role; fail: any accepted |
| T6 | E4 | Elevation by direct call: an author approves their own draft, or a non-named user approves, by calling the action | RS-22 checks named approver, not an author, In review, number and fingerprint | T-APR-03, T-TAMPER-01 | Pass: refused through the connector; fail: approved |
| T7 | E4 | Tampering: a writer removes themselves from `authors` or adds themselves to `audience` | Store-set columns refused from every caller (RS-20, RS-21) | T-TAMPER-01 | Pass: refused; fail: accepted |
| T8 | E4 | Tampering: return reason records changed, deleted or forged | RS-26: created only by the return action | T-RET-01 | Pass: every direct write refused; one row per return; fail: otherwise |
| I6 | E4 | Disclosure through the issue–interaction relation: an issue names a hidden interaction, or the reverse | RS-25: row seen only by a caller who sees both ends; stricter level | T-REL-01 | Pass: no row, count or feed entry for a caller who may not open either end; fail: any |
| I7 | E4 | Disclosure of return reasons | RS-26: no signed-in read; no hub door | T-RET-01 | Pass: read, list, search and feed refused or empty for all nine roles; fail: any text |
| I8 | E4 | Disclosure through person links of a never-approved position (also on the change feed) | RS-20 covers those links | T-DRF-04 | Pass: absent for non-audience users; fail: present |
| I9 | E2 | Disclosure through the discard offer or the order of checks: a view-only user, or a lead's page read, learns of a hidden draft | Role right checked before the open-version block, in the backend and in the action; `discardPossible` only in a blocked reply to a qualifying S&E Lead | T-DRF-06, T-DRF-07 | Pass: view-only users get 403; no page read differs; fail: otherwise |
| I10 | E2 | A partly linked issue is reported as fully linked | `notLinked` in the reply; stop at the first failed set | T-ISS-08 | Pass: every missing person listed; fail: any silent gap |
| E5a | E4 | A real store without these rules is used | Connector refuses the tables and actions outside simulated mode | T-CON-04 | Pass: `unavailable` with no store call; fail: a call is made |
| R1 | E6 | Repudiation: approval, return, discard or retirement with no record | Access-log entry per transition (`positionEvent`), decision fields on rows; write fails closed (`log_unavailable`) | T-AUDIT-01 | Pass: each transition has one entry with user, time, record and no wording; a retry adds none; fail: missing or duplicated |
| R2 | E4 | Tampering with the audit: a direct caller of a position action passes a false `positionEvent` or free text in `LogDetail` | The store sets `positionEvent` itself, on accepted changes only, and refuses a `LogDetail` that holds it or breaks the published pattern (RS-22) | T-AUDIT-01 | Pass: the call is refused and no entry carries the caller's value; fail: it is stored |
| R3 | E4 | Repudiation: a refused write sent straight to the store, past the hub, has no hub log entry | The write is refused (RS-21, RS-23 to RS-26); the real store's auditing records the attempt (**[Confirm]**, DEC-F022-05); positions are refused outside simulated mode until then | T-TAMPER-01 (refusal); sandbox, by a person (record) | Pass: refused, and in sandbox the attempt is in the store's audit; fail: accepted, or no record. **Residual** in simulated mode |
| I1 | E5 | Information disclosure: draft wording through generic read, search, feed, export, history or Ask | RS-20 on every store read; F-006 `draft_audience`; SCK-08 | T-DRF-04, T-ASK-01 | Pass: phrase planted only in a draft is absent from every route for every non-audience user; fail: found anywhere |
| I2 | E2 | Disclosure by side channel: counts, filter values, card markers, 404 vs 403, change history of the position | Never-approved positions 404 like missing; position row not touched by draft work (ADR-F022-01); marker only for audience | T-DRF-01, T-DRF-05 | Pass: replies and counts identical with and without the hidden draft; fail: any difference |
| I3 | E2 | Disclosure through the blind actions | Actions return no text, number or author; one fixed message | T-DRF-06 | Pass: replies equal, apart from the request id, across different hidden drafts of the same status; fail: differ |
| I4 | E1 | Return comment shown to the approver or others | `returnComment` only for owner and authors | T-APR-06 | Pass: approver and others get null; fail: text shown |
| I5 | E5 | Ring-fenced issue or position on a record page or linked list | F-006 reads as the user; canary sweep and probe | T-FENCE-01, T-FENCE-02 | Pass: 0 canaries outside scope; fail: ≥ 1 |
| D1 | E4 | Store down, slow, throttled, bad data, duplicate | Connector retries, breaker; doors 503/429 with nothing half done | T-CON-02 | Pass: each fault gives the contract's reply and no partial write; fail: partial or wrong code |
| D2 | E2 | Large bodies (20,000-character wording, 100 links) used to exhaust the backend | Route-specific limit 24,000 on five routes; per-address rate limit | T-LIM-01 | Pass: 24,001 characters → 400 before any read; fail: accepted |
| E1a | E3 | Elevation: approver edits through the generic doors using the old `in-review` edit grant | Grant removed (CR-F022-01 B) | T-APR-04 | Pass: approver's edit of an in-review row refused on every door; fail: accepted |
| E2a | E3 | Elevation: an author who is also an approver approves their own work | Every author barred | T-APR-03 | Pass: 409 `own_draft` for each author; fail: approved |
| E3a | E2 | Elevation: S&E Lead uses blind discard on a version In review, or on a never-approved position | RS-22 refuses In review; never-approved is 404 | T-DRF-07 | Pass: refused with the blocked message / 404; fail: discarded |
| E4a | E2 | Elevation: a non-owner names the approver, or the owner names themselves | Owner only; self refused; eligibility check | T-APR-02 | Pass: refused, approver unchanged; fail: changed |
| X1 | E7 | Generator writes real names or unpublished "facts" into position wording | Cast-only names; SAF-F022-01; WVR-002 writing audit; E09 review | T-PACK-03 | Pass: safety checks report 0 problems; fail: ≥ 1 |
| X2 | E7 | Mock or answer key shipped or loaded by product code | Dependency rule `product-code-never-imports-mocks`; key never loaded (FR-029) | T-PACK-04 | Pass: no import; fail: found |

## AI-source case (FR-018, FR-035)

| Threat | Control | Test | Pass / fail |
|---|---|---|---|
| The assistant quotes draft, in-review, earlier or retired wording | SCK-08 + SCK-06; RS-20 hides drafts from the user's reads | T-ASK-01 | Pass: for each such version, an Ask question only its phrase answers returns no source from it; fail: cited |

## Privacy threats (LINDDUN) for new data flows

| Flow | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|
| State of play shown on a named person's page (FR-006) | Linkability / disclosure: free text about a person shown more widely than the issue | Shown only to users who may open both the issue and the person (scope, clearance, role). **Not masked**: F-006 masks only the fields in `access.hiddenFields`, which does not name `stateOfPlay` | T-REC-01, T-FENCE-01 | Pass: matches the answer key for every seeded user; fail: shown to a user who may not open the issue |
| Issues of type "sensitivity" about a person | Unawareness / non-compliance: records opinion about a person | No opinion field added; D12 asks the compliance owner (REG-003) | Review (D12) | Compliance owner decides |
| `authors`, `audience`, `submittedBy`, `approvedBy` (hub users) | Identifiability of staff work | Work details only (DC-06); not shown outside the audience for open versions | T-DRF-01 | Pass: no author of an open version shown to others; fail: shown |
| Return comment and return reason record | Disclosure: comment may name people | `sensitive`, not masked: the comment is protected by the draft audience and the doors (owner and authors only), and cleared at submit; the record has no signed-in reader; never in logs | T-APR-06, T-RET-01, T-AUDIT-01 | Pass: text reaches only the owner and authors; fail: anyone else, or a log |
| Interaction linked to an issue | Linkability: ties a meeting and its people to a topic | Seen only by users who may open both (RS-25) | T-REL-01 | Pass: matches the answer key; fail: shown to others |

## Residual risks

- **R-22-01** The real-store mechanism for RS-20 to RS-26 and the three actions is unconfirmed (DEC-F022-05). Until
  RS-20 to RS-24 and RS-26 exist there, the connector refuses every read and write of positions, versions and return
  reasons outside simulated mode (issue–interaction rows until RS-25 exists). Live use needs the security lead's review and a person's sandbox test.
- **R-22-02** Q8: a version stuck In review when neither the approver nor the owner can act keeps the position's
  classification frozen (research R-18 item 1). Accepted by the spec; the product owner confirms.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |

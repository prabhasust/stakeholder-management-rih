# Threat model — F-008 Audit, Labels, Security Monitoring and Privileged Access

**Status:** Ready for review (G3). Drafted by the agent; the security lead reviews and accepts residual risk.

## Scope and data flows

Components: `services/bff` elevation routes; `packages/security-domain`; `services/background` jobs (reconcile, forward, dispatch); connectors CON-12, CON-13, CON-14; Dataverse tables through CON-08 (ADR-001); the three mocks; the pack generator. External services: SYS-010, SYS-011, SYS-012 (mocks in this build). Trust boundaries and flows F1 to F8 are in `docs/architecture/architecture.md` (F-008 section). Data classes: `security` for events, elevation records, audit events, alerts; `general` for labels and settings. No AI behaviour is added; the web app makes no call.

Pass and fail criteria: every test below passes only when the stated refusal or result is observed by a caller; any other outcome fails.

## Security threats (STRIDE per element)

| ID | Element | Threat | L | I | Control | Test / evidence (pass criterion) | Owner |
|---|---|---|---|---|---|---|---|
| T-BFF-01 | BFF routes | Spoofing: body names another user as requester | M | H | Requester from validated token only (BE-09); body has no user field; undeclared property refused | TS-ELEV-02b: body with `user` → 400; record shows token's `directoryId` | Tech lead |
| T-BFF-02 | BFF routes | Elevation of privilege: non-support user requests elevation | M | H | Role check; refusal logged `access.denied` with `door=bff;requestId=<id>` | TS-ELEV-02c, TS-EVT-07: engager token → 403 and one `access.denied` event whose detail has door and request identifier | Security lead |
| T-BFF-03 | BFF report | Information disclosure: non-reviewer reads report or another's request | M | H | Compliance reviewer only; others 403 (report) or 404 (request) | TS-RPT-03: hub admin and support admin → 403/404, event logged | Compliance owner |
| T-BFF-04 | BFF | Denial of service: flood of requests | L | M | Per-caller rate limit, 429 with `Retry-After`; body ≤ 4 KB, 413 above it | TS-ELEV-17: 429 after limit, `Retry-After` present; TS-ELEV-03: 5 KB body → 413, nothing stored | Tech lead |
| T-PAM-01 | CON-14 / tool | Tampering or spoofing: the tool approves a support-group member, an outsider or the requester | M | H | Hub approval check (D-APR); proven with mock `approval_check_off` | TS-APPR-01 to 03: each approval → hub outcome `approval_refused_by_hub`, `hasActiveElevation` false, one event | Security lead |
| T-PAM-02 | Domain | Late approval grants access | M | H | D-LAPSE `S <= A < S + M` in hub and mock | TS-APPR-04: approvals at minute 60 and 61 refused; minute 50 runs 50–110 | Security lead |
| T-PAM-03 | Tool removal | Removal fails; access stays | M | H | Hub clock ends access at `approvedEnd` (FR-005); `removal_failed` event | TS-ELEV-09: `hasActiveElevation(t = end)` false with `removal_fails` | Security lead |
| T-PAM-04 | Tool report | Tool misreports approver group membership | L | H | Requester ≠ approver check; membership from directory once F-009 lands (R-08); every approval in the report. **P-10 (the tool reports approver groups) is not in SIM 5.3 and needs the client's confirmation before live** | Residual risk; review at F-009 | Security lead |
| T-PAM-06 | Tool and hub clocks | Tampering: the tool's timestamp is made early to let a late approval pass | L | H | The hub's own clock at read time decides (D-CLK); the tool's time is evidence only | TS-APPR-05: tool time inside the window, hub read at `S + M` → refused `approval_after_lapse`; pass only if refused | Security lead |
| T-PAM-07 | Tool, refused attempts (**Proposed**, P-16) | Repudiation: a self-approval attempt the tool refused never reaches the client's security team | M | M | The hub lists refused attempts through CON-14 and sends each as `access.denied` | TS-ATT-01: attempt listed and one event arrives, a second read adds none; TS-ATT-02: an attempt stamped earlier than the last read but recorded after it is still listed by the stored cursor (D-CUR); fail if no event or two. Needs CR-F008-04 before live | Security lead |
| T-PAM-05 | Tool | Elevation in the tool with no hub request | L | H | Never active; `unmatched` event (P-06) | TS-ELEV-13: listed request unknown to hub → no access, one `unmatched` event, including a request stamped earlier than the last read (the cursor, not a clock, decides what is listed, D-CUR) | Security lead |
| T-EVT-01 | Event builder | Information disclosure: record content, opinion or work details in `detail` | M | H | Fixed key list and value pattern; free text refused; data-class filter | TS-EVT-03: builder refuses a detail with spaces or an unknown key; SIEM received-fields shows only `security` | Compliance owner |
| T-EVT-02 | Dispatch | Denial of service: events lost while the tool is down | M | H | Outbox, no attempt cap, idempotency key | TS-EVT-05: 30-min outage → received count equals sent count | Tech lead |
| T-EVT-03 | Dispatch | Repudiation: duplicate or replayed batch counted twice | M | M | `eventKey` unique; `Idempotency-Key` per batch | TS-EVT-06: duplicate mode → each event stored once | Test lead |
| T-EVT-04 | CON-13 | Events sent to a target outside Australia | L | H | Location check refuses to enable (FR-027) | TS-CONN-LOC: location "outside Australia" → enable refused | Security lead |
| T-C12-01 | CON-12 | Elevation of privilege: broad Graph permission | M | H | Application access only for the audit read, with the two per-workload read-only scopes; labels delegated, on behalf of the signed-in user, so a label call reaches only what that user may see; no `Sites.Selected` and no application file permission; no record-declaring label is ever applied; register approval done (OD-2, 2026-12-03) | `check_graph_scopes.py` passes; review of CR-F008-02 | Security lead |
| T-C12-02 | CON-12 | Tampering: label applied to a document the hub does not hold, or an unmapped label | L | M | Not found; mapping check before any call (FR-020) | TS-LBL-03: unmapped label → refused, labels unchanged | Tech lead |
| T-C12-04 | CON-12 | Tampering: a record-declaring retention label applied (needs `Sites.FullControl.All`, banned) | L | H | The retention label list is a setting that never holds such a label; a label not on the list is refused before any call (OD-3 decision 5) | TS-LBL-05: a retention label not on the list, or one marked as a record, → refused with a named error, no call made, labels unchanged; pass only if refused | Security lead |
| T-C12-05 | CON-12 | Denial of service and cost: unbounded metered `assignSensitivityLabel` calls (USD 0.00185 each) | M | M | Monthly call cap setting; a call over it is refused before it is made; the count is in the mock status and the connector log (never the payload) | TS-LBL-06: calls up to the cap pass, the next is refused with `cap_reached` and the mock's metered count does not rise; pass only if the count stops at the cap | Cost owner |
| T-C12-06 | CON-12 | Elevation of privilege: a label call made with the service identity instead of the user (breaks FR-019's "who may see the record") | L | H | Label operations take the signed-in user's delegated token only; the mock refuses an application-only token on a label route and a user token on an audit route | TS-LBL-07: label call with an application token → refused; audit call with a user token → refused; pass only if both are refused | Security lead |
| T-C12-03 | Forward job | Information disclosure: audit events shown beyond compliance or sent elsewhere | L | H | Forwarded only to CON-13; no screen; class `security` | TS-AUD-04: forwarding sends only to the SIEM mock; audit mock received nothing from the hub but queries | Compliance owner |
| T-C12-07 | Forward job | Information disclosure: a forwarded audit event of a restricted record is sent labelled `general` (added by PR feedback 1, item 2; FR-016, FR-021) | M | H | No default label. The classifier reads the record's scope and sensitivity on the server through CON-08; a record that cannot be read or found is labelled `restricted`, and the detail says `action=restricted_record_not_found` or `restricted_record_unreadable` | `tests/integration/audit-forwarding-classifier.test.ts`: pass = a restricted document, an unknown record and a store that is down all reach the monitoring mock as `restricted`; fail = any is `general` | Security lead |
| T-BFF-05 | BFF routes | Repudiation: a refused read or end of another caller's elevation leaves no trace (added by PR feedback 1, item 3; FR-010) | M | M | The refusal is written as `access.denied` with `door=bff;requestId=<id>`; the reply stays 404, so nothing is learned from it | `tests/contract/elevation-api-contract.test.ts`: pass = one `access.denied` event for each refused read and each refused end, and the same 404; fail = no event, or a different reply | Security lead |
| T-BFF-06 | BFF routes | Tampering and memory growth: an Idempotency-Key replayed with a different body, or kept for ever (added by PR feedback 1, item 8) | L | M | The first body is kept with the reply; a different body under the same key is 409 with a problem detail; entries older than their window are dropped | `tests/contract/elevation-api-contract.test.ts`: pass = 409 with no new request, and a new request once the window has passed; fail = the second body is recorded or answered with the first reply | Tech lead |
| T-STO-01 | Audit tables (`srih_elevationrequest`, `srih_elevationstep`) | Tampering: change or delete an elevation record | M | H | Append-only: a request is written once and each later step is a new row; port has no update or delete; PUT/PATCH/DELETE 405 and logged; create-read-only role (ADR-001). The security-event outbox is working state, may update its four delivery columns, and is outside this threat's tests | TS-RPT-02, TS-RPT-02b: each verb → 405 and one `access.denied` event with `door` and `requestId`; request and step tables unchanged. Fail on any changed byte | Compliance owner |
| T-STO-03 | Outbox table | Tampering: the outbox is used to alter an event after it is queued | L | M | Only `status`, `attempts`, `nextAttemptAt`, `lastErrorCategory` are updatable; `event` and `eventKey` are not; the audit record of every step is the step table | TS-OBX-01: update of `event` refused; pass only if refused | Tech lead |
| T-STO-04 | Cursor table (`srih_readcursor`) | Tampering: a cursor is moved forward so refused attempts or unknown requests are never listed | L | M | Only `cursor` and `updatedAt` are updatable and only by the hub service; the cursor is stored only after a whole read is queued; no delete; a reset cursor re-reads and `eventKey` dedupe prevents repeats | TS-OBX-02: update of `feed` refused; TS-CUR-01: failed read leaves the cursor unchanged; pass only if both hold | Tech lead |
| T-STO-02 | Dataverse | Platform administrator deletes rows | L | H | Dataverse auditing; outside the hub's roles | Residual risk; proven only in sandbox or client (NFR-INT-11) | Security lead |
| T-CFG-01 | Settings | Tampering: settings widen a role or the maximum | L | H | Settings file human-owned under `environments/`; validated at start; values in the report snapshot | TS-SET-01: invalid settings → start refused | Security lead |
| T-MCK-01 | Mocks | A real token accepted by a mock, or a mock shipped | L | H | F-002 `MOCK-TOKEN-` run-bound check; dependency-cruiser `product-code-never-imports-mocks` | TS-MOCK-04: Graph-style JWT → 401 at all three mocks; layering report clean | Tech lead |
| T-MCK-02 | Connector mode | A connector set to live by mistake | L | H | `selectConnectorMode` refuses live; hook GTE-INT-01 | TS-CONN-MODE: live → error in simulation | Security lead |
| T-GEN-01 | Generator | Real person or AI-written text enters the pack | L | H | Role-only staff accounts; fixed values; name screening; markings | TS-PACK-08: no personal name field; every item marked; screening passes | Data designer |

## Privacy threats (LINDDUN per flow of personal data)

| ID | Flow | Threat | Control | Test / evidence | Owner |
|---|---|---|---|---|---|
| P-01 | F4 events to SYS-011 | Linking and identifying: directory identifier ties actions to a staff member | Directory identifier only, no email or name (FR-010); class `security`; client's own tool only | TS-EVT-01: `user` matches `^[A-Za-z0-9-]{1,64}$`, never contains `@` | Compliance owner |
| P-02 | F4 alerts | Detecting and unawareness: rules flag staff behaviour (repeated denials, admin restricted read) | Rules are the baseline's; outcome is an alert to the client's security team, not a hub decision; D12 records it | `privacy-assessment.md` §5 | Compliance owner |
| P-03 | F1/F7 reason text | Data disclosure: free-text reason holds personal or record content | Reason stored only in the record, readable by requester and compliance reviewer; never in an event | TS-EVT-03b: no event contains the reason text; TS-EVT-03: a detail with `reason=` is refused by the builder and the mock (400) | Compliance owner |
| P-04 | F5 audit read | Non-compliance: audit data kept longer than needed | Not stored by the hub except in outbox entries, which keep the event only (retention as elevation records) | Review at G3 (compliance owner) | Compliance owner |
| P-05 | F8 report | Data disclosure to the wrong reader | Compliance reviewer only | TS-RPT-03 | Compliance owner |
| P-06 | F9 refused approval attempts (**Proposed**) | Identifying and detecting: an approver's refused attempt ties an identifier to a refusal | Directory identifier and refusal code only; no reason text; client's own tool only; stays Proposed until the baseline is changed (CR-F008-04) | TS-ATT-01: the event holds `user`, `action`, `refusal` and nothing else personal | Compliance owner |
| P-07 | F4 `access.denied` detail | Linking: `requestId` ties a refusal to one call | A call identifier only (correlation id); no record content; fixed grammar | TS-EVT-07 | Compliance owner |

## Connector and mock threats

Credential theft (connector secrets come from the key vault in sandbox and live, a made-up local key in simulated mode, CF-05); a scope wider than needed (T-C12-01); a data class sent to a target not approved for it (T-EVT-01, TS-CONN-DC on all three connectors); a replayed request (idempotency keys, T-EVT-03); a connector set to live (T-MCK-02); a mock that accepts a real token or ships (T-MCK-01). No webhook or inbound entry point is added.

## AI-specific threats

Not applicable: no AI behaviour, source or agent is added. `ai.query` events and the AI permission-test alert are carried as data only.

## Residual risk

T-PAM-04 (tool misreports membership until F-009; P-10 needs the client's confirmation before live) and T-STO-02 (platform administrator delete) remain. Proposed for acceptance by the security lead at G3. Accepted by: ________ (security lead, at G3; the product owner holds this role under WVR-001)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `a94371522242` |
| `governance/templates/D04-threat-model.md` | 2.7.0 | `70f8ff1c6641` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `docs/architecture/architecture.md` | F-008 section | in the G3 pack §1 |

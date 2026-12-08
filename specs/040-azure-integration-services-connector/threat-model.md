# Threat model (D04): Azure Integration Services Connector (F-040)

**Ready for review (G3).** A draft for the security lead: STRIDE per element, connector cases, and LINDDUN for the new data flows. Each threat has a control and a test; pass and fail criteria are in `test-strategy.md`. Elements and flows are those of `docs/architecture/architecture.md` section 15. No AI runs in the hub or the mock, so no OWASP LLM row applies; build-time writing of the generator extension is under WVR-002 (E09 review, plan "Decisions and waivers").

## Elements and trust boundaries

E1 hub caller (a hub service or a test; no web-app route) · E2 CON-22 connector (in-process) · E3 SYS-020 / messaging mock (network: TLS ≥ 1.2, service token) · E4 the identity mock or managed identity (token issue) · E5 settings and the `SYS020_APPROVED_DATA_CLASSES` constant · E6 seed and generator (build time) · E7 answer key (tests only) · E8 held-aside queue and dead-letter sub-queues (inside E3) · E9 a named workflow (inside SYS-020; may send onward).
Boundaries: B1 E2 → E3 (network, service identity); B2 E3 → E9 → onward systems (sandbox only; ADR-F040-03); B3 mock-control loopback (F-002); B4 build time → seeds.

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| S-01 | E3 | A user token, a probe user's token or a real token accepted by the mock; a mock token accepted by the real service | MSG-01: only CON-22's app token from the identity mock; real issuers refused; mock keys `MOCK-KEY-` only | T-MCK-02 (pass: every refused kind → 401, the CON-22 token accepted; fail: any refused kind accepted) |
| S-02 | E2 | The connector acts as a user, or a caller passes a token | Port takes no token or user; token source is the service identity only | T-ID-01 |
| S-04 | E4, E3 | CON-22 borrows the directory connector's identity, or another connector's token (or a token for another audience) is accepted | Own client with two audiences and no role (ADR-F040-04); MSG-01 checks client id and audience | T-ID-02, T-MCK-02 |
| S-05 | E2, E5 | A simulated address points at a real or overseas host, skipping region, permission and limit checks and sending the mock credential or data there | Factory refuses a non-loopback `CON22_SIMULATED_URL` or `CON22_TOKEN_URL`; sandbox hosts must carry the service's suffix; redirects are not followed | T-MODE-03 |
| S-03 | E4, B1 (sandbox) | Over-broad service identity permission (namespace-wide or management) | Entity-scoped Data Sender/Receiver and per-workflow run only; recorded with reason; approved by the security lead before sandbox (OI-02); `CON22_PERMISSION_APPROVED` gate | T-MODE-03; T-SBX-00 (by a person: pass = role assignments listed and entity-scoped; fail = any wider assignment) |
| T-01 | E3 → E2 | A tampered or malformed message treated as a hub event | Body validated against `HubEventMessageBody` (no extra property, enum kinds); invalid → `malformed`, never in `messages` | T-MAL-01, T-MAL-02, T-FLT-05, T-CTR-01 |
| T-04 | E8 | Unread bytes of a malformed message are sent on while nothing is approved | No forward unless `general` is approved; once `general` is approved, the copy stays inside SYS-020. **Residual**: unread bytes cannot be class-filtered (connector specification §10) | T-MAL-02 (pass: no send in the mock log; fail: any send) |
| T-05 | E3 | The mock's test controls are reached by something other than a test | Functions on the mock object only: no HTTP route, no setting; the mock is never deployed | T-MCK-09, T-CTR-02 (the served routes are exactly the contract's and `/_srih/`) |
| T-02 | E5 | `SYS020_APPROVED_DATA_CLASSES` widened in code without the catalogue | T-DCF-02 fails when the constant and the catalogue differ; both human-reviewed | T-DCF-02 |
| T-03 | E5 | `testOnlyApprovedClasses` used outside tests to send data while OI-04 is open | Accepted only in simulated mode; never read from the environment; the environment entry never passes it | T-DCF-03 (fail: override accepted in sandbox, or any call with the catalogue as is) |
| R-01 | E2 | A call cannot be traced | Request id on every call and in the mock log; payload-free diagnostic | T-RID-01 |
| I-01 | B1 | Fields of an unapproved class sent to SYS-020 | Data-class filter before every send, map from the contract; nothing sent while `data_classes: []` | T-DCF-03, T-DCF-04 |
| I-02 | E2, E6, E3 | A message about a ring-fenced or restricted record held or sent | Record rule FR-009 (OI-05 (c)) in the connector, the seed builder (MSB-01) and the mock (MSG-10); nothing sent while no class is recorded | T-SCOPE-01, T-SEED-01, T-SEED-06, T-MCK-08 |
| I-03 | E2 | A message body, token or lock token written to a log | Diagnostic holds names and counts only; mock log holds identifiers, field names and classes, never a body value or token | T-DCF-04, T-RID-01 (assert no value) |
| I-04 | E7 | The answer key loaded into the hub or the mock | File-access guard | T-KEY-02 |
| I-05 | B2, E9 | A workflow sends hub data onward to an unapproved party | Only listed workflows (ADR-F040-03), each approved with onward recipients; sandbox list empty today | T-WFL-01, T-WFL-02 |
| I-06 | E2 | The connector reaches an operational technology, energy-market or customer system | Addresses only from four entity settings and listed workflows; `REG-010` | T-OUT-01 |
| D-01 | E3 | Service slow, throttled or down; callers hang or retry storms | Attempt limit, cap, budget, jitter, Retry-After, breaker; non-retryable replies not retried | T-FLT-01 to T-FLT-04 |
| D-02 | E2 | The hub floods the service | Connector request limit (CF-07) | T-LIM-01 |
| D-03 | E8 | Listing held-aside items raises their delivery count until they move, or one item hides the next | Lock all, then unlock; maximum 2,000 on the held-aside queue and its sub-queue is also read; never deletes or resends **[Confirm]** | T-HELD-02; T-SBX-00 |
| E-01 | E2 | Sandbox or live used without region, permission or limits | Factory refuses naming the missing condition; live refused | T-MODE-01, T-MODE-03 |
| E-02 | E3 | The mock shipped to a client environment | Separate folders; dependency rule; not in the deployment inventory | T-MCK-09 |
| E-03 | E2 | A plain-http or weak-TLS target configured | https only, TLS ≥ 1.2 | T-TLS-01 |

## Connector cases

| ID | Case | Control | Test |
|---|---|---|---|
| C-01 | "Timed out" read as "not sent", so a caller drops a message that the service holds, or as "sent", so it is lost | `timeout` carries `outcome_unknown`; publishing again with the same id is safe (duplicate detection) | T-FLT-01 |
| C-02 | A duplicate processed twice, or duplicate handling deletes the only copy | `alreadyReceived` (finished ids) and `inHand`; only a copy with another `SequenceNumber`, or of a finished id, is deleted | T-DUP-01 to T-DUP-05 |
| C-03 | A malformed message lost | Forward then delete under a per-message identifier; give back if not forwarded (ADR-F040-02) | T-MAL-01, T-MAL-02 |
| C-05 | A failure part way through a receive loses lock tokens or reports, or a lost reply is reported wrongly | Partial result with `interruptedBy`; the 410-after-retry rule | T-REC-04, T-RET-01 |
| C-06 | A workflow runs twice on a retry | Tracking id; the workflow must be idempotent (ADR-F040-03); `duplicate: false` proves nothing | T-WFL-01; T-SBX-01 (by a person) |
| C-04 | A mock-only behaviour hides a real failure | Mock copies only real REST operations; differences fix the mock (CF-22) | T-CTR-01; T-SBX-01 (by a person) |

## Privacy threats (LINDDUN) for the new data flows

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| L-01 | Hub → SYS-020 message | Identifiability: a message names a person | No name, title or text field; kinds about records not people (FR-008) | T-KIND-01, T-SEED-02 |
| L-02 | Seed access fields | Disclosure: responsible person and viewers leave the mock | Seed metadata only; never in a message or the status view | T-SEED-02, T-MCK-05 |
| L-03 | Hub → SYS-020 | Non-compliance: data sent to a system with no approved class, or outside Australia | Nothing sent while `data_classes: []`; sandbox needs a recorded Australian region | T-DCF-03, T-MODE-03 |
| L-04 | Workflow → onward | Unawareness: a person's data passed on by a workflow | Listed workflows only, onward recipients approved (ADR-F040-03) | T-WFL-02 |
| L-05 | Logs | Detectability: message content kept in logs | Names and counts only | T-DCF-04 |

## Sources used

As `plan.md`.

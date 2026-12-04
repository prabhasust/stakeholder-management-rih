# Threat model — F-009 Joiners, movers and leavers (D04)

**Status**: Draft for the security lead at G3. Each threat has a control and a test with a pass and a fail criterion
(test ids from `test-strategy.md`). L = likelihood, I = impact (L/M/H).

## Elements and trust boundaries

Elements: web app (`apps/web`), backend-for-frontend (`services/bff`, including the new
`services/bff/src/directory-access/` and `services/bff/src/job-control/`), F-012 background service job-control
interface, CON-01 (`connectors/entra-directory`), identity mock, PAM mock, F-008 outbox
and CON-13, SIEM mock, records mock (CON-08), documents gateway (F-007, CON-05), generator and seeds.

| Boundary | Between | Data |
|---|---|---|
| TB1 | Browser ↔ backend | Bearer token, request id. Replies: hub data or problem bodies |
| TB2 | Backend (CON-01) ↔ directory (Graph or identity mock) | Service token; `id`, `accountEnabled` of pick-up group members (`general-personal`) |
| TB3 | Backend → F-008 outbox → CON-13 → SIEM | `permission.change`, `flow.failed` events (`security`) |
| TB4 | Backend → F-008 active-elevation check (in-process; hub's elevation store) | Directory object id, time → scopes, levels |
| TB5 | Test runner or engine → identity mock control and intake | Change requests (synthetic) |
| TB6 | PAM mock → identity mock (in-process, simulated only) | Support-group membership (`security`) |
| TB7 | Backend → F-012 background service job-control (job-control relay, ADR-006; private network when hosted, loopback in simulation) | The caller's identity for the background service's audience, `Idempotency-Key`, job id or item reference, discard reason; F-012's replies |

Flows and sequences: `docs/architecture/architecture.md`, section "F-009 joiners, movers and leavers".

## Security threats (STRIDE per element)

| ID | Element | Threat | L | I | Control | Test (pass ⇢ fail) | Owner |
|---|---|---|---|---|---|---|---|
| T-01 | Backend (TB1) | **E**levation: a leaver keeps access with a still-valid token | H | H | Confirmed groups = token ∩ record; record age ≤ 60 min, measured from the **start** of the run that read it (a slow, throttled run cannot stretch it) | TS-F009-CONF-02, CONF-03, CONF-08: old token → 401/403, 0 records; refused from run start + 60 even when the run took 10 min ⇢ fail on any record | Security lead |
| T-02 | Backend | Elevation: a mover keeps the old scope through the token's old team group | H | H | Same; documents gateway checks confirmed access before CON-05 | TS-F009-MOV-01, MOV-02 ⇢ fail on any old-scope record or document | Security lead |
| T-03 | Backend | Elevation: access widened from a stale or missing record (start, outage, slow run) | M | H | Fail closed: `now − readAt ≥ 60` → 503, with `readAt` the run start; empty record grants nothing | TS-F009-CONF-01, CONF-08 ⇢ fail on any 200 at or after run start + 60 | Security lead |
| T-04 | Backend | Elevation: a group not checked by the pick-up grants access | M | H | Only groups in `groupIds` can be confirmed; loader requires hub and role groups in the list | TS-F009-CONF-07, HLT-04 ⇢ fail if confirmed or accepted | Architect |
| T-05 | Backend | **T**ampering: a partial read (one group fails) removes or keeps access wrongly | M | M | Read is all or nothing; failed run keeps the previous record | `tests/unit/directory-pickup.test.ts` (TS-F009-CON-02 `bad_data` case): record unchanged after a failed group ⇢ fail if changed | Tech lead |
| T-06 | Backend | **D**enial: refresh loop on a gain the token never carries | M | M | Rule 4 compares `groupSeenAt` with `iat`; a newer token is never asked again; web retries once | TS-F009-CONF-05, MSG-02 ⇢ fail on a second 401 or a second retry | Tech lead |
| T-07 | CON-01 (TB2) | **I**nformation disclosure: support-group membership (`security`) read into SYS-001's `general-personal` flow (Q7) | M | M | Loader refuses support group in `groupIds`; CON-01 `refusedGroupIds` refuses before any request | TS-F009-CON-03 ⇢ fail on any member read of the support group | Security lead |
| T-08 | CON-01 | Spoofing: a next link to another host leaks the service token | L | H | F-004 rule: next link must have the configured origin (Observed `directory-connector.ts:221`) | TS-F009-CON-01 (foreign next link refused) ⇢ fail if followed | Tech lead |
| T-09 | CON-01 | Denial: throttling or a slow directory stops the pick-up | M | M | Retry with back-off honouring `Retry-After`, own 20 s limit, circuit breaker; `flow.failed` at 30 min | TS-F009-CON-02, HLT-01 ⇢ fail otherwise | Tech lead |
| T-10 | CON-01 | Elevation: the hub writes to the directory | L | H | No write operation; only `Directory.Read.All` (register) | TS-F009-CON-04, `check_graph_scopes.py` ⇢ fail on any write or new scope | Security lead |
| T-11 | Events (TB3) | Information disclosure: name, email, token or group name in an event | M | M | F-008 builder (fixed keys, value regex `[A-Za-z0-9_.:-]{1,64}`); ids only | TS-F009-EVT-01 ⇢ fail on `@`, `eyJ` or a seeded display name | Security lead |
| T-12 | Events | **R**epudiation: an observed change not logged, or logged twice | M | M | One event per difference; deterministic `eventKey`; F-008's shared Dataverse outbox dedupes a repeated key. **Accepted** (product owner as security lead, 2026-12-04): with two replicas that see a change in different slots, each sends one; never none; the events carry user, group and direction so they can be matched | TS-F009-EVT-01, EVT-03 ⇢ fail on 0, on more than 1 per replica, or on unmatched events | Security lead |
| T-13 | Events | Repudiation: a change made while no replica ran is not logged by the hub | **H** | L | **Decided, DEC-F009-03 option (a)** (product owner as security lead, 2026-12-04): the hosted profile scales to zero overnight, so changes made overnight are not logged by the hub **every working day**; the first read each morning is a baseline. The directory's own audit holds them | Stated in the G3 pack; no test (accepted decision) | Security lead |
| T-14 | Pick-up health | Denial without warning: users all refused with no alert, including when the pick-up has **stopped** or hangs | M | H | One `flow.failed` at 30 min after the last successful run's start, before refusal at 60. The health check runs on **its own one-minute timer** on the hub clock, independent of the pick-up loop, and is an engine job trigger (`directory-pickup-health`) | TS-F009-HLT-01 (down, stopped, never returns), HLT-02, HLT-05 ⇢ fail otherwise | Security lead |
| T-15 | Backend (TB4) | Elevation: a support administrator reads business records through a hub group, or past the approved end | M | H | `supportAccessFor`: only the check gives scopes and levels; asked per request; check failure refuses | TS-F009-ELV-01, ELV-03, ELV-04, ELV-06, ELV-07 ⇢ fail on any record | Security lead |
| T-16 | Identity mock (TB5) | Spoofing: a real token used against the mock, or a mock token against a real directory | L | H | Control routes accept only `MOCK-TOKEN-` per run; CON-01 and the backend refuse mock tokens outside simulated mode (F-004 T-05) | TS-F009-MCK-02 ⇢ fail on 200 | Security lead |
| T-17 | Identity mock | Tampering: an engine step applies a change not in the pack | L | L | Intake applies only a planned change record; otherwise 422 | TS-F009-MCK-04 ⇢ fail if applied | Tech lead |
| T-18 | Backend logs | Information disclosure: refusal reasons or ids leak to the user | L | M | Reasons in the log only; existing problem bodies (ADR-004) | Contract test against `bff-access-change.openapi.yaml` ⇢ fail on an undeclared property | Tech lead |
| T-19 | Web app | Spoofing: a forced refresh used to phish (redirect) | L | M | Only MSAL to the configured authority; no URL from the reply is followed | TS-F009-MSG-02 asserts no navigation target from the reply ⇢ fail otherwise | Tech lead |
| T-21 | Job-control relay (TB7) | Elevation: a hub administrator who is a leaver or mover triggers, sends back or discards background jobs with an old token | M | H | **DEC-F009-04 option (b)** (decided 2026-12-04): every job-control operation a person calls goes through the backend, which applies `confirmMembership` and the F-006 job-action decision on **confirmed** groups before forwarding; refusal forwards nothing. F-012's interface is reachable only from the backend when hosted (F-012 contract; F-011 private network) | TS-F009-JOB-01, JOB-02, JOB-03 ⇢ fail on any 2xx or any request reaching the background service after the change is read | Security lead |
| T-22 | Job-control relay (TB7) | Tampering or spoofing: the relay changes the request or forwards to another host | L | H | Base address only from the profile (`jobControl.baseUrl`, loopback only in simulated profiles); path built from the matched route's validated parameters only; body and `Idempotency-Key` forwarded unchanged; no URL from a reply followed | TS-F009-JOB-03, JOB-04, HLT-04 profile cases ⇢ fail otherwise | Tech lead |
| T-23 | Backend (TB1) | Information disclosure (minor): a disabled leaver removed from every group gets 403 instead of 401, revealing nothing but giving the wrong prompt | L | L | Disabled accounts kept in the record after one `getUserAccount` read (data-model §1) | TS-F009-CONF-09 ⇢ fail on 403 for a kept disabled account | Tech lead |
| T-20 | Mocks shipped | A mock or its change route reaches a hosted image | L | H | GTE-INT-02 build rule (F-002/F-011 image contents test) | Existing image-content test extended with `mocks/identity` change route ⇢ fail if present | Tech lead |

## Privacy threats (LINDDUN, new data flows)

| ID | Flow | Threat | Control | Test (pass ⇢ fail) |
|---|---|---|---|---|
| P-01 | TB2 membership read | **Linkability / identifiability**: the hub builds a list of which staff hold which groups | Only pick-up groups; `id` and `accountEnabled` only; in memory; replaced each run; never logged or sent | `tests/security/f009-record-not-exposed.test.ts`: no route returns record contents; logs hold counts only ⇢ fail on any id in a log line |
| P-02 | TB3 events | **Detectability**: a clearance group id in an event reveals someone gained or lost a clearance | Events go only to the security monitoring tool (class `security`, compliance reviewer access); ids are opaque | TS-F009-EVT-01 (keys and values) ⇢ fail on names |
| P-03 | Record of leavers | **Non-compliance**: data about a leaver is kept longer than needed | Record replaced whole each run. A leaver removed from every group disappears, except a **disabled** account, kept as `{id, accountEnabled: false}` with no groups so it is refused 401 (plan feedback 1, item 6); it is not read again and leaves the record at the next process restart (daily with scale to zero) or when it rejoins a group. In memory only; never logged or sent | `diff-memberships.test.ts`, `directory-pickup.test.ts`: an enabled user absent from every group is absent from the next record; a disabled one is kept with no groups and no other field ⇢ fail otherwise |
| P-04 | Pack | **Identifiability**: a real person in change records | Cast-only, simulation domains, `simulated: true`, name screening (F-048) unchanged | TS-F009-GEN-01 ⇢ fail otherwise |
| P-05 | Answer key | **Disclosure**: expected access loaded into the hub | Tests only; dependency rule | TS-F009-GEN-03 ⇢ fail on any import |
| P-06 | TB7 job-control relay | **Disclosure / linkability**: the relay logs or keeps the discard reason text, item content or the caller's id | The relay keeps nothing; its log line holds the route, status and request id only, as F-004's request log; content and discard text pass through unchanged and are F-012's to log (F-012 DEC-F012-05) | `f009-job-control-relay.test.ts`: backend log lines for relay requests hold no body text, no `oid` and no token ⇢ fail on any |

## Residual risks for the security lead

1. Real token lifetime and SharePoint's own group evaluation are not proven by mocks (SIM §13; FR-016). Owner: a
   person in sandbox (TS-F009-SBX-01).
2. Restart gap in permission-change logging, every working day with scale to zero (T-13, DEC-F009-03 option (a),
   accepted by the product owner as security lead on 2026-12-04).
3. IT-24, IT-36 and IT-74 have no sandbox-suite evidence in this build (test-strategy.md "Suite modes").
4. Two replicas may each send one `permission.change` or `flow.failed` for the same change or outage (T-12;
   accepted 2026-12-04). None is missed.
5. The background service's job-control interface must be unreachable except from the backend when hosted. The
   evidence is F-011's private-network rule, checked by a person in the hosted environment; the simulated tests prove
   the relay's refusals only (T-21).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `connectors/entra-directory/directory-connector.ts` | F-004 | `f035aa6682e5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |

# ADR-006 — Job-control actions go through the backend (change request CR-F009-03)

**Status**: Accepted by the product owner as security lead and architect (WVR-001), plan feedback 1 item 2,
2026-12-04: DEC-F009-04 option (b). **Requirements**: FR-001, FR-002, FR-003, FR-005, FR-006; P7; spec edge case
"A hub administrator … is a leaver: the same hour applies …; their access has no special path".

## Context

F-012's job-control interface (manual trigger, send back, discard, run history, held-aside list and content)
decides on the caller's token groups through F-006's job-action decision. The background service has no membership
record, so a hub administrator removed from their groups could still act until their token expires (up to about 90
minutes). That contradicts FR-002 ("once the hour has passed MUST be refused … whatever token or open session they
hold"), FR-001 and P7. F-012's own contract already says the interface is "reachable only from the
backend-for-frontend on the private network" in a client environment, but no backend route reaches it yet.

## Decision

- The backend gains a **job-control relay**, `services/bff/src/job-control/relay.ts`, with one route per F-012
  operation a person calls (`contracts/bff-job-control-relay.openapi.yaml`; data-model §11). Health routes are not
  relayed.
- Each relay request takes the full backend chain: F-004 token check, `confirmMembership`, `checkHubGroups` and
  `rolesHeldBy` on the confirmed groups, then the F-006 job-action decision (`decideAction(accessOf(confirmed
  groups, settings, oid), "edit", JOB_ACTION_TARGET)` from `packages/access-model`) for the three actions, or a role
  check (`hub_administrator` or `support_admin`) for the reads. A refusal sends nothing to the background service.
- Allowed requests are forwarded with the caller's identity in the form F-012 accepts (client environment: an Entra
  ID token for the background service's audience from F-004's on-behalf-of exchange, as F-005 obtains its delegated
  token; simulated: the persona's mock token), with `Idempotency-Key` and `X-Elevation-Ref` unchanged. The reply is
  returned unchanged.
- The background service still decides on its own (defence in depth; F-012 and F-006 unchanged). The narrower
  decision applies.
- `jobControl.baseUrl` is a profile setting (CR-F009-02). Without it the relay routes are not registered.
- `JOB_ACTION_TARGET` moves from F-006's background adapter into `packages/access-model`, so the backend and the
  background service share one definition.

**CR-F009-03**: new backend routes under `/api/job-control/v1/…` (public API addition, additive). No F-012 route,
body or rule changes.

## Alternatives considered

- **(a) Accept token-group decisions for job actions until token expiry.** Rejected by the decision: it needs a
  spec change to FR-002 or an F13 waiver.
- **Give the background service its own membership record.** A second pick-up, a second record and a second
  health tracker, or a shared store (rejected in ADR-002). More parts for the same answer.
- **Background service asks the backend per request.** A new internal API and trust boundary in the other
  direction, with the same result as the relay.

## Consequences

- Security: job control follows the hour like every other request (T-21). New trust boundary TB7 (backend →
  background service). The hosted control that nobody bypasses the relay is F-011's private-network rule, checked
  by a person; simulated tests prove the relay's refusals only.
- The background service's API audience needs the backend's on-behalf-of permission in the app registration. This
  is not a Graph scope. It is recorded for the app-registration owner, as F-005 records `user_impersonation`.
- Run: one extra hop for job-control calls; no new resource and no new charge (cost-model).
- Tests: TS-F009-JOB-01 to JOB-04.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `sdd/F-006:services/background/src/adapters/access-decision-source.ts` | F-006 | `cf8787d65c0a` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |

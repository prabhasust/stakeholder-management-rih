# ADR-F017-03: The calendar connector is stateless; the caller holds subscriptions, client state, change points and opt-in

**Status**: Proposed (G3); the principle is **Decision** (spec feedback decision 2, product owner by delegation, confirmed at G2). **Owner**: architect. **Date**: 2026-12-05. **Feature**: F-017.

## Context

CF-04 makes connectors stateless. Feedback decision 2 puts the subscription records, their client state values, the change points, the opt-in record and the stopped-user list with the calling service (F-018, through F-012). Decision Q2 forbids any calendar read without the signed-in user's own token. MS-11 requires notifications to be checked by client state.

## Decision

1. Every calendar operation that reaches Outlook takes the user's token and the caller's `optInState`; `opted_out` or missing is refused `forbidden` before any request.
2. `readChanges` takes the caller's `changePoint` and returns `nextChangePoint`, an opaque string that holds only the Graph delta token and the window; the connector rebuilds the address from its own setting (a caller cannot point the user's token at another host).
3. `setUpSubscription` makes a fresh random `clientState` and returns it with `subscriptionRef` and `expiresAt`; nothing is kept. `takeNotification` takes the body as received and a caller lookup, `lookup(subscriptionRef) → {clientState, optInState} | null`, not one value per body (plan feedback 2 decision 1). One body can hold entries for several subscriptions and users, because every subscription uses the one receiving address. Each entry is checked on its own: lookup finds nothing → refused `unknown_subscription`; its `clientState` is `null` or differs (constant-time compare) → refused `client_state_mismatch`; the looked-up state is not `opted_in` → refused `opted_out`. Entries that pass are accepted; refused ones are counted (`refusedCount`, one diagnostic each). The caller never parses the Graph body (FR-015, CF-03), and the connector keeps nothing from the lookup.
4. The receiving address is a setting; the HTTP route that receives notifications is the caller's (F-018). F-017 adds `answerAddressCheck` and `takeNotification` for that route and no HTTP route of its own.
5. `removeSubscription` takes no opt-in state and never reports `removed` after a failure (P-06).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Caller-held state passed on each call (chosen)** | Meets CF-04 and decision 2; opt-out takes effect on the next call | Every caller must pass the state correctly (F-018's obligation, not tested here) |
| B. Connector keeps subscriptions and opt-in | Simpler for callers | Breaks CF-04 and decision 2 |
| A1. As A, but one `expectedClientState` and one `optInState` per notification body (the G3 draft; rejected at plan review) | Simplest signature | A body with entries for two users cannot be checked correctly: valid entries are lost (FR-009, IT-114) or one user's opt-in is applied to another's (FR-010); the caller must parse the Graph body (CF-03) |
| C. F-017 adds the receiving route | Address check served by the started system | Needs F-018's records, which do not exist; would invent a store |

## Consequences

- A test receiver under `tests/support/` stands in for F-018's route in F-017's tests; F-018 must add the real route (cross-feature ask).
- F-018's route supplies the lookup from its subscription records and opt-in record; the mock posts at least one body with entries for two users so the per-entry check is exercised in simulated mode (T-SUB-02).
- A delta token that Outlook no longer knows (410) cannot be recovered by a change read; the connector reports `bad_data` `delta_expired`, passes nothing on, and the caller re-reads the window (DEC-F017-20, decided at plan feedback 2; the residual C-03 goes to the security lead to accept before G5).

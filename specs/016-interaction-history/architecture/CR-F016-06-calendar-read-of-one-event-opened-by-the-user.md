# CR-F016-06 — Calendar connector (F-017 CON-03): read one event the user opened, without capture opt-in

**Status**: Proposed; decision **DEC-F016-09** (privacy and compliance owner; security lead consulted). Until it is
decided, F-016 answers every calendar-event source with `source_unavailable` (most restrictive).

**Context**: CON-03's `readEvent` refuses a user who has not opted in to capture (`forbidden opted_out`,
`outlook-calendar-connector.ts:295`, **Observed**). Opt-in governs automatic capture (F-018). "View source" and choosing
an event on the form are the user's own action on one event in their own calendar, while they are signed in.

**Change**: `readEventOpenedByUser(context, {eventRef})`: one `GET /me/events/{id}` as the signed-in user; the same
token, contract validation, error taxonomy, retries and breaker as `readEvent`; a privacy-marked event (sensitivity
other than normal), another user's event and a missing one all answer `not_found`; no list, no delta, no subscription;
refused to a service identity. The calendar mock gets the matching path rule (own calendar only). Delegated scope:
`Calendars.Read` as already proposed in the Graph permission register; no new scope.

**Options for the decider**: (a) approve as above (recommended: it is the user's explicit act on one item); (b) keep
opt-in for every read — event sources then open only for users who opted in to capture; (c) no event sources by hand.

**Tests**: contract and five fault tests (TS-34); another user's and a private event → `not_found` (TS-21).

# ADR-F018-02: Calendar matching runs only on a request from the user's signed-in app, over a read point

**Status**: Proposed (G3); the principle is **Decision** (Q2, coordinator under DLG-001, 8 Dec 2026, approved at G2).
**Owner**: architect; security lead for the read limits. **Date**: 2026-12-08. **Feature**: F-018.

## Context

Q2 forbids reading a calendar while its user is not signed in, and forbids stored tokens, service identities,
application permissions, standing grants, offline tokens, change notifications and subscriptions in this build
(FR-009). The 30 minutes of NFR-PERF-07 must hold for signed-in users. G2 condition R1 makes the newest opt-in
decision win. CON-03 1.0.0 offers `listEvents`, `readEvent` and `readChanges` with the caller's opt-in state
(**Observed** `connectors/outlook-calendar/port.ts`).

## Decision

1. The web app calls `runCalendarMatching` at sign-in and every `capture.sessionTickMinutes` (10; 5 to 15) while it is
   open. The backend uses that request's token only, and keeps no token.
2. The current decision is the newest opt-in record (R1). It is `on` only if it was written under the access the user
   holds now; otherwise, or with no record, an `off` row is written first (data-model §3). Off → nothing is read.
3. On → `listEvents` from the later of the current opt-in and the read point up to now, in windows of at most 31 days,
   at most 20 pages of 100 per run; the read point moves to the end of the last window read in full.
4. A meeting is offered when it ended in that span, is not cancelled, was not declined by the user, and one
   non-declined organiser or attendee matches an external person the user may open. One item and one rate record per
   meeting per user; an item the user can read for the same event (any status) is not offered again.
5. The decision is read again before each create; off stops the run (a run under way creates nothing more).
6. New matched items whose meeting ended in the last 7 days (at most 20) are read again and marked
   `meeting_cancelled` when cancelled.
7. One run per user at a time (in-process lock); a second request answers `running`. Each look-then-create also takes
   the per-user source lock that a save from Outlook takes (data-model §9.1), so the two never make two items. Both
   locks hold in one backend process only (DEC-F018-08).
8. The background service plays no part. No subscription is made, so F-017's notification route is not built (Q2).
9. **Not switched on** until the security lead records yes to DEC-F018-27 (plan feedback 2, N1). A constant, not a
   setting, holds this; tests turn it on in the simulated harness only. While off, decisions 1 to 7 read and write
   nothing (data-model §3.1). A hand-saved meeting (FR-038) does not depend on the switch.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Session tick + `listEvents` + read point (chosen)** | Meets Q2; simple state; current event state each time | 30 minutes only while signed in (known limit, OI-05) |
| B. `readChanges` per fixed daily window | Fewer bytes per run | A new change point every day; more state for the pair to read |
| C. Change notifications + background reads | Meets 30 minutes for everyone | Forbidden in this build (Q2; OI-05 for later) |

## Consequences

- One `listEvents` call per opted-in user per tick (NFR-PERF-10 headroom checked at F-036).
- A meeting moved into a span already read (rescheduled to an earlier time after the read point passed it) is not
  offered: recorded as a residual for the product owner (threat model R-03).
- The IT-07 scenario's tick becomes a `user.action` that calls the door as that user (CR-F018-06).

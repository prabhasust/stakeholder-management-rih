# Calendar mock (SYS-021) — test only

The approved specification is `S/mock-specifications/calendar-mock.md`, where S is `specs/017-outlook-mail-and-calendar/`. This folder builds it; it is never deployed to a client (FR-030, SIM-MCK-18).

| File | What it holds |
|---|---|
| `server.ts` | The HTTPS server (TLS 1.2 or higher, loopback), the read and subscription routes, run creation, the test views and `removeEvent` |
| `calendar-store.ts` | One run's calendars, built from `data/synthetic/seeds/sys-021.json`, times re-based, with the change log delta reads use |
| `subscriptions.ts` | OM-05: the address check, the expiry cap and the change notifications |
| `access-rules.ts` | The mail mock's OM-01, OM-02 and OM-07 helpers, and the loopback check of OM-05 |
| `faults.ts`, `self-throttle.ts` | The mail mock's fault replies and self-throttle, re-exported |
| `engine-intake.ts` | `SYS-021` / `calendar.invite` and `calendar.end` from the scenario engine |
| `description.ts` | The machine-readable description T-MCK-03 checks |

F-018 (CR-F018-03 part A): an event carries `iCalUId`, asked for in `$select`. A played invite gives every attendee's copy of one meeting the same value; seeded events get theirs from the seed (pack 2.15.0), so a seed without it gives none.

`removeEvent(runId, ownerUserId, eventId)` is reached only by tests in the same process, never over HTTP (DEC-F017-21). Fault mode `down` answers 503 rather than refusing the connection, as the mail mock does (ASSUMPTION D-9 in the implementation notes); changes made while down are logged and not notified.

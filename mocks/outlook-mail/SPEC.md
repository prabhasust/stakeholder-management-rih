# Mail mock (SYS-002) — test only

The approved specification is `S/mock-specifications/mail-mock.md`, where S is `specs/017-outlook-mail-and-calendar/`. This folder builds it; it is never deployed to a client (FR-030, SIM-MCK-18).

| File | What it holds |
|---|---|
| `server.ts` | The HTTPS server (TLS 1.2 or higher, loopback), the two read routes, run creation and the test views |
| `mailbox-store.ts` | One run's mailboxes, built from `data/synthetic/seeds/sys-002.json`, dates re-based |
| `access-rules.ts` | OM-01, OM-02 and OM-07, and who an engine event's person is (shared with the calendar mock) |
| `faults.ts` | Graph error bodies and the five F-002 fault modes (shared with the calendar mock) |
| `self-throttle.ts` | OM-06, 30 requests per user per 1,000 ms (Proposal P-05; shared with the calendar mock) |
| `engine-intake.ts` | `SYS-002` / `mail.send` from the scenario engine |
| `description.ts` | The machine-readable description T-MCK-03 checks |

Fault mode `down` answers 503 `ServiceUnavailable` rather than refusing the connection: one listener serves every run, so it cannot refuse a connection before it knows the run (ASSUMPTION D-9 in the implementation notes).

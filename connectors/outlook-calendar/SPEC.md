# CON-03 Outlook calendar connector: pointer to the approved specification

The approved text is `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` (FR-014, SIM-CON-02). This file does not repeat it.

- Target: `SYS-021` Outlook calendar, acting as the signed-in, opted-in user on their own calendar only (`/me/...` and `/subscriptions`). No service identity and no read with no user present (Q2).
- Port: `port.ts` (`CalendarPort` 1.0.0, `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md`). Stateless: the caller holds the opt-in state, the change point and each subscription's client state (ADR-F017-03).
- Contract: `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml`, the file the calendar mock also reads.
- Factory: `index.ts` is the only place the mode is read; `settings.ts` refuses `live`, a processing location that is not recorded `Australia`, an address or receiving address that is not https, and a lookup time limit above 1,000 ms.
- Files: `port.ts`, `settings.ts`, `mapping.ts`, `graph-client.ts`, `vendor-errors.ts`, `privacy-skip.ts` (one skip for every route), `change-point.ts`, `notifications.ts`, `outlook-calendar-connector.ts`, `index.ts`.
- Tests: `tests/*/outlook-*.test.ts`.

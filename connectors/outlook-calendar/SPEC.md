# CON-03 Outlook calendar connector: pointer to the approved specification

The approved text is `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` (FR-014, SIM-CON-02). This file does not repeat it.

- Target: `SYS-021` Outlook calendar, acting as the signed-in, opted-in user on their own calendar only (`/me/...` and `/subscriptions`). No service identity and no read with no user present (Q2).
- Port: `port.ts` (`CalendarPort` 1.1.0, `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md`, and for 1.1.0 `specs/018-capture/contracts/capture-ports.md` §1: `CalendarEvent.sharedIdentity` from Graph `iCalUId`, `null` when Graph sends none; **[Confirm]** in the sandbox that it differs per occurrence of a series). There is no `readChosenEvent` (DEC-F018-05 is open). Stateless: the caller holds the opt-in state, the change point and each subscription's client state (ADR-F017-03).
- Contract: `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml`, the file the calendar mock also reads.
- Factory: `index.ts` is the only place the mode is read; `settings.ts` refuses `live`, a processing location that is not recorded `Australia`, an address or receiving address that is not https, and a lookup time limit above 1,000 ms.
- Files: `port.ts`, `settings.ts`, `mapping.ts`, `graph-client.ts`, `vendor-errors.ts`, `privacy-skip.ts` (one skip for every route), `change-point.ts`, `notifications.ts`, `outlook-calendar-connector.ts`, `index.ts`.
- Tests: `tests/*/outlook-*.test.ts`.

## As built: CR-F017-BRIEF (added by F-030; owner ruling on OI-F030-MEETING-BODY, option B)
- `ListEventsInput` and `ReadEventInput` gain an optional `withoutBody`. When true the connector sends the second `$select` value of the contract (no `body`, no `bodyPreview`), never copies a body even if one is sent, and returns `body: { format: "text", content: "" }`. Left out or false, the read is exactly as before.
- Only F-030's briefing on a meeting (`services/bff/src/briefings/meetings-door.ts`) sets it. Capture (F-018) and every other caller are unchanged.
- The contract `outlook-calendar-graph.openapi.yaml` lists both `$select` values, and `body` is no longer required in `Event`. The calendar mock accepts both and sends no body for the second; it also records each `$select` (`selectsAsked`) for tests.
- Test: `tests/integration/outlook-calendar-read.test.ts` (CR-F017-BRIEF); F-030's `tests/security/briefing-meetings.test.ts`.

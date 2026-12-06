# CON-02 Outlook mail connector: pointer to the approved specification

The approved text is `specs/017-outlook-mail-and-calendar/connector-specifications/CON-02.md` (FR-014, SIM-CON-02). This file does not repeat it.

- Target: `SYS-002` Outlook mail, acting as the signed-in user on their own mailbox only (`/me/messages/...`). No service identity, no read with no user present, no send (Q1, Q2, Q4).
- Port: `port.ts` (`MailPort` 1.0.0, `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md`).
- Contract: `specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml`, the file the mail mock also reads.
- Factory: `index.ts` is the only place the mode is read; `settings.ts` refuses `live`, a processing location that is not recorded `Australia`, an address that is not https, and an attachment ceiling above 4,194,304 bytes.
- Files: `port.ts`, `settings.ts`, `mapping.ts` (the only place Graph names meet hub names), `graph-client.ts`, `vendor-errors.ts`, `outlook-mail-connector.ts`, `index.ts`.
- Tests: `tests/*/outlook-*.test.ts`.

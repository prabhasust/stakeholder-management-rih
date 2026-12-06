# Carried after CR-F016-06 (F-017 calendar read) is approved

**Needs input.** DEC-F016-09 and CR-F016-06 are Open, product owner, before G5. Nothing here is built now.
Until the product owner approves the CR, a calendar-event source answers `source_unavailable` (T007, T029).
This is the task text T007 would have held. It is not part of the 40 tasks.

- [ ] T007-carried Build CR-F016-06, test first, mock first. Tests: `tests/contract/calendar-read-opened-event.test.ts`
  (TS-34): `readEventOpenedByUser` returns header fields only and never a body, from the signed-in user's own calendar
  only, under the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), mock and
  connector give the same result shape, and no capture opt-in is read. F-017 suites pass unchanged. Then build
  `mocks/outlook-calendar/` (read of one event by id from the user's own calendar, header fields only, call log), then
  `connectors/outlook-calendar/` (`readEventOpenedByUser`, delegated, `/me` path only, no new Graph scope, no capture
  opt-in read), and update the CON-03 connector specification. Then change the one constant in
  `services/bff/src/interactions/source-view.ts` so an own event answers `opened`, and add the `opened` case to
  `tests/system/interaction-source.test.ts` (TS-21). — `tests/contract/calendar-read-opened-event.test.ts`,
  `mocks/outlook-calendar/`, `connectors/outlook-calendar/`, `services/bff/src/interactions/source-view.ts` —
  FR-023, FR-029, SIM-MCK-05, SIM-CON-08 — test: TS-34, TS-21

## Order and limits when this is built

1. Test first (the contract test above), seen to fail, recorded in `implementation-notes.md`.
2. Mock first: `mocks/outlook-calendar/` reads one event by id from the signed-in user's own calendar, returns header
   fields only (title, date, organiser name), and logs the call. Another user's event is `not_found`.
3. Then the connector: `connectors/outlook-calendar/` gets `readEventOpenedByUser`. It is delegated (the user's own
   token, never an application token), builds its path from the parsed event id under `/me` only, reads no body and
   keeps nothing.
4. No new Graph scope. The existing delegated calendar read scope in the permission register is enough; if the build
   shows it is not, stop with a G01 note (the register is human-owned).
5. The one constant in `source-view.ts` changes last. Until then `tests/system/interaction-source-calendar-default.test.ts`
   (T007) holds the default: `source_unavailable` for every seeded user and an empty calendar mock call log. When the
   constant changes, that test is replaced by the TS-21 `opened` case, not left to fail.
6. These are changes to F-017's mock and connector, so they need CR-F016-06 approved by the product owner first
   (DEC-F016-09, before G5). T007 makes none of them.

## Sources used

| Path | Version | Hash |
| --- | --- | --- |
| `specs/016-interaction-history/tasks.md` (T007, header note) | G3 approved | not computed |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (`getInteractionSource`) | as of T002 | not computed |

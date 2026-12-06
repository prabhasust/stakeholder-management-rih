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

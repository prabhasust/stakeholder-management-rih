# CON-04 Teams connector: pointer to the approved specification

The approved text is `specs/032-notifications/connector-specifications/CON-04.md` (FR-022, SIM-CON-02, SIM-CON-06). This file does not repeat it.

- Target: `SYS-003` Microsoft Teams, sending one content-free activity notification to one hub user, as the notification service identity. It cannot read, post to a chat or channel, read a meeting or transcript, or search (FR-018, T-CON-02).
- Port: `port.ts` (`TeamsNotificationPort`: `sendNotification`, `health`, `capabilities`; `specs/032-notifications/contracts/teams-ports.md`).
- Contract: `specs/032-notifications/contracts/teams-activity-graph.openapi.yaml`, the file the Teams mock also reads.
- Refusals, in order: live mode or a processing location that is not Australia (the factory); input outside limits as `bad_data` naming the field; a recipient not on the hub-user list as `not_allowed`, failing closed when the list cannot answer (FR-019); the limiter as `throttled`; an open breaker as `unavailable`.
- Status map (`vendor-errors.ts`): 204 sent; 400 `bad_data`; 401 `unauthorised`; 403 `forbidden`; 404 `not_found`; 429 `throttled`; 5xx `unavailable`; no reply in time `timeout`; any other reply `bad_data`. The reply body is never read.
- Limits (`settings.ts`, SIM-CON-04): 8,000 ms an attempt, 2 retries, 500 ms back-off and never sooner than `Retry-After`, breaker of 5 failures open 30,000 ms, call budget 30,000 ms. Only a throttled or unavailable send is repeated: a timed-out send may have been delivered, and a repeat would make a second notification.
- Data: the body holds the fixed words of the notification kind and the fixed list link, nothing else (`mapping.ts`, `packages/notification-rules/words.ts`). Logs and diagnostics hold operation, outcome, duration and retry count, never a recipient or text.
- Permission: the service identity's least permission, approved in the permission register before any use outside simulated mode. Simulation cannot prove what real Teams does with consent; that is the sandbox parity run (CF-22).
- Factory: `index.ts`; `settings.ts` refuses `live`, a location that is not recorded `Australia`, and an address that is not https.
- Files: `port.ts`, `settings.ts`, `mapping.ts`, `graph-client.ts`, `vendor-errors.ts`, `teams-connector.ts`, `index.ts`.
- Tests: `tests/contract/teams-connector-send.test.ts`, `tests/contract/teams-connector-faults.test.ts`.

# Teams mock (SYS-003) — test only

The approved specification is `S/mock-specifications/teams-mock.md`, where S is `specs/032-notifications/`. The interface it copies is `S/contracts/teams-activity-graph.openapi.yaml` (one Graph operation, `sendActivityNotification`). This folder builds the mock; it is never deployed to a client (FR-032, SIM-MCK-18). It stands apart from `connectors/teams/` on purpose, and no product code imports it.

| File | What it holds |
|---|---|
| `server.ts` | The HTTPS server (TLS 1.2 or higher, loopback, port 3455), the one send route, run creation, reset, the request log and the status view (counts only) |
| `notification-store.ts` | One run's messages (held under their recipient, TM-02), meetings and access plants, built from `data/synthetic/seeds/sys-003.json`, dates re-based |
| `access-rules.ts` | TM-01 (token kind), TM-03 (tenant user, guest, stranger) and the `general` ceiling of TM-07 |
| `faults.ts` | The five fault modes and the Graph error body; sending a reply and waiting are the Outlook mocks' one copy |
| `self-throttle.ts` | TM-04, the mock's own request limit (a Proposal, a setting of the mock) |
| `engine-intake.ts` | TM-07, the `teams.meeting` intake: holds a meeting and its transcript, hosted by the side the step says |
| `description.ts` | The machine-readable description T-MCK-14 checks, with every left-out item and who carries it |
| `scenarios/sample-teams-meeting.json` | The sample scenario that plays a government-hosted and a client-hosted meeting |

The mock key is the run-bound token each run issues (TM-01); a token from a real identity service is a 401. Fault mode `down` answers 503 rather than refusing the connection, as the Outlook mocks do. In `bad_data` mode the message is held and only the reply is wrong (a 200 with a body that fails the contract), because the real service took it; the connector must hold the row aside, never report it sent. The guest of TM-03 is one fixed synthetic id (`SIMULATED_GUEST_USER_ID`); the seed names hub users only.

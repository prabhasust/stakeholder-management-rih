# The started system: command and shared test helper (F-013 FR-001 to FR-007)

**Ready for review.** The interface of the one start path. `npm run start:local` and the shared test helper call the
same function over the same definition (research R-01), so what one starts the other starts.

## Modules

| Module | Role |
|---|---|
| `scripts/local-system/system-definition.ts` | The one ordered list of parts (`SystemPart[]`) and the wiring between them |
| `scripts/local-system/start-system.ts` | `startLocalSystem(options)`: refuses live mode, starts each part in order, waits until every part is ready, writes one result line per part and the total time, stops everything on any failure |
| `scripts/local-system/served-contracts.ts` | The merged contracts the started system serves and the part serving each; the exclusion list with reasons |
| `scripts/start-local.ts` | `main()` calls `startLocalSystem` with the settings' ports; existing exports kept for current tests until they move to the helper |
| `tests/helpers/started-system.ts` | `startSystem(options)`: the shared test helper; calls `startLocalSystem` with free ports and `SRIH_TEST_HARNESS=1` |

## Types (TypeScript, strict)

```ts
type PartName =
  | "mock-control" | "identity-mock" | "record-store" | "document-store" | "flows-mock"
  | `mock-${Uppercase<string>}`            // one per seed and seedless backend, as today
  | "direct-call-proxy" | "scenario-engine" | "ring-fence-probe"
  | "backend" | "background-service" | "web-app";

interface SystemPart {
  name: PartName;
  /** Starts the part; resolves when it listens. Throws a PartStartError with a plain-words reason. */
  start(context: StartContext): Promise<StartedPart>;
}

interface StartedPart {
  name: PartName;
  url?: string;                 // loopback address, when the part listens
  ready(): Promise<void>;       // resolves when the part's own readiness check passes
  stop(): Promise<void>;
}

interface StartOptions {
  ports: "settings" | "free";   // command: settings (3000, 4443, 5173, ...); helper: free (port 0)
  write?: (line: string) => void;
  profilePath?: string;         // default as today: environments/ust-profile.json if placed, else the fixture profile
  provingWriteDoor?: boolean;   // helper only, and only with SRIH_TEST_HARNESS=1 (DEC-F013-01); refused otherwise
}

interface StartedSystem {
  addresses: Record<PartName, string>;     // every listening part
  /** Mock credentials of this start, for tests (never printed by the command). */
  controlCredential: string;
  /** Signs in through the identity mock as a seeded user and returns a bearer token for the backend. */
  tokenFor(seededUserAlias: string): Promise<string>;
  /** Returns every mock run to its seed state, no restart (FR-007). */
  resetMocks(): Promise<void>;
  readySeconds: number;
  stop(): Promise<void>;
}
```

## Behaviour

| # | Rule | Requirement |
|---|---|---|
| LS-01 | Before any part starts: the profile mode is `simulated`, every connector mode resolves to `simulated` (`connectors/shared/mode.ts`), and F-043's environment guard passes; otherwise the start writes `local-start: refused reason="Live mode is not allowed in a simulation environment. Nothing was started."` and exits 1 | FR-006 |
| LS-02 | Parts start in this order: mock-control (one `MockRunManager`), flows-mock (made, not listening), identity-mock, record-store, document-store, simulation parts (proxy, engine, probe readiness, `mock-SYS-…` for each seed and seedless backend), backend, flows-mock listening, background-service (given the flows-mock run credential as its CON-09 key), web-app | FR-001, R-02 |
| LS-03 | One line per part: `local-start: part=<name> url=<url> result=ready` or `local-start: part=<name> result=failure reason="<plain words>"`; then `local-start: ready-in-seconds=<n> os=… cpus=… memory-gb=…` | FR-001 |
| LS-04 | On any failure: name the part and reason, stop every part started, in reverse order, exit 1, and never write a ready line | FR-002 |
| LS-05 | Ready only when every part's `ready()` resolved; total time over 300 seconds is a failure (`result=failure reason="The start took longer than 5 minutes."`) | FR-001, FR-002, SC-001 |
| LS-06 | No network access other than loopback; the start test runs with outbound network blocked (`tests/support/block-outbound-network.ts`, existing) | FR-001, SIM-TEN-08 |
| LS-07 | `resetMocks()` calls mock-control `resetMockRun` for every run of the one manager | FR-007 |
| LS-08 | `provingWriteDoor` is accepted only from the helper with `SRIH_TEST_HARNESS=1`; the command has no such option | DEC-F013-01, T-08 |
| LS-09 | The helper's free ports let two runs on one machine start without collision | FR-004, edge case |

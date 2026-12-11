# Run book: F-037 public feeds and consultation portal connectors

**Status**: Draft for the code gate. Simulated mode only: no tenant, no network beyond this computer, no real data (NFR-001, NFR-003). Every step is marked **Run** (seen to work in this session, 2026-12-10, through the test named), **Not run**, or **Not built yet** (waits for a task that needs the whole system to start, see "Starting the mocks"). Labels as `specs/037-public-feeds-and-consultation/implementation-notes.md`.

## What it does

- **CON-15** reads three public feeds from an approved source: directory changes of one organisation, policy items, and the consultations open now. **CON-16** reads the receipt and status of one submission from the consultation portal. Both only read. Neither can lodge, change or withdraw anything, and the hub never lodges at the portal (FR-006, NFR-INT-13).
- Each connector acts as its own fixed service identity (`MOCK-FEEDS-SERVICE-PERSONA`, `MOCK-PORTAL-SERVICE-PERSONA`), never as a user. It asks the credential source for a token on every call and never logs it.
- Nothing calls the connectors on a schedule yet. How often each feed is read belongs to F-044 and F-045 on F-012's background service (A-03).

## Starting the mocks

| Step | Command or file | Result |
|---|---|---|
| Start every mock with one command | `npm run start:local` | The two start parts `public-feeds-mock` (port 3452) and `consultation-portal-mock` (port 3450) are ready with every other part. **Run** through `startSystem` in `tests/integration/public-sources-start.test.ts` (ready, loopback, seeds loaded, no `mock-SYS-013` or `mock-SYS-023` part) and `tests/security/public-sources-access.test.ts`. `npm run start:local` itself was not run in this session |
| Start only the two mocks, in a test, on free ports | `startPublicSources()` in `tests/helpers/public-sources-harness.ts` (port 0 each) | **Run** through `tests/integration/public-feeds-mock.test.ts` and `consultation-portal-mock.test.ts` |
| Play a scenario into the two mocks and read it with a connector | `startEngineSources()` in `tests/helpers/public-sources-engine.ts` | **Run** through `tests/integration/public-feeds-engine.test.ts` and `consultation-portal-engine.test.ts` |

| Setting | Where | Value in simulation |
|---|---|---|
| Mode, approved sources, base addresses, processing location | `infra/profiles/proposed/public-sources.simulation.json` | `simulated`; `http://127.0.0.1:3452` (feeds) and `http://127.0.0.1:3450` (portal); `Australia` |
| Mock ports | `PUBLIC_FEEDS_MOCK_PORT`, `CONSULTATION_PORTAL_MOCK_PORT` | 3452, 3450 (0 in tests; 3448 is the F-041 SaaS mock, DEC-F037-MERGE-02; 3449 is the F-027 reports mock, DEC-F037-MERGE-01). **Run** through the start test above |

Only `simulated` is valid. `live` is refused in a simulation environment and `sandbox` is refused with the SIM-SBX-03 reason, each as `not_allowed` with rule `connector_disabled` on every read (**Run**: `tests/unit/public-sources-settings.test.ts`). A base address that is not on the approved list, or is a host the rules do not accept, is refused before any request or credential (`source_not_approved` or `connector_disabled`).

## Health: what each state means

`health()` answers without a call to the source. It shows the mode as given, the source ids and one of three states (**Run**: `tests/unit/public-sources-shared-interface.test.ts`).

| State | Meaning | What to do |
|---|---|---|
| `ready` | The mode is `simulated` and the breaker is closed | Nothing |
| `breaker_open` | Three reads in a row ended `unavailable` or `timeout`. Every read is refused for 30,000 ms with `unavailable` and rule `breaker_open`, with no request sent | Wait, or find out why the source is down. The first read after 30 seconds is tried again |
| `disabled` | The mode is not `simulated` or the environment refuses it | Correct the setting. Do not set a connector to `live` outside a client environment |

## Diagnostics and the request id

Each call gives the caller one payload-free diagnostic: the source id, the operation, the outcome, the duration in milliseconds, the retry count, the names (never the values) of any field dropped before sending, and the request id. **No name, email address, title, token or receipt identifier is ever in it** (T-PRIV-01; **Run**: `tests/security/public-sources-privacy.test.ts`).

- The request id is a UUID v4. A caller may give one; a value that is not a UUID v4 is refused as `bad_data` naming the field `requestIdentifier`, and the diagnostic carries a fresh UUID in its place.
- The same id goes to the source in `x-request-id` and is in the mock's own log, so one call can be followed from the caller to the source (**Run**: T-RID-01 in `tests/security/public-sources-outbound.test.ts`).
- Nothing is sent but `public` values: an organisation, a point in time, a status filter, a page size and the portal's own receipt identifier. Anything else a caller adds is dropped, and its name is logged (FR-010; **Run**: T-DCF-01 in the same test).

## What each failure category means

Every failure is one of the shared categories of F-002. A read never returns a partial page.

| Category | Meaning here | Retried? |
|---|---|---|
| `not_allowed` | The connector's own rule refused it: mode not `simulated` (`connector_disabled`) or source not listed (`source_not_approved`) | No |
| `unauthorised` | The source did not accept the token, or the credential source gave none (`credential_unavailable`) | No |
| `forbidden` | The source accepted the token but the identity may not read this | No |
| `not_found` | No such receipt, or a receipt this run does not hold | No |
| `throttled` | The source said 429, or the limiter held the read. Waits at least the source's `Retry-After`; a `Retry-After` over 30,000 ms ends the read at once with the wait in the error | Up to 3 tries |
| `unavailable` | The source answered 503, refused the connection, or the breaker is open | Up to 3 tries |
| `timeout` | No reply within 5,000 ms. The connection is closed | Up to 3 tries, inside 45,000 ms |
| `bad_data` | The reply is not JSON, is over 1 MiB, or is not in the contract; or a position is wrong (a future time, a missing organisation, the other feed). Rule `no_progress` means every element of a page was rejected or 200 items share one time, so the position cannot move | No |
| `duplicate` | Reported, not returned as an error: an item the source sent twice is returned once and listed in the read's report | - |

A single bad element in a page is rejected and listed in the report with its index; the other elements are returned (FR-016). The caller keeps its own read position; the connector never stores one (ADR-F037-03). After a failed read the caller's old position is still right and the next read returns every missed item once (**Run**: `tests/integration/public-sources-faults-availability.test.ts`).

Limits, all in `connectors/public-sources/limits.ts`: one try 5,000 ms, three tries, waits of about 1,000 and 2,000 ms (±20 %), the whole call 45,000 ms, the breaker after 3 failed reads for 30,000 ms, 10 requests a second for each connector (a test-only number: the catalogue gives none, and real headroom is F-036's), 200 items to a page, a reply at most 1 MiB.

## Alerting

The connectors raise no alert. A job that reads a feed on a schedule, its failures and its support alerts belong to F-012's background service and to the features that schedule the reads (F-044, F-045). F-047 will show both connectors' health.

## Playing a change into the mocks (the scenario engine)

The scenario engine can play a directory change, a consultation or a lodging into the mocks, in the engine's own run. A connector reads it with the credential that `ScenarioRun.connectorAccess()` returns (in process only; DEC-F037-20 is open for how a job in F-045 reaches it). The credential is valid on that run only and is in no log, report or reply. The start command's run never shows what the engine played in its own run.

| Step | Command or file | Result |
|---|---|---|
| Play a role change, a consultation and a lodging | the six files in `tests/fixtures/public-sources/scenarios/` | **Run** through `public-feeds-engine.test.ts`, `public-feeds-engine-policy.test.ts`, `consultation-portal-engine.test.ts` |
| Play the three F-043 samples against the two mocks | `npm run scenario:samples` | **Run** (2026-12-10): `samples/directory-change`, `samples/policy-publish` and `samples/user-action` give `result=pass`, so no step is "target not present". The command plays all 14 samples; the others are other features' targets and are `incomplete` or `fail` here because it starts only the simulation environment. Also **Run** through `tests/integration/public-sources-engine-samples.test.ts` |

A step is refused (`target-refused`) and nothing is added when the person is not in the intake's table (`official.004` for the feeds mock, `sim.engager01` for the portal mock), when an item's person or kind does not fit, or when the run's persona is not the person's own. A mock that is not running gives `target-error`.

## Checks to run after a change

| Step | Command | Result |
|---|---|---|
| The connectors and mocks | `npx vitest run tests/unit/public-sources-*.test.ts tests/integration/public-*.test.ts tests/integration/consultation-portal-*.test.ts tests/security/public-sources-*.test.ts` | **Run** in pieces during the build; the whole group is run again at T074 |
| The pack and both seeds | `npm run generate`, `npm run validate`, `npm run reconcile` | **Run** at T015 (pack 2.19.0) |

## Roll back

Revert the feature's merge commit. One revert, no partial rollback, because the seeds and the code depend on each other. It removes both connectors, both mocks, the settings file, the two fixed personas, the engine's intakes and credential grant, the generator extension, the answer key and, once built, the two start parts. It restores the pack and the seeds the previous feature left, and the F-043 samples. The identity seed's earlier review records match the restored seed again. Nothing outside the repository changes.

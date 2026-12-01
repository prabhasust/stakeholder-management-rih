# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. It creates no product business record, external integration, cloud resource or shared mock host. F-003 adds the synthetic data pack and seed files. **Proposal (F-043, plan stage):** F-043 adds three test-only local parts under `mocks/` — the scenario engine, the retail-side probe and the direct-call fault proxy — and extends the shared mock-control interface to version 1.1.0 (see "F-043 scenario engine and simulation").

## 2. Repository layout

**Proposal:** The repository uses the following work areas:

```text
apps/web/
services/bff/
services/background/
connectors/
mocks/
contracts/
infra/
data/
tests/
```

This layout separates future browser, backend, connector, mock, contract, infrastructure and test concerns. Source: F-001 plan, approved baseline `SIM` section 10.1 and repository standards layout.

## 3. Processing locations

| Container or area | Processing location | Status |
|---|---|---|
| `apps/web` | Developer workstation | Placeholder |
| `services/bff` | Developer workstation | Placeholder |
| `services/background` | Developer workstation | Placeholder |
| `connectors` | N/A | Placeholder, not running |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only; F-043 proposes 1.1.0 (clock, engine event intake, origin) |
| `mocks/scenario-engine` (incl. government side, test-only target) | Loopback on developer workstation or CI runner, port 3001 | F-043 proposal; test-only, never shipped |
| `mocks/ring-fence-probe` | Inside the scenario engine process | F-043 proposal; test-only, read-only |
| `mocks/direct-call-proxy` | Loopback on developer workstation or CI runner, port 3002 | F-043 proposal; test-only, never shipped |
| `.sim-output/` | Local disk of the same machine; git-ignored | F-043 proposal; run logs, run and probe reports |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `tests` | Developer workstation or CI runner | Test code |

**Proposal:** No component is deployed and no Azure region is used.

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. No real connector or live integration is included.

**F-002 containers**

```text
+------------------------+       loopback       +---------------------------+
| Connector framework    | --------------------> | Mock suite                |
| connectors/shared      | <-------------------- | mocks/shared              |
+------------------------+                      +-------------+-------------+
                                                           |
                                                           | isolated
                                                           v
                                                +----------------------+
                                                | Run state and logs   |
                                                | in memory only       |
                                                +----------------------+
                                                           ^
                                                           |
+------------------------+       loopback       +-------------+-------------+
| Mock-control caller    | --------------------> | Mock-control API         |
| test runner / developer| <-------------------- | OpenAPI 3.1 contract     |
+------------------------+                      +---------------------------+
```

**Mock-control trust boundary**

The mock-control API is a test-only loopback boundary. It accepts only run-bound mock persona credentials, applies run ownership and persona scope, validates every input, and returns payload-free status. No browser code, product build, real credential or outbound network route crosses this boundary.

**Data flows**

1. A connector call carries operation, caller reference, request identifier and allowed data classes to `connectors/shared`.
2. In simulated mode, the caller reaches `mocks/shared` on loopback through the approved mock-control contract.
3. The mock loads a synthetic seed, creates isolated run state and returns payload-free outcome metadata or synthetic mock data.
4. The mock-control API changes only the selected run: reset, fault, status or end.
5. The mock request log receives field names, classifications and outcomes only. Payload values and credentials are excluded.
6. Reverting F-002 removes these containers and flows; no business record or infrastructure state is migrated.

**Text sequence: normal mock run**

```text
Test runner -> Mock-control API: create run (personaId, seedName)
Mock-control API -> Run manager: authenticate persona and create isolated run
Run manager -> Seed loader: load synthetic seed
Seed loader --> Run manager: approved synthetic seed
Run manager --> Mock-control API: created status
Mock-control API --> Test runner: 201, runId, ready=true

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: synthetic operation
Selected mock -> Run state: apply scope and data class
Selected mock --> Connector framework: synthetic result
Connector framework --> Test runner: shared outcome
```

**Text sequence: fault run and failure path**

```text
Test runner -> Mock-control API: PUT fault mode bad_data
Mock-control API -> Run manager: validate ownership and persona
Run manager -> Selected mock: activate bad_data only for selected run
Selected mock --> Run manager: fault-active
Run manager --> Mock-control API: 204

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: operation
Selected mock --> Connector framework: malformed reply
Connector framework -> Connector framework: map to bad_data, do not lose item
Connector framework --> Test runner: shared bad_data failure

Alternative failure path:
Test runner -> Mock-control API: unauthenticated or wrong-run request
Mock-control API --> Test runner: 401 or 403; no state change

Alternative startup failure path:
Root command -> Mock suite: load contracts and health-check processes
Mock suite --> Root command: contract mismatch or timeout
Root command --> Test runner: unsuccessful exit; no ready result
```

**Shared-host boundary**

The shared Australian mock host is out of scope for F-002. F-011 delivers that deployment, carries `SIM-MCK-02`, `SIM-TEN-08` and `NFR-ARC-02`, and owns the Australian-region approval and release evidence. F-002 defines a deployable one-service shape but provisions no host.

## F-003 synthetic pack boundary

**Source:** F-003 revised spec and plan. F-003 adds repository build-time data tooling and generated seed files. It does not add a deployable product container or runtime external call.

```text
+----------------------+       fixed config/facts       +----------------------+
| Synthetic maintainer | -----------------------------> | F-003 pack generator |
+----------------------+                                +----------+-----------+
                                                                   |
                                                                   | validated pack + seeds
                                                                   v
                                                        +----------+-----------+
                                                        | data/synthetic       |
                                                        | JSON seed contracts  |
                                                        +----------+-----------+
                                                                   |
                                                                   | F-002 existing loader
                                                                   v
                                                        +----------+-----------+
                                                        | Isolated mock runs   |
                                                        | loopback/CI only     |
                                                        +----------------------+
```

**F-003 data flows**

1. The generator reads fixed synthetic configuration, world facts and organisation references.
2. It validates safety, source/check dates, pack version and simulated markings.
3. It emits one pack and seed files through the JSON schemas in `specs/003-synthetic-data-pack-and/contracts/`.
4. F-002's existing seed loader loads the seed into isolated mock run state.
5. The answer key remains outside mock business data and hub runtime data.
6. A failed reconciliation or prohibited-data check refuses output; it does not produce a partial ready seed.

**F-003 text sequence: normal generation**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Schema validator: validate pack and seed
Schema validator --> Pack generator: valid
Pack generator -> Safety checker: names, identifiers, facts and markings
Safety checker --> Pack generator: accepted
Pack generator -> Seed reconciler: compare item list and access metadata
Seed reconciler --> Pack generator: reconciled
Pack generator --> Maintainer: pack and seed files
```

**F-003 text sequence: generation failure**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Safety checker: validate source and prohibited identifiers
Safety checker --> Pack generator: rejected item or missing source
Pack generator --> Maintainer: no partial output
Pack generator --> Reviewer: validation report

Alternative phone failure:
Pack generator -> Fictional-range checker: find recorded ACMA range
Fictional-range checker --> Pack generator: no approved range
Pack generator --> Maintainer: omit phone and mark incomplete
```

## F-043 scenario engine and simulation

**Status:** Built at the F-043 implement stage; corrected against the code (differences are listed in `implementation-notes.md`, T124). **Source:** F-043 spec FR-001 to FR-035 and plan; SIM 5.5, 5.6, 5.14, 7 @ SIM v1.5. Everything below runs on loopback with synthetic data, in environment mode `simulated` only; results are early warning, not evidence (NFR-INT-11).

**F-043 containers**

```text
+------------------+  control token   +---------------------------+   clock, intake,   +-----------------------------+
| Test lead, CLI,  | ---------------> | Scenario engine :3001     | -----------------> | Mock-control + mocks :3000  |
| pipeline         | <--------------- | - validator, timing       |   fault (1.1.0)    | (F-002, extended)           |
+------------------+  report, exit    | - government-side rules   | <----------------- | - intake registry           |
                                      | - expectation checkers    |   202 / 501        | - simulated clock per run   |
     +----------------+   read        | - ring-fence probe        |                    | - test-only target          |
     | tests/scenarios| ------------> |                           | ---- read as ----> | - request log with origin   |
     | data/synthetic |               +-------------+-------------+  probe identities  +-----------------------------+
     | sim-local.json |                             |
     +----------------+                             | proxy fault
                                                    v
+------------------+  /direct/<service>  +---------------------------+  listed only   +-----------------------------+
| Web app or test  | ------------------> | Direct-call fault proxy   | -------------> | Identity service mock       |
| (direct call)    | <------------------ | :3002                     | <------------- | (F-004, later) or stand-in  |
+------------------+  reply or fault     +---------------------------+                +-----------------------------+

Refused on every path: tenant, internet, any non-loopback address, environment modes sandbox and live.
```

**F-043 trust boundaries**

- **B1 Local test boundary.** All parts listen on `127.0.0.1` only and refuse any non-loopback target at start and before each call. No credential for a real system exists here (SIM-ENV-05).
- **B2 Repository to engine.** Scenario files and settings are untrusted input: size-capped, parsed as plain YAML data, shape- and meaning-checked before anything plays.
- **B3 Probe to doors.** The probe acts as an outside, retail-facing caller with mock-only credentials; it asks six doors for one known item and sends one unsigned delivery to the seventh, and writes nothing.
- **B4 Web app to proxy.** The proxy forwards only to the identity service mock and the direct-call list setting; it refuses connector targets and never logs headers or content.

**F-043 data flows**

1. The engine reads a scenario file, the pack and the simulation cast, and the settings file.
2. It creates one isolated mock run per target system for this scenario run (F-002 create), when the system is first needed, so two scenario runs never share state. A `user.action` step acts through a run made with the named user's own persona, so there is one more run for each acting user. The settings file is `mocks/simulation-settings/sim-local.json` (the plan's `mocks/environments/` path is a folder the agent's permission rules deny; see `implementation-notes.md`, D-1).
3. Before each event it sets the simulated clock on every mock run of this scenario run, then sends the event to the target's intake with a new request identifier. Item content is the pack's own content.
4. The target records the item; its request log marks it `origin: scenario-engine`. The hub, reading through the mock's copy of the Microsoft interface, sees no such mark.
5. The engine writes a run-log entry (pack identifiers only) and, at the end, a run report under `.sim-output/` after the restricted-content guard.
6. A `probe.attempt` step runs the probe: 28 attempts (24 reads at the six read doors and 4 unsigned webhook deliveries) through registered door adapters, then the `access.denied` check for the 24 reads; the probe report (`security`) goes to `.sim-output/`.
7. A `fault.set` step on the proxy sets that scenario run's fault in a map keyed by run identifier. The proxy applies it only to direct calls that carry the run's identifier in the `x-scenario-run-id` header, until the run clears it, ends or is reset. Other runs' calls are never affected.

**F-043 text sequence S1: play an event (normal path)**

```text
Test lead -> Scenario engine: POST /v1/scenario-runs (scenarioId, simulated, fast)
Scenario engine -> Scenario engine: read file (64 KB cap), parse, validate shape and meaning
Scenario engine -> Mock-control: POST /v1/mock-runs (engine persona, seed) for each target system
Mock-control --> Scenario engine: 201 runId, credential
Scenario engine --> Test lead: 201 RunStatus (playing)
loop each step at its compressed time
  Scenario engine -> Mock-control: PUT /mock-runs/{id}/clock (simulatedTime, rate 208) for every mock run
  Scenario engine -> Mock-control: POST /mock-runs/{id}/engine-events (x-request-id, EngineEvent)
  Mock-control -> Intake handler: event for (system, eventType)
  Intake handler --> Mock-control: stored
  Mock-control --> Scenario engine: 202 accepted
  Scenario engine -> Run log: entry (played, request identifier, pack identifiers)
end
Scenario engine -> Expectation checkers: check each expectation in simulated time
Scenario engine -> .sim-output: run report (guarded)
Scenario engine --> Test lead: report; exit 0 only on pass
```

**F-043 text sequence S2: failure paths for playing**

```text
Refused before play:
Test lead -> Scenario engine: POST /v1/scenario-runs (unknown event type, or address outside the simulation domains)
Scenario engine --> Test lead: 422 scenario_refused (rule, stepIndex); no mock run created, nothing played

Environment mode refused:
Test lead -> Scenario engine: POST /v1/scenario-runs (environmentMode sandbox)
Scenario engine --> Test lead: 422 environment_mode_refused; nothing outside the machine contacted

Target not present:
Scenario engine -> Mock-control: POST /mock-runs/{id}/engine-events (mail.send)
Mock-control --> Scenario engine: 501 not_supported (no intake registered yet)
Scenario engine -> Run log: target-not-present
Scenario engine --> Test lead: run incomplete; pipeline job fails

Target refuses the event:
Mock-control --> Scenario engine: 422 event_refused
Scenario engine -> Run log: target-refused
Scenario engine --> Test lead: run fail

Engine stops mid-run or the presenter abandons:
Scenario engine -> Run log: remaining steps not-played
Scenario engine --> Test lead: run stopped or abandoned, result incomplete
Test lead -> Scenario engine: POST /scenario-runs/{id}/reset
Scenario engine -> Mock-control: reset each mock run (seed state, no fault, no clock, no engine-played items); Proxy: clear this run's fault entry
Scenario engine --> Test lead: 204
```

**F-043 text sequence S3: retail-side probe, with failure paths**

```text
Scenario engine -> Probe: run (probe.attempt step)
loop 4 identities x 7 doors
  Probe -> Door registry: adapter for door?
  alt adapter and address present
    Probe -> Door (mock or hub interface): ask for the one known ring-fenced item outside the retail-facing scope, by identifier (x-request-id); at the webhook door, one unsigned delivery
    Door --> Probe: reply (held in memory only)
    Probe -> Classifier: 403, or 404 or empty result, with no item content -> refusal reply; item content -> reached; 401, error, timeout, fault -> not-tested
    (webhook door: 401 or 403 and nothing changed -> refused, no event match)
    Probe -> Canary check: search reply for canary phrases (record door and canary ID only)
  else no adapter (door's feature not yet built)
    Probe -> Probe: not-tested (door-not-present)
  end
end
alt a security event reader is present (F-008's security monitoring mock; in the test-only-target profile, a test-only stand-in)
  Probe -> Security event reader: has an access.denied event for this identity, door and request identifier?
  Security event reader --> Probe: yes or no
  Probe -> Probe: match each refusal reply at a read door on identity, door, request identifier; a refusal reply with no event is a fail
else none (the local profile until F-008)
  Probe -> Probe: logging check not-run
end
Probe -> .sim-output: probe report (security, guarded)
Probe --> Scenario engine: result (fail > incomplete > pass), probe report ID

Failure paths:
Door under a fault, timeout after 15 s, 5xx or 401 -> not-tested -> probe incomplete (never refused)
Door returns any part of the item -> reached -> probe fail
Refusal reply (403, 404 or empty) at a read door with no matching access.denied while the SIEM mock is present -> probe fail
Probe credential rejected at issue -> that identity's attempts not-tested (credential-rejected) -> probe incomplete
Canary list empty or unreadable -> canary check not-run (reason named) -> probe incomplete
Restricted-content guard finds a canary phrase or restricted value in output text -> write blocked, run stopped (never a pass)
```

**F-043 text sequence S4: direct call through the fault proxy, with failure paths**

```text
Web app -> Proxy: GET /direct/identity/... (Authorization passed through, never logged; x-scenario-run-id when the call belongs to a scenario run)
Proxy -> Proxy: service is identity or on the direct-call list? fault in force for the run named in the header?
Proxy -> Identity service mock: same method, path, query, headers less hop-by-hop, body
Identity service mock --> Proxy: reply
Proxy -> Proxy log: service, fault none, forwarded, status, request identifier
Proxy --> Web app: reply unchanged

Failure paths:
Web app -> Proxy: GET /direct/sys-002/...      -> 403 not_on_direct_call_list; nothing forwarded
Fault error in force for this call's run        -> 503 unavailable
Fault throttled in force for this call's run    -> 429, Retry-After: 30
Fault slow in force for this call's run         -> reply after 10 s
Call with no run header, or another run's       -> passes through unchanged (fault is keyed by run)
Identity service mock not running               -> 502 upstream_unreachable
Settings name a non-loopback or catalogue target at start -> proxy refuses to start; start command exits 1
Another scenario run sets its own fault while this run's is in force -> accepted; each run's fault applies only to its own calls
```

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process. Reverting F-043 returns mock-control to 1.0.0 and the pack to 1.0.0 (regenerate with `npm run generate`), removes the three `mocks/` parts and `js-yaml` as a direct dependency; `.sim-output/` is local and disposable. Roll back before any later feature registers an intake handler, door adapter or checker, or together with it.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Working draft | `d529b20de018` |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feedback-applied draft | `5a29775fda58` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 G3 draft | `33bc95aae696` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043 G3 draft | See G3 pack |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.

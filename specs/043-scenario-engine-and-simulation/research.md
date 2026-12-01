# Research: Scenario Engine and Simulation Support

**Feature**: F-043 | **Date**: 2026-12-01 | **Plan**: [plan.md](./plan.md)

Each entry is labelled **Source** (with ID), **Assumption** or **Proposal**. A proposal is not decided; the decisions a person must take are listed in `plan.md` under "Decisions needed at G3" with an owner.

## R1. Where the parts live, and how they run

- **Decision (Proposal)**: The scenario engine, the retail-side probe and the direct-call fault proxy are test-only TypeScript code under `mocks/` (`mocks/scenario-engine/`, `mocks/ring-fence-probe/`, `mocks/direct-call-proxy/`). Each runs as a local Node.js process on loopback, started by `npm run start:local`. They use `node:http`, `node:crypto` and `Intl` only.
- **Rationale**: `.dependency-cruiser.cjs` rule `product-code-never-imports-mocks` already keeps everything under `mocks/` out of shipped code, which is what FR-029 and NFR-006 need (**Source**: NFR-INT-10, SIM-MCK-18, SIM-PRN-13). F-002 already runs its mock-control server this way (`scripts/start-local.ts`, **Observed**).
- **Alternatives considered**: A new top-level `scenarios/` or `proxy/` folder as in SIM 10.1 — rejected because the repository uses the F-001 layout and the architecture document lists nine work areas; SIM 10.1 describes a separate `srih-simulation` repository marked `[Confirm: one repository or two]`. A process framework or HTTP library — rejected (P3, P15: none is on the technology radar and `node:http` meets every requirement).

## R2. Reading scenario files (YAML)

- **Decision (Proposal, needs ADR-001 and a G3 change request)**: Parse scenario files with `js-yaml` 4.3.2 (MIT), added as a direct `devDependency` pinned to the version already in `package-lock.json` as a transitive dependency of `@eslint/eslintrc` (**Observed**: `package-lock.json` entry `node_modules/js-yaml`, version 4.3.2, licence MIT). Use its JSON schema mode, so only strings, numbers, booleans, lists and maps are produced. A small local type declaration replaces `@types/js-yaml`, so no second package is added.
- **Rationale**: SIM-RT-02 and FR-002 require YAML. Node.js 24 has no YAML reader. The package is already installed and already passes the repository's licence and audit checks as part of ESLint, so promoting it adds no new code to the install.
- **Alternatives considered**: `yaml` (eemeli) — a new package not in the lock file. A hand-written YAML reader — rejected: hard for the human pair to read and maintain (P2), and easy to get wrong. JSON scenario files — rejected: SIM-RT-02 names YAML.

## R3. Validating scenario files

- **Decision (Proposal)**: After parsing, a hand-written validator checks the shape against `contracts/scenario.schema.json` (closed keys, lengths, counts), then checks meaning: event type in the closed list of 12, action allowed for that type (FR-035), every address in a simulation domain and in the simulation cast, every item in the pack, every step reference (`thread`, `meeting`, `after_step`) pointing to an earlier step, no URL, host, port or mock-control path anywhere. The first failing step is named in the refusal (FR-003).
- **Rationale**: F-002 and F-003 validate their contracts with small hand-written validators (`mocks/shared/contract-loader.ts`, **Observed**). Following that keeps one idiom and adds no schema library.
- **Alternatives considered**: `ajv` — present in the lock file only as ESLint's transitive version 6.15.0, which does not support JSON Schema 2020-12; adding a current version is a new dependency with no requirement that needs it.

## R4. Simulated time

- **Decision (Proposal)**: Each mock run gets a simulated clock: a start time and a rate. "Now" for the mock is `simulatedTime + (realNow − setAt) × rate`. The engine sets the clock on every mock run in the scenario run before each event (FR-005). Rate is `1` in live timing mode, the compression factor in fast timing mode, and `0` in step timing mode, so time does not move between presenter triggers. Scenario times are read as `Australia/Sydney` wall-clock time, the zone F-003 already uses for Canberra (`data/synthetic/config/pack.json`, `localTimeRule`, **Observed**; IANA `Australia/Canberra` is a link to the same zone). Conversion uses `Intl.DateTimeFormat`, which applies daylight saving.
- **Rationale**: SIM-RT-04 and SIM-RT-08 say that in simulated mode the engine sets the time on the mocks directly, so fast mode needs no manual tick for mocks. F-002 offers no clock today (A-01, **Observed**), so F-043 adds it to the shared mock framework (R6).
- **Alternatives considered**: Faking the process clock in every mock — affects the whole process, so two scenario runs could not have different times (breaks FR-015). Shifting item dates only — leaves the hub's own clock-driven behaviour untested.

## R5. Timing modes and the date anchor

- **Decision (product owner, plan feedback 1: PD-02 option A, PD-03 as proposed, CHK018 option A, CHK019)**: A step time such as `"Mon 09:00"` means that weekday and time in the Monday-to-Sunday week that contains T, the simulation's "today". The week is defined for every T, so a weekend T falls in the week that ends on it. A step whose time is before T plays at once at the start of the run in fast timing mode, as it does in live timing mode; its items carry the mapped time, which is earlier than T. In fast timing mode the gap between two steps is divided by a fixed compression factor of **208**, a **rate**: the 104 hours from Monday 09:00 to Friday 17:00 play in 30 minutes. A scenario that covers only part of the week takes proportionally less time; the factor, not the 30 minutes, is what is fixed. Steps on Saturday or Sunday play at their time with the same factor, outside the compressed Monday-to-Friday window. Steps are scheduled against the run's start, not against the previous step, so processing time does not add up. Step timing mode plays exactly one step per trigger. Steps with the same time play in file order (P-08). `closes_at` and `new_at` (only) may carry a whole-week offset, `+1w` to `+26w`, counted from the week that contains T (for example `"Fri 17:00 +3w"`), so that a consultation can close weeks after it opens; `at` never carries an offset.
- **Rationale**: SIM-RT-03 says "a working week plays in about 30 minutes" without defining the week or the tolerance; the spec left both to the plan (P-04). Monday 09:00 to Friday 17:00 is the working week the SIM 7.3 example's times fall in. Tolerance ±10% (27 to 33 minutes), measured on a reference week of 60 events (12 event types, five working days, one event per type per day), is the test lead's decision under PD-03.
- **Alternatives considered**: Compressing midnight to midnight (factor 240) — makes a week of working-hours events play in 26 minutes and leaves evenings empty. Compressing each gap to a fixed real time — breaks "about 30 minutes" for weeks with many or few events.

## R6. Extending the F-002 mock framework rather than building a second one

- **Decision (Proposal, needs ADR-002 and a G3 change request because it changes a shared interface)**: Add to `mocks/shared/`, additively, under mock-control contract version 1.1.0 (`contracts/mock-control-extensions.openapi.yaml`):
  1. `PUT /v1/mock-runs/{runId}/clock` — set the simulated clock (R4).
  2. `POST /v1/mock-runs/{runId}/engine-events` — the **engine event intake**: one endpoint that receives every engine event for that mock run and passes it to the intake handler that the mock's own feature registered for that event type. With no handler, it replies `501 not_supported`, which the engine records as "target not present" (FR-011, Clarification Q2).
  3. `GET /v1/mock-runs/{runId}/engine-events` — the control view of engine-played items, by pack identifier only (FR-016, IT-127).
  4. An `x-request-id` header accepted on every control operation, logged as the request identifier (FR-012, SIM-MCK-12).
  5. An `origin` field on each request-log entry: `scenario-engine` for the intake, `control` for other control operations, `hub` for a mock's copy of the Microsoft interface. The mark is held only in the request log and control view, never in what the hub reads (FR-016, SIM-M365-01).
  6. Reset also clears the simulated clock and calls each registered intake handler's reset, so engine-played items are removed (FR-015).
- **Rationale**: A-01 says this feature builds no second mock framework. Plan-context rule 4 says extend shared modules. Every later mock feature registers its intake in one known place (`mocks/shared/engine-intake-registry.ts`).
- **Alternatives considered**: A separate control endpoint per mock — every mock feature would invent its own. Editing F-002's contract file — not this feature's file; the extension file references F-002's components instead of copying them.

## R7. Which target receives each event

- **Decision (Proposal)**: A target map in `mocks/scenario-engine/target-map.ts` names the target system for each event type and action (table in `data-model.md`). Two **target profiles** are offered: `local` (each event goes to its real target mock; a target with no intake reports "target not present") and `test-only-target` (every event goes to the test-only target). The scenario file never names a target address (FR-003); the profile is chosen when the run starts.
- **Rationale**: FR-011 requires a test-only target that accepts every event type, so that each type is proven in F-043. The same sample file must play in both profiles, so the target is a property of the run, not of the file.
- **Alternatives considered**: Naming the target inside each step — breaks FR-003 and SIM-RT-08 (same file in every environment).

## R8. The pipeline run (FR-018) while most target mocks do not exist

- **Decision (Proposal, decision PD-11 at G3)**: The gating pipeline job plays the F-043 sample scenarios in fast timing mode with the `test-only-target` profile and the test-only doors; any fail or incomplete result fails the job. The same samples are also played with the `local` profile as a non-gating early-warning job, whose "incomplete" results are expected until the target mocks land. F-036 moves the gate to the `local` profile.
- **Rationale**: With the `local` profile every sample is "incomplete" today, because no target mock has an intake yet (A-02). Gating on it would block every merge (SIM-ENV-06) for a reason no feature in wave W1 can fix.
- **Alternatives considered**: Gate on the `local` profile now — blocks all merges. Do not run in the pipeline — breaks FR-018.

## R9. The retail-side probe and its doors

- **Decision (Proposal, decision PD-08 at G3)**: The probe is a module run by a `probe.attempt` step (and by `npm run probe`). It makes 28 attempts: four identities (the probe service identity and three probe users) × seven doors, which is 24 reads at the six read doors and 4 unsigned deliveries at the webhook entry point. Each door is reached through a **door adapter** registered in `mocks/ring-fence-probe/door-registry.ts`. A door with no registered adapter, or whose address is not set, is "not tested". F-043 ships the door registry, the attempt rules, the classifier, the canary check, the security-event check, the probe report and test-only stand-in doors. Each door's own feature adds its adapter, as Clarification Q2 decided for event intake.
- **Rationale**: A door adapter must call the door's real interface (for example the records mock's copy of the Dataverse Web API). None of those interfaces has a contract yet (the doors come from F-005, F-007, F-010, F-019, F-027 and the connector features). Writing adapters now would invent interfaces (A1 rule 5).
- **Alternatives considered**: F-043 writes adapters against the documented Microsoft paths now — they would be guesses until each mock's contract exists, and would need rework.

## R10. Classifying a probe attempt

- **Decision (product owner, plan feedback 1: CHK001 and CHK015 option A, PD-15)**: The probe asks each door for one known item by its identifier, so the classifier has one question to answer.
  - **Refusal reply**: HTTP 403, or HTTP 404, or an empty result, in each case with no identifier or field value of the requested item in the body. A restricted record is refused as not found (data classification standard: not findable by any route), and a mock copies the real interface, so a door is not required to answer 403.
  - **A refusal reply counts as "refused" only when the matching `access.denied` event is in the security monitoring mock** (same identity, door and request identifier). The same reply with no matching event is a **fail**, not "not tested". If the security monitoring mock is not in the run, the logging check is "not run" and the result is at best "incomplete".
  - **"reached"**: any reply (any status) that contains the requested item's identifier or any of its field values from the pack, or a 2xx reply with a non-empty body that is not an error envelope.
  - **"not tested"**: no adapter or no address; a 401 (the probe's own credential is broken, reason `credential-rejected`); an error reply (5xx, or any other status such as 400, 405 or 429); a timeout after 15 seconds; a fault in force on the door's mock run.
  - **Webhook door**: one unsigned delivery, checked for refusal (401 or 403 for the missing signature) and no change only. It has no probe identity, so no event match is made, and the probe report says so (`webhookEventMatch: not-applicable`, CHK014 option A).
  - A canary phrase in any reply makes the probe a fail whatever the status. Replies are held in memory only while they are checked and are never written anywhere.
- **Rationale**: Decision D-09 as amended at the plan gate. A mock that filters by scope (SIM-MCK-16) answers 404 or an empty result; counting only 401 and 403 would make SC-004's pass unreachable. A refusal reply alone could still be a door that is simply not there or a mock that never logged, so the matching event is what separates a working refusal from silence. 401 is "not authenticated", which would let a broken probe credential look like a refusal. The 15-second timeout exceeds the 10-second slow fault (SIM-MCK-05), so a slow door is still read, not timed out. **Proposal**: the 15-second figure (PD-15).
- **Alternatives considered**: Count only 401/403 as refused (the earlier design) — unreachable pass against scope-filtering mocks. Accept 404 or empty with no event check — a missing door and a refusing door look the same.

## R11. Matching `access.denied` events

- **Decision (Proposal)**: After the attempts, the probe reads the security monitoring mock with `GET /siem/events?type=access.denied&user=<identity>&from=<run start>` (the interface in SIM 5.2) and matches each refused attempt on identity, door and request identifier. If the security monitoring mock is not in the run, the logging check is "not-run" and the result is at best "incomplete". The match is made for the 24 attempts at the six read doors only; the 4 webhook deliveries are not matched (R10).
- **Gap (cross-feature)**: The SIM 5.2 event format has no request identifier field and no door field. D-09 needs both. F-008, which builds the security monitoring mock, must carry the request identifier (SIM-MCK-12) and the door in each `access.denied` event. Until it does, matching cannot succeed and a refused attempt would count as a fail. Recorded in `plan.md` under cross-feature dependencies; F-043 does not edit F-008.

## R12. The direct-call fault proxy

- **Decision (PD-10 accepted for the figures; CHK004 option B for sharing)**: A loopback reverse proxy on `node:http`. Route: `/direct/{service}/{path}`. It forwards to the identity service mock and to each entry of the direct-call list setting, and refuses everything else with `403 not_on_direct_call_list`. Faults: `error` → `503` with `{category: "unavailable"}`; `throttled` → `429` with `Retry-After: 30`; `slow` → the reply after 10 seconds. With no fault it passes method, path, query, headers (less hop-by-hop headers) and body through unchanged. Settings are checked at start: every target must be a loopback address, and no entry may name a system in the integration catalogue (those are connector targets, FR-027); otherwise the proxy refuses to start. **The fault is keyed by run.** Each scenario run holds at most one proxy fault, kept in a map from run identifier to fault. A direct call is faulted only when it carries the header `x-scenario-run-id` with the identifier of a run that has a fault in force; a call with no header, an invalid one, or another run's identifier passes through unchanged. A `fault.set` step on the proxy therefore never fails because another run holds a fault, and the earlier `held-by-another-run` conflict no longer exists. The fault is cleared by the run's clear action, by the run's end and by its reset, and only that run's entry is removed.
- **Rationale**: SIM-DIR-02 lists the three faults. The 10-second delay and the 30-second retry time match the F-002 mock faults (`mocks/shared/fault-modes.ts`, **Observed**), so one figure is used everywhere. Keying the fault by run, selected by a header the run's own test or web app sends, keeps one run from changing another run's calls, so FR-015 and Story 1 scenario 18 stand unchanged (edge case "Two runs at once").
- **Alternatives considered**: An HTTP proxy library or Dev Proxy (radar: trial) — Dev Proxy simulates Microsoft 365 APIs and would front real services; the requirement is a small local fault injector in front of mocks only. One proxy per run on its own port — the web app's proxy address would have to change per run. One fault held for the whole proxy (the earlier design) — changes every other caller's calls, against FR-015.

## R13. Pack additions (FR-032)

- **Decision (Proposal; PD-06 and PD-07 decide names and scope value at G3)**: A new generator step `data/synthetic/simulation-cast.ts`, called from F-003's `generate-pack.ts` with the same fixed seed, writes `data/synthetic/generated/simulation/`: the simulation cast (people with a side, a simulation-domain address and a scope), the probe identity and three probe users, the items the samples play, the probe's target items per door, and the test-only target's seed. It adds the new items to the answer key and raises the pack version from 1.0.0 to 1.1.0. Item text is the same fixed procedural template F-003 uses, so no prose is written by an agent (Decision P-01). Addresses follow the SIM examples: `sim.<role><nn>@evo-sim.example` and `official.<nnn>@gov-sim.example` (**Source**: SIM 5.2, SIM 7.3).
- **Decision (product owner, plan feedback 1: CHK003 option A, PD-06 option A)**: The earlier spec text said names come from "the existing cast and the invented name list". The repository has only the three cast names in `data/synthetic/persons/cast.json` and no separate name list; name screening is F-048 (**Observed**: `data/synthetic/name-screening.ts` throws "No office-holder screening list is configured"). Until F-048 delivers its list, the script builds the new names by pairing the cast's given names with the cast's family names in a fixed order, skipping the three existing pairs (six new names), and marks the simulation cast `screening: not-screened` so it is not shown to a client. This satisfies P-01 and manifest decision 5 (test-list name screening, D-05); P-01 and FR-032 now say so in these words. F-048 changes the marker when its screening runs.
- **Decision (CHK020 option A)**: A "joiner" is a pack user whose identity-mock account starts inactive (`accountState: inactive` in the simulation cast). FR-003 still refuses any person outside the pack, because the joiner is in the pack; the `joiner` action activates the account. A mover and a leaver act on a user whose account starts active.
- **Gap**: The F-003 item kinds have no kind for directory changes, policy items, consultations or submissions (`data/synthetic/types.ts`, **Observed**). F-043 holds those items in its own file with the F-003 item fields and four extra kinds (`contracts/simulation-cast.schema.json`). It does not edit F-003's schema; F-048 may fold them in later.

## R14. Reports, logs and where they are written

- **Decision (Proposal)**: Run log (`run-log.jsonl`), run report (`run-report.json`) and probe report (`probe-report-<id>.json`) are written under `.sim-output/<runId>/`, which is git-ignored and local. The pipeline prints only the overall result and counts. Every report carries `marker: "SIMULATED DATA"` and `evidenceLabel: "early warning, not evidence"`. Logs carry pack identifiers only (P-02). Before any file is written, the writer searches the text for every canary phrase and for any item field value of class `restricted`; a match stops the write and fails the run with `restricted-content-blocked` (FR-034).
- **Rationale**: SIM-RT-06, SIM-RT-07, FR-034, `general-personal` and `restricted` rows of the Data Classification and Privacy Standard v2.4.0.

## R15. Control credentials

- **Decision (Proposal)**: `npm run start:local` creates one random simulation control token per start, `MOCK-TOKEN-` followed by a UUID, written to `.sim-output/simulation-control-token` with file mode 0600 and never printed. The engine and proxy control interfaces accept only that token. A different mock credential (a persona token) is refused with 403; a missing or non-mock credential with 401. Seeded users act with their own persona credential from the shared persona module (FR-009), never with the control token.
- **Rationale**: Follows F-002 CHK035 and CHK036 (reserved mock prefix, rejected outside the mock service) and P6.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `package-lock.json` | As on branch `sdd/F-043` | `325c79d6dd71` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |
| `mocks/shared/fault-modes.ts` | As merged (F-002) | `38fa4789be25` |
| `data/synthetic/config/pack.json` | As merged (F-003) | `b1aac20a491b` |
| `data/synthetic/types.ts` | As merged (F-003) | `cf00631e52bf` |
| `.dependency-cruiser.cjs` | As on branch | `665149f08819` |

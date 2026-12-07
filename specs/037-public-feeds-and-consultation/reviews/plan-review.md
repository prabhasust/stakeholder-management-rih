# Independent review: plan gate

Blocking findings: 4

Pass: 1. Prompts followed: E02 and E03. Date: 2026-12-08.

**Spec changes since G2:** none. `check_gate.py --gate G2` passed (**Observed**).

**Verdict:** not ready. The connector design is mostly sound. The mock, scenario-engine and test design assumes behaviour that the F-002 and F-043 code does not have, and no change request covers the gap. The findings below come from reading that code; nothing was run.

## Blocking

- **B1. Only a run's own token reaches a mounted mock.** Places: `plan.md` "Access design", ADR-F037-02, rules PF-01, PF-08, PP-02 and PP-07, sequence S5. `handleBackendRoute` (`mocks/shared/mock-control-server.ts:201`) calls `isCredentialAccepted`, which accepts only `run.credential` (`mocks/shared/run-manager.ts:157-167`). Tokens from `issueCredential` or `issueFixedPersonaCredential` get 401 before any handler runs. As planned, the following cannot work:
  - a seeded hub user lodging by hand (FR-020, US3-5, T-LDG-02);
  - a `MOCK-TEST-PERSONA` token setting the feed mode or submission status (US1-4, US1-5, T-DIR-05, T-DIR-06, T-MCK-03);
  - the contracts' "403 for another persona of this run".

  Fix: either add a change request, with an ADR, so the router also accepts credentials issued on the run and tells the handler the persona; or give these mocks their own listener, as the records mock does with `findRunByCredential`. Say which, and what it changes for the F-008 mocks on the same router.

- **B2. The connector cannot read what the scenario engine plays.** Places: `plan.md` DEC-F037-12, ADR-F037-01, mock specifications "Scenario engine intake", sequence S6. The engine creates its own mock runs, one per system and acting user, under `MOCK-TEST-PERSONA` or the step user's persona (`mocks/scenario-engine/run-controller.ts:376-383`). State is per run. The connector reads the start command's service-persona run, so it never sees engine events. Pointed at the engine's run, its service token gets 401. This breaks FR-021, US1-6, US2-4, US3-6, T-ENG-01 to T-ENG-03 and the showcase step 14 moment.
  Fix: design how engine-played items reach a run the connector can read. Options are state shared by system across runs, or a way for the connector's identity to hold a credential on the engine's run. Add the change request it needs, and keep F-043 FR-015 run isolation in view.

- **B3. The three sample scenarios would be refused by the planned intake rules.**
  - **Lodging.** The portal intake requires "a seeded hub user" (portal mock specification, S5). A scenario `user` must be a simulation-cast person (`scenario-validator.ts:91-93`). `sim.engager01` is such a person, with a `MOCK-PERSON-…` persona that `findSeededUser` does not know. `findFixedPersona` does know it, so PP-02 would also treat it as a fixed persona and refuse it.
  - **Directory.** The sample's `official.004@gov-sim.example` is a simulation-cast person and is not in the pack. "Unknown person is refused" would reject it, including the departure step, which has no item. The plan also does not say which person wins when the step's `person` and the item's person differ.
  - **Wrong observation.** `research.md` R-11 says `PACK-ITEM-020` to `024` do not exist. They are in `data/synthetic/generated/simulation/simulation-cast.json`, which the engine loads alongside the pack. Only `pack.json` was searched.
  - **Existing tests break.** `tests/integration/government-side.test.ts` asserts `PACK-ITEM-023` and `PACK-ITEM-024` (lines 61 and 67), and "target-not-present" for the local lodge step (lines 70-74). CR-F037-03 does not list this file.

  Fix: define which people the intakes accept (simulation cast, or a mapping to seeded users and directory entries) without weakening the refusal of the hub identity. Correct R-11. Add the affected F-043 tests to CR-F037-03.

- **B4. F-002's request log and status view cannot give the evidence the plan relies on.** Places: both mock specifications "Status view and request log", ADR-F037-01 "apply without new code", threats I-01 and R-01.
  - The log holds only request id, field names, data classes, outcome, run id and origin (`mocks/shared/request-log.ts:19-26`). It has no persona, path, values or reply status.
  - Origin is only `scenario-engine`, `control` or `hub`. The planned `seeded_user`, `scenario_engine` and `refused` do not exist.
  - It keeps the latest 100 entries across all runs. So "every request" (FR-022, US4-9) and "every write in a full run" (T-LDG-03, SC-003, IT-127) can pass because entries were dropped.
  - The status view has no seed, counts or feed mode (`mocks/shared/status.ts`).
  - T-DCF-01 passes vacuously if a mock logs only the field names it expects (SIM-MCK-10 says every field received).

  Fix: either specify a per-run log and status view owned by each new mock (as the privileged access mock does with `received-fields`), or add a change request to F-002. State that every received parameter, header and body field name is recorded, including undeclared ones.

## Worth fixing

- **Fault modes need mock code.** The router applies no faults. The shared helper sends `Retry-After: 30`, a 502 for bad data and a doubled body, none of which match the contracts. Say the new mocks implement the contract behaviour themselves.
- **Fault fixtures.** `FAULT-SYS-013-DUPLICATE` has `duplicateOf: null`, so it does not "name which" item repeats, as the feeds contract says. The malformed payload is an unfinished JSON string. Say how it is placed in a reply that still parses.
- **Request id.** The contracts allow `^[A-Za-z0-9-]{8,64}$`, but `resolveRequestIdentifier` replaces anything that is not a UUID v4. Require UUID v4.
- **Retry values (research R-08).**
  - `calculateRetryDelay(500, 1)` gives 1,000 ms, not the stated first wait of 500 ms.
  - The whole-call budget that `retryConnectorCall` requires, and that the ports contract and threat D-01 refer to, has no value.
  - Say how the 30,000 ms `Retry-After` cap is applied, since the shared helper has no such option.
- **Paging can stall (ADR-F037-03).** With 200 or more items at one instant, the next inclusive read returns only items already seen, with `hasMore: true`, and never advances. The "more than 200" rule does not detect this from a 200-item page. A page where every item is rejected stalls the same way. Define a no-progress failure.
- **Loopback address rule.** `^(https://|http://127\.0\.0\.1:)` also matches `http://127.0.0.1:80@other.example/`, which would send the service token in plain HTTP off the machine. Require `settings.ts` to parse the URL, check the host and refuse user info, and add that case to T-SRC-01.
- **Location rule.** "Starts with Australia" accepts "Australia and Singapore". `filterDataClassFields` also needs the exact value `Australia`. Use an exact value, with any description in a separate field.
- **Threat D-P1 control does not exist.** The seed schema leaves `realInterfaceForm` and `mockSeedForm` as open objects, so T-SEED-01 cannot refuse an extra personal field. Give each kind a closed schema.
- **Receipt id in logs.** The portal mock specification logs the path "as the feeds mock", and the path contains the receipt id. DEC-F037-16 says it is never written to a log line. Say the mock log redacts it, or that the rule covers hub-side logs only.
- **G2 note is misquoted.** `G2.yaml` says OI-02 and OI-04 are answered "before the plan relies on them; until then the most restrictive reading applies". It does not say "before G4" (DEC-F037-16, `replanning-items.md`, RF-F037-02). State the real condition, so the approver knows the date is a new proposal.
- **Connector telemetry.** CF-11 asks for duration and retry count per call. The diagnostic fields listed in CON-15 §5 omit both.
- **ADR rule.** CR-F037-05 is a schema change with no ADR, which `AGENTS.md` requires.
- **Small errors.**
  - ADR-F037-01 and architecture §15.2 name `startLocalEnvironment`; the function is `startSimulationEnvironment`.
  - Architecture §15 cites CR-F037-01 to 04 and omits 05.
  - D14 says the status view is guarded by the control credential; it accepts the run's own credential.

## Proposals the approver confirms by approving

The spec has no assumed default left. These are the plan's own proposals that set behaviour or values.

| Item | Default |
|---|---|
| DEC-F037-04 | Directory feed of change records; every government person has a `new_arrival` |
| DEC-F037-05 | Two feed modes set by test control; a person may be added to the Local cast |
| DEC-F037-06 | B4 at −243 and +21 days; policy items at −60 and −20 |
| DEC-F037-07 | Lodging rules, `RCPT-` format, statuses received, under review, closed |
| DEC-F037-08 | Limits: 5 s per try, 2 retries, breaker after 3 for 30 s, page 200, 1 MiB |
| DEC-F037-16 | Receipt id is sent to its own portal and never logged (OI-04 open) |
| DEC-F037-17 | Responsible person is the first Network data steward |

## Checked and found sound

- No new package, BFF route, screen, Graph scope, store or charge is planned. Run cost is stated as zero with its reason, and rollback is stated.
- CON-16 has no write operation, and neither port takes a token from the caller. Live is refused, and `sandbox` is refused because none exists.
- The caller-held read position with boundary identifiers suits a time-only source in the normal case.
- Change kinds, submission statuses and feed modes are spelled the same in the data model and the contracts.
- The Constitution Check covers P1 to P20, and marks conditions and the unrun contract parse as not passed.
- Architecture §15 has context, boundaries and sequences with failure paths. Its S5 and S6 depend on B1 to B3.
- The G3 pack hashes spot-checked (plan, research, data model, test strategy, threat model, contracts, mock specifications, architecture) match the files.
- The records seed holds verified government people dated within 7 days of T, so the contradiction case can be built.

**Not checked:** the OpenAPI files were not parsed or linted; gate-control ids were not compared with the gate catalogue; the residency and Graph-scope scripts were not re-run.

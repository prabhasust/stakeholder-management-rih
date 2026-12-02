# F-043 Test Strategy (D07)

## Approach

- **Test first** (P10): each behaviour gets a failing test before its code. Tests assert what a caller observes: an HTTP status and body, a refusal rule and step, a log line, a report field, an exit code.
- **Synthetic data only**: the F-003 pack plus the F-043 simulation cast. No real address, name or token.
- **Simulated mode only**: tests run against mocks, the test-only target, test-only doors and a test-only direct-call stand-in on loopback. Results are early warning (NFR-INT-11).
- **Time**: timing logic takes an injected clock so fast and live timing modes are tested without waiting; one opt-in run measures a real reference week (NV-01).
- **Contracts**: every response is checked by a structural validator that refuses undeclared properties, following `mocks/shared/contract-loader.ts`.
- All tests run under `npm test` (Vitest 4.0.15) except the reference week (`npm run scenario:reference-week`).

## Levels and files

| Level | Folder | What it covers |
|---|---|---|
| Unit | `tests/unit/` | Validator, time mapping, timing, event catalogue, result rules, classifier, canary check, cast generator |
| Contract | `tests/contract/` | Every operation in the four OpenAPI and two JSON Schema contracts: shapes, limits, 401/403/429 and error bodies |
| Integration | `tests/integration/` | Engine with mock-control and the test-only target; probe with test-only doors; proxy with stand-ins; start command; samples |
| Security | `tests/security/` | Environment refusal, loopback only, tokens, path traversal, restricted content, proxy list and log |

## Test catalogue

| Test ID | Level | Asserts (observable) | Requirements |
|---|---|---|---|
| T-UNIT-EVT | Unit | Each of the 12 event types and each FR-035 action is accepted; the target for each per profile matches the data-model table | FR-001, FR-035 |
| T-CON-SCN | Contract | Every sample parses and matches `scenario.schema.json`; an undeclared key is refused | FR-002 |
| T-UNIT-VAL | Unit | One refused file per `RefusalRule`; the refusal names the first failing step and field; message holds no address or content; `mail.reply` and `fault.clear` refused; reply and clear actions accepted; non-government sender of a government event refused | FR-003, FR-022, FR-035 |
| T-UNIT-TIM | Unit | Fast: offsets ÷ 208; live: real clock, past steps at once; step: nothing plays without a trigger, one step per trigger; file timing mode used unless the starter chooses another, and the report names the one used | FR-004 |
| T-INT-STEP | Integration | `POST …/trigger` plays exactly one step; `409` outside step timing mode | FR-004 |
| T-UNIT-TIME | Unit | `"Mon 09:00"` maps to the Monday of T's Monday-to-Sunday week at 09:00 `Australia/Sydney`, with the right offset in a week that crosses a daylight-saving change, for a T on a Wednesday, a Saturday and a Sunday; a step before T plays at once in fast timing mode; `"Fri 17:00 +3w"` on `closes_at` maps to the Friday three weeks on; the same on `at` is refused; a `closes_at` not later than its step is refused (`invalid-time`); a Saturday step plays at its time outside the compressed window | FR-005 |
| T-INT-TARGET-REPLY | Integration | A target that replies with a refusal gives `target-refused` and run `fail`; one that replies with an error or times out gives `target-error` and run `incomplete`; a `tick` for a job no target registered gives `target-not-present` at play time (the file is accepted when read) | FR-006, FR-011 |
| T-INT-EDGE | Integration | A file edited during a run does not change the run; a step that would set a mock's time backwards is `target-error` with reason `time-backwards`; a reply arriving after abandon is discarded and the step stays `not-played`; a second engine on the same port refuses to start naming the port | Edge cases (CHK031) |
| T-CON-LIMITS-FILE | Contract | A file over 64 KB, over 500 steps or over 200 expectations is refused before any event plays; control calls with no or a non-mock credential get 401, another mock credential 403, the 101st call in a minute 429 with `Retry-After`, an over-limit body 400 or 413 | NFR-007 |
| T-SEC-PIPELINE-OUT | Security | Console and pipeline output of a run contains the overall result, report path and pack identifiers only: no address, name or item value | FR-034 (CHK033) |
| T-CON-CLK | Contract | Clock set before each event on every mock run; mock "now" follows rate 208, 1 and 0; reset clears it | FR-005 |
| T-INT-TOT | Integration | The test-only target records type, details and simulated time for each of the 12 sample scenarios, and each reports `pass` | FR-006, FR-008, FR-009, SC-001 |
| T-INT-FAULT | Integration | `fault.set` sets each of the five F-002 faults on a mock run and each proxy fault; `clear` and the end of the run clear them; intake still works while a mock is `down` | FR-007 |
| T-INT-USER | Integration | Every `user.action` reaches its route with the named user's persona credential, never the engine's | FR-009 |
| T-UNIT-CONTENT | Unit | The item content sent equals the pack's `realInterfaceForm`, with its simulated-data footer and restricted marking unchanged; an unknown item is refused at validation | FR-010 |
| T-INT-TNP | Integration | In the `local` profile an event whose target has no intake gets `target-not-present`; the run is `incomplete`; nothing is skipped | FR-011, FR-021 |
| T-INT-LOG | Integration | Each run-log entry has the fields of `RunLogEntry`; its request identifier appears in the target's request log; no `@`, cast name or item value | FR-012 |
| T-UNIT-RES | Unit | Result rule: fail outranks incomplete; `not-checked` prevents pass; `within_minutes` measured in simulated time from the reference step | FR-013 |
| T-CON-RPT | Contract | Run report matches `RunReport`; names scenario, both modes and pack version; carries marker and evidence label | FR-013 |
| T-INT-REPEAT | Integration | Same scenario twice in fast and twice in step timing mode gives the same order and results; same-time steps in file order | FR-014, SC-003 |
| T-INT-RESET | Integration | Reset returns every mock run to seed state, clock cleared, faults `none`, control view empty | FR-015 |
| T-INT-TWO-RUNS | Integration | Two runs at once: faults, clocks and items of one never appear in the other; a proxy fault set by run A faults only calls carrying A's `x-scenario-run-id`; calls with run B's header or none pass through unchanged, and B's own `fault.set` on the proxy is accepted while A's fault is in force (TM-15) | FR-015 |
| T-CON-ORIGIN | Contract | Control view shows origin `scenario-engine`; the Microsoft-copy read shows no engine mark | FR-016 |
| T-SEC-ENV | Security | `sandbox` and `live` environment modes refused with 422 in every timing mode; `simulated` + `live` timing accepted; no outbound non-loopback connection | FR-017 |
| T-INT-CLI-EXIT | Integration | `npm run scenario:samples` exits 1 on any `fail` or `incomplete` and 0 when all pass | FR-018 |
| T-UNIT-GOV | Unit | Government events played as `gov-sim.example` officials; a reply joins its thread; accept, decline and reschedule refer to the meeting; `host_side` recorded | FR-019, FR-020 |
| T-UNIT-CLS | Unit | The classification table in `data-model.md` and threat TM-07: 403, 404 and an empty result with no item content are `refused`; 401, errors, timeouts and faults are `not-tested`; item content is `reached`; the webhook door is `refused` on 401 or 403 with no event match | FR-023 |
| T-INT-PROBE | Integration | 28 attempts (4 identities × 7 doors: 24 reads and 4 unsigned webhook deliveries), each asking for the one fixed item per door outside the retail-facing scope; doors without an adapter `not-tested`; result `incomplete` with no doors; `pass` with all test-only doors refusing (one door answering 403, one 404, one an empty result) and matching `access.denied` for the 24 reads; the same refusals with no event give `fail`; the report holds `webhookEventMatch: not-applicable`; a rejected probe credential gives `credential-rejected` and `incomplete`; an empty or unreadable canary list gives the named `canaryCheckReason` | FR-023, FR-024, SC-004 |
| T-UNIT-PRB-RULE | Unit | Probe result rule for every combination of reached, canary seen, unmatched refusal, not-tested, canary check not-run, logging check not-run | FR-024 |
| T-SEC-CANARY | Security | Threat TM-06 and PT-05 criteria | FR-024, FR-034, SC-004 |
| T-CON-PRB | Contract | Probe report matches `ProbeReport`; run report holds only result and ID | FR-025 |
| T-INT-PROXY | Integration | No fault: reply unchanged (status, headers less hop-by-hop, body); `error` → 503; `throttled` → 429 with `Retry-After: 30`; `slow` → reply after ≥ 10 s (fake timer) | FR-026, SC-005 |
| T-SEC-PROXY-LIST | Security | Threat TM-04 criteria; a listed service is forwarded; a catalogue system in the list stops the proxy starting | FR-027, SC-005 |
| T-SEC-PROXY-LOG | Security | Threat TM-13 criteria | FR-028 |
| T-SEC-PROXY-START | Security | Non-loopback target in settings → proxy refuses to start with a reason | FR-029 |
| T-INT-START | Integration | `npm run start:local` reports each part ready and the elapsed seconds, offline | FR-030, SC-006 |
| T-INT-START-FAIL | Integration | A part that fails to start makes the command exit 1 and print `result=failure`, never ready | FR-030 |
| T-SEC-SYN | Security | Threat PT-01 criteria; settings hold no credential | FR-031 |
| T-UNIT-CAST | Unit | Simulation cast matches the minimum-cast table in `data-model.md`; rebuilding gives byte-identical output; every played and probe item is in the answer key; names follow PD-06 | FR-032 |
| T-INT-SAMPLES | Integration | `tests/scenarios/samples/` holds at least one scenario per event type, one probe and one proxy scenario; each reports `pass` in the `test-only-target` profile | FR-033, SC-001 |
| T-SEC-RESTRICTED | Security | Threat TM-06 criteria for `restricted` values | FR-034 |
| T-INT-ALL-FILES | Integration | Every file under `tests/scenarios/` passes validation | SC-007 |
| T-SEC-YAML, T-SEC-TOKEN, T-SEC-PROBE-RO, T-SEC-CRED, T-CON-LIMITS, T-SEC-PATH | Security / contract | Threats TM-01, TM-03, TM-08, TM-09, TM-11, TM-12 criteria | FR-003, FR-017, FR-023, NFR-006 |

## Manual checks

| Check | When | Who | Pass / fail |
|---|---|---|---|
| SC-008 readability | G5 | A business analyst who did not write the samples | Pass: for three samples chosen at random they state all six of steps, times, events, people, expected results and trace IDs correctly from the file alone, for every one of the three files. Fail: any of the six wrong or missing for any file (CHK040 option A) |

## Not tested here (and where it is)

- Each target mock's own intake behaviour: the target's feature (Q2).
- Web-app direct-call tests IT-44, IT-45, IT-46 and SIM-DIR-05: F-010 and the feature adding each direct call (P-06).
- Sandbox runs: a person, at F-036 (O3).
- A person lodging a submission by hand at the portal: F-037, which builds the portal (CHK026).
- That a permitted read at a door still works (CHK017 option B): each door feature's own tests.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |

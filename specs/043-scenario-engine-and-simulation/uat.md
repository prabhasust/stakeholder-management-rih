<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/043-scenario-engine-and-simulation/uat.md`

Drafted by the agent from the acceptance criteria. People run these and record the results. Only the business owner signs. All data is the synthetic pack (version 1.1.0); every run is environment mode `simulated` and its result is early warning, not evidence (NFR-005).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-043-01 | SC-008, FR-002 | Business analyst who did not write the samples | Read `tests/scenarios/samples/calendar-invite.yaml`, `pam-request.yaml` and `policy-publish.yaml`. For each file, state the steps, times, events, people, expected results and trace IDs from the file alone | All six items right for all three files (CHK040 option A). Record one row per file in `implementation-notes.md` "SC-008 result" | Sample files |
| UAT-043-02 | Story 1, SC-001, FR-018 | Test lead | Run `npm run scenario:samples -- --profile test-only-target` | 14 of 14 `pass`; exit code 0; console shows result, report path and pack identifiers only | Samples; pack 1.1.0 |
| UAT-043-03 | Story 1 sc. 2, FR-003, SC-007 | Test lead | Run one scenario from `tests/fixtures/f043/invalid-scenarios/` | Refused before any event plays; message names the first failing step and field; no address or content | Invalid-scenario fixtures |
| UAT-043-04 | Story 1 sc. 15 to 16, FR-017 | Test lead | Run `npm run scenario -- --environment sandbox` | Exit non-zero; `environment_mode_refused`; no mock run created | none |
| UAT-043-05 | Story 1 sc. 5, FR-004 | Test lead | Run one sample with `--timing step`; press Enter per step | One step plays per Enter; report names timing mode `step` | `samples/tick` |
| UAT-043-06 | Story 2, SC-004, FR-024 | Test lead | Run `npm run probe -- --profile test-only-target`, then `--profile local` | `pass` against test-only doors; `incomplete` with no doors; report lists 28 attempts and names canaries by identifier only | Probe cast; test canaries |
| UAT-043-07 | Story 4, SC-005, FR-026 to FR-027 | Test lead | Send calls through the proxy to a stand-in with no fault, then `error`, `throttled`, `slow`; then call an unlisted service | Unchanged reply with no fault; 503; 429 with `Retry-After: 30`; 10-second delay; unlisted service gets 403 | Loopback stand-ins |
| UAT-043-08 | Story 5, SC-006, FR-030 | Developer | Start `npm run start:local` with the network off | One `part=… result=ready` line per part, then `elapsed-seconds`; exit 0; a part with its port in use prints `failure` and the command exits 1 | none |
| UAT-043-09 | FR-034, NFR-006 | Security lead | Search `.sim-output/` and captured output for every test canary phrase and for a restricted letter's text | Nothing found | Test canaries; restricted letter |
| UAT-043-10 | Story 1 sc. 14, SC-003, NFR-004 | Test lead | Play `samples/mail-send` twice in fast and twice in step timing mode | Same event order and results each time | `samples/mail-send` |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-043-01 | | | simulated | not run | | |
| UAT-043-02 | | | simulated | not run | | |
| UAT-043-03 | | | simulated | not run | | |
| UAT-043-04 | | | simulated | not run | | |
| UAT-043-05 | | | simulated | not run | | |
| UAT-043-06 | | | simulated | not run | | |
| UAT-043-07 | | | simulated | not run | | |
| UAT-043-08 | | | simulated | not run | | |
| UAT-043-09 | | | simulated | not run | | |
| UAT-043-10 | | | simulated | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

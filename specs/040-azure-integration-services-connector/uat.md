# User acceptance record — `specs/040-azure-integration-services-connector/uat.md`

**Needs input.** Drafted by the converge agent (B09) from the spec's acceptance scenarios. People run them and record the results. Only the business owner signs.

F-040 has no screen. Each scenario is run from a terminal in this checkout, in **simulated** mode, with no tenant and no internet. A simulated pass is never evidence of the real service (NFR-INT-11). The sandbox run is separate: `sandbox-handoff.md`.

## Scenarios

Where the steps say "run `<file>`", the command is `npm test -- <file>`. Test files are under `tests/`.

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-040-01 | US4/AC1, AC15; FR-022 | Developer | Run `npm run start:local`; open `https://127.0.0.1:3448/_srih/description` | `messaging-mock` is ready within five minutes; the description is marked simulated and lists its rules and what it leaves out | `sys-020.json` |
| UAT-040-02 | US1/AC1 to AC3; FR-003 | Developer | Run `integration/con-22-publish-receive.test.ts` | Each message is received once from the queue and from the subscription; a settled message does not come back | the 18 seeded messages |
| UAT-040-03 | US1/AC4; US5/AC2 | Tester | Run `integration/con-22-duplicates.test.ts` | The second copy is reported as a duplicate and the message is given once | duplicate fixture |
| UAT-040-04 | US2/AC1, AC2; FR-004 | Tester | Run `integration/con-22-held-aside.test.ts` | With the test-only class a malformed message is held aside as "malformed"; with no class nothing is sent and it is held as "too many deliveries" | malformed fixture; `MSG-0003` |
| UAT-040-05 | US2/AC3 to AC7; FR-005 | Tester | Run `integration/con-22-faults.test.ts` | Under each fault nothing is lost and nothing is claimed that did not happen | seeded messages |
| UAT-040-06 | US3/AC1 to AC4 | Tester | Run `integration/con-22-workflow.test.ts` | A listed workflow is accepted once with a run reference; unknown and unlisted names are refused | one hub-wide message |
| UAT-040-07 | US6/AC1, AC2; FR-007, FR-009 | Compliance owner | Run `security/con-22-refusals.test.ts` | With the catalogue as it stands every publish and workflow call is refused and the mock receives nothing; a ring-fenced or restricted record is refused | planted synthetic records |
| UAT-040-08 | US6/AC3, AC5, AC10; FR-010, FR-011 | Security lead | Run `unit/con-22-settings.test.ts` | Live is refused; sandbox is refused without an Australian region, approvals and a token source; plain HTTP is refused | settings only |
| UAT-040-09 | US4/AC3, AC7, AC8; FR-025 | Business owner | Open `data/synthetic/seeds/sys-020.json` | 18 messages and 2 fault fixtures, all hub-wide at General or Sensitive, with no title, free text, name or opinion | the seed |
| UAT-040-10 | US4/AC17; SC-011 | Tester | After T042: run `npm run generate`, `npm run reconcile` and `npm test` | Every seed records the new pack version and every mock starts. **Cannot be run yet: T042 and T043 are open** | all seeds |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|

## Sign-off

- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

Ready for review

# Analysis report — 039-dynamics-365-power-apps

Run 1, 2026-12-18. Prepared by the agent (role B07), read-only for spec, plan and tasks; not an independent review. Full report: `specs/039-dynamics-365-power-apps/analysis.md` (SHA-256 `adf1c865ecb6…`).

Critical Issues Count: 0

## Open findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH | `tasks.md` T001, T003, T036 | T001 stops if `npm test` fails on the base. The served-contracts guard fails on the three F-039 contract files, which are not listed yet (**Inferred** from the code; not run, because `node_modules` is absent). T003 expects that failure. So the run would stop at T001, or else stay red until T036 | Change T001 and T003 so they record the known failure instead of stopping. Or list the BFF contract earlier |
| M1 | MEDIUM | `spec.md` A-09, FR-013, Q9 | The spec still makes OI-01 a G3 entry condition. This was lifted by DEC-F039-F042-FAIL-CLOSED | Amend at the next spec revision |
| M2 | MEDIUM | `tasks.md` T021, T023 | No run-time test for "missing sensitivity is treated as the most restrictive level" in the mocks | Add one case |
| M3 | MEDIUM | `tasks.md` T031, T032 | No test for a token that expires mid-read (`not_signed_in`, no retry with another identity) | Add one case to T032 |
| M4 | MEDIUM | `tasks.md` T035 | No test for a user with zero Dynamics access (gets an empty result, not a revealing error) | Add one case to T-IT69-VIEW |
| M5 | MEDIUM | `tasks.md` T035 (T-RID-01) | The spec asks for the identifier in the web app's log. The test uses a web-app test client | Accept at G4 or record it in the test strategy |
| M6 | MEDIUM | T044 (T-FLT-11), CON-20 spec | `400 bad_request` is used where the spec says category `bad data` | State the mapping, or align the value |
| L1 | LOW | T049 | The probe token for the Dynamics doors is ambiguous | State the token per door |
| L2 | LOW | T060, T064 | Hand-off of the SIM §13 left-out lists to the SIM owner is missing | Add it to the hand-offs |
| L3 | LOW | T017, T031, T052, T053 | Tasks tag IDs the spec marks out | Read the tags as "confirms out" |
| L4 | LOW | `spec.md` Sources used | Stale catalogue hash and constitution version | Next spec revision |
| L5 | LOW | Regression-guard tasks | P10 reporting of mutation-only guards is not stated | Report them to E06/G5 |
| L6 | LOW | P5 | Contract lint not run (DEC-F039-17) | Tracked for G5 |

## Coverage

- FR-001 to FR-035 and SC-001 to SC-008 (43 requirements) each have tasks. Requirements without tasks: none. 64 tasks.
- `check_traceability.py --feature 039 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
- Seven of ten spec edge cases map to a test. The other three are M2, M3 and M4.

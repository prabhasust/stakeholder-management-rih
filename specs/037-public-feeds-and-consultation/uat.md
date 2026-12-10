<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/037-public-feeds-and-consultation/uat.md`

Drafted by the agent from the acceptance scenarios in `spec.md`. People run them and record the results. Only the business owner signs. Mode for every scenario: **simulated** (mocks, no tenant). The hub has no screen in this feature (P21 not applicable), so the persona is a developer or tester reading connector output. Test data is generated only (pack 2.19.0 seeds `sys-013`, `sys-023`).

**Scenarios 1 to 4 and 7 to 9 cannot be run until H1 is done** (two review records for the identity seed; see `implementation-notes.md`, "Failures left for a person"), because they need the whole system started.

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-037-01 | US4/AC1, FR-022 | Developer | Start all mocks with one command on a machine with no tenant and no internet | `public-feeds-mock` and `consultation-portal-mock` ready within 5 minutes, seeds loaded | `sys-013`, `sys-023` seeds |
| UAT-037-02 | US1/AC1, AC2, AC6 | Developer | Read directory changes of one organisation since a point in time with CON-15; play a `directory.change` step and read again | Every matching entry returned; role change, move, departure, acting and new arrangement all present; the step's change appears from its simulated time | Directory changes in pack 2.19.0 |
| UAT-037-03 | US1/AC3, US2/AC5 | Tester | After each read, compare hub records before and after | No hub record changed; CON-15 has no write operation | Same |
| UAT-037-04 | US1/AC4, AC5 | Tester | Switch the feeds mock to "person not in the hub", then "contradicts a recent record"; read | Entry for the person outside SYS-006 (`PERSON-001`) returned; title differs from the record as seeded | Same |
| UAT-037-05 | US2/AC1 to AC4 | Developer | Read policy items since a point in time; read open consultations at T; play a `policy.publish` step with a closing date | Only items after the point; only consultations closing after T; the T−8 months / T+21 days consultation present with its paper | Policy and consultation seeds |
| UAT-037-06 | US3/AC1, AC2, AC3 | Developer | Read a receipt with CON-16 by identifier, then by an unknown identifier; list CON-16 operations | Receipt and status returned; shared "not found" error; no lodge, change or withdraw operation | Submission seed |
| UAT-037-07 | US3/AC4 to AC7, FR-006, FR-007 | Tester | Lodge with the CON-16 service identity; lodge as a seeded user; run a full scenario and read the portal log | Service lodging refused (403) and logged; user lodging recorded with a new receipt; no lodging from the hub in the log | Same |
| UAT-037-08 | US4/AC7, FR-023 | Security tester | Call each mock with its service persona, a hub user, the retail probe identity, the other connector's persona, a control credential, another seed's token, a real-issuer-shaped token and no token | Persona reads items; hub user and other personas 403 with no item; the rest 401. Run `npm run probe` and confirm the four sub-doors | Mock identity seed |
| UAT-037-09 | US4/AC8, US6/AC1 to AC6 | Tester | Switch each mock to down, slow (10 s), throttled (429), bad data, duplicate; read with CON-15 and CON-16 | Waits for retry time; duplicate returned once and reported; bad item rejected, good kept; timed out and unavailable errors; no item lost or doubled | Fault fixtures |
| UAT-037-10 | US7/AC1 and following, FR-010 | Security tester | Ask a connector to read a source not on the approved list; set live mode; inspect outbound requests | Refused before any call; live refused; only public values sent | Settings only |
| UAT-037-11 | US5/AC1 to AC5 | Reviewer | Read answer-key entries for a change, a consultation and a fault; check that no mock, connector, service or web file loads the key | Each entry names its backends, reads and expected result; the key is loaded nowhere | `public-sources-answer-key` |
| UAT-037-12 | US4/AC15, FR-019 | Reviewer | Inspect `infra/` and folders | Neither mock in any deployment; mock and connector code in separate folders | Repository |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-037-01 to UAT-037-12 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

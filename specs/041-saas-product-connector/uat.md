# User acceptance record: SaaS Product Connector (F-041)

Drafted by the convergence agent (D09). **No scenario has been run by a person.** Run them in simulated mode with
synthetic data only. F-041 adds no screen, so each scenario is a call to the started system (`npm run start:local`);
a developer may drive the calls while the business owner checks the results.

Evidence from the mock is early warning, never proof of a real product (NFR-INT-11).

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-041-01 | Story 1 s1; FR-010, FR-012 | Hub administrator | Ask for a send: `POST /api/v1/saas/send-requests` `{ "sourceItemRef": "COM-001" }` with a new `Idempotency-Key` | Nothing is sent. The answer is `404` or `422 not_sent` (see note 1) and the mock's status view shows no offer | `COM-001` |
| UAT-041-02 | Story 1 s2; FR-001 | Hub administrator | `GET /api/v1/saas/changes?changedSince=` a time 30 days ago | Record ids and change times only, no title or person; each record once | SaaS seed |
| UAT-041-03 | FR-012, FR-018 | Hub user who is not an administrator | Call the send, changes and health routes | Each is refused (`403`) and nothing happens | Any seeded non-administrator |
| UAT-041-04 | Story 2 s1, s5; FR-005, FR-007 | Hub administrator | Mock control `deliver`: `SAAS-EVT-001`, variant `repeat` | Both deliveries answer `202`; after the read-back job there is one outcome | `SAAS-EVT-001` |
| UAT-041-05 | Story 2 s2 to s4; FR-005, FR-006, FR-009 | Security lead | Deliver the same event `unsigned`, `wrong_signature` and `late` | Each answers `401`; a `request.refused` log line and an `access.denied` event for each; no body in either | `SAAS-EVT-001` |
| UAT-041-06 | Story 3 s6; FR-014 | Hub administrator | Switch the mock to `down`; `GET /api/v1/saas/health`; then use sign-in, a record list and search | Health says `unavailable` and names "send to the SaaS product" and "read from the SaaS product"; the rest of the hub works | SaaS mock fault mode |
| UAT-041-07 | Story 6 s2; FR-015 | Developer | Start the system with `CON23_MODE=live` | The start is refused and nothing is started | none |
| UAT-041-08 | FR-016; Story 6 s7 | Architect, compliance owner | Read `connector-specifications/CON-23.md` and `sandbox-handoff.md` | What is sent (nothing today), who it acts as, limits, errors, and what the simulation cannot prove are all stated and agreed | none |

**Note 1**: the product has no reader of hub records yet (DEC-F041-05). On a plain start a send request is refused for
the empty approved list before any record is read (`422 not_sent`). The sends that reach the mock (Story 3) need
test-only settings and are shown by the automated tests, not by a person.

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-041-01 | | | | not run | | |
| UAT-041-02 | | | | not run | | |
| UAT-041-03 | | | | not run | | |
| UAT-041-04 | | | | not run | | |
| UAT-041-05 | | | | not run | | |
| UAT-041-06 | | | | not run | | |
| UAT-041-07 | | | | not run | | |
| UAT-041-08 | | | | not run | | |

## Sign-off

- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a
change request (F14).

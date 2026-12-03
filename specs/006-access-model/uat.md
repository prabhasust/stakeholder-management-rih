<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/006-access-model/uat.md`

**Needs input.** The agent drafted these from the acceptance scenarios of `spec.md`. People run them and record the results, and only the business owner signs.

All data is from the synthetic pack. The branch is on pack 2.3.0 today; the scenarios marked "after T035" need pack 2.4.0.

A run in `simulated` mode is early warning only. Evidence for access rules comes only from real services in sandbox mode (NFR-INT-11, constitution P18), run by a person.

Some scenarios cannot pass on the current build. The "Can run now?" column says so, with the task or decision that blocks each one.

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) | Can run now? |
|---|---|---|---|---|---|---|
| UAT-006-01 | Story 1, FR-003, SC-001 | Test lead | Run `tests/security/access-role-matrix.test.ts`. Then, for three seeded users of different roles, compare `GET /api/v1/me/access` with `access-answer-key.json` | Each user's actions and areas equal the answer key's rows; a user with no hub role is refused and logged | Seeded hub users; access answer key | Suite: yes. Route by hand: after T120 (a started backend answers 503 today) |
| UAT-006-02 | Story 1 sc. 8 and 10, FR-003 | Security lead | As the seeded hub administrator, then as each support administrator: read, list, search and open a business record by its id | Nothing of the record is returned; each refusal is logged with `adminRole=` | Seeded administrators | Yes, by the suite (`access-privileged-roles.test.ts`) |
| UAT-006-03 | Story 2 sc. 1 and 5, FR-008, SC-003 | Security lead | Run the canary sweep (`access-canary-sweep.test.ts`) and `npm run probe` | Zero canaries reach a user outside their scope or clearance; a refused record gives the same reply as a record that does not exist | 40 pack canaries, 12 N2 canaries | Yes for the 19 records-seed canaries; the full set after T035 |
| UAT-006-04 | Story 2 sc. 6 and 8, FR-010 | Compliance owner | As a user without the column profile, read, list, export and search a record they may otherwise see. Also search for a word that appears only in a hidden field | Notes, sentiment, stakeholder views and relationship comment come back empty; the search finds nothing by the hidden word | Records seed | Yes (`access-hidden-fields.test.ts`). Column security in sandbox: a person |
| UAT-006-05 | Story 3 sc. 1 and 2, FR-012 | Hub administrator | Change a ring-fencing setting through `PUT /api/v1/access/settings`, then repeat the user's request | The change takes effect on the next request; one log entry and one `permission.change` event | Seeded settings | Suite: yes. By hand: after T120 |
| UAT-006-06 | Story 3, FR-028, FR-031 | Hub administrator (repair group) | Make the settings unusable, then (a) map the repair group to the hub administrator role, and (b) restore the last valid version | (a) Allowed and logged as `access.repair`. (b) Restores the last valid version | Seeded settings | (a) yes. (b) **No**: needs the CR-F006-01 decision (T119) |
| UAT-006-07 | Story 3 sc. 5, FR-013, FR-014 | Hub administrator | Change a no-parent record's scope | Children and links follow in one step; the counts are in the log entry | Records seed | **No**: after T035, T046, T064, T068, T074 |
| UAT-006-08 | Story 4 sc. 1 and 6, FR-016, FR-017 | Compliance reviewer | Read a Ministerial – restricted record as a cleared user, then search for it. As the reviewer, ask "who saw what" for that record | One entry per request, with record ids and count and no field value; the reviewer sees the entries in time order; no other role can read the log | Records seed | **No**: log reading after T035 chain (T080, T083, T089); search entries after T118 |
| UAT-006-09 | Story 4, FR-017 | Security lead | Stop the log, then do a restricted read, an export and a change | Each is refused with `log_unavailable`; nothing is returned, changed or held | Records seed | Yes (`access-log-unavailable.test.ts`) |
| UAT-006-10 | Story 5, FR-019, SC-016 | Test lead | Run `npm run generate` twice and `npm run validate` | Byte-identical output; one set of seeded hub users, with both account counts recorded | Pack generator | **No**: after the base merge and T035 (pack 2.4.0) |
| UAT-006-11 | Story 6, FR-011 | Hub administrator | Trigger a background job, send back a held-aside item, and discard one, first as the hub administrator and then as each other role | Only the administrator may; each refusal is logged with `door=background-service` | Seeded users | Yes (`background-access-decision.test.ts`, `access-one-decision.test.ts`) |
| UAT-006-12 | SC-019, FR-009, NFR-INT-11 | Security lead, in **sandbox** (a person) | Run the F-006 suites with `mode=sandbox` against the UST tenant, then `npm run check:access-platform -- --mode sandbox` | No difference between the platform and the hub's rules | UST tenant test data | **No**: sandbox, by a person, after T078 |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-006-01 | | | simulated | not run | | |
| UAT-006-02 | | | simulated | not run | | |
| UAT-006-03 | | | simulated | not run | | |
| UAT-006-04 | | | simulated | not run | | |
| UAT-006-05 | | | simulated | not run | | |
| UAT-006-06 | | | simulated | not run | | |
| UAT-006-07 | | | simulated | not run | | |
| UAT-006-08 | | | simulated | not run | | |
| UAT-006-09 | | | simulated | not run | | |
| UAT-006-10 | | | simulated | not run | | |
| UAT-006-11 | | | simulated | not run | | |
| UAT-006-12 | | | sandbox | not run | | |

## Sign-off

Business owner: ______  Date: ______  (only a person signs)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved | `96fd3dc3aafd` |
| `specs/006-access-model/quickstart.md` | G3 | `054b1e244002` |
| `specs/006-access-model/tasks.md` | with Phase 10 (converge) | see G6 pack |

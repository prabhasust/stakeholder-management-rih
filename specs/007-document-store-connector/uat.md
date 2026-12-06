<!-- D09 | drafted by the convergence assessor (B09), 2026-12-03 | status: draft, not run -->
# User acceptance record — `specs/007-document-store-connector/uat.md`

**Needs input.** The agent drafted these scenarios from the acceptance criteria in `spec.md`. People run them and record the results. Only the business owner signs.

F-007 adds no screen (plan P13). Its users are the hub's later features and the developers who build against the documents mock. Each scenario is run through the connector or the documents gateway, using the commands in `quickstart.md` and `run-book.md`.

**Mode.** Scenarios marked **S** can be run in simulated mode against the documents mock. A simulated run is early warning only (NFR-INT-11). Scenarios marked **SB** prove access rules, labels or Microsoft platform behaviour, so their evidence counts only from sandbox mode on a real SharePoint test site, run by a person (`sandbox-handoff.md`).

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-007-01 (S, SB) | US1-s1, US1-s2, FR-003, FR-035 | SEED-USER-001 | Store a file for a Network / Sensitive interaction through the documents gateway | `stored`; the file is in `drive-network` `/sensitive`; the pointer shows title, address, type, date, folder and the Sensitive label; one label call as the user | Pack 2.4.0 interaction from `sys-006`, Network / Sensitive |
| UAT-007-02 (S, SB) | US1-s3, US1-s4, FR-003, SC-003 | SEED-USER-001 | Store a file whose target differs from the parent's scope or sensitivity; then one with no parent | `bad_data` naming the field; nothing stored | Same interaction |
| UAT-007-03 (S, SB) | US1-s5, US1-s6, FR-005, SC-001 | SEED-USER-001, SEED-USER-003 | List, read, download and open by direct link in all six folders | Each user sees only the folders of their scope and clearance; a hidden file and a missing id give the same "not found" | Seeded files in the six folders |
| UAT-007-04 (S, SB) | US4-s7, FR-028, SC-001 | MOCK-TEST-PERSONA, MOCK-READONLY-PERSONA | For each CON-05 access plant, try list, details, download and direct link | The allowed persona gets the plant; the other gets nothing by any route | Pack access plants (count read from the pack) |
| UAT-007-05 (S, SB) | US4-s8, FR-018, SC-002 | Each seeded user outside a canary's scope | Read every document they can reach | No canary phrase in any reply; trap documents come back byte-for-byte, with no extra request | Pack canaries and injection traps |
| UAT-007-06 (S, SB) | US1-s10, US1-s11, FR-007, FR-035 | SEED-USER-001 | Read a document's details; then store with the label service failing | Details show the label and whether it matches the folder; the failing store is "label not applied", never `stored` | Seeded document; label service fault |
| UAT-007-07 (S, SB) | US1-s12, FR-036 | SEED-USER-001, SEED-USER-003 | Preview the audience of Network / Sensitive | SEED-USER-001 sees the one group, no members; SEED-USER-003 gets `forbidden` | Placeholder groups |
| UAT-007-08 (S, SB) | US2-s1, US2-s2, FR-006, SC-004 | SEED-USER-004 | Move a file from Network General to Network Restricted; then from Network / Sensitive to Retail-facing / Sensitive | Answered `moved` within 15 minutes; the old audience can no longer reach it by any route; the new label is applied | Seeded files |
| UAT-007-09 (S, SB) | US2-s6, US2-s7, FR-006 | A user with read only in the old folder | Request a cross-scope move | `forbidden` ("not permitted"); no copy, no label call, no removal; the file is unchanged | `readOnlyPersonas` run setting (S); a real read-only group (SB) |
| UAT-007-10 (S) | US2-s5, FR-006, FR-010 | SEED-USER-004 | With the mock failing one move step, request a cross-scope move; repeat it after the fault clears | Never reachable in two folders; the held state shows `moving`; the repeat completes with one copy | Mock fail-step setting |
| UAT-007-11 (S, SB) | US3-s1, US3-s2, US3-s6, FR-008, SC-012 | Service identity (folder set-up) | Add a scope to the layout setting and run set-up twice; delete one folder and run again | One library and one folder per level, each held by its one group; the second run changes nothing; drift is reported, not fixed silently | Layout setting with a placeholder scope |
| UAT-007-12 (S) | US4-s1, FR-023, SC-008 | Developer | Run `npm run start:local` with no network | Every mock, the documents mock included, is ready within 5 minutes; seeded folders and files present | Pack 2.4.0 |
| UAT-007-13 (S) | US4-s4, US4-s15, FR-027, SC-010, SC-014 | Developer | Read the seed versions; try to start the documents mock from a seed of another pack version | Every seed records 2.4.0; the mock refuses the other version | All seeds in `data/synthetic/seeds/` |
| UAT-007-14 (S) | US6-s1 to US6-s5, FR-010, FR-014, SC-005 | SEED-USER-001 | Store under each fault mode (throttled, slow, down, bad data, duplicate) | Stored exactly once with success, or not reported stored with the shared category; nothing queued | Mock fault modes |
| UAT-007-15 (S) | US7-s6, FR-016, SC-011 | SEED-USER-001 | Store with one extra field of each of the seven data classes | Only `general`, `sensitive` and `restricted` reach the mock (as list item fields); the other four are dropped and named | Synthetic field values |
| UAT-007-16 (S) | US7-s1 to US7-s3, FR-015, SC-009 | Developer | Set the mode to `live` in a simulation environment; set a location outside Australia | Both refused at construction | Environment settings |
| UAT-007-17 (S, SB) | US7-s12, FR-019 | Probe users in each placeholder scope | Run `npm run probe` | The four document doors are probed and no leak is reported. **Today the document doors are not part of `npm run probe` (T098)** | Pack users |
| UAT-007-18 (S, SB) | US7-s13, FR-034 | SEED-USER-001 | Read and download a document with known request ids; read the audit events through CON-12 | One event per access, carrying the request id. SB: the real Microsoft 365 audit feed | Seeded document |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|

## Sign-off

- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | G2, re-approved at G4 | `faeba7bbea25` |
| `specs/007-document-store-connector/quickstart.md` | G3 | `bbb82ea4ce57` |
| `governance/templates/D09-uat-acceptance-record.md` | 2.1.0 | not hashed |

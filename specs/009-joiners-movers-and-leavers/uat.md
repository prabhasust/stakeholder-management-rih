<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/009-joiners-movers-and-leavers/uat.md`

**Needs input.** Drafted by the agent from the spec's acceptance scenarios (**Source**: `spec.md` User Stories 1 to 6). People run them and record the results. Only the business owner signs. Every scenario starts in **simulated** mode unless marked **Sandbox**. A simulated pass is early warning only: evidence that the real directory and services enforce access comes from sandbox or the client's Test environment (NFR-INT-11).

Convergence pass 2 (2026-12-04): the holds of pass 1 are lifted. G02 was decided as CR-F009-04 (view only while
elevated), G03 as CR-F009-05 (the engine plays a planned change record), and the GEN-010 and GEN-009-R1 reviews are
recorded (`review/convergence-feedback-1.md`). UAT-001 to UAT-014 can be run now in simulated mode. UAT-015 is a
person's sandbox run; UAT-016 stays carried.

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-001 | US1/AC1, AC3, FR-001, FR-002, SC-001, SC-005 | Hub user who leaves (pack `leaver_removed`) | Sign in. Remove the user from every hub group in the identity mock. Move simulated time on one hour. Send list, search and direct-link requests with the old, unexpired token. Read the route log. | Every request refused as "not allowed" (403). 0 records returned. No administrator call was made for the access to end. | Answer-key entry `leaver_removed` |
| UAT-002 | US1/AC2, FR-003, SC-001 | Hub user who leaves (pack `leaver_disabled`) | Sign in. Disable the account in the identity mock. Move time on one hour. Send a request with the old token. Then try to sign in again. | The request is refused as "not signed in" (401). The new sign-in is refused by the identity mock with no token issued. | Answer-key entry `leaver_disabled` |
| UAT-003 | US1/AC1 (job control), FR-001 to FR-003 | Hub administrator who leaves | As in UAT-001 and UAT-002, but send the job-control actions (start a run, send back, discard). | Each action refused (403 or 401). 0 requests reach the background service. | Pack hub administrator leaver |
| UAT-004 | US1/AC4, FR-008, NFR-UX-09 | Leaver; any user during an outage | Open the web app after UAT-001 and after UAT-002. Then set the identity mock `down` for more than one hour and open the web app as any user. | The plain-English "no access" message, and no hub content. During the outage: "We can't confirm your access right now. Try again in a few minutes." The page has no accessibility violations (axe). | Pack users |
| UAT-005 | US1/AC5, US2/AC4, FR-020, FR-036 | Tester | Read the pack's change records for the major projects lead and the new starter. | Leave at T−45 days and disabled at T; join at T−30 days and active at T, matching the F-004 identity seed. | Pack 2.5.0 change records |
| UAT-006 | US2/AC1 to AC3, AC5, FR-004, SC-002 | New starter (pack `joiner`, from `no_hub_group`) | Sign in and send a request. Add the user to a hub group. Move time on one hour. Send a request from the web app with the old token. Repeat with a user added to a non-hub group. Then play a disable followed by an enable-and-add for one account. | Before: "not allowed" (403). After: the web app asks for a new token once and opens the hub, with exactly the roles, scopes and clearance the answer key gives. Non-hub group: still "not allowed". Between the disable and the enable, sign-in is refused with no token. | Answer-key entries `joiner`, `joiner_reenabled` |
| UAT-007 | US3/AC1, AC3, AC5, FR-005, SC-003 | Mover (both directions); user in two scopes | Move each mover between Network and Retail-facing. Move time on one hour. List, search and open by direct link a record and a document from each scope. Remove the two-scope user from one scope. | 0 old-scope records and documents; direct links answer "not found". New-scope items match the answer key. The two-scope user sees only the remaining scope. | Answer-key mover entries; `scope_removal` |
| UAT-008 | US3/AC4, FR-009, SC-006 | Another user who could see the records before | Read the records whose responsible person is a leaver or a mover, before and after the change. | Each record, its links and its history are present and unchanged. The leaver is still shown as responsible person. | Pack records with leaver or mover as responsible person |
| UAT-009 | US4/AC1 to AC7, FR-006, FR-010, FR-011, FR-025, SC-004, SC-007, SC-010, SC-011 | Engager with an acting role; user losing a clearance; security analyst | Play the acting-role start and end, checking an approve action before, during and after. Remove a clearance group. Read the monitoring mock. Then set the identity mock `down` (and separately stop the pick-up) and move time 30 and 60 minutes. | Approve allowed only while the acting role holds. 0 records of the lost level by any route. One `permission.change` per change, with no name, email address or token. At 30 minutes: exactly one `flow.failed` and one "Flow failure" alert; at 60 minutes: every user refused with the plain-English message. | Answer-key entries `acting_role_start`, `acting_role_end`, `clearance_loss` |
| UAT-010 | US5/AC1 to AC3, AC6, AC7, FR-013, FR-014, FR-016, FR-017 | Tester | Apply each change kind to the identity mock, reset, and read its status page. Send a change with a real-format token. Run `tick {job: directory-pickup}` in step mode. | Each change applied, logged and undone on reset. Real-format token refused. The status page no longer lists joiner, mover and leaver as left out. The hour passes in under a minute of real time. An `identity.change` step with action `planned` plays a pack change record by its id; an unknown id or a history record is refused (CR-F009-05). | Identity mock seed; pack change records |
| UAT-011 | US5/AC2, FR-017 to FR-019, SC-009 | Tester | `npm run start:local`, then run `tests/scenarios/f009/every-change-kind.yaml` and each elevation scenario file in step mode. | Each of the five run reports (`every-change-kind.yaml`, `elevation-approved.yaml`, `elevation-overlap.yaml`, `elevation-removal-fails.yaml`, `elevation-never-approved.yaml`): 100% actual = expected, result `pass`. Together they cover every change kind of FR-019. FR-019 item 1 (history before T) is named in the trace and checked in the seed, not played. | Generated scenario files `tests/scenarios/f009/` |
| UAT-012 | US6/AC1, AC7, FR-026, FS-ACC-10 | UST support administrator, no elevation | Ask for a general and a restricted record and a document of each. Repeat while a member of the support group with no active elevation. | Refused "not allowed". 0 records, no `record.read`. No business area is shown. | Pack support administrator; `elevation-never-approved.yaml` |
| UAT-013 | US6/AC2, AC3, AC5, FR-026, FR-028, SC-013 | UST support administrator; client approver (simulated) | Request and approve an elevation in the privileged access mock. Read records in and out of its scopes at the approval time; with two overlapping elevations; at the approved end; after an early end; a restricted record under elevation. | In-scope items returned; others refused; overlap gives the union; refused at once at the end. One "Administrator reading a restricted record" alert per restricted read. View only (CR-F009-04): export by the elevated administrator answers "not found"; storing or moving a document is refused. The monitoring mock holds the start and end `privilege.elevated` events. | Pack elevation scenarios |
| UAT-014 | US6/AC4, AC6, FR-027, FR-029, F-008 FR-030 | UST support administrator | Play an elevation with the privileged access mock in "removal fails" mode. Read the identity mock and send a record request after the approved end. | The identity mock still shows support-group membership; the hub refuses from the approved end. The approval and finish appear in the identity mock log. | Pack elevation scenarios |
| UAT-015 | US5/AC9, FR-015, FR-018, SC-012, IT-02 to IT-04, IT-115 | Connector engineer (person) | **Sandbox.** Run `handoff.md` §1 rows IT-02, IT-03, IT-04 and IT-115 against the UST tenant (Evo-Sim). DEC-F009-08 is closed first. | Same results as simulated, each change reflected within one hour. | UST tenant test accounts |
| UAT-016 | US6, IT-24, IT-36, IT-74 | Product owner (person) | **No sandbox in this build** (SYS-012 `sandbox: none`). Carried to F-036 and the client's Test environment. | Recorded as not run; carried. | — |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-001 to UAT-016 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | G4 approved, ticks only changed (before the Phase 10 append) | `89c053df825b` |
| `specs/009-joiners-movers-and-leavers/handoff.md` | implement run | `c8f940027b2d` |
| `specs/009-joiners-movers-and-leavers/change-requests.md` | CR-F009-04, CR-F009-05 | `3dc5c324fb23` |
| `governance/templates/D09-uat-acceptance-record.md` | 2.1.0 | not hashed |

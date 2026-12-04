# Impact of G2 feedback 1 and 2 — F-009

No plan, checklist beyond `checklists/requirements.md`, tasks or code exist yet for F-009, so no
downstream feature artifact is invalidated. The changes below reach outside this feature's files and
need a person (this feature edits none of them).

| Item | Who acts | What changes | Why |
|---|---|---|---|
| `features.yml` F-009 `depends_on` | Coordinator | [F-004] becomes [F-004, F-006, F-007, F-008] once F-006 merges | Q5 decided B; feedback 2, Blocking 2 (option a); F-008 D-Q1 |
| `features.yml` F-031 entry | Product owner | Add P-01: reassignment half of NFR-DAT-09, Moved or Left marking, and the manager's reassignment list on a leaver or mover event (no AI; only what the manager may open) | Q3 decided A; Wave 1 review X11 |
| `features.yml` F-007 entry | Product owner | Nothing to add: P-02 is withdrawn because F-009 now runs the documents half of IT-03 | Q5 decided B |
| `features.yml` F-032 entry (later) | Product owner | P-03: access change receipt for a mover | Feedback 1 "PROPOSAL for later" |
| `governance/standards/graph-permission-register.yaml`, `Directory.Read.All` | Register owner | Add F-009 to `used_by` and FR-012, FR-015 to `requirement_ids`; same read-only purpose, no new scope | P-04 |
| `governance/semantics/integration-catalogue.yaml` SYS-001 `data_classes` | Catalogue owner | Nothing under the Q7 default (A). Only if Q7 is answered B: add `security` for support-group membership before the plan | Q7, A-05 |
| F-004 account kinds and directory checks | None | Unchanged: the joiner starts from the existing `no_hub_group` kind | Feedback 1, Blocking 1, option (b) |
| F-008 approved spec, monitoring rules and security event contract | None | Unchanged: FR-025 uses the existing `flow.failed` type and "Flow failure" rule; FR-029 uses the existing "Administrator reading a restricted record" rule; detail values use the existing keys | Feedback 2, Blocking 1 option (i) |
| F-008 Scope coverage rows IT-24, IT-36, IT-74, NFR-RF-03, SIM 5.3 | None | Already name F-009 as the carrier; F-009 now covers them (FR-026 to FR-029) | Feedback 2, Blocking 2 option (a) |
| F-012 FR-005 support alert | None | Unchanged. If the plan runs the pick-up as an F-012 job, the plan states how it limits F-012 to one support alert per outage (PI-02) | Feedback 2, Blocking 1 |
| F-006 approved spec | Product owner at G2 | Check A-01 (scope and clearance granted through directory groups) once F-006 merges | A-01 |
| `governance/packs/009-joiners-movers-and-leavers/G2-pack.md` | Agent (done) | Refreshed for the files as left | apply-feedback rule |

## Impact of plan feedback 1 (2026-12-04)

`spec.md` is not changed (`checklists/spec-changes.md`), so G2 stays valid. No tasks or code exist yet for F-009,
so no task is invalidated. Plan documents changed are listed in the change summary of this pass. Items outside this
feature's files:

| Item | Who acts | What changes | Why |
|---|---|---|---|
| F-004 `bff-auth.openapi.yaml`, F-010 `bff-me.openapi.yaml`, `services/bff/src/api/problem.ts`, web sign-in and shell messages | Tasks (after G3), under CR-F009-01 | The 503 `identity_unavailable` title and detail, and the web message, become "We can't confirm your access right now." / "Try again in a few minutes." | Feedback item 10 |
| F-006 `packages/access-model`, `services/background/src/adapters/access-decision-source.ts` | Tasks (after F-006 merges into `sdd/F-009`, DEC-F009-06) | `JOB_ACTION_TARGET` moves into `packages/access-model`; behaviour unchanged | Feedback Blocking 2 (ADR-006) |
| F-012 job-control contract and service | None | Unchanged. People reach it through the backend relay (CR-F009-03); engine and test-runner callers unchanged | Feedback Blocking 2 |
| Environment profile schema (F-010 file) | Task, under CR-F009-02 | 1.3.0 also adds optional `jobControl.baseUrl` | Feedback Blocking 2 |
| `environments/` profiles | Tech lead (DEC-F009-07) | Add `jobControl` as well as `directoryPickup` before any hosted run | Feedback Blocking 2 |
| F-011 hosting | Person with F-011 | The background service's job-control interface stays reachable only from the backend on the private network (already F-012's contract); evidence for threat T-21 when hosted | Feedback Blocking 2 |
| App registrations (F-004 on-behalf-of) | App-registration owner | The backend's on-behalf-of permission for the background service's audience, so the relay can forward as the user when hosted. Not a Graph scope | ADR-006 |
| Graph permission register P-04 | Register owner | Unchanged ask; `getUserAccount` is covered by the same `Directory.Read.All` purpose (read only) | Feedback "Carried" |
| Operations run book | Operations owner | "Flow failure" for `flowId=directory-pickup` can now say `refusal=stopped` (pick-up stopped); with two replicas, up to one alert per replica per outage | Feedback Blocking 3, item 4 |

## Impact of tasks feedback 1 (2026-12-04)

`spec.md` and `plan.md` are not changed, so G2 and G3 stay valid. Only `tasks.md` changed among gated artifacts
(no task added; 60 tasks). `analysis.md` still holds, with a re-check section; `traceability.md` was regenerated.
Items outside this feature's files:

| Item | Who acts | What changes | Why |
|---|---|---|---|
| `spec.md` SC-007, FR-025, SC-011 wording | Product owner at the next spec revision | "Exactly one" read as one per replica when hosted | Tasks feedback 1 (decided); `checklists/spec-changes.md` SC-1 |
| F-004 `connector-specification-con-01.md` and `mock-specification-identity.md` | Task T056 at implement | F-009 delta rows copied in, marked "Added by F-009"; re-approved at G5 | Tasks feedback 1 item 5 |
| F-006 merge into `sdd/F-009` | Coordinator | Must also bring `access-decision-source.ts`, `ring-fencing-surfaces.ts` and `tests/security/access-ring-fencing-pack.test.ts` (T001 checks them) | Tasks feedback 1 item 9; DEC-F009-06 |
| F-004 FR-011 refusal log | Task T031 at implement | `AuthOutcome` gains `status: 503`; the new reasons `membership_unconfirmed`, `account_disabled` and `token_predates_change` are logged | Tasks feedback 1 item 3 |

## Impact of PR feedback 1 and 2 (2026-12-04)

No change to `spec.md` or `plan.md`. One approved contract changed under CR-F009-06 (`contracts/bff-job-control-relay.openapi.yaml`, six operations gain `400 BadRequest`): F-009 G3 is re-approved at this gate (PR feedback 1, "Also confirmed"). Items outside this feature's code:

| Item | Who acts | What changes | Why |
|---|---|---|---|
| `npm run start:local` with no placed profile | Developers | Uses `tests/fixtures/environment-profiles/simulated-local.json` (the generated seed's groups) instead of `simulated.json`; a seeded hub user now gets 200 from `/api/me`, not 503 | PR feedback 1 decision 2 |
| `tests/e2e/global-setup.ts` (F-010 harness) | Next e2e run | Starts from the default local profile; only the rate limit is raised. `npm run test:e2e` was not run in PR feedback 2 (port 5173 in use) | PR feedback 1 decision 2 |
| F-006 view-only grant while elevated | Security lead | A support administrator who also holds a hub role keeps only `support_admin` while elevated | PR feedback 1 decision 1 (CR-F009-04, FR-026) |

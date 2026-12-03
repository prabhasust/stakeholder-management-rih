# Implementation Plan: Joiners, movers and leavers

**Branch**: `sdd/F-009` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md) (G2 approved 2026-12-04 at `78b6708d75b2`, `governance/approvals/009-joiners-movers-and-leavers/G2.yaml`; spec not edited by this plan)

**Input**: Feature specification from `specs/009-joiners-movers-and-leavers/spec.md`

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with date), **Proposal**
(this plan's, for a person to confirm at G3), **Assumption**, **Observed** (read in this checkout on 2026-12-04).
Every choice is a named decision `DEC-F009-nn` with an owner and a gate ("Decisions and waivers"). Plan feedback 1
(product owner, also security lead and architect under WVR-001, 2026-12-04) decided DEC-F009-01 to 05; DEC-F009-06
to 08 stay open as conditions with their owners and gates.

## Summary

**Source**: FR-001 to FR-029, NFR-001 to NFR-003. Hub access must follow the directory within one hour, for losses and
gains, with no person acting in the hub. It must fail closed when membership cannot be confirmed. A UST support
administrator's business access must follow F-008's elevation check, not the hour. F-009 adds:

1. **`services/bff/src/directory-access/`** (new shared module, named for later features). It holds the
   **directory pick-up**, which reads the pick-up groups' members through CON-01 as the service on a schedule and
   on demand. It holds the in-memory **membership record** (timestamped with the **start** of the run that read
   it), the per-request **membership confirmation** (token groups narrowed to **confirmed groups**, fail closed,
   one token refresh on a gain), the **access-change events** (`permission.change`) and the **pick-up health**
   check on its own one-minute timer (one `flow.failed` per outage at 30 minutes, also when the pick-up has
   stopped). It also holds **support access** (F-008's active-elevation check per request for `support_admin`, on
   records and documents). See research R-01 to R-06.
2. **`services/bff/src/job-control/`** (new): the **job-control relay**. F-012's job-control actions and reads go
   through the backend, which confirms membership and decides on confirmed groups before forwarding
   (DEC-F009-04 option (b), ADR-006, research R-13).
3. **CON-01** gains two reads: `listGroupMemberAccounts`, which refuses the support group (Q7), and
   `getUserAccount`, used only for a user who has just left every pick-up group, so a disabled leaver is refused
   401 (data-model §1).
4. **Identity mock 1.1.0** gains the change operation, the `users/{id}` account read, the engine intake for
   `identity.change`, and the support-group bridge from the PAM mock. The PAM mock gains a `pam.request` engine
   intake.
5. **Environment profile 1.3.0** gains `directoryPickup` and `jobControl` (settings).
6. **Pack 2.5.0** gains planned change records, answer-key entries, engine scenario files and the FR-020 additions.
   All are generated, none hand-written.
7. **Web app** gains one retry on `token_predates_change` and one changed message for a backend 503: "We can't
   confirm your access right now. Try again in a few minutes." There are no new screens.

Everything runs in simulated mode. Sandbox evidence for IT-02 to IT-04 and IT-115 is run by a person.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json`).

**Primary Dependencies**: existing pins only. They are tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint
8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `ajv` 8.17.1, `ajv-formats` 3.0.1, `yaml` 2.8.0, `jose` 6.2.19,
`@azure/msal-browser` 5.30.0, `@azure/msal-react` 5.8.3, Playwright 1.65.1 and `@axe-core/playwright` 4.14.1
(**Observed**). **F-009 adds no dependency.**

**Storage**: none. The membership record is in the backend's memory (ADR-002). Events go to F-008's outbox. Pack
content is files in `data/synthetic/`.

**Testing**: Vitest unit, contract (`ajv`, undeclared properties refused), integration in simulated time, scenario
runs, web component and Playwright with axe, and security tests. See `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated). The hosted backend is in Container Apps,
`australiaeast` (F-011), and a person deploys it.

**Project Type**: backend module, connector extension, mock extension, generator extension, web app handler.

**Performance Goals**: no approved budget for the confirmation step (an in-memory lookup per request) or for the
pick-up. Timings are reported as early warning (TS-F009-PRF-01).

**Constraints**: synthetic data only. No new Graph permission and no directory write. No per-request directory call
(F-006 D2). Fail closed. No name, address or token in any log or event. The hour is at most one hour in every mode.

**Scale/Scope**: 70 identity-seed users (43 `hub_user_active`, 25 `gov_sim_mailbox`, 1 `no_hub_group`,
1 `disabled_leaver`). There are 12 groups at F-004 and about 20 with F-006's 8 team groups. F-009 adds 1 support
group (**Observed** seed counts; F-006 plan). 14 change records and 4 elevation scenarios (data-model §2, §8).

**Commands** (existing, **Observed** in `package.json`; none added):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Security tests | `npm test -- tests/security` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Start local landscape | `npm run start:local` |
| Play a scenario | `npm run scenario -- <file> --mode step` |
| Web end to end | `npm run test:e2e` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Secret scan | as F-001 set it in the pipeline (unchanged) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of constitution **1.2.0** (`37cd950b5362`) is
mapped to its control in `governance/gates/gate-catalogue.yaml` v2.7.0 (`06b04dc70974`) and its evidence. "No
catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a test id | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 (proposed) | One rule per file in `directory-access/`; pure functions; glossary names (joiner, mover, leaver, access change, confirmed groups) | Project Structure; `contracts/directory-access-port.md` | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution | No catalogue control | No store, table, service, route or dependency added; in-memory record; reuses CON-01, F-008's builder and outbox, F-006's records path | "Simplicity check"; ADR-002 | PASS, reviewed by E06 |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web → backend only; backend → CON-01 for the directory; no direct call; module imports CON-01's port and `packages/security-domain` only | "Integration decisions" | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 (proposed) | Six contract files and one port document written before code | `contracts/` | PASS at plan. Contract parse and Spectral lint are **carried to G7** with the product CI, as for F-006, F-007 and F-010 (product owner, plan feedback 1). The node parse asked for in this pass was **not run**: the command was refused by this session's permission settings (Observed); see "Carried checks" |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | Business records still read as the signed-in user. The job-control relay forwards as the signed-in user (F-004's on-behalf-of exchange for the background service's audience; ADR-006), never as the service. **Service identity uses listed:** (1) CON-01's existing application identity with `Directory.Read.All` (F-004 ADR-003, register entry approved), read only, for the pick-up; no user present. (2) Security events enter F-008's create-only outbox through `enqueueSecurityEvent` (F-008's listed use, not a new identity). Neither is reachable with a user token: the pick-up has no route, and the outbox is in-process. No secret in code; nothing in the browser | ADR-002, ADR-003; threat T-10 | PASS |
| P7 One access rule on every surface | GTE-RF-01 | Confirmed groups feed F-004, F-010, F-006, F-007 and (through the job-control relay) F-012 decisions; fail closed on stale, missing or partial membership; support access only from the check, on records and documents; check failure refuses | `ring-fencing-residency.md`; TS-F009-CONF-01, CONF-08, RFP-01, ELV-01, ELV-02, ELV-07, JOB-01 to JOB-03 | **PASS** at plan, with one condition: simulated evidence is early warning only (GTE-INT-06); real-service evidence is the sandbox run by a person. Job actions go through the backend (DEC-F009-04 option (b), decided); no job-action condition remains |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Work-related data only; ids only; no AI at run time; no agent prose in the pack | `privacy-assessment.md` | PASS for G3 evidence; compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | No new region or service; SYS-001 residency placeholder unchanged (catalogue owner) | "Processing location" | PASS (`check_residency.py` not run in this session) |
| P10 Test first, synthetic data | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Failing test before code per task; all data from the generator; review record GEN-009 | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity is a sandbox run by a person |
| P11 Resilience and clear failure | No catalogue control | Retry of time-out, 429, 503, 504 only, with back-off honouring Retry-After; record kept on failure; `flow.failed` at 30 min from its own timer, also when the pick-up stops; plain refusal messages | research R-05; "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | No approved budget for this step | `nfr-verification-plan.md` | NOT APPLICABLE as a gate: no budget; early warning only |
| P13 Accessibility | GTE-A11Y-01 | No new screen; one changed message text (the 503, decided by the product owner); all messages checked with axe; the named reviewer checks reading level at G5 | TS-F009-MSG-01 | PASS |
| P14 Cost is a design input | GTE-COST-01 | Zero new charge; no licensed identity feature relied on | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 (proposed) | No new dependency, service or product | research R-12 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Pick-up groups and timings are profile settings | data-model §7 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains section "F-009 joiners, movers and leavers" with views and six sequences with failure paths | that section | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-01 extended with its mock (1.1.0); live refused; mocks never ship; evidence statement | D11 and D15 deltas | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Events go to the organisation's own monitoring tool only | "Integration decisions" | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | No business record copied; the record holds directory membership ids, not hub records | ADR-002 | PASS |

Other controls touched: **GTE-SEC-03** (threat model per trust boundary: `threat-model.md` TB1 to TB7, PASS for G3);
**GTE-AGT-02** (no human-owned file edited: this plan edits none; the register update P-04 and `environments/`
profiles are for people); **GTE-AGT-01** (tools within policy). A breach needs a waiver (F13). None is needed.

**Post-design re-check** (after plan feedback 1): no breach, no waiver. The approver reads two rows as conditions:
**P7** (simulated evidence is early warning only) and **P12** (not applicable). The job-action gap is closed by
DEC-F009-04 option (b).

## Cross-feature dependencies

**F-004 Sign in with Entra ID** (merged; spec `e47ecd0ebdc5`, plan `bf37ec6834ed`). Consumed: `decideAuthOutcome`,
`checkHubGroups`, the verifier, problem replies, CON-01 and its port, the identity mock and `sys-001`, the
environment profile and the `no_hub_group` and `disabled_leaver` kinds. **Extended** (not forked): the verifier
returns `iat`; `decideAuthOutcome` gains the membership confirmation step; CON-01 gains `listGroupMemberAccounts`;
the identity mock moves to 1.1.0. **Needed and not provided**: an `iat` claim from the verifier (one added field) and
the contract changes CR-F009-01 and CR-F009-02 (ADR-004). F-004's account-kind table, its disabled-account count and
its directory checks are unchanged (FR-019; TS-F009-GEN-06).

**F-006 Access model** (approved through tasks; being built on `sdd/F-006`; spec `96fd3dc3aafd`, plan
`8a189013054f`, port `0c02acc2b8bc`; **not on this branch**). G2 note A-01: plan against its approved design.
Consumed: `accessOf(tokenGroups, read, hubUserId)`, `rolesHeldBy`, `canSee`, `UserAccess`, the access layer
`services/bff/src/access/access-controlled-records.ts`, `adminRoleOf` (gives `adminRole=support_admin`, PI-03), the
ring-fencing pack and its surface list, the team groups in `sys-001`, and pack 2.4.0. **A-01 checked**: scope and
clearance are granted through directory groups (F-006 FR-012: team groups map to scope and owning-team clearance)
and read from the token (D2, FR-032), which FR-001 relies on. **F-009 passes confirmed groups where F-006 passes
token groups**, at the one seam where verified claims are built. F-006's functions are unchanged. **Extended**:
`access-controlled-records.ts` calls `supportAccessFor` after `accessOf` (one call); the constant
`JOB_ACTION_TARGET` moves from F-006's background adapter (`services/background/src/adapters/access-decision-source.ts`)
into `packages/access-model`, so the backend's job-control relay asks the same job-action decision on confirmed
groups (ADR-006). **Needed and not provided**: nothing. If F-006's revise round changes `accessOf`'s inputs or the records path, the coordinator raises it at G4
(G2 note).

**F-007 Document store connector** (merged on the base branch `chore/sdd-factory-setup` at merge `915bc11`; **not
on `sdd/F-009`**, Observed; plan `c8c160772b3f`). Consumed: the documents gateway `services/bff/src/documents/`,
CON-05, the documents seed and DS-03 (the parent record's scope read through CON-08). **Extended**: the gateway
checks confirmed access (`canSee`) before any CON-05 call (research R-10), and calls `supportAccessFor` for a
support administrator, as the records path does (FR-026 "a business record or document"). **Needed**: the branch takes the base
branch before tasks run against F-007 code (DEC-F009-06).

**F-008 Audit, labels, security monitoring and privileged access** (merged; spec `99176c4147c3`, plan
`1e013d676179`). Consumed unchanged: `buildSecurityEvent`, `enqueueSecurityEvent`, the ten types and fixed detail
keys, `hasActiveElevation`, the reconcile and dispatch jobs, CON-13, the SIEM mock rules "Flow failure" and
"Administrator reading a restricted record", the PAM mock and `removal_fails`, and `supportGroupId` in its settings.
**Extended (additive, mocks only)**: the PAM mock gains `onSupportGroupChange` and a `pam.request` engine intake
(ADR-005). F-008's plan line 87 expected `openedBy(directoryId, at)` as well; F-009 does not need it, because the
check's scopes and levels suffice.

**F-010 Web app shell** (built; awaiting G5). Consumed: `rolesHeldBy`, `hubGroupRoles`, profile 1.1.0 and the web
backend client. **Extended**: one 401 handler and the 503 message text (research R-11).

**F-012 Background service** (merged). **Not used for the pick-up** (ADR-002). So no F-012 support alert is raised
for it (G2 note 3; TS-F009-HLT-03). **Consumed**: its job-control contract 1.0.0, which the backend's relay
forwards to unchanged (ADR-006). F-012's code and contract are unchanged.

**F-043 Scenario engine** (merged). Consumed: `identity.change`, `pam.request`, `tick {job}`, `setClocks`, the run
report and `JobTriggerRegistry`. Its schema is unchanged. **Needed and not provided**: intakes for SYS-001 and
SYS-012. They are built by F-009 in the mocks, which is where F-043 expects targets to register.

**F-005 records, F-003 and F-048 generator** (merged): records gateway and generator. Extended by configuration for
FR-020.

**New shared modules named for later features**: `services/bff/src/directory-access/` (confirmed groups,
membership record, support access); `confirmMembership` is the only place that turns token groups into the groups
every decision uses. `services/bff/src/job-control/` (the relay, for any later feature that adds a job-control
screen).

**Merge order**: F-006 (environment profile 1.2.0, pack 2.4.0) lands before F-009 (1.3.0, 2.5.0). F-009 implement
does not start until F-006 is merged into `sdd/F-009` (G2 note). The coordinator reconciles version numbers if the
order changes.

## G2 carry-ins (settled in this plan; spec.md is not edited, so G2 stays valid)

| # | G2 note | Settled by |
|---|---|---|
| 1 | FR-027 / A-05 / SYS-001: keep CON-01 within `general-personal`; say how it is enforced and tested | The profile loader refuses `supportGroupId` in `groupIds`. CON-01's `refusedGroupIds` refuses it before any request. TS-F009-CON-03 checks that after an approval adds the admin to the support group, the pick-up output holds no support-group membership and the mock log has 0 member reads of it (threat T-07) |
| 2 | Suite modes for IT-24, IT-36, IT-74 | `test-strategy.md` "Suite modes" follows SIM v1.5 §9. IT-24 is both suites by default. IT-36 and IT-74 are "Both, but only the sandbox result is evidence". SYS-012 has no sandbox, so the sandbox result is a recorded gap, owned by the product owner for F-036. The "simulated only" wording is corrected |
| 3 | FR-025 with F-012: one support alert per outage | The pick-up is not an F-012 job (ADR-002), so 0 F-012 support alerts are raised (TS-F009-HLT-03). Story 4 scenario 7 and SC-011's last sentence are conditional ("if the pick-up runs as an F-012 job") and do not apply. F-012 is unchanged |
| 4 | SYS-012 → SYS-001 touchpoint connector column | Aligned with F-008's touchpoint table: "CON-01 (identity mock)", with the note that it is mock to mock and CON-01 never reads it (Q7) ("Integration decisions") |
| Q6, Q7 | Assumed defaults confirmed by the G2 approval notes (2026-12-04) | Applied as decided. The spec's "(assumed - pending review)" marks stay in the approved text; this plan treats Q6 and Q7 as decided per `G2.yaml` |

## Project Structure

### Documentation (this feature)

```text
specs/009-joiners-movers-and-leavers/
├── plan.md                                   # this file
├── research.md                               # Phase 0 (R-01 to R-13)
├── data-model.md                             # Phase 1
├── quickstart.md                             # Phase 1
├── contracts/
│   ├── identity-mock-directory-changes.openapi.yaml   # identity mock 1.1.0 additions
│   ├── bff-access-change.openapi.yaml                 # refusals on every /api route (overlay, CR-F009-01)
│   ├── bff-job-control-relay.openapi.yaml             # job-control relay routes (CR-F009-03, ADR-006)
│   ├── environment-profile-directory-pickup.schema.json  # profile 1.3.0 part (CR-F009-02)
│   ├── directory-change-records.schema.json           # sys-001-changes.json
│   ├── access-change-answer-key.schema.json           # answer key (tests only)
│   └── directory-access-port.md                       # in-process interfaces
├── architecture/
│   ├── ADR-001-confirmed-groups-from-a-membership-record.md
│   ├── ADR-002-pickup-in-the-backend-process.md
│   ├── ADR-003-full-read-of-pickup-groups.md
│   ├── ADR-004-refusal-signals-and-contract-change.md
│   ├── ADR-005-identity-mock-change-operation.md
│   └── ADR-006-job-control-through-the-backend.md
├── connector-specification-con-01-f009.md   # D11 delta
├── mock-specification-identity-f009.md      # D15 delta
├── threat-model.md                          # D04
├── privacy-assessment.md                    # D12 (short; flag is No)
├── ring-fencing-residency.md                # D14
├── nfr-verification-plan.md                 # D05
├── test-strategy.md                         # D07
└── cost-model.md                            # D13
```

### Source Code (repository root)

```text
services/bff/src/
  directory-access/                     # NEW shared module
    membership-record.ts                #   MembershipRecord, MembershipEntry (data-model §1)
    directory-pickup.ts                 #   createDirectoryPickup: schedule, runNow, all-or-nothing read;
                                        #   readAt = run start; getUserAccount for users who left every group
    diff-memberships.ts                 #   pure diff → AccessChange[] (§5)
    confirm-membership.ts               #   pure per-request rule (§3)
    access-change-events.ts             #   permission.change and flow.failed through F-008's enqueueSecurityEvent
    pickup-health.ts                    #   health tracker keyed on the last-success slot (§6)
    pickup-health-timer.ts              #   its own one-minute timer, independent of the pick-up (§6)
    support-access.ts                   #   supportAccessFor (F-008 check)
    pickup-settings.ts                  #   loads and checks directoryPickup (§7)
  job-control/relay.ts                  # NEW: job-control relay (data-model §11, ADR-006)
  auth/auth-decision.ts                 # + confirmation step (one seam); jose-token-verifier.ts + iat
  api/problem.ts                        # identity_unavailable title and detail text (CR-F009-01)
  config/environment-profile.ts         # + directoryPickup, jobControl (1.3.0)
  start-backend.ts                      # + clock, elevationCheck; starts pick-up and health timers separately;
                                        #   returns directoryPickup and pickupHealth
  access/access-controlled-records.ts   # (F-006) + supportAccessFor call
  documents/                            # (F-007) + confirmed-access check before CON-05 + supportAccessFor call
packages/access-model/                  # (F-006) + JOB_ACTION_TARGET moved here from the background adapter
connectors/entra-directory/             # + listGroupMemberAccounts, getUserAccount, refusedGroupIds
mocks/identity/                         # + directory-changes route, users/{id} read, engine intake, status lists,
                                        #   members $select
mocks/sys-012-privileged-access/        # + onSupportGroupChange hook, pam.request intake
scripts/start-local.ts                  # + wiring: clock, job triggers (directory-pickup, directory-pickup-health,
                                        #   elevation-reconcile, security-event-dispatch), shared outbox and
                                        #   elevation store, PAM bridge, jobControl.baseUrl to the background service
apps/web/src/shared/api/                # + one retry on token_predates_change
apps/web/src/features/sign-in/, shared/shell/  # 503 identity_unavailable message text
data/synthetic/
  config/directory-changes.json         # NEW generator configuration (no names)
  directory/generate-directory-changes.ts  # NEW
  seeds/sys-001-changes.json            # generated
  answer-key/access-change-answer-key.json  # generated
specs/010-web-app-shell/contracts/environment-profile.schema.json  # → 1.3.0 by task (CR-F009-02)
tests/{unit,contract,integration,security}/f009-*.test.ts, tests/scenarios/f009/*.yaml
```

**Structure decision**: extend F-002 to F-008, F-010 and F-043; consume F-012's job-control contract; no new
service. Product code never imports
`mocks/` or the answer key (dependency-cruiser, Observed rule `product-code-never-imports-mocks`).

## Backend design

### One request, in order

1. Request id, rate limit and input limits (F-004, unchanged).
2. Token check (F-004 steps unchanged). The verifier also returns `iat`.
3. **Membership confirmation** (`confirmMembership`, data-model §3): 503 if unconfirmed, 401 if the account is
   disabled, 401 `token_predates_change` on a gain; otherwise the confirmed groups.
4. `checkHubGroups` and `rolesHeldBy` (F-004, F-010) on the confirmed groups.
5. F-006 settings read and `accessOf` on the confirmed groups.
6. **Support access**: for `support_admin`, `supportAccessFor` replaces scopes and clearance with F-008's answer, or
   refuses (403, no `record.read`). It is called in both the records path and the documents gateway.
7. Route: records (F-006 path), documents (F-007 gateway, which checks confirmed access and support access before
   CON-05) or job control (the relay: F-006 job-action decision or role check on confirmed groups, then forward to
   F-012; data-model §11).
8. Logging and events as F-004, F-006 and F-008 do (unchanged).

### Directory pick-up

- Runs at start, then at `anchor + n × everyMinutes` on the hub clock, and on demand (`runNow`, engine `tick
  {job: directory-pickup}`). One run at a time per process.
- Takes `startedAt` from the hub clock **before the first group request**. Reads every pick-up group through
  `listGroupMemberAccounts`, and `getUserAccount` for each user who was in the previous record and is in no group
  now, all or nothing. On success it builds the next record with `readAt = startedAt` (disabled leavers kept),
  diffs it with the previous one (except at the baseline), sends one `permission.change` per change and swaps the
  record. On failure it keeps the record and updates the health tracker.
- Retries only `timeout`, `unavailable` and `throttled` (time-out, 429, 503, 504); `bad_data` (502) is reported,
  not retried.
- The **health check runs on its own one-minute timer** on the hub clock, started separately from the pick-up and
  registered as the engine job trigger `directory-pickup-health`. It sends one `flow.failed` when 30 minutes pass
  since the start of the last successful run, whether the directory is down, the pick-up is stopped or a run
  hangs (data-model §6).
- Log lines hold counts and categories only (groups read, users seen, changes, category): no ids of people.

### Job-control relay (DEC-F009-04 option (b))

- Routes `/api/job-control/v1/…`, one per F-012 job-control operation a person calls
  (`contracts/bff-job-control-relay.openapi.yaml`). Registered only when the profile has `jobControl.baseUrl`.
- Steps 1 to 5 above, then the F-006 job-action decision on confirmed groups (manual trigger, send back, discard)
  or the role check `hub_administrator` or `support_admin` (reads). A refusal forwards nothing.
- Forwards the caller's identity in the form F-012 accepts, with `Idempotency-Key` and `X-Elevation-Ref`, and
  returns F-012's reply unchanged. F-012 decides again (unchanged).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (`test-strategy.md`) |
|---|---|---|
| FR-001 | Confirmed groups feed every decision, job control included; support exception | TS-F009-CONF-07, LVR-01, ELV-06, JOB-01 |
| FR-002 | Confirmation rule 3 → F-004 `no_hub_group` 403, on every route including the job-control relay | TS-F009-CONF-03, JOB-01, JOB-03 |
| FR-003 | Rule 2 → 401 (disabled accounts kept in the record); identity mock refuses sign-in | TS-F009-CONF-02, CONF-09, JOB-02 |
| FR-004 | Rule 4 (gain refresh); web retry; engine joiner | TS-F009-CONF-04, JNR-01, JNR-02, JNR-03, MSG-02 |
| FR-005 | Confirmed groups in F-006 records path; documents gateway check | TS-F009-MOV-01, MOV-02, MOV-03, RFP-01 |
| FR-006 | Confirmed groups → roles and clearance | TS-F009-ROLE-01, ROLE-02, ROLE-03 |
| FR-007 | `everyMinutes` ≤ 30, `membershipMaxAgeMinutes` ≤ 60 (settings) measured from the run start; elevation exemption via the check | TS-F009-HLT-04, CONF-08, ELV-03 |
| FR-008 | Existing problem types; plain-English messages (ADR-004) | TS-F009-MSG-01 |
| FR-009 | No write path in F-009; records untouched | TS-F009-MOV-04 |
| FR-010 | Rule 1 (503, `now − readAt ≥ max age`, `readAt` = run start) with the decided message; retry; all-or-nothing read; failures logged | TS-F009-CONF-01, CONF-08, CON-02, MSG-01 |
| FR-011 | `diffMemberships` + `permission.change` (PI-01 values); replicas at most one each | TS-F009-EVT-01, EVT-02, EVT-03 |
| FR-012 | CON-01 read only, `Directory.Read.All`; no web directory call | TS-F009-CON-04, CON-05 |
| FR-013 | `runNow`; engine triggers `directory-pickup` and `directory-pickup-health` | TS-F009-SIM-01, HLT-05 |
| FR-014 | Identity mock `applyDirectoryChange` | TS-F009-MCK-01, MCK-02 |
| FR-015 | `listGroupMemberAccounts` copied interface; contract and five fault tests | TS-F009-CON-01, CON-02 |
| FR-016 | Status lists | TS-F009-MCK-03 |
| FR-017 | SYS-001 engine intake | TS-F009-MCK-04, SIM-02 |
| FR-018 | One expected result; sandbox by a person | TS-F009-SIM-02, SBX-01 |
| FR-019 | Generator `generate-directory-changes.ts`; 14 records; scenarios | TS-F009-GEN-01, GEN-06 |
| FR-020 | Generator configuration additions | TS-F009-GEN-04 |
| FR-021 | Answer key | TS-F009-GEN-03 |
| FR-022 | Seeds with scope, sensitivity, responsible person; determinism | TS-F009-GEN-02, GEN-04 |
| FR-023 | Generation log; review record GEN-009 | TS-F009-GEN-05 |
| FR-024 | Cast-only, simulation domains, `simulated` | TS-F009-GEN-01 |
| FR-025 | Pick-up health on its own timer (down, stopped or hung); `flow.failed` (PI-02 values) keyed on the last-success slot; not an F-012 job | TS-F009-HLT-01, HLT-02, HLT-03, HLT-05, HLT-06 |
| FR-026 | `supportAccessFor` in the records path and the documents gateway | TS-F009-ELV-01, ELV-02 (records and documents), ELV-06, ELV-07 |
| FR-027 | PAM bridge; Q7 refusal | TS-F009-MCK-05, CON-03 |
| FR-028 | Check per request on the hub clock | TS-F009-ELV-03, ELV-04 |
| FR-029 | IT-24, IT-36, IT-74 end to end; PI-03 via F-006 `adminRoleOf` | TS-F009-ELV-02 to ELV-05 |
| NFR-001 | As FR-007 | as above, and CONF-08 |
| NFR-002 | Existing messages; axe | TS-F009-MSG-01 |
| NFR-003 | Offline suite; synthetic only; mocks not proof | TS-F009-OFF-01, GEN-01 |
| SC-001 | FR-002, FR-003 | TS-F009-CONF-02, CONF-03, CONF-09, JOB-01, JOB-02 |
| SC-002 | FR-004 | TS-F009-JNR-01, JNR-02 |
| SC-003 | FR-005 | TS-F009-MOV-01, MOV-02 |
| SC-004 | FR-006 | TS-F009-ROLE-03 |
| SC-005 | FR-001 | TS-F009-LVR-01 |
| SC-006 | FR-009 | TS-F009-MOV-04 |
| SC-007 | FR-011 | TS-F009-EVT-01 |
| SC-008 | FR-019, FR-021, FR-022 | TS-F009-GEN-01, GEN-02, GEN-03 |
| SC-009 | FR-017, FR-018 | TS-F009-SIM-02 |
| SC-010 | FR-010 | TS-F009-CONF-01, CONF-08 |
| SC-011 | FR-025 | TS-F009-HLT-01, HLT-02, HLT-03, HLT-06 |
| SC-012 | FR-015 | TS-F009-CON-01, CON-02 |
| SC-013 | FR-026 to FR-029 | TS-F009-ELV-01 to ELV-08, MCK-05 |

## Architecture views

Container view (simulated mode). The text sequences for each new flow, with failure paths, are in
`docs/architecture/architecture.md`, section "F-009 joiners, movers and leavers".

```mermaid
flowchart LR
  web["Web app (apps/web)\nretry once on token_predates_change"] -- "user token" --> bff
  subgraph bff["Backend-for-frontend (services/bff)"]
    auth["F-004 token check"] --> conf["confirmMembership\n(directory-access)"]
    conf --> acc["F-006 access layer\n+ supportAccessFor"]
    conf --> relay["Job-control relay\n(F-006 job-action decision\non confirmed groups)"]
    pick["Directory pick-up\n+ membership record"] --> conf
    health["Pick-up health\n(own one-minute timer)"]
  end
  relay -- "forward if allowed" --> bg["F-012 background service\njob-control"]
  health -- "flow.failed" --> out
  pick -- "CON-01 listGroupMemberAccounts\nas the service, read only" --> idm["Identity mock 1.1.0\n(SYS-001; Evo-Sim in sandbox)"]
  acc -- "CON-08 as user" --> rec["Records mock (SYS-006)"]
  acc -- "documents gateway → CON-05 as user" --> docs["Documents mock (SYS-004)"]
  acc -- "hasActiveElevation" --> elv["F-008 elevation store"]
  pick -- "permission.change\n(enqueueSecurityEvent)" --> out["F-008 outbox\n(shared; Dataverse when hosted)"] -- "CON-13" --> siem["SIEM mock (SYS-011)"]
  pam["PAM mock (SYS-012)"] -. "onSupportGroupChange\n(mock to mock)" .-> idm
  eng["Scenario engine"] -- "identity.change" --> idm
  eng -- "pam.request" --> pam
  eng -- "tick directory-pickup" --> pick
  eng -- "tick directory-pickup-health" --> health
```

**Trust boundaries**: TB1 to TB7 in `threat-model.md`.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md`, `7b5197993ef7`); catalogue v2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read pick-up group members and account state; one user's account state for a user who left every group | SYS-001 | CON-01 | BFF + connector, as the service | "application-only permission": yes; "throttles … back-off": yes | Identity mock 1.1.0 (extended) | Evo-Sim (person) | `identity-mock-directory-changes.openapi.yaml` | F-009 seq. 1, 2 |
| Token groups and `iat` | SYS-001 | CON-01 (F-004, token only) | Not a call | — | Identity mock | Evo-Sim | F-004 `bff-auth.openapi.yaml` + overlay | seq. 3 |
| Records reflecting current access | SYS-006 | CON-08 | BFF + connector, as user | "hub access rules applied": yes | Records mock | Evo-Sim (person) | F-005, F-006 | seq. 3 |
| Documents reflecting current access | SYS-004 | CON-05 (F-007) | BFF + connector, as user | as above | Documents mock (F-007) | Evo-Sim (person) | F-007 `document-store-graph.openapi.yaml` | seq. 3 |
| Elevation answer | SYS-012 (through the hub's own elevation record) | CON-14 (F-008's; F-009 makes no CON-14 call) | In-process check | Not an integration in F-009 | PAM mock | none | F-008 `elevation-api.openapi.yaml` | seq. 5 |
| Support-group change | SYS-012 mock → SYS-001 mock | CON-01 (identity mock), as F-008's touchpoint table lists it; **mock to mock, simulated only; CON-01 never reads it** (Q7) | In-process hook | Not a product integration | Both mocks | none | port §8 | seq. 5 |
| Permission-change and late pick-up events | SYS-011 | CON-13 (F-008) | BFF → outbox → connector | "Sensitive or higher": class `security` | SIEM mock | none | F-008 `security-monitoring-mock.openapi.yaml` | seq. 1, 4 |
| Change operation and engine intake | SYS-001 mock | none (mock control) | Test or engine → mock | Test only | Identity mock | — | `identity-mock-directory-changes.openapi.yaml` | seq. 2 |
| Job-control actions and reads (DEC-F009-04 (b)) | The hub's own F-012 background service (not a catalogue system) | none (internal hub service; F-012 contract) | Web → BFF relay → background service, as the user | Not an external integration; F-012 contract: "reachable only from the backend-for-frontend" | Not needed (the real F-012 service runs in simulation with its mock-token verifier) | — | `bff-job-control-relay.openapi.yaml`; F-012 `job-control.openapi.yaml` | seq. 6 |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend, and its MSAL token renewal is F-004's existing sign-in (TB1), not a data
call.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

No Graph scope is added. `check_graph_scopes.py` has nothing new to check. Register update P-04 (F-009 added to
`Directory.Read.All` `used_by`) is for the register owner (a person).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| `services/bff/src/directory-access` (pick-up, record, confirmation, support access) and `services/bff/src/job-control` (relay) | radar: backend runtime; LIC-007 | `general-personal`, `security` (events); relay passes F-012's classes through, keeps nothing | Workstation or CI now; `australiaeast` when hosted (F-011) | Yes |
| F-012 background service (relay target) | F-012 | As F-012 | Loopback now; `australiaeast`, private network when hosted (F-011) | Yes |
| CON-01 (in the backend process) | SYS-001 | `general-personal` | As above | Yes |
| SYS-001 Entra ID (sandbox Evo-Sim; client tenant) | SYS-001 `residency: <confirm tenant location; must be Australia>` | `general-personal` | Microsoft | **To confirm** by the catalogue owner (REG-002; unchanged from F-004) |
| F-008 outbox, CON-13, SYS-011 | F-008 | `security` | Decided by F-008 | As F-008 |
| Identity, PAM, SIEM, records, documents mocks | radar: mock services | synthetic | Loopback | Yes (no hub data) |
| Generator, seeds, answer key | F-003 | synthetic | Repository / workstation | Yes |

## Access design

- **Confirmed groups** (ADR-001): the token's groups narrowed by the record; a gain asks for one new token; stale or
  missing membership refuses (503, at run start + 60 minutes); a disabled account refuses (401, also when it has
  left every group).
- **Every surface** gets the confirmed groups at one seam, so F-004, F-010, F-006, F-007 and, through the relay,
  F-012 job control decide on the same groups (P7). The ring-fencing pack gains the mover case (TS-F009-RFP-01).
- **Support administrators**: business records and documents only from F-008's check, per request, on the hub
  clock, in the records path and the documents gateway; the check's scopes and levels replace token-derived ones;
  refusal sends no `record.read`; check failure refuses.
- **Same 404** for hidden and missing records and documents (F-006 rule, unchanged).
- Details: `ring-fencing-residency.md`.

## Threat model summary

Top threats are listed below. All 23 (T-01 to T-23) are in `threat-model.md`, each with a control and a pass and
fail test, except T-13, which is an accepted decision (DEC-F009-03).

| ID | Threat | Control | Test |
|---|---|---|---|
| T-01, T-02 | Leaver or mover keeps access with a valid token | Confirmed groups; ≤ 60 min from the run start | TS-F009-CONF-02, CONF-03, CONF-08, MOV-01, MOV-02 |
| T-03 | Stale or missing record widens access | Fail closed (503) | TS-F009-CONF-01, CONF-08 |
| T-07 | Support group read into SYS-001's class | Loader and CON-01 refuse | TS-F009-CON-03 |
| T-13 | Overnight changes not logged by the hub (every working day) | Accepted, DEC-F009-03 (a); directory audit holds them | Decision |
| T-14 | All users refused with no warning (down, stopped or hung) | `flow.failed` at 30 min from its own timer | TS-F009-HLT-01, HLT-05 |
| T-15 | Support admin outside an elevation | Check per request on records and documents; failure refuses | TS-F009-ELV-01, ELV-02, ELV-03, ELV-04, ELV-07 |
| T-21 | Administrator leaver uses job control with an old token | Job-control relay decides on confirmed groups | TS-F009-JOB-01, JOB-02, JOB-03 |

Privacy threats P-01 to P-06 (LINDDUN) cover the membership read, the events, the leaver data (including kept
disabled accounts), the pack, the answer key and the relay.

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| FS-ACC-09 / NFR-SEC-A04 (one hour) | Change seen within `everyMinutes` (≤ 30); refusal at `membershipMaxAgeMinutes` (≤ 60) after the **start** of the last successful run | TS-F009-CONF-*, JNR-*, MOV-*, ROLE-* in simulated time; CONF-08 for a slow run |
| IA-11 (limits with 50% headroom) | Per replica per run: one call per pick-up group per page, plus one `getUserAccount` per user who left every group since the last run (leavers only; none in most runs). At about 20 groups with fewer than 999 members each, that is about 20 calls every 15 minutes, 80 an hour, or 160 an hour for two replicas. No approved source states the tenant's Graph limit, so the sum is given for the catalogue owner to compare. Back-off honours `Retry-After` | Counts logged (TS-F009-PRF-01) |
| P12 | No approved budget; per-request confirmation is an in-memory lookup | Early warning only |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Directory (SYS-001) for < 60 min from the last successful run's start | Everything; access as at the last read | Nothing |
| Directory for ≥ 60 min, or pick-up stopped or hung | Sign-in works; every `/api` request refused (fail closed, Q2 decided A). Operations had the alert at 30 min (health on its own timer) | "We can't confirm your access right now. Try again in a few minutes." (503) |
| F-008 elevation check fails | Everyone except support administrators | Support administrator: "Your account does not have access." (403) |
| F-008 outbox or CON-13 | Access unaffected; events wait in the outbox (F-008 retry) | Nothing |
| F-012 background service | Everything except job control | Job-control relay: F-012's 503 `dependency-unavailable` |
| Backend cold start | Requests refused until the first read (seconds) | 503 message as above |

## Cost, run and support impact

- **Cost model (D13)**: build is effort only. Run and the three-year total are zero new charge. There are no new licence types. See `cost-model.md`.
- **Proposed build-or-run class**: build for effort; no run line.
- **Support and monitoring**: the "Flow failure" alert (F-008 rule) on `flow.failed` with `flowId=directory-pickup`
  tells operations that directory reads are failing or the pick-up has stopped (`refusal=stopped`). The run book
  line, for a person: check the directory, CON-01 credentials and the backend's pick-up. Users are refused 30
  minutes after the alert. With two replicas, operations may see one alert per replica for the same outage.
- **Rollback**: revert the F-009 commits, regenerate at pack 2.4.0, remove `directoryPickup` and `jobControl` from
  profiles (a person, in `environments/`). There is no data or resource to remove. While rolled back, access follows
  the token only, and job control has no backend route again. The cost owner is the tech lead.

## Decisions and waivers

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| ADR-001 | Confirmed groups from a membership record | Architect, security lead | G3 | Proposed |
| ADR-002 | Pick-up in the backend process; record in memory | Architect | G3 | Proposed |
| ADR-003 | Full read of the pick-up groups, not delta | Architect | G3 | Proposed |
| ADR-004 | Refusal signals reuse existing problem types | Architect | G3 | Proposed |
| ADR-005 | Identity mock change operation, intakes, PAM bridge | Tech lead | G3 | Proposed |
| ADR-006 | Job-control actions go through the backend (relay) | Product owner as security lead and architect | Plan feedback 1, 2026-12-04 | **Accepted** (DEC-F009-04 (b)) |
| CR-F009-01 | Additive change to F-004 `bff-auth` and F-010 `bff-me` contracts: 401 `error_description="token_predates_change"`; 503 cause; 503 title and detail "We can't confirm your access right now." / "Try again in a few minutes." | Architect | G3 | Proposed (text decided by the product owner, plan feedback 1 item 10) |
| CR-F009-02 | Environment profile 1.3.0: optional `directoryPickup` and `jobControl` (after F-006's 1.2.0) | Architect | G3 | Proposed |
| CR-F009-03 | New backend routes `/api/job-control/v1/…` relaying F-012 job control (`bff-job-control-relay.openapi.yaml`); public API addition, additive; F-012 unchanged | Architect | G3 | Proposed (direction decided under DEC-F009-04 (b)) |
| DEC-F009-01 | Settings: `everyMinutes` 15, `membershipMaxAgeMinutes` 60, `alertAfterMinutes` 30 (Q6), `callTimeLimitSeconds` 20, `retryLimit` 3 (retries only time-out, 429, 503, 504) | Product owner as architect | Plan feedback 1, 2026-12-04 | **Decided** as recommended |
| DEC-F009-02 | IA-13 deviation: full read instead of `groups/delta` (ADR-003) | Product owner as architect | Plan feedback 1, 2026-12-04 | **Decided** as recommended |
| DEC-F009-03 | Restart gap: changes made while no replica ran are not logged by the hub (ADR-002). **How often**: the hosted profile scales to zero overnight, so changes made overnight are not logged by the hub **every working day**; the first read each morning is a baseline. The directory audit holds them. Option (a) accept; option (b) persist the last read in Dataverse (schema change, new P6 use) | Product owner as security lead | Plan feedback 1, 2026-12-04 | **Decided: option (a)**, with the frequency stated (threat T-13, likelihood H) |
| DEC-F009-04 | Background job actions (F-012 manual trigger, send back, discard). Option (b): confirmed against the membership record by routing them through the backend, like every other request (ADR-006). No waiver, no spec change | Product owner as security lead and architect | Plan feedback 1, 2026-12-04 | **Decided: option (b)** |
| DEC-F009-05 | Nested groups not expanded; a user reaching a pick-up group only through nesting is refused; the client's identity team is told | Product owner as architect | Plan feedback 1, 2026-12-04 | **Decided: option (a)** |
| DEC-F009-06 | F-007 is on the base branch, not on `sdd/F-009`; F-006 is unmerged. The coordinator merges F-006 and F-007 into `sdd/F-009` before implement (G2 note; stop condition for implement) | Coordinator / tech lead | Before implement | Confirmed as a condition (plan feedback 1); open until done |
| DEC-F009-07 | `environments/` profiles (human-owned) need `directoryPickup` and `jobControl` before any hosted run. Tasks update only `tests/fixtures/environment-profiles/` | Tech lead | Before G5 | Confirmed as a condition; open until done |
| DEC-F009-08 | The Graph `members` and `users/{id}` `$select=id,accountEnabled` copies are confirmed by a person against Microsoft's documentation before sandbox (as F-008 OD-3) | Tech lead | Condition of G4 | Confirmed as a condition; open until done |
| P-04 (spec) | Graph permission register: add F-009 to `Directory.Read.All` `used_by` and FR-012, FR-015 to `requirement_ids` (human-owned file) | Register owner (a person) | Carried, not a blocker (plan feedback 1) | Open, for its human owner |

No waiver (F13) is needed: with DEC-F009-04 option (b), no approved requirement is breached.

### Carried checks (plan feedback 1, "Carried, not blockers")

| Check | State | Owner and gate |
|---|---|---|
| Contract parse (JSON and YAML) | **Not run** in this pass. The product owner asked for a node parse of the contracts; every `node` and `python3` command was refused by this session's permission settings (Observed, 2026-12-04). Command for a person: `node -e 'const fs=require("fs"),Y=require("yaml");for(const f of fs.readdirSync("specs/009-joiners-movers-and-leavers/contracts")){const t=fs.readFileSync("specs/009-joiners-movers-and-leavers/contracts/"+f,"utf8");if(f.endsWith(".json"))JSON.parse(t);else if(f.endsWith(".yaml")){const d=Y.parseDocument(t);if(d.errors.length)throw new Error(f+": "+d.errors[0].message)}console.log("OK",f)}'` | A person before G3 approval; then G7 with the product CI |
| Spectral lint of the OpenAPI files | Not run; carried to G7 with the product CI, as for F-006, F-007 and F-010 | Product CI, G7 |
| Checklist stage | Skipped by product-owner decision (speed-up D, 2026-12-03). `checklists/requirements.md` is the spec-stage list | Product owner |
| P-04 register entry | For its human owner | Register owner |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `confirmMembership` and the membership record | FR-002 to FR-007, FR-010 | Token expiry alone fails the hour (R-01) |
| Directory pick-up on a timer in the backend | FR-012, FR-013 | F-012 job with a store: more parts, per-run alerts (R-02) |
| `diffMemberships` and `permission.change` | FR-011 | None: events are required |
| Pick-up health on its own timer | FR-025, Story 4 sc. 6, FR-013 | F-012's support alert: fires per run, not per outage (G2 note 3); sharing the pick-up's timer misses a stopped pick-up |
| `supportAccessFor` | FR-026, FR-028 | Hub group for support admins: contradicts FR-026 |
| `listGroupMemberAccounts` | FR-012, FR-015 | `listGroupMembers` lacks account state; `listUsers` reads the whole tenant |
| `getUserAccount` | FR-003, A-04 (plan feedback 1 item 6) | Accept 403 for a disabled leaver with no group: product owner chose to keep disabled accounts |
| Job-control relay | FR-001, FR-002, P7 (DEC-F009-04 (b)) | Token-group decisions until expiry: breaches FR-002; a second record in the background service: more parts |
| `iat` from the verifier; one web retry | FR-004, FR-006 (gains) | Wait for expiry: up to 90 min (R-01) |
| Identity mock change route, intakes, PAM hook | FR-014, FR-017, FR-027 | None: required by SIM 5.16 and SIM 5.3 |
| Profile `directoryPickup`, `jobControl` | FR-007, FR-025, NFR-ARC-10; DEC-F009-04 (b) | Constants: break P16 and NFR-ARC-10 |
| Generator extension and answer key | FR-019 to FR-024 | Hand-written data: forbidden |

Nothing without a requirement remains.

## Complexity Tracking

No Constitution Check violation; nothing to justify.

## Proposed change to `docs/architecture/architecture.md`

Made in this step (plan-context rule) and updated for plan feedback 1: section "F-009 joiners, movers and leavers"
with the context and container deltas, trust boundaries TB1 to TB7, six text sequences each with failure paths
(Sequence 1 sets `readAt` at the run start; Sequence 4 runs on the health timer, with the stopped case; Sequence 6
is the job-control relay), processing-location rows and rollback. A person approves it with G3.

## Size for the tasks stage

Plan feedback 1 asks for about 60 tasks at most. **Estimate** (Proposal): about 55 to 60, by story: directory
pick-up and record (about 10), confirmation and web (about 8), events and health (about 8), CON-01 and identity
mock (about 9), support access on records and documents (about 6), job-control relay (about 5), generator and pack
(about 8), wiring and scenarios (about 5). If the tasks stage finds it larger, the proposed split is to move
**Story 6, support elevation** (FR-026 to FR-029, TS-F009-ELV-01 to ELV-08, MCK-05, the PAM bridge and FR-019 item
10) to a follow-up feature. It is self-contained and fails closed without it (a support administrator with no
check gets nothing). The job-control relay stays in F-009, because without it an administrator leaver keeps job
control past the hour (plan feedback 1, Blocking 2). A person decides at G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved 2026-12-04 | `78b6708d75b2` |
| `governance/approvals/009-joiners-movers-and-leavers/G2.yaml` | 2026-12-04 | `5870d782f89c` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 (merged) | `bf37ec6834ed` |
| `specs/004-sign-in-with-entra/connector-specification-con-01.md` | F-004 | `741308140701` |
| `specs/004-sign-in-with-entra/mock-specification-identity.md` | 1.0.0 | `67eda0b535e1` |
| `sdd/F-006:specs/006-access-model/spec.md` | F-006 (approved; revise round) | `96fd3dc3aafd` |
| `sdd/F-006:specs/006-access-model/plan.md` | F-006 | `8a189013054f` |
| `sdd/F-006:specs/006-access-model/contracts/access-model-port.md` | F-006 | `0c02acc2b8bc` |
| `chore/sdd-factory-setup:specs/007-document-store-connector/plan.md` | F-007 (merged on base) | `c8c160772b3f` |
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 (merged) | `99176c4147c3` |
| `specs/008-audit-labels-security-monitoring/plan.md` | F-008 | `1e013d676179` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.1.0 | `e9ac2dac18a8` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 (merged) | `c5c7fc6d6cfa` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 (merged) | `cd55dda472ea` |
| `services/bff/src/auth/auth-decision.ts` | F-004/F-010 | `7543eefdac82` |
| `connectors/entra-directory/directory-connector.ts` | F-004 | `f035aa6682e5` |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `packages/security-domain/src/elevation/active-check.ts` | F-008 | `620bf543b8bb` |
| `packages/security-domain/src/settings.ts` | F-008 | `7cd5baa4dff8` |
| `mocks/identity/status-route.ts` | 1.0.0 | `43983de308de` |
| `mocks/scenario-engine/event-catalogue.ts` | F-043 | `0799493726f0` |
| `mocks/sys-012-privileged-access/state.ts` | F-008 | `783d39377855` |
| `infra/profiles/ust-internal.proposed.profile.json` | F-011 | `9a65edb2c415` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
| `sdd/F-006:services/background/src/adapters/access-decision-source.ts` | F-006 | `cf8787d65c0a` |
| `services/background/src/adapters/dataverse-outbox.ts` | F-008 | `e2995e3b21f3` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-001-elevation-record-and-outbox-in-dataverse.md` | F-008 | `bc41b2e294f5` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `apps/web/src/features/sign-in/sign-in-messages.ts` | F-004/F-010 | `202b95e88ede` |
| `specs/009-joiners-movers-and-leavers/review/plan-feedback-1.md` | Plan feedback 1 | `1d41fcda9179` |
| `specs/009-joiners-movers-and-leavers/reviews/plan-review.md` | Pass 1 | `470ef7a857b4` |
| `prompts/plan-context.md` | Planning context | `11be95e967fb` |
| `prompts/apply-feedback.md` | Apply feedback | `47bed2215f50` |
| `prompts/author-self-check.md` | Plan list | `1bc0523273b1` |

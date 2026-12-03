# Implementation Plan: Access Model

**Branch**: `sdd/F-006` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md) (G2 approved 2026-12-03 at `1edfa82b8ac9`, `governance/approvals/006-access-model/G2.yaml`; **now `96fd3dc3aafd`**: three sentences were added after plan feedback 1 and are listed in `checklists/spec-changes.md` for re-approval at G3; the G2 carry-ins are settled in this plan, see "G2 carry-ins")

**Input**: Feature specification from `specs/006-access-model/spec.md`

**Revision**: plan feedback 1 applied (`review/plan-feedback-1.md`, product owner under WVR-001, 2026-12-03). Four blocking findings, four open items and six worth-fixing items are decided there and carried through this plan, the data model, the contracts, the threat model, the tests and the checklists. The G2 spec text changed in three places to match those decisions (FR-012, FR-017, FR-031; listed in `checklists/spec-changes.md`, re-approved at this gate). The impact on other files is in `review/impact.md`.

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with date), **Proposal** (this plan's, for a person to confirm at G3), **Assumption**, **Observed** (checked in this checkout on 2026-12-03). Every open choice is a named decision `DEC-F006-nn` with an owner and a gate ("Decisions and waivers"); none is marked satisfied.

## Summary

**Source**: FR-001 to FR-038, NFR-001, NFR-002. The hub decides every request on the signed-in user's roles, the action, the record's scope and sensitivity, and the user's scopes, clearance and column profile, all worked out from the token's `groups` claim and seven settings rows (D2). F-006 adds:

1. **`packages/access-model/`** — one pure access decision (role rights as a table, visibility, hidden fields, link rule, scope-change rule, self-grant rule, logged-read rule, receipts, allowed areas, impact preview), used by the BFF and the background service (FR-011, research R-01);
2. **BFF access layer** `services/bff/src/access/` — reads the settings per request, wraps F-005's records gateway so every record route decides, masks, logs and sends security events; four HTTP routes groups: allowed areas, settings (with impact preview), record scope change, access log and access report (`contracts/access-bff.openapi.yaml`);
3. **access settings** as seven rows of F-005's `srih_setting` table, named `identity.hubGroupRoles`, `identity.hubGroupScopes`, `identity.hubGroupClearances` and four `access.*` keys (R-02, G2 note 2), with `services/bff/src/auth/hub-roles.ts` (`rolesHeldBy`);
4. **the access log** — a new append-only table `srih_accesslogentry`, one logical entry per request (linked entries when a request holds more than 100 ids, so every id is held), written by the **backend service identity** so that a refusal of a user with no role is logged too, store-set time and writer, the acting user in its own field, readable by the compliance reviewer only (R-03), and security events through the `SecurityEventSender` port (R-06): the four of SC-016 (`record.read`, `record.export`, `access.denied`, `permission.change`) and, for a repair, the existing SIM 5.2 type `admin.action` with `action=repair_restore` or `action=repair_map_group` in `detail` (no new event type; **Decision**, tasks feedback 1 item 2; F-008's format unchanged, convergence feedback 1);
5. **scope and sensitivity change** — one bound store action that moves a record, its children and its links in one transaction and holds an `IncompleteMove` for each linked Document until F-007 completes it (R-07; mock rule RS-14; data-model §13);
6. **the records mock's copy** extended (RS-09, RS-10 changed; RS-14, RS-15 new) and **the background service** switched from the F-012 stand-in to the real role rule (FR-025);
7. **test data** — one seeded user set derived from the identity seed with eight new team groups, the answer key's access expectations, CON-08 plants re-pointed, pack 2.4.0 and 24 seeds re-derived (FR-019 to FR-024; F-008 already took 2.3.0, see DEC-F006-05).

The real Dataverse solution (tables, security roles, column security profiles, the bound action) is built by the backlog feature F-005 DEC-F005-02 placed before the first sandbox run; until it exists, access evidence is simulated early warning only (P7, P18).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `ajv` 8.17.1, `ajv-formats` 3.0.1, `yaml` 2.8.0, `jose` 6.2.19 (all **Observed** in `package.json`). **F-006 adds no dependency.**

**Storage**: none in the hub process. Settings and records are rows in the record store (SYS-006) reached through CON-08 as the signed-in user; the access log is written to the same store through CON-08 by the backend service identity (create only; DEC-F006-20); in simulated mode, in the records mock's per-run memory (F-002 ADR-002). The only in-process state is the one bounded queue of R-05 and AM-14 (at most 50 metadata-only entries: a late repair entry or a general-read entry waiting to be written).

**Testing**: Vitest unit (pure rules, no network, BE-22), contract (every BFF reply validated against `access-bff.openapi.yaml` refusing undeclared properties; overlay merge test), integration (BFF + CON-08 + records mock per seeded user), security (role matrix, canary sweep, ring-fencing pack, log immutability, injection of role/scope in body), generator (counts, reconcile). Detail: test-strategy.md.

**Target Platform**: developer workstation and the CI runner (simulated mode). Sandbox mode and the platform match check are run by a person against the UST simulation tenant.

**Project Type**: shared library, backend-for-frontend routes, background-service adapter, test-only mock extension, build-time generator extension.

**Performance Goals**: no approved source sets a budget for the decision itself (spec NFR note). Measured at simulated scale: decision and masking add one settings read (one store call) per request; P-ACC-01 reports it as early warning (nfr-verification-plan.md).

**Constraints**: synthetic data only; act as the signed-in user; no new Graph permission (D2); no per-request directory call; fail closed; no field value in any log or event.

**Scale/Scope**: 9 roles × 6 actions × 4 classes; 44 seeded hub users: the 43 `hub_user_active` accounts, the 2 board report readers (no-role group) among them, plus the 1 `no_hub_group` account (D4; **Observed** in `sys-001`, tasks feedback 1 item 5); 4 CON-08 plants; 40 pack canaries and 12 N2 canaries plus 2 hub-wide canaries (one `sensitive`, one `restricted`); 24 seeds re-derived.

**Commands** (existing, **Observed** in `package.json`; one added):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds and answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Start all mocks | `npm run start:local` |
| Ring-fence probe (F-043) | `npm run probe` |
| **New**: platform match check (simulated; sandbox run by a person) | `npm run check:access-platform -- --mode simulated` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0 and re-checked after Phase 1.* Every principle of constitution **1.2.0** (in force on this branch since merge `cc39da7`; approved at G1 on 2026-12-03, `governance/approvals/project/G1.yaml`; it changes only P6 and P7 from 1.1.1, so the other rows stand as checked at G3), mapped to its control in `governance/gates/gate-catalogue.yaml` v2.7.0 and where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a test | "Requirement-to-design map"; test-strategy.md | PASS at G3; GTE-SPEC-02 is checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One package, one rule per file; rights as a table; rule ids AM-01 to AM-12 and RS-14, RS-15 named in code and tests | Project Structure; data-model.md §3, §7 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution | No catalogue control | Reuses `srih_setting`, CON-08, the records gateway and the generator; one new table, one bound action, no new service or dependency | "Simplicity check" | PASS, reviewed by E06 (no control to cite) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-ARCH-02, GTE-INT-05 | Web app → BFF → CON-08 only; no direct call; `packages/access-model` imports only `packages/canonical-model` | "Integration decisions"; architecture views | PASS; a layering rule for `packages/access-model/` is asked of the tech lead (DEC-F006-18), not required for P4 to pass |
| P5 Contracts before implementation | GTE-ARCH-03 | Five contract files written before code | `contracts/` | PASS subject to Spectral lint (not run in this session) |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | Signed-in user on every store call for records and settings; **two narrow exceptions use the BFF's backend service identity (a managed identity: no secret, no Graph scope): create-only on the access log (AM-13) and count-only for the impact preview (RS-17)**, both refused to a user token and tested (T-LOG-11); roles only from the token | contracts; threat-model.md S-26, S-27 | PASS under **constitution 1.2.0 P6** ("System-owned records ... (audit events, access-log entries and the security-event outbox) are written by a listed service identity with create-only rights. A count-only query that returns no record content may use the same identity. Each use is listed in the plan's Constitution Check and refused to user tokens."). Uses listed: (1) create-only access-log entries (AM-13, DEC-F006-20); (2) count-only impact preview (RS-17, DEC-F006-12); (3) security events reach F-008's create-only outbox through F-008's own `enqueueSecurityEvent` (**Observed** `packages/security-domain/src/events/outbox.ts`; F-008's use, not a new F-006 identity). Each is refused to a user token (T-LOG-11). Business records stay as the signed-in user; no Graph scope added (**Decision**, tasks feedback 1 item 0) |
| P7 One access rule on every surface | GTE-RF-01 | One decision module for BFF and background service; ring-fencing test pack lists every surface that exists and F-008's three | ring-fencing-residency.md; test-strategy.md | PARTLY, a condition to read as such: simulated early warning only; GTE-RF-01 is `not_built`; real evidence needs the Dataverse solution feature (DEC-F005-02). 1.2.0's fail-closed rule is met: missing settings grant nothing (AM-10, FR-028); a record with no readable scope or level is visible to nobody (data-model §6, stricter than the most restrictive level) and its drop is written as the payload-free `access.mismatch` diagnostic, which records why (T051, T059) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | D12 drafted (opinion fields, logging of who read what); no AI runs; build-time writing under WVR-002 | privacy-assessment.md | PASS for G3 evidence; the compliance owner decides the assessment |
| P9 Data and processing stay in Australia | GTE-RES-01 | Every component's location recorded; no new region or service | "Processing location"; ring-fencing-residency.md | PASS (check_residency.py not run in this session) |
| P10 Test first, synthetic data | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Failing test before code per task; all test data from the generator | test-strategy.md | PASS at plan; GTE-TEST-01 parity job is `not_built` |
| P11 Resilience and clear failure | No catalogue control | Fail closed on unusable settings; `log_unavailable` stops the action; port failure never undoes a log entry; repair gap flagged | research R-05, R-09; "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | No budget exists for the decision; page and search budgets are measured by F-013 and F-036 | nfr-verification-plan.md | NOT APPLICABLE as a gate here: no approved budget; P-ACC-01 is early warning |
| P13 Accessibility | GTE-A11Y-01 | No screen (the menu is drawn by F-010; admin screens F-034) | — | NOT APPLICABLE: no user interface |
| P14 Cost is a design input | GTE-COST-01 | Cost model; no new licence; LIC-003 quantity named for the log | cost-model.md | PASS |
| P15 Approved technology only | GTE-ARCH-04 | No new dependency, service or product | research R-17 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Group mappings, ring-fenced scopes, hidden fields and column-profile holders are settings; placeholders marked (A-02, A-03) | data-model.md §5 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains an F-006 section with views and six sequences with failure paths | docs/architecture/architecture.md (F-006 section) | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-08 and CON-01 reused; records mock extended (RS-14, RS-15); identity mock seeded with team groups; live refused | connector-impact.md | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Nothing sent outside; security events go to F-008's port only | "Integration decisions" | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Settings and log in Dataverse; the BFF keeps no copy of a record (the pending list holds metadata only) | research R-02, R-03 | PASS |

**Post-design re-check**: no breach; no waiver needed. Two rows are not plain PASS and the approver reads them as conditions: **P7** (simulated only until the real Dataverse solution exists) and **P12** (no budget to test against). **Decision** (plan feedback 1, item 14): P7 (partly) and P12 (not applicable) are accepted as stated conditions.

## Cross-feature dependencies

**F-004 Sign in with Entra ID** (spec `e47ecd0ebdc5`, plan `bf37ec6834ed`). Consumed: `decideAuthOutcome` and `checkHubGroups` (unchanged, run first); the token's `groups` claim and the fail-closed rule for a missing claim (F-004 FR-034); the environment profile and its schema; the identity mock and `sys-001`. **Needed and not provided**: (a) a place for the repair administrator group: one **optional, additive** property `identity.repairAdministratorGroupId` in the environment-profile schema that the BFF loads from `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` (**Observed**, `environment-profile.ts:11`). Adding an optional property is not breaking (API-10), but the file is F-004's merged contract, so it is a **change request on F-004's contract** (DEC-F006-10, ADR-001). **Decision** (tasks feedback 1 item 4, G4, under WVR-001): approved as an additive minor change. F-010, ahead of this feature, moves the schema to 1.1.0; F-006 takes the next minor, **1.2.0**. If F-010 has not merged when T073 runs, T073 edits the file in place and states 1.2.0, and the coordinator reconciles the version at merge. This plan does not edit the file; T073 does; (b) team groups in `sys-001`: added by F-006's generator extension; (c) a token with too many groups (overage, CHK030): the app registration is configured to emit only the groups assigned to the app, so no Graph call is needed; a second change request on F-004 for the architect at G3, with no code in F-006 (until it is done an overage token fails closed, F-004 FR-034).

**F-005 Record store connector and data model** (spec `92a4e3930a25`, plan `412609e38497`, data model `867e12f0f8bb`). Consumed: CON-08 and its port, the records gateway, the canonical model and `table-rules.ts`, the `srih_setting` table (DEC-F005-01), change history, the records mock and RS-01 to RS-13, the link rule and composite scope (Q8, D1). **Needed and not provided**: a way to change scope or sensitivity (DEC-F005-06 hands it here: R-07), a log table (R-03), roles on personas (R-16). All are added by F-006 as **extensions**: a port operation, a table rule `append-only-log`, a contract overlay `record-store-access.openapi.yaml` read together with F-005's file (F-005's contract is not edited), and mock rules RS-14 and RS-15.

**Also consumed (not "Depends on", but on this branch)**: F-002 shared result and error types; F-003 generator, seeds and answer key; F-012 background service ports (FR-025); F-043 `DoorId` and the probe (FR-035).

**F-008 is merged on this branch** (merge `cc39da7`; tasks feedback 1 item 0: A-10 no longer applies to F-008). **Observed**: it declares no `SecurityEventSender`; events enter its outbox through `enqueueSecurityEvent` (`packages/security-domain/src/events/outbox.ts`), whose builder accepts only the ten SIM 5.2 types (`packages/security-domain/src/events/security-event.ts`), so F-006's sender is an adapter over it (T022); it uses the F-006 role identifiers `support_admin`, `compliance_reviewer` and `hub_administrator` (`services/bff/src/api/elevation-routes.ts:16-17`, `data/synthetic/pack-additions-types.ts:6`); only the requester may end their own elevation early, and anyone else gets F-008's not-found reply, logged as a refusal (`packages/security-domain/src/elevation/end-early.ts:18`, `elevation-routes.ts:233-243`); `data/synthetic/staff-accounts.ts` exists.

**Expected by others, not on this branch (A-10)**: F-010 (`identity.hubGroupRoles`, `hub-roles.ts`) and F-007 (documents; held moves). F-006 creates the names F-010 expects (G2 note 2) and declares only the port shape it calls (DEC-F006-06). The tech lead sequences merges on `mocks/shared/persona.ts`, `data/synthetic/`, `packages/canonical-model/table-rules.ts` and the environment profile schema.

**Merge order with F-010 (plan feedback 1, item 12; stated again in the G3 pack).** F-010 is ahead of F-006. It creates the setting `identity.hubGroupRoles` and `services/bff/src/auth/hub-roles.ts`, keyed by the F-006 role identifiers (`contracts/role-identifiers.json`) with the shape `[{ groupId, roles }]` (data-model §5; `rolesHeldBy(tokenGroups, hubGroupRoles)`, port §2). **If F-006 builds first, it creates exactly that shape and that file name**, so the merge has nothing to reconcile: whichever lands second imports the other's file and adds nothing to it. If F-010's merged file differs in any field name, that is a stop for the tech lead, not an edit by F-006. Owner: tech lead; gate: before G5.

**F-007 held moves (item 13).** F-007's open item OI-06 asks what a person sees while a record's documents are still to be moved. F-006 stores one held `IncompleteMove` per linked Document (data-model §13, ADR-006, DEC-F006-21) and a Document reply shows `moveStatus: moving` until F-007 completes it. F-007's spec is not on this branch (**Observed**), so the field names are a Proposal that F-007's plan confirms.

**New shared modules named for later features**: `packages/access-model/` (the one access decision: F-007, F-013, F-019, F-027, F-032, F-035 call it); `services/bff/src/access/access-controlled-records.ts` (the only way BFF code reaches records); `contracts/role-identifiers.json` (F-008).

## Project Structure

### Documentation (this feature)

```text
specs/006-access-model/
├── plan.md                       # this file
├── research.md                   # Phase 0 (R-01 to R-17)
├── data-model.md                 # Phase 1
├── quickstart.md                 # Phase 1
├── contracts/
│   ├── access-bff.openapi.yaml           # BFF routes added by F-006
│   ├── record-store-access.openapi.yaml  # overlay on F-005's Web API slice (log table, bound action)
│   ├── access-model-port.md              # in-process interfaces
│   ├── access-settings.schema.json       # the seven setting values
│   ├── access-answer-key.schema.json     # seeded hub users and access expectations
│   └── role-identifiers.json             # FR-033, shared with F-008
├── architecture/
│   ├── ADR-001-access-settings-as-setting-rows.md
│   ├── ADR-002-append-only-access-log-table.md
│   ├── ADR-003-scope-change-as-one-store-action.md
│   ├── ADR-004-one-user-set-from-identity-seed.md
│   ├── ADR-005-one-access-decision-package.md
│   └── ADR-006-held-move-of-a-document.md
├── connector-impact.md           # D11/D15 deltas for CON-08, CON-01, records mock, identity mock
├── threat-model.md               # D04
├── privacy-assessment.md         # D12
├── ring-fencing-residency.md     # D14
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
└── cost-model.md                 # D13
```

### Source Code (repository root)

```text
packages/access-model/                 # NEW shared module (pure; imports packages/canonical-model only)
  ├── vocabulary.ts                    # RoleId, Action, KindClass, Scope, Receipt, RefusalReason (data-model §1)
  ├── role-rights.ts                   # the FS §2.2 table as data (data-model §3)
  ├── kind-classes.ts                  # table → class (data-model §2)
  ├── settings.ts                      # checkSettings (AM-08, R-09)
  ├── user-access.ts                   # accessOf (§6)
  ├── visibility.ts                    # canSee, linkScopeOf (AM-04, AM-06)
  ├── decide-action.ts                 # decideAction (AM-01 to AM-03)
  ├── scope-change.ts                  # decideScopeChange (AM-07)
  ├── settings-change.ts               # decideSettingsChange (AM-08, AM-09)
  ├── logged-read.ts                   # loggedReadOf (AM-11)
  ├── areas.ts                         # areasFor (FR-007)
  └── impact-preview.ts                # previewSettingsImpact (R-12)
services/bff/src/
  ├── auth/hub-roles.ts                # NEW rolesHeldBy (G2 note 2)
  ├── access/                          # NEW
  │   ├── access-settings-reader.ts
  │   ├── access-log.ts                # on CON-08 with the service identity; linked entries; bounded queue of 50 (R-05, AM-13, AM-14)
  │   ├── security-events.ts           # builds SIM 5.2 events; calls the port
  │   └── access-controlled-records.ts
  └── api/                             # NEW routes: me-access-route.ts, access-settings-routes.ts,
                                       #   scope-change-route.ts, access-log-routes.ts
services/background/src/
  ├── domain/ports/access-decision-source.ts   # NEW (FR-025)
  └── adapters/access-decision-source.ts       # NEW, uses packages/access-model
connectors/record-store/port.ts        # + changeScopeAndSensitivity, appendAccessLogEntry, countRecords (the last two for the service identity only)
packages/canonical-model/              # + accesslogentry and incompletemove schemas; table rule append-only-log
mocks/record-store/                    # access-rules.ts (RS-09, RS-10 from settings), record-rules.ts (RS-14, RS-15),
                                       #   description.ts (rules and left-out list)
mocks/shared/persona.ts                # personas carry groupIds; access derived from seeded settings
data/synthetic/                        # directory groups, derive-seeded-hub-users.ts, seeded-users.ts → loader,
                                       #   access answer key, plants re-pointed, reconcile step, pack 2.4.0
scripts/access/check-platform-match.ts # NEW (FR-037)
tests/{unit,contract,integration,security}/access-*.test.ts
tests/stand-ins/test-security-event-sender.ts   # NEW, test-only
```

**Structure decision**: extend F-002 to F-005 and F-012; no new service. Product code never imports `mocks/` (`product-code-never-imports-mocks`, **Observed**). The records mock does not import `packages/access-model` (R-16).

## Backend design (one request, in order)

1. F-004 steps 1 to 6 unchanged (token, mock-token guard, verifier, scope, guest, hub group).
2. Read the seven settings rows as the user (`AccessSettingsReader`, one store call, no cache). Unusable → AM-10.
3. `accessOf(token.groups, settings, token.oid)`; no role → AM-01: **403, and the refusal entry is written by the backend service identity** (AM-13: create-only, `actingUser` from the verified token, receipt `role`), then `access.denied` is sent. Logging never depends on the caller's rights, so a user with no role, or with no hub group, is logged exactly like any other refusal. `recordTable` and `recordIds` are checked against the table-name and uuid patterns before they are written; a value that does not match is written as `invalid:<length>` (AM-15), and the receipt is the same.
4. Route-specific decision (`decideAction`, `decideScopeChange`, `decideSettingsChange`, with `mode` normal or repair); a body or query naming a role, scope, clearance or user is refused 400 by the contract (undeclared property) and never read (BE-09).
5. Store call as the user through CON-08; second check and masking of every row.
6. Log entry written by the service identity (before the reply; split into linked entries over 100 ids). Failure → `503 log_unavailable`, nothing returned or changed, **except** (a) the repair (R-05) and (b) a general read, whose entry goes to the bounded queue and is retried; a full queue fails closed (AM-14).
7. Security event through the port (after the entry; failure is a diagnostic).
8. Reply.

## Requirement-to-design map

| Requirement | Plan section / component | Verification (test-strategy.md) |
|---|---|---|
| FR-001 | `role-identifiers.json`; `identity.hubGroupRoles`; `rolesHeldBy` | T-ROLE-01, T-ROLE-02 |
| FR-002 | AM-01 in `decideAction`; BFF step 3 | T-ROLE-03; SC-002 |
| FR-003 | BFF steps 3 to 5; six actions in `role-rights.ts`; contract refuses undeclared body properties | T-ACT-01, T-INJ-01 |
| FR-004 | `role-rights.ts` (data-model §3); `kind-classes.ts` | T-ACT-02 (role matrix from answer key); SC-001, SC-017 |
| FR-005 | AM-03 (`submittedBy`) | T-ACT-03 |
| FR-006 | rights table rows for administrator, reviewer, support; reference rows `view` for all | T-ACT-04, T-ACT-05, T-ACT-06 |
| FR-007 | `areasFor`; `GET /api/v1/me/access` | T-AREA-01 |
| FR-008 | `canSee`; `AccessControlledRecords` on read, list, search, changes, export; same 404 | T-VIS-01, T-CAN-01; SC-003 |
| FR-009 | clearance per scope (§6), **tested for every scope, hub-wide included** (`hubWideClearance`); owning-team rule in `checkSettings` | T-VIS-02, T-VIS-03, T-CAN-02, T-SET-03 |
| FR-010 | `access.hiddenFields`, `access.columnProfileRoles`; masking step 5; search excludes hidden fields (store) | T-MASK-01 to T-MASK-03; SC-004 |
| FR-011 | one package used by BFF and background service; ring-fencing pack surface list | T-ONE-01, T-RFP-01 |
| FR-012 | `PUT /api/v1/access/settings/{key}`; seven rows; next-request effect; log with hashes; AM-08 refuses a change that leaves no group mapped to `hub_administrator`; `GET /api/v1/access/settings` is administrator-only | T-SET-01 to T-SET-04, T-SET-06, T-SET-07; SC-005 |
| FR-013 | AM-07; `POST /api/v1/records/{table}/{id}/scope-change` | T-SCH-01 to T-SCH-03 |
| FR-014 | bound action; RS-14; `linkScopeOf`; one held `IncompleteMove` per linked Document (data-model §13) | T-SCH-04, T-SCH-05, T-SCH-06; SC-008 |
| FR-015 | `AccessLog.write` (backend service identity, AM-13) for export, create, change, archive, settings, scope change, repair, refusal (a user with no role included) | T-LOG-01, T-LOG-10, T-LOG-11 |
| FR-016 | AM-11 `loggedReadOf`; `adminRole=` | T-LOG-02, T-LOG-03; SC-006 |
| FR-017 | `srih_accesslogentry` fields; RS-15; write-before-reply; repair exception; bounded-queue exception for a general read (AM-14); recordTable and recordIds validated (AM-15) | T-LOG-04 to T-LOG-07, T-LOG-12, T-LOG-13, T-RCP-03; SC-007 |
| FR-018 | `GET /api/v1/access-log/entries`; linked entries so every id is held; `POST /api/v1/access-log/exports` pages by continuation token (10,000 is the page size, no entry dropped) | T-LOG-08, T-LOG-14, T-EXP-01 to T-EXP-03 |
| FR-019 | generator: team groups, `derive-seeded-hub-users.ts`, reconcile step, counts | T-GEN-01, T-GEN-02; SC-017 |
| FR-020 | count test of data-model §11 | T-GEN-03; SC-009 |
| FR-021 | answer-key `accessExpectations` | T-KEY-01 |
| FR-022 | plants re-pointed | T-KEY-02 |
| FR-023 | pack 2.4.0; 24 seeds re-derived | T-GEN-04; SC-010 |
| FR-024 | F-003 safety checks on the new data | T-GEN-05 |
| FR-025 | `AccessDecisionSource` in the background service | T-BG-01; SC-011 |
| FR-026 | records mock RS-09, RS-10 changed, RS-14, RS-15; description | T-MCK-01, T-MCK-02 |
| FR-027 | ring-fencing pack `tests/security/access-ring-fencing-pack.test.ts` with surface list | T-RFP-01 |
| FR-028 | AM-10; repair group; repair route; AM-16 (only restore or map the repair group) | T-FC-01, T-FC-02, T-FC-03, T-FC-04; SC-012 |
| FR-029 | store counts; BFF refuses filter or sort on hidden field | T-CNT-01; SC-013 |
| FR-030 | `log-read` entries | T-LOG-09; SC-014 |
| FR-031 | AM-09 (including a hidden-field or ring-fenced change that widens the administrator's own access); AM-16 is the only exception | T-SET-05, T-SET-08, T-FC-03, T-FC-04; SC-014 |
| R-12 (impact preview, G2 note 3) | `previewSettingsImpact`; count-only queries by the service identity; user totals null in production | T-IMP-01, T-IMP-02 |
| FR-032 | `accessOf` from token groups only; no directory call | T-TOK-01, T-TOK-02; SC-012 |
| FR-033 | `role-identifiers.json`; test that every list uses it | T-ROLE-02; SC-016 |
| FR-034 | `security-events.ts`; port after entry | T-EVT-01, T-EVT-02; SC-016 |
| FR-035 | `adminRole=`, `door=...;requestId=...` | T-EVT-03 |
| FR-036 | ring-fencing pack entries for elevation, access report, end early | T-RFP-02 |
| FR-037 | `check-platform-match.ts` | T-PLT-01 (simulated); SC-019 sandbox, by a person |
| FR-038 | receipts (data-model §1); reviewer-only table | T-RCP-01, T-RCP-02; SC-018 |
| NFR-001 | all suites offline | T-OFF-01 |
| NFR-002 | refusal cases per reason | T-REF-01; SC-015 |
| SC-001 to SC-019 | as listed against the FRs above | test-strategy.md, SC table |

## Architecture views

Container view (simulated mode). Sequences for each new flow, with failure paths, are in `docs/architecture/architecture.md` (F-006 section).

```mermaid
flowchart LR
  web["Web app (apps/web)\nmenu from /me/access (F-010)"] -- "user token, request id" --> bff["BFF\nservices/bff: F-004 auth → access layer"]
  bff -- "decide" --> am["packages/access-model\n(pure)"]
  bg["Background service\nservices/background"] -- "decide (job actions)" --> am
  bff -- "settings read, records, log reads\nas signed-in user;\nlog writes and impact counts as\nbackend service identity" --> con["CON-08\nconnectors/record-store"]
  bg -- "settings read as caller" --> con
  con -- "HTTPS ≥ TLS 1.2, mock token" --> mock["Records mock\nRS-09/10 from seeded settings,\nRS-14 action, RS-15 log table"]
  con -. "delegated token, sandbox (person)" .-> dv["SYS-006 Dataverse\n(UST simulation tenant)"]
  bff -- "after the log entry" --> port["SecurityEventSender port\n(F-008; test stand-in here)"]
  idm["Identity mock (CON-01)\ntoken groups incl. team groups"] -- "token" --> web
  gen["Pack generator 2.4.0"] -- "sys-001 groups, sys-006 settings rows" --> mock
  gen -- "seeded hub users, access answer key (tests only)" --> tests["Test suites"]
```

**Trust boundaries**: (1) Browser ↔ BFF: the token is the only source of identity; body or query values for role, scope, clearance or user are refused. (2) BFF ↔ access-model: in-process, pure. (3) BFF ↔ CON-08 ↔ store: network, TLS ≥ 1.2, delegated token for records and settings; the store enforces again. The BFF's **backend service identity** crosses the same boundary for two calls only (create an access log entry; count for the impact preview) and the store refuses it everything else. (4) BFF → `SecurityEventSender`: one-way, no field values. (5) Answer key: tests only.

## Integration decisions

**Source**: IA-01 matrix; `integration-catalogue.yaml` SYS-006 and SYS-001.

| Touchpoint | Target | Connector | Pattern | IA-01 row that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read the seven access settings per request | SYS-006 | CON-08 | BFF + connector | "Must hub access rules be applied": yes | Records mock (F-005), seeded rows added | Evo-Sim (person) | F-005 Web API slice | docs §F-006 seq. 1 |
| Records with decision, masking and logging | SYS-006 | CON-08 | BFF + connector | as above; "Sensitive or higher, or ring-fenced" | yes | Evo-Sim | F-005 slice | seq. 1, 2 |
| Write access log entries (backend service identity, create only); read them (compliance reviewer, as the user) | SYS-006 | CON-08 | BFF + connector | data class `security` | RS-15 added | Evo-Sim | `record-store-access.openapi.yaml` | seq. 1, 2, 5 |
| Count-only read for the impact preview (backend service identity) | SYS-006 | CON-08 | BFF + connector | as above; no row returned | RS-17 added | Evo-Sim | `record-store-access.openapi.yaml` | seq. 4 |
| Change scope and sensitivity | SYS-006 | CON-08 | BFF + connector | as above | RS-14 added | Evo-Sim | `record-store-access.openapi.yaml` | seq. 3 |
| Groups claim of the user's token | SYS-001 | CON-01 (F-004) | token only, no call | not a call: no directory call per request (D2) | Identity mock (F-004), team groups added | Evo-Sim | F-004 `bff-auth.openapi.yaml` | seq. 1 |
| Security events | F-008 port | none here (CON-13 is F-008's) | in-process port | not an integration in F-006 | test stand-in | — | `access-model-port.md` §5 | seq. 1, 4 |

### Direct calls (NFR-INT-06)

None. The web app calls only the BFF.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

No Microsoft Graph scope is added (D2); `check_graph_scopes.py` has nothing new to check.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| `packages/access-model` (in BFF and background processes) | radar: backend runtime | metadata only (no field values) | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| BFF access layer and routes | radar: backend runtime; LIC-007 | all classes in transit; `security` for the log | as above | Yes |
| Background service adapter | as above | `general`, `security` | as above | Yes |
| SYS-006 Dataverse (settings, log, records; sandbox) | SYS-006 `residency: Australia geography` | all classes | Australia geography | Yes |
| Records mock, identity mock | radar: mock services (simulation only) | synthetic | Loopback | Yes (no hub data) |
| Pack generator, seeds, answer key | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| `SecurityEventSender` sink | F-008 (CON-13 to the client's monitoring tool) | `security` | Decided by F-008 | Not decided here |

## Access design

- **One rule, two layers** (R-01): the hub decides role and action first; the store enforces scope, clearance and column security as the user; the hub checks every returned row again and drops and reports any mismatch.
- **Clearance on every scope** (AM-04, §6): a `sensitive` or `restricted` hub-wide record is refused to a role holder without the clearance, exactly as F-005 RS-09 `canUserSee`; canaries prove it (T-CAN-02).
- **Same reply for hidden and missing** (AM-04): 404 by id; absent from lists, search, counts and change feeds; refused-read log entries identical in receipt (`scope`) and record field (the id as sent if it matches the table-name and uuid patterns, else `invalid:<length>`; AM-15) (R-13).
- **Hidden fields** (AM-05): `null` in every reply and export; never searched; filter or sort on one refused.
- **Settings**: per request, no cache, fail closed; the seven mapping rows reach the browser only through the administrator-only settings route; self-grant refused (AM-09); repair only by the repair group, and in repair only restore-the-last-valid-version or map-the-repair-group (AM-16), each logged as an `access.repair` entry (log action `repair`) and sent as the SIM 5.2 event `admin.action` with `action=repair_restore` or `action=repair_map_group` in `detail`.
- **Scope change**: one transaction in the store; links by the F-005 rule; one held `IncompleteMove` per linked Document; logged with counts.
- **Log**: one logical entry per request (linked entries over 100 ids); written by the backend service identity before the reply (queue exception for a general read, AM-14); immutable; reviewer-only; reads of it logged; the access report export is paged and itself logged.

Detail and refusal tests: ring-fencing-residency.md.

## Threat model summary

Full model: threat-model.md. Top items:

| Threat | Control | Test |
|---|---|---|
| Role, scope or user sent in the body elevates access | Contract refuses undeclared properties; decision uses the token only | T-INJ-01 |
| Settings unreadable → open access | Fail closed (AM-10) | T-FC-01 |
| Administrator grants own account access (also during repair) | AM-09 on every change; in repair only restore or map the repair group (AM-16), each logged and sent as `admin.action` with `action=repair_restore` or `action=repair_map_group` (convergence feedback 1) | T-SET-05, T-FC-03, T-FC-04 |
| Sensitive or restricted hub-wide record read by a role holder with no clearance | Clearance tested on every scope, hub-wide included | T-VIS-03, T-CAN-02 |
| A user with no role is refused and nothing is logged | Backend service identity writes every entry (AM-13) | T-LOG-10, T-LOG-11 |
| Access report export drops entries, or is used to load the log | Paged by continuation token, reviewer only, every page logged, rate limited | T-EXP-01 to T-EXP-03; threat S-28 |
| Log write fails or is flooded | Sensitive or restricted read, export and change fail closed; general read held in a bounded queue; full queue fails closed | T-LOG-07, T-LOG-12, T-LOG-13; threat S-29 |
| Existence of a hidden record leaks through receipt, log, count or 404 vs 403 | One receipt and one reply for hidden and missing; counts over visible rows | T-RCP-02, T-CNT-01, T-VIS-01 |
| Forged log entry (caller sets time or author) | Store-set `createdon`, `createdby`; sent values refused | T-LOG-05 |
| Log changed or deleted | RS-15; no update or delete privilege | T-LOG-06; SC-007 |
| Action completes unlogged | Write before reply; `log_unavailable` | T-LOG-07 |
| Half-applied scope change leaves a child more visible | One store transaction; RS-13 for plain PATCH | T-SCH-04 |
| Field value leaks into a log entry or event | Field allow-list; `detail` grammar pattern; contract test | T-LOG-04, T-EVT-02 |
| A caller-chosen `x-request-id` makes a new event look like a duplicate, so the outbox drops it | Outbox key `access:<logEntryId>:<partNumber>` from a server-generated id per access-log entry, as F-008 does; the request id only in `detail` (**Decision**, tasks feedback 2 item 1) | T-EVT-02 event-key case (T013); threat S-36 |
| A repair goes unnoticed by the security team | The SYS-011 mock raises the single-event alert `access_repair` on `admin.action` with `action=repair_restore` or `action=repair_map_group` (**Decision**, tasks feedback 2 item 5; values from convergence feedback 1 rule 2) | T115; threat S-32 |
| Mock and hub rule drift silently | Both checked against the one answer key | T-PAR-01 |

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| None approved for the decision (spec NFR note) | One extra store call per request (settings), pure decision | P-ACC-01: median and 95th percentile added time over 200 simulated requests, early warning only |
| NFR-PERF-02, NFR-PERF-03 (pages, search) | Include the decision; measured by F-013 and F-036 | Not here |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Settings unreadable or incomplete | Nothing but settings repair | "Your account does not have access" (403) |
| Access log not writable | Reads of non-logged records; general reads logged only for a ring-fenced scope or an opinion field (entry held in the bounded queue of 50, retried; a full queue fails closed) | "log_unavailable" (503) for a sensitive or restricted read, an export, a change, a scope change, and a general read when the queue is full; nothing returned or changed |
| `SecurityEventSender` failing | Everything; the log is the record | Nothing (diagnostic only) |
| Record store down | Nothing (F-005 behaviour) | "unavailable" (503) |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost in this build is zero (local and CI, synthetic data); no new licence; the log adds a quantity to existing line LIC-003 at a client, sized with the Dataverse solution feature. Detail: cost-model.md.
- **Proposed class** (finance confirms): build (new capability); no run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics for `access.mismatch`, `log_unavailable`, `event_send_failed`, `settings_unusable` (BE-20). Production monitoring is F-011; alerts are F-008.
- **Rollback**: revert the feature's merge commit. This removes `packages/access-model`, the BFF access layer and routes, the background adapter, the mock rules RS-14 and RS-15, the overlay contract and the generator extension, and restores pack 2.3.0 (F-008's) with its 24 seeds, the hand-written `seeded-users.ts`, F-008's `staff-accounts.ts` and F-008's six SYS-011 alert rules (the `access_repair` rule goes) in the same revert (all are files in the repository). F-012's administrator check returns to `callerKind` (its own code is restored by the revert). No tenant, store, table or cloud resource is created by this feature, so nothing is migrated back. After a revert the hub again has **no** role and action control beyond F-004's hub-group check; a partial rollback (keeping the log, removing the decision) is not supported because the log needs the decision's receipts.

## Decisions and waivers

The owner of each decision is a role; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. **Plan feedback 1 (2026-12-03) confirmed DEC-F006-01 to -18 as proposed, except where its items 1 to 12 change them; the changed ones say so. "Confirmed" below means confirmed in that feedback; the approval itself is the G3 approval.** DEC-F006-17 is still open by its own terms (next replanning). DEC-F006-19 to -21 are new in this revision and are proposals for G3.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| DEC-F006-01 | Settings as seven `srih_setting` rows, keys `identity.hubGroupRoles`, `identity.hubGroupScopes`, `identity.hubGroupClearances`, `access.*` (R-02, ADR-001). **Merge order**: F-010 is ahead; F-006 creates exactly `identity.hubGroupRoles` `[{ groupId, roles }]` and `hub-roles.ts` if it builds first, so nothing needs reconciling (item 12) | Architect | G3; re-checked G5 | Confirmed (plan feedback 1) |
| DEC-F006-02 | Access log as append-only table `srih_accesslogentry` (R-03, ADR-002), written by the backend service identity (DEC-F006-20) | Architect, security lead | G3 | Confirmed; changed by item 2 (writer) and item 4 (linked entries) |
| DEC-F006-03 | One pure package `packages/access-model`, used by BFF and background service; two layers with the store (R-01, ADR-005) | Architect | G3 | Confirmed (plan feedback 1) |
| DEC-F006-04 | Scope change as one bound store action; RS-13 kept for PATCH (R-07, ADR-003); **[Confirm]** shape before the first sandbox run | Architect | G3; confirm before sandbox | Confirmed (plan feedback 1); the vendor-shape confirmation before sandbox remains |
| DEC-F006-05 | One user set from `sys-001` with eight team groups; pack **2.4.0** (R-08, ADR-004) | Tech lead | G3; version at G4 | Confirmed (plan feedback 1). F-008, merged on this branch, already set the pack to 2.3.0 (**Observed** `data/synthetic/config/pack.json`), so F-006 takes the next minor, 2.4.0. **Decision** (tasks feedback 2 item 8, P-B accepted): pack version 2.4.0; F-007 also targets 2.4.0, so whichever merges second takes 2.5.0 and the coordinator reconciles at merge. **Decision** (tasks feedback 2 item 3, FR-019 MUST): F-008's `staff-accounts.ts` is reconciled to the identity seed by the generator (data-model §11; T026, T034); proposal P-C dropped |
| DEC-F006-06 | Declare `SecurityEventSender` as F-006 calls it; F-008's replaces it on merge (R-06) | Tech lead | G3; merge order before G5 | Confirmed (plan feedback 1). F-008 is now merged and declares no `SecurityEventSender` (**Observed**). **Decision** (tasks feedback 2 item 8, P-A accepted): F-006 keeps its port declaration and its product adapter calls F-008's `enqueueSecurityEvent` (T022). **Decision** (tasks feedback 2 item 1): the outbox key is `access:<logEntryId>:<partNumber>` from a server-generated id, never from the caller (data-model §9; threat S-36). **Decision** (convergence feedback 1, 2026-12-03; G10 restart decision for OI-F006-IMPL-01, option 1): F-006 adopts F-008's merged security-event format **unchanged** and F-008's checks are not widened. `result` is `allowed`, `denied` or `failed` (a refusal is `denied`); `detail` keys only from F-008's list, `rows=` for the count, a repair as `admin.action` with `action=repair_restore` or `action=repair_map_group`, the refusal as `refusal=<receipt>` (or `invalid_target`); `user` is the directory object id, never a sign-in name; one event per scope with the most restrictive sensitivity of that scope's records (P7), never an empty scope or sensitivity; `record` a real table and id (a settings change: `srih_setting` and the row id; a malformed or absent target: the access log entry). The key gains the scope: `access:<logEntryId>:<partNumber>:<scope>`. A send F-008's builder refuses is a defect, proved absent by a test (data-model §9, port §5) |
| DEC-F006-07 | At most 100 record ids per entry; **a request over 100 ids is split into linked entries (`partNumber`, `partCount`), so every id is held; no `truncated` flag** (R-04) | Security lead | G3 | Changed by item 4 (CHK002 option B) |
| DEC-F006-08 | Repair gap: in-process queue plus durable gap detection from the setting change history (R-05). **The same bounded queue (50) holds a general read's entry; a full queue fails closed; a sensitive or restricted read fails closed at once** (AM-14, item 11) | Security lead | G3 | Confirmed; extended by item 11 |
| DEC-F006-09 | Add `background-service` to `DoorId` (R-06) | Tech lead | G3 | Confirmed (plan feedback 1) |
| DEC-F006-10 | Profile value `identity.repairAdministratorGroupId` for repair when the role mapping is unreadable (R-09, ADR-001). **In repair mode only two changes are allowed: restore the last saved valid version, or map the repair group to `hub_administrator` (AM-16); each is logged `access.repair` and raises the SIM 5.2 event `admin.action` with `action=repair_restore` or `action=repair_map_group` in `detail`** (item 3; convergence feedback 1; CHK024 option A; tasks feedback 1 item 2) | Security lead, architect | G4 | Changed by item 3. **Decision** (tasks feedback 1 item 4, 2026-12-03, under WVR-001): the F-004 change request is approved. Optional property `identity.repairAdministratorGroupId` added to F-004's `environment-profile.schema.json` as an additive minor change, schema version **1.2.0** (F-010 takes 1.1.0 first; if F-010 has not merged when T073 runs, T073 edits in place, states 1.2.0, and the coordinator reconciles at merge) |
| DEC-F006-11 | Areas list and the rule "shown when the class is viewable" (R-11) | Product owner | G3 | Confirmed |
| DEC-F006-12 | Impact preview: the backend service computes **count-only** queries by `(scope, sensitivity)` (service identity, RS-17) and returns **totals gained and lost only**, no breakdown; user totals come only from seeded users in simulated mode and are `null` in production (not built yet); the directory is never called (R-12; item 9) | Product owner | G3 | Changed by item 9 |
| DEC-F006-13 | Records mock keeps its own copy of the rules; answer key is the one oracle (R-16, ADR-005) | Architect | G3 | Confirmed (plan feedback 1) |
| DEC-F006-14 | "Positions in review" means status `in-review`; the draft's author is `submittedBy` | Product owner | G3; confirmed by F-022's plan | Confirmed (plan feedback 1); F-022's plan still confirms |
| DEC-F006-15 | Access report export: **10,000 entries is the page size, not a cap**; the export pages by continuation token and drops nothing; only the compliance reviewer may call it; every page is logged (item 4, item 11) | Compliance owner | G3 | Changed by item 4 |
| DEC-F006-16 | "Owned stakeholders" (relationship owner `edit`) means Organisation and Person rows whose `responsiblePerson` is the user | Product owner | G3 | Confirmed (plan feedback 1) |
| DEC-F006-17 | Real Dataverse security roles, column security profiles, the log table and the bound action are built by the DEC-F005-02 feature; until then access evidence stays simulated | Product owner | Next replanning | Open (carried from F-005) |
| DEC-F006-18 | Layering rule: `packages/access-model/` imports only `packages/canonical-model/` (`.dependency-cruiser.cjs` is human-owned). The rule text is written to `pipeline/proposed/F-006-layering-rule.md` for a person to install (item 14) | Tech lead | Before implement | Confirmed; a person changes the file |
| DEC-F006-19 | Hub-wide visibility: the clearance test applies to every scope, hub-wide included, as F-005 RS-09 `canUserSee`; for a hub-wide record a user's clearance is their highest per-scope clearance, and `general` for a role holder with no team scope (data-model §6; item 1) | Product owner | G3 | Decided in direction by item 1; the clearance reading for a user with several scopes is a Proposal to confirm |
| DEC-F006-20 | The BFF's backend service identity (a managed identity, no secret) writes every access log entry, create only, and runs the count-only impact queries; the store refuses it everything else; the acting user is the field `actingUser`, from the verified token (AM-13; items 2 and 9). An exception to "act as the signed-in user" (NFR-SEC-A11), limited to these two calls | Security lead, architect | G3 | Decided by item 2 (log) and item 9 (counts); allowed by constitution 1.2.0 P6 (tasks feedback 1 item 0); the Dataverse application user is built by the DEC-F005-02 feature |
| DEC-F006-21 | Held `IncompleteMove` per linked Document in new table `srih_incompletemove` (ADR-006; data-model §13); Document reply shows `moveStatus: moving`; F-007 completes it. F-007's field names are confirmed by F-007's plan (item 13) | Tech lead | G3; F-007 G3 | Decided by item 13 (to plan it here); field names a Proposal |
| WVR-001 | Single approver (in force to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

**Decided at G2 and applied** (product owner, 2026-12-03): Q1 to Q9 option A as the spec states (Q1 option B); D1 to D5; P-06a (receipts on entries the log holds); P-06b (role identifier strings); A-09; P-01; A-05; P-04. P-02 and P-03 go to the next replanning.

## G2 carry-ins (settled in this plan; spec.md is not edited, so G2 stays valid)

| # | G2 note | Where it is settled |
|---|---|---|
| 1a | Review item 1: FR-031 and FR-012's owning-team check still apply during an FR-028 repair, and the repair may only make the settings readable and complete | AM-08 runs in repair; AM-09 runs in repair **except** the narrow AM-16 exception decided in plan feedback 1, item 3 (restore the last valid version, or map the repair group to `hub_administrator`; nothing else; every repair logged `access.repair` and sent as `admin.action` with `action=repair_restore` or `action=repair_map_group`). Data-model §7; contract `changeAccessSetting`; research R-05, R-09; tests T-SET-05, T-FC-03, T-FC-04 |
| 1b | Review item 2: FR-034 "a user's mapping" reads "a group mapping" | Events are sent for changes of the seven settings rows; there is no per-user mapping (data-model §5, §9) |
| 1c | Review item 3: Story 3 scenario 1 "next request" | `SettingSaved.takesEffect: next-request`; settings read per request with no cache (R-02); test T-SET-02 |
| 1d | Review item 4: FR-020 "each of the nine roles, the relationship owner together with engager" | data-model §11 minimum-cases table; T-GEN-03 |
| 1e | Review item 5: spec Sources used lacks `review/spec-feedback-2.md` | Listed in this plan's Sources used; the spec line is for the next spec change (not edited here, to keep G2 valid) |
| 1f | Review item 6: the record field of a refused read of a nonexistent record | R-13: the table and id as sent, identical for out of scope, above clearance and nonexistent; T-RCP-02 |
| 2 | One mapping design with F-010 | R-02, DEC-F006-01; `hub-roles.ts` `rolesHeldBy` created here |
| 3 | Impact preview function (accepted into scope) | R-12, `previewSettingsImpact`, `POST /api/v1/access/settings/impact`; T-IMP-01 |

## Checklist resolutions (requirements-quality.md; Proposals for G3, spec not edited)

Each line narrows a reading the spec leaves open. None adds scope or contradicts the spec. The approver confirms them with the plan at G3.

| Item | Reading the build follows |
|---|---|
| CHK005 | "Each persona maps to one role" holds for each persona that has a role. The board report reader has none (A-05; Story 1 scenario 13). A user holds the union of their groups' roles (data-model §3). |
| CHK011 | `restricted` as a sensitivity level is the `Sensitivity` value `restricted` ("Ministerial – restricted"). `restricted` as a data class is `DataClass`. Code, tests and contracts always use the typed name, never the bare word. |
| CHK013 | A record is "in a ring-fenced scope" when its scope is listed in `access.ringFencedScopes` or is `network-and-retail-facing` and one of its two scopes is listed. `hub-wide` is never ring-fenced. This logs more, never less (AM-11). |
| CHK017 | `merge` is not one of the six actions. No merge route, right or answer-key row exists in this release; a later feature adds it with its own rights. |
| CHK019 | A scope change may only target a team scope (`network` or `retail-facing`), because only those are "held" by a user (data-model §1, AM-07). A lead cannot set `hub-wide` or `network-and-retail-facing` on a record; a request to do so is refused `scope_change_refused`. |
| CHK021 | For an allowed decision the receipt is the dimension that caused it to be logged: `sensitivity` (restricted level), `scope` (ring-fenced scope), `field` (opinion field returned). For an allowed export, create, edit or archive it is `action` (the right that granted it). |
| CHK034 | A refused change of a setting, scope or sensitivity is sent as `access.denied`. `permission.change` is sent only when the change was applied. |
| CHK044 | Every page, cursor request and change-feed request is decided afresh on its own request. A cursor is a position, never an authorisation: a role or settings change between two pages applies to the second page. The same holds for the export's continuation token. |

### Checklist open items decided in plan feedback 1 (each rests on the decision named)

| Item | Decision it rests on |
|---|---|
| CHK001 | Plan feedback 1, item 2: the backend service identity writes every entry, refusals included (AM-13, DEC-F006-20). Option B of the checklist, narrowed to create-only |
| CHK002 | Item 4: option B. Linked entries over 100 ids; the export pages; 10,000 is the page size (DEC-F006-07, -15) |
| CHK010 | Item 6: `GET /api/v1/access/settings` is administrator-only; the browser never receives mapping rows (data-model §3; T-SET-06) |
| CHK025 | Item 5: AM-08 refuses a change that leaves no group mapped to `hub_administrator`; spec FR-012 gains the line (`checklists/spec-changes.md`) |
| CHK031 | Item 7: AM-09(b) refuses a hidden-field or ring-fenced change that widens the acting administrator's own access through another role (T-SET-08) |
| CHK035 | Item 8: named residual risk in threat-model §5, owner F-007, carried to the next replanning; item 13 adds the held move (data-model §13) |
| CHK024 | Item 3 with item 14: DEC-F006-10 confirmed as changed by AM-16; the F-004 change request is approved at G4 (tasks feedback 1 item 4; schema 1.2.0) |
| CHK003, CHK027, CHK028, CHK029, CHK030, CHK036, CHK037 | Item 14 ("DEC-F006-01 to -18 confirmed as proposed") and the recommendation recorded for each in `checklists/open-items.md`. Plan feedback 1 gives no separate answer for these seven; see the Reviewer note in `checklists/open-items.md` |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `packages/access-model/` | FR-003, FR-011, BE-22 | Rule inside the BFF (background service would copy it) |
| Settings as `srih_setting` rows | FR-012, P20 | Environment profile (cannot be changed or logged by the administrator) |
| `srih_accesslogentry` table | FR-015 to FR-018 | Dataverse audit (cannot hold receipt, count, log reads) |
| Bound store action | FR-013, FR-014 ("nothing half-changed") | BFF loop (not atomic) |
| Contract overlay | P5, plan-context rule 3 | Editing F-005's contract (another feature's file) |
| Pending list for repair entries | FR-017, D5 | Durable queue (second store, P20) |
| Repair group profile value | FR-028 when the role mapping itself is unreadable | None that keeps repair possible |
| Impact preview | G2 note 3 | None (accepted into scope); count-only, totals only, user totals null in production |
| Backend service identity (create-only log, count-only) | FR-015 for a user with no role (CHK001) | Let every hub-group account create (the user could then write misleading entries, S-17) or log refusals only as an event (breaks FR-015) |
| Linked log entries and paged export | FR-018 "every entry" | A cap that drops entries (CHK002 option C, a spec weakening) |
| `srih_incompletemove` table | F-007 OI-06, CHK035 | A flag column on `srih_document` (a schema change to F-005's table) |
| Generator extension and pack 2.4.0 | FR-019 to FR-023 | Hand-written users (forbidden) |
| Platform match script | FR-037 | Manual comparison (no named differences) |

No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/006-access-model/clarifications-pending.md` | 2026-12-03 | `67b400e9ad65` |
| `governance/approvals/006-access-model/G2.yaml` | 2026-12-03 | `292454e2105e` |
| `specs/006-access-model/reviews/spec-review.md` | Pass 2 | `1458ef32dc71` |
| `specs/006-access-model/review/spec-feedback-1.md` | 2026-12-03 | `29a76b2fba11` |
| `specs/006-access-model/review/spec-feedback-2.md` | 2026-12-03 | `5932f8edc3ec` |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `specs/006-access-model/review/tasks-feedback-1.md` | 2026-12-03 | `21b160f9cc00` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `.specify/memory/constitution.md` | 1.2.0 (G1 2026-12-03) | `37cd950b5362` |
| `governance/approvals/project/G1.yaml` | 2026-12-03 | `095302a8ac86` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `specs/004-sign-in-with-entra/spec.md` | F-004 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
| `specs/005-record-store-connector-and/spec.md` | F-005 | `92a4e3930a25` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 | `c5c7fc6d6cfa` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 | `cd55dda472ea` |
| `governance/packs/gate-feedback/F-008-spec-2.txt` | F-008 spec gate feedback #2 | `66ae07fe2502` |
| `governance/packs/gate-feedback/F-008-plan.txt` | F-008 plan gate feedback | `db9a3ddba305` |
| `docs/architecture/architecture.md` | before this change | `fabc6de718f4` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |
| `docs/roadmap.md` | After R-F-005 | `8184416888a9` |
| `package.json` | Unversioned | `0af57728b126` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

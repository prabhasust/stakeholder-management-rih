# Implementation Plan: Administration

**Branch**: `sdd/F-034` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (approved at G2, `b3e4a85065f0`; not changed at this stage, see `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/034-administration/spec.md`. Depends on: none in `features.yml` (F-034 `depends_on: []`). It builds on merged F-003 to F-006, F-008 to F-010, F-013, F-014, F-019, F-028, F-043, F-048 and F-050 (spec A-01, extended in "Cross-feature dependencies").

**Labels:**
- **Source** (baseline or approved artefact, with ID);
- **Decision** (a person's, with owner and date);
- **Proposal** (this plan's; approving G3 confirms the ones marked so);
- **Assumption**;
- **Observed** (checked in this checkout on 2026-12-08).

Every choice is a named decision `DEC-F034-nn` with an owner and a gate. Nothing undecided is marked satisfied.

## Summary

**Source:** FR-001 to FR-036; FS §6.19 (FS-ADM-01 to FS-ADM-04), §11; spec decisions Q1 to Q6. F-034 fills the Admin item of F-010's shell with the admin area (S18) and adds the compliance reviewer's "Access report" page. It adds:

1. **Reference lists** through F-014's reference-value doors, extended by CR-06 rather than duplicated (ADR-F034-01):
   - nine lists;
   - the FS §5.2 fields;
   - set order and a one-step reorder;
   - reinstate;
   - the duplicate, own-ancestor and last-active rules.
2. **Interaction types and rating-scale values** in two small reference tables keyed by the codes records already hold (CR-03, ADR-F034-02), with an idempotent migration from today's setting rows. **Accepted** (plan feedback 1).
3. **Settings:** a new shared module `packages/settings-catalogue/` (kind, limits, FS default per key), a generic settings door for the administrator, and a read door for every hub role (ADR-F034-03).
   - Access settings are never shown or changed (FR-013).
   - The AI switch is shown, **not changed**, here (plan feedback 1).
4. **Usage report and success measures:** whole-hub counts by a count-only service identity, after the administrator's view of a new `totals` class (CR-01). The counts come from:
   - a minimal, create-only weekly activity mark (week, user, mark kind; ADR-F034-04);
   - an append-only table for manual results (ADR-F034-06).
5. **Change log values and `admin.action`:** old and new configuration values in F-006's log, guarded so that no business value can enter (CR-05), and one `admin.action` per change (CR-02) (ADR-F034-05).
6. **Access report page** over F-008's existing door (CR-07, CR-08; ADR-F034-07), shown to the compliance reviewer only, with no export.
7. **Generator extension and answer key** for every scenario, by script; the next free pack version at rebase.

Simulated mode only. No connector, region, licence, scope or direct call is added.

## Not met by this plan

Each is stated here and in the G3 pack, and none is claimed.

| What | Why | Who carries it |
|---|---|---|
| Spec edge case "access settings are unreadable … reference lists and settings still open … only to read them" | It would widen an access rule: the repair group would gain reads it does not have. Every admin door refuses while the settings are unusable; F-006's repair route still works (plan feedback 1) | Product owner, if wanted: a change request on F-006 |
| FR-009 for `ai.enabled`: not changeable in the admin area | Plan feedback 1: the screen only shows it. F-019 has no screen yet, so there is nothing to link to | DEC-F034-15 (the AI controls screen) |
| FR-003 and FR-005 display on **assessments** (renamed or retired status rating and sentiment) | No door or screen returns assessments | F-025 |
| The same display for **topics** on interactions, and on a product interaction screen (types and sentiment show only on F-013's simulated-mode record page) | No such door or screen yet | F-016 |
| FR-003, FR-005, FR-029, FR-030, FR-036: a renamed or retired **issue category** | It shows only on F-013's simulated-mode record page, with no product screen | F-022 (Issues, positions and message library, `docs/roadmap.md`) |
| Story 9 scenario 4, "refused and logged (F-006)" | F-008's door queues an `access.denied` event and writes no F-006 log entry; F-034 does not change that door | Product owner, if wanted: a change request on F-008 |
| FR-024 for the Use measure: its target cannot be lowered | Plan feedback 1: 100% until the product owner sets a lower value in writing | Product owner (DEC-F034-09) |
| SC-008 (95% speed run) | Deferred to the end-to-end pass | DEC-F034-16 |
| Retention of usage marks and manual results | Not decided | Compliance owner (DEC-F034-07) |

**Reviewer notes** (where this plan differs from a feedback point's wording):
- **B4:** the feedback asks the screen to link to F-019's own control. **Observed:** F-019 has a door and no screen. The card says so, and links as soon as a feature registers the `ai-controls` section.
- **Access report:** the browser can check dates and their order before asking, but not retention, whose years it does not hold. That refusal is mapped from F-008's title.
- **Found while applying the feedback:** F-014's change set takes at most 10 writes and the backend's body limit is 4,000 characters, so reordering a longer list needs both raised (CR-06).

## G2 carry-ins (first step of this stage)

`governance/approvals/034-administration/G2.yaml` (`3941add87bf1`) records `conditions: []` but carries three items to G3 in its notes. All three are handled here:

1. **CR-03 and its ADR decided at the plan gate:** ADR-F034-02 and CR-03 (`architecture/change-requests.md`, `contracts/cross-feature-deltas.md` D-03). **Decision: accepted** by the product owner, also tech lead (plan feedback 1).
2. **The F-006 change request for `admin.action` accepted at G3:** CR-02 (ADR-F034-05). **Observed:** `admin.action` already exists in F-008's event list and is sent for repairs; CR-02 maps allowed admin creates and edits to it.
3. **Existing `srih_interactiontype` text and `srih_setting` scale values migrate without loss:** the migration in `data-model.md` §2.4 writes no business record, and a count-only check by the service identity (owner: tech lead) must pass before anything is archived; T-AMIG-01 and T-AMIG-02.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines).

**Primary Dependencies**: existing pins only (**Observed** `package.json`, `98ef4c10c8d3`):
- React 19.3.1, react-dom 19.3.1, Vite 7.3.8;
- @azure/msal-browser 5.30.0, @azure/msal-react 5.8.3;
- Vitest 4.0.15, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, jsdom 31.0.1, @playwright/test 1.65.1, @axe-core/playwright 4.14.1;
- openapi-typescript 7.13.0, tsx 4.20.6, `ajv` 8.17.1, `ajv-formats` 3.0.1, `yaml` 2.8.0.

**F-034 adds no package.** `package-lock.json` is unchanged. The `generate:api-types` script gains one output (`apps/web/src/features/admin/admin-types.ts`); that is the only `package.json` change.

**Storage**: Dataverse (SYS-006) through CON-08:
- four new tables: `srih_interactiontype` and `srih_ratingvalue` (CR-03), `srih_measureresult` and `srih_weeklyactivity` (CR-04);
- two new log columns (CR-05);
- new rows in `srih_setting`.

No hub component keeps a copy of a business record (P20). In simulated mode, the records mock holds them.

**Testing**: Vitest (unit, component in jsdom, contract, integration and security through `startSystem()`), Playwright through the started system, axe, `npm run probe`. Detail: `test-strategy.md` (T-ACTR to T-AREP).

**Target Platform**: modern browsers at 1440, 768 and 390 wide, and the Teams tab (the same web app); developer workstation and CI in simulated mode.

**Project Type**: web app feature (React SPA pages), BFF doors, additive changes to F-005, F-006, F-010, F-013, F-014, F-043 and F-048 artefacts through CRs, a generator extension and one migration script.

**Performance Goals**: 95% of admin page loads within 3 s in simulated mode with the Local pack (NFR-PERF-02, FR-030). **Quick check in F-034; the 95% run is deferred** to the end-to-end pass (WVR-PERF-01, an owner decision of 7 Dec 2026, record pending; DEC-F034-16).

**Constraints**: synthetic data only; no direct call; access settings untouched; totals only for the administrator; simulated mode only.

**Scale/Scope**:
- 9 reference lists; about 30 settings;
- 6 measures;
- 6 new doors + 1 new F-014 operation + 3 extended F-014 operations;
- 2 pages;
- 43 seeded users in the door-outcome matrix (**Observed** `generated/seeded-hub-users.json`).

**Commands** (all existing, **Observed** in `package.json`; F-034 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (Vitest, all suites) | `npm test` |
| Browser tests | `npm run test:e2e` |
| Generate pack, seeds, answer keys | `npm run generate` |
| Validate pack / reconcile seeds | `npm run validate` / `npm run reconcile` |
| Generate web API types | `npm run generate:api-types` |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Residency check / Graph scope check | `python3 governance/scripts/check_residency.py` / `python3 governance/scripts/check_graph_scopes.py` |
| Migration of an existing environment (simulated) | `npx tsx scripts/migrations/f034-existing-environment.ts --target mock --step prepare`, then `--step check`, then `--step archive --check-report <file>` (new script; no new npm script) |
| Contract lint (as CI) | `npx --yes @stoplight/spectral-cli@6.17.1 lint <contract files> --ruleset .spectral.yaml` |
| Secret scan | `gitleaks` (**not installed** in this checkout; a person runs it by G5) |

## Constitution Check

*A gate before Phase 0, checked again after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.5.0 (`b181f3125d7d`, **Observed** 10 Dec 2026; the file's sync report also lists a proposed 1.6.0 that changes P10 only) is mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 at G4 |
| P2 Readable by the pair | GTE-READ-01 | One web feature folder per page; one catalogue; glossary names; rule ids (RS-20 to RS-23) and DEC ids in code comments | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (reuse rule) | No catalogue control | See the three lists below this table | "Simplicity check"; `architecture/change-requests.md` | PASS (E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-08 only; the access report through the same BFF (`/bff/` path); no direct call | "Integration decisions"; architecture §22 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `admin-bff.openapi.yaml` 1.0.0, `setting-definition.schema.json`, `admin-answer-key.schema.json` and the deltas D-01 to D-15 written before code; a contract test first for each (T-ACTR-01, T-ACTR-02) | `contracts/` | **Condition**: **Spectral lint not run** (DEC-F034-20); TS-06 red until the first implement task (DEC-F034-23) |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, -02, -04 (G5) | See "P6 service-identity uses" below this table | `threat-model.md`; T-AUSE-09, T-ACTR-01 | GTE-SEC-03: evidence ready for the security lead |
| P7 One access rule on every surface | GTE-RF-01 | Every request decided by F-006, a repeat included; five new ring-fencing surfaces; fail closed for unclassed tables and unreadable settings; totals only; access settings refused to all | `ring-fencing-residency.md`; T-AACC-01 to -05 | **Condition**: simulated early warning only (P18); real store roles in the sandbox. FR-008 met by CR-13 (G02 option B) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Usage marks minimal and purpose-bound; no score, rank or opinion; no AI behaviour | `privacy-assessment.md` | **Condition**: retention of usage marks open (DEC-F034-07, compliance owner); residual risks R-34-01 and R-34-02 for the compliance owner |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; only SYS-006 (Australia) | "Processing location" | PASS (check_residency not affected: no new region or service) |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first; data only from the generator; every new door in `served-contracts.ts`, reached through `startSystem()` and run by the probe (CR-11) | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | F-013's failure words; input kept; usage marks never block sign-in; a failed event send never undoes the log | "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | Quick check T-ASPD-01 | `nfr-verification-plan.md` | **Condition**: the 95% run deferred under WVR-PERF-01 (owner decision of 7 Dec 2026, record pending); SC-008 not claimed |
| P13 Accessibility | GTE-A11Y-01 | WCAG 2.1 AA with F-013 and F-050 components; axe at three widths; keyboard script | T-AUX-01, T-AUX-02 | PASS at plan; catalogue control `not_built`; independent audit F-036 |
| P14 Cost is a design input | GTE-COST-01 | No licence; run cost zero beyond existing LIC-003 capacity; the AI spend cap is **not** in this spec (DEC-F034-14) | `cost-model.md` | PASS for F-034's scope; the cap carrier is open |
| P15 Approved technology only | GTE-ARCH-04 | Only pinned radar items | `package.json` (no change to dependencies) | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Client values are settings and reference rows; definitions are code; nothing client-specific in code | `data-model.md` §3, §4 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains §22 (F-034 Administration: context, containers, boundaries, ten sequences with failure paths), a §1 paragraph and §3 rows | architecture §22 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, -02, -03, -06 | No new backend; CON-08 and its mock change together (D11 and D15 deltas); access evidence from real services by a person | `connector-and-mock-changes.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Notification defaults are settings only; sending is F-032 | — | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | New tables in Dataverse; no copy of business records; the access report is not stored | `data-model.md` | PASS |
| P21 A screen is built when it is seen | No catalogue control; reviewed at G5 | F-051's families are merged and used (`Card`, `ListRow`, `FilterPills`, `ModalCard`, `FormSection`, `KpiStrip`, `EmptyNote`, `GhostButton`). T039 pictures the started system and compares each picture with `design/design-system.md` and the F-051 target. Screens and states: rows 1 to 9 of the table below. Sizes: every row at 1440×900 and 390×844 in light; rows 1 to 6 also in dark and contrast. Each difference is fixed or kept with its reason | T039; `S/evidence/screens/`; the comparison table in `implementation-notes.md` | Condition: reviewed at G5 |

**P21 screens (as T039 lists them):**

| Screen | States pictured |
|---|---|
| 1. Reference lists | loading; empty list; read error; list with a retired value; Status scale (no "Add value"); form with a field refusal; save failed with the input kept |
| 2. Settings | loading; read error; all cards, the read-only AI switch included; a "cannot be read" setting; editor with a refused value; save failed |
| 3. Usage | loading; read error; week with activity; empty week |
| 4. Success measures | loading; read error; Met, Not met and Not measured yet rows; result form with a refusal |
| 5. Access report | before a period is chosen; loading; rows; empty period; refused period; read error |
| 6. Admin area and access report without the role | refused |
| 7. Changed: shell menu (CR-07) | "Admin" for the administrator and "Access report" for the reviewer (sidebar; the More panel at 390) |
| 8. Changed: register list filter (CR-13) | a retired role offered, "(no longer in use)" |
| 9. Changed: record page (CR-15) | a retired name with "(Retired)"; a masked field; the issue page with "Category"; a failed reference read showing the stored value |

**P3 reuse:**
- **Reused:**
  - F-014's reference-value doors and `withChangeLogged` sequence;
  - F-006's decision, log, refusal logging, problem format, idempotent replies and security-event sender;
  - F-005's `countRecords` and service context;
  - F-013's building blocks, `useSave`, `problemMessage`, door conventions, `startSystem` and `served-contracts.ts`;
  - F-010's catalogue, `registerFeaturePage`, `RefusedPage` and shared client;
  - F-009's `afterSuccessfulPickup` hook;
  - F-008's access-report door and elevation inputs;
  - F-043's probe;
  - F-003 and F-048's generator, name screening and reconcile;
  - F-050's components and tokens.
- **Defined for the first time:**
  - the settings catalogue and its kinds;
  - the `totals` class;
  - the weekly activity mark;
  - manual measure results;
  - the measure rules;
  - the `CountQuery`;
  - rules RS-20 to RS-23.
- **Changed through CRs:** CR-01 to CR-15. No new package.

**P6 service-identity uses:**
- **No new service identity.** Every read and write of a value, setting or result is as the signed-in user.
- **The existing backend service identity** (`ServiceCallContext`) gains two listed uses, both refused to user tokens:
  1. `countRecords` with `CountQuery`: count-only, no content, allowed tables only (CR-04). The migration's "nothing lost" check is the same use, run as its own step, owner tech lead;
  2. `markWeeklyActivity`: **create only** on a system-owned record, as P6 allows; a duplicate create is ignored; no update and no waiver (CR-04, CR-09, CR-10).
- **Existing writers:** F-006's access-log writer and F-008's outbox writer write the entries and events.
- No secret in browser code; no new scope.

**Contract parse** (P5, this session): see DEC-F034-20 under Decisions and waivers.

**Post-design re-check**: no breach found; no waiver requested by this plan (no F13). Conditions, not passes: P5 (lint), P7 (simulated), P8 (retention), P12 (deferred speed run). The independent plan review (`reviews/plan-review.md`) and plan feedback 1 are applied in this version; the next review is the coordinator's to arrange.
## Cross-feature dependencies

**F-014 Stakeholder register** (the main reuse):
- **Consumed:**
  - `listReferenceValues`, `addReferenceValue`, `changeReferenceValue` (`register-bff.openapi.yaml` 1.1.0, `7e559bb036a3`);
  - `register-reference-doors.ts`, `reference-values.ts`;
  - the `retired_value` refusal on stakeholder writes;
  - `applyChangeSet`;
  - `IfMatch` and the 412 `Conflict` response, which are its first definitions.
- **Changed through CR-06 and CR-13.** CR-13 settles G02: `includeRetired=true` is the administrator's only, and F-014's filter takes retired roles from `roles-seen.ts`. F-014's code owner reviews it.

**F-005 Record store:**
- **Consumed:**
  - the canonical model and the contract (1.3.0, `fd3e1cae7ad0`);
  - the reference-table rule DEC-F005-01;
  - RS-07;
  - `countRecords` and `ServiceCallContext`;
  - the records mock.
- **Changed through:** CR-03, CR-04 and CR-14.
- **Needed and missing:** the real Dataverse solution (DEC-F005-02). Real security roles (no delete on reference rows, create-only results, **create only on `srih_weeklyactivity` (no update, no delete)**) are set there; a person checks them in the sandbox. The mock's copy of the last rule is RS-23 (T009).

**F-006 Access model:**
- **Consumed:**
  - `decideAction`, `ROLE_RIGHTS`, `kind-classes.ts`, `accessOf`;
  - the access log and `withChangeLogged`;
  - `logRefusal`, `sendProblem` and the problem kinds;
  - `createIdempotentReplies` (decide before replay);
  - `buildAccessEvents`;
  - `ACCESS_SETTING_KEYS`;
  - the repair group rule (FR-028);
  - `GET /api/v1/access-log/entries` for the change log;
  - the ring-fencing surface list.
- **Changed through:** CR-01, CR-02, CR-05, and CR-11 (surfaces).
- **Observed:** a stale `If-Match` is 409 here and 412 on F-014. F-034 follows F-013 and F-014 (DEC-F034-17), and does not change F-006.

**F-008 Audit and security monitoring:**
- **Consumed:**
  - `GET /bff/v1/security/access-report` (`elevation-api.openapi.yaml` 1.1.0, `4869ac9db63e`), unchanged;
  - `EVENT_TYPES` (`admin.action` exists);
  - the elevation inputs;
  - the retention setting `elevationRetentionYears` (7, D-Q10). Not a second setting.
- **Changed through CR-08** (simulated start only).
- **Needed and missing:** an export door for the access report (A-07). Not built; a change request on F-008 if the product owner wants it.

**F-010 Web app shell:** the navigation catalogue (Admin `built: false` today), `shell.navigation`, `registerFeaturePage`, `RefusedPage`, the shared client and the Vite proxy. **Changed through CR-07.**

**F-013 Record screens framework:**
- the building blocks;
- `useSave`;
- `problemMessage`;
- RDC-01 to RDC-13;
- `startSystem()`;
- `served-contracts.ts` (CR-11);
- the door inventory test;
- the record doors and proving record pages (CR-15: names of codes).

**F-004 Sign-in:** `GET /api/me` (CR-10: usage mark).

**F-009 Joiners, movers and leavers:** the directory pick-up (CR-09: business-role holders marked each week).

**F-019 Assistant connector and AI controls:**
- `ai.enabled` is read and shown. F-034 calls no F-019 door to change it, and raises no change request on F-019.
- **Not provided by F-019, nor by F-034:**
  - a screen for the AI switch itself (**Observed**: no caller of `/api/v1/ai/switch` in `apps/web`);
  - a screen for AI field modes (FS-AIG-01). F-019 says "admin screen is F-034"; F-034's spec (Q4) says "the section F-019 fills". Neither builds it (DEC-F034-15).
  - the AI spend cap (DEC-F034-14).

**F-028 Ask in plain English:** the setting `assistant.suggestedQuestions` becomes changeable here, as F-028 DEC-F028-04 expected. F-028's format and limits are reused.

**F-043 Scenario engine and probe:** the `backend-for-frontend` door adapter and `npm run probe` (CR-11).

**F-003 / F-048 Generator:** `generate-pack.ts`, `derive-seeds.ts`, name screening, reconcile, the seeded users, and the pack version rule (DEC-F028-01, applied as DEC-F034-01). **Changed through CR-12.**

**F-050 Design system:** components and tokens. **F-051's families are merged and used** (T006; base `chore/sdd-factory-setup`). The screens use F-050's components and F-051's families and are checked by screenshot (DEC-F034-19, P21).

**Features that will read what F-034 defines** (nothing is built for them):
- F-016 reads interaction types from `srih_interactiontype`, and shows topic and type names with "Retired".
- F-018 and F-020 publish the capture and AI-suggestion definitions that replace DEC-F034-06.
- F-021 owns the commitment lifecycle the Commitments measure counts.
- F-030 publishes briefing time and AI-lines definitions.
- F-031 and F-032 read the review, stale and notification settings.
- F-025 and F-023 add setting definitions (priority weights, risk matrix) through the catalogue.
- F-036 runs the end-to-end speed pass and the WCAG audit.

**New shared modules named for later features:**
- `packages/settings-catalogue/`: the only place a setting's kind, limits and default are defined.
- `apps/web/src/features/admin/admin-section-registry.ts`: how F-019, or a later feature, adds an admin section.
- `contracts/admin-bff.openapi.yaml`.

## Project Structure

### Documentation (this feature)

```text
specs/034-administration/
├── plan.md                         # this file
├── research.md                     # Phase 0 (R-01 to R-19)
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── admin-bff.openapi.yaml           # new doors 1.0.0
│   ├── admin-area-ui.md                 # pages, words, test ids
│   ├── setting-definition.schema.json   # the catalogue entry
│   ├── admin-answer-key.schema.json     # the answer key
│   └── cross-feature-deltas.md          # D-01 to D-15, exact
├── architecture/
│   ├── ADR-F034-01 … ADR-F034-07
│   └── change-requests.md          # CR-01 to CR-15
├── review/G02-FR-008-vs-F014-FR-017.md
├── connector-and-mock-changes.md   # D11 / D15 deltas
├── threat-model.md                 # D04
├── privacy-assessment.md           # D12
├── ring-fencing-residency.md       # D14
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── cost-model.md                   # D13
└── checklists/                     # requirements.md, spec-changes.md, open-items.md
```

### Source Code (repository root)

```text
apps/web/src/features/admin/                       # NEW
  ├── AdminArea.tsx                                # tabs; sections; registry
  ├── admin-section-registry.ts                    # registerAdminSection (FR-031)
  ├── reference-lists/ReferenceListsSection.tsx, ReferenceValueForm.tsx, ReorderControls.tsx
  ├── settings/SettingsSection.tsx, SettingEditor.tsx   # one editor per kind
  ├── usage/UsageSection.tsx
  ├── measures/SuccessMeasuresSection.tsx, ManualResultForm.tsx
  ├── api/admin-client.ts                          # on createBffClient; writes via useSave
  ├── admin-messages.ts                            # words of admin-area-ui.md
  └── admin-types.ts                               # generated (npm run generate:api-types)
apps/web/src/features/access-report/AccessReportPage.tsx, access-report-client.ts   # NEW
packages/settings-catalogue/                       # NEW shared module
  ├── index.ts, kinds.ts (parse and check per kind), definitions/{f005,f013,f019,f028,f034}.ts
services/bff/src/admin/                            # NEW
  ├── admin-routes.ts                              # the six operations
  ├── settings-door.ts, usage-report.ts, success-measures.ts, measure-results.ts
  └── usage-marks.ts                               # markOpened (CR-10), markRoleHolders (CR-09)
services/bff/src/api/register-reference-doors.ts, register/{reference-values,roles-seen}.ts, api/register-doors.ts   # CR-06, CR-13
services/bff/src/server.ts, api/me-route.ts, api/record-doors.ts   # CR-09, CR-10, CR-11, CR-15
services/bff/src/access/{access-log,access-logging-steps,security-events,record-facts}.ts   # CR-01, CR-02, CR-05
services/bff/src/records/records-gateway.ts                        # CR-05
apps/web/src/features/register/{StakeholderListPage.tsx,register-client.ts,register-types.ts}   # CR-06, CR-13
apps/web/src/shared/records/FieldValue.tsx; features/framework-proving/ProvingRecordPage.tsx    # CR-15
packages/access-model/{vocabulary,kind-classes,role-rights,areas}.ts   # CR-01
packages/canonical-model/{types.ts,table-rules.ts,weeks.ts,schemas/*}  # CR-03, CR-04, CR-05, CR-14
connectors/record-store/{port.ts,record-store-connector.ts}        # CR-04, CR-05, CR-06
mocks/record-store/{store.ts,change-set.ts,record-rules.ts,description.ts,role-rights-copy.ts,SPEC.md}   # CR-03, CR-04, CR-06, CR-14
mocks/ring-fence-probe/door-registry.ts; tests/security/ring-fencing-surfaces.ts  # CR-11
packages/navigation-catalogue/*; apps/web/src/shared/{api,config}/*; apps/web/vite.config.ts   # CR-07
scripts/simulated-elevation-services.ts; data/synthetic/elevation-inputs.ts       # CR-08
scripts/migrations/f034-existing-environment.ts    # NEW (CR-03)
scripts/local-system/served-contracts.ts           # CR-11
data/synthetic/admin-items.ts, admin-answer-key.ts # NEW; generate-pack.ts, config/pack.json, seeds/* (CR-12)
specs/{005,006,010,013,014}-*/contracts/*          # deltas D-01 to D-07, D-13, D-15
tests/{unit,contract,integration,security}/admin-*; tests/e2e/admin-*.spec.ts, access-report-*.spec.ts
```

**Structure decision:**
- One web folder per page, one BFF folder for the new doors, one shared catalogue package.
- Every change to a merged feature goes through its CR in that feature's own file, with no copy (P3).
- Product code never imports `mocks/` (existing dependency rule).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | Lists and fields (`data-model.md` §1); CR-06; CR-03 tables; migration | T-AREF-01, T-AREF-05, T-AREF-09, T-AMIG-01, T-AMIG-02 |
| FR-002 | Add (last), rename, details, reorder; no status-rating add; pick list from the next request | T-AREF-02, T-AREF-04, T-AREF-10, T-AREF-13, T-AREF-14 |
| FR-003 | Name rows only; doors and screens of `data-model.md` §1.2 (CR-15); log `oldValue`/`newValue` (CR-05). **Assessments and topics: not met** | T-AREF-03, T-ALOG-03 |
| FR-004 | Name, reserved-name, duplicate, parent and cycle rules (`data-model.md` §7) | T-AREF-06, T-AREF-07, T-AREF-13 |
| FR-005 | Retire; RS-07 and RS-21; carriers keep values; "Retired" per §1.2. **Assessments and topics: not met** | T-ARET-01 to T-ARET-03, T-ARET-07 |
| FR-006 | Reinstate (`active: true`); RS-20; no delete method | T-ARET-04, T-ARET-05 |
| FR-007 | Last-active rule | T-ARET-06 |
| FR-008 | Pick list = `listReferenceValues` active, set order, `side`; retired values to the administrator only (CR-13) | T-AREF-02, T-AREF-08, T-AREF-11, T-AREF-12 |
| FR-009 | Settings catalogue; `listAdminSettings`, `changeAdminSetting`, `readSetting`. **`ai.enabled` shown only: not met for that key** | T-ASET-01 to T-ASET-03, T-ASET-10 |
| FR-010 | Kinds and limits (`data-model.md` §4); fixed text whole | T-ASET-04, T-AMEA-03 |
| FR-011 | Notification defaults; digest; risk escalation | T-ASET-05, T-ASET-06 |
| FR-012 | Definitions per feature; the UI renders by kind | T-ASET-08 |
| FR-013 | Access keys never in the catalogue; 403 for every caller; sensitivity read only | T-ASET-07, T-AACC-04 |
| FR-014 | F-006 decision (configuration edit, totals create) | T-AACC-01 |
| FR-015 | Navigation by role; `RefusedPage`; no admin call | T-AACC-02 |
| FR-016 | Reply schemas; count-only totals | T-AACC-03 |
| FR-017 | One entry per change, before the store call; `oldValue`/`newValue`; `admin.action` after success; compliance reviewer reads | T-ALOG-01 to T-ALOG-05 |
| FR-018 | Idempotency, decide before replay, 412, input kept | T-AACC-05, T-AACC-06, T-AUX-03 |
| FR-019 | `readUsageReport` (`data-model.md` §5.3) | T-AUSE-01, T-AUSE-02, T-AUSE-05 |
| FR-020 | Totals only; class `totals` (CR-01) | T-AUSE-03, T-AUSE-04, T-AACC-03 |
| FR-021 | `srih_weeklyactivity`; CR-09, CR-10 | T-AUSE-06, T-AUSE-07 |
| FR-022 | At most two create-only marks per user and week; no reader | T-AUSE-06, T-AUSE-09 |
| FR-023 | `readSuccessMeasures`; fixed order; words and icons | T-AMEA-01 |
| FR-024 | Target settings; status recomputed. **Use target held at 100** | T-AMEA-02, T-AMEA-03 |
| FR-025 | Commitments rule (R-09); Use rule | T-AMEA-04, T-AMEA-05 |
| FR-026 | `not-merged` with `measuredBy`; `no-data` | T-AMEA-06 |
| FR-027 | `srih_measureresult`; `addManualMeasureResult` | T-AMEA-07 |
| FR-028 | As FR-020 | T-AACC-03 |
| FR-029 | Admin `built: true`; four sections | T-ASHL-01 |
| FR-030 | F-013 and F-050 components; WCAG; speed quick check | T-AUX-01 to T-AUX-03, T-ASPD-01 |
| FR-031 | `admin-section-registry.ts`; hidden when empty | T-ASHL-01 |
| FR-032 | `served-contracts.ts`, door inventory, probe (CR-11) | T-APRB-01 |
| FR-033 | `admin-items.ts`; CR-08; CR-12 | T-APAK-01, T-APAK-03 |
| FR-034 | `admin-answer-key.ts`; key first; not loaded; weeks and periods by the clock rule (CR-14) | T-ADKEY-01 to T-ADKEY-03, T-APAK-02, T-ACLK-01 |
| FR-035 | Access-report page over F-008's door (CR-07, CR-08) | T-AREP-02 to T-AREP-07 |
| FR-036 | Navigation item for the compliance reviewer; WCAG; probe | T-AREP-01, T-AUX-01, T-APRB-01 |
| SC-001 to SC-011 | As `test-strategy.md` "Success criteria to tests" (SC-008 quick check only) | same |

## Architecture views

Context and container views, trust boundaries, data flows, and ten sequences, each with its failure path, are in `docs/architecture/architecture.md`, section "15. F-034 Administration" (added in this step). They cover:
- reference change;
- reorder;
- setting change;
- usage marks;
- usage report;
- success measures and manual result;
- access report;
- the migration;
- retired roles in the register filter (CR-13);
- names of codes on a record (CR-15).

This step also adds a §1 scope paragraph and §3 processing-location rows.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml` 2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Reference values: list, add, change, reorder | SYS-006 | CON-08 (F-005) | BFF + connector (F-014 doors) | "hub access rules applied to the result" (configuration class); "token audience other than the service" | Yes (records mock) | By a person, after the solution feature (DEC-F005-02) | F-014 `register-bff.openapi.yaml` 1.2.0 (CR-06) | §22 S1, S2 |
| Settings: list, change, read | SYS-006 | CON-08 | BFF + connector | the same two rows | Yes | as above | `admin-bff.openapi.yaml` | §22 S3 |
| Usage and measure counts | SYS-006 | CON-08 `countRecords` (service, count-only) | BFF + connector | "hub access rules applied" (totals class); "Sensitive or higher, or ring-fenced" (counts span every scope); "application-only permission" (service identity) | Yes | as above | `admin-bff.openapi.yaml`; D-04 | §22 S5, S6 |
| Usage marks | SYS-006 | CON-08 `markWeeklyActivity` (service) | BFF + connector | "application-only permission" | Yes | as above | D-04 | §22 S4 |
| Manual results | SYS-006 | CON-08 (as the user) | BFF + connector | "hub access rules applied" | Yes | as above | `admin-bff.openapi.yaml` | §22 S6 |
| Register filter and record names | SYS-006 | CON-08 (as the user) | BFF + connector (F-014 and F-013 doors) | "hub access rules applied" | Yes | as above | D-13, D-15 | §22 S9, S10 |
| Access report | SYS-006 (F-008 elevation records) | CON-08 through F-008 | BFF + connector (F-008's door, unchanged) | "Sensitive or higher" (security class); "hub access rules applied" | Yes (simulated store, CR-08) | By a person | F-008 `elevation-api.openapi.yaml` 1.1.0 | §22 S7 |
| Change log entries and events | SYS-006 log; SYS-011 via outbox | CON-08 (service writer); CON-13 (F-008) | existing | "application-only permission" | Yes | as F-006 and F-008 | F-006 (D-05) | §22 S1 |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend (`/api/…` and F-008's `/bff/…`, the same BFF).

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: no Graph scope or other permission is added. `check_graph_scopes.py` is unaffected.

**Caches (IA-12)**: one, named:
- **What:** the BFF's in-memory set of (week, user, mark) already created, per process.
- **Maximum age:** the current week; it is cleared when the week changes.
- **Use:** it saves writes only and is never used for an access decision or a reply.

No reply is cached (`Cache-Control: no-store` on every door).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Admin area, access-report page (browser) | radar React SPA; LIC-007 hosting | general; security (report rows, compliance reviewer) | the user's device; served from the workstation now, UST Azure Australian region when F-011 hosts it | Yes |
| `services/bff/src/admin`, F-014 doors (extended) | radar backend runtime; LIC-007 | general, general-personal (usage marks, "who checked"), security (log) | as `services/bff` | Yes |
| `packages/settings-catalogue` | repository code | none (definitions) | in the BFF process | Yes |
| CON-08 and records mock | F-005 rows | as above | BFF process; loopback 3443 | Yes |
| New Dataverse tables and log columns | SYS-006 (Australia geography) | general, general-personal, security | Australia | Yes (sandbox by a person; never live in this build) |
| Simulated elevation store (CR-08) | F-008 | security (synthetic) | BFF process, workstation | Yes |
| Migration script | repository; run by a person | general | `prepare` and `archive`: a person's workstation against the sandbox; `check`: where the backend holds the service identity, never a workstation (G3 item 4) | Yes (a person confirms) |
| Generator, answer key | F-003 / F-048 | synthetic | workstation, CI | Yes |

## Access design

**Source**: FR-013 to FR-016, FR-020, FR-035, FR-036; F-006 D5.

- **Changes** (values, settings, targets, manual results): F-006 decides on every request; there is no role name in code.
  - `configuration` `create`/`edit` for values and settings;
  - `totals` `create` for results.
  - Every refusal is logged with `access.denied`.
- **Reads of usage and measures:** `totals` `view`, which only the hub administrator holds (CR-01). Totals and results are hub-wide and General.
- **Pick list and one setting:** `configuration` `view` (every role holder; general data).
- **Retired reference values:** `includeRetired=true` needs `configuration` `edit`, so the hub administrator only (CR-13).
- **Access settings:** never through F-034's doors, for anyone. Changed only through F-006's doors, with F-006's checks.
- **No business record:** the administrator gets counts only. The service identity counts and returns numbers.
- **Unreadable access settings:** every admin door and the reference-list door refuse, the repair group included; no new read is given to anyone. F-006's repair route still works. The spec edge case is not met (T-ASET-11).
- **Access report:** F-008 decides (compliance reviewer only); the page adds nothing.
- **Change log:** read by the compliance reviewer through F-006's door. The administrator is refused.

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Access setting changed through the admin door, bypassing F-006's checks | Never in the catalogue; 403 for every caller | T-AACC-04 |
| A non-administrator changes configuration | F-006 decision every request; decide before replay | T-AACC-01, T-AACC-05 |
| A reference value deleted | No delete method or port operation; RS-20 | T-ARET-05 |
| Business values leak into the log through the new fields | Writer guard by class and key | T-ALOG-04 |
| Totals or replies reveal a restricted record or a person | Count-only; schemas without such fields; reply sweep; residual R-34-01 | T-AACC-03, T-AUSE-04 |
| Usage marks read or kept too long | Unclassed (fail closed); RS-23; retention open (DEC-F034-07) | T-AUSE-09 |
| Migration mis-maps or loses a value | Position map; count-only check before archiving; no record written; idempotent | T-AMIG-01, T-AMIG-02 |
| Retired values or masked names reach someone not allowed | Administrator-only `includeRetired`; names only for unmasked fields; retired roles only from links the user may open | T-AREF-08, T-AREF-03, T-AREF-12 |
| Simulated elevation seed reaches sandbox | Loaded only in simulated mode | T-AREP-08 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: 95% of admin page loads within 3 s | Small replies; at most 12 `$count` calls per usage or measures page; reference lists read 100 at a time; settings not paged (≤ 200) | T-ASPD-01 (quick check); the 95% run deferred (WVR-PERF-01, owner decision of 7 Dec 2026, record pending) |
| IA-11 headroom | One page view at most 12 counts; at most two mark creates per user per week and process; a reorder at most 200 writes in one change set; `referenceNames` at most three reference reads per record request | Reviewed; F-036 capacity pass |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records store down | The rest of the shell; nothing is saved | F-013's words ("The hub could not save this change. Nothing was changed. Try again.") |
| Access log unwritable | Reads | "The hub could not record this change. Nothing was changed. Try again later." (no change completes) |
| Security-event sender down | Every change (the log is the record) | Nothing (the event is retried by F-008's outbox) |
| Store down when a user opens the hub | Sign-in and the shell | Nothing; the usage mark is lost (undercount, stated on D05) |
| Access settings unusable | F-006's repair route only; every admin door refuses, the repair group included | F-006's refusal words |
| A reference read fails while showing a record | The record, with stored codes | Nothing |
| F-008's report door down or refusing | The rest of the shell | F-013's read words |

## Cost, run and support impact

- **Cost model (D13):**
  - **Build:** engineering effort only, not priced. No new package. The coding-agent quantity (LIC-012) is left for the cost owner.
  - **Run:** zero in this build (simulated). In a client environment, only Dataverse capacity (LIC-003, already held) for four small tables. **Three-year run cost attributable to F-034: zero, for that reason.**
  - **New licence types:** none.
  - Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only.
- **Cost owner:** `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring:** new payload-free diagnostics `setting_unreadable` and `weekly_activity_unwritten`; `admin.action` events in SYS-011; production monitoring is F-011's.
- **Rollback:**
  - **What a revert removes:** reverting the feature's merge commit removes the admin area, the access-report page, the catalogue, the new doors, the CR edits and the generator extension together. It restores the pack's base version and seeds (then `npm run generate` to confirm) and the navigation item's "not ready yet".
  - **Store and tenant:** in this build, no tenant, cloud resource or real store changes. The new tables exist only in the records mock and the contract.
  - **If the migration has run in a sandbox:** a person (tech lead) un-archives the two scale rows and puts the FS §5.4 prose back in `commitment.reminders`. The 14 new setting rows and new tables can stay unused. Business records are unchanged by the migration. A record that has since been given a type or sentiment added after the migration is re-coded by a person before the closed enum returns.
  - **Not supported:** a partial rollback (keeping the pack, removing the pages), because the seeds, answer key and tests move together.

## Decisions and waivers

Owners are roles. Under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles until 2027-03-31. A decision that needs a person's later action keeps an owner and a gate, and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 carry-ins | CR-03 with its ADR; CR-02; migration without loss | Product owner | G3 | **Addressed** (ADR-F034-02, ADR-F034-05, T-AMIG-01, T-AMIG-02) |
| ADR-F034-01 | Reference lists through F-014's doors, extended (CR-06) | Architect | G3 | Proposed |
| ADR-F034-02 / CR-03 | Two reference tables keyed by code; enum → pattern; migration | Tech lead and product owner | G3 | **Accepted** (plan feedback 1) |
| ADR-F034-03 | Settings catalogue and generic door | Architect | G3 | Proposed |
| ADR-F034-04 | Weekly activity mark; `totals` class; count-only service use | Architect; security lead; compliance owner | G3 | Proposed |
| ADR-F034-05 | Log values with a class guard; `admin.action` mapping | Architect; security lead | G3 | Proposed |
| ADR-F034-06 | Append-only manual results | Architect | G3 | Proposed |
| ADR-F034-07 | Access-report page through the shared client; simulated elevation seed | Architect; security lead | G3 | Proposed |
| CR-01 to CR-15 | Changes to F-003, F-004, F-005, F-006, F-008, F-009, F-010, F-013, F-014, F-043, F-048 artefacts | Architect (G3); each owner accepts at G5 (F-014's code owner for CR-13) | G3, G5 | CR-03 accepted; CR-13 decided (option B); the rest Proposed |
| CR-16 | F-051 `plan.md` "Screens" table, `scripts/list-routes.ts`, `tests/e2e/design-screens.ts`: rows and entries for the admin area and the access report (P21) | Product owner, owner of F-051 | Tasks stage; G5 | **Accepted** (tasks feedback 2) |
| CR-17 | F-051 `tests/unit/design-banned-patterns.test.ts`: the scan lets through the exact quoted list key `"status-rating"` and nothing else | F-051's owner | G4; G5 | Proposed (approving G4 accepts it) |
| DEC-F034-01 | Pack version: the next free minor at rebase (DEC-F028-01 rule). The first generator task re-reads the base `pack.json` (**Observed** 2.10.0 today) and tests never hard-code the new version | Coordinator under DLG-001 | Before implement; G5 | Proposed (the coordinator's standing rule) |
| DEC-F034-04 | Setting kinds: FR-010's eight plus `whole-number` and `on-off` (P-03); limits table `data-model.md` §4 | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-05 | `commitment.reminders` stored as `[7,1,0]`; "then weekly while overdue" fixed | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-06 | Captures by created date, confirmations by last change of a confirmed item (**Assumption**), AI suggestions by time; replaced by F-018's and F-020's published definitions | Product owner | G3; F-018/F-020 | **Accepted** (plan feedback 1) |
| DEC-F034-07 | Retention of weekly activity marks and manual results | Compliance owner | Before any sandbox run; G7 at the latest | **Open** (not claimed; nothing deleted in simulated mode) |
| DEC-F034-08 | The stored `overdue` status counts as not Done and not Cancelled (FS §8.4) | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-09 | The Use target is a percentage that **stays 100**, so "Met" means N = M; lowered only on the product owner's written decision | Product owner | G3 | **Decided** (plan feedback 1) |
| DEC-F034-10 | Pack choices: `briefing` internal only; `fax` retired (DEC-F034-COORD-10 changed it from `informal`, 12 Dec 2026); `cooling` retired on two new assessments; existing retired role and group reused | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-11 | G02: FR-008 against F-014 FR-017. **Option B** (CR-13); replaces the interim | Product owner | G3 | **Decided** (plan feedback 1) |
| DEC-F034-12 | Simulated elevation store loaded from pack inputs (CR-08) | Tech lead; security lead | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-13 | The access report shows requester and approver ids, as F-008 returns them | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-14 | **AI spend cap** (NFR-AI-09, IT-76): F-019 and the roadmap name F-034 as the proposed carrier, but F-034's approved spec does not include it. Not built; the product owner names the carrier (a spec change to F-034 at G2, or another feature) | Product owner; cost owner | Next replanning | **Open** |
| DEC-F034-15 | **AI field modes screen** (FS-AIG-01): F-019's spec names F-034; F-034's spec (Q4) names F-019. Neither builds it. F-034 provides only the section registry | Product owner | Next replanning | **Open** |
| DEC-F034-16 | Speed: quick check in F-034; the 95% run at the end-to-end pass, under WVR-PERF-01, which **is an owner decision of 7 Dec 2026, record pending** (nothing under `governance/decisions/` names it); SC-008 not claimed until it runs | Product owner | Record by G5; run before F-036 | **Open** (record pending) |
| DEC-F034-17 | 412 for stale versions on F-034's writes (F-013, F-014); F-006's 409 unchanged | Architect | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-18 | Tasks stage: 40 tasks or fewer (coordinator's cap); no task edits `spec.md` after G3 | Product owner | G4 | Proposed |
| DEC-F034-19 | Visible check: screenshots at 1440×900 and 390×844 reviewed before G5; screens use F-050 components (F-051's families when merged) | Product owner | G5 | Proposed |
| DEC-F034-20 | **Contract lint not run.** Plan feedback 1 asks for it before return. The CI command (`npx --yes @stoplight/spectral-cli@6.17.1 …`) needed an approval the authoring session could not get (**Observed**). The ruleset's own rules were checked by reading `admin-bff.openapi.yaml`; that is not the lint (**Inferred**). A person runs the command in "Commands" | Tech lead | Before G3 approval | **Open** (lint) |
| DEC-F034-23 | **Observed:** adding `admin-bff.openapi.yaml` makes `tests/contract/served-contracts.test.ts` (TS-06 "no OpenAPI file under specs/ is left unlisted") fail on this branch until CR-11 lists it. The plan does not edit code. **The first implement task adds it** to `SERVED_CONTRACTS` (or to `EXCLUDED_CONTRACTS` with a reason, until served) | Tech lead | First implement task | **Open** (known red test) |
| DEC-F034-21 | "Who checked" is text (the administrator cannot read people) | Product owner | G3 | **Accepted** (plan feedback 1) |
| DEC-F034-22 | Notification channel values (`teams`, `email`, `teams-and-email`, `weekly-digest`, `daily-teams-summary`, `none`); risk escalation refuses `none`; "users may mute" fixed per default | Product owner | G3 | **Accepted** (plan feedback 1) |
| A-03, A-04, A-06, A-07 | Spec assumptions, confirmed at G2 | Product owner | G2 | Confirmed by G2 approval |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |

DEC-F034-02 and DEC-F034-03 are not used: those choices are recorded as ADR-F034-01 and ADR-F034-02.

**Open for the owner:** DEC-F034-07 (retention, compliance owner), DEC-F034-14 (AI spend cap), DEC-F034-15 (AI controls screens), and the residual privacy risks R-34-01 and R-34-02 (`privacy-assessment.md`). They are listed with options in `checklists/open-items.md`.

No new waiver is requested by this plan. WVR-PERF-01 is an owner decision of 7 Dec 2026, record pending (DEC-F034-16).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `apps/web/src/features/admin/` and `access-report/` | FR-029 to FR-031, FR-035, FR-036 | None: the pages are the feature |
| CR-06 on F-014's doors (+ one reorder operation) | FR-001 to FR-008 | New admin doors (a second definition, P3); reorder by two PATCHes (not atomic) |
| `retiredRolesSeen` on F-014's list (CR-13) | FR-008 with F-014 FR-017 | Dropping retired roles from the filter (loses F-014 behaviour) |
| `referenceNames` on record views (CR-15) | FR-003, FR-005 | Letting the browser look names up (needs retired values, now administrator only) |
| Whole-week seed shift (CR-14) | FR-034, SC-005 | Fixed dates in tests (fail on another weekday) |
| Two CR-03 tables | FR-001, FR-002, FR-005 | Lookup columns (rewrite every record); JSON settings (no per-value version) |
| `packages/settings-catalogue/` | FR-009, FR-010, FR-012 | New setting columns (schema change); per-feature doors |
| Three settings doors | FR-009, FR-011, FR-013 | Widen F-006's `PUT` (mixes access rules) |
| `totals` class | FR-020 (spec CR-01) | `technical` (the support admin would see it); `configuration` (every role would see it) |
| `srih_weeklyactivity` + two marks | FR-021, FR-022 | Access-log or SYS-011 events (repurposes audit, no M) |
| `CountQuery` on `countRecords` | FR-019, FR-025 | Listing rows as the administrator (refused) or as the service (content) |
| `srih_measureresult` | FR-027 | Setting rows (overwritten) |
| `oldValue`/`newValue` with a guard | FR-003, FR-017 | Hashes (old name unreadable) |
| `/bff/` path in the shared client | FR-035 | A proxy door (FR-035 forbids its own door) |
| Simulated elevation seed | SC-011 | Playing inputs through doors (the simulated tool refuses) |

**Not added:**
- a package;
- a `reason` property on problems (R-14);
- an export;
- name lookup on the access report;
- an AI field-mode screen (DEC-F034-15);
- the AI spend cap (DEC-F034-14);
- a reporting store;
- caches beyond the one named.

No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/clarifications-pending.md` | after spec feedback 3 | `f6c1a0c431ee` |
| `specs/034-administration/review/spec-feedback-1.md`, `-2.md`, `-3.md` | 2026-12-04/05 | `d088d87ae630`, `412a757e10a8`, `c679881f40dc` |
| `governance/approvals/034-administration/G2.yaml` | 2026-12-05 | `3941add87bf1` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.1.0 | `7e559bb036a3` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.3.0 | `fd3e1cae7ad0` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged | `a3ddef152635` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | 1.1.0 | `4869ac9db63e` |
| `specs/010-web-app-shell/spec.md` | merged | `f8d8e959c8ae` |
| `specs/013-record-screens-framework/spec.md` | merged | `46d06b2158a4` |
| `features.yml` | draft backlog | `11669a7267aa` |
| `docs/roadmap.md` | current | `16748d34976d` |
| `package.json` (observed only) | merged | `98ef4c10c8d3` |
| `specs/034-administration/review/plan-feedback-1.md` | 2026-12-08 | `fc3c6ba3c232` |
| `specs/034-administration/reviews/plan-review.md` | 2026-12-08 | `5969230ea31e` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | merged | `ec1c3b45e5d9` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

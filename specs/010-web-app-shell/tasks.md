# Tasks: Web App Shell

**Input**: Design documents from `specs/010-web-app-shell/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, test-strategy.md, threat-model.md, nfr-verification-plan.md, cost-model.md, quickstart.md (G3 approved; no connector or mock specification: F-010 adds no connector or mock)

**Tests**: Included. Repository governance requires a failing test before any code that changes behaviour (AGENTS.md; constitution P10). Every test task says what a caller observes (a response, a refusal, a value, text on screen). Test names start with the trace ID (test-strategy.md).

**Line format**: `- [ ] T### [P?] [US?] Description — files (requirement IDs; test: the task that proves it)`. Task numbers are the ones used in "Dependencies" and "Parallel execution" below.

**Labels**: Source = a requirement ID from `spec.md`. Proposal = a choice the plan makes. Nothing here is an Assumption unless marked `ASSUMPTION:`.

**Roles**: Role identifiers are exactly `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`, `compliance_reviewer`, `support_admin` (G3 carry-in 3). FS §2.2 names are display labels only.

## Human prerequisites (not tasks)

A person does each of these. No task writes these files (`governance/**`, `.dependency-cruiser.cjs`, `environments/**`, `.github/**` are human-owned, AGENTS.md).

| # | What | Owner | Blocks | Source |
|---|---|---|---|---|
| H1 | **F-008 merged** into this branch's base and the base taken into this branch. F-008 has regenerated the identity seed (GEN-004, pack 2.3.0) with a review record. T037 checks this and stops if it is not true. The F-010 membership change is built **on top of** F-008's seed; no competing seed is generated | Tech lead | T037 and every task after it in Phase 3 | G3 carry-in 2; DG-11 |
| H2 | Review record for the seed that T041 generates (the F-010 membership change), written by the named reviewer, as F-004 FR-033 requires. The generation id is the next one after F-008's; plan.md said GEN-004, which F-008 has taken (see Open questions in the status block) | Named reviewer (product owner) | T042 and every end-to-end test that signs in a seeded user (T045, T046 and later) | DG-11, FR-026 |
| H3 | Add the dependency-cruiser rule "product code never imports `data/synthetic/answer-key`" to `.dependency-cruiser.cjs` (human-owned). T036 (source scan) covers it until then | Tech lead | G5, not a build blocker | DG-10, FR-027 |
| H4 | Add the glossary terms hub user, security role, shell, navigation item, environment mode to `governance/harness/glossary.yaml` | Glossary owners | G5, not a build blocker | DG-12 |
| H5 | Install the CI additions that T097 writes under `pipeline/proposed/` | Tech lead | G5 | AGENTS.md (CI is under `.github/`) |
| H6 | Security lead confirms the Teams host list in `frame-ancestors` against Microsoft's Teams tab guidance in sandbox mode. T092 writes the constant with a comment saying so | Security lead | G6, not a build blocker | DG-15 |
| H7 | Named reviewer checks every shell message for "about Year 8 reading level" and records it in `implementation-notes.md` | Named reviewer (product owner) | G5 | NFR-UX-09, FR-016 |
| H8 | A person places any 1.1.0 UST profile under `environments/`; until then `npm run start:local` uses the fixture profile (`tests/fixtures/environment-profiles/simulated.json`) | Tech lead | Not a build blocker | ADR-F010-02 |
| H9 | Sandbox, real Teams client and Edge runs (NFR-UX-02, F-018 package and SSO) | A person with UST tenant access; F-018 | G6 and F-018, not a build blocker | NFR-INT-11, OI-02 |

If a task needs a package, file or decision that the plan does not list, stop and raise a G3 change request; do not install or invent it (AGENTS.md "New dependencies"). **No new package is installed by any task** (ADR-F010-03, ADR-F010-04).

**Spec ordering note (G3 note, DG-13)**: no reorder of FR-025 to FR-031 in `spec.md`; the checklist stage does not run for this feature. T104 records this in `implementation-notes.md`.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Commands, fixtures and the bundle baseline that every later task uses.

- [x] T001 Measure the first-load JavaScript of the production build on the base branch (`npm run build`, then the gzip size of the files the entry page loads) **before any code changes**, and record the figure and the budget "measured + 20%" (DG-08) in `specs/010-web-app-shell/implementation-notes.md` under "Bundle budget" — `specs/010-web-app-shell/implementation-notes.md` (NFR-PERF-02; FE-33; DG-08; test: T055 reads the figure)
- [x] T002 [P] Write a failing test that `package.json` `scripts` holds `tokens:contrast` (`tsx packages/design-tokens/write-contrast-report.ts`), `test:perf:shell` (`playwright test --config tests/performance/playwright.shell.config.ts`) and `generate:api-types` pointing at `specs/010-web-app-shell/contracts/bff-me.openapi.yaml` (output `apps/web/src/shared/api/bff-types.ts`), and that `build`, `test`, `lint`, `type-check`, `generate`, `validate`, `start:local`, `dev:web` and `test:e2e` are unchanged; and that `package.json` `dependencies` and `devDependencies` equal their values at the base commit (no new package) — `tests/integration/f010-commands.test.ts` (FR-019, FR-024; ADR-F010-03, ADR-F010-04; test: itself)
- [x] T003 Make T002 pass: add the two scripts and change the `generate:api-types` path — `package.json` (FR-019, FR-024; test: T002)
- [x] T004 [P] Write a failing test over the fixture profiles: `simulated.json` and `sandbox.json` validate against `contracts/environment-profile.schema.json` (1.1.0); `second-brand.json` validates and differs from `simulated.json` in app name, logo alt text and one colour override per set; `web-mode-missing.json`, `web-mode-unrecognised.json` and `web-mode-sandbox.json` are the only fixtures allowed to break the schema, and only in the `mode` field; **no fixture has `mode` equal to `live`**; each `identity.hubGroupRoles` lists every hub group id exactly once; every `shell.*.status` is `placeholder` — `tests/unit/f010-fixture-profiles.test.ts` (FR-011, FR-018, FR-022, NFR-INT-02, NFR-INT-05; test: itself)
- [x] T005 [P] Make T004 pass. Upgrade `simulated.json` and `sandbox.json` to schema 1.1.0 (`identity.hubGroupRoles` mapping each existing hub group to role identifiers, the board-reader group to `[]`; `shell` with placeholder content values on simulation domains and the 15 navigation rows of FR-006); add `second-brand.json`, `web-mode-missing.json`, `web-mode-unrecognised.json` (mode `"Live"`) and `web-mode-sandbox.json`. Synthetic values only, no real address or brand — `tests/fixtures/environment-profiles/*.json` (FR-006, FR-011, FR-018, FR-022, SYN-SAF-06; test: T004)

**Checkpoint**: Commands and fixtures are ready; the bundle figure is recorded.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The contracts, backend roles, web settings, pure shell modules and design tokens that every story uses. No story work starts until these pass.

**Contracts and profile**

- [x] T006 [P] Write failing contract tests: each of the five JSON Schemas in `contracts/` compiles under `ajv` strict mode; `bff-me.openapi.yaml` parses; a valid sample of each is accepted and the same sample with one undeclared property is refused; `GET /api/me` declares 200, 401, 403, 429 and 503 with an error body and `X-Request-Id`, `/health/*` declares `security: []`; `SignedInUser.roles` allows only the nine role identifiers, 1 to 9, unique; a profile at 1.0.0 is refused. Replace the 1.0.0 shape check in the existing F-004 test with the 1.1.0 one — `tests/contract/f010-contracts.test.ts`, `tests/contract/f004-contracts.test.ts` (FR-004, FR-006, FR-010, FR-025; threat T-06; test: itself)
- [x] T007 [P] Write a failing schema test for token overrides: each of the 14 colour tokens accepts `#0A1B2c` and refuses `url(https://x)`, `red`, `#FFF`, `#GGGGGG`, `#12345678`, `rgb(0,0,0)`, `var(--x)`, a leading space, `red;}body{display:none`; the five other tokens refuse `url(`, `(`, `;`, `{`, `}`, `<`, `>`; `space.unit` accepts only `8px`; `font.size.body` accepts `14px` to `16px` only; an undeclared token name is refused; the profile loader (T009) uses this schema, not F-004's looser pattern — `tests/unit/environment-profile-tokens.test.ts` (FR-017; threat T-08; test: itself)
- [x] T008 [P] Write failing profile-loader tests: the 1.1.0 simulated fixture loads; a 1.0.0 profile is refused with a plain message; `hubGroupRoles` that omits a hub group, lists one twice or names a group not in `hubGroupIds` is refused; a role written as an FS name ("SRIH Engager") or unknown string is refused; navigation rows that are not exactly the 15 catalogue items once each, or that name an unknown role, are refused; every refusal message names the field and holds no secret — update `tests/unit/environment-profile.test.ts` (FR-006, NFR-ARC-10; threat T-07; test: itself)
- [x] T009 Make T007 and T008 pass: the loader validates against `specs/010-web-app-shell/contracts/environment-profile.schema.json`, then checks `hubGroupRoles` coverage and the navigation rows against the item keys of the shared catalogue in `packages/navigation-catalogue/` (import it from there; do not copy the list; nothing imports from `apps/web/src`; if dependency rules refuse the import, stop with a G01 note instead of copying) — `services/bff/src/config/environment-profile.ts` (FR-006, NFR-ARC-10; threat T-07, T-08; test: T007, T008)

**Backend roles and `/api/me` 1.1.0**

- [x] T010 [P] Write failing unit tests for `rolesHeldBy(hubGroups, hubGroupRoles)`: one group → its roles; two groups → the union in `HubRoleId` order (engager first, support_admin last); the board-reader group → `[]`; a group not in the mapping contributes nothing; the input order never changes the output — `tests/unit/hub-roles.test.ts` (FR-004, FR-005; role identifiers carry-in; test: itself)
- [x] T011 Make T010 pass — `services/bff/src/auth/hub-roles.ts` (FR-004, FR-005; test: T010)
- [x] T012 [P] Write failing tests that extend the `decideAuthOutcome` order test: after the hub-group check, an account whose hub groups give no role is refused `403 not_allowed` with logged reason `no_hub_role`; the response body is byte-equal to the body for `no_hub_group`; steps 1 to 8 keep their order and results; a signed-in outcome carries `roles` — update `tests/unit/auth-decision.test.ts` (FR-004; threat T-05, T-06; test: itself)
- [x] T013 Make T012 pass: add step 9 `no_hub_role` and carry the roles into the signed-in outcome — `services/bff/src/auth/auth-decision.ts` (FR-004; threat T-05, T-06; test: T012)
- [x] T014 [P] Write a failing integration test with the backend harness and the identity mock, simulated mode: a board-reader token gets 403 `not_allowed`, the log line `request.refused` holds reason `no_hub_role` and the correlation id, and the body equals that of a no-hub-group token; a single-role token gets 200 whose body validates against `bff-me.openapi.yaml` with a structural validator that refuses undeclared properties, `roles` holds role identifiers in `HubRoleId` order, `environmentMode` equals the profile `mode`; a two-group token gets the union; `userPrincipalName` and `groupIds` are still present (F-004 compatibility) — `tests/integration/f010-no-hub-role.test.ts` (FR-004, FR-005, FR-010; threat T-05, T-06; observability; test: itself)
- [x] T015 Make T014 pass: `GET /api/me` returns `roles` and `environmentMode` (= profile `mode`) — `services/bff/src/api/me-route.ts` (FR-004, FR-010; test: T014)
- [x] T016 Regenerate the web API types from the 1.1.0 contract with `npm run generate:api-types`; the type-check must pass — `apps/web/src/shared/api/bff-types.ts` (FR-004; test: `npm run type-check`)

**Web settings**

- [x] T017 [P] Write failing tests for `pickWebSettings`: `environmentMode` is copied unchecked (`"simulated"` stays, a missing field becomes `null`, `"Live"` stays `"Live"`, `42` stays `42`); `shell` (app name, logo, help, support contact, privacy notice, acknowledgement, navigation, theme) and `buildVersion` (`SRIH_BUILD_VERSION`, default `local`) are copied; the result holds no `hubGroupIds` and no `hubGroupRoles` anywhere (deep search); the build stops with a plain message when the navigation rows do not match the catalogue; the logo path must be a same-origin `/assets/` path — update `tests/unit/web-settings.test.ts` (FR-002, FR-006, FR-010, FR-022; threat T-09; test: itself)
- [x] T018 Make T017 pass: replace `simulated` with `environmentMode`, add `shell` and `buildVersion`, and make `vite.config.ts` use them; the navigation check imports the catalogue from `packages/navigation-catalogue/` — `apps/web/src/shared/config/web-settings.ts`, `apps/web/vite.config.ts` (FR-002, FR-010, FR-022, NFR-ARC-10; threat T-09; test: T017)

**Pure shell modules (used by several stories)**

- [x] T019 [P] Write failing tests for the shared catalogue (`packages/navigation-catalogue/`), labels and allowed items: 15 items in 5 groups in FS §9.3 order with the paths of data-model.md 1.2; only `home` has `built: true`; `HUB_ROLE_LABELS` holds the nine identifier-to-label pairs and each label equals the FS §2.2 cell read from `governance/baseline/functional-spec.md`; `allowedItemKeys` for each of the nine roles equals its FR-006 row; two roles give the union; Compliance Reviewer and Support Admin get Home only; Hub Administrator gets Home and Admin; a group with no allowed item is absent — `tests/unit/shell/navigation-catalogue.test.ts`, `tests/unit/shell/allowed-items.test.ts` (FR-004, FR-005, FR-006, FS-ACC-01, FS-ACC-10 as Support Admin sees Home only; test: itself)
- [x] T020 Make T019 pass. The catalogue, `HUB_ROLE_LABELS` and `allowedItemKeys` live in one shared module under `packages/`, imported by relative path as `packages/design-tokens` is (no workspace entry, no new npm dependency). The web app, the backend loader (T009) and the pack generator (T040) all import it from there; nothing imports from `apps/web/src`. If a `tsconfig` `include` must list the folder, change only that line — `packages/navigation-catalogue/navigation-catalogue.ts`, `packages/navigation-catalogue/allowed-items.ts`, `packages/navigation-catalogue/index.ts` (FR-004, FR-005, FR-006; test: T019)
- [x] T021 [P] Write failing tests for `decideRoute`, `refusedMessage` and `routing`: `/` → `home`; an allowed unbuilt item → `not_ready_yet`; a refused item → `refused`; `/stakeholders/ABC` and `/stakeholders/ZZZ-999` → `refused` for a role without it and `not_found` for one with it; an unknown path → `not_found`; the refused text is character-identical for two different record ids; one role → "…It needs the role X. Ask your hub administrator."; several → "…It needs one of these roles: X, Y or Z…"; `navigate` calls `history.pushState` and a `popstate` event changes the current path; no function calls the backend — `tests/unit/shell/route-decision.test.ts`, `tests/unit/shell/refused-message.test.ts`, `tests/unit/shell/routing.test.ts` (FR-007, FR-008, FR-013, FR-030, FS-ACC-04; threat T-02, T-12; test: itself)
- [x] T022 Make T021 pass; add the `useCurrentPath` hook — `apps/web/src/shared/shell/route-decision.ts`, `apps/web/src/shared/shell/refused-message.ts`, `apps/web/src/shared/shell/routing.ts`, `apps/web/src/features/shell/hooks/useCurrentPath.ts` (FR-007, FR-008, FR-013, FR-030; test: T021)
- [x] T023 [P] Write failing tests for the message table: every message of data-model.md section 4 has the exact text given there; none contains "scope", "persona", a stack-trace pattern, a record-identifier pattern or a code; every action label is not "OK" or "Submit" alone; the notice-panel sentence "Read the notice to continue." is present (it is not yet in data-model.md section 4; `implementation-notes.md` records it for the next plan change); every message addresses "you" or is an instruction — `tests/unit/shell/shell-messages.test.ts` (FR-016, NFR-UX-09, NFR-UX-10; test: itself)
- [x] T024 Make T023 pass, including the notice-panel sentence — `apps/web/src/shared/shell/shell-messages.ts` (FR-016, FR-008, FR-012, FR-013, FR-014; test: T023)
- [x] T025 [P] Write failing tests for `isSimulatedDataMarkerShown(webMode, backendMode)`, one case per row of the marker table in data-model.md 1.4, plus `null`, `undefined`, `42`, `""`, `"LIVE"`, and the pair (`"live"`, `"sandbox"`) → shown — `tests/unit/shell/environment-mode.test.ts` (FR-010, FR-011, SIM-PRN-08; threat T-10; test: itself)
- [x] T026 Make T025 pass — `apps/web/src/shared/shell/environment-mode.ts` (FR-010, FR-011; test: T025)

**Design tokens**

- [x] T027 [P] Write failing tests for the token set: exactly the 19 FS §9.2 names; three value sets (`light`, `dark`, `contrast`); every value `placeholder: true` with the note "Placeholder, not a brand value"; `font.size.body` within 14–16 px, `space.unit` `8px`, `button.primary.case` `uppercase`, `font.family` ends with `"Segoe UI"`; the set validates against `design-tokens.schema.json` — `tests/unit/design-tokens/tokens.test.ts` (FR-017, FR-018; test: itself)
- [x] T028 [P] Write failing contrast tests: every pair of data-model.md 2.3 passes in every set (4.5:1 text, 3:1 large text and interface); running `write-contrast-report.ts` writes `test-results/contrast-report.json`, exits 0 when every pair passes and non-zero for the low-contrast override, and the file validates against `contrast-report.schema.json`; `buttonBackgroundToken` is `color.brand.dark` when white on `color.brand.primary` fails and `color.brand.primary` when it passes; a deliberately low-contrast override makes the report say `passes: false` — `tests/unit/design-tokens/contrast.test.ts` (FR-019, NFR-UX-03; test: itself)
- [x] T029 [P] Write failing tests for applying tokens and for hard-coded values: `applyTokens(set, overrides)` sets one CSS custom property per token (`color.brand.primary` → `--color-brand-primary`) with `style.setProperty`; an override changes the computed value of a probe element; a hostile value is never applied; a scan finds no hex colour, `rgb(` or named colour in `apps/web/src/**/*.tsx` or `*.css` outside the token files, and no old `--colour-` name — `tests/unit/design-tokens/apply-tokens.test.ts`, `tests/unit/design-tokens/no-hard-coded-colours.test.ts` (FR-017, NFR-UX-07, NFR-ARC-10; threat T-08; test: itself)
- [x] T030 Make T027 and T028 pass: the token package with placeholder values for the three sets (neutral greys, one blue-grey accent, no value from any organisation's brand; values accepted only when the contrast test passes) and its README — `packages/design-tokens/tokens.ts`, `packages/design-tokens/token-pairs.ts`, `packages/design-tokens/contrast.ts`, `packages/design-tokens/index.ts`, `packages/design-tokens/README.md` (FR-017, FR-018, FR-019; test: T027, T028)
- [x] T031 Write the contrast report writer so `npm run tokens:contrast` writes `test-results/contrast-report.json` and exits non-zero when any pair fails — `packages/design-tokens/write-contrast-report.ts` (FR-019, SC-005; test: T028)
- [x] T032 Make T029's apply tests pass: merge the package set for the theme with the profile overrides and set the properties before the first render — `apps/web/src/shared/theme/apply-tokens.ts`, `apps/web/src/main.tsx` (FR-017; threat T-08; test: T029)
- [x] T033 Make T029's scan pass: migrate every name in the stylesheet to the FS §9.2 names, add the layout and print rules the later tasks need, and update the existing F-004 components that used the old names — `apps/web/src/shared/design-tokens.css`, `apps/web/src/features/sign-in/components/SignInPage.tsx`, `apps/web/src/features/sign-in/components/SignInMessage.tsx`, `apps/web/src/shared/SimulatedDataMarker.tsx` (FR-017, FR-021; test: T029)

**Checkpoint**: Contracts, backend roles, web settings, pure shell modules and tokens pass. Phases 3 onward may start.

## Phase 3: User Story 8 - Testers get the expected shell for every seeded user from the pack (Priority: P2, built first because every shell test needs it)

**Goal**: The pack generator writes the shell answer key and the identity seed holds an account for every role.

**Independent Test**: Run `npm run generate` twice; compare the shell answer key byte for byte; check coverage and entry counts against the identity seed.

- [x] T034 [P] [US8] Write failing generator tests: `shell-answer-key.json` has one entry per seeded user of the identity seed (the expected count and the per-tenant counts are read from the identity seed and from the pack configuration `data/synthetic/config/pack.json`, never written as a literal in the test); a `shell_shown` entry has `displayName`, `roleIds` (1 to 9, `HubRoleId` order), matching `roleLabels` and `navigationItems` in catalogue order that equal `allowedItemKeys` for those roles; a no-hub-group, board-reader or disabled account has `expectedOutcome` `not_allowed` or `not_signed_in` with `[]` for roles and navigation; every entry names `seededBackends: ["SYS-001"]` and a `SHELL-SIGN-IN-<itemId>` test; two runs with the same configuration and seed are byte-identical; the file validates against `shell-answer-key.schema.json`; roles come from the persona rows, so a profile whose `hubGroupRoles` disagrees makes generation stop — `tests/unit/synthetic/shell-answer-key.test.ts` (FR-025, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SC-008; threat T-07; test: itself)
- [x] T035 [P] [US8] Write failing tests for the seed side: `directory-labels` reads the FS §2.2 "Security role" cell by row and each label equals the baseline cell; the generator check `shell-coverage` fails when any row of data-model.md 5.2 has no active account (only each of the nine roles, two or more roles, no hub group, board-reader group, disabled leaver) and passes on the generated directory; the identity answer key gives `not_allowed` to both board-reader accounts and to the no-role cases; the storyline `regulatory-manager` account holds only `relationship_owner`; the account count equals the count read from the seed and `data/synthetic/config/pack.json` (no literal) and every address is on a simulation domain — update `tests/unit/directory-labels.test.ts`, `tests/unit/generate-directory.test.ts`, new `tests/unit/shell-coverage.test.ts` (FR-026, SYN-SEED-01, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06; test: itself)
- [x] T036 [P] [US8] Write a guard test (a P10 gap: it passes when written and cannot be seen to fail first; it stays in the suite so a later change cannot break it; record it in `implementation-notes.md` as a P10 gap): no file under `apps/`, `services/`, `connectors/` or `packages/` (except tests) names `answer-key/`; the production web build output contains no `DIR-USER-` identifier and no answer-key entry; the loaded hub data holds no answer-key entry — `tests/security/shell-answer-key-isolation.test.ts` (FR-027, NFR-SEC-D07; threat T-17, T-09; test: itself)
- [x] T037 [US8] **Gate (stop point)**: confirm that F-008 is merged into this branch: `data/synthetic/directory/generation-log.json` holds F-008's regenerated generation on pack 2.3.0 and its review record exists under `governance/approvals/`. Then read F-008's cast and counts from its seed and the pack configuration and compare them with FR-026 and the rows of data-model.md 5.2. If F-008 is not merged, **stop this task and every later task in this phase, write a G01 stop note, and make no file change** (H1; G3 carry-in 2). If F-008's cast conflicts with FR-026 (a row of 5.2 cannot be met by the T038 changes alone), stop and write a G3 change request; do not change the expected counts or the cast to fit — no files (FR-026; H1)
- [x] T038 [US8] Extend the seed configuration: `fsRoleRow` per persona (retail-side probe users → row 1 under DG-03, board reader → `null`), `regulatory-manager` in the `relationship-owner` group only (DG-04), and `shell.json` with `profilePath` pointing at the simulated fixture profile — `data/synthetic/config/directory.json`, `data/synthetic/config/shell.json` (FR-026; DG-03, DG-04; test: T035)
- [x] T039 [US8] Make the seed side of T035 pass: `directory-labels.ts` reads FS §2.2 role cells, `generate-directory.ts` computes the identity outcome from roles as well as account kind, `directory-checks.ts` gains `shell-coverage` — `data/synthetic/directory/directory-labels.ts`, `data/synthetic/directory/generate-directory.ts`, `data/synthetic/directory/directory-checks.ts` (FR-025, FR-026; test: T035)
- [x] T040 [US8] Make T034 pass: the answer-key generator step, run by `npm run generate` after the directory step, in canonical JSON, importing the roles-to-items rule from `packages/navigation-catalogue/` (never from `apps/web/src`); it stops if the fixture profile's `hubGroupRoles` disagrees with the persona rows — `data/synthetic/shell/generate-shell-answer-key.ts`, `data/synthetic/generate-pack.ts` (FR-025, FR-027, SYN-KEY-04, SC-008; threat T-07; test: T034)
- [x] T041 [US8] Run `npm run generate` and `npm run validate`; pack version 2.3.0 (if F-008 already set it, keep it; otherwise raise it), regenerate all seeds and answer keys, add the next unused generation id with review `pending`; run `npm run generate` a second time and confirm `git diff --exit-code data/synthetic/answer-key/shell-answer-key.json` is clean; record the generation id and the counts in `implementation-notes.md`. **Stop here for H2** — `data/synthetic/seeds/*`, `data/synthetic/answer-key/*`, `data/synthetic/directory/generation-log.json`, `specs/010-web-app-shell/implementation-notes.md` (FR-025, FR-026, SC-008; DG-11; test: T034, T035, `tests/unit/all-seeds-pack-version.test.ts`)
- [X] T042 [US8] After H2: add the test helper that loads the shell answer key and the real identity seed, picks a seeded account by role (one single-role account per role, one multi-role, the board reader, the no-hub-group account, the disabled leaver, the account with the longest display name) and makes Playwright's global setup use the real seed; change the F-004 tests that expect a board-reader account to sign in so they expect 403 `not_allowed` from the regenerated identity answer key — `tests/helpers/shell-users.ts`, `tests/e2e/global-setup.ts`, `tests/e2e/e2e-seed.ts`, `tests/e2e/sign-in.spec.ts`, `tests/unit/answer-key-flows.test.ts` (FR-027, SYN-KEY-06; test: used by T045 onward)

**Checkpoint**: The answer key exists, is byte-stable and is never loaded into the hub. Tests that sign in seeded users may run once H2 is done.

## Phase 4: User Story 2 - The user sees who they are signed in as and what their roles let them reach (Priority: P1)

**Goal**: The user menu shows the user's name and exact role labels; the navigation shows only what the roles allow; a refused address shows the FR-030 message.

**Independent Test**: The unit and component tests (T043, T044, with T019 and T021) pass in this phase. The comparison of the user menu and the navigation with the answer-key entry for every active seeded hub user (T045, T046) needs the shell and runs after T061 in Phase 5.

- [x] T043 [P] [US2] Write failing component tests for `UserMenu`: the button's name is "User menu, {displayName}"; the open menu shows the display name, each role as its FS §2.2 label (from the identifier) and **Sign out**; no UPN, object id, tenant id or group id appears anywhere in the rendered DOM; a display name of `<img src=x onerror=alert(1)>` is shown as text and creates no element; Escape closes the menu and focus returns to the button; Arrow Down and Up move between items; **Sign out** calls F-004's sign-out once — `tests/unit/shell/components/UserMenu.test.tsx` (FR-004, FR-020; NFR-SEC-D08; threat T-03, T-04; test: itself)
- [x] T044 [P] [US2] Write failing tests for the session view, the opening call and `RefusedPage` (it shows exactly the `refusedMessage` text for the needed role or roles and a **Go to Home** link, and nothing else): `ShellUserView` holds `displayName` and `roles` only (a `SignedInUser` with extra fields yields none of them); `useShellSession` after a full page load makes **exactly one** `GET /api/me` (request log, fake clock, nothing else called) and builds `allowedItemKeys` from the roles; sign-out and time-out clear the session state and the `srih.navigationCollapsed` mark — `tests/unit/shell/shell-user-view.test.ts`, `tests/unit/shell/use-shell-session.test.tsx`, `tests/unit/shell/components/RefusedPage.test.tsx` (FR-004, FR-005, FR-006, FR-007, FR-030; threat T-04, T-13; G3 carry-in 1; test: itself)
- [x] T047 [US2] Make T044's view tests pass — `apps/web/src/shared/shell/shell-user-view.ts` (FR-004; threat T-04; test: T044)
- [x] T048 [US2] Make T044's session tests pass: `useShellSession` calls `GET /api/me` once at sign-in through `BffClient`, builds the view and the allowed items, and clears state at sign-out and time-out — `apps/web/src/features/shell/hooks/useShellSession.ts`, `apps/web/src/features/sign-in/hooks/useSignedInUser.ts` (FR-004, FR-005, FR-006; threat T-13; test: T044)
- [x] T049 [US2] Make T043 pass — `apps/web/src/features/shell/components/UserMenu.tsx` (FR-004, FR-020; threat T-03, T-04; test: T043)
- [x] T050 [US2] Add the refused page, using `refusedMessage` and the Go to Home link — `apps/web/src/features/shell/components/pages/RefusedPage.tsx` (FR-007, FR-030; test: T044, T046)

**Checkpoint**: The user menu, the session view, the opening call and the refused page pass their unit and component tests. The proof for every seeded account (T045, T046) runs after T061 in Phase 5.

## Phase 5: User Story 1 - A signed-in user finds their way around the hub (Priority: P1) — MVP

**Goal**: One consistent frame: header, left navigation, page area with title, footer; pages open by selection and by address.

**Independent Test**: Sign in as a seeded Engager in simulated mode; check the four zones on the landing page and on every allowed item's page, the current item marked, the title matching the item.

- [x] T051 [P] [US1] Write failing component tests for `Header` and `Footer`: the logo `alt` and the app name equal the profile values, and a second profile (`second-brand.json`) shows its own values; the reserved places for search, Ask, capture inbox count and notifications exist, are empty and `aria-hidden`, and no control for them is rendered; the footer shows Help, support contact, **Privacy notice**, version and Acknowledgement of Country from settings; with status `placeholder` Help is text only, has no `href` and shows "Placeholder"; with `client_value` it is an `<a>` with `href` equal to the value and `rel` holding `noopener` and `noreferrer`; a value holding markup creates no element — `tests/unit/shell/components/Header.test.tsx`, `tests/unit/shell/components/Footer.test.tsx` (FR-002, FR-009, FR-022, NFR-ARC-10; threat T-03, T-20; test: itself)
- [x] T052 [P] [US1] Write failing component tests for `PageArea` and `Navigation`: the `h1` is the first element in `main` and holds the page title, then the empty `role-filter-place` (`aria-hidden`; the place only, filtering is F-015: FS-ROL-01 to FS-ROL-04), then the content; the navigation has `aria-label="Main"`, one `h2` per group in order My work, Relationships, Engagement, Insight, Care, a group with no allowed item is absent, the current item has `aria-current="page"` and a mark that is not colour — `tests/unit/shell/components/PageArea.test.tsx`, `tests/unit/shell/components/Navigation.test.tsx` (FR-001, FR-003, FR-006, FR-021; test: itself)
- [X] T053 [P] [US1] Write failing end-to-end tests as a seeded Engager: `banner`, `navigation "Main"`, `main` and `contentinfo` exist on Home and on every allowed item's page; selecting an item changes the address, the title names the item, the item is current, and Back returns to the previous page; opening an allowed item's address directly shows the same page; Home shows the title "Home" and the empty state; Stakeholders shows "This part of the hub is not ready yet. Go to Home." with a link to Home; `/no-such-page` and `/stakeholders/ABC` show "We can't find that page. Check the address or go to Home." inside the shell; no search, Ask, capture count or notification control exists; F-004's sign-in and message pages have no header, navigation or footer — `tests/e2e/shell-frame.spec.ts` (FR-001, FR-003, FR-008, FR-009, FR-013, FS-ACC-04; test: itself; needs H2)
- [x] T054 [P] [US1] Write a failing performance test on the production build (`vite build` then `vite preview`, simulated mode, 20 loads per shell page kind): p95 load ≤ 3000 ms, Largest Contentful Paint ≤ 2500 ms, input response ≤ 200 ms for a key press and a click on the user menu; results written to `test-results/shell-performance.json` — `tests/performance/playwright.shell.config.ts`, `tests/performance/shell-pages.perf.spec.ts` (FR-024, NFR-PERF-02, NFR-PERF-11, SC-007; test: itself)
- [x] T055 [P] [US1] Write a guard test (a P10 gap: the budget is the measured size + 20%, so it passes before any shell code; record it in `implementation-notes.md` as a P10 gap): the gzip size of the first-load JavaScript is not above the budget recorded by T001 — `tests/performance/bundle-size.test.ts` (NFR-PERF-02; FE-33; DG-08; test: itself)
- [x] T056 [P] [US1] Change the F-004 tests that read `SignedInHome`, the UPN or group ids on screen so they assert the shell instead (name and role labels, no UPN and no group id): they must fail until `SignedInHome` is gone — `tests/e2e/sign-in.spec.ts`, `tests/e2e/sign-out.spec.ts`, `tests/unit/sign-in-components.test.tsx` (FR-004; D2; test: itself)
- [x] T057 [US1] Build `Shell`, `Header` (logo place, app name, status-strip place, user menu place, reserved header places) and `PageArea` (title as `h1`, role filter place), and add the neutral placeholder logo — `apps/web/src/features/shell/components/Shell.tsx`, `apps/web/src/features/shell/components/Header.tsx`, `apps/web/src/features/shell/components/PageArea.tsx`, `apps/web/public/assets/srih-placeholder-logo.svg` (FR-001, FR-002, FR-003, FR-009, BI-02, BI-04; test: T051, T052)
- [x] T058 [US1] Build `Navigation` from `allowedItemKeys` and the catalogue (imported from `packages/navigation-catalogue/`): groups, current item, links that call `navigate` — `apps/web/src/features/shell/components/Navigation.tsx` (FR-006, FR-021; test: T052)
- [x] T059 [US1] Build `Footer` from the settings, using the shared placeholder label — `apps/web/src/features/shell/components/Footer.tsx`, `apps/web/src/shared/shell/browser-marks.ts` (FR-022, NFR-ARC-10; threat T-20; test: T051)
- [x] T060 [US1] Build the pages and the page switch: `HomePage` (title and empty state, data-model.md 4), `NotReadyYetPage`, `NotFoundPage`, each using `decideRoute` — `apps/web/src/features/shell/components/pages/HomePage.tsx`, `apps/web/src/features/shell/components/pages/NotReadyYetPage.tsx`, `apps/web/src/features/shell/components/pages/NotFoundPage.tsx` (FR-008, FR-013; test: T053)
- [x] T061 [US1] Make the app show the shell once signed in, remove `SignedInHome`, and set the document language — `apps/web/src/app/App.tsx`, `apps/web/src/features/sign-in/components/SignedInHome.tsx` (removed), `apps/web/index.html` (FR-001, FR-004; D2; test: T053, T056)
- [X] T045 [US2] Write end-to-end tests, after T061 because they need the whole shell (a verification written after the code, so a P10 gap: record it in `implementation-notes.md`; the failing-first tests for the same requirements are T019, T043 and T044), that loop over every `shell_shown` entry of the answer key (one sign-in each, simulated mode): the name and role labels in the user menu and the items in the navigation equal the entry exactly (no missing and no extra item, group order as FS §9.3); one single-role account per role (nine) sees exactly its FR-006 row; a two-role account sees both roles and the union; the user menu is closed on arrival — `tests/e2e/shell-identity.spec.ts`, `tests/e2e/shell-navigation.spec.ts` (FR-004, FR-005, FR-006, FR-025, FR-027, SC-001, SC-002; test: itself; needs H2)
- [X] T046 [US2] Write end-to-end tests, after T061 because they need the whole shell (a verification written after the code, so a P10 gap: record it in `implementation-notes.md`; the failing-first tests for the same requirements are T021 and T044): a seeded Engager opening `/admin`, `/data-quality` and `/stakeholders/ABC` sees the exact FR-030 text naming the needed role(s) and a **Go to Home** link, and no other page content; the text for `/admin/A` and `/admin/B` is identical; a board-reader account, a no-hub-group account and the disabled leaver get F-004's not-allowed or not-signed-in page and no shell region; a hub administrator opening `/admin` sees the not-ready-yet page — `tests/e2e/shell-refused.spec.ts` (FR-007, FR-030, FS-ACC-01, FS-ACC-04; threat T-01, T-02, T-05, T-12; test: itself; needs H2)
- [x] T062 [US1] Make T054 pass and keep T055 passing: run the production build and the performance run; if a budget fails, split pages with `React.lazy` (no new package) and record the figures in `implementation-notes.md` — `apps/web/src/features/shell/components/Shell.tsx`, `specs/010-web-app-shell/implementation-notes.md` (FR-024, NFR-PERF-02, NFR-PERF-11; test: T054, T055)

**Checkpoint**: A seeded user signs in and moves around the frame, and name, role labels, allowed items and refusals are right for every seeded account (T045, T046, T053). This is the MVP.

## Phase 6: User Story 3 - Anyone looking at the screen knows the data is simulated (Priority: P1)

**Goal**: The "SIMULATED DATA" marker shows on every page and state unless both the web app and the backend say live.

**Independent Test**: Open every page kind that exists after Phase 5 in simulated, sandbox, missing and unrecognised modes at 1280 and 1000 pixels and in print; give the live value to the web app alone and check it is absent. The hub-unavailable page and the 375 and 320 pixel widths exist only after Phases 8 and 9 and are checked in T107.

- [x] T063 [P] [US3] Write failing component tests for `StatusStrip`: it shows the mode as text and the words "SIMULATED DATA" with a text-named icon for simulated, sandbox, `null` and `"Live"`; with `environmentMode: "live"` and a fake backend answer `live` the marker is absent; with `live` and a backend answer `sandbox` it is shown; no control, key or prop hides it; the reserved `connector-status-place` is empty, has a fixed width, and the bounding boxes of the other header items are equal with the place empty and filled with a test string — `tests/unit/shell/components/StatusStrip.test.tsx` (FR-010, FR-011, FR-021, FR-031, SIM-PRN-08, BI-21; threat T-10; test: itself)
- [X] T064 [P] [US3] Write failing end-to-end tests: for each page kind that exists after Phase 5 (home, not-ready-yet, refused, not-found, sign-in, sign-in message) × {simulated, sandbox, missing, unrecognised} × {1280, 1000} pixels (the hub-unavailable page and the 375 and 320 pixel widths are in T107), the marker text is present and readable (axe `color-contrast` passes on it) and not covered by other content; at 200% zoom it stays visible; in print media it is visible and its text is "SIMULATED DATA", and `page.pdf()` is produced; pressing Escape or any control in the strip does not hide it. **Modes other than simulated (convergence feedback 2):** against the mocks the sign-in fails closed in those modes (F-004 T060: plain OpenID Connect only in simulated mode), so the signed-in page kinds are checked in simulated mode only; in sandbox, missing and unrecognised the marker is checked on the pages reachable without signing in (the sign-in page and the sign-in message, which there is F-004's "Something went wrong while signing in" message), at 200% zoom and in print on those pages, and a test checks that the hub never opens. Runs: `npm run test:e2e`, `npm run test:e2e:mode-sandbox`, `npm run test:e2e:mode-missing`, `npm run test:e2e:mode-unrecognised` — `tests/e2e/shell-marker.spec.ts` (FR-010, FR-021, SIM-PRN-08, SC-003; screens only, document footers are F-003's SIM-DAT-09; threat T-10; test: itself)
- [x] T065 [P] [US3] Change the F-004 marker tests that use `settings.simulated` so they use `environmentMode` and the fail-safe rule — `tests/unit/sign-in-components.test.tsx`, `tests/e2e/sign-in.spec.ts` (FR-010; D3; test: itself)
- [x] T066 [US3] Build `StatusStrip` (mode text, marker, reserved connector-status place) and make `SimulatedDataMarker` use `isSimulatedDataMarkerShown`; `Header` renders the strip — `apps/web/src/features/shell/components/StatusStrip.tsx`, `apps/web/src/shared/SimulatedDataMarker.tsx`, `apps/web/src/features/shell/components/Header.tsx` (FR-010, FR-011, FR-031; threat T-10; test: T063)
- [x] T067 [US3] Show the strip alone at the top of F-004's sign-in and sign-in-message pages; add the print rule that keeps the strip and hides the navigation; make the `Shell` render it in every state that exists by this phase (T082 adds it to the hub-unavailable state) — `apps/web/src/app/App.tsx`, `apps/web/src/shared/design-tokens.css` (FR-010, SIM-PRN-08; test: T064)

**Checkpoint**: The marker is fail safe on every page that exists after Phase 5, at 1280 and 1000 pixels and in print. The hub-unavailable page and 375 and 320 pixels are verified in T107.

## Phase 7: User Story 4 - A keyboard or screen-reader user can use the frame from the first screen (Priority: P1)

**Goal**: WCAG 2.1 AA on every shell page and state.

**Independent Test**: Run axe on every page kind that exists after Phase 5 at 1280 and 1000 pixels in the light theme, then a keyboard-only walk. The dark and contrast themes (chosen from the Teams address, T090), 375 and 320 pixels (T076) and the hub-unavailable page (T080) are checked in T107.

- [X] T068 [P] [US4] Write failing end-to-end accessibility tests: axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) reports 0 violations on every page kind that exists after Phase 5 (home, not-ready-yet, refused, not-found, sign-in, sign-in message) at 1280 and 1000 pixels in the light theme (the other widths, the dark and contrast themes and the hub-unavailable page are in T107); the first Tab stop is "Skip to main content" and it moves focus to `main`; Tab visits every control in header, navigation, page area, footer order, each with a visible focus indicator (computed outline differs from the unfocused state) and none traps focus; the browser tab title is "{page title} – {appName}"; after a page change focus is on the `h1`; there is one `h1` per page matching the title; Escape closes the user menu and returns focus — `tests/e2e/shell-accessibility.spec.ts` (FR-020, NFR-UX-01, NFR-UX-05, SC-004; test: itself; needs H2)
- [X] T069 [P] [US4] Write failing end-to-end tests with `forced-colors: active` and greyscale emulation: the current item still has `aria-current` and a visible non-colour mark, the marker still has its text, and every status text is present; and a test with `second-brand.json`: the computed colours, font size and spacing of the shell change with no code change, and `npm run tokens:contrast` run for the overrides writes a report for the new values — `tests/e2e/shell-colour-signals.spec.ts` (FR-017, FR-019, FR-021, NFR-UX-04, NFR-UX-07; test: itself)
- [x] T070 [P] [US4] Write failing component tests for page changes: after `navigate` to another item the document title is "{page title} – {appName}" (profile app name), focus is on the `h1` of the new page, and a popstate (Back) does the same; the title for the refused, not-found and not-ready-yet pages names that page — `tests/unit/shell/components/page-change.test.tsx` (FR-020, NFR-UX-05; test: itself)
- [x] T071 [US4] Make T068 pass: skip link first in the tab order, region landmarks, one `h1`, title update and focus-to-`h1` on every page change, visible focus style from tokens, Escape behaviour — fix every axe finding in the files it names — `apps/web/src/features/shell/components/Shell.tsx`, `apps/web/src/features/shell/components/PageArea.tsx`, `apps/web/src/features/shell/components/Navigation.tsx`, `apps/web/src/shared/design-tokens.css` (FR-020; test: T068, T070)
- [x] T072 [US4] Make T069 pass: forced-colours and greyscale rules and the non-colour mark on the current item and on status text — `apps/web/src/shared/design-tokens.css`, `apps/web/src/features/shell/components/Navigation.tsx` (FR-021; test: T069)
- [x] T073 [US4] Run `npm run tokens:contrast` and confirm `test-results/contrast-report.json` has `allPass: true`; fix the token values (T030) only through the report's result — `packages/design-tokens/tokens.ts` (FR-019, SC-005; test: T028)

**Checkpoint**: Zero axe violations on the Phase 5 page kinds at 1280 and 1000 pixels in the light theme, the keyboard walk passes and the contrast report passes for every token set. Dark and contrast themes in the browser, 375 and 320 pixels and the hub-unavailable page are verified in T107.

## Phase 8: User Story 5 - The frame works on desktop, tablet and phone widths (Priority: P2)

**Goal**: The navigation follows FS §9.7 at each width.

**Independent Test**: Show the shell at 1280, 1000 and 375 pixels and check the navigation form.

- [x] T074 [P] [US5] Write failing component tests: `useNavigationCollapse` stores `srih.navigationCollapsed` (`yes` or `no`) in `sessionStorage` only and clears it at sign-out; `BottomBar` renders Home and More only (no Capture, Ask or Search control; their places exist and are `aria-hidden`); `MorePanel` lists exactly the allowed items and closes on Escape with focus returned to More — `tests/unit/shell/components/BottomBar.test.tsx`, `tests/unit/shell/components/MorePanel.test.tsx`, `tests/unit/shell/use-navigation-collapse.test.tsx` (FR-009, FR-023; threat T-13; test: itself)
- [X] T075 [P] [US5] Write failing end-to-end tests: at 1280 pixels the navigation shows group and item names; at 1000 it shows icons, each link with an accessible name and a visible label on focus; at 375 a bottom bar with Home and More replaces it and More opens the allowed items; collapsing at 1280 is kept across page moves and cleared after sign-out; the seeded user with the longest display name shows it in full or shortened with the full name in the accessible name and on focus, and no two header items overlap (bounding boxes) at each width; at 1000 pixels a link's visible label also shows on hover, not only on focus — `tests/e2e/shell-responsive.spec.ts` (FR-023, NFR-UX-06, FR-004; test: itself; needs H2)
- [x] T076 [US5] Build `useNavigationCollapse`, `BottomBar`, `MorePanel` and the responsive rules — `apps/web/src/features/shell/hooks/useNavigationCollapse.ts`, `apps/web/src/features/shell/components/BottomBar.tsx`, `apps/web/src/features/shell/components/MorePanel.tsx`, `apps/web/src/shared/design-tokens.css` (FR-023, FR-009; test: T074, T075)

**Checkpoint**: The three widths work (1280, 1000, 375). 320 pixels is verified in T107.

## Phase 9: User Story 6 - Errors and empty states tell the user what happened and what to do (Priority: P2)

**Goal**: One sentence and one action for every failure and empty state; the call pattern keeps `/api/me` under the rate limit.

**Independent Test**: Drive the backend down, an unknown address, a faulting page, an empty page and a time-out.

- [x] T077 [P] [US6] Write failing component tests: `EmptyState` and `PageMessage` each render exactly one sentence and exactly one action element; `PageErrorBoundary` around a page that throws shows "Something went wrong on this page. Try again, or go to Home." with **Try again** and a link to Home while `Header`, `Navigation`, `Footer` and the marker remain rendered and operable; **Try again** re-renders the page; `HubUnavailable` shows the message and **Try again**, shows the status strip with the marker (FR-010), and renders no display name, role or navigation item — `tests/unit/shell/components/EmptyState.test.tsx`, `tests/unit/shell/components/PageErrorBoundary.test.tsx`, `tests/unit/shell/components/HubUnavailable.test.tsx` (FR-012, FR-014, FR-015; threat T-14, T-16; test: itself)
- [x] T078 [P] [US6] Write failing fake-clock tests that extend `use-shell-session.test.tsx` (request log counts exactly): a full page load makes 1 call; 20 page moves make 0 further calls; three focus events within 60 seconds make 1 call; a focus event at 61 seconds makes 1 more; a 401 or 403 on a later call makes 1 confirming call; a 503 or no answer replaces the session with the unavailable state and clears name, roles and navigation; **Try again** calls again; after a 429 no call is made until **Try again** and not before `Retry-After`; each answer refreshes `environmentMode`; nothing is written to storage or queued — `tests/unit/shell/use-shell-session.test.tsx` (FR-012, NFR-AVL-12; threat T-16, T-21; DG-14; test: itself)
- [X] T079 [P] [US6] Write failing end-to-end tests with the backend down through the mock-control fault (F-004 harness): at opening the page shows "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." and **Try again**, with no name, role or navigation in the DOM and no request other than `GET /api/me`; after sign-in, with the backend down, a focus event 61 seconds later (fake clock) shows the same message; Try again after recovery shows the shell; an expired session shows F-004's time-out message and no shell; no page of this phase shows a code, stack trace or record identifier — `tests/e2e/shell-faults.spec.ts` (FR-012, FR-013, FR-014, FR-016, NFR-AVL-12, SC-006; test: itself; needs H2)
- [x] T080 [US6] Build `EmptyState`, `PageMessage`, `PageErrorBoundary` (the one class component, with a comment citing FE-13 and DG-07) and `HubUnavailable` — `apps/web/src/shared/shell/EmptyState.tsx`, `apps/web/src/shared/shell/PageMessage.tsx`, `apps/web/src/features/shell/components/PageErrorBoundary.tsx`, `apps/web/src/features/shell/components/HubUnavailable.tsx` (FR-012, FR-014, FR-015, FR-016; test: T077)
- [x] T081 [US6] Extend `useShellSession` with the call pattern: window-focus rule (at most one call per 60 seconds), one confirming call after a 401 or 403, the unavailable state, `Retry-After` for 429 — `apps/web/src/features/shell/hooks/useShellSession.ts` (FR-012, NFR-AVL-12; threat T-21; DG-14; test: T078, T079)
- [x] T082 [US6] Wrap the page area in `PageErrorBoundary`; make the shell render `HubUnavailable` in place of the whole frame; make `HubUnavailable` render the status strip; make pages use `EmptyState` and `PageMessage` — `apps/web/src/features/shell/components/Shell.tsx`, `apps/web/src/features/shell/components/pages/*.tsx` (FR-012, FR-014, FR-015; test: T077, T079)

**Checkpoint**: Every failure shows one sentence and one action; `/api/me` is called at most as the pattern allows.

## Phase 10: User Story 7 - The user knows what the hub captures and why, and where to get help (Priority: P3)

**Goal**: A privacy notice on first sign-in per browser, reachable from the footer.

**Independent Test**: Sign in on a fresh browser profile; notice shown once; footer opens it.

- [x] T083 [P] [US7] Write failing component tests: `usePrivacyNotice` shows the notice when `srih.privacyNoticeSeen` is absent and not when it is `yes`; **I understand** writes exactly `yes` and nothing else; Escape closes the dialog and writes no mark (no acceptance is recorded); the shell then renders only the status strip and a panel with the sentence "Read the notice to continue." and one action that reopens the notice, and none of the name, roles, navigation or page content; **I understand** then writes `yes` and the shell shows; with `localStorage` throwing the notice shows at every sign-in; the notice text is shown as text, and in the UST fixture it carries the "Placeholder" label — `tests/unit/shell/components/PrivacyNotice.test.tsx`, `tests/unit/shell/use-privacy-notice.test.tsx` (FR-022, NFR-PRV-06; threat P-02, P-03, P-05; I4 decided: Escape records no acceptance and hub content stays hidden; test: itself)
- [X] T084 [P] [US7] Write failing end-to-end tests on a fresh browser context: first sign-in shows the notice and it must be accepted before any hub content is shown; pressing Escape closes it, no `srih.privacyNoticeSeen` is written, the page shows only the "Read the notice to continue." panel (no name, role, navigation or page content in the DOM), and its action reopens the notice; accepting shows the shell; a second sign-in in the same context does not show it; **Privacy notice** in the footer opens the same text on every page kind; Help, support contact, version and Acknowledgement of Country show from the profile values with the "Placeholder" label in the UST fixture; `localStorage` holds only `srih.privacyNoticeSeen=yes` and holds no name or id — `tests/e2e/shell-footer.spec.ts` (FR-022, NFR-PRV-06; REG-003; threat P-03; test: itself; needs H2)
- [x] T085 [US7] Build `usePrivacyNotice` and `PrivacyNotice` (native modal `<dialog>`, **I understand**), the "Read the notice to continue." panel that stands in place of all hub content until the notice is accepted, and wire the footer button — `apps/web/src/features/shell/hooks/usePrivacyNotice.ts`, `apps/web/src/features/shell/components/PrivacyNotice.tsx`, `apps/web/src/features/shell/components/Footer.tsx`, `apps/web/src/features/shell/components/Shell.tsx` (FR-022, NFR-PRV-06; test: T083, T084)

**Checkpoint**: Notice once per browser; footer always reaches it.

## Phase 11: User Story 9 - The shell works inside Teams and offers a quick jump (Priority: P2)

**Goal**: Teams tab mode without the Teams library, a command palette, and a framing rule.

**Independent Test**: Open the shell with the Teams address values in each theme; press Ctrl+K as each role; open a refused deep link.

- [x] T086 [P] [US9] Write failing unit tests for `readTeamsHost`: `host=teams` is accepted; `theme` accepts only `default`, `dark`, `contrast`; `page` accepts only a catalogue item key and is never used as a path; any other value is ignored; values are read once and kept in `sessionStorage` as `srih.host` and `srih.teamsTheme`; sign-out clears them; an address with `page=//evil.example` goes nowhere — `tests/unit/shell/teams-host.test.ts` (FR-028; threat T-11; test: itself)
- [x] T087 [P] [US9] Write failing component tests for `CommandPalette`: Ctrl+K opens it and prevents the browser default; the options are exactly the pages the user's roles allow (same set as the navigation, for each of the nine roles); typing filters by page name only; Enter opens the page; arrow keys move; the combobox and listbox roles and an accessible name "Go to a page" are present; Escape closes it and focus returns to the element that had it — `tests/unit/shell/components/CommandPalette.test.tsx` (FR-029, FS-ACC-01, NFR-UX-05; test: itself)
- [X] T088 [P] [US9] Write failing end-to-end tests: with `?host=teams` there is no logo and app-name Header but the status strip and user menu show; with `theme=dark` and `theme=contrast` the matching token set is applied and axe reports 0 violations; `page=stakeholders` opens that page for an allowed role and `page=admin` as a seeded Engager shows the refused message; Ctrl+K as a seeded user of each role lists exactly the answer-key items and choosing one opens it; the strip shows the mode as text and the connector-status place keeps its width — `tests/e2e/shell-teams.spec.ts` (FR-028, FR-029, FR-031, FS-CAP-08, NFR-UX-02; threat T-12; test: itself; needs H2)
- [x] T089 [P] [US9] Write failing end-to-end header tests on the preview server: `GET /` and a deep path carry `Content-Security-Policy` with `frame-ancestors` listing only the DG-15 Teams hosts and no `*`; an `iframe` from another origin does not load the shell; the Teams hosts constant carries the comment for H6 — `tests/e2e/shell-headers.spec.ts` (FR-028; threat T-19; DG-15; test: itself)
- [x] T090 [US9] Build `teams-host.ts` and the Teams slim bar (status strip and user menu, no logo or app name) — `apps/web/src/shared/shell/teams-host.ts`, `apps/web/src/features/shell/components/Header.tsx` (FR-028, FR-031; threat T-11; test: T086, T088)
- [x] T091 [US9] Build `useCommandPaletteShortcut` and `CommandPalette` — `apps/web/src/features/shell/hooks/useCommandPaletteShortcut.ts`, `apps/web/src/features/shell/components/CommandPalette.tsx` (FR-029; test: T087, T088)
- [x] T092 [US9] Set the preview server's `Content-Security-Policy: frame-ancestors` from one constant listing `teams.microsoft.com`, `*.teams.microsoft.com`, `teams.cloud.microsoft`, `*.cloud.microsoft`, `*.office.com`, `*.microsoft365.com`, with the comment that the security lead confirms it (H6); F-011 owns the hosted value — `apps/web/vite.config.ts` (FR-028; threat T-19; DG-15; test: T089)
- [X] T107 [US3] [US4] Closing verification of the cases that earlier phases cannot reach, written after T092 once the hub-unavailable page (T080), the 375 and 320 pixel layouts (T076) and the dark and contrast themes from the Teams address (T090) exist (a verification written after the code, so a P10 gap: record it in `implementation-notes.md`; the failing-first tests are T063, T064 and T068). Marker: on the hub-unavailable page in simulated, sandbox, missing and unrecognised modes at 1280, 1000, 375 and 320 pixels, and on every other page kind at 375 and 320 pixels, the marker text is present, readable (axe `color-contrast` passes) and not covered. Accessibility: axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) reports 0 violations on the hub-unavailable page, on every page kind at 375 and 320 pixels, and in the dark and contrast themes (`theme=dark`, `theme=contrast`) at 1280, 1000, 375 and 320 pixels. **Modes other than simulated (convergence feedback 2):** the sign-in fails closed against the mocks there (see T064), so the hub-unavailable page, the signed-in page kinds and the themes run in simulated mode only; in sandbox, missing and unrecognised the marker and axe are checked on the sign-in page and the sign-in message at 375 and 320 pixels, and the hub-unavailable page's marker in those three modes is checked by `tests/unit/shell/components/HubUnavailable.test.tsx` (the page needs a signed-in session) — `tests/e2e/shell-closing-verification.spec.ts` (FR-010, FR-020, FR-021, FR-023, NFR-UX-01, NFR-UX-06, SIM-PRN-08, SC-003, SC-004; test: itself; needs H2)

**Checkpoint**: Teams mode, palette and framing rule pass, and T107 verifies the closing cases of Phases 6 and 7.

## Phase 12: Polish and cross-cutting concerns

**Purpose**: Security, residency, observability, documents and the mandatory closing tasks.

- [x] T093 [P] Write and run guard source-scan tests (P10 gaps: they may pass when written; record them in `implementation-notes.md` as P10 gaps): no `dangerouslySetInnerHTML` and no `innerHTML` under `apps/web/src/features/shell/` or `apps/web/src/shared/shell/`; exactly one class component in `apps/web/src` (`PageErrorBoundary`); no hard-coded app name, contact address or colour outside the settings and token files (NFR-ARC-10); no `localStorage` write other than `srih.privacyNoticeSeen`; no token or secret in any storage write; no file under `services/`, `data/`, `connectors/` or `packages/` imports from `apps/web/src` (the catalogue is shared from `packages/navigation-catalogue/`) — `tests/security/shell-source-scan.test.ts` (NFR-ARC-10, NFR-SEC-D08; threat T-03, T-08, T-13; test: itself)
- [X] T094 [P] Write a guard end-to-end request-log test over every shell page (a P10 gap: no direct call exists to see it fail; record it in `implementation-notes.md` as a P10 gap): the only requests are the web app's own origin, the trusted issuer and `GET /api/me`; no direct call is added — `tests/e2e/shell-requests.spec.ts` (no new direct call, plan.md "Direct calls"; FR-012, FR-004; threat T-21; test: itself; needs H2)
- [x] T095 [P] Run `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py`; both must report 0 problems and no new scope or region; record the result in `implementation-notes.md` — `specs/010-web-app-shell/implementation-notes.md` (NFR-INT-05; AGENTS.md "Never"; P9)
- [x] T096 [P] Observability check: a test that every `no_hub_role` refusal writes one `request.refused` log line with the correlation id and reason and no token or group id; metrics and alerts are not applicable (delivery to monitoring is F-008) — `tests/integration/f010-no-hub-role.test.ts` (FR-004; threat T-05, T-06; test: T014 extended)
- [x] T097 [P] Write the pipeline additions as a proposal: steps for `npm run tokens:contrast`, `npm run test:perf:shell`, the shell end-to-end specs and the answer-key determinism check, with a hand-off note listing H3 to H7 and what must still be run by a person in sandbox mode (H6, H9) — `pipeline/proposed/ci-f010-additions.yml`, `pipeline/proposed/F-010-handoff.md` (FR-024, FR-027, NFR-INT-11; AGENTS.md "Files that are never yours to write")
- [x] T098 [P] Documents: check the F-010 section of `docs/architecture/architecture.md` against what was built (containers, TB2, TB7, TB8, sequences with failure paths) and correct any difference; list in `implementation-notes.md` every plan document changed — `docs/architecture/architecture.md`, `specs/010-web-app-shell/implementation-notes.md` (FR-001, FR-010, FR-028; P17)
- [X] T099 Run the commands of plan.md "Commands" (`npm run build`, `npm test`, `npm run lint`, `npm run type-check`, the two governance scans, `npm run test:e2e`, `npm run test:perf:shell`) and the traceability check `python3 governance/scripts/check_traceability.py --feature 010 --stage implement`; fix what fails; record each result as Observed in `implementation-notes.md` — `specs/010-web-app-shell/implementation-notes.md` (FR-001 to FR-031, so FR-001, FR-024, FR-031; SC-001 to SC-008)

**Mandatory closing tasks**

- [x] T100 NFR verification per D05: for each row of `nfr-verification-plan.md` record the evidence file and result (Playwright report, `contrast-report.json`, `shell-performance.json`, Vitest report) — `specs/010-web-app-shell/implementation-notes.md` (NFR-UX-01 to NFR-UX-10, NFR-PRV-06, NFR-AVL-12, NFR-PERF-02, NFR-PERF-11, NFR-ARC-10, NFR-INT-02, NFR-INT-05, NFR-SEC-D07, NFR-SEC-D08)
- [x] T101 Security scan and threat-model checks per D04: for each threat T-01 to T-21 and P-01 to P-06 record the test that proves it and its result — `specs/010-web-app-shell/implementation-notes.md` (FR-007, FR-010, FR-028; threat model)
- [x] T102 Run book, monitoring and rollback: write the run steps (generate, start, contrast, perf), what F-008 monitors (`no_hub_role` refusals) and the rollback: one revert of the F-010 commits returns to F-008's seed (pack 2.3.0, F-008's generation), not GEN-004 on pack 2.2.0 as plan.md "Rollback" still says; no regeneration; the run book and `implementation-notes.md` say that G3 carry-in 2 supersedes that plan.md wording — `specs/010-web-app-shell/runbook.md` (NFR-AVL-12; P14)
- [x] T103 Docs and release notes draft: what users see (frame, roles, marker, notice), what a person must still supply (OI-03 brand values and notice text, G7), known limits (DG-06 theme after reload, F-018 package and SSO) — `specs/010-web-app-shell/release-notes-draft.md` (FR-022, FR-028; OI-03)
- [x] T104 Write `implementation-notes.md` sections: "How to read this change" (one short paragraph per commit group), the Observed failing-then-passing run only for the test tasks that were seen to fail before their code (never claimed for the others), a "P10 gaps" section that lists the guard tests T036, T055, T093 and T094 and the after-the-code verification tasks T045, T046 and T107, each with its reason, the DG-13 note (no spec reorder), the plan documents changed, and open items for people (H1 to H9) — `specs/010-web-app-shell/implementation-notes.md` (FR-025, FR-031 order note; code readability standard RD-29)
- [x] T105 Pull request note: the "How to read this change" text for the pull request, copied from T104 — `specs/010-web-app-shell/implementation-notes.md` (FR-001 to FR-031, so FR-001, FR-031; RD-29)
- [x] T106 Tick every completed box in this file and change nothing else in it (AGENTS.md; notes go to `implementation-notes.md`) — `specs/010-web-app-shell/tasks.md` (FR-001 to FR-031, so FR-001, FR-031)

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T052, T053, T057, T061 | T052, T053 |
| FR-002 | T017, T018, T051, T057 | T017, T051 |
| FR-003 | T052, T053, T057 | T052, T053 |
| FR-004 | T006, T010, T011, T012, T013, T014, T015, T016, T019, T020, T043, T044, T047, T048, T049, T056, T061 | T006, T010, T012, T014, T019, T043, T044, T045, T056 |
| FR-005 | T010, T011, T014, T019, T020, T044, T045, T048 | T010, T019, T044, T045 |
| FR-006 | T005, T008, T009, T017, T018, T019, T020, T045, T052, T058 | T008, T017, T019, T045, T052 |
| FR-007 | T021, T022, T046, T050 | T021, T046 |
| FR-008 | T021, T022, T023, T024, T053, T060 | T021, T053 |
| FR-009 | T051, T053, T057, T074, T076 | T051, T053, T074 |
| FR-010 | T006, T014, T015, T017, T018, T025, T026, T063, T064, T066, T067, T107 | T025, T063, T064, T107 |
| FR-011 | T004, T005, T025, T026, T063, T066 | T004, T025, T063 |
| FR-012 | T023, T024, T077, T078, T079, T080, T081, T082 | T077, T078, T079 |
| FR-013 | T021, T022, T053, T060, T079 | T021, T053 |
| FR-014 | T077, T079, T080, T082 | T077, T079 |
| FR-015 | T077, T080, T082 | T077 |
| FR-016 | T023, T024, T079, T080 | T023, T079 |
| FR-017 | T007, T027, T029, T030, T032, T033, T069 | T007, T027, T029, T069 |
| FR-018 | T004, T005, T027, T030 | T004, T027 |
| FR-019 | T002, T003, T028, T030, T031, T069, T073 | T002, T028, T069 |
| FR-020 | T043, T049, T068, T070, T071, T107 | T043, T068, T070, T107 |
| FR-021 | T052, T058, T063, T064, T069, T072, T107 | T052, T063, T064, T069, T107 |
| FR-022 | T004, T005, T017, T018, T051, T059, T083, T084, T085 | T004, T017, T051, T083, T084 |
| FR-023 | T074, T075, T076, T107 | T074, T075, T107 |
| FR-024 | T002, T003, T054, T062 | T002, T054 |
| FR-025 | T034, T039, T040, T041, T042, T045 | T034, T045 |
| FR-026 | T035, T037, T038, T039, T041 | T035 |
| FR-027 | T036, T040, T042, T045, T053 | T036, T045 |
| FR-028 | T086, T088, T089, T090, T092 | T086, T088, T089 |
| FR-029 | T087, T088, T091 | T087, T088 |
| FR-030 | T021, T022, T046, T050 | T021, T046 |
| FR-031 | T063, T066, T088, T090 | T063, T088 |
| NFR-UX-01 | T068, T071, T107 | T068, T107 |
| NFR-UX-02 | T088 | T088 |
| NFR-UX-03 | T028, T073 | T028 |
| NFR-UX-04 | T069, T072 | T069 |
| NFR-UX-05 | T068, T070, T087 | T068, T070, T087 |
| NFR-UX-06 | T075, T107 | T075, T107 |
| NFR-UX-07 | T029, T069 | T029, T069 |
| NFR-UX-09, NFR-UX-10 | T023, T024, T079 | T023, T079 |
| NFR-PRV-06 | T083, T084, T085 | T083, T084 |
| NFR-AVL-12 | T078, T079, T081 | T078, T079 |
| NFR-PERF-02, NFR-PERF-11 | T054, T055, T062 | T054, T055 |
| NFR-ARC-10 | T008, T017, T018, T029, T093 | T017, T029, T093 |
| NFR-INT-02, NFR-INT-05 | T004, T005, T095 | T004 |
| NFR-INT-06 | T094 | T094 |
| NFR-SEC-D07 | T034, T036 | T034, T036 |
| NFR-SEC-D08 | T043, T093 | T043, T093 |
| FS-ACC-01 | T019, T046, T087 | T019, T046, T087 |
| FS-ACC-04 | T021, T046, T053 | T021, T046, T053 |
| FS-CAP-08 | T088 | T088 |
| SIM-PRN-08 | T025, T063, T064, T067, T107 | T025, T063, T064, T107 |
| BI-21 | T063 | T063 |
| SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01 | T034, T035, T040, T042 | T034, T035 |
| SYN-SAF-01, SYN-SAF-02, SYN-SAF-06 | T005, T035 | T035 |
| BI-02 | T051, T057 | T051 |
| BI-04 | T057 | T052, T053 |
| FS-ROL-01, FS-ROL-04 (FS-ROL-01 to FS-ROL-04) | Out of scope, F-015 owns role filtering; the place is kept by T052, T057 | T052 |
| FS-ACC-10 | Out of scope, F-008 owns support access elevation; Support Admin sees Home only (T019) | T019 |
| SIM-DAT-09 | Out of scope, F-003 owns document and email footers | — |
| NFR-INT-11 | T097 (a person runs sandbox mode; this feature runs simulated only) | — |
| SC-001 to SC-008 | T045, T046, T064, T068, T107, T073, T079, T054, T034 | as listed in test-strategy.md section 3 |

## Required task types (preset addendum)

| Type | Tasks or reason it is not applicable |
|---|---|
| Contract files and contract tests before code | T006, T007, T014, T034 (the contract files exist at G3; tests run against them before the code that serves them) |
| Unit tests, then the code | Every behaviour task is preceded by its test task (see "Dependencies") |
| Access tests: grant and refusal | Grant: T045, T088 (each role sees its row). Refusal: T012, T014, T046, T088 (`no_hub_role`, refused addresses, refused deep link). F-010 adds no surface where a record is seen, so nothing is added to the ring-fencing test pack; record access is F-006's |
| Mock service and seed before its connector | Not applicable: no connector or mock is added. The identity mock of F-004 is reused. Seed changes: T038 to T042 |
| Connector in simulated mode | Not applicable: no connector is added (plan.md P18) |
| Note of what a person runs in sandbox | T097 (hand-off), H6, H9 |
| Accessibility for each new screen | T068, T069, T088, T107 (every page kind, width and theme; the cases that need later phases are in T107) |
| Observability: correlation ID, logs | T014, T096; metrics and alerts: not applicable, delivery to monitoring is F-008 |
| Security: threat-model controls, scans | T007, T012, T036, T043, T089, T093, T094, T095, T101 |
| Residency check | T095 (no new component or region) |
| Performance for each budget the plan names | T054, T055, T062 |
| Infrastructure code | Not applicable: no Azure resource is created; hosting is F-011 |
| Documents and diagrams | T098, T102, T103, T104 |

## Dependencies and execution order

- **Phase 1**: no dependencies. T001 runs first, before any code changes. T002 before T003; T004 before T005.
- **Phase 2** depends on Phase 1 (T005 for the fixtures). Tests (T006 to T008, T010, T012, T014, T017, T019, T021, T023, T025, T027 to T029) are written before their code: T009 after T007 and T008; T011 after T010; T013 after T012 and T011; T015 after T014 and T013; T016 after T015; T018 after T017 and T009; T020 after T019; T022 after T021 and T020; T024 after T023; T026 after T025; T030 after T027 and T028; T031 after T030; T032 after T029 and T030; T033 after T029 and T030.
- **Phase 3 (US8)** depends on Phase 2. T034 to T036 before T037 to T041. **T037 is a stop point (H1)**: if it fails, nothing after it in this phase runs. T038 after T037; T039 after T038; T040 after T034, T039; T041 after T040. T042 after T041 **and H2**.
- **Phase 4 (US2)** depends on Phase 2. T043 and T044 before T047 to T050 (T050's component test is in T044). T048 depends on T047; T049 on T047 and T048; T050 on T022. T045 and T046 are not run in this phase: they need the whole shell and run in Phase 5 after T061, T042 and H2.
- **Phase 5 (US1)** depends on Phases 2 and 4. T051 to T056 before T057 to T062. T057 before T058 and T059; T060 after T057; T061 after T057 to T060; **T045 and T046 after T061, T042 and H2**; T062 after T061.
- **Phase 6 (US3)** depends on Phase 5. T063 to T065 before T066 and T067. T064 covers only what Phases 5 and 6 build (1280 and 1000 pixels, the page kinds of Phase 5); its hub-unavailable and 375 and 320 pixel cases are in T107.
- **Phase 7 (US4)** depends on Phases 5 and 6. T068 to T070 before T071 to T073. T068 covers only what Phases 5 and 6 build (light theme, 1280 and 1000 pixels, the page kinds of Phase 5); the dark and contrast themes, 375 and 320 pixels and the hub-unavailable page are in T107.
- **Phase 8 (US5)** depends on Phase 5. T074 and T075 before T076.
- **Phase 9 (US6)** depends on Phases 4 and 5. T077 to T079 before T080 to T082; T081 after T048.
- **Phase 10 (US7)** depends on Phase 5 (Footer, T059). T083 and T084 before T085.
- **Phase 11 (US9)** depends on Phases 5 and 6. T086 to T089 before T090 to T092. **T107 after T092**, and so after T076 (Phase 8), T080 (Phase 9) and T090.
- **Phase 12** depends on all story phases; T099 runs after T093 to T098 and T107; T100 to T105 after T099; T106 last.
- **Priority note**: the spec ranks Stories 1 to 4 as P1, Stories 5, 6, 8 and 9 as P2 and Story 7 as P3. The phase order follows build dependencies (the answer key and seeds first, because FR-027 requires every shell test to sign in a seeded user) instead; each story is still independently testable as its "Independent Test" says.
- **Stale approvals**: if the gate check reports G3 as stale only for plan documents these tasks told the implementer to update (`docs/architecture/architecture.md`, T098), or G4 as stale because the implementer ticked boxes in `tasks.md`, note the files in the status block and carry on (AGENTS.md).

## Parallel execution examples

- **Phase 1**: T002 and T004 together.
- **Phase 2 tests**: T006, T007, T008, T010, T012, T014, T017, T019, T021, T023, T025, T027, T028 and T029 touch different files and can be written together. Code in pairs: T020, T022, T024 and T026 together; T030 then T031, T032 and T033.
- **US8 tests**: T034, T035 and T036 together.
- **US2 tests**: T043 and T044 together. T045 and T046 together, after T061.
- **US1 tests**: T051 to T056 together; code T058 and T059 together after T057.
- **US3 tests**: T063, T064 and T065 together.
- **US4 tests**: T068, T069 and T070 together.
- **US5 tests**: T074 and T075 together.
- **US6 tests**: T077, T078 and T079 together.
- **US7 tests**: T083 and T084 together.
- **US9 tests**: T086, T087, T088 and T089 together; code T090 and T091 together. T107 alone, after T092.
- **Polish**: T093 to T098 together.

## Implementation strategy

### MVP first (User Story 8 enough to sign in, then Stories 2 and 1)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 up to T041 and wait for H2 (the review record). If H1 is not true, stop at T037.
3. Complete Phase 4 and Phase 5: a seeded user signs in and sees the frame, their name, roles and allowed items. Validate with T045 and T046 (they run after T061) and T053. This is the MVP.

### Incremental delivery

1. Add Phase 6 (marker) and Phase 7 (accessibility); both are P1 and block G5. Their cases for the hub-unavailable page, 375 and 320 pixels and the dark and contrast themes are verified by T107 after Phase 11.
2. Add Phase 8 (widths), Phase 9 (errors), Phase 10 (notice) and Phase 11 (Teams and palette).
3. Finish Phase 12 and run all checks before the human code gate (G5).

### Stop points (G01)

Stop and write a stop note if: T037 fails (F-008 not merged), a task needs a package or file the plan does not list, a human-owned file would have to change, the backend loader or the pack generator cannot import the catalogue from `packages/navigation-catalogue/` (T009, T040), the same test fails three times, or a check cannot run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/data-model.md` | G3-approved | `f894eed7d926` |
| `specs/010-web-app-shell/research.md` | G3-approved | `695c6fa2dc05` |
| `specs/010-web-app-shell/test-strategy.md` | G3 | not calculated |
| `specs/010-web-app-shell/threat-model.md` | G3-approved | `ab3331f8e9fd` |
| `specs/010-web-app-shell/quickstart.md` | G3-approved | `b97d13cd7910` |
| `specs/010-web-app-shell/contracts/shell-ui.md` | G3-approved | `dc56315f67fa` |
| `governance/approvals/010-web-app-shell/G3.yaml` | 2026-12-03 | not calculated |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd v2.7.0 | not calculated |
| `prompts/author-self-check.md` | Tasks and analyze list | `1bc0523273b1` |

## Phase 13: Convergence

Appended by `/speckit-converge` (B09), 2026-12-03. The unticked tasks above (T042, T045, T046, T053, T064, T068, T069, T075, T079, T084, T088, T094, T099, T107) are still open and are not repeated here. Tasks T108 and T109 wait for a person's decision. If the decision is not recorded, stop with a G01 note.

- [X] T108 [FR-012] After the product owner records the decision on "backend down at opening" (open item FR-012 in `implementation-notes.md`), do one of two things. **If the hub-unavailable message is required:** write a failing test that a `GET /api/me` timeout or 503 on the opening call shows "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." with **Try again** and no name, role or navigation; then make it pass, and raise the G3 change request first if F-004's approved sign-in messages or tests must change. **If F-004's message is accepted:** record the decision and its owner in `implementation-notes.md` and in the G6 pack, and change no code — `apps/web/src/app/App.tsx`, `apps/web/src/features/sign-in/hooks/useSignIn.ts`, `tests/unit/shell/use-shell-session.test.tsx`, `specs/010-web-app-shell/implementation-notes.md` (test: the new opening-call test, or T079 as written) per US6/AC1 (partial)
- [X] T109 [FR-025, FR-026] After the G02 decision on F-004's identity answer-key schema (the board reader as `hub_user_active` with outcome `not_allowed`, DIR-USER-031), apply it. Either relax `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` under an approved G3 change request, or give the board reader another account kind in the generator and regenerate with `npm run generate`. Do not weaken the two failing tests in `tests/unit/identity-answer-key.test.ts`. They must pass unchanged, or change only as the decision states — `data/synthetic/directory/generate-directory.ts` or the F-004 schema, `data/synthetic/answer-key/identity-answer-key.json`, `specs/010-web-app-shell/implementation-notes.md` (test: `tests/unit/identity-answer-key.test.ts`) per FR-025 (contradicts)
- [X] T110 [US5, FR-023] Write a failing component test that, when the user menu button has keyboard focus, the display name of the seeded account with the longest name is shown in full (not cut off with an ellipsis) and still sits in the button's accessible name. Then make it pass with a `:focus-visible` rule on `.user-menu-name` that uses tokens only, and check that no two header items overlap at 1280, 1000 and 375 pixels (T075 covers this end to end) — `apps/web/src/shared/design-tokens.css`, `tests/unit/shell/components/UserMenu.test.tsx` (test: the new focus case) per US5/AC5 (partial)
- [X] T111 [FR-010, FR-031] Get the reviewer's decision on the status strip naming the mode "unknown" when the web mode and the backend's mode disagree. This is a PROPOSAL in `implementation-notes.md` ("Deviations"), not in the spec, plan or data model. If confirmed, record the decision in `implementation-notes.md` for the next plan change. If refused, remove the "unknown" label so the strip names the web mode, keep the marker fail-safe, and update `StatusStrip.test.tsx` — `apps/web/src/features/shell/components/StatusStrip.tsx`, `tests/unit/shell/components/StatusStrip.test.tsx`, `specs/010-web-app-shell/implementation-notes.md` (test: `StatusStrip.test.tsx`) per FR-031 (unrequested)
- [X] T112 [FR-028] Justify or remove the `Content-Security-Policy: frame-ancestors` header on the Vite **dev** server. T092 and DG-15 name the preview server only. If kept, record the reason in `implementation-notes.md` and in the H6 hand-off. If removed, keep `tests/e2e/shell-headers.spec.ts` passing on the preview server — `apps/web/vite.config.ts`, `specs/010-web-app-shell/implementation-notes.md` (test: `tests/e2e/shell-headers.spec.ts`) per plan: DG-15 (unrequested)

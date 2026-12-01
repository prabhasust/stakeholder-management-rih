# Tasks: Azure Hosting as Code

**Input**: Approved design documents under `specs/011-azure-hosting-as-code/`: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `cost-model.md`, `quickstart.md`.

**Prerequisites**: G3 valid (`check_gate.py --feature 011 --gate G3` passed in this session). G4 is approved by a person before any task below is built.

**Tests**: Included. Every FR and SC has a test in `test-strategy.md` (TS-01 to TS-47); each test task comes before the task that makes it pass, and must be seen to fail first (P10). FR-024 is a cost-model review at G3, not code.

**Organization**: By user story, in priority order. US1 to US3 are P1, US4 is P2.

## Format

`- [ ] T### [P?] [US#] [trace IDs] Description — path (test: TS-##)`

- **[P]**: different files, no dependency on an incomplete task. Tasks that touch the same file are never marked [P].
- Trace IDs are spec IDs (FR, SC, decisions D-##) and plan IDs (G-##, RT-##, PD-##). `US#-AC#` is an acceptance scenario of that story.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md).

## Rules that apply to every task

- **Human-owned files are never written**: nothing under `governance/`, `.github/`, `.claude/`, `prompts/`, `policy/`, `environments/`, and not `AGENTS.md` or `CLAUDE.md`. The CI job is written under `pipeline/proposed/` for a person to install (T068).
- **No agent applies, deploys, signs in or runs `az`** (FR-023). The Bicep CLI is used offline for `build` and `lint` only. If it is not installed in the implementer's environment, `npm run test` still runs; `npm run test:infra` tasks report `not run` and a person runs them (plan, Testing).
- **No new npm package** (ADR-004). No real identifier, address or domain in any file: fixtures use named references, the all-zero synthetic identifiers and `example.invalid` (test strategy, "Test data").
- **No fixture holds a region outside Australia**; such profiles are built in memory (research R-11). Secret-shaped test values are built in memory by joining parts.
- **`tasks.md` changes only by ticking boxes.** Notes go in `specs/011-azure-hosting-as-code/implementation-notes.md` (T066).

---

## Phase 1: Setup (shared)

**Purpose**: The pinned tool, the root commands and the synthetic fixtures that every later task uses.

- [x] T001 [FR-001, ADR-005, PD-06] Create the Bicep CLI pin file with `{"bicep": "0.37.4"}` — `infra/tooling.json` (test: read by T034 and checked in T028 for exit code 3)
- [x] T002 [FR-005, FR-023] Add the scripts `check:profile` (`tsx scripts/check-profile.ts`), `hosting:describe` (`tsx scripts/hosting/describe-hosting.ts`) and `test:infra` (`bicep lint` on `infra/environment.bicep` and `infra/mock-hub.bicep`, then `vitest run --dir tests/infra`) to `package.json`, add no dependency, and add `.hosting/` to `.gitignore` — `package.json`, `.gitignore` (test: the commands run in T012, T034 and T061)
- [x] T003 [P] [FR-003, FR-025, TS-01 to TS-47] Create the synthetic fixtures: one valid *UST internal* profile (three environments, one mock hub serving all three), one valid *client* profile (one environment of each type *Development*, *Test*, *UAT*, *Production*, all `private`, no mock hub), a deploy-time references file for each (all-zero identifiers, `example.invalid`), an artefacts file, and `build-profile.ts` that returns a copy of a fixture with one change, built in memory (regions outside Australia, secret shapes joined from parts) — `tests/fixtures/f011/ust-internal.profile.json`, `tests/fixtures/f011/client.profile.json`, `tests/fixtures/f011/references/*.json`, `tests/fixtures/f011/artefacts.json`, `tests/fixtures/f011/build-profile.ts` (test: first used by T013; validated by T013 and T027)

**Checkpoint**: Commands exist and fixtures are ready.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: The contracts, the two shared validators, and the check's skeleton and command. Tests first.

- [x] T004 [P] [FR-004, TS-18] Write a failing test that the published schema files in `contracts/environment-profile/` exist, are byte-identical to `specs/011-azure-hosting-as-code/contracts/*.schema.json`, use only the ADR-004 keyword subset, and give every property a `description`; a schema with another keyword, or a property without a description, is reported by name — `tests/unit/profile-check-contracts.test.ts` (test: TS-18)
- [x] T005 [P] [FR-007, FR-025, SC-008, NFR-SEC-A06, NFR-SEC-D07, TS-04, TS-14] Write failing tests for the value shapes of research R-10: each secret shape (private key block, `AccountKey=`, `SharedAccessKey=`, `SharedAccessSignature=`, `Password=`, `Pwd=`, two or more `name=value;` pairs, a property name containing `password`, `secret`, `accesskey`, `apikey`, `connectionstring` or `sas`) gives `secret-value`; a GUID, a mailbox and a mail-domain value in `tags.owner` give `identifier-shaped-value`; neither value appears in the text or `--json` output; `Platform Operations`, `CC-1234` and `Ops & Finance` are not refused — `tests/unit/profile-check-value-shapes.test.ts` (test: TS-04, TS-14)
- [x] T006 [P] [FR-004, D-21, US1-AC8, TS-08, TS-46] Write failing tests for the schema-subset validator: an unknown field gives `field-unknown`, a missing required field gives `field-missing`, a value outside an enum or pattern gives `value-not-allowed`, and `schemaVersion` `1.1.0` gives `value-not-allowed`; each reason carries the JSON pointer of the field. One case for every keyword of the ADR-004 subset: `properties`, `items` (an item that breaks its schema is named by index), `oneOf` (none or more than one branch matches), `$ref` to a local `$defs` entry (a value breaking the referenced definition is reported; a `$ref` outside `$defs` is refused), `minLength` and `maxLength`, `maxProperties`, `propertyNames` (a key outside the pattern is named) and `additionalProperties` given as a schema (a value breaking it is reported). Retention: `retentionDays` 29 and 731 give `value-not-allowed`, 30 and 730 are accepted, and a *client* profile with no retention gives `field-missing`. The schema step reports nothing for any region field; the region rule alone gives the region reasons (T013, T020) — `tests/unit/profile-check-schema-subset.test.ts` (test: TS-08, TS-46 version part)
- [x] T007 [P] [FR-005, FR-023, TS-16] Write failing tests for result assembly and the command: any reason gives `refused` and the placeholders are listed too; placeholders only give `not-ready-to-deploy`; neither gives `accepted`; exit codes 0, 1, 2 and 64; `--json` output validates against `profile-check-result.schema.json` and a result with an undeclared property is rejected; a missing, non-JSON or over-256 KiB file gives `profile-unreadable` and is not parsed; the command writes nothing and makes no network call — `tests/unit/profile-check-result.test.ts` (test: TS-16)
- [x] T008 [FR-004] Copy the three schema files from `specs/011-azure-hosting-as-code/contracts/` to `contracts/environment-profile/` unchanged — `contracts/environment-profile/environment-profile.schema.json`, `contracts/environment-profile/profile-check-result.schema.json`, `contracts/environment-profile/deploy-time-references.schema.json` (test: T004 passes)
- [x] T009 [P] [FR-007, FR-025, NFR-SEC-A06, NFR-SEC-D07, D-24] Implement the shapes of R-10 exactly (secret shapes; GUID, `@` and domain shapes per token; `plainLabel` for owner and cost centre) and the named-reference and placeholder patterns of data model 1.3 — `scripts/profile-check/value-shapes.ts` (test: T005 passes)
- [x] T010 [FR-004, ADR-004] Implement the JSON Schema subset validator for exactly the ADR-004 subset: `type`, `properties`, `required`, `additionalProperties` (false or a schema), `enum`, `const`, `pattern`, `minimum`, `maximum`, `minLength`, `maxLength`, `minItems`, `maxItems`, `maxProperties`, `propertyNames`, `items`, `oneOf` and `$ref` to local `$defs`, and the annotations `$schema`, `$id`, `title` and `description`, with plain names and no package. It skips every region field (primary, recovery, each `resourceRegions` key, hub primary and recovery) and reports nothing for them; the region rule of T020 alone gives `region-not-australian` and `region-missing` — `scripts/profile-check/schema-subset.ts` (test: T006 and T004 pass)
- [x] T011 [FR-005, FR-006] Implement the check in the order of data model section 3 (`profile-unreadable`; shapes; schema; cross-field rules; placeholders; result) with an empty rule list in `rules.ts` that US1 fills — `scripts/profile-check/check-profile.ts`, `scripts/profile-check/rules.ts` (test: T007 passes)
- [x] T012 [FR-005, FR-023] Implement the command `npm run check:profile -- <file> [--json]` with the output lines and exit codes of `contracts/commands.md` section 1, and usage error 64 — `scripts/check-profile.ts` (test: T007 passes; T002 command runs)

**Checkpoint**: A profile is read, shape-checked and schema-checked, and a result is produced. No cross-field rule yet.

---

## Phase 3: User Story 1 — A profile outside Australia, or otherwise unsafe, is refused (P1) 🎯 MVP

**Goal**: The check gives `accepted`, `not-ready-to-deploy` or `refused` and names the field of every broken rule.

**Independent Test**: Run the check on the synthetic profiles of `tests/fixtures/f011/`, each broken one way, and on the valid ones. Each broken profile is refused with its reason; the valid ones are accepted.

### Tests for User Story 1 (write first; each must fail before T020 to T026)

- [x] T013 [P] [US1] [FR-006, SC-001, US1-AC1 to AC3, A-02, TS-01, TS-02, TS-03] Failing tests: each of the four regions as primary is `accepted`; every region in `NON_AUSTRALIAN_REGIONS` (read from `governance/scripts/check_residency.py` at test time), a display name such as "Australia East" and a wrong case are `refused` with `region-not-australian` in every region field (primary, recovery, each `resourceRegions` key, hub primary and recovery), naming the field and the allowed list; no primary or no recovery region gives `region-missing`; each bad region field gives exactly one reason, never also `value-not-allowed` or `field-missing`; `global` is accepted only for a private DNS zone, never in a profile region field — `tests/unit/profile-check-regions.test.ts` (test: TS-01, TS-02, TS-03)
- [x] T014 [P] [US1] [FR-008, FR-027, SC-006, NFR-ARC-01, NFR-ARC-04, NFR-INT-10, SIM-MCK-18, US1-AC5, AC6, AC11, AC13, TS-05, TS-06, TS-07] Failing tests: kind `client` with `mockHub` gives `simulation-in-client-profile`; kind `ust-internal` without `synthetic-only` gives `synthetic-statement-missing`; an environment of type `Production` named `LIVE-1` and one named `SIM-DEV` both give `production-in-ust-internal` naming `/environments/n/type` (the refusal follows the type, not the name); kind `client` lacking `UAT` and `Production` gives `environment-type-missing` naming both types; kind `client` without `client-tenant-subscriptions` gives `client-statement-missing`; a `UST internal` profile without a *Production* type is accepted — `tests/unit/profile-check-kind.test.ts` (test: TS-05, TS-06, TS-07)
- [x] T015 [P] [US1] [FR-025, D-04, D-11, SC-008, US1-AC14, AC15, TS-09, TS-15] Failing tests: a literal (non-`ref:`) value in `tenant`, a `subscription`, each access group list, an alert recipient, a deploying identity, an `entryPoint.hostName` and, for kind `client`, a `securityEventDestination` gives `literal-in-reference-field` naming the field; the value is in neither the text nor the `--json` output — `tests/unit/profile-check-references.test.ts` (test: TS-09, TS-15)
- [x] T016 [P] [US1] [FR-003, FR-016, FR-021, FR-015, D-08, D-17, US1-AC10, AC17, TS-10, TS-43, TS-45] Failing tests: the mock hub missing each FR-003 field in turn (`securityReaders` and `recoveryResourceNames` included) and all at once gives one `field-missing` per field; `servedEnvironments` naming no environment of the profile gives `served-environment-unknown`; in kind `ust-internal` a `securityEventDestination` naming another environment's log store gives `log-store-mismatch`; hub hours missing a served environment's day, starting later, ending earlier or in another time zone give `hub-hours-not-covering` with `field` the hub's `workingHours` and `otherField` the served environment's; equal hours are accepted — `tests/unit/profile-check-hub.test.ts` (test: TS-10, TS-43, TS-45)
- [x] T017 [P] [US1] [FR-009, NFR-ARC-04, D-18, D-20, US1-AC7, AC18, TS-11, TS-46] Failing tests: two environments with the same `keyVault` name, an environment and the hub with the same `logStore` name, and an environment whose `recoveryResourceNames.keyVault` equals its own `resourceNames.keyVault` give `resource-name-shared` with `field` and `otherField` naming both; two environments named alike, an environment with the hub's name, and `servedEnvironments` listing one environment twice give `environment-name-duplicate` or `served-environment-duplicate`; repeated access groups and two environments of one type in a *client* profile are not refused for those reasons — `tests/unit/profile-check-names.test.ts` (test: TS-11, TS-46)
- [x] T018 [P] [US1] [FR-010, FR-013, FR-015, D-05, US1-AC9, AC12, TS-12, TS-13] Failing tests: no `monthlyAmount` gives `budget-missing` and empty `alertRecipients` gives `alert-recipient-missing`, for an environment and for the hub; kind `client` with `service-restricted` gives `posture-not-private` naming the environment and field, while kind `ust-internal` with `service-restricted` is accepted; `workingHours` on type `Production`, or missing on any other type or the hub, gives `working-hours-not-allowed` — `tests/unit/profile-check-budget-posture.test.ts` (test: TS-12, TS-13)
- [x] T019 [P] [US1] [FR-005, PF-01, T-14, TS-19] Failing test: a synthetic 256 KiB profile is checked in under 5 seconds, and a deeply nested file is refused without hanging — `tests/unit/profile-check-performance.test.ts` (test: TS-19)

### Implementation for User Story 1

- [x] T020 [US1] [FR-006, D-14] Implement the region rule over every region field as the only source of region reasons (the schema step of T010 reports nothing for them, so a missing region gives `region-missing` and not `field-missing`), with `region-not-australian` printing a value only under the pattern in the result schema — `scripts/profile-check/rules.ts` (test: T013 passes)
- [x] T021 [US1] [FR-008, FR-027, D-06, D-07] Implement the kind rules: `simulation-in-client-profile`, `synthetic-statement-missing`, `client-statement-missing`, `production-in-ust-internal` (by type), `environment-type-missing` naming each missing type — `scripts/profile-check/rules.ts` (test: T014 passes)
- [x] T022 [US1] [FR-025, NFR-SEC-D07, D-04, D-11] Implement `literal-in-reference-field` for every field data model 1.3 lists, without echoing the value — `scripts/profile-check/rules.ts` (test: T015 passes)
- [x] T023 [US1] [FR-009, D-18, D-20] Implement `resource-name-shared` across all `resourceNames` and `recoveryResourceNames` in the profile, `environment-name-duplicate` and `served-environment-duplicate` — `scripts/profile-check/rules.ts` (test: T017 passes)
- [x] T024 [US1] [FR-010, FR-013, FR-015] Implement `budget-missing`, `alert-recipient-missing`, `posture-not-private` and `working-hours-not-allowed` — `scripts/profile-check/rules.ts` (test: T018 passes)
- [x] T025 [US1] [FR-016, FR-021, FR-015, D-08, D-17] Implement `served-environment-unknown`, `log-store-mismatch` and `hub-hours-not-covering` by the covering rule of data model 1.2 — `scripts/profile-check/rules.ts` (test: T016 passes)
- [x] T026 [US1] [FR-005, SC-001, SC-006, SC-008] Run every rule from `check-profile.ts` in the order of data model section 3, collect all reasons, and run the whole US1 suite and `npm run test`; every test of T013 to T019 passes — `scripts/profile-check/check-profile.ts` (test: T013 to T019 pass; TS-19 under 5 s)

**Checkpoint**: Story 1 works alone. The check refuses every unsafe profile and gives the three results.

---

## Phase 4: User Story 2 — One description of the hosting, any environment from its profile (P1)

**Goal**: One set of templates, paired with an accepted profile, gives a hosting description for any environment, with no environment value in the templates.

**Independent Test**: Describe from the *UST internal* fixture and from the *client* fixture. Each description carries only its own profile's values; the template is the same; no code file changed.

### Tests for User Story 2 (write first)

- [x] T027 [P] [US2] [FR-001, FR-002, FR-008, NFR-INT-10, SC-002, D-12, US2-AC1, AC3, TS-20, TS-21, TS-22, TS-47] Failing tests: `parameters.json` for SIM-DEV holds only values from the profile, the references file or the artefacts file, with the five tags `owner`, `environment`, `cost-centre`, `feature` (`F-011`) and `core-or-client`; the UST and client fixtures point at the same template path and differ only in profile values; a client description has no `mockHubLink`; target `mock-hub` for the client fixture exits 1 and writes nothing; `deployingIdentityKind` is `ServicePrincipal` for every environment and the hub — `tests/unit/hosting-parameters.test.ts` (test: TS-20, TS-21, TS-22, TS-47)
- [x] T028 [P] [US2] [FR-012, FR-017, NFR-AVL-04, D-20, PD-10, TS-31, TS-44] Failing tests of the command contract: the profile not `accepted` stops with exit 1 and the check output; a reference with no value, a references or artefacts file that does not match its schema, an unknown target, and an `importedCertificates` entry naming no environment each give exit 1, name the reference but never a value, and write nothing; SIM-DEV without `importedCertificates` has no gateway, no public IP and no entry point grant and prints `CERTIFICATE PENDING: SIM-DEV`, and with SIM-DEV listed has exactly one of each; `mock-hub` prints `GRANT PENDING: <identity>` and `APPROVAL PENDING: <environment>` for missing entries and is not refused; `--recovery` gives the same template with only the region and the three recovery names (resource group, key vault, registry) changed, no secret, and `CERTIFICATE PENDING` again; exit 3 when the Bicep CLI is missing or not the pinned version; last line `HOSTING DESCRIPTION WRITTEN: <folder>` — `tests/unit/hosting-describe-cli.test.ts` (test: TS-31, TS-44, TS-22)
- [x] T029 [P] [US2] [FR-023, SC-007, US4-AC8, TS-42] Failing tests: no file under `scripts/hosting/` or `scripts/check-profile.ts` calls `az`, spawns a process other than `bicep`, or imports a network module; `--out` inside the repository is refused with nothing written — `tests/unit/hosting-no-signin.test.ts` (test: TS-42)
- [x] T030 [P] [US2] [FR-002, SC-003, US2-AC2, TS-24] Failing test: a search of `infra/*.bicep`, `infra/modules/*.bicep` and `scripts/hosting/*.ts` finds no region code, no GUID, no number used as a budget, no resource name from any fixture, no owner or cost-centre text and no `ref:` name; the schema and check files are excluded (FR-002) — `tests/unit/hosting-no-environment-values.test.ts` (test: TS-24)
- [x] T031 [P] [US2] [FR-001] Write the helper that runs the pinned `bicep build` on an entry template and returns the compiled ARM template as an object, reporting `not run` when the CLI is missing — `tests/infra/compile-template.ts` (test: used by T032 and T040 to T048)
- [ ] T032 [US2] [FR-009, FR-019, NFR-ARC-03, NFR-ARC-12, NFR-AI-01, US2-AC4, AC5, AC6, TS-25, TS-41] Failing tests on the compiled environment template: every resource is in the environment's own resource group; no resource ID points at another environment; hub resources are referenced only through `mockHubLink`; no resource type for storage accounts, databases, caches, queues or AI services; the mock hub appears only in the hub template — `tests/infra/hosting-template-isolation.test.ts` (test: TS-25, TS-41)

### Implementation for User Story 2

- [x] T033 [US2] [FR-001, FR-017, D-10, D-12, D-20] Implement `build-parameters.ts`: copy and reshape profile, references and artefact values into the parameters of data model section 4 (`environment`, `profileKind`, `tenantId`, `subscriptionId`, `tags`, `recovery`, `entryPointEnabled`, `deployingIdentityKind`, `artefacts`, `mockHubLink`, and for the hub `mockHub`, `componentPrincipals`, `mockHubConnections`), computing nothing specific to an environment — `scripts/hosting/build-parameters.ts` (test: T027 passes)
- [x] T034 [US2] [FR-001, FR-023, ADR-003, ADR-005] Implement `npm run hosting:describe` per `contracts/commands.md` section 2: run the check and stop unless `accepted`, check the Bicep CLI against `infra/tooling.json`, build, write `template.json` and `parameters.json` outside the repository, print the pending lines and the last line, never print a reference value — `scripts/hosting/describe-hosting.ts` (test: T027, T028, T029 pass)
- [ ] T035 [P] [US2] [FR-001, FR-013] Write the network module: virtual network with three subnets (components, entry point, private endpoints) taking its address space and name from parameters — `infra/modules/network.bicep` (test: T032 passes for this resource)
- [ ] T036 [P] [US2] [FR-016, FR-019, NFR-ARC-12] Write the log store module: Log Analytics workspace with retention from `logStoreRetentionDays` and local authentication disabled, and the workspace-based Application Insights for an environment — `infra/modules/log-store.bicep` (test: T032)
- [ ] T037 [P] [US2] [FR-011, FR-019] Write the key vault module (RBAC mode, purge protection) and the container registry module (admin user and local authentication disabled), names and sizes from parameters — `infra/modules/key-vault.bicep`, `infra/modules/container-registry.bicep` (test: T032)
- [ ] T038 [P] [US2] [FR-001, FR-011] Write the Container Apps environment module (workload profiles, Consumption, internal) and the component module (one container app and its user-assigned identity, internal ingress, image from `artefacts`) — `infra/modules/container-apps-environment.bicep`, `infra/modules/component.bicep` (test: T032)
- [ ] T039 [US2] [FR-001, FR-008, FR-009, SIM-MCK-02, AZ-14] Compose one environment in its own resource group: three components, the vault, registry, log store and network, the `mockHubLink` parameter only for kind `ust-internal`, no mock hub — `infra/environment.bicep` (test: T027, T030, T032 pass; `npm run test:infra`)

**Checkpoint**: Two profiles give two descriptions from the same code, and the templates hold no environment value.

---

## Phase 5: User Story 3 — The hosting meets the Azure hosting rules (P1)

**Goal**: Each hosting rule of Story 3 holds in the compiled templates: managed identities, one entry point, deny by default, tags, budgets, scale down, log stores, recovery, people's access and deploying-identity rights.

**Independent Test**: Describe from the synthetic UST profile with placeholders replaced, compile, and check each rule with `npm run test:infra`; sandbox checks S-01 to S-10 are run by a person (T067).

### Tests for User Story 3 (write first; each fails before T049 to T060)

- [ ] T040 [P] [US3] [FR-011, NFR-ARC-11, NFR-SEC-A06, G-01 to G-03, US3-AC1, AC2, TS-26] Failing tests on the container app settings: every secret setting is a key vault reference read with the component's own identity; no plain value is named or shaped as a secret, key, password or connection string; each component has its own user-assigned identity — `tests/infra/hosting-template-identity.test.ts` (test: TS-26)
- [ ] T041 [P] [US3] [FR-012, SC-005, NFR-SEC-D01, NFR-SEC-D08, US3-AC3, AC4, TS-28, TS-29] Failing tests on the compiled environment template with the entry point enabled: exactly one public IP and one Application Gateway; every container app has external ingress false and the background service has no ingress; minimum protocol TLS 1.2; back ends over HTTPS; no rewrite rule touching `Content-Security-Policy`; no store setting that disables encryption at rest — `tests/infra/hosting-template-entry-point.test.ts` (test: TS-28, TS-29)
- [ ] T042 [P] [US3] [FR-013, SIM-MCK-03, RT-01 to RT-13, US3-AC5, TS-30] Failing tests for each posture and kind: allowed NSG rules equal the route list for that posture; the last rule is deny-all in both directions; posture `private` has key vault and registry private endpoints and public access disabled; zone and private endpoint counts equal plan "Private DNS zones and private endpoints, by kind" (UST service-restricted 3 and 2; UST private 4 and 4; client 3 and 2; hub 0 and 0, or 2 and 2 when private); one default-domain zone per environment — `tests/infra/hosting-template-network.test.ts` (test: TS-30)
- [ ] T043 [P] [US3] [FR-016, FR-018, NFR-SEC-A05, NFR-SEC-A13, FS-ACC-10, SIM-ENV-03, D-09, D-16, G-04, G-05, G-10, US3-AC11, TS-32] Failing tests, grant and refusal: Reader on the resource group only to `readers` principals; Log Analytics Reader on the log store only (not the resource group) to `securityReaders` principals; no assignment to `elevation` groups; no write role to any group; none to a user — `tests/infra/hosting-template-people-access.test.ts` (test: TS-32)
- [ ] T044 [P] [US3] [FR-026, D-10, D-12, G-06, G-09, US3-AC12, TS-34, TS-35, TS-47] Failing tests, grant and refusal: each deploying identity's grants are scoped to its own resource group; its role-assignment condition limits assignable roles to exactly Key Vault Secrets User, AcrPull, Reader and Log Analytics Reader; the environment template makes no role assignment on any mock hub resource; no role assignment names a user principal type — `tests/infra/hosting-template-deploying-identity.test.ts` (test: TS-34, TS-35, TS-47 compiled part)
- [ ] T045 [P] [US3] [FR-014, SC-005, D-13, US3-AC6, TS-36] Failing tests, in both directions: every resource whose type is not on the plan's exempt list carries `owner`, `environment`, `cost-centre`, `feature` and `core-or-client` from the `tags` parameter; the check names a deliberately untagged test template's resource by name; an untagged resource of an unlisted type fails; every resource of an exempt type is on the list — `tests/infra/hosting-template-tags.test.ts` (test: TS-36)
- [ ] T046 [P] [US3] [FR-015, SC-005, D-19, US3-AC7, AC8, TS-37, TS-38] Failing tests: one budget per environment and hub, in AUD, amount from the profile, one notification at 70 on forecast cost and one at 90 on actual cost to the resolved recipients; minimum replicas 0 and a cron rule from `workingHours` for every non-*Production* environment and the hub; no cron rule for *Production* — `tests/infra/hosting-template-budget-scale.test.ts` (test: TS-37, TS-38)
- [ ] T047 [P] [US3] [FR-016, FR-017, NFR-SEC-L02, D-15, D-23, US3-AC9, AC10, TS-39, TS-40] Failing tests: every resource that supports diagnostics sends to its own workspace; workspace retention equals `logStoreRetentionDays`; the UST security-event destination is that workspace; a client destination is passed to the components as a setting; nothing for CON-13 is declared; liveness and readiness probes on `/health` for each component and the hub — `tests/infra/hosting-template-observability.test.ts` (test: TS-39, TS-40)
- [ ] T048 [P] [US3] [FR-011, FR-021, SIM-MCK-02, SIM-MCK-04, D-01, D-10, US3-AC2, US4-AC5, TS-27, TS-33] Failing tests on the compiled hub template: no public IP; the environment is internal with public network access disabled; connection approvals only for `servedEnvironments`; one mock key secret in the hub vault; each G-07 grant is scoped to that secret, not the vault; no second copy of the key — `tests/infra/hosting-template-mock-hub.test.ts` (test: TS-27, TS-33)

### Implementation for User Story 3

- [ ] T049 [US3] [FR-014, D-13] Put the `tags` parameter on every module and resource that can carry a tag; keep the exempt types of plan "Tag check" and nothing else untagged — `infra/modules/*.bicep`, `infra/environment.bicep` (test: T045 passes)
- [ ] T050 [US3] [FR-013, FR-012, RT-01 to RT-09, RT-13] Write the three NSGs ending in deny-all both ways with only the listed routes, service endpoint and vault firewall for *service-restricted*, public access disabled for *private* — `infra/modules/network.bicep`, `infra/modules/key-vault.bicep` (test: T042 passes for NSG rules and posture)
- [ ] T051 [US3] [FR-013, D-14, ADR-006] Write private DNS zones (location `global`) with one link per zone, and the private endpoints by posture and kind of plan "Private DNS zones and private endpoints, by kind" — `infra/modules/private-dns.bicep`, `infra/environment.bicep` (test: T042 passes for counts)
- [ ] T052 [US3] [FR-012, PD-10, G-03] Write the entry point: Application Gateway v2, public IP, TLS policy minimum 1.2, path routing `/api/*` to the backend-for-frontend, back ends over HTTPS, its own identity; deployed only when `entryPointEnabled` is true — `infra/modules/entry-point.bicep`, `infra/environment.bicep` (test: T041 passes; T028 passes the two-pass cases)
- [ ] T053 [US3] [FR-011, NFR-ARC-11, G-01, G-02, G-08] Give each component identity Key Vault Secrets User on its own secrets and AcrPull on the registry; settings are key vault references only — `infra/modules/component.bicep`, `infra/environment.bicep` (test: T040 passes)
- [ ] T054 [US3] [FR-016, FR-018, NFR-SEC-A05, NFR-SEC-A13, FS-ACC-10, SIM-ENV-03, G-04, G-10] Write people's access: Reader for `readers`, Log Analytics Reader on the log store for `securityReaders`, nothing for `elevation` — `infra/modules/people-access.bicep` (test: T043 passes)
- [ ] T055 [US3] [FR-026, D-12, G-06, G-09, PD-08] Write the deploying identity's rights: Contributor and the conditioned Role Based Access Control Administrator on its own resource group only — `infra/modules/deploying-identity-rights.bicep` (test: T044 passes)
- [ ] T056 [US3] [FR-015, D-19] Write the monthly budget in AUD with the 70% forecast alert and the 90% actual alert — `infra/modules/budget.bicep` (test: T046 passes for the budget)
- [ ] T057 [US3] [FR-015, FR-017] Add probes on `/health` and the minimum replicas 0 with a cron rule from `workingHours` (none for *Production*) — `infra/modules/component.bicep` (test: T046 passes for scale; T047 passes for probes)
- [ ] T058 [US3] [FR-016, D-15, D-23] Add diagnostic settings on every resource that supports them, sending to the environment's own workspace — `infra/modules/*.bicep`, `infra/environment.bicep` (test: T047 passes)
- [ ] T059 [US3] [FR-021, D-01, ADR-006] Write the environment side of the hub link: two private endpoints in the private endpoint subnet of a *UST internal* environment, from `mockHubLink` — `infra/modules/mock-hub-link.bicep`, `infra/environment.bicep` (test: T042, T048 pass)
- [ ] T060 [US3] [FR-021, FR-011, SIM-MCK-13, SIM-MCK-02, SIM-MCK-03, SIM-MCK-04, D-01, D-10, G-07, G-08] Write the mock hub: no public IP, internal environment with public network access disabled, vault holding `mockKeyName`, the G-07 grant to each served component identity scoped to that one secret, approval of each pending connection from a served environment — `infra/mock-hub.bicep`, `infra/modules/mock-key-grant.bicep` (test: T048 passes; T028 passes the hub cases)
- [ ] T061 [US3] [FR-017, FR-023] Run `bicep lint` on both entry templates and `npm run test:infra` with the pinned CLI; fix every finding in the templates, never in a test; record the CLI version used — `infra/environment.bicep`, `infra/mock-hub.bicep` (test: T032, T040 to T048 pass; if the CLI is absent, `not run` and a person runs it)

**Checkpoint**: Every hosting rule of Story 3 is declared and tested on the compiled templates.

---

## Phase 6: User Story 4 — A proposed UST profile, with the mock hub, for a person to place (P2)

**Goal**: A proposed UST profile for the three simulation environments and the one mock hub, with named references and 12 placeholders, written under `infra/`.

**Independent Test**: `npm run check:profile -- infra/profiles/ust-internal.proposed.profile.json` reports *not ready to deploy*, lists exactly 12 placeholders and no other problem; with synthetic values in their place it is *accepted*.

### Tests for User Story 4 (write first)

- [x] T062 [P] [US4] [FR-020, SC-004, US4-AC1 to AC4, TS-17] Failing tests: the proposed profile is `not-ready-to-deploy` with exactly 12 placeholders (budget amount, owner and cost centre of each of SIM-DEV, SIM-INT, SIM-DEMO and the hub) and zero reasons; with synthetic values in place it is `accepted`; `status` is `proposed`, kind is `ust-internal`, `dataStatement` is `synthetic-only`; SIM-DEV is *Development*, SIM-INT *Test*, SIM-DEMO *UAT*, each with its own resources; one hub in its own subscription serves all three; tenant, subscriptions, groups, recipients, deploying identities and host names are all named references; no address, mail domain or GUID appears — `tests/unit/profile-check-proposed.test.ts` (test: TS-17)
- [x] T063 [P] [US4] [FR-022, SIM-MCK-14, SIM-ENV-05, SIM-TEN-08, US4-AC6, TS-23] Guard test: it changes no behaviour, so it passes from the start and fails only if a profile or tenant is ever required. The existing local start test runs with no `environments/` folder and no profile, and `scripts/start-local.ts` reads no profile; local start stays ready within five minutes — `tests/unit/local-start-independence.test.ts` (test: TS-23)

### Implementation for User Story 4

- [x] T064 [US4] [FR-020, FR-021, SIM-TEN-03, SIM-MCK-02, D-04, P-03, P-04] Write the proposed profile from plan "Proposed UST profile": the four columns, `status: proposed`, `service-restricted`, `australiaeast` with `australiasoutheast` as recovery, address spaces `10.40.0.0/22` to `10.40.12.0/22`, 90-day retention, working hours Mon–Fri 07:00–19:00 `Australia/Sydney`, names `<abbreviation>-srih-<environment>`, recovery names, 12 `<supply: …>` placeholders — `infra/profiles/ust-internal.proposed.profile.json` (test: T062 passes)
- [x] T065 [US4] [FR-023, D-04, D-09, PD-10, PD-12, US4-AC8] Write the person's guide: how to place a profile under `environments/`, keep the references file outside the repository, run the preview before every deploy, the two-pass certificate and hub flows, recovery, rollback, and the tenant-side set-up (JIT elevation, group membership, no support group), and that the check does not test the registry size: only the deployment preview (sandbox step S-01) catches a registry size that cannot take a private route under the `private` posture — `infra/README.md` (test: every command in it is one of `contracts/commands.md`; reviewed at G5)
- [x] T066 [US4] [FR-024, NFR-LIC-02, NFR-LIC-03, US4-AC7] Write `specs/011-azure-hosting-as-code/implementation-notes.md` with a "How to read this change" section, any plan document updated, and a check that `cost-model.md` shows the cost owner and both postures and that its resource counts equal the compiled templates' (`not run` if the CLI is absent); a difference is recorded here, not edited into the plan — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: counts of T042 equal cost-model quantities)
- [x] T067 [US4] [FR-023, AZ-18, R-13, S-01 to S-10] Add to `implementation-notes.md` the list of sandbox checks a person must run, each with pass and fail, by whom, and that a mock proves none of them: S-01 to S-10 as in research R-13, plus S-04 and S-05 for the hub; S-01 also confirms the tag exemption list of the plan, and is the only step that catches a registry size that cannot take a private route (no rule checks it); the profile check cannot see service availability, quota or the value behind a reference — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: all ten IDs listed)

**Checkpoint**: The proposed profile is checked and ready for a person to fill and place.

---

## Phase 7: Polish and closing tasks

**Purpose**: Hand-offs, documents and evidence. No task here writes a human-owned file.

- [ ] T068 [FR-023, plan Cross-feature dependencies] Add job `infra` (setup Node from `.nvmrc`, install the pinned Bicep CLI, `npm ci`, `npm run test:infra`) as a proposal, with a hand-off note in `implementation-notes.md` for a person to install it under `.github/workflows/` — `pipeline/proposed/ci.yml` (test: YAML parses; `check-repository-layout` passes)
- [x] T069 [P] [P17, FR-001] Compare `docs/architecture/architecture.md` section 8 with what was built (containers, trust boundaries, routes, flows F-1 to F-4 with failure paths) and correct any difference — `docs/architecture/architecture.md` (test: every resource type of the plan table appears in the compiled templates or is listed as not built)
- [x] T070 [P] [FR-001, ADR-001 to ADR-006] Copy the six ADRs to `docs/adr/` and record each as Accepted, citing the product owner's decision in `review/tasks-feedback-1.md` (ADR-001 to ADR-006 were accepted when the plan was approved at G3) — `docs/adr/ADR-001-container-apps-hosting.md` to `docs/adr/ADR-006-mock-hub-private-endpoints.md` (test: file names and decisions equal `specs/011-azure-hosting-as-code/architecture/`)
- [ ] T071 [T-01 to T-18, FR-007, FR-023] Security: add to `implementation-notes.md` a table that maps each threat T-01 to T-18 and P-01 to P-04 to its control and test with the result seen in this session; run `gitleaks detect --source . --config .gitleaks.toml --no-banner` and record the version — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: gitleaks reports no finding; each threat has a test ID)
- [x] T072 [FR-006, REG-002] Residency: run `python3 governance/scripts/check_residency.py` on `infra/` and `scripts/`, and `python3 governance/scripts/check_graph_scopes.py`; record both results — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: both pass)
- [x] T073 [FR-015, FR-016, NFR-LIC-04] Observability: record that budget alerts (TS-37), diagnostic settings (TS-39) and probes (TS-40) are tested, and that correlation IDs, application logs and security-event sending are the components' features (F-008 for CON-13) — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: three tests named)
- [x] T074 [NFR-ARC-05, AZ-12, NFR-ARC-02, NFR-ARC-10, NFR-SEC-N01, NFR-SEC-N02, NFR-LIC-04, NFR-AVL-12] NFR verification per D05: for each NFR row of `nfr-verification-plan.md`, record the evidence seen in this session or `not run` — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: every row has evidence or `not run`)
- [ ] T075 [FR-023, SC-007] Evidence for SC-007: record `git diff --name-only main...HEAD` showing no path under `environments/`, `governance/`, `.github/` or `.claude/`, no `az` call (T029 passes) and no sign-in — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: the listed paths contain none of those folders)
- [x] T076 [P] [FR-017, FR-023, NFR-AVL-04, AZ-06, AZ-18, PD-10] Run book, monitoring and rollback steps: link `infra/README.md`, the budget alerts, the certificate renewal owner (UST platform owner), the recovery steps and the rollback of plan "Rollback approach" in `docs/runbook-f011.md` — `docs/runbook-f011.md` (test: each step names a command of `contracts/commands.md` or a person)
- [x] T077 [P] [FR-023, D-03, D-09] Docs and release notes draft: what the feature adds, how to run the check and the describe step, the human steps, and the list for the product owner at the next replanning (deployment feature including certificate-expiry alerting, mock package items, tenant-side set-up, backend-for-frontend feature) — `docs/release-notes/f-011.md` (test: lists the four replanning items)
- [x] T078 [FR-005, FR-023] Run all checks in this session and record each result as Observed: `npm run build`, `npm run test`, `npm run lint`, `npm run type-check`, `npm run test:infra` (or `not run`), the security scan (gitleaks), `check_residency.py`, `check_graph_scopes.py` — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: every check passes or is `not run` with the reason)
- [x] T079 [FR-001 to FR-027] Run `python3 governance/scripts/check_traceability.py --feature 011 --stage tasks` and then the implement-stage traceability run, and fix gaps in trace IDs — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: traceability passes)

---

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests | T004, T008, T007 | Contracts exist; tests come before code |
| Unit tests, then the code | T005 to T012; T013 to T026; T027 to T039 | |
| Access tests (grant and refusal) | T043, T044, T048 | Reader, security reader, elevation, deploying identity, hub grant; no record surface, so the ring-fencing test pack is not extended |
| Mock service and seed data | Not applicable | No backend and no connector is added; the hub hosts the F-002 package (P18) |
| Connector work, five fault modes, data class filter | Not applicable | No connector is added |
| Note of what a person runs in sandbox mode | T067 | S-01 to S-10 |
| Accessibility checks | Not applicable | No screen is added (P13) |
| Observability | T047, T046, T073 | |
| Security | T040 to T045, T071 | |
| Residency check | T013, T072 | |
| Performance | T019 | PF-01 |
| Infrastructure code (plan only; a person applies) | T035 to T039, T049 to T061 | Nothing is applied |
| Documents and diagrams | T065, T069, T070, T076, T077 | |
| Closing: NFR verification, security scan, run book, release notes, "How to read this change" | T074, T071, T076, T077, T066 | |

## Coverage

| FR / SC | Tasks | Test tasks |
|---|---|---|
| FR-001 | T033, T034, T039 | T027, T032 |
| FR-002, SC-003 | T033, T034, T039 | T030 |
| FR-003 | T008, T011 | T016 |
| FR-004 | T008, T010 | T004, T006 |
| FR-005 | T011, T012, T026 | T007 |
| FR-006, SC-001 | T020 | T013 |
| FR-007 | T009 | T005 |
| FR-008, SC-006 | T021 | T014, T027 |
| FR-009 | T023, T039 | T017, T032 |
| FR-010 | T024 | T018 |
| FR-011 | T053, T060 | T040, T048 |
| FR-012, SC-005 | T052 | T041, T028 |
| FR-013 | T050, T051 | T042, T018 |
| FR-014 | T049 | T045 |
| FR-015 | T056, T057, T025 | T046, T016 |
| FR-016 | T036, T058 | T047, T016 |
| FR-017 | T034, T057 | T028, T047 |
| FR-018 | T054 | T043 |
| FR-019 | T036, T037 | T032 |
| FR-020, SC-004 | T064 | T062 |
| FR-021 | T059, T060 | T048, T016 |
| FR-022 | none (nothing changed) | T063 |
| FR-023, SC-007 | T029 guard; T034; T065; T075 | T029 |
| FR-024 | T066 (checks the plan's numbers) | Cost owner review at G3 |
| FR-025, SC-008 | T009, T022 | T005, T015 |
| FR-026 | T055, T060 | T044, T048 |
| FR-027 | T021 | T014 |
| SC-002 | T033, T034 | T027 |

## Dependencies and execution order

- **Phase 1** → **Phase 2** → every story. Phase 2 blocks all stories.
- **US1** (T013 to T026) needs Phase 2 only. It is the MVP.
- **US2** (T027 to T039) needs Phase 2; T033 and T034 need T026 (not marked on the tasks) so the describe step can refuse a non-`accepted` profile.
- **US3** (T040 to T061) needs US2: the modules and `environment.bicep` exist before rules are added; T049 comes first because it touches every module.
- **US4** (T062 to T067) needs US1 (the check) and the whole of US3 only for T066 (resource counts). T064 needs T062.
- **Phase 7** needs all stories.
- Inside a story, tests come before code. Tasks that edit the same file run in order: all of T020 to T025 edit `rules.ts`; T049 to T060 edit shared modules in task order.

## Parallel examples

```text
After T003 and T004 to T007 are written and seen to fail:
T009 (value-shapes.ts)   # T008 (copy contracts) is not marked [P] but touches other files; then T010, T011, T012 in order

US1 tests, all different files:
T013, T014, T015, T016, T017, T018, T019

US2 tests:
T027, T028, T029, T030, T031        # T032 after T031

US2 modules, different files, after the US2 tests (T027 to T032) are written and seen to fail:
T035, T036, T037, T038              # T039 composes them

US3 tests, different files:
T040, T041, T042, T043, T044, T045, T046, T047, T048

Closing documents:
T069, T070, T076, T077   # each writes its own file

Never in parallel (all write implementation-notes.md, in task order):
T066, T067, T068, T071, T072, T073, T074, T075, T078, T079
```

## Implementation strategy

1. **MVP: Phases 1 and 2, then US1.** The profile check refuses a region outside Australia, a secret and every other unsafe profile, and stops at T026 for validation.
2. **Add US2**: the same code describes any environment from its profile; validate with two fixtures.
3. **Add US3**: each hosting rule, checked on the compiled templates. Needs the Bicep CLI; if it is absent, a person runs `npm run test:infra`.
4. **Add US4**: the proposed UST profile and the person's guide.
5. **Close**: hand-offs, evidence, closing tasks and checks.

## Notes for the implementer

- `plan.md` lists one file `tests/infra/hosting-template.test.ts`. These tasks split it by topic (T032, T040 to T048) so tasks do not collide on one file; record this in `implementation-notes.md`.
- `plan.md` also lists one `tests/unit/hosting-parameters.test.ts` (TS-20 to TS-24, TS-42). These tasks split it: `hosting-parameters.test.ts` (T027), `hosting-describe-cli.test.ts` (T028), `hosting-no-signin.test.ts` (T029), `hosting-no-environment-values.test.ts` (T030) and `local-start-independence.test.ts` (T063). Record this too.
- `docs/adr/`, `docs/runbook-f011.md` and `docs/release-notes/f-011.md` follow the F-001 pattern and are not in the plan's project structure; mention them in the "How to read this change" note.
- T063 is a guard test: record in `implementation-notes.md` that it passes from the start.
- Registry size: no rule checks it for the `private` posture; only the deployment preview (S-01) does (T065, T067).
- The Bicep CLI is a person-installed tool. If missing, say so; do not install a registry module or download a binary (ADR-005, T-15).
- No unit price is invented (PD-01). Nothing is deployed before the cost owner supplies prices.
- G4 may report STALE when tasks tick `tasks.md`; note it and carry on (AGENTS.md "Stale approvals").

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 plan, 2026-12-01 | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/data-model.md` | G3 plan, 2026-12-01 | `a02a6b88ef1d` |
| `specs/011-azure-hosting-as-code/test-strategy.md` | G3 plan, 2026-12-01 | `39d73923039b` |
| `specs/011-azure-hosting-as-code/contracts/commands.md` | G3 plan, 2026-12-01 | `f3b2230153a5` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | Preset | Not hashed |
| `prompts/author-self-check.md` | Repository, "Tasks and analyze" list | Not hashed |

## Phase 8: Convergence

- [ ] T080 [FR-005, FR-023] Run `npm run lint` and `npm run type-check` and record each result as Observed in the "Checks run in this session" table, replacing the two `not run` rows; if either fails, fix the code, not the check — `specs/011-azure-hosting-as-code/implementation-notes.md` (test: both commands exit 0) per T078 (partial)
- [ ] T081 [FR-023] Parse `pipeline/proposed/infra.yml` as YAML with the tools already installed (no new package), confirm it has the single job `infra`, record the result in the T068 hand-off, and tick T068 only if it parses — `pipeline/proposed/infra.yml`, `specs/011-azure-hosting-as-code/implementation-notes.md` (test: YAML parses; `check-repository-layout` passes) per T068 (partial)

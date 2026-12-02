# Implementation Plan: Azure Hosting as Code

**Branch**: `sdd/F-011` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) (edited after G2 by `review/plan-feedback-1.md`, decisions D-12 to D-24; re-approved at this gate; hash `9847645c67e2`)

**Input**: Feature specification from `specs/011-azure-hosting-as-code/spec.md`

**First page note (FO-02):** this feature needs **no new licence type**. It adds new Azure resource
types (usage and hourly charges, register lines LIC-007 and LIC-008), listed with their cost lines in
"New resource types" for a person's approval at G3 (FR-023; agent authority matrix "Infrastructure").

## Summary

**Source:** F-011 brief; FR-001 to FR-027. One set of Bicep templates in `infra/` describes the Azure
hosting for the web app, the backend-for-frontend, the background service and, for a *UST internal*
profile, the shared mock hub. Every value specific to an environment comes from an **environment
profile** (JSON, schema in `contracts/environment-profile/`). A **profile check**
(`npm run check:profile`) validates a profile against the schema and the rules in FR-006 to FR-010,
FR-013, FR-015, FR-016, FR-021, FR-025 and FR-027, offline and sign-in free. A **describe** step (`npm run hosting:describe`)
turns an accepted profile into a hosting description (ARM template plus parameters file) for a person
to preview and deploy. The feature also writes a proposed UST profile under `infra/profiles/`. No
agent applies anything, signs in or writes `environments/` (FR-023).

**Proposal (ADR-001 to ADR-006):** Azure Container Apps for the four components; one regional
Application Gateway v2 per environment as the one published entry point; the mock hub reached only
through private endpoints that the hub approves; thin templates fed by one parameters file; a
small in-repository schema validator, so no package is added.

## Technical Context

**Language/Version:** TypeScript 5.9.3 (strict), Node.js 24.18.0, npm 11.16.0 (`package.json`
`engines`, `.nvmrc`); Bicep language, compiled by the Bicep CLI, proposed pin `0.37.4` in
`infra/tooling.json` (ADR-005; tech lead confirms at G3).

**Primary Dependencies:** Existing only: `tsx` 4.20.6, `vitest` 4.0.15, `typescript` 5.9.3,
`@types/node` 24.10.1. **No new npm package** (ADR-004). New development tool: Bicep CLI (ADR-005),
used offline for `build` and `lint` only; no registry module.

**Storage:** None. No store of business records (FR-019, NFR-ARC-12). See "Storage inventory".

**Testing:** Vitest. `npm run test` runs the profile check and describe tests (no Bicep CLI needed).
`npm run test:infra` compiles the templates and runs the structural tests on the compiled template and
on the parameters file (needs the Bicep CLI). Sandbox checks S-01 to S-10 are run by a person
(research R-13).

**Target Platform:** Developer workstation and CI runner for the code; Azure (Australian regions) for
the described resources, deployed by a person.

**Project Type:** Infrastructure as code plus two local command-line tools.

**Performance Goals:** The profile check finishes in under 5 seconds for a 256 KiB profile (Proposal,
PF-01). Local start stays within five minutes and does not depend on this feature (FR-022).

**Constraints:** Australian regions only; no environment value in templates; no secret in a profile
or a parameters file; no network call or sign-in from any command; no write under `environments/`.

**Scale/Scope:** Up to 8 environments per profile (Proposal); the proposed UST profile has 3
environments and 1 mock hub; 18 new resource types.

## Constitution Check

*Gate run before Phase 0 and re-run after Phase 1 design and after G3 feedback 1. Result: **pass**, no waiver needed. One row
per principle, each mapped to its gate control in `governance/gates/gate-catalogue.yaml` 2.7.0.*

| Principle | Control | How the plan meets it | Evidence | Result |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, SC and cited NFR is mapped in "Requirement-to-design map"; each has a test in `test-strategy.md` | This plan; `test-strategy.md`; traceability run after tasks | Pass |
| P2 Readable by the pair | GTE-READ-01 | One rule per function in the check; templates one module per resource kind; comments say why | `readable-code` skill applied at implement; E06 | Pass (implement evidence) |
| P3 Simplest approved solution | No dedicated control (constitution P3); plan review | "Simplicity check" lists every addition against a requirement; no package added | This plan, "Simplicity check" | Pass |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Code only in `infra/`, `scripts/`, `contracts/`, `tests/`; no import between `apps/`, `services/` and these; the web app makes no new call | "Project structure"; `.dependency-cruiser.cjs` unchanged | Pass |
| P5 Contracts first | GTE-ARCH-03 | Profile schema, check result schema, references schema and command contract written in this plan, before code | `contracts/` | Pass |
| P6 Identity and security | GTE-SEC-01, GTE-SEC-04, GTE-INT-05 | Managed identity per component; secrets only in key vault; profile refuses secret shapes (FR-007); a deploying identity is a service principal with a conditioned role-assignment right on its own resource group only (PD-08); no browser code changed; no Graph scope | "Identity and access"; `threat-model.md` T-01 to T-08, T-16 | Pass |
| P7 One access rule | GTE-RF-01 | No record surface added; people's access only through profile groups, read only (FR-018) | `ring-fencing-residency.md` section 1 | Not applicable to records (no surface); access design stated |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-INT-06 | No personal or opinion data, no AI behaviour (spec governance flags); D12 not triggered | Spec "Governance flags" | Not applicable, reason stated |
| P9 Australia only | GTE-RES-01 | Four region codes only (FR-006); per-resource region rule; `check_residency.py` passes on `infra/`; `global` private DNS zones (names only) accepted as PD-02, D-14 | "Processing location"; `ring-fencing-residency.md`; S-01, S-09 | Pass; PD-02 decided 2026-12-01 |
| P10 Test first, synthetic data | GTE-SPEC-02, GTE-DATA-01, GTE-TEST-01 | Each rule's failing test is written before it; test profiles are synthetic and built in memory where they would hold a region outside Australia (R-11) | `test-strategy.md` | Pass |
| P11 Resilience and clear failure | No dedicated control; GTE-SPEC-02 | Recovery region per environment and redeploy from the same code (FR-017); health probes; behaviour of the services is F-010, F-005, F-012 (P-05) | "Performance and reliability"; S-08 | Pass for the hosting part |
| P12 Performance | GTE-PERF-01 | PF-01 for the check; no baseline target applies to hosting description time | `nfr-verification-plan.md` | Pass |
| P13 Accessibility | GTE-A11Y-01 | No user interface added | — | Not applicable, no interface |
| P14 Cost is a design input | GTE-COST-01 | `cost-model.md` with both postures, three years, class and owner per line; budgets in AUD with a 70% forecast alert and a 90% actual alert; G3 is decided on quantities, with no price invented (PD-01) | `cost-model.md` | Pass on quantities; the cost owner supplies unit prices before the deployment feature reaches its plan gate, and nothing is deployed before then |
| P15 Approved technology | GTE-ARCH-04 | Only radar entries: Container Apps (radar choice by ADR-001), Key Vault, managed identities, Azure Monitor, Bicep; Application Gateway by ADR-002 (radar "Azure integration services" lists only gateway API Management, so ADR-002 is needed) | ADR-001, ADR-002, ADR-005 | Pass if G3 accepts the ADRs |
| P16 Client-neutral core | GTE-ARCH-02 | No environment value in templates (FR-002, SC-003 test); a client profile produces a description from the same code (SC-002 test) | `test-strategy.md` TS-20, TS-21 | Pass |
| P17 Architecture current | No dedicated control; E02 | `docs/architecture/architecture.md` updated with the hosting views and flows | `docs/architecture/architecture.md` section 8 | Pass |
| P18 Connector and mock per backend | GTE-INT-01, GTE-INT-02, GTE-INT-03 | No connector added; mock hub only for kind `ust-internal`, refused in a client profile (FR-008) and absent from a client description (TS-22) | `test-strategy.md` | Pass |
| P19 Nothing leaves on its own | GTE-INT-04 | Only budget alerts, to the owning organisation's groups or role mailboxes (FR-010); no hub data sent | `threat-model.md` P-01 | Pass |
| P20 Records in their homes | GTE-ARCH-02 | No store of business records; storage inventory | "Storage inventory" | Pass |
| Part B Art. 2 and 5 (guardrails, tools) | GTE-AGT-01, GTE-AGT-02 | Agents never apply, sign in or write `environments/` or other human-owned files; a person installs the Bicep CLI and the CI job | FR-023; Story 4 scenario 8 evidence in G5 pack | Pass |

**Post-design re-check (after Phase 1 and G3 feedback 1):** pass. The design adds no principle breach.
PD-02 (private DNS zones with location `global`) and PD-03 (Azure Monitor ingestion over its public
endpoint with Entra ID sign-in) were decided on 2026-12-01 (option A; recorded in FR-006 and FR-013).
The one item still waiting for a person is PD-01, the unit prices: it does not block G3 (decided on
quantities) and blocks any deployment.

## Cross-feature dependencies

| Feature | What F-011 consumes | What it needs that the feature does not yet provide |
|---|---|---|
| F-001 Repository skeleton | `infra/` folder, root commands (`build`, `lint`, `type-check`, `test`), `pipeline/proposed/ci.yml` pattern, `scripts/` TypeScript convention, `infra/main.bicep` placeholder (kept unchanged: F-001 tests check it) | A CI job for `npm run test:infra` with the Bicep CLI. F-011 proposes it in `pipeline/proposed/ci.yml`; a person installs it |
| F-002 Connector and mock framework | The one mock package and its local start (`npm run start:local`), the mock key concept (SIM-MCK-04), the decision that the shared host is F-011's (F-002 FR-017, CHK046, CHK057) | (1) A container image definition for the mock package; (2) a `/health` endpoint on the mock package; (3) reading the mock key from a key vault by managed identity when not local. No feature builds them yet (spec A-01). None blocks this plan: the description takes an image reference at deploy time. The three items are the "mock package items" in "For the next replanning" below (CHK013, CHK034) |
| F-008 (CON-13, CON-14) | Nothing yet | The hub's code that sends security events to CON-13 (FR-016). **F-008 is told that the hosting gives the hub's components only the workspace** (each environment's and the mock hub's own Log Analytics workspace, FR-016, D-23); it adds any route or setting it needs by change request |
| F-010 Web app shell | Nothing yet | Owns the web app's container image, `/health` endpoint, the content security policy it sets (A-04), and serving behind `/` (CHK013) |
| F-012 Background service | Nothing yet | Owns the background service's container image and `/health` endpoint (CHK013) |
| Backend-for-frontend feature (no ID yet; given one at the next replanning, CHK048) | Nothing yet | Owns the BFF's container image and `/health` endpoint, and serving under `/api` |
| Deployment feature (to be added at the next replanning, D-03; given an ID then, CHK048) | — | Container image builds, pushing to each environment's registry, AZ-12, the pipeline part of AZ-13, NFR-ARC-05, drift detection and failed or half-applied deployments (CHK004, option B). It uses the deploying identities and rights this feature describes. The cost owner supplies unit prices (PD-01) before this feature reaches its plan gate, and nothing is deployed before then |

### For the next replanning (product owner)

Listed here for the product owner, each to be given a feature ID at that replanning (CHK048, option A), after which the IDs are recorded in spec P-06 and P-07, decision D-03 and the table above:

1. The **deployment feature** (D-03), including drift detection and failed-deployment handling.
2. The **mock package items**: a container image definition, a `/health` endpoint, and reading the mock key from a key vault by managed identity.
3. The **tenant-side access set-up** (P-06): the eligible, time-limited elevation assignments to the named groups, the `securityReaders` and `readers` group membership, and confirming that no named group is a UST support group.
4. The **backend-for-frontend feature**, which has no ID yet.

**New shared modules named for later features:** `scripts/profile-check/schema-subset.ts` (a JSON
Schema subset validator, ADR-004) and `contracts/environment-profile/` (the profile contract). Later
features that need an environment value read it from the profile through the describe step's
parameters, never from a new file.

## G2 approval notes carried into this plan

**Source:** `governance/approvals/011-azure-hosting-as-code/G2.yaml`, notes.

| Note | How the plan applies it |
|---|---|
| The profile supplies component names and the mock-key grant is resolved at deploy time | `resourceNames.*Identity` in the profile; principal identifiers in the references file `componentPrincipals` (data model section 2; research R-07) |
| Write the mock hub's subscription and the UST subscriptions in the plural | Every environment and the mock hub has its own `subscription` reference; the proposed UST profile has four subscription references |
| Renumber Story 1 scenarios in order | A spec edit, made at the checklist stage and listed in `checklists/spec-changes.md` (change 1). Scenarios now run 14, 15, 16: 15 is the client security-event destination and 16 is placeholders plus a broken rule. G3 feedback 1 adds 17 (hub hours) and 18 (duplicates) after them |
| State the mock-key exception in the first clause of FR-026 | Same: made at the checklist stage (`checklists/spec-changes.md`, change 2). The design already treats the mock-key grant as the one cross-boundary grant (Identity and access, row G-07) |

## Project Structure

### Documentation (this feature)

```text
specs/011-azure-hosting-as-code/
├── plan.md                      # this file
├── research.md                  # Phase 0
├── data-model.md                # Phase 1
├── quickstart.md                # Phase 1
├── contracts/
│   ├── environment-profile.schema.json
│   ├── profile-check-result.schema.json
│   ├── deploy-time-references.schema.json
│   └── commands.md
├── architecture/
│   ├── architecture.md          # feature views (D10)
│   ├── ADR-001-container-apps-hosting.md
│   ├── ADR-002-regional-application-gateway-entry-point.md
│   ├── ADR-003-thin-templates-one-parameters-file.md
│   ├── ADR-004-schema-subset-validator.md
│   ├── ADR-005-bicep-cli-development-tool.md
│   └── ADR-006-mock-hub-private-endpoints.md
├── threat-model.md              # D04
├── nfr-verification-plan.md     # D05
├── test-strategy.md             # D07
├── cost-model.md                # D13
└── ring-fencing-residency.md    # D14 (residency part)
```

### Source Code (repository root)

```text
contracts/environment-profile/
├── environment-profile.schema.json      # copy of the contract (FR-004)
├── profile-check-result.schema.json
└── deploy-time-references.schema.json

infra/
├── main.bicep                            # F-001 placeholder, unchanged
├── tooling.json                          # {"bicep": "<pinned version>"}
├── environment.bicep                     # targetScope subscription; one environment
├── mock-hub.bicep                        # targetScope subscription; the mock hub (ust-internal only)
├── modules/
│   ├── network.bicep                     # virtual network, three subnets, NSGs (deny by default)
│   ├── private-dns.bicep                 # private DNS zones and links, by kind (see "Private DNS zones and private endpoints, by kind")
│   ├── log-store.bicep                   # Log Analytics workspace, retention from the profile; Application Insights (environment)
│   ├── key-vault.bicep                   # vault, RBAC mode, purge protection, network rules by posture
│   ├── container-registry.bicep
│   ├── container-apps-environment.bicep
│   ├── component.bicep                   # one container app and its user-assigned identity
│   ├── entry-point.bicep                 # Application Gateway v2, public IP, TLS policy, routes; deployed only when the certificate is imported (PD-10)
│   ├── budget.bicep                      # monthly budget in AUD: 70% forecast alert, 90% actual alert
│   ├── people-access.bicep               # Reader for readers; Log Analytics Reader on the log store for securityReaders; nothing for elevation groups
│   ├── deploying-identity-rights.bicep   # rights to this resource group only
│   ├── mock-hub-link.bicep               # environment side: private endpoints to the hub
│   └── mock-key-grant.bicep              # hub side: read on the one secret; approve pending links
├── profiles/
│   └── ust-internal.proposed.profile.json
└── README.md                             # how a person places a profile and deploys

scripts/
├── check-profile.ts                      # CLI: npm run check:profile
├── profile-check/
│   ├── schema-subset.ts                  # shared JSON Schema subset validator (ADR-004)
│   ├── value-shapes.ts                   # secret, identifier, mailbox, domain shapes (FR-007, FR-025)
│   ├── rules.ts                          # one function per cross-field rule (FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027)
│   └── check-profile.ts                  # runs the checks in order; builds the result (FR-005)
└── hosting/
    ├── describe-hosting.ts               # CLI: npm run hosting:describe
    └── build-parameters.ts               # profile + references + artefacts -> parameters.json

tests/
├── unit/profile-check-*.test.ts          # TS-01 to TS-19, TS-43
├── unit/hosting-parameters.test.ts       # TS-20 to TS-24, TS-42
├── fixtures/f011/                        # synthetic profiles and references (no region outside Australia)
└── infra/hosting-template.test.ts        # TS-25 to TS-41 (npm run test:infra)

pipeline/proposed/ci.yml                  # adds job "infra" (person installs)
.gitignore                                # adds .hosting/
package.json                              # adds scripts check:profile, hosting:describe, test:infra
```

**Structure decision:** extend F-001's layout. Templates in `infra/` (AZ-11); the check and describe
tools in `scripts/` like F-001's other TypeScript tools; contracts in `contracts/` like F-002's.

## Hosting design

### Resources per environment (`infra/environment.bicep`)

One resource group in the environment's subscription, holding: a virtual network with three subnets
(components, entry point, private endpoints) and one NSG per subnet; a Container Apps environment
(workload profiles, Consumption profile, internal); three container apps (web app, backend-for-frontend,
background service), each with its own user-assigned managed identity, internal ingress only (the
background service has none), liveness and readiness probes on `/health`, minimum replicas 0 and a
cron scale rule from `workingHours`; an Application Gateway v2 with one public IP and its own
user-assigned identity (described only once the certificate is imported, "Entry point certificate
flow" below); a key vault; a container registry; a Log Analytics workspace and a
workspace-based Application Insights; a monthly budget; role assignments; diagnostic settings on
every resource that supports them; a private DNS zone for the Container Apps environment's default
domain, so that the entry point resolves its internal backends (research R-14). For kind
`ust-internal`, also the environment side of the mock hub link (two private endpoints, research R-07).
For posture `private`, also private endpoints and private DNS zones for the key vault and the
registry. Counts by kind: "Private DNS zones and private endpoints, by kind".

### Resources for the mock hub (`infra/mock-hub.bicep`, kind `ust-internal` only)

One resource group in the mock hub's subscription, holding: a virtual network (components and private
endpoint subnets) with NSGs; an internal Container Apps environment with public network access
disabled; one container app running the F-002 mock package with its user-assigned identity; a key
vault holding the mock key (`mockKeyName`); a container registry; a Log Analytics workspace; a monthly
budget; role assignments, including the mock-key grant to each served environment's component
identities (D-10); approval of each pending private endpoint connection from a served environment. No
entry point, no public IP (FR-021, D-01).

**Scale down, and why not everywhere (FR-015; research R-08):** only the container apps scale to zero
outside working hours. The entry point, key vault, registry, log store and network are not scaled
down: Application Gateway v2 has no scale-to-zero and stopping it is an operation, not a description.
Cost question CQ-02 asks the cost owner whether a person-run stop should be added; it does not change
what the description holds.

**Tag check (FR-014; FO-12; decision D-13, PD-09):** the tag check is test TS-36 in
`tests/infra/hosting-template.test.ts`, run by `npm run test:infra` on the compiled templates. It names
any resource that can carry a tag and lacks one of the five tags. It is not a separate command.

The **exempt types** are the resource types that cannot carry a tag. Their cost, access or audit is
covered through the resource group or the parent resource, which are tagged:

| Exempt type | Covered by |
|---|---|
| `Microsoft.Authorization/roleAssignments` | The tagged resource group or resource it is scoped to |
| `Microsoft.Insights/diagnosticSettings` | The tagged resource it is attached to |
| `Microsoft.Consumption/budgets` | The tagged resource group it is scoped to |
| `Microsoft.App/managedEnvironments/privateEndpointConnections` (approval) | The tagged Container Apps environment (the parent) |
| `Microsoft.KeyVault/vaults/secrets` | The tagged key vault (the parent) |
| Child resources declared inside a parent (for example subnets of a virtual network) | The tagged parent |

TS-36 tests this list in both directions: every resource whose type is not on the list carries all five
tags, and the check names a deliberately untagged test resource by name; every resource of an exempt
type is on the list (an unlisted type without tags fails). Whether ARM accepts a tag on a listed type
is **Inferred** and is confirmed by the S-01 preview. A note goes to the standard's owner that AZ-15 and
FO-12 say "every" resource (`checklists/open-items.md`, FUP-01).

### Entry point certificate flow (PD-10; CHK001)

The environment description creates the key vault and the entry point together, but a person imports the
certificate into the vault (research R-02), so the gateway cannot have a certificate on the first pass.
Two passes, as the mock hub already has (`contracts/commands.md`, "Two-pass mock hub"):

```text
Person                    describe step                 Azure (person deploys)
  | describe SIM-DEV         |                              |
  |------------------------->| env not in importedCertificates
  |<-- CERTIFICATE PENDING --|  description without entry point
  | preview + deploy ---------------------------------->  | vault, apps, network created
  | import certificate into the environment's vault ---> | (person, JIT elevation)
  | add SIM-DEV to importedCertificates                    |
  | describe SIM-DEV again   |                              |
  |------------------------->| description holds entry point
  | preview + deploy ---------------------------------->  | gateway, public IP, identity grant G-03
```

Failure path: if the certificate is not in the vault when the second pass is deployed, the gateway
deployment fails and nothing else changes (the environment's other resources are already in place); the
person imports the certificate and redeploys. Naming a certificate that does not exist is caught by the
preview (S-02) and not by the describe step, which reads no vault. If a certificate expires, the entry
point refuses new handshakes until a person renews it. **Renewal owner: the UST platform owner**, as an
operating task like the AZ-06 secret rotation (not automated in this feature; the deployment feature may
automate it).

### New resource types (FR-023: for a person's approval at G3)

Every type is new to the repository. Cost lines are in `cost-model.md`.

| # | Resource type | Where | Count per environment / mock hub | Cost line |
|---|---|---|---|---|
| 1 | `Microsoft.Resources/resourceGroups` | Both | 1 / 1 | C-00 (zero: no charge) |
| 2 | `Microsoft.Network/virtualNetworks` (with subnets) | Both | 1 / 1 | C-00 (zero: no charge without peering) |
| 3 | `Microsoft.Network/networkSecurityGroups` | Both | 3 / 2 | C-00 (zero: no charge) |
| 4 | `Microsoft.Network/publicIPAddresses` (Standard, static) | Environment | 1 / 0 | C-05 |
| 5 | `Microsoft.Network/applicationGateways` (v2) | Environment | 1 / 0 | C-04 |
| 6 | `Microsoft.App/managedEnvironments` (workload profiles, Consumption) | Both | 1 / 1 | C-01 |
| 7 | `Microsoft.App/containerApps` | Both | 3 / 1 | C-01 |
| 8 | `Microsoft.ManagedIdentity/userAssignedIdentities` | Both | 4 / 1 | C-00 (zero: no charge) |
| 9 | `Microsoft.KeyVault/vaults` (Standard) and `vaults/secrets` | Both | 1 / 1 | C-06 |
| 10 | `Microsoft.ContainerRegistry/registries` | Both | 1 / 1 | C-07 |
| 11 | `Microsoft.OperationalInsights/workspaces` | Both | 1 / 1 | C-02 |
| 12 | `Microsoft.Insights/components` (workspace-based) | Environment | 1 / 0 | C-03 (zero separately: billed as workspace ingestion, C-02) |
| 13 | `Microsoft.Insights/diagnosticSettings` | Both | one per resource / one per resource | C-00 (zero: the data is charged as C-02) |
| 14 | `Microsoft.Authorization/roleAssignments` | Both | see "Identity and access" | C-00 (zero: no charge) |
| 15 | `Microsoft.Consumption/budgets` | Both | 1 / 1 | C-00 (zero: no charge) |
| 16 | `Microsoft.Network/privateEndpoints` | Environment and mock hub; by kind below | UST environment 2 (*service-restricted*) or 4 (*private*); client environment 2; hub 0 (*service-restricted*) or 2 (*private*) | C-08 |
| 17 | `Microsoft.Network/privateDnsZones` and `virtualNetworkLinks` (one link per zone) | Environment and mock hub; by kind below | UST environment 3 (*service-restricted*) or 4 (*private*); client environment 3; hub 0 (*service-restricted*) or 2 (*private*) | C-09 (location `global`, PD-02 decided) |
| 18 | `Microsoft.App/managedEnvironments/privateEndpointConnections` (approval) | Mock hub | 0 / 1 per served environment | C-00 (zero: an approval, no charge) |

### Private DNS zones and private endpoints, by kind

A zone is needed for each name a component must resolve. Counts per virtual network (research R-14):

| Zone | What resolves | UST environment, *service-restricted* | UST environment, *private* | Client environment (always *private*) | Mock hub, *service-restricted* | Mock hub, *private* |
|---|---|---|---|---|---|---|
| Container Apps environment default domain | The entry point reaches the internal web app and BFF by name (RT-03) | 1 | 1 | 1 | 0 | 0 |
| `privatelink.vaultcore.azure.net` | Key vault private endpoints: the mock hub's vault (hub link), and the environment's own vault when *private* | 1 (hub link) | 1 (hub link and own vault share it) | 1 (own vault) | 0 | 1 |
| `privatelink.azurecr.io` | The environment's own registry, *private* only | 0 | 1 | 1 | 0 | 1 |
| Container Apps private link zone for the hub's environment | The hub's Container Apps environment (hub link) | 1 | 1 | 0 | 0 | 0 |
| **Zones** | | **3** | **4** | **3** | **0** | **2** |
| Private endpoints: hub's environment (hub link) | | 1 | 1 | 0 | 0 | 0 |
| Private endpoints: hub's key vault (hub link) | | 1 | 1 | 0 | 0 | 0 |
| Private endpoints: own key vault | | 0 | 1 | 1 | 0 | 1 |
| Private endpoints: own registry | | 0 | 1 | 1 | 0 | 1 |
| **Private endpoints** | | **2** | **4** | **2** | **0** | **2** |

For the proposed UST profile (three *service-restricted* environments and the hub): 9 zones and 6 private
endpoints. With every one *private* (option B in `cost-model.md`): 14 zones and 14 private endpoints, so
5 more zones and 8 more private endpoints. The two endpoints that carry the mock hub link are created in
the consuming environment's private endpoint subnet and approved by the hub's deploying identity
(ADR-006); they are counted against the consuming environment. The hub's own inbound endpoints are in
the environments, not in the hub. TS-30 and TS-33 compare the compiled counts with this table.

### Network routes (FR-013, NFR-SEC-N02)

Every NSG ends with a deny-all rule, inbound and outbound. Only these routes are allowed.

*Service-restricted* means: key vault reached through a service endpoint with the vault firewall
limited to the environment's subnets (RT-05), and the registry reached on its public endpoint with
Entra ID sign-in only and the admin user disabled (RT-06). No other route changes between postures.
"Component" in FR-012 and in Story 3 scenario 3 means the custom components (web app,
backend-for-frontend, background service, mock hub). The registry (RT-06) and Azure Monitor (RT-07)
public endpoints are listed routes with Entra ID sign-in only; they are not published entry points.
PD-03 is decided: RT-07 stays public in both postures (D-14, recorded in FR-013). A test
(TS-30) fails if the compiled NSG rules allow anything not in this list.

**Client security-event destination (CHK006, option C):** no route leads to the security-event
destination of a *client* profile. Client network design is out of scope for this feature and is
recorded against NFR open item N16; the check accepts such a profile and the first client deployment
adds the route by change request.

| Route | From → to | Port | *private* | *service-restricted* | Source |
|---|---|---|---|---|---|
| RT-01 | Internet → entry point public IP | TCP 443 | Yes | Yes | FR-012, AZ-08 |
| RT-02 | Azure platform (`GatewayManager`, `AzureLoadBalancer`) → entry point subnet | TCP 65200–65535 (Application Gateway v2 management, as the platform requires) | Yes | Yes | Platform requirement, S-10 |
| RT-03 | Entry point subnet → web app and backend-for-frontend (internal ingress), by name resolved from the environment's default-domain private DNS zone (research R-14) | TCP 443 | Yes | Yes | FR-012 |
| RT-04 | Components subnet → components subnet (backend-for-frontend to background service; platform traffic in the environment) | TCP 443 | Yes | Yes | FR-013 |
| RT-05 | Components and entry point subnets → key vault | TCP 443 | Private endpoint | Service endpoint `Microsoft.KeyVault`, vault firewall allows these subnets only | FR-011, FR-013 |
| RT-06 | Components subnet → container registry | TCP 443 | Private endpoint (Premium) | Public endpoint, Entra ID sign-in only, admin user disabled | FR-011, FR-013 |
| RT-07 | Components subnet → Azure Monitor ingestion (`AzureMonitor` service tag) | TCP 443 | Public endpoint, Entra ID sign-in only (PD-03) | Same | FR-016 |
| RT-08 | Components and entry point subnets → Microsoft Entra ID (`AzureActiveDirectory`) | TCP 443 | Yes | Yes | FR-011 (managed identity tokens) |
| RT-09 | Components subnet → platform image and control endpoints the Container Apps environment requires (`MicrosoftContainerRegistry`, `AzureFrontDoor.FirstParty` service tags) | TCP 443 | Yes | Yes | Platform requirement, S-10; carries no hub data |
| RT-10 | Components subnet (SIM environments only) → mock hub private endpoint in the environment's private endpoint subnet | TCP 443 | Yes | Yes | FR-021, D-01 |
| RT-11 | Components subnet (SIM environments only) → mock hub key vault private endpoint | TCP 443 | Yes | Yes | FR-011, D-10 |
| RT-12 | Mock hub: private endpoint connections from served environments → mock hub components | TCP 443 | Yes | Yes | FR-021 |
| RT-13 | Mock hub components → its own key vault, registry, Azure Monitor, Entra ID | TCP 443 | As RT-05 to RT-09 | As RT-05 to RT-09 | FR-011, FR-016 |

**Not listed, so not allowed:** any route from the internet to anything but RT-01; any route to the
mock hub from the internet or through an entry point (D-01); any caller of the mock hub other than
RT-10, including a Power Platform flow through a custom connector (SIM-MCK-03; adding one needs a
change request); any route to Microsoft Graph, Dataverse or SharePoint (the first feature that calls one
in sandbox mode adds its route by change request); any route to an operational technology,
energy-market or customer system (REG-010).

### Identity and access (FR-011, FR-018, FR-026)

| Grant | Who | Role | Scope | Made by | Source |
|---|---|---|---|---|---|
| G-01 | Each component identity | Key Vault Secrets User | The component's own secrets in its environment's vault (the Application Insights connection string; the storage inventory lists every secret, and a new one is a change request) | Environment description | FR-011, AZ-06 |
| G-02 | Each component identity | AcrPull | The environment's registry | Environment description | AZ-05 |
| G-03 | Entry point identity | Key Vault Secrets User | The entry point certificate | Environment description | FR-012 |
| G-04 | Each `accessGroups.readers` group | Reader | The environment's resource group (no query right on the log store; G-10 gives that to `securityReaders`) | Environment description | FR-018 |
| G-05 | `accessGroups.elevation` groups | **None** from the hosting; a person makes the eligible, time-limited assignment in the tenant | — | A person (D-09, P-06) | FR-018, D-09 |
| G-06 | The environment's `deployingIdentity`, a **service principal**, never a person (PD-08, D-12) | Contributor, and Role Based Access Control Administrator limited by condition to assigning only Key Vault Secrets User, AcrPull, Reader and Log Analytics Reader | The environment's resource group only | Environment description | FR-026, AZ-13 |
| G-07 | Each served component identity (principal from `componentPrincipals`) | Key Vault Secrets User | The one mock key secret in the mock hub's vault | Mock hub description, run by the mock hub's deploying identity (the one cross-boundary grant) | FR-011, FR-026, D-10 |
| G-08 | Mock hub identity | Key Vault Secrets User, AcrPull | Its own vault and registry | Mock hub description | FR-011 |
| G-09 | The mock hub's `deployingIdentity`, a service principal | As G-06 | The mock hub's resource group only | Mock hub description | FR-026 |
| G-10 | Each `accessGroups.securityReaders` group (PD-11, D-16) | Log Analytics Reader | The environment's (or the mock hub's) own log store only, not the resource group | Environment and mock hub description | FR-016, FR-018 |

No grant is made to an individual person. No group or person receives a write role (TS-32). Key vaults
use Azure RBAC, not access policies; registries and workspaces have local authentication disabled.

**Why the conditioned role-assignment role is needed, and what its condition limits it to (PD-08):**
the description itself declares role assignments (G-01 to G-04, G-10). A deploying identity with
Contributor alone cannot create a role assignment, and Owner would let it assign any role. So it also
holds *Role Based Access Control Administrator* on its own resource group, with a condition that lets it
assign **only** these four built-in roles: Key Vault Secrets User, AcrPull, Reader and Log Analytics
Reader. It cannot assign Contributor, Owner or any write role to anyone, so it cannot raise its own or
anyone's rights beyond the list, and it holds nothing outside that one resource group (TS-34 tests the
scope and the condition). The grant is standing, to a service principal that no person signs in as; a
person reaches write access to the subscription only through just-in-time elevation (G-05, D-09).
Whether the value behind `deployingIdentity` is really a service principal is not visible to the check;
the person who supplies it confirms it at deploy time (quickstart section 4, step 2).

**Subscription-level step:** creating the resource group and grants G-06 and G-09 is a
subscription-scope deployment. A person runs it, through just-in-time elevation, for every
deployment in this feature's scope (D-03: no pipeline yet).

### Storage inventory (NFR-ARC-12, FR-019)

| Store | Holds | Business records? | Justification |
|---|---|---|---|
| Key vault (per environment, mock hub) | Certificate, Application Insights connection string, mock key | No | AZ-06; secrets only |
| Container registry | Container images | No | Artefacts, not records |
| Log Analytics workspace | Logs, metrics, traces, security events: record IDs only, no `general-personal` or `opinion` content. Retention from the profile (UST: 90 days, D-15) | No | AZ-17; DC handling table |
| Container app replicas | Request-scoped memory only | No | NFR-ARC-12 temporary data |

No database, cache, storage account or queue is described. Queued items awaiting retry (NFR-ARC-12)
are the background service feature's design.

### Proposed UST profile (FR-020, FR-021; written to `infra/profiles/ust-internal.proposed.profile.json`)

| Field | SIM-DEV | SIM-INT | SIM-DEMO | MOCK-HUB |
|---|---|---|---|---|
| `type` | Development | Test | UAT | (none) |
| `subscription` | `ref:sim-dev-subscription` | `ref:sim-int-subscription` | `ref:sim-demo-subscription` | `ref:mock-hub-subscription` |
| `primaryRegion` / `recoveryRegion` | `australiaeast` / `australiasoutheast` (P-03) | same | same | same |
| `networkPosture` | `service-restricted` | `service-restricted` | `service-restricted` | `service-restricted` |
| `addressSpace` | `10.40.0.0/22` | `10.40.4.0/22` | `10.40.8.0/22` | `10.40.12.0/22` |
| Component size, max replicas | 0.5 CPU / 1Gi, 2 | same | same | 0.5 CPU / 1Gi, 2 |
| Entry point | `Standard_v2`, max capacity 2 | same | same | — |
| Registry size | `Basic` | `Basic` | `Basic` | `Basic` |
| Log retention (days) | 90 (PD-05, D-15) | 90 | 90 | 90 |
| `workingHours` | Mon–Fri 07:00–19:00, `Australia/Sydney` | same | same | same (covers all three served environments, D-17) |
| `accessGroups.securityReaders` | `ref:sim-dev-security-readers` | `ref:sim-int-security-readers` | `ref:sim-demo-security-readers` | `ref:mock-hub-security-readers` |
| `recoveryResourceNames` | resource group, key vault and registry names, each different from every primary name | same | same | same |
| Budget amount, owner, cost centre | placeholders | placeholders | placeholders | placeholders |

`tenant` is `ref:ust-tenant`; every alert recipient, access group, deploying identity and entry point
host name is a named reference; resource names follow `<abbreviation>-srih-<environment>` (for
example `kv-srih-sim-dev`, `crsrihsimdev`). `mockHub.servedEnvironments` is SIM-DEV, SIM-INT and
SIM-DEMO. The 12 placeholders are the budget amount, owner and cost centre of each of the four
(SC-004). **Proposal, FO-04:** `service-restricted` is proposed because the *private* posture uses
the same resources plus private endpoints, private DNS zones and a Premium registry, so it cannot
cost less (`cost-model.md` section 3).

## Profile check design (FR-004, FR-005)

1. Read the file; refuse `profile-unreadable` if missing, over 256 KiB or not JSON.
2. Walk every string value: refuse `secret-value` and `identifier-shaped-value` (shapes in research
   R-10). These run first so that no later message can quote such a value.
3. Validate against the schema (`schema-subset.ts`): `field-unknown`, `field-missing`,
   `value-not-allowed`, and region fields as `region-not-australian` or `region-missing`.
4. Apply the cross-field rules in `rules.ts`, one function each: FR-006 (regions), FR-008 (kind rules),
   FR-009 (`resource-name-shared`, `environment-name-duplicate`, `served-environment-duplicate`),
   FR-010 (budget), FR-013 (`posture-not-private`), FR-015 (`working-hours-not-allowed`,
   `hub-hours-not-covering`), FR-016 (`log-store-mismatch`), FR-021 (`served-environment-unknown`),
   FR-025 (`literal-in-reference-field`), FR-027 (`environment-type-missing`). The schema also refuses a
   `schemaVersion` other than `1.0.0` (FR-004, D-21).
   The check works on the profile alone, with no sign-in, so *accepted* means "valid against the
   rules", not "deployable". Whether a service is offered in the chosen region, and subscription
   quota, are seen only by the preview a person runs before deploying (quickstart section 4, step 4;
   sandbox check S-01).
5. Collect placeholders. Result: any reason → `refused`, placeholders listed too; else placeholders →
   `not-ready-to-deploy`; else `accepted` (data model section 3).

## Integration decisions

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence diagram |
|---|---|---|---|---|---|---|---|---|
| None added | — | — | — | No touchpoint: the feature exchanges nothing with any backend | — | — | — | — |
| Hub security events (hosting only) | SYS-011 (reference) | CON-13 | BFF + connector, built by F-008 | Delivered by F-008 | Per F-008 | Per F-008 | Per F-008 | Destination only: `docs/architecture/architecture.md` 8.2 (log store); sending flow is F-008's |
| Mock hub hosts all mocks | CON-01 to CON-26 mocks | — | Not an integration: hosting of the F-002 package | — | Yes (F-002 package) | None | F-002 `mock-control.openapi.yaml` | `docs/architecture/architecture.md` 8.4, flow F-4 |

### Direct calls (NFR-INT-06)

None. The web app makes no new call.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Container apps (web app, BFF, background service) | Radar: Azure hosting for services (ADR-001) | Per the components' own features | Profile `primaryRegion` (UST proposal `australiaeast`) | Yes |
| Mock hub container app | Radar: mock services (simulation only) | Synthetic only | Profile `mockHub.primaryRegion` | Yes |
| Application Gateway, public IP | ADR-002 | Request traffic in transit | Profile `primaryRegion` | Yes |
| Key vaults | Radar: Azure Key Vault | `security` | Profile region or `resourceRegions.keyVault` | Yes |
| Container registries | ADR-001 consequence | Artefacts | Profile region or `resourceRegions.containerRegistry` | Yes |
| Log Analytics, Application Insights | Radar: Azure Monitor | `security` | Profile region or `resourceRegions.logStore` | Yes |
| Private DNS zones | Platform | DNS records only, no hub data | `global` (metadata) | Yes, as an accepted exception (PD-02, D-14, FR-006) |
| Azure Monitor ingestion endpoint | Radar: Azure Monitor | `security` (record IDs only) | Public endpoint, Entra ID sign-in; the workspace itself is in the profile's region | Workspace in Australia; endpoint accepted (PD-03, D-14, FR-013) |
| Profile check and describe step | Repository tools | Configuration (`general`) | Developer workstation or CI runner | Not a hub data processor |

## Access design

No record surface is added, so role, scope, sensitivity and column security are not applied by this
feature. People's access to the hosting is in "Identity and access": read-only groups from the
profile; write access only through just-in-time elevation that a person sets up in the tenant (D-09).
See `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top threats and controls:

| ID | Threat | Control | Test |
|---|---|---|---|
| T-01 | A profile names a region outside Australia | Schema enum and per-resource rule; `check_residency.py`; allowed-locations policy set by a person | TS-01, TS-02; S-01 |
| T-03 | A real identifier or secret is committed in a profile | Named references; shape refusal without echo; Gitleaks | TS-09, TS-14, TS-15 |
| T-05 | The mock hub is reachable from the internet or ships to a client | No public IP, public network access disabled, private endpoints only; client profile refused; no hub in client description | TS-05, TS-22, TS-33; S-04 |
| T-06 | A deploying identity reaches another environment | Grants scoped to its own resource group; one cross-boundary grant (G-07) | TS-34, TS-35 |
| T-08 | Standing write access for a group or person | No write role assigned to any group or person; `securityReaders` get read on the log store only | TS-32 |
| T-16 | A deploying identity (a service principal with a conditioned role-assignment right) is misused to raise rights, or is a person | The condition limits it to four read and pull roles on its own resource group; `deployingIdentityKind` is always `ServicePrincipal`; a person confirms the value at deploy time (PD-08) | TS-34, TS-47 |

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| PF-01 (Proposal): check under 5 s for a 256 KiB profile | Single pass, no network | TS-19 |
| FR-022 / SIM-MCK-14: local start ready within five minutes, with no profile or tenant | No local start code changed; nothing in `scripts/start-local.ts` reads a profile | TS-23 (runs the existing local start test with no `environments/` folder) |
| NFR-AVL-04 / NFR-AVL-12: redeploy into the recovery region | Region is a parameter; same template | TS-31 (describe with the recovery region swapped in gives the same template); S-08 by a person; evidence at F-036 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Mock hub down (UST only) | Local start (SIM-LOCAL) and every simulation environment's own components | Per F-002's connector outcomes (`unavailable`) |
| Primary Australian region down | A person redeploys into the recovery region from the same code and profile | Per F-010 (P-05) |

## Cost, run and support impact

- **Cost model (D13) summary:** `cost-model.md`. 8 priced cost lines, all *run* class except build
  effort; quantities per environment and mock hub stated. **No price is invented (cost standard).
  G3 is decided on quantities** (decision PD-01, 2026-12-01). **The cost owner supplies the unit prices
  from the Azure price list for the chosen region (CQ-01) before the deployment feature reaches its plan
  gate, and nothing is deployed before then.** Zero lines are stated as zero with the reason. Both
  postures are shown: *private* = *service-restricted* + private endpoints + private DNS zones + Premium
  registry (counts by kind: "Private DNS zones and private endpoints, by kind").
- **New licence types:** none. Register lines LIC-007 (environments) and LIC-008 (mock hub) already
  exist; the plan proposes quantities for them (G3 pack, register change for a person).
- **Proposed build-or-run class per line:** build for the implementation effort and for LIC-008 as the
  register records it; run for every Azure usage line. Finance confirms (FO-05).
- **Cost owner:** the product owner for every line (spec Actors table; F-002 cost model).
- **Support model and monitoring:** each environment's workspace and Application Insights; budget
  alerts (70% forecast, 90% actual, AUD) to the profile's recipients; health probes on each component.
  Operated by the UST platform owner for the pilot, who also renews the entry point certificate (PD-10).
- **Rollback approach:** code: revert the merge commit; nothing was deployed by an agent, so there is
  no cloud state to undo for this feature's own work. After a person deploys: the person deletes the
  environment's resource group (and the mock hub's); key vaults stay soft-deleted for their retention
  period because purge protection is on, so a redeploy into the same name within that period needs the
  vault recovered, not recreated. No business record exists in any of these resources.

## Decisions and waivers

The product owner holds the tech lead, architect, security lead, compliance owner and cost owner roles
under WVR-001 and decided every row below marked *Decided* in `review/plan-feedback-1.md` on 2026-12-01.
An ADR stays *Proposed* until the G3 approval record accepts it.

| ID | Summary | Owner | Date | Status |
|---|---|---|---|---|
| ADR-001 | Azure Container Apps for all four components (N19) | Architect | G3 | Proposed |
| ADR-002 | One regional Application Gateway v2 per environment as the entry point; Front Door refused | Architect | G3 | Proposed |
| ADR-003 | Thin templates fed by one parameters file from the describe step | Architect | G3 | Proposed |
| ADR-004 | JSON Schema subset validator in the repository; no new package | Architect and tech lead | G3 | Proposed |
| ADR-005 | Bicep CLI as a development tool, pinned version, offline use only | Tech lead | G3 | Proposed |
| ADR-006 | Mock hub reached only through private endpoints approved by the hub | Architect and security lead | G3 | Proposed |
| PD-01 | No unit price is invented. G3 is decided on quantities. The cost owner supplies unit prices (CQ-01) before the deployment feature reaches its plan gate, and nothing is deployed before then (CHK040) | Cost owner | 2026-12-01 | Decided; the prices are an open follow-up (FUP-02) |
| PD-02 | Private DNS zones with location `global` are accepted: they hold names only (CHK033, option A). Recorded in FR-006 | Compliance owner | 2026-12-01 | Decided |
| PD-03 | Azure Monitor ingestion over its public endpoint with Entra ID sign-in is accepted in both postures. Recorded in FR-013 | Security lead, compliance owner | 2026-12-01 | Decided |
| PD-04 | Posture `service-restricted` for the UST environments and mock hub | Product owner (as security lead and cost owner) | 2026-12-01 | Decided (accepted) |
| PD-05 | Log retention 90 days in the UST profile; no default in a client profile (CHK002). Recorded in FR-016 | Security lead | 2026-12-01 | Decided |
| PD-06 | Bicep CLI pin `0.37.4`, as proposed | Tech lead | 2026-12-01 | Decided (accepted as proposed) |
| PD-07 | The security scan is gitleaks with the repository's `.gitleaks.toml`; the version is pinned at install and recorded at G5 | Tech lead | 2026-12-01 | Decided |
| PD-08 | A deploying identity is a service principal, never a person; no group or person has standing write access. Why the conditioned role-assignment role is needed and what its condition limits it to: "Identity and access" (CHK027, option A). In threat model T-16 and FR-018, FR-026 | Security lead | 2026-12-01 | Decided |
| PD-09 | The five tags are required on every resource that can carry a tag; the exempt types are listed in "Tag check"; TS-36 tests that list (CHK028, option A). Note to the standard's owner for AZ-15 and FO-12: FUP-01 | Architect, cost owner | 2026-12-01 | Decided |
| PD-10 | Entry point certificate: two passes, the flow is in "Entry point certificate flow"; the renewal owner is the UST platform owner (CHK001, option A) | Architect | 2026-12-01 | Decided |
| PD-11 | Reading security events: a separate `securityReaders` group per environment and for the hub, read on the log store only (G-10) (CHK003, option B) | Security lead | 2026-12-01 | Decided |
| PD-12 | Recovery: assumes the primary's resources are gone; a person re-supplies secrets and the certificate; the profile names the recovery-region resource group, key vault and registry (CHK010, options A and B) | Architect | 2026-12-01 | Decided |
| CHK-A | Other checklist answers, applied: CHK004 (A and B), CHK006 (C, against N16), CHK007 (A), CHK008 (B), CHK013 (A), CHK014 (B), CHK016 (A), CHK020 (A), CHK021 and CHK041 (B), CHK024 (B), CHK030 (A), CHK034 (A), CHK038 (A), CHK039 (B), CHK044 (A), CHK046 (A), CHK047, CHK048 (A). Each is recorded in the spec as D-12 to D-24 and in `checklists/whole-feature.md` | Product owner | 2026-12-01 | Decided |
| CHK-B | CHK037: the approval tooling or a person fills the spec's status lines; no action by the agent | Approval tooling or a person | At re-approval | Open (FUP-03) |
| P-01 to P-07, A-02, A-03 | Carried from the spec with their owners (P-04 decided; P-07 is the replanning list) | As in the spec | As in the spec | As in the spec |
| WVR-001 | Single approver | Product owner | In force until 2027-03-31 | In force |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Profile schema | FR-004 | None: required |
| Schema subset validator (one file) | FR-004, FR-005 | Ajv: adds a package (ADR-004) |
| Cross-field rule functions | FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027 | Encode in schema conditionals: harder to read and gives poorer messages |
| Describe step and parameters file | FR-001, FR-002; Story 2 scenario 1 offline test | Per-environment `.bicepparam` files: puts environment values in the repository |
| Two entry templates (`environment.bicep`, `mock-hub.bicep`) | FR-001, FR-008, FR-021 | One template with a switch: mixes a simulation component into the client code path (AZ-14) |
| 13 modules | One per resource kind, reused by both entry templates | Fewer, larger files: harder for the pair to review |
| Default-domain private DNS zone per environment | FR-012 (the entry point must resolve its internal backends, research R-14) | IP-based backend with a host override: the IP exists only after the environment is deployed and the backend certificate name would not match |
| `securityReaders` group, `recoveryResourceNames`, `importedCertificates`, three new check rules | FR-016 (D-16); FR-017 (D-20); FR-012 (PD-10); FR-009 and FR-015 (D-17, D-18) | Leave to the tenant set-up, to the deployment feature, or add no check: each was a reviewer decision (feedback 1) |
| Application Gateway | FR-012 | Container app external ingress: needs one component to proxy the other (ADR-002) |
| Private endpoints for the hub link | FR-021, D-01, FR-026 | Peering: needs a second cross-boundary right (ADR-006) |
| Separate `test:infra` suite | FR-022 (developers without the Bicep CLI keep a working `npm run test`) | Fail `npm run test` without the CLI |

## Requirement-to-design map

| FR / NFR / SC | Plan section / component | Verification (D07 test or D05 row) |
|---|---|---|
| FR-001 | Hosting design; `environment.bicep`, `mock-hub.bicep`; describe step | TS-20, TS-21 |
| FR-002, SC-003 | Thin templates (ADR-003) | TS-24 (template search) |
| FR-003 | Data model 1.1, 1.2; schema | TS-08, TS-10 |
| FR-004 | Schema; `schema-subset.ts`; `schemaVersion` rule (D-21) | TS-08, TS-18, TS-46 |
| FR-005 | Profile check design (rule list now FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027) | TS-16, TS-17 |
| FR-006, SC-001 | Schema region enum; `rules.ts` regions | TS-01, TS-02, TS-03 |
| FR-007 | `value-shapes.ts` (research R-10, normative) | TS-04 |
| FR-008, SC-006 | `rules.ts` kind rules | TS-05, TS-06, TS-07 |
| FR-009 | `rules.ts` `resource-name-shared`, `environment-name-duplicate`, `served-environment-duplicate`; per-environment resource group | TS-11, TS-25, TS-46 |
| FR-010 | Schema budget; `rules.ts` budget | TS-12 |
| FR-011 | Identity and access G-01 to G-03, G-07, G-08; key vault secret references | TS-26, TS-27 |
| FR-012, SC-005 | `entry-point.bicep`; RT-01, RT-03; "Entry point certificate flow"; "Private DNS zones and private endpoints, by kind" | TS-28, TS-29, TS-44; S-02, S-03, S-04 |
| FR-013 | Network routes; `rules.ts` posture; RT-07 public in both postures (D-14) | TS-13, TS-30; S-04 |
| FR-014, SC-005 | Tags parameter on every resource that can carry a tag; "Tag check" with the exempt types | TS-36 |
| FR-015, SC-005 | `budget.bicep` (AUD, 70% forecast, 90% actual); cron scale rule; `rules.ts` `hub-hours-not-covering`, `working-hours-not-allowed` | TS-37, TS-38, TS-45; S-06, S-07 |
| FR-016 | `log-store.bicep` (retention from the profile); diagnostic settings; `log-store-mismatch`; G-10 `securityReaders`; the hosting gives the hub's components the workspace only (D-23) | TS-32, TS-39, TS-43 |
| FR-017 | Probes; recovery region and recovery names (`--recovery`) | TS-31, TS-40; S-08 |
| FR-018 | Identity and access G-04, G-05, G-10; deploying identity is a service principal (PD-08) | TS-32, TS-47 |
| FR-019 | Storage inventory | TS-41 (no storage, database or AI resource type in template) |
| FR-020, SC-004 | Proposed UST profile | TS-17 |
| FR-021 | Mock hub design; RT-10 to RT-12 | TS-33; S-05 |
| FR-022 | Performance and reliability | TS-23 |
| FR-023, SC-007 | Commands contract (no sign-in); human steps in quickstart (preview before every deploy; no drift detection, D-03) | TS-42 (no `az` or network call in scripts); G5 pack record |
| FR-024 | `cost-model.md` | Review at G3 (cost owner) |
| FR-025, SC-008 | `value-shapes.ts` (research R-10, normative); reference fields | TS-09, TS-14, TS-15 |
| FR-026 | G-06, G-07, G-09; service principal (PD-08); `componentPrincipals` from the references file | TS-34, TS-35, TS-47 |
| FR-027, SC-006 | `rules.ts` `environment-type-missing` | TS-07 |
| SC-002 | Describe from a UST and a client fixture | TS-21 |
| NFR-ARC-02, NFR-ARC-10, NFR-SEC-N01, NFR-SEC-N02, NFR-LIC-04, NFR-AVL-12 | As the FRs that carry them | `nfr-verification-plan.md` |

## Commands

| Task | Command |
|---|---|
| Build | `npm run build` (existing) |
| Lint | `npm run lint` (existing; covers `scripts/` and `tests/`) |
| Type check | `npm run type-check` (existing) |
| Test (no Bicep CLI) | `npm run test` |
| Test infrastructure (Bicep CLI) | `npm run test:infra` = `bicep lint` on each entry template, then `vitest run --dir tests/infra` |
| Security scan | `python3 governance/scripts/check_residency.py`; `gitleaks` with the repository's `.gitleaks.toml` (PD-07, decided 2026-12-01): `gitleaks detect --source . --config .gitleaks.toml --no-banner`. The version is pinned when it is installed and recorded in the G5 pack, so G4 tasks may ask the implementer to run it |
| Check a profile | `npm run check:profile -- infra/profiles/ust-internal.proposed.profile.json` |
| Describe | `npm run hosting:describe -- --profile … --target SIM-DEV --references … --artefacts … [--recovery]` |

## Complexity Tracking

No constitution exception. Nothing in "Simplicity check" lacks a requirement.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1 (D-12 to D-24), 2026-12-01 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/review/plan-feedback-1.md` | G3 feedback 1, 2026-12-01 | Not hashed (a person's note) |
| `specs/011-azure-hosting-as-code/reviews/plan-review.md` | Independent review, pass 1 | Not hashed (review record) |
| `governance/approvals/011-azure-hosting-as-code/G2.yaml` | 2026-12-01 | Not hashed (approval record) |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/agentic/agent-authority-matrix.md` | 2.7.0 | `66d11203c91d` |
| `governance/scripts/check_residency.py` | Unversioned | `fa376728b677` |
| `specs/001-repository-skeleton-and-delivery/plan.md` | F-001 plan | `d529b20de018` |
| `specs/002-connector-framework-and-mock/spec.md` | F-002 approved spec | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 approved plan | `03b84aa6cf4f` |
| `docs/architecture/architecture.md` | Before this change | `967b5bfe5500` |
| `prompts/plan-context.md` | Repository | `11be95e967fb` |
| `package.json` | Repository | `ba49df9f2c24` |

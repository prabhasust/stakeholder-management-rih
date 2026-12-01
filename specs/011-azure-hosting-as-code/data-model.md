# Data model: Azure Hosting as Code (F-011)

**Stage:** plan (Phase 1) | **Spec:** [spec.md](./spec.md) | **Contracts:** [contracts/](./contracts/)

This feature holds no hub records. Its entities are configuration: the environment profile, the
deploy-time references file, the profile check result and the hosting description. The spelling of
every field, state and code below is the one used in `plan.md` and in the contracts.

Labels: **Source** (spec ID), **Proposal** (a design choice for G3).

## 1. Environment profile

The setting that says where the product runs (**Source:** Key Entities; FR-003). One JSON file.
Contract: [`contracts/environment-profile.schema.json`](./contracts/environment-profile.schema.json).

| Field | Required | Meaning | Allowed values | Source |
|---|---|---|---|---|
| `schemaVersion` | Yes | Version of the schema the profile follows. Only `1.0.0` is accepted; any schema change bumps it, the check refuses any other version, and the change request lists the edits each placed profile needs | `1.0.0` | FR-004, D-21 |
| `status` | Yes | Whether a person has placed it | `proposed`, `placed` | FR-020 |
| `profileName` | Yes | Short name of the profile | `^[a-z][a-z0-9-]{2,39}$` | Proposal |
| `kind` | Yes | Who the environment belongs to | `ust-internal`, `client` | FR-003 |
| `tenant` | Yes | The Entra ID tenant | Named reference | FR-003, FR-025 |
| `dataStatement` | Yes | The declaration required for the kind | `synthetic-only` (kind `ust-internal`); `client-tenant-subscriptions` (kind `client`) | FR-003, FR-008 |
| `environments` | Yes | The environments | 1 to 8 items (Proposal) | FR-003, FR-004 |
| `mockHub` | No | The one mock hub | Only when `kind` is `ust-internal` | FR-003, FR-008, D-06 |

### 1.1 Environment (one item of `environments`)

| Field | Required | Meaning | Allowed values | Source |
|---|---|---|---|---|
| `name` | Yes | Environment name, used in tags and messages | `^[A-Z][A-Z0-9-]{1,15}$` | FR-003 |
| `type` | Yes | Environment type; rules depend on it, never on `name` | `Development`, `Test`, `UAT`, `Production` | FR-003, D-07 |
| `subscription` | Yes | The environment's own subscription | Named reference | FR-003, FR-025 |
| `primaryRegion` | Yes | Where every resource is created | `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2` | FR-006 |
| `recoveryRegion` | Yes | Where it is redeployed after an outage | Same four values; may equal `primaryRegion` (A-03) | FR-006, FR-017 |
| `resourceRegions` | No | A region for one resource, keyed by the `resourceNames` key | Same four values | FR-006 |
| `networkPosture` | Yes | Network posture | `private`, `service-restricted` | FR-003, FR-013, D-05 |
| `addressSpace` | Yes | Address range of the environment's virtual network | IPv4 CIDR, prefix `/16` to `/22` (Proposal) | FR-001 (an environment value) |
| `resourceNames` | Yes | The name of each resource (1.4) | Per-resource pattern in the schema | FR-003, FR-009 |
| `recoveryResourceNames` | Yes | `resourceGroup`, `keyVault` and `containerRegistry` names to use in the recovery region (1.4) | Same patterns as in `resourceNames`; each differs from every other name in the profile | FR-017, FR-009, D-20 |
| `resourceSizes` | Yes | The size of each sized resource (1.5) | Per-size list in the schema | FR-003 |
| `entryPoint` | Yes | `hostName` (named reference) and `certificateName` (name of the certificate in the environment's key vault) | `certificateName`: `^[a-z][a-z0-9-]{2,62}$` | FR-012; research R-02 |
| `budget` | Yes | `monthlyAmount` (whole number 1 to 1,000,000, or a placeholder) and `alertRecipients` (1 to 5 named references) | — | FR-010, FR-015 |
| `tags` | Yes | `owner`, `environment`, `costCentre` values | `owner`, `costCentre`: role, team or cost-centre text, or a placeholder; `environment`: equal to `name` (the mock hub's: equal to its `name`), otherwise `value-not-allowed` | FR-014, P-02 |
| `accessGroups` | Yes | `readers` (1 to 5 named references, given *Reader* on the resource group), `securityReaders` (1 to 5 named references, given *Log Analytics Reader* on this environment's log store only, D-16) and `elevation` (0 to 5 named references, given **nothing** by the hosting; a person makes their eligible assignment, D-09). No group is a UST support group; the person who supplies the values confirms it (D-22) | — | FR-018, D-02, D-09, D-16, D-22 |
| `securityEventDestination` | Yes | Where security events go | Kind `ust-internal`: equal to `resourceNames.logStore`; kind `client`: named reference | FR-016, FR-025, D-08, D-11 |
| `deployingIdentity` | Yes | The identity that deploys this environment only | Named reference | FR-026, D-03 |
| `workingHours` | Yes unless `type` is `Production`; refused when `type` is `Production` | `days` (1 to 7 of `Mon`…`Sun`), `start` and `end` (`HH:MM`, 24-hour, `start` before `end`), `timeZone` | `timeZone`: `Australia/Sydney`, `Australia/Melbourne`, `Australia/Brisbane`, `Australia/Adelaide`, `Australia/Darwin`, `Australia/Perth`, `Australia/Hobart` (Proposal) | FR-003, FR-015 |

### 1.2 Mock hub (`mockHub`)

Same rules as an environment wherever a rule applies (Key Entities). Fields: `name`, `subscription`,
`primaryRegion`, `recoveryRegion`, `resourceRegions`, `networkPosture`, `addressSpace`,
`resourceNames` (1.4, mock hub set), `recoveryResourceNames`, `resourceSizes` (1.5, mock hub set), `budget`, `tags`,
`accessGroups`, `securityEventDestination` (equal to its `resourceNames.logStore`),
`deployingIdentity`, `workingHours` (required), and two of its own:

| Field | Required | Meaning | Allowed values | Source |
|---|---|---|---|---|
| `mockKeyName` | Yes | Name of the mock key in the mock hub's key vault | `^[a-z][a-z0-9-]{2,62}$` | FR-011, SIM-MCK-04 |
| `servedEnvironments` | Yes | Environments whose components may reach the hub and read the mock key | Names of environments in the same profile, 1 to 8, each at most once (`served-environment-duplicate`) | FR-021, FR-009, D-01, D-10, D-18 |

There is no `type` on the mock hub: it is a simulation component, never *Production*.

**Hub hours cover served environments (D-17).** The hub's `workingHours` cover an environment's when
all of these hold: the hub's `timeZone` equals the environment's; every day in the environment's
`days` is in the hub's `days`; the hub's `start` is not later than the environment's `start`; the hub's
`end` is not earlier than the environment's `end`. Otherwise `hub-hours-not-covering`. A served
environment with no working hours (type *Production*) cannot be in a *UST internal* profile, so the
case does not arise.

### 1.3 Named reference and placeholder

| Term | Form | Meaning | Source |
|---|---|---|---|
| Named reference | `ref:` + `^[a-z][a-z0-9-]{2,62}$`, e.g. `ref:sim-dev-subscription` | Stands for a real identifier; the value is supplied at deploy time from a store outside the repository | D-04, FR-025 |
| Placeholder | `<supply: ` + `[a-z0-9 ,.()-]{1,80}` + `>`, e.g. `<supply: monthly budget amount in aud>` | A value a person must still fill; never accepted as a value | FR-005, FR-020 |

Fields that **must** be a named reference: `tenant`, every `subscription`, every `accessGroups`
item (`readers`, `securityReaders`, `elevation`), every `budget.alertRecipients` item, every `deployingIdentity`, every `entryPoint.hostName`,
and, for kind `client`, every `securityEventDestination`. Fields that **may** be a placeholder:
`budget.monthlyAmount`, `tags.owner`, `tags.costCentre`. Every other field takes a real (non-secret,
non-identifier) value.

### 1.4 Resource names

Environment set (`resourceNames` keys): `resourceGroup`, `virtualNetwork`, `containerAppsEnvironment`,
`webApp`, `bff`, `backgroundService`, `webAppIdentity`, `bffIdentity`, `backgroundServiceIdentity`,
`entryPoint`, `entryPointIdentity`, `entryPointPublicIp`, `keyVault`, `containerRegistry`, `logStore`,
`applicationInsights`.

Mock hub set: `resourceGroup`, `virtualNetwork`, `containerAppsEnvironment`, `mockHub`,
`mockHubIdentity`, `keyVault`, `containerRegistry`, `logStore`.

Recovery set (`recoveryResourceNames`, environment and mock hub): `resourceGroup`, `keyVault`,
`containerRegistry`. These are the names that cannot be reused when the primary's resources still
exist or are soft-deleted: a resource group name is tied to one location in its subscription, and a
key vault and a container registry name are unique across Azure (D-20).

Each key has the Azure naming pattern for its type in the schema (for example key vault
`^[a-z][a-z0-9-]{1,22}[a-z0-9]$`, container registry `^[a-z0-9]{5,50}$`). No two names among all
`resourceNames` and `recoveryResourceNames` values in the whole profile may be equal (FR-009): a name
used twice, by two environments, by an environment and the mock hub, or by a primary name and a
recovery name, is refused as `resource-name-shared`, naming both fields.

### 1.5 Resource sizes

| Key | Applies to | Allowed values (Proposal) |
|---|---|---|
| `component` | each container app (`webApp`, `bff`, `backgroundService`, `mockHub`) | `{cpu, memory}` pair from: 0.25/0.5Gi, 0.5/1Gi, 0.75/1.5Gi, 1/2Gi, 1.25/2.5Gi, 1.5/3Gi, 1.75/3.5Gi, 2/4Gi |
| `maxReplicas` | each container app | 1 to 10 |
| `entryPointTier` | environment only | `Standard_v2`, `WAF_v2` |
| `entryPointMaxCapacity` | environment only | 2 to 10 |
| `containerRegistry` | environment and mock hub | `Basic`, `Standard`, `Premium`; `Premium` required when `networkPosture` is `private` (a private endpoint is offered only on Premium, R-06) |
| `logStoreRetentionDays` | environment and mock hub | 30 to 730, required, no schema default. The proposed UST profile sets 90 (D-15); a client profile states its own |

## 2. Deploy-time references file

Kept by a person outside the repository; never committed (D-04). Contract:
[`contracts/deploy-time-references.schema.json`](./contracts/deploy-time-references.schema.json).

| Field | Meaning |
|---|---|
| `values` | Map from each reference name (without `ref:`) to its value: a tenant or subscription identifier, a group object identifier, a role mailbox address, a host name, or a principal identifier |
| `componentPrincipals` | Map from each component identity resource name (from a served environment's `resourceNames`) to its principal identifier. Used only to describe the mock hub (D-10; G2 approval note). A missing entry is printed as `GRANT PENDING`, not refused (two-pass hub, `contracts/commands.md`) |
| `mockHubConnections` | Map from each served environment name to the names of its pending private endpoint connections on the hub's Container Apps environment and key vault. Used only to describe the mock hub (ADR-006). A missing entry is printed as `APPROVAL PENDING` |
| `mockHubLink` | The hub's Container Apps environment and key vault resource identifiers. Used only to describe an environment of a *UST internal* profile |
| `importedCertificates` | The names of environments whose entry point certificate a person has imported into the environment's key vault. An environment not listed is described without its entry point (certificate flow, plan PD-10) and the describe step prints `CERTIFICATE PENDING: <environment name>` |

## 3. Profile check result

Contract: [`contracts/profile-check-result.schema.json`](./contracts/profile-check-result.schema.json).

| Field | Meaning |
|---|---|
| `result` | `accepted`, `not-ready-to-deploy` or `refused` (FR-005) |
| `profile` | The file name checked (no folder path) |
| `reasons` | Empty unless `refused`. Each: `code`, `field` (JSON pointer), `message`, and `value` only for codes that may print one (below) |
| `placeholders` | Every placeholder field, as `field` and `text`, listed whether the result is `not-ready-to-deploy` or `refused` (FR-005) |

**Result rule:** any reason → `refused` (with placeholders also listed); else any placeholder →
`not-ready-to-deploy`; else `accepted`.

**Reason codes** (one spelling everywhere):

| Code | Rule | Prints value? | Source |
|---|---|---|---|
| `profile-unreadable` | File missing, not JSON, or larger than 256 KiB (Proposal) | No | FR-005 |
| `field-unknown` | A field the schema does not define | No | FR-004 |
| `field-missing` | A required field is missing | No | FR-004, FR-003 |
| `value-not-allowed` | A value outside the schema's allowed values or pattern | No | FR-004 |
| `region-not-australian` | A region field holds a value other than the four codes | Yes, if it is 1 to 40 letters, digits or spaces and not secret- or identifier-shaped | FR-006 |
| `region-missing` | No primary or recovery region | No | FR-006 |
| `secret-value` | A password, client secret, access key or connection string shape | **Never** | FR-007 |
| `simulation-in-client-profile` | Kind `client` with `mockHub` | No | FR-008, D-06 |
| `synthetic-statement-missing` | Kind `ust-internal` without `dataStatement: synthetic-only` | No | FR-008 |
| `client-statement-missing` | Kind `client` without `dataStatement: client-tenant-subscriptions` | No | FR-003 |
| `production-in-ust-internal` | Kind `ust-internal` with an environment of type `Production` | No | FR-008, D-07 |
| `resource-name-shared` | Two environments, or an environment and the mock hub, use the same resource name; names both | No | FR-009 |
| `budget-missing` | No `budget.monthlyAmount` | No | FR-010 |
| `alert-recipient-missing` | No `budget.alertRecipients` | No | FR-010 |
| `posture-not-private` | Kind `client` with an environment not `private` | No | FR-013, D-05 |
| `environment-type-missing` | Kind `client` without each of the four types; names each missing type | No | FR-027 |
| `literal-in-reference-field` | A field that must be a named reference holds anything else | **Never** | FR-025, D-04, D-11 |
| `identifier-shaped-value` | Any value shaped like a mailbox, a mail domain or a tenant or subscription identifier | **Never** | FR-025, D-11 |
| `log-store-mismatch` | Kind `ust-internal` where `securityEventDestination` is not that environment's or the hub's own `logStore` | No | FR-016, D-08 |
| `served-environment-unknown` | `servedEnvironments` names an environment not in the profile | No | FR-021 |
| `working-hours-not-allowed` | `workingHours` present on type `Production`, or missing on any other type or the mock hub | No | FR-003, FR-015 |
| `environment-name-duplicate` | Two environments have the same `name`, or an environment has the mock hub's `name`; `field` and `otherField` name both | No | FR-009, D-18 |
| `served-environment-duplicate` | `servedEnvironments` lists one environment more than once; `field` and `otherField` name both entries | No | FR-009, D-18 |
| `hub-hours-not-covering` | The mock hub's `workingHours` do not cover those of a served environment (section 1.2); `field` is the hub's `workingHours`, `otherField` the served environment's | No | FR-015, D-17 |

The rule checks run in this order so that a secret or identifier is caught before any message could
quote it: `profile-unreadable` → `secret-value` and `identifier-shaped-value` → schema codes →
cross-field rules. All reasons are collected; the check does not stop at the first.

## 4. Hosting description

What the infrastructure code produces for one environment (or the mock hub) from one profile
(**Source:** Key Entities; AZ-11). Not stored in the repository.

| Part | Produced by | Holds |
|---|---|---|
| `template.json` | `bicep build infra/environment.bicep` or `infra/mock-hub.bicep` | Resource structure only; no environment value (FR-002). In recovery mode (`--recovery`), the same template |
| `parameters.json` | `scripts/hosting/describe-hosting.ts` | Every environment value, copied from the profile and the references file, plus the artefact (image) references supplied at deploy time |

**Parameters** (one spelling in Bicep and TypeScript): `environment` (the profile's environment item
with references resolved), `profileKind`, `tenantId`, `subscriptionId`, `tags` (the five tags),
`recovery` (true when described with `--recovery`: the recovery region replaces the primary region and
`recoveryResourceNames` replace the resource group, key vault and registry names), `entryPointEnabled`
(true only when the environment is in `importedCertificates`), `deployingIdentityKind` (always
`ServicePrincipal`, D-12), `artefacts` (`webApp`, `bff`, `backgroundService` image references), `mockHubLink` (environment only;
the mock hub's environment and key vault resource identifiers, present only for kind `ust-internal`),
and, for the mock hub, `mockHub`, `componentPrincipals` and `mockHubConnections` (only the entries
supplied so far).

**Tags** on every resource that can carry a tag (the exempt types are listed in plan, "Tag check", D-13): `owner`, `environment`, `cost-centre`, `feature` (`F-011`),
`core-or-client` (`core` for kind `ust-internal`, `client` for kind `client`) (FR-014, AZ-15).

## 5. State

`status` is a label for people and does not change the check result: the result rule in section 3
looks only at reasons and placeholders. A `proposed` profile with no placeholders is *accepted*, and a
`placed` profile that still holds a placeholder is *not-ready-to-deploy*.

No entity in this feature has a lifecycle the code manages. The profile moves from `proposed` to
`placed` only by a person editing it under `environments/` (FR-023). The check result is computed
fresh on each run and never stored.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/research.md` | This plan | Not hashed (same change) |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |

# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. It creates no product business record, external integration, cloud resource or shared mock host.

**Proposal (F-011, plan stage):** F-011 adds the description of the Azure hosting as code: per environment, one published entry point, the web app, the backend-for-frontend and the background service in Container Apps, a key vault, a registry and a log store; for the UST internal profile, the shared mock hub. Where the product runs is an environment profile; a person deploys. See section 7.

## 2. Repository layout

**Proposal:** The repository uses the following work areas:

```text
apps/web/
services/bff/
services/background/
connectors/
mocks/
contracts/
infra/
data/
tests/
```

This layout separates future browser, backend, connector, mock, contract, infrastructure and test concerns. Source: F-001 plan, approved baseline `SIM` section 10.1 and repository standards layout.

## 3. Processing locations

| Container or area | Processing location | Status |
|---|---|---|
| `apps/web` | Developer workstation | Placeholder |
| `services/bff` | Developer workstation | Placeholder |
| `services/background` | Developer workstation | Placeholder |
| `connectors` | N/A | Placeholder, not running |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `tests` | Developer workstation or CI runner | Test code |

**Proposal:** No component is deployed and no Azure region is used by F-001 to F-003. From F-011, the same components can be deployed by a person to Azure in the region the environment profile names, one of `australiaeast`, `australiasoutheast`, `australiacentral` or `australiacentral2` (section 7.3).

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. No real connector or live integration is included.

**F-002 containers**

```text
+------------------------+       loopback       +---------------------------+
| Connector framework    | --------------------> | Mock suite                |
| connectors/shared      | <-------------------- | mocks/shared              |
+------------------------+                      +-------------+-------------+
                                                           |
                                                           | isolated
                                                           v
                                                +----------------------+
                                                | Run state and logs   |
                                                | in memory only       |
                                                +----------------------+
                                                           ^
                                                           |
+------------------------+       loopback       +-------------+-------------+
| Mock-control caller    | --------------------> | Mock-control API         |
| test runner / developer| <-------------------- | OpenAPI 3.1 contract     |
+------------------------+                      +---------------------------+
```

**Mock-control trust boundary**

The mock-control API is a test-only loopback boundary. It accepts only run-bound mock persona credentials, applies run ownership and persona scope, validates every input, and returns payload-free status. No browser code, product build, real credential or outbound network route crosses this boundary.

**Data flows**

1. A connector call carries operation, caller reference, request identifier and allowed data classes to `connectors/shared`.
2. In simulated mode, the caller reaches `mocks/shared` on loopback through the approved mock-control contract.
3. The mock loads a synthetic seed, creates isolated run state and returns payload-free outcome metadata or synthetic mock data.
4. The mock-control API changes only the selected run: reset, fault, status or end.
5. The mock request log receives field names, classifications and outcomes only. Payload values and credentials are excluded.
6. Reverting F-002 removes these containers and flows; no business record or infrastructure state is migrated.

**Text sequence: normal mock run**

```text
Test runner -> Mock-control API: create run (personaId, seedName)
Mock-control API -> Run manager: authenticate persona and create isolated run
Run manager -> Seed loader: load synthetic seed
Seed loader --> Run manager: approved synthetic seed
Run manager --> Mock-control API: created status
Mock-control API --> Test runner: 201, runId, ready=true

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: synthetic operation
Selected mock -> Run state: apply scope and data class
Selected mock --> Connector framework: synthetic result
Connector framework --> Test runner: shared outcome
```

**Text sequence: fault run and failure path**

```text
Test runner -> Mock-control API: PUT fault mode bad_data
Mock-control API -> Run manager: validate ownership and persona
Run manager -> Selected mock: activate bad_data only for selected run
Selected mock --> Run manager: fault-active
Run manager --> Mock-control API: 204

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: operation
Selected mock --> Connector framework: malformed reply
Connector framework -> Connector framework: map to bad_data, do not lose item
Connector framework --> Test runner: shared bad_data failure

Alternative failure path:
Test runner -> Mock-control API: unauthenticated or wrong-run request
Mock-control API --> Test runner: 401 or 403; no state change

Alternative startup failure path:
Root command -> Mock suite: load contracts and health-check processes
Mock suite --> Root command: contract mismatch or timeout
Root command --> Test runner: unsuccessful exit; no ready result
```

**Shared-host boundary**

The shared Australian mock host is out of scope for F-002. F-011 delivers that deployment, carries `SIM-MCK-02`, `SIM-TEN-08` and `NFR-ARC-02`, and owns the Australian-region approval and release evidence. F-002 defines a deployable one-service shape but provisions no host. The F-011 design of the host (the **mock hub**) is in section 7.

## F-003 synthetic pack boundary

**Source:** F-003 revised spec and plan. F-003 adds repository build-time data tooling and generated seed files. It does not add a deployable product container or runtime external call.

```text
+----------------------+       fixed config/facts       +----------------------+
| Synthetic maintainer | -----------------------------> | F-003 pack generator |
+----------------------+                                +----------+-----------+
                                                                   |
                                                                   | validated pack + seeds
                                                                   v
                                                        +----------+-----------+
                                                        | data/synthetic       |
                                                        | JSON seed contracts  |
                                                        +----------+-----------+
                                                                   |
                                                                   | F-002 existing loader
                                                                   v
                                                        +----------+-----------+
                                                        | Isolated mock runs   |
                                                        | loopback/CI only     |
                                                        +----------------------+
```

**F-003 data flows**

1. The generator reads fixed synthetic configuration, world facts and organisation references.
2. It validates safety, source/check dates, pack version and simulated markings.
3. It emits one pack and seed files through the JSON schemas in `specs/003-synthetic-data-pack-and/contracts/`.
4. F-002's existing seed loader loads the seed into isolated mock run state.
5. The answer key remains outside mock business data and hub runtime data.
6. A failed reconciliation or prohibited-data check refuses output; it does not produce a partial ready seed.

**F-003 text sequence: normal generation**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Schema validator: validate pack and seed
Schema validator --> Pack generator: valid
Pack generator -> Safety checker: names, identifiers, facts and markings
Safety checker --> Pack generator: accepted
Pack generator -> Seed reconciler: compare item list and access metadata
Seed reconciler --> Pack generator: reconciled
Pack generator --> Maintainer: pack and seed files
```

**F-003 text sequence: generation failure**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Safety checker: validate source and prohibited identifiers
Safety checker --> Pack generator: rejected item or missing source
Pack generator --> Maintainer: no partial output
Pack generator --> Reviewer: validation report

Alternative phone failure:
Pack generator -> Fictional-range checker: find recorded ACMA range
Fictional-range checker --> Pack generator: no approved range
Pack generator --> Maintainer: omit phone and mark incomplete
```

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Working draft | `d529b20de018` |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feedback-applied draft | `5a29775fda58` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 G3 draft | `33bc95aae696` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.

## 8. F-011 Azure hosting as code (Proposal, plan stage)

**Source:** `specs/011-azure-hosting-as-code/plan.md` and ADR-001 to ADR-006 in that folder. Nothing in this section is deployed by an agent. A person places a profile, previews and deploys.

### 8.1 Context

```text
                 +--------------------+        reads         +----------------------------+
 Platform owner  | environment profile| <------------------- | profile check (npm run     |
 (a person) ---> | infra/profiles/ ,  |                      | check:profile), offline    |
                 | environments/      | -------------------> | describe step (npm run     |
                 +--------------------+   accepted only      | hosting:describe), offline |
                          ^                                  +-------------+--------------+
                          | references file (outside repo)                 | template.json + parameters.json
                          |                                                v
 Platform owner ----------+------------------- what-if / deploy (person, JIT) ----> Azure subscriptions
                                                                                    (Australian regions only)
 Hub users -- HTTPS --> one entry point per environment --> web app, BFF (background service internal)
```

### 8.2 Containers per environment and the mock hub

```text
 Internet
    |  B1: TCP 443 only (RT-01)
    v
+------------------- Environment resource group (own subscription) ----------------------------+
| [Public IP] -> [Application Gateway v2, TLS >= 1.2, identity]                                 |
|                    |  B2: /     -> web app (internal ingress)       RT-03                       |
|                    |      /api/* -> backend-for-frontend (internal)                            |
|  [Private DNS zone: environment default domain -> internal IP; entry point resolves names]    |
|  [Container Apps environment, internal]                                                        |
|     web app (MI)   backend-for-frontend (MI) --RT-04--> background service (MI, no ingress)   |
|        |  B3: key vault (RT-05), registry (RT-06), Azure Monitor (RT-07), Entra ID (RT-08)     |
|  [Key vault]  [Container registry]  [Log Analytics + Application Insights]  [Budget 70/90]    |
|  [Private endpoints: mock hub environment, mock hub key vault]  (UST internal only, RT-10/11)  |
+------------------------------------------------|-----------------------------------------------+
                                                 | B4: private endpoint, approved by the hub
                                                 v
+------------------- Mock hub resource group (own subscription; UST internal only) ------------+
|  [Container Apps environment, internal, public network access disabled]                       |
|     mock hub app (MI) runs the F-002 mock package                                             |
|  [Key vault: the mock key]  [Container registry]  [Log Analytics]  [Budget 70/90]             |
|  No public IP, no entry point (D-01)                                                          |
+-----------------------------------------------------------------------------------------------+
```

Trust boundaries: B1 internet ↔ entry point; B2 entry point ↔ components; B3 components ↔ Azure services; B4 simulation environment ↔ mock hub; B5 repository ↔ the person's references store; B6 person ↔ subscription (just-in-time elevation).

As built (checked against `infra/` when the templates were written): the virtual network, its three subnets and security groups are created in the first pass, so the entry point subnet exists before the gateway does; the mock hub link and the vault and registry endpoints share one helper module, `infra/modules/private-endpoint.bicep`. Every resource type of the plan table "New resource types" is declared in `infra/`; none is left unbuilt. The compiled-template counts of zones and endpoints are confirmed by the deployment preview (S-01), because the Bicep CLI was not available when this section was checked.

### 8.3 Processing locations added by F-011

| Container or store | Processing location | Status |
|---|---|---|
| Profile check, describe step | Developer workstation or CI runner | Proposed; offline, no sign-in |
| Entry point, container apps, key vault, registry, log store | The profile's region, one of the four Australian regions | Proposed; deployed by a person |
| Mock hub | The mock hub's region in the UST subscription, Australian | Proposed; UST internal profile only |
| Private DNS zones (per environment: default domain, plus hub-link and private-posture zones; counts by kind in the plan) | `global` metadata, DNS records only | Accepted 2026-12-01 (PD-02, FR-006) |
| Azure Monitor ingestion endpoint | Public endpoint, Entra ID sign-in; the workspace is in the profile's region | Accepted 2026-12-01 (PD-03, FR-013) |

### 8.4 Flows

1. **F-1 Check a profile:** the person or CI runs the check; it reads one file and the schema and prints a result. No network.
2. **F-2 Describe and deploy:** the describe step runs the check, refuses anything but *accepted*, writes the parameters file outside the repository and compiles the template; a person previews and deploys.
3. **F-3 Serve a user request:** browser to the entry point over TLS 1.2 or higher; `/` to the web app, `/api/*` to the BFF; components read secrets from the key vault through their own identity.
4. **F-4 Call a mock from a simulation environment:** a component calls the mock hub through the private endpoint in its own environment, after reading the mock key from the hub's vault.
5. **F-5 Budget alert:** Azure Cost Management sends the 70% (forecast) and 90% (actual) alerts to the resolved recipients. An Azure budget has no currency property, so the amount is in the billing account's currency; AUD is confirmed at sandbox check S-07 (found when the templates were written).
6. **F-6 Entry point certificate, two passes:** the first description omits the entry point; a person imports the certificate into the environment's key vault; the second description holds the entry point. The UST platform owner renews the certificate.

**F-1 text sequence: check a profile, with failure path**

```text
Person -> Profile check: check <profile>
Profile check -> Profile file: read (refuse over 256 KiB)
Profile check -> Value shapes: secret, GUID, mailbox, domain
Value shapes --> Profile check: none found
Profile check -> Schema subset: validate
Profile check -> Rules: FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027
Rules --> Profile check: no reasons; 12 placeholders
Profile check --> Person: not-ready-to-deploy, 12 placeholders, exit 2

Failure path:
Value shapes --> Profile check: secret-value at /environments/0/tags/owner
Profile check --> Person: refused, code and field only, value not printed, exit 1
```

**F-2 text sequence: describe and deploy, with failure path**

```text
Person -> Describe step: --profile --target SIM-DEV --references --artefacts
Describe step -> Profile check: check
Profile check --> Describe step: accepted
Describe step -> References file: resolve every ref: name
Describe step -> Bicep CLI: build infra/environment.bicep (offline)
Bicep CLI --> Describe step: template.json
Describe step --> Person: HOSTING DESCRIPTION WRITTEN: <folder outside repository>
Person -> Azure Resource Manager: what-if, then deploy (signed in through JIT elevation)
Azure Resource Manager --> Person: resources in the profile's Australian region

Failure paths:
Profile check --> Describe step: refused or not-ready-to-deploy
Describe step --> Person: check output, exit 1, nothing written
Describe step -> References file: resolve ref:sim-dev-subscription
References file --> Describe step: missing
Describe step --> Person: names the reference (never a value), exit 1, nothing written
Azure Resource Manager --> Person: allowed-locations policy refuses a region (last layer, AZ-02)
```

**F-3 text sequence: serve a user request, with failure path**

```text
Browser -> Entry point: HTTPS (TLS 1.2+), GET /
Entry point -> Web app: HTTPS, internal ingress
Web app --> Entry point: page with the web app's content security policy header
Entry point --> Browser: page, header passed through
Browser -> Entry point: HTTPS, /api/...
Entry point -> BFF: HTTPS, internal ingress
BFF -> Key vault: read secret with its managed identity
Key vault --> BFF: secret
BFF --> Browser: response through the entry point

Failure paths:
Browser -> Entry point: TLS 1.1 handshake
Entry point --> Browser: handshake refused
Internet -> BFF: direct request
BFF: no public address, no route (NSG deny-all); request never arrives
Entry point -> BFF: health probe fails
Entry point --> Browser: 502; the web app shell tells the user (F-010)
```

**F-4 text sequence: call a mock from SIM-DEV, with failure path**

```text
BFF (simulated mode) -> Mock hub key vault (private endpoint RT-11): read mock key with own identity
Mock hub key vault --> BFF: mock key (grant G-07, that one secret only)
BFF -> Mock hub (private endpoint RT-10): mock call with the mock key
Mock hub -> Mock hub key vault: check the key with its own identity
Mock hub --> BFF: synthetic result

Failure paths:
Mock hub: down or scaled to zero outside working hours
BFF <-- connector framework: unavailable (F-002 outcome), item not lost
Internet or an environment not in servedEnvironments -> Mock hub
Mock hub: no public route, no approved private endpoint; nothing arrives
BFF -> Mock hub key vault: read another secret
Mock hub key vault --> BFF: 403, grant covers the mock key only
```

**F-5 text sequence: budget alert, with failure path**

```text
Cost Management -> Budget: forecast cost reaches 70% of the monthly amount (AUD)
Budget -> Recipients: alert to the resolved role mailboxes
Cost Management -> Budget: actual cost reaches 90%
Budget -> Recipients: second alert

Failure path:
Describe step -> References file: alert recipient reference has no value
Describe step --> Person: refused, nothing written (no budget without recipients, FR-010)
```

**F-6 text sequence: entry point certificate, two passes, with failure path**

```text
Person -> Describe step: --target SIM-DEV (references file has no importedCertificates entry for SIM-DEV)
Describe step --> Person: description without the entry point; CERTIFICATE PENDING: SIM-DEV
Person -> Azure Resource Manager: what-if, then deploy (vault, apps, network; no gateway, no public IP)
Person -> Key vault: import the certificate (signed in through JIT elevation)
Person -> References file: add SIM-DEV to importedCertificates
Person -> Describe step: --target SIM-DEV again
Describe step --> Person: description with the entry point (gateway, public IP, grant to read the certificate)
Person -> Azure Resource Manager: what-if, then deploy
Entry point -> Key vault: read the certificate with its own identity
Azure Resource Manager --> Person: one published entry point

Failure paths:
Person -> Azure Resource Manager: deploy the second description, certificate not in the vault
Azure Resource Manager --> Person: gateway deployment fails; nothing else changes; import the certificate and redeploy
Certificate expires
Entry point --> Browser: handshake refused until the UST platform owner renews the certificate in the vault
```

### 8.5 Rollback

Code: revert the merge commit. Deployed resources (by a person only): delete the environment's and the mock hub's resource groups; key vaults stay soft-deleted for their retention period. No business record is held in any F-011 resource. Recovery into the recovery region assumes the primary's resources are gone: the profile names the recovery resource group, key vault and registry, and a person re-supplies the secrets and the certificate.

### 8.6 Sources

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 draft, revised after feedback 1 | Same change |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |

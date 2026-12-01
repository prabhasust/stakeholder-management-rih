# Research: Azure Hosting as Code (F-011)

**Stage:** plan (Phase 0) | **Date:** 2026-12-01 | **Spec:** [spec.md](./spec.md) (edited after G2 by G3 feedback 1; re-approved at this gate; `9847645c67e2`)

Each item below resolves one unknown from the plan's Technical Context. Labels follow A4 rule 7:
**Source** (with ID), **Assumption**, **Proposal**. Statements about how an Azure service behaves are
**Inferred** (from the author's knowledge, not observed in this session): none of them can be observed
without a tenant, so each one that matters is listed in the sandbox check list (R-13) that a person runs.

## R-01 — Which Azure service runs the components (NFR open item N19)

- **Decision (Proposal, ADR-001):** Azure Container Apps, Consumption workload profile, in a
  virtual-network-integrated environment. Four container apps: web app, backend-for-frontend,
  background service and, in a separate environment, the mock hub.
- **Rationale:** One service for all four components (one way to deploy, observe and scale, which
  keeps the pair productive). It scales to zero replicas, which is how FR-015 (scale down outside
  working hours) is met without extra automation. Internal-only ingress per app keeps every
  component off the internet except through the entry point (FR-012). It supports user-assigned
  managed identities (FR-011), key vault secret references read through that identity, health
  probes (FR-017) and a private endpoint for inbound traffic to the environment (needed for the mock
  hub, R-07). The radar lists "Container Apps, App Service or Functions" as the choice to be made by
  ADR (**Source:** technology-radar.yaml v2.7.0, backend "Azure hosting for services").
- **Alternatives considered:** App Service (always-on plan cost; scale-to-zero not offered; one
  plan per environment still needed); Functions (fits the background service only; the web app and
  backend-for-frontend would still need another service, so two hosting models).

## R-02 — The one published entry point (FR-012, AZ-08, AZ-10)

- **Decision (Proposal, ADR-002):** One Application Gateway v2 per environment, regional, with one
  public IP. Path routing: `/api/*` to the backend-for-frontend, everything else to the web app.
  TLS policy with minimum protocol TLS 1.2. Back-end traffic to the container apps over HTTPS.
  The entry point passes through the content security policy header that the web app sets (F-010
  owns the content, assumption A-04); it has no rewrite rule that removes or replaces it.
- **Rationale:** It is regional, so it is deployed in the environment's Australian region like every
  other resource (FR-006). It is the same design in both network postures, so the code path a client
  gets is the one tested at UST (NFR-ARC-10).
- **Alternatives considered:** Azure Front Door: refused. It is a global service whose edge
  locations process traffic outside Australia (AZ-02, NFR-ARC-02). External ingress on one
  container app: no routing across apps without a preview feature, so the web app or the
  backend-for-frontend would have to proxy the other, which mixes two components (P4).
- **Consequence:** The entry point needs a host name and a TLS certificate. Both are real
  environment values. The host name is a **named reference** in the profile (a host name is shaped
  like a domain, which FR-025 refuses as a literal). The certificate is held in the environment's
  key vault, imported by a person, and read by the entry point's own managed identity (FR-011).
  Because the vault and the gateway are created together, the gateway cannot have the certificate on
  the first pass: the environment is deployed in **two passes** (decision PD-10, option A). The first
  description omits the entry point; a person imports the certificate; the second description holds it
  (`importedCertificates` in the references file). The platform owner renews the certificate (plan,
  "Entry point certificate flow").

## R-03 — How one set of code produces a hosting description from a profile (FR-001, FR-002)

- **Decision (Proposal, ADR-003):** Two steps, both offline and sign-in free.
  1. A TypeScript step (`scripts/hosting/describe-hosting.ts`) runs the profile check, refuses
     anything but *accepted*, then turns the profile, the environment name, the deploy-time
     references file and the artefact list into one ARM parameters file. It computes nothing about
     a particular environment: it copies and reshapes profile values.
  2. The Bicep CLI compiles `infra/environment.bicep` (or `infra/mock-hub.bicep`) to an ARM template.
  The **hosting description** is that template plus that parameters file. A person previews it
  (`what-if`) and deploys it; no agent does (FR-023).
- **Rationale:** ARM templates keep expressions unresolved until deployment, so a compiled template
  alone cannot be checked for "this tag value came from the profile" without signing in. Putting
  all values into one parameters file lets an offline test check every value against the profile
  (Story 2 scenario 1), while the templates stay free of environment values (SC-003).
- **Alternatives considered:** A `.bicepparam` file per environment (would put environment values
  in the repository, against D-04 and FR-002); templates that read the profile file directly with
  `loadJsonContent` (path must be a constant, so a client profile would need a code change).

## R-04 — Validating the profile against its schema without a new dependency (FR-004, FR-005)

- **Decision (Proposal, ADR-004):** The schema is a JSON Schema (draft 2020-12) document using a
  small, listed subset of keywords (`type`, `properties`, `required`, `additionalProperties: false`,
  `enum`, `const`, `pattern`, `minimum`, `maximum`, `minLength`, `maxLength`, `minItems`, `maxItems`,
  `items`, `oneOf`, `$ref` to local `$defs`, `maxProperties`, `propertyNames`, and
  `additionalProperties` given as a schema; plus the annotations `$schema`, `$id`, `title`,
  `description`).
  A small validator in `scripts/profile-check/schema-subset.ts` applies exactly that subset; a test
  fails if the schema uses any other keyword. The cross-field rules (FR-006 to FR-010, FR-025,
  FR-027) are plain TypeScript functions, one per rule.
- **Rationale:** No package is added (AGENTS.md: a new dependency needs an ADR and a G3 change
  request; P3). The subset is enough for this schema and readable by the pair.
- **Alternatives considered:** Ajv (a well-known validator; adds a dependency and its supply-chain
  review for one schema); hand-written checks with no schema (FR-004 requires a published schema).
- **Shared module:** `scripts/profile-check/schema-subset.ts` is named here so later features that
  publish a JSON schema can reuse it rather than add a second validator.

## R-05 — The Bicep CLI as a development tool (AZ-11)

- **Decision (Proposal, ADR-005):** The Bicep CLI, version pinned in `infra/tooling.json`
  (proposed pin `0.37.4`, a released version known to the author; the tech lead confirms or replaces
  it at G3). A person installs it under `.tools/bicep/` (not committed, as for the tools trialled on
  30 November 2026, `harness-tooling-matrix.yaml`) or on the path. It is used only for `build` and
  `lint`, which run offline and need no sign-in. No registry module (for example Azure Verified
  Modules) is used, so `build` never reaches the network.
- **Rationale:** The radar lists "Infrastructure as code (Bicep)" as adopt, version unpinned
  (**Source:** technology-radar.yaml v2.7.0). The Azure CLI is not needed by any agent step.
- **Consequence:** The infrastructure tests (`npm run test:infra`) need the CLI. They are a separate
  suite, and the proposed CI job runs them (`pipeline/proposed/ci.yml`, installed by a person). The
  default `npm run test` does not need the CLI, so a developer with no CLI can still run the profile
  check tests and the local start (FR-022).

## R-06 — Network design for the two postures (FR-013, D-05)

- **Decision (Proposal):** Every environment and the mock hub has its own virtual network with
  three subnets: components (delegated to Container Apps), entry point (environments only) and
  private endpoints. Every subnet has a network security group whose last rule denies all traffic;
  each allowed route is a numbered rule in the plan's route list (plan, "Network routes").
  - *private*: key vault, container registry and the mock hub link use private endpoints with
    private DNS zones; their public network access is disabled.
  - *service-restricted*: key vault uses a virtual network rule with a service endpoint on the
    components subnet; public network access is limited to that rule. The container registry uses
    its public endpoint with Entra ID sign-in only (admin user disabled), because network rules are
    offered only on the Premium size.
  - Both postures: Azure Monitor ingestion uses its public endpoint with Entra ID sign-in only
    (local authentication disabled). Its private route needs an Azure Monitor private link scope,
    whose location is `global`; AZ-02 requires every resource in an Australian region, so it is not
    used. **Decided PD-03, 2026-12-01 (option A):** the public endpoint is accepted in both postures,
    recorded in FR-013.
- **Inferred, to verify in sandbox (R-13):** private DNS zones have location `global` and hold only
  DNS records for the environment's own private endpoints, no hub data. **Decided PD-02, 2026-12-01
  (option A):** zones with location `global` are accepted, recorded in FR-006. Which zones exist, by
  kind, is in plan "Private DNS zones and private endpoints, by kind" and R-14.

## R-07 — How the custom components reach the private mock hub (FR-021, D-01, D-10, FR-026)

- **Decision (Proposal, ADR-006):** The mock hub's Container Apps environment has public network
  access disabled and no external ingress. Each simulation environment creates, in its own private
  endpoint subnet, one private endpoint to the mock hub's environment and one to the mock hub's key
  vault (for the mock key). The environment's deploying identity creates them in its own resource
  group; they arrive at the mock hub as **pending** connections. The mock hub's deploying identity
  approves each pending connection whose environment is named in the mock hub's `servedEnvironments`.
  The connection names exist only after the environment is deployed, so a person reads them and
  supplies them in the references file (`mockHubConnections`); the hub is described twice
  (`contracts/commands.md`, "Two-pass mock hub").
  No identity needs rights in another's boundary, except the one grant FR-026 allows.
- **Mock key grant (D-10):** the mock hub's description assigns *Key Vault Secrets User* on the one
  mock key secret (scope: that secret, not the vault) to each served environment's component
  identities. The profile supplies their identity resource names; the principal IDs behind them are
  supplied at deploy time in the references file, because they exist only after the environment is
  deployed (G2 approval note).
- **Inferred, to verify in sandbox (R-13):** inbound private endpoints for a Consumption workload
  profile Container Apps environment, and approval of a pending private endpoint connection on that
  environment and on a key vault through the deployment of the approving side.
- **Alternatives considered:** Virtual network peering (needs the *peer* action on the remote
  network, a second cross-boundary right that FR-026 does not allow); the mock hub behind each
  environment's entry point (refused by D-01).

## R-08 — Scale down outside working hours (FR-015, FO-13)

- **Decision (Proposal):** Each container app has minimum replicas 0 and a cron scale rule built from
  the profile's working hours and time zone (days, start, end, IANA time zone). Outside the window,
  replicas go to zero. The *Production* type has no working hours and no cron rule.
- **Recorded why not (FR-015 allows it):** the Application Gateway, key vault, registry, log store
  and network are not scaled down. Application Gateway v2 has no scale-to-zero and stopping it is an
  operation, not a description. This is cost line C-04 and open question CQ-02 for the cost owner.

## R-09 — Log stores and security events (FR-016, D-02, D-08)

- **Decision (Proposal):** One Log Analytics workspace per environment and one for the mock hub, each
  in its own subscription and region. Workspace-based Application Insights per environment for
  traces. Every resource sends its diagnostic logs and metrics to that workspace (diagnostic
  settings). For a *UST internal* profile, the security-event destination is the workspace's
  resource name. For a *client* profile it is a named reference, and the hosting passes the resolved
  value to the components as a setting; the components' sending code is F-008's (CON-13).
- **Retention (PD-05, D-15):** the workspace keeps data for `resourceSizes.logStoreRetentionDays`:
  90 in the UST profile; no default in a client profile (the field is required, 30 to 730).
- **Reading security events (PD-11, D-16):** each `accessGroups.securityReaders` group gets *Log
  Analytics Reader* on the environment's (or hub's) workspace only (grant G-10). *Reader* on the
  resource group (G-04) does not clearly give a right to query the workspace, so it is not relied on.
  **Inferred**; S-01 shows the role assignments.
- **Connection strings:** the Application Insights connection string is stored as a key vault secret
  and read by each component through its managed identity (container app secret reference), so no
  configuration value is a connection string (FR-011). Local authentication is disabled on the
  workspace and Application Insights.

## R-10 — Named references, placeholders and identifier-shaped values (FR-005, FR-025, D-04, D-11)

**This section is normative** for FR-007 and FR-025 (decision D-24, CHK020): the shapes below are the
definition the spec cites, and `value-shapes.ts` implements exactly them. Limits on false positives:
`tags.owner` and `tags.costCentre` allow only the `plainLabel` pattern (letters, digits, spaces, `&` and
`-`; no `.`, no `@`), so a label such as `Platform Operations` or `CC-1234` is never refused as an
identifier, and a value with a `.` or `@` is refused whichever rule sees it first. TS-14 tests both
directions (refused: a GUID, a mailbox, a mail domain; accepted: owner and cost-centre text near the
shapes).

- **Decision (Proposal):** A named reference is the text `ref:` followed by a lower-case name
  (pattern `^ref:[a-z][a-z0-9-]{2,62}$`). A placeholder is the text `<supply: ` followed by a short
  lower-case description and `>` (pattern `^<supply: [a-z0-9 ,.()-]{1,80}>$`). The references file
  that a person keeps outside the repository maps each name to its value
  (`contracts/deploy-time-references.schema.json`).
- **Shapes refused anywhere in a profile** (each token of every string value): a GUID (tenant or
  subscription identifier shape); any `@` (mailbox shape); a domain shape (two or more dot-separated
  labels, at least one letter, ending in an alphabetic label of 2 to 63 letters). The value is never
  printed.
- **Secret shapes refused** (FR-007): a private key block; `AccountKey=`, `SharedAccessKey=`,
  `SharedAccessSignature=` or `Password=`/`Pwd=` assignments; a connection string shape (two or more
  `name=value;` pairs); a property name containing `password`, `secret`, `accesskey`, `apikey`,
  `connectionstring` or `sas`. The schema has no field whose name contains any of those words.

## R-11 — Checking non-Australian regions without writing them to a file (SC-001)

- **Decision (Proposal):** The region test reads the list `NON_AUSTRALIAN_REGIONS` from
  `governance/scripts/check_residency.py` at test time and builds one test profile per region in
  memory. No fixture file holds a region outside Australia, so the write hook
  (`.claude/hooks/guard_content.py`) and `check_residency.py` are never tripped by test data, and the
  test set always equals the repository's list (SC-001).

## R-12 — Placing and supplying values (FR-020, FR-023, D-04)

- **Decision (Proposal):** The proposed UST profile is written at
  `infra/profiles/ust-internal.proposed.profile.json` with `"status": "proposed"`. A person copies it
  to `environments/ust-internal.profile.json`, fills the 12 placeholders, sets `"status": "placed"`,
  and keeps the references file outside the repository. The describe step writes its output to a
  folder the person names; the default is a new folder under the operating system's temporary
  folder, and `.hosting/` is git-ignored as a second guard.

## R-14 — How the entry point reaches the internal backends (FR-012, RT-03)

- **Problem:** the Container Apps environment is internal (no public IP). The entry point (Application
  Gateway) must reach the web app and the backend-for-frontend, which have internal ingress. Their
  names (`<app>.<default domain>`) resolve only inside the virtual network if something answers for the
  environment's default domain. This is so in **both** postures; it does not depend on private
  endpoints.
- **Decision (Proposal, PD-08 family; settles the plan-review item 3):** one private DNS zone per
  environment, named for the Container Apps environment's default domain, with a wildcard record to
  the environment's static internal IP, linked to the environment's virtual network. The gateway's
  backend pool uses the app names, so the backend host name matches. The zone is one of the
  accepted `global` zones (PD-02). It is counted in plan "Private DNS zones and private endpoints, by
  kind" (1 per environment, UST and client, both postures). The mock hub needs no such zone: its
  callers reach it through a private endpoint and the zone in their own network.
- **Alternative considered:** an IP-based backend pool with a host-name override. Refused: the IP
  exists only after the environment is deployed, and the backend certificate name would not match the
  override.
- **Inferred, to verify in sandbox (R-13, S-09):** the default domain and static IP are available to
  the template as outputs of the environment deployment (so the zone is created in a module that runs
  after the environment), and the gateway's backend health is *healthy* over HTTPS with that name.

## R-13 — Sandbox check list (run by a person; evidence from real services)

The mocks cannot prove these. A person runs each in the UST subscription before G6 and records the
result in `governance/packs/011-azure-hosting-as-code/` (G6 evidence). Each is also a named decision
or test in the plan.

| # | What is checked | Pass | Fail |
|---|---|---|---|
| S-01 | `what-if` for SIM-DEV from the filled profile shows only the listed resource types, all in the profile's regions | Every resource type in plan table "New resource types"; every location is one of the four Australian regions or `global` for private DNS zones only (PD-02) | Any other type or location |
| S-02 | The entry point refuses TLS 1.0 and 1.1 | Handshake below TLS 1.2 fails | Handshake succeeds |
| S-03 | The web app response through the entry point carries the web app's content security policy header | Header present and equal to what the web app sets | Missing or changed |
| S-04 | No component other than the entry point answers from the internet | Direct requests to each container app and the mock hub fail | Any answers |
| S-05 | A SIM-DEV component reaches the mock hub through its private endpoint, and reads the mock key | Call succeeds; key read succeeds | Fails, or works over a public route |
| S-06 | A container app with replicas at zero outside working hours | Replica count 0 outside the window | Replicas running |
| S-07 | Budget alerts at 70% and 90% reach the resolved recipients | Test alert received | Not received |
| S-08 | Redeploy SIM-DEV into its recovery region from the same code and profile | Deployment succeeds with only the region changed | Code change needed |
| S-09 | Private DNS zone location, the default-domain zone and the gateway's backend health (R-14), and the Container Apps inbound private endpoint behave as R-06, R-07 and R-14 infer | As inferred | Different: plan returns to G3 |
| S-10 | The platform routes RT-02 and RT-09 are the only platform routes the Application Gateway and the Container Apps environment need with every other route denied | Both deploy and stay healthy with only the listed routes | A further route is needed: change request |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/scripts/check_residency.py` | Unversioned | `fa376728b677` |
| `.claude/hooks/guard_content.py` | Unversioned | `bd84078372f9` |
| `package.json` | Repository | `ba49df9f2c24` |

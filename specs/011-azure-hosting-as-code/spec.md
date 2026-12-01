# Feature Specification: Azure Hosting as Code

**Feature Branch**: `sdd/F-011`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-011 - Azure hosting as code. Create the feature with --number 11 --short-name azure-hosting-as-code. Describe WHAT is wanted and why, never how it is built. Brief: The Azure resources for the web app, the backend-for-frontend and the background service, described as code and never applied by an agent (Azure hosting standard AZ-01 to AZ-18): Australian regions only, managed identities, one published entry point, tagging and budgets per environment. Where the product runs is a setting, not code. One set of infrastructure code reads an environment profile: tenant, subscription, region, resource names and sizes. Nothing about a particular environment is written into the code. For the pilot and MVP the only profile is a UST internal Azure environment (baseline manifest, decision 6), holding synthetic data only. Deploying at a client site later means a person adds that client's profile and deploys from it, with no code change. Every profile must name an Australian region, and a profile that does not is refused. The feature delivers the profile schema, a check that validates a profile, and a proposed UST profile with placeholders for the identifiers a person supplies; profiles under environments/ are human-owned, so the proposed one is written under infra/ for a person to place. The same UST profile includes the shared mock service host that F-002 deferred to this feature (SIM-MCK-02, SIM-TEN-08, NFR-ARC-02), with its cost estimate and owner in the plan. Out of scope: Applying anything to a subscription. Client environments."

## Why this feature

The hub's custom components (web app, backend-for-frontend, background service) need somewhere to run. The product is client-neutral: where it runs must be a setting, so that the same reviewed description of the hosting serves the UST pilot today and a client site later, with no code change (**Source**: F-011 brief; baseline manifest decision 6; NFR-ARC-10 @ NFR v1.5). Every resource must stay in Australia, and a mistake in a setting must be caught before anyone deploys, not after (**Source**: NFR-ARC-02 @ NFR v1.5; AZ-02 @ Azure hosting standard v2.7.0). F-002 left the shared mock service host to this feature (**Source**: F-002 spec FR-017).

## Clarifications

### Session 2026-12-01

Headless clarify run (focus: security). No person was available to answer, so the five questions went to the G2 review with options and a recommended default (`clarifications-pending.md`).

- Q: Q1 — Which callers reach the mock hub, and by which route? → A: Decided at G2 review, option A (decision D-01).
- Q: Q2 — In the UST internal profile, where do security events go, and which groups and elevation route give people access? → A: Decided at G2 review, option B (decision D-02).
- Q: Q3 — Which feature delivers the deployment pipeline for AZ-12, AZ-13 and NFR-ARC-05? → A: Decided at G2 review, option A (decision D-03).
- Q: Q4 — May a filled profile holding real identifiers be committed under `environments/`, or must the real values stay outside the repository? → A: Decided at G2 review, option B (decision D-04).
- Q: Q5 — Must the UST simulation environments and the mock hub use private routes, or may they use service-restricted routes to save cost? → A: Decided at G2 review, option B (decision D-05).
- Second G2 review: the product owner decided where log stores sit (D-08), who makes the just-in-time elevation assignments (D-09), who grants the mock key read access (D-10) and the client security-event destination and mail-domain rule (D-11).

### Decisions recorded at the G2 review (2026-12-01)

Made by the product owner, who also holds the security lead, compliance owner, cost owner and UST platform owner roles under waiver WVR-001. **Source**: `review/spec-feedback-1.md`. These IDs belong to this spec; F-002's decisions are always cited with the prefix "F-002 decision".

| ID | Decision | Owner | Date | Applied in |
|---|---|---|---|---|
| D-01 | (Q1, option A) The mock hub is private only. It is reachable only from the custom components of the three UST simulation environments. Any other caller, a flow through a custom connector (SIM-MCK-03) included, needs a route the plan lists. | Product owner (as security lead) | 2026-12-01 | FR-021; Story 4 scenario 5 |
| D-02 | (Q2, option B) Security events go to a log store in an Australian region (one per environment and one for the mock hub, each in its own subscription: refined by D-08), and the hub's own security events also go to the security monitoring mock (CON-13). People get access only through UST Entra ID groups named in the profile, with just-in-time elevation and no standing write access. | Product owner (as security lead and UST platform owner) | 2026-12-01 | FR-016, FR-018; Story 3 scenarios 9 and 11 |
| D-03 | (Q3, option A) Deployment stays out of F-011. F-011 covers only the infrastructure side of AZ-13: each environment's profile names its own deploying identity, and the hosting description gives that identity rights to that environment only. AZ-12, the pipeline part of AZ-13 and NFR-ARC-05 are carried by a deployment feature the product owner adds at the next replanning. | Product owner | 2026-12-01 | FR-026; Story 3 scenario 12; Scope coverage |
| D-04 | (Q4, option B) A profile under `environments/` holds a named reference for every real identifier: tenant, subscriptions, access groups, alert recipients and deploying identities. A person supplies the values at deploy time from a store outside the repository. No real identifier or mailbox address is committed. The check validates the references. | Product owner (as security lead and compliance owner) | 2026-12-01 | FR-003, FR-020, FR-025; Story 1 scenario 14; Story 4 scenario 2 |
| D-05 | (Q5, option B) Network posture (*private* or *service-restricted*) is a setting on each environment and on the mock hub. The check refuses a *client* profile with any environment that is not *private*. The UST simulation environments and the mock hub may be *service-restricted*, with each such route listed in the plan and the cost of both postures shown in the cost model. | Product owner (as security lead and cost owner) | 2026-12-01 | FR-003, FR-013, FR-024; Story 1 scenario 12; Story 3 scenario 5 |
| D-06 | (Was assumption A-05) The mock hub may be deployed only to the UST internal simulation environments (SIM-MCK-02; baseline manifest decisions 2 and 6). The authority matrix rule against putting mock code in a deployable package is read as a package deployed to a client. The check refuses a *client* profile that names a mock hub. | Product owner (as security lead, owner of the authority matrix) | 2026-12-01 | FR-008, FR-021; Story 1 scenario 5 |
| D-07 | A profile of kind *UST internal* that has an environment of type *Production* is refused. No approved source states this rule; it is the product owner's decision under baseline manifest decision 6 (the UST environment holds synthetic data only and is not a client's Production environment). | Product owner | 2026-12-01 | FR-008; Story 1 scenarios 6 and 11 |

### Decisions recorded at the second G2 review (2026-12-01)

Made by the product owner, who also holds the security lead and UST platform owner roles under waiver WVR-001. **Source**: `review/spec-feedback-2.md`.

| ID | Decision | Owner | Date | Applied in |
|---|---|---|---|---|
| D-08 | (Refines D-02) One log store per environment, in that environment's own subscription, and one for the mock hub, in the mock hub's subscription. No log store is shared. FR-009 is unchanged: the mock hub stays the only shared resource. | Product owner (as security lead and UST platform owner) | 2026-12-01 | FR-016; Story 3 scenario 9 |
| D-09 | (Refines D-02) The eligible, time-limited assignments of just-in-time elevation to the named groups are made by a person in the tenant, not by the hosting description. This is recorded as a tenant-side set-up, the way the tenant settings of NFR-ARC-02 are recorded, and is listed for the product owner at the next replanning. F-008 carries CON-14 only. | Product owner (as security lead and UST platform owner) | 2026-12-01 | FR-018; Story 3 scenario 11; Scope coverage rows AZ-07, NFR-SEC-A05, NFR-SEC-A13, FS-ACC-10 |
| D-10 | The mock hub's deploying identity grants each environment's components read access to the mock key. The names of their managed identities come from the profile; the principal identifiers behind those names come from the deploy-time references file (`componentPrincipals`) (G3 feedback 1). | Product owner (as security lead) | 2026-12-01 | FR-026; Story 3 scenario 12 |
| D-11 | The security-event destination of a *client* profile is a named-reference field. A value shaped like a mail domain is refused anywhere in a profile. | Product owner (as security lead and compliance owner) | 2026-12-01 | FR-025; Story 1 scenario 14; SC-008 |

### Decisions recorded at the plan gate (2026-12-01)

Made by the product owner, who also holds the tech lead, architect, security lead, compliance owner and cost owner roles under waiver WVR-001. **Source**: `review/plan-feedback-1.md`; the checklist item each answers is in brackets. Each decision that changes this spec is listed in `checklists/spec-changes.md`; the spec is re-approved at the plan gate.

| ID | Decision | Owner | Date | Applied in |
|---|---|---|---|---|
| D-12 | (CHK027, option A) A deploying identity is a service principal, never a person. No group or person has standing write access. | Product owner (as security lead) | 2026-12-01 | FR-018, FR-026; Story 3 scenarios 11 and 12 |
| D-13 | (CHK028, option A) The five tags are required on every resource that can carry a tag. The plan lists the exempt resource types. | Product owner (as architect and cost owner) | 2026-12-01 | FR-014; Story 3 scenario 6; SC-005 |
| D-14 | (CHK033, PD-02, PD-03, option A) Private DNS zones with location `global` are accepted (they hold names only). Azure Monitor ingestion over its public endpoint with Entra ID sign-in is accepted in both postures. | Product owner (as security lead and compliance owner) | 2026-12-01 | FR-006, FR-013 |
| D-15 | (CHK002, PD-05) Log retention is 90 days in the UST profile. In a *client* profile it is a setting with no default. | Product owner (as security lead) | 2026-12-01 | FR-016 |
| D-16 | (CHK003, option B) People who read security events are a separate `securityReaders` group per environment and for the mock hub, with read access to that log store only. | Product owner (as security lead) | 2026-12-01 | FR-016, FR-018, FR-025 |
| D-17 | (CHK007, option A) A profile whose mock hub working hours do not cover the working hours of every environment it serves is refused. | Product owner | 2026-12-01 | FR-015; Story 1 scenario 17 |
| D-18 | (CHK008, option B) A profile with two environments of one name, or a repeated entry in `servedEnvironments`, is refused. Repeated access groups are harmless, and several environments of one type are valid in a *client* profile. | Product owner | 2026-12-01 | FR-009; Story 1 scenario 18 |
| D-19 | (CHK014, option B) Budgets are in AUD. The 70% alert is on forecast cost and the 90% alert is on actual cost. | Product owner (as cost owner) | 2026-12-01 | FR-015; Story 3 scenario 7 |
| D-20 | (CHK010, options A and B) Recovery assumes the primary's resources are gone, and a person re-supplies secrets and the certificate. The profile names the recovery-region resource group, key vault and container registry. | Product owner (as architect) | 2026-12-01 | FR-017; Story 3 scenario 10 |
| D-21 | (CHK016, option A) A schema change bumps `schemaVersion`, the check refuses any other version, and the change request lists the profile edits. | Product owner (as tech lead) | 2026-12-01 | FR-004 |
| D-22 | (CHK024, option B) No reader group may be a UST support group. The person who supplies the group values confirms it at deploy time. | Product owner (as security lead) | 2026-12-01 | FR-018 |
| D-23 | (CHK021 and CHK041, option B) The hosting gives the hub's components only the workspace for security events. F-008 owns sending them to CON-13 and is told so. This refines D-02. | Product owner (as architect) | 2026-12-01 | FR-016; Story 3 scenario 9 |
| D-24 | Wording decisions: CHK004 (a person runs the preview before every deploy; drift handling belongs to the deployment feature), CHK006 (client network design is out of scope and recorded against N16), CHK020 (research R-10 is normative), CHK030 (FR-005 lists every rule the check enforces), CHK034 (A-01 reworded), CHK038 (a schema change is a change to rules, not to the templates), CHK039 (scenarios and tests are the measure for FR-007, FR-011, FR-013, FR-016 to FR-018 and FR-021), CHK044 (P-04 accepted), CHK046 (primary-region-down requirements stay with P-05), CHK047 (the new profile fields are `general` configuration; REG-005 does not apply to the UST pilot environment). | Product owner | 2026-12-01 | FR-002, FR-005, FR-007, FR-013, FR-015, FR-023, FR-025; A-01; P-04; Success Criteria; Governance flags |

## User Scenarios & Testing

### User Story 1 - A profile outside Australia, or otherwise unsafe, is refused (Priority: P1)

A platform owner preparing an environment profile runs the profile check before anyone deploys. The check refuses any profile that names a region outside Australia, leaves out a region, holds a secret, or breaks any other rule below, and says which field is wrong.

**Source**: F-011 brief; AZ-02 @ Azure hosting standard v2.7.0; NFR-ARC-02, NFR-AVL-12 @ NFR v1.5.

**Why this priority**: Australian residency is a fixed rule (REG-002). The check is the earliest point a wrong region can be stopped; the allowed-locations policy on the subscription is the last (**Source**: AZ-02).

**Independent Test**: Run the check on a set of synthetic test profiles, each breaking one rule, and on one valid profile. Each broken profile is refused with its reason; the valid one is accepted.

**Acceptance Scenarios**:

1. **Given** a profile whose primary region is `australiaeast`, `australiasoutheast`, `australiacentral` or `australiacentral2` and which meets every other rule, **When** the check runs, **Then** the profile is accepted. **Source**: AZ-02; NFR-ARC-02.
2. **Given** a profile in which any region (primary, recovery, or a region given for a single resource) is any value other than those four, **When** the check runs, **Then** the profile is refused and the result names the field, and the value unless it is shaped like a secret or an identifier (SC-008). **Source**: F-011 brief; AZ-02; NFR-ARC-02; NFR-AVL-12.
3. **Given** a profile with no primary region or no recovery region for an environment, **When** the check runs, **Then** the profile is refused. **Source**: F-011 brief ("every profile must name an Australian region"); NFR-AVL-12.
4. **Given** a profile that contains a password, client secret, access key or connection string, **When** the check runs, **Then** the profile is refused and the value is not printed in the result. **Source**: AZ-05; NFR-SEC-A06 @ NFR v1.5.
5. **Given** a profile of kind *client* that includes the mock hub or any other simulation component, **When** the check runs, **Then** the profile is refused. **Source**: AZ-14; NFR-INT-10 @ NFR v1.5; SIM-MCK-18 @ ISS v1.5; decision D-06.
6. **Given** a profile of kind *UST internal* that does not state it holds synthetic data only, or that has an environment whose type is *Production*, **When** the check runs, **Then** the profile is refused, naming the field. **Source**: baseline manifest decision 6 (synthetic data only); decision D-07 (no *Production* type).
7. **Given** a profile in which two environments name the same resource, **When** the check runs, **Then** the profile is refused, naming both environments. **Source**: AZ-04; NFR-ARC-04 @ NFR v1.5.
8. **Given** a profile with a field the schema does not define, or missing a field the schema requires, **When** the check runs, **Then** the profile is refused, naming the field. **Source**: F-011 brief ("the profile schema, a check that validates a profile"); FR-004.
9. **Given** a profile whose environment, or whose mock hub, has no monthly budget amount or no budget alert recipient, **When** the check runs, **Then** the profile is refused. **Source**: AZ-16; NFR-LIC-04 @ NFR v1.5.
10. **Given** a profile of kind *UST internal* whose mock hub lacks any of the fields FR-003 requires of it (tag values, monthly budget and alert recipients, access groups, security-event destination, recovery region, working hours and time zone, network posture), **When** the check runs, **Then** the profile is refused, naming each missing field. **Source**: FR-003; AZ-07, AZ-15 to AZ-17; NFR-AVL-12.
11. **Given** a profile of kind *UST internal* with an environment named `LIVE-1` whose environment type is *Production*, **When** the check runs, **Then** the profile is refused, naming the environment type field; the refusal depends on the type, not the name. **Source**: decision D-07; FR-003.
12. **Given** a profile of kind *client* with an environment whose network posture is *service-restricted*, **When** the check runs, **Then** the profile is refused, naming the environment and the field. The same posture in a *UST internal* profile is accepted. **Source**: decision D-05; AZ-09; NFR-SEC-N01.
13. **Given** a profile of kind *client* that does not have at least one environment of each type *Development*, *Test*, *UAT* and *Production*, **When** the check runs, **Then** the profile is refused, naming each missing type. **Source**: NFR-ARC-04 @ NFR v1.5; AZ-04.
14. **Given** a profile in which a tenant, subscription, access group, alert recipient or deploying identity field holds a literal value rather than a named reference, or in which any field holds a value shaped like a mailbox address, a mail domain or a tenant or subscription identifier, **When** the check runs, **Then** the profile is refused, naming the field, and the value is not printed. **Source**: decisions D-04, D-11; NFR-SEC-D07.
15. **Given** a profile of kind *client* in which the security-event destination of an environment or the mock hub is a literal value rather than a named reference, **When** the check runs, **Then** the profile is refused, naming the field, and the value is not printed. **Source**: decision D-11; NFR-SEC-L02 @ NFR v1.5.
16. **Given** a profile that still holds a placeholder and also breaks a rule, **When** the check runs, **Then** the result is *refused*, with each reason, and the placeholders are listed as well. **Source**: FR-005.
17. **Given** a profile of kind *UST internal* whose mock hub working hours do not cover the working hours of an environment it serves (a day the environment works that the hub does not, a start later or an end earlier than the environment's, or a different time zone), **When** the check runs, **Then** the profile is refused, naming the mock hub's working hours field and the served environment. **Source**: decision D-17; FR-015.
18. **Given** a profile in which two environments have the same name, or `servedEnvironments` lists one environment twice, **When** the check runs, **Then** the profile is refused, naming both fields. **Source**: decision D-18; FR-009.

---

### User Story 2 - One description of the hosting, any environment from its profile (Priority: P1)

An architect reviews one set of infrastructure code. A platform owner produces the hosting description for an environment by pairing that code with the environment's profile. Moving to a different environment, including a client site later, means supplying a different profile and changing no code.

**Source**: F-011 brief; baseline manifest decision 6; NFR-ARC-10 @ NFR v1.5; AZ-11.

**Why this priority**: This is the reason for the feature. If any environment value is written into the code, a client deployment needs a code change, which the brief and NFR-ARC-10 forbid.

**Independent Test**: Produce the hosting description from the same code with two different synthetic profiles (one of kind *UST internal*, one of kind *client*). Each description carries only its own profile's tenant, subscription, regions, names, sizes, tags and budgets. No code file changes between the two.

**Acceptance Scenarios**:

1. **Given** the infrastructure code and an accepted profile, **When** a person produces the hosting description for one of its environments, **Then** every tenant, subscription, region, resource name, resource size, budget amount, owner, cost centre and alert recipient in the description comes from that profile. **Source**: F-011 brief; NFR-ARC-10.
2. **Given** the infrastructure code (the hosting description templates, as FR-002 defines it), **When** it is searched for a tenant identifier, a subscription identifier, an Azure region, a resource name, a size, a budget amount, an owner or a cost centre, **Then** none is found. The profile schema's lists of allowed values (for example the four region codes) are not part of the search, because they are rules, not environment values. **Source**: F-011 brief ("nothing about a particular environment is written into the code"); NFR-ARC-10.
3. **Given** a second, synthetic profile of kind *client* that passes the check, **When** a hosting description is produced from it, **Then** it is produced from the same code with no code change, and it contains no mock hub. **Source**: F-011 brief; NFR-ARC-10; NFR-INT-10; AZ-14.
4. **Given** a profile that lists several environments, **When** the hosting description is produced for one of them, **Then** that environment has its own resources and shares none with another environment, except the mock hub, which UST internal simulation environments share. **Source**: AZ-04; NFR-ARC-04; SIM-TEN-03, SIM-MCK-02 @ ISS v1.5.
5. **Given** the hosting description for the web app, the backend-for-frontend and the background service, **When** it is reviewed, **Then** it describes no store that holds a copy of business records, and any temporary storage it describes is listed in the plan's storage inventory with its NFR-ARC-12 justification. **Source**: NFR-ARC-12 @ NFR v1.5.
6. **Given** the hosting description, **When** it is reviewed, **Then** it describes no AI service and no platform outside the list in NFR-ARC-03; the mock hub appears only for a profile of kind *UST internal*. **Source**: NFR-ARC-03 @ NFR v1.5; AZ-03.

---

### User Story 3 - The hosting meets the Azure hosting rules (Priority: P1)

The security lead and the architect review the hosting description for one environment and can see that each component signs in with its own managed identity, that only one entry point is published to the internet, that network rules deny by default, and that every resource is tagged, budgeted and observable in Australia.

**Source**: F-011 brief; AZ-05 to AZ-10, AZ-15 to AZ-18 @ Azure hosting standard v2.7.0.

**Why this priority**: These are the security and cost controls the hosting must carry from its first version (NFR-SEC-A06, NFR-SEC-N01, NFR-SEC-N02, NFR-LIC-04).

**Independent Test**: Produce the hosting description from the proposed UST profile (placeholders replaced with synthetic test values) and check each rule below against it with an automated check where one exists, otherwise by the reviewer.

**Acceptance Scenarios**:

1. **Given** the hosting description, **When** it is reviewed, **Then** the web app, the backend-for-frontend, the background service and the mock hub each sign in to Azure and Microsoft services with a managed identity, and no configuration value is a client secret, key, password or connection string. **Source**: AZ-05; NFR-SEC-A06; NFR-ARC-11 @ NFR v1.5.
2. **Given** a secret that cannot be avoided, **When** the hosting description is reviewed, **Then** that secret is held in a key vault in the same environment and read only through the component's managed identity; **and** the mock key is held once, in the mock hub's own key vault, and the mock hub and the custom components of each simulation environment read it only through their own managed identities, each granted read access to that one secret and nothing else in the vault. **Source**: AZ-06; NFR-SEC-A06; SIM-MCK-04 @ ISS v1.5; FR-011.
3. **Given** the hosting description for one environment, **When** it is reviewed, **Then** exactly one entry point is published to the internet, it serves the web app and the backend-for-frontend, and no other component is reachable from the internet except through it. **Source**: AZ-08; NFR-SEC-N01 @ NFR v1.5.
4. **Given** the published entry point, **When** a client connects with a protocol below TLS 1.2, **Then** the connection is refused; **and when** it serves the web app, **Then** the response carries the content security policy the web app defines; **and** every store in the hosting description is encrypted at rest and every route between components uses TLS 1.2 or higher. **Source**: AZ-10; NFR-SEC-D01, NFR-SEC-D08 @ NFR v1.5.
5. **Given** the hosting description, **When** its network rules are listed, **Then** the default is deny, every allowed route is one the plan lists, traffic between components, the key vault and Microsoft services uses private routes where the environment's network posture is *private* and the platform offers them, or service-restricted routes, each listed in the plan, where the posture is *service-restricted*, except that Azure Monitor ingestion uses its public endpoint with Entra ID sign-in in both postures (FR-013), and no route leads to an operational technology, energy-market or customer system. **Source**: AZ-09; NFR-SEC-N01, NFR-SEC-N02 @ NFR v1.5; REG-010; decisions D-05, D-14.
6. **Given** the hosting description, **When** the tag check runs, **Then** every resource that can carry a tag carries the five tags owner, environment, cost centre, feature, and core or client, and the check reports by name any such resource missing one; the resource types that cannot carry a tag are the exempt types the plan lists. **Source**: AZ-15; FO-12 @ FinOps standard v2.7.0; decision D-13.
7. **Given** an environment or the mock hub in the hosting description, **When** it is reviewed, **Then** it has one monthly budget in AUD for the amount in the profile, with an alert at 70% of forecast cost and an alert at 90% of actual cost, both sent to the recipients in the profile. **Source**: AZ-16; NFR-LIC-04; FO-09; decision D-19.
8. **Given** an environment whose type is not *Production*, or the mock hub, **When** it is outside the working hours stated in its profile, **Then** the hosting description scales its components down or stops them, unless the plan records why not. **Source**: AZ-16; FO-13; FR-003 (environment type).
9. **Given** the hosting description from a *UST internal* profile, **When** it is reviewed, **Then** logs, metrics and traces are kept in an Australian region in that environment's own subscription (the mock hub's in the mock hub's subscription); security events go to the log store the profile names for that environment, one per environment and one for the mock hub, each in its own subscription in an Australian region, and no log store is shared between two of them; and the log store has the retention the profile states, with read access for the profile's `securityReaders` groups to that log store only. The hosting gives the hub's components the workspace only; sending the hub's own security events to the security monitoring mock (CON-13) is F-008's. **Source**: AZ-17; NFR-SEC-L02 @ NFR v1.5; DC-13; decisions D-02, D-08, D-15, D-16, D-23.
10. **Given** the hosting description, **When** it is reviewed, **Then** each component exposes a health endpoint, and each environment and the mock hub names a recovery region in Australia, and a recovery-region resource group, key vault and container registry name, from which it can be redeployed from the same code and profile; recovery assumes the primary's resources are gone, and a person re-supplies the secrets and the entry point certificate. **Source**: AZ-18; NFR-AVL-12 @ NFR v1.5; decision D-20.
11. **Given** the hosting description, **When** access for people is reviewed, **Then** every access right to the subscription or its resources is granted to an Entra ID group named in the profile, never to an individual person; no group or person has standing write access, and the hosting description makes no assignment of write access to any group or person, active or eligible; the eligible, time-limited assignments are made by a person in the tenant (decision D-09). The deploying identity is a service principal, not a person (decision D-12). **Source**: AZ-07; NFR-SEC-A05 @ NFR v1.5; FS-ACC-10 @ FS v1.5; decisions D-02, D-09, D-12.
12. **Given** the hosting description for one environment, **When** the rights of its deploying identity are listed, **Then** that identity, a service principal, has rights to that environment's resources only, and to no other environment's resources or the mock hub's; **and** the mock hub's deploying identity, and only it, grants the custom components of each simulation environment read access to the mock key, taking the names of their managed identities from the profile and their principal identifiers from the deploy-time references file. **Source**: AZ-13 (infrastructure part); decisions D-03, D-10, D-12.

---

### User Story 4 - A proposed UST profile, with the mock hub, for a person to place (Priority: P2)

The UST platform owner receives a proposed profile for the UST internal Azure environment. It describes the three simulation environments and the one shared mock hub, with a named reference for every real identifier and a placeholder for every other value a person must supply. The platform owner fills the placeholders, places the profile under `environments/`, and deploys from it, supplying the referenced values from a store outside the repository (decision D-04). The agent never writes `environments/`, never signs in to a tenant and never applies anything.

**Source**: F-011 brief; baseline manifest decision 6; SIM-TEN-03, SIM-MCK-02, SIM-TEN-08 @ ISS v1.5; NFR-ARC-02 @ NFR v1.5; guardrail GR-S10.

**Why this priority**: It is the only profile for the pilot and MVP, and the first real use of Stories 1 to 3. It ranks after them because it depends on the schema and the check.

**Independent Test**: Run the check on the proposed UST profile. It reports *not ready to deploy* and lists every placeholder, and reports no other problem. Replace each placeholder with a synthetic test value and run the check again: the profile is accepted.

**Acceptance Scenarios**:

1. **Given** the proposed UST profile, **When** it is opened, **Then** it is under `infra/`, it is marked *proposed*, its kind is *UST internal*, it states it holds synthetic data only, and it lists the environments SIM-DEV (type *Development*), SIM-INT (type *Test*) and SIM-DEMO (type *UAT*), each with its own resources in an Australian region. **Source**: F-011 brief; decision 6; SIM-TEN-03; AZ-04; type mapping Proposal P-04.
2. **Given** the proposed UST profile, **When** it is opened, **Then** the tenant, each subscription, each access group, each alert recipient and each deploying identity is a named reference; each budget amount, owner and cost centre is a placeholder; and no real identifier, name, address, mailbox address or mail domain appears. **Source**: F-011 brief; decision D-04; AGENTS.md "Never"; NFR-SEC-D07 @ NFR v1.5.
3. **Given** a profile that still holds a placeholder, **When** the check runs, **Then** the result is *not ready to deploy*, listing every placeholder field; a placeholder is never accepted as a real value. **Source**: F-011 brief.
4. **Given** the proposed UST profile, **When** it is opened, **Then** it includes one mock hub, in an Australian region in the mock hub's own subscription, that serves all three simulation environments and runs all mocks from one deployable package. **Source**: SIM-MCK-02; NFR-ARC-02; F-002 spec FR-017.
5. **Given** the mock hub in the hosting description from the UST profile, **When** its network rules are listed, **Then** it has no route from the internet and no route through any environment's published entry point; it is reachable only from the custom components of SIM-DEV, SIM-INT and SIM-DEMO; and any other caller has a route only if the plan lists it. **Source**: decision D-01; AZ-08, AZ-09; NFR-SEC-N01, NFR-SEC-N02 @ NFR v1.5; SIM-MCK-03 @ ISS v1.5.
6. **Given** a developer with no profile, no tenant and no network access to Microsoft, **When** they start the hub's custom components and every mock locally (SIM-LOCAL), **Then** the start succeeds and is ready within five minutes; nothing in this feature makes the local start depend on a profile or a tenant. **Source**: SIM-TEN-08, SIM-ENV-05, SIM-MCK-14 @ ISS v1.5.
7. **Given** the plan for this feature, **When** it is reviewed, **Then** it gives the mock hub's cost estimate, over three years, and names its cost owner, alongside the cost of each environment's hosting, each shown for both network postures, and it lists each new resource type with its cost for a person's approval at G3. **Source**: F-011 brief; NFR-LIC-02, NFR-LIC-03 @ NFR v1.5; FO-01; decision D-05; agent authority matrix "Infrastructure".
8. **Given** the work of this feature, **When** its record is reviewed, **Then** no resource was created, changed or deleted, no tenant was signed in to, and no file under `environments/` was written by the agent. **Source**: F-011 brief ("never applied by an agent"; out of scope); AZ-11; guardrail GR-S10; agent authority matrix "Infrastructure".

### Edge Cases

- **Region written as a display name** (for example "Australia East") or in a different case: refused; the result lists the four allowed values. **Assumption A-02**.
- **Recovery region the same as the primary region**: accepted; no approved source requires them to differ. Recorded for the architect at G3. **Assumption A-03**.
- **A region given for one resource that differs from the environment's region**: allowed only if it is one of the four Australian regions; otherwise refused. **Source**: AZ-02.
- **A placeholder left in a field after a person places the profile**: the check reports *not ready to deploy*; a person must not deploy from it. **Source**: F-011 brief.
- **A profile of kind *client* that names the UST tenant, or a profile of kind *UST internal* that holds client data**: the check cannot see ownership of a tenant; the profile records the declaration, and the person who places the profile confirms it. No client data is placed in the UST environment at any time. **Source**: decision 6; NFR-ARC-01, AZ-01.
- **A profile with no environments**: refused. **Source**: FR-004.
- **An environment of type *Production* in a profile of kind *UST internal***, whatever the environment is named: refused. **Source**: decision D-07 (product owner, under baseline manifest decision 6).
- **A placeholder and a broken rule in the same profile**: the result is *refused*, and the placeholders are listed as well. **Source**: FR-005.
- **A literal identifier or mailbox address where a named reference is required**: refused, naming the field; the value is not echoed. **Source**: decision D-04.
- **A value that looks like a secret inside a free-text field**: refused, and the value is not echoed. **Source**: AZ-05; NFR-SEC-A06; guardrail on printing secrets (A1 rule 9).
- **Hosting description with an AI service**: out of this feature; if a later feature adds one, AZ-03 and NFR-AI-01 apply and the residency check already refuses cross-region deployment types. **Source**: AZ-03; NFR-AI-01.

## Requirements

### Functional Requirements

- **FR-001**: One set of infrastructure code MUST describe the Azure hosting for the web app, the backend-for-frontend and the background service and, for a profile of kind *UST internal*, the mock hub. Every value specific to an environment MUST come from an environment profile. (src: F-011 brief; decision 6 @ baseline manifest; NFR-ARC-10 @ NFR v1.5; AZ-11 @ Azure hosting standard v2.7.0; SIM-MCK-02 @ ISS v1.5)
- **FR-002**: The infrastructure code MUST contain no tenant identifier, subscription identifier, Azure region, resource name, resource size, budget amount, owner, cost centre, alert recipient or access group. Here "infrastructure code" means the hosting description templates that produce the hosting from a profile. The profile schema and the profile check are not infrastructure code in this sense: their lists of allowed values (such as the four region codes in FR-006, or allowed sizes) are rules, not environment values. Extending one of those lists is a change to the rules (a schema change, FR-004), not a change to the templates, so a client profile still needs no change to the templates. (src: F-011 brief; NFR-ARC-10 @ NFR v1.5; decision D-24)
- **FR-003**: An environment profile MUST hold: its kind (*UST internal* or *client*); its tenant; for a *UST internal* profile, the statement that it holds synthetic data only; for a *client* profile, the statement that its subscriptions belong to the client's own tenant; and one or more environments. Each environment MUST hold its name; its environment type, one of *Development*, *Test*, *UAT* or *Production*; its subscription; primary region; recovery region; resource names, including the resource group, key vault and container registry names to use in the recovery region (FR-017); resource sizes, including the log retention in days (FR-016); network posture (*private* or *service-restricted*); monthly budget amount; budget alert recipients; tag values for owner, environment and cost centre; access groups (readers, `securityReaders` and elevation); the destination for security events; its deploying identity; and, for every type other than *Production*, its working hours and time zone. A *UST internal* profile MAY hold one mock hub. A mock hub MUST hold its subscription, primary region, recovery region, name, size, network posture, monthly budget amount, budget alert recipients, tag values for owner, environment and cost centre, access groups, the destination for security events, its deploying identity, and its working hours and time zone. In the proposed UST profile, SIM-DEV, SIM-INT and SIM-DEMO take the types set out in Proposal P-04. (src: F-011 brief; decision 6; decisions D-03 to D-05; AZ-01, AZ-04, AZ-07, AZ-13, AZ-15 to AZ-17; NFR-ARC-01, NFR-ARC-04, NFR-AVL-12, NFR-LIC-04 @ NFR v1.5; SIM-MCK-02 @ ISS v1.5)
- **FR-004**: The feature MUST publish a profile schema that states, for each field, whether it is required, what it means, and which values are allowed. A profile with a field the schema does not define, or missing a required field, MUST be refused. The schema has a `schemaVersion`, and the check accepts only the current one (`1.0.0`). Any change to the schema bumps `schemaVersion`, and the change request that makes it lists the edits every placed profile needs. (src: F-011 brief; decision D-21)
- **FR-005**: A profile check MUST validate one profile against the schema and the rules in FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025 and FR-027 (the rules the check enforces: regions, secrets, kind, resource names, budget, network posture, working hours, log stores, served environments, named references and environment types), and give one of three results: *accepted*, *not ready to deploy* (valid except for placeholders, each listed) or *refused* (each reason naming its field). When a profile both holds placeholders and breaks a rule, the result MUST be *refused*, and the placeholders MUST be listed as well. The check MUST change nothing and need no sign-in. (src: F-011 brief; agent authority matrix "Infrastructure")
- **FR-006**: Every region in a profile (primary, recovery, the mock hub's primary and recovery, or a region for one resource) MUST be exactly one of `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`. A profile with any other region value, or without a primary and a recovery region for every environment and for the mock hub, MUST be refused. The one exception is an Azure private DNS zone, whose location is `global` because it holds names only and no hub data; the hosting description may create such zones, and no other resource may have a location outside the four regions. (src: F-011 brief; AZ-02; NFR-ARC-02, NFR-AVL-12 @ NFR v1.5; REG-002; decision D-14)
- **FR-007**: A profile that contains a password, client secret, access key or connection string MUST be refused, and the check MUST NOT print the value. The shapes the check treats as secrets are those defined in research R-10, which is normative for this requirement. (src: AZ-05; NFR-SEC-A06 @ NFR v1.5; A1 rule 9; decision D-24)
- **FR-008**: A profile of kind *client* that includes the mock hub or any other simulation component MUST be refused (decision D-06). A profile of kind *UST internal* that does not state that it holds synthetic data only MUST be refused (decision 6). A profile of kind *UST internal* with any environment whose environment type is *Production* MUST be refused, whatever the environment is named (decision D-07, a product owner decision under decision 6). (src: AZ-04, AZ-14; NFR-INT-10 @ NFR v1.5; SIM-MCK-18 @ ISS v1.5; baseline manifest decision 6; decisions D-06, D-07)
- **FR-009**: Each environment in a profile MUST have its own resources: a profile in which two environments name the same resource MUST be refused. The mock hub is the only resource shared, and only between environments of a *UST internal* profile. A profile in which two environments have the same name, or in which `servedEnvironments` lists an environment more than once, MUST also be refused. Repeated access groups are harmless and several environments of one type are allowed in a *client* profile, so neither is refused. (src: AZ-04; NFR-ARC-04 @ NFR v1.5; SIM-TEN-03, SIM-MCK-02 @ ISS v1.5; decision D-18)
- **FR-010**: A profile in which an environment or the mock hub has no monthly budget amount or no budget alert recipient MUST be refused. Budget alert recipients MUST be groups or role mailboxes of the organisation that owns the environment, never an individual person and never an address outside that organisation (subject to Proposal P-02). The check cannot see the value behind a reference (FR-025), so the person who supplies the value confirms this at deploy time. (src: AZ-16; NFR-LIC-04 @ NFR v1.5; FO-09; decision D-04)
- **FR-011**: Each of the web app, the backend-for-frontend, the background service and the mock hub MUST sign in to Azure and Microsoft services with a managed identity. No configuration value in the hosting description MAY be a client secret, key, password or connection string. A secret that cannot be avoided MUST be held in a key vault in the same environment and read only through the managed identity. The mock key (SIM-MCK-04) is the one exception to "the same environment": it MUST be held once, in a key vault that belongs to the mock hub. The mock hub reads it to check each call, and the custom components of each simulation environment read it to make calls, each through its own managed identity, granted read access to that one secret only, over a route the plan lists (decision D-01); the mock hub's deploying identity makes the grant to the environments' components (FR-026, decision D-10). (src: AZ-05, AZ-06; NFR-SEC-A06, NFR-ARC-11 @ NFR v1.5; SIM-MCK-04 @ ISS v1.5; G2 review feedback 1)
- **FR-012**: Each environment MUST publish exactly one entry point to the internet, serving the web app and the backend-for-frontend. No other component MAY be reachable from the internet except through that entry point. The entry point MUST refuse protocols below TLS 1.2 and MUST serve the web app with the content security policy the web app defines. Data MUST be encrypted in transit between components and at rest. (src: AZ-08, AZ-10; NFR-SEC-N01, NFR-SEC-D01, NFR-SEC-D08 @ NFR v1.5)
- **FR-013**: Network rules MUST deny by default and allow only the routes the plan lists. Where an environment's or the mock hub's network posture is *private*, traffic between components, the key vault and Microsoft services MUST use private routes wherever the platform offers them. Where the posture is *service-restricted*, that traffic MUST use service-restricted routes, and the plan MUST list each one. A profile of kind *client* with any environment whose posture is not *private* MUST be refused; the environments and the mock hub of a *UST internal* profile MAY be *service-restricted*. No route MAY lead to an operational technology, energy-market or customer system. Azure Monitor ingestion uses its public endpoint with Entra ID sign-in in both postures, because its private route needs a private link scope whose location is `global`; this is accepted, and the plan lists it as a route. A route from the components to the security-event destination of a *client* profile is not described: client network design is out of scope and is recorded against NFR open item N16. (src: AZ-09; NFR-SEC-N01, NFR-SEC-N02 @ NFR v1.5; REG-010; AGENTS.md "Never"; decisions D-05, D-14, D-24)
- **FR-014**: Every resource that can carry a tag, the mock hub's included, MUST carry the tags owner, environment, cost centre, feature, and core or client, with the owner, environment and cost centre values taken from the profile. A resource type that cannot carry a tag is exempt, and the plan lists every exempt type. A tag check MUST report, by name, any resource in the hosting description that can carry a tag and lacks one. (src: AZ-15; FO-12 @ FinOps standard v2.7.0; decision D-13)
- **FR-015**: Each environment and the mock hub MUST have one monthly budget, in AUD, for the amount in its profile, with an alert at 70% of forecast cost and an alert at 90% of actual cost, both sent to the recipients in its profile. Each environment whose type is not *Production*, and the mock hub, MUST scale down or stop outside the working hours in its profile, unless the plan records why not; an environment of type *Production* has no working hours, and a profile that gives it any MUST be refused. The mock hub's working hours MUST cover the working hours of every environment it serves, and a profile in which they do not MUST be refused. (src: AZ-16; NFR-LIC-04 @ NFR v1.5; FO-09, FO-13; decisions D-17, D-19)
- **FR-016**: Logs, metrics and traces MUST be kept in an Australian region in the environment's own subscription (the mock hub's, in the mock hub's subscription). Security events MUST go to the destination named in the profile. In a *UST internal* profile, that destination MUST be one log store per environment, in that environment's own subscription, and one log store for the mock hub, in the mock hub's subscription, each in an Australian region. No log store MAY be shared between environments or with the mock hub. The retention of each log store is a profile setting from 30 to 730 days: the UST profile sets 90 days, and a *client* profile has no default and must state it. People who read security events MUST be the groups the profile names as `securityReaders` for that environment or the mock hub, each given read access to that log store only. The hosting gives the hub's components the workspace only; the code that sends the hub's own security events to the security monitoring mock (CON-13) is F-008's. Each log store is a resource the hosting describes, named in the profile like any other resource; it is not a placeholder. (src: AZ-17; NFR-SEC-L02 @ NFR v1.5; DC-13; decisions D-02, D-08, D-15, D-16, D-23)
- **FR-017**: Each component MUST expose a health endpoint. Each environment and the mock hub MUST be redeployable into its recovery region, in Australia, from the same code and profile, so that a person can test recovery against the recovery time objective of four hours from an outage or data-loss event. Recovery assumes the primary's resources are gone: it does not carry key vault secrets or the entry point certificate, and a person re-supplies them. Because some names are unique across Azure, the profile names the resource group, key vault and container registry to use in the recovery region. (src: AZ-18; NFR-AVL-04, NFR-AVL-12 @ NFR v1.5; decision D-20)
- **FR-018**: Access for people to a subscription or its resources MUST be granted only to Entra ID groups named in the profile, never to an individual person. No group or person MAY hold standing write access; write access MUST be reached only through just-in-time elevation. The hosting description MUST give no group or person a standing write assignment, and MUST make no eligible or active write assignment either: the eligible, time-limited assignments to the named groups are made by a person in the tenant (decision D-09), a tenant-side set-up recorded like the tenant settings of NFR-ARC-02. A deploying identity is a service principal, never a person (decision D-12). No standing access MAY be granted to a support group, meaning a group of UST support administrators (FS-ACC-10): the check cannot see who is in a group, so the person who supplies the group values confirms at deploy time that no named group is one (decision D-22). In a *UST internal* profile, the groups are UST Entra ID groups. (src: AZ-07; NFR-SEC-A05, NFR-SEC-A13 @ NFR v1.5; FS-ACC-10 @ FS v1.5; SIM-ENV-03 @ ISS v1.5; decisions D-02, D-09, D-12, D-16, D-22)
- **FR-019**: The hosting description MUST describe no store that holds a copy of business records, no AI service, and no platform outside NFR-ARC-03. Temporary storage, where needed, MUST be listed in the plan's storage inventory with its NFR-ARC-12 justification. (src: NFR-ARC-03, NFR-ARC-12 @ NFR v1.5; AZ-03)
- **FR-020**: The feature MUST deliver a proposed profile of kind *UST internal*, written under `infra/` and marked *proposed*, that states it holds synthetic data only and lists the environments SIM-DEV, SIM-INT and SIM-DEMO, each with its own resources in an Australian region. Every tenant, subscription, access group, alert recipient and deploying identity MUST be a named reference (FR-025). Every budget amount, owner and cost centre, for each environment and the mock hub, MUST be a placeholder. Nothing else is a placeholder: resource names, sizes, regions, network posture, working hours and the security-event log stores (one per environment and one for the mock hub, FR-016) are proposed values. It MUST contain no real identifier, name, address, mailbox address or mail domain. (src: F-011 brief; decision 6; decision D-04; SIM-TEN-03 @ ISS v1.5; AGENTS.md "Never"; NFR-SEC-D07 @ NFR v1.5)
- **FR-021**: The proposed UST profile MUST include one mock hub in an Australian region in the mock hub's own subscription, serving all three simulation environments and running all mocks from one deployable package. The mock hub MUST be private: it MUST have no route from the internet and no route through any environment's published entry point, and MUST be reachable only from the custom components of SIM-DEV, SIM-INT and SIM-DEMO. Any other caller, such as a flow calling a mock through a Power Platform custom connector, MUST have a route only if the plan lists it. (src: SIM-MCK-02, SIM-MCK-03 @ ISS v1.5; NFR-ARC-02, NFR-SEC-N01, NFR-SEC-N02 @ NFR v1.5; AZ-08, AZ-09; F-002 spec FR-017; decisions D-01, D-06)
- **FR-022**: Nothing in this feature MAY make the local start of the hub's custom components and mocks (SIM-LOCAL) depend on a profile, a tenant or network access to Microsoft, or delay it past the five-minute readiness target. (src: SIM-TEN-08, SIM-ENV-05, SIM-MCK-14 @ ISS v1.5; F-002 decision D-01)
- **FR-023**: No agent MAY apply, deploy or destroy any resource, sign in to any tenant, or write under `environments/`. A person places a profile under `environments/`, supplies the referenced values from a store outside the repository, runs the preview of changes before every deploy, decides what to apply, and deploys. This feature detects no drift (a resource changed outside the code) and handles no failed or half-applied deployment; both belong to the deployment feature (decision D-03). Every resource type in this feature is new, so the plan MUST list each new resource type with its cost for a person's approval at G3. (src: F-011 brief; AZ-11, AZ-13; guardrail GR-S10; agent authority matrix "Infrastructure" (ask first for any new resource type and any cost change above the threshold); decision D-04)
- **FR-024**: The plan MUST give a three-year cost estimate for each environment's hosting and for the mock hub, each line with a proposed build or run class, and MUST name the cost owner of each. For the UST simulation environments and the mock hub, the cost model MUST show the cost of both network postures, *private* and *service-restricted*. (src: F-011 brief; NFR-LIC-02, NFR-LIC-03, NFR-LIC-04 @ NFR v1.5; FO-01, FO-05; decision D-05)
- **FR-025**: In a profile, the tenant, each subscription, each access group (readers, `securityReaders` and elevation), each budget alert recipient, each deploying identity and each entry point host name MUST be a named reference, not the real value. In a profile of kind *client*, the security-event destination of each environment and of the mock hub is a named reference too (in a *UST internal* profile it is the log store of FR-016, a resource named in the profile). A person supplies the value behind each reference at deploy time from a store outside the repository. The check MUST validate that every such field holds a reference in the form the schema defines, and MUST refuse, without printing the value, a profile in which any such field holds a literal value or any field holds a value shaped like a mailbox address, a mail domain or a tenant or subscription identifier. No real identifier, mailbox address or mail domain is committed to the repository. The shapes of a mailbox address, a mail domain, a tenant or subscription identifier and a secret are those defined in research R-10, which is normative for this requirement and for FR-007; owner, cost-centre and other label text that is not shaped like one of them is not refused. (src: decisions D-04, D-11, D-16, D-24; AGENTS.md "Never"; NFR-SEC-D07, NFR-SEC-L02 @ NFR v1.5; DC-02)
- **FR-026**: The hosting description for an environment MUST give the deploying identity named in that environment's profile rights to that environment's resources only, and the mock hub's deploying identity rights to the mock hub only, except for one grant: the mock hub's deploying identity grants the custom components of each simulation environment read access to the mock key (FR-011). A deploying identity is a service principal, never a person (decision D-12). The one cross-boundary grant is made by the mock hub's deploying identity: it grants the custom components of each simulation environment read access to the mock key (FR-011), taking the names of their managed identities from the profile and their principal identifiers from the deploy-time references file (`componentPrincipals`), and no other deploying identity makes that grant. The deployment pipeline that uses these identities is not part of this feature. (src: AZ-13 (infrastructure part); SIM-MCK-04 @ ISS v1.5; decisions D-03, D-10, D-12)
- **FR-027**: A profile of kind *client* MUST have at least one environment of each type *Development*, *Test*, *UAT* and *Production*; a profile that lacks one MUST be refused, naming each missing type. A *UST internal* profile is not held to this rule: under decision 6 and decision D-07 it holds simulation environments only and no *Production* type. (src: NFR-ARC-04 @ NFR v1.5; AZ-04; decision 6; decision D-07)

### Key Entities

- **Environment profile**: The setting that says where the product runs: kind, tenant, synthetic-only or client-ownership statement, environments and, for UST internal, the mock hub. **Source**: F-011 brief; decision 6.
- **Environment (in a profile)**: One of the separate places the components run, with its own environment type, subscription, regions, resource names, sizes, network posture, budget, tag values, access groups, security-event destination, deploying identity and working hours. **Source**: AZ-04; NFR-ARC-04; SIM-TEN-03.
- **Environment type**: *Development*, *Test*, *UAT* or *Production*; the rules on Production and on working hours depend on it, never on the environment's name. **Source**: NFR-ARC-04; AZ-04.
- **Named reference**: A name in the profile that stands for a real identifier (tenant, subscription, access group, alert recipient, deploying identity). A person supplies the value at deploy time from a store outside the repository. **Source**: decision D-04.
- **Mock hub**: The one deployable package that runs all mocks, shared by the UST simulation environments; the baseline's name for the "shared mock service host". It carries the same profile fields as an environment wherever a rule applies (FR-003). **Source**: SIM-MCK-02.
- **Profile schema**: The published definition of what a profile may and must hold. **Source**: F-011 brief.
- **Profile check result**: *accepted*, *not ready to deploy* (with the placeholders listed), or *refused* (with each reason and field). **Source**: F-011 brief; FR-005.
- **Hosting description**: What the infrastructure code produces for one environment from one profile, for a person to preview and deploy. **Source**: AZ-11.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of test profiles that name a region outside the four Australian regions, in any region field, or that leave out a primary or recovery region, are refused, each with a reason naming the field. The test set includes every non-Australian region in the repository's residency check list. (src: FR-006; AZ-02; NFR-ARC-02)
- **SC-002**: From the same infrastructure code, two different synthetic profiles produce two hosting descriptions that differ only in values taken from their profiles, with zero code files changed between the two. (src: FR-001, FR-002; NFR-ARC-10)
- **SC-003**: A search of the infrastructure code (the hosting description templates, FR-002) finds zero tenant identifiers, subscription identifiers, region names, resource names, sizes, budget amounts, owners, cost centres, alert recipients or access groups. (src: FR-002)
- **SC-004**: The check on the proposed UST profile reports *not ready to deploy*, lists all 12 of its placeholders (budget amount, owner and cost centre for each of SIM-DEV, SIM-INT, SIM-DEMO and the mock hub), and reports zero other problems; with synthetic test values in place of the placeholders, it reports *accepted*. (src: FR-005, FR-020)
- **SC-005**: In the hosting description for each environment, 100% of resources that can carry a tag carry all five tags (the exempt types are those the plan lists), there is exactly one monthly budget with an alert at 70% of forecast cost and an alert at 90% of actual cost, and there is exactly one published entry point, with no component reachable from the internet except through it. (src: FR-012, FR-014, FR-015; decisions D-13, D-19)

FR-007, FR-011, FR-013, FR-016, FR-017, FR-018 and FR-021 have no separate success criterion. Their acceptance scenarios and the tests that cover them are the measure (decision D-24).
- **SC-006**: 100% of test profiles of kind *client* that include the mock hub, that have an environment whose network posture is not *private*, or that lack one of the four environment types are refused; 100% of test profiles of kind *UST internal* with an environment of type *Production*, whatever its name, are refused. (src: FR-008, FR-013, FR-027; NFR-INT-10)
- **SC-007**: Zero resources created, changed or deleted, zero tenant sign-ins and zero agent writes under `environments/` during this feature's work. (src: FR-023)
- **SC-008**: 100% of test profiles with a literal value in a reference field (the security-event destination of a *client* profile included), or a value shaped like a mailbox address, a mail domain or a tenant or subscription identifier in any field, are refused, and zero of those values appear in the check's output. (src: FR-025)

## Assumptions

- **A-01 — F-002 and F-001 dependencies**: F-002 provides the mock package that the mock hub runs and the local start command (SIM-LOCAL); F-001 provides `infra/` and the check pipeline. This feature does not rebuild either. F-002 does not yet provide a container image definition for the mock package, a `/health` endpoint on it, or a key vault read of the mock key by managed identity, and no feature builds them yet. None blocks this feature, because the description takes an image reference at deploy time; the product owner lists the three items at the next replanning (decision D-24). (src: F-002 spec FR-017 for F-002; `features.yml` F-011 `depends_on: [F-001]` for F-001.)
- **A-02 — Region values are exact**: A region is accepted only in the four lower-case code forms in AZ-02. A display name such as "Australia East" is refused with the allowed values listed. No approved source allows other forms; this is the safer reading.
- **A-03 — Recovery region may equal the primary**: No approved source requires the recovery region to differ from the primary. The check does not require it; the architect decides at G3 whether the UST profile proposes a different one.
- **A-04 — Content security policy content**: The content of the content security policy belongs to the web app (F-010). This feature makes the entry point serve it.
- **A-05 — Mock package and the agent authority matrix**: No longer an assumption. Confirmed at the G2 review as decision D-06.

## Scope coverage (governed-sdd)

Every ID the brief claims (AZ-01 to AZ-18) and every baseline ID this spec cites is listed.

| ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason, or the feature that carries it |
|---|---|---|---|---|
| AZ-01 | Azure hosting standard v2.7.0 | In, for *client* profiles | FR-003; Edge case "client profile that names the UST tenant" | The UST pilot runs in UST's environment under decision 6; a *client* profile records that its subscriptions are in the client's tenant. Client environments themselves are out of scope (brief) |
| AZ-02 | Azure hosting standard v2.7.0 | In | FR-006; Story 1 scenarios 1 to 3; SC-001 | The allowed-locations policy on the subscription is applied by a person at deployment |
| AZ-03 | Azure hosting standard v2.7.0 | Out | FR-019 (no AI service); Story 2 scenario 6 | No AI service is hosted by this feature. Carried by F-019 (assistant connector and AI controls) |
| AZ-04 | Azure hosting standard v2.7.0 | In | FR-003 (environment type), FR-008, FR-009, FR-027; Story 1 scenarios 7, 11 and 13; Story 2 scenario 4 | - |
| AZ-05 | Azure hosting standard v2.7.0 | In | FR-007, FR-011; Story 1 scenario 4; Story 3 scenario 1 | - |
| AZ-06 | Azure hosting standard v2.7.0 | In | FR-011; Story 3 scenario 2 | Rotation of the secrets is an operating task for a person |
| AZ-07 | Azure hosting standard v2.7.0 | In, partly | FR-018; Story 3 scenario 11 | Group-only access, no standing write access, and write access only through just-in-time elevation are in (D-02). The eligible, time-limited assignments to the named groups are made by a person in the UST tenant, not by the hosting description (D-09); a tenant-side set-up for the product owner at the next replanning (P-06). F-008 carries CON-14 only |
| AZ-08 | Azure hosting standard v2.7.0 | In | FR-012, FR-021; Story 3 scenario 3; Story 4 scenario 5; SC-005 | The mock hub is private (D-01) |
| AZ-09 | Azure hosting standard v2.7.0 | In | FR-013; Story 1 scenario 12; Story 3 scenario 5 | Network posture per environment (D-05) |
| AZ-10 | Azure hosting standard v2.7.0 | In | FR-012; Story 3 scenario 4 | Policy content is F-010's (A-04) |
| AZ-11 | Azure hosting standard v2.7.0 | In | FR-001, FR-023; Story 2; Story 4 scenario 8 | - |
| AZ-12 | Azure hosting standard v2.7.0 | Out | None | Needs a deployment pipeline; applying is out of scope for F-011 (D-03). Carried by a deployment feature the product owner adds at the next replanning |
| AZ-13 | Azure hosting standard v2.7.0 | In, partly | FR-023, FR-026; Story 3 scenario 12; Story 4 scenario 8 | Agents never deploy, and each environment's deploying identity has rights to that environment only (in). The pipeline that uses the identity is carried by the deployment feature added at the next replanning (D-03) |
| AZ-14 | Azure hosting standard v2.7.0 | In | FR-008; Story 1 scenario 5; Story 2 scenario 3; SC-006 | - |
| AZ-15 | Azure hosting standard v2.7.0 | In | FR-014; Story 3 scenario 6; SC-005 | AZ-15 says "every" resource; this feature reads it as every resource that can carry a tag (D-13). A note goes to the standard's owner (`checklists/open-items.md`) |
| AZ-16 | Azure hosting standard v2.7.0 | In | FR-010, FR-015; Story 1 scenario 9; Story 3 scenarios 7 and 8 | Budget amounts are supplied by a person (NFR open item N25) |
| AZ-17 | Azure hosting standard v2.7.0 | In, partly | FR-016; Story 3 scenario 9 | One log store per environment and one for the mock hub, none shared (D-08), with its retention (D-15) and a `securityReaders` group (D-16), are in. The hosting gives the hub's components the workspace only; F-008 owns sending the hub's own security events to CON-13 and is told so (D-23) |
| AZ-18 | Azure hosting standard v2.7.0 | In, partly | FR-017; Story 3 scenario 10 | Testing recovery against the four-hour objective is run by a person; evidence at F-036 (pilot readiness) |
| Decision 6 | Baseline manifest | In | FR-003, FR-008, FR-020; Story 1 scenario 6; Story 4 scenarios 1 and 2 | - |
| Decisions D-01 to D-11 | This spec, G2 reviews 2026-12-01 | In | As listed in the decisions table | - |
| NFR-ARC-01 | NFR v1.5 | In, for *client* profiles | FR-003 | Client environments are out of scope (brief); decision 6 says NFR-ARC-01 still applies to any client deployment |
| NFR-ARC-02 | NFR v1.5 | In | FR-006, FR-021; Story 1; Story 4 scenario 4 | The Power Platform and SharePoint parts of NFR-ARC-02 are tenant settings, not Azure hosting. A person makes them in sandbox mode (ISS v1.5 section 11.1, steps 2 and 3); no feature in `features.yml` carries tenant scripts (F-043 lists them out of scope). Raised in the G2 pack |
| NFR-ARC-03 | NFR v1.5 | In | FR-019; Story 2 scenario 6 | - |
| NFR-ARC-04 | NFR v1.5 | In, partly | FR-003 (environment type), FR-009, FR-027; Story 1 scenarios 7 and 13; Story 2 scenario 4 | A *client* profile must hold the four environments. The UST profile holds three simulation environments and no Production (decision 6, D-07). Masking of copies to Test or UAT applies to client data; there is none in the UST environment (decision 6), and copying data is not a hosting function |
| NFR-ARC-05 | NFR v1.5 | Out | None | Same artefact version per environment needs the deployment pipeline. Carried by the deployment feature the product owner adds at the next replanning (D-03) |
| NFR-ARC-10 | NFR v1.5 | In | FR-001, FR-002; Story 2; SC-002, SC-003 | - |
| NFR-ARC-11 | NFR v1.5 | In, partly | FR-011; Story 3 scenario 1 | The web app's own code is F-010 |
| NFR-ARC-12 | NFR v1.5 | In | FR-019; Story 2 scenario 5 | - |
| NFR-AVL-04 | NFR v1.5 | In, partly | FR-017 | Evidence of the four-hour recovery time objective is a person-run redeploy test at F-036 |
| NFR-AVL-12 | NFR v1.5 | In, partly | FR-006, FR-017; Story 1 scenario 3; Story 3 scenario 10 | The recovery region in Australia is in. "No confirmed record lost or changed, and users told the hub is unavailable" is behaviour of the custom services: telling users is the web app shell (F-010); not losing a confirmed record is the record store connector (F-005) and background service (F-012), as Proposal P-05. Evidence at F-036 |
| NFR-SEC-A05 | NFR v1.5 | In, partly | FR-018; Story 3 scenario 11 | No standing write access and elevation-only write access are in (D-02). Making the eligible assignments is a tenant-side set-up done by a person (D-09, P-06); F-008 carries CON-14 only |
| NFR-SEC-A13 | NFR v1.5 | In, partly | FR-018 | Access through groups is in. Managing groups, access reviews and privileged access with the licensed identity features is a tenant-side set-up done by a person (D-09, P-06); F-008 carries CON-14 only |
| NFR-SEC-A06 | NFR v1.5 | In | FR-007, FR-011; Story 1 scenario 4; Story 3 scenarios 1 and 2 | - |
| NFR-SEC-D01 | NFR v1.5 | In | FR-012; Story 3 scenario 4 | - |
| NFR-SEC-D07 | NFR v1.5 | In | FR-020, FR-025; Story 1 scenarios 14 and 15; Story 4 scenario 2; SC-008 | Mail-domain-shaped values and a literal client security-event destination are refused (D-11) |
| NFR-SEC-D08 | NFR v1.5 | In, partly | FR-012; Story 3 scenario 4 | Policy content: F-010 |
| NFR-SEC-L02 | NFR v1.5 | In, partly | FR-016; Story 3 scenario 9 | UST reading decided (D-02). Sending the hub's security events: F-008 (CON-13) |
| NFR-SEC-N01 | NFR v1.5 | In | FR-012, FR-013, FR-021; Story 1 scenario 12; Story 3 scenarios 3 and 5; Story 4 scenario 5 | Network design for a client site is NFR open item N16 |
| NFR-SEC-N02 | NFR v1.5 | In | FR-013, FR-021; Story 3 scenario 5; Story 4 scenario 5 | - |
| NFR-LIC-02 | NFR v1.5 | In | FR-024; Story 4 scenario 7 | Includes the cost of both network postures (D-05) |
| NFR-LIC-03 | NFR v1.5 | In | FR-024; Story 4 scenario 7 | - |
| NFR-LIC-04 | NFR v1.5 | In | FR-010, FR-015, FR-024; Story 1 scenario 9; Story 3 scenario 7 | - |
| NFR-INT-10 | NFR v1.5 | In | FR-008; Story 1 scenario 5; SC-006 | - |
| NFR-AI-01 | NFR v1.5 | Out | FR-019 | No AI service in this feature; carried by F-019 |
| SIM-MCK-02 | ISS v1.5 | In | FR-021; Story 4 scenario 4 | Only in UST internal simulation environments (D-06) |
| SIM-MCK-03 | ISS v1.5 | In, reachability only | FR-021; Story 4 scenario 5 | The connector address setting is F-002's. A flow's route to the hub exists only if the plan lists it (D-01) |
| SIM-MCK-04 | ISS v1.5 | In | FR-011; Story 3 scenario 2 | Where the key is held, who reads it and who grants the read access (the mock hub's deploying identity, D-10) is in. The key itself is F-002's |
| SIM-MCK-14 | ISS v1.5 | In | FR-022; Story 4 scenario 6 | The start command is F-002's |
| SIM-MCK-18 | ISS v1.5 | In | FR-008; Story 1 scenario 5 | - |
| SIM-TEN-03 | ISS v1.5 | In, Azure part | FR-020; Story 4 scenario 1 | The Power Platform environments are tenant settings made by a person in sandbox mode (ISS v1.5 section 11.1, step 3); no feature carries them, as for NFR-ARC-02 |
| SIM-TEN-08 | ISS v1.5 | In | FR-022; Story 4 scenario 6 | - |
| SIM-ENV-03 | ISS v1.5 | In, partly | FR-018; Story 3 scenario 11 | Subscription access through UST groups is in (D-02). Read-only demo accounts for client viewers are tenant accounts, not Azure hosting |
| SIM-ENV-05 | ISS v1.5 | In | FR-022; Story 4 scenario 6 | SIM-LOCAL is not hosted by this feature; the rule is that nothing here makes it need a profile or a credential |
| FS-ACC-10 | FS v1.5 | In, partly | FR-018; Story 3 scenario 11 | The eligible assignments are a tenant-side set-up done by a person (D-09, P-06). F-008 carries CON-14 only |
| FO-01, FO-05, FO-09, FO-12, FO-13 | FinOps standard v2.7.0 | In | FR-014, FR-015, FR-024; Story 3 scenarios 6 to 8; Story 4 scenario 7 | FO-12 says "every" resource; read as in AZ-15 (D-13) |
| DC-02 | Data classification and privacy standard v2.4.0 | In | FR-025; Data and classification | The new profile fields are `general` configuration (D-24). A placed profile holds named references only, so it may be kept in the repository |
| DC-13 | Data classification and privacy standard v2.4.0 | In | FR-016; Story 3 scenario 9 | - |
| REG-002, REG-005, REG-010 | Domain overlay applicability 2.4.0 | REG-002 and REG-010 in; REG-005 does not apply to the UST pilot | FR-006, FR-013 | REG-005 does not apply to the UST internal environment of the pilot, which holds synthetic data only (D-24). Whether it applies to a client deployment is confirmed with the client before release (G7) |
| Applying anything to a subscription | F-011 brief | Out | FR-023 | Done by a person |
| Client environments | F-011 brief | Out | FR-003 supports a *client* profile; none is written | A person adds a client's profile later |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Platform owner (UST, for the pilot) | Fills the placeholders, places the profile under `environments/`, runs the profile check and any preview, and deploys. **Source**: F-011 brief; guardrail GR-S10. | No hub records. Access to the UST subscription through a group (FR-018). |
| Architect | Reviews the infrastructure code, the schema and the proposed profile. **Source**: Azure hosting standard owner; AZ-11. | No hub records. |
| Security lead | Reviews the entry point, network rules, identities and access groups. **Source**: NFR-SEC-N01, NFR-SEC-N02. | No hub records. |
| Compliance owner | Approves the Australian region for the UST profile and the mock hub at G3. **Source**: F-002 plan (shared-host region approval at F-011 G3); REG-002. | No hub records. |
| Cost owner (product owner) | Supplies budget amounts and owns the hosting and mock hub costs. **Source**: F-002 cost model; NFR-LIC-04; NFR open item N25. | No hub records. |
| Coding agent | Writes the infrastructure code, schema, checks and the proposed profile under `infra/`. Never applies, never signs in, never writes `environments/`. Every resource type in this feature is new, so under the authority matrix "Infrastructure" row (ask first for any new resource type or cost change above the threshold) the plan lists each new resource type and its cost for a person's approval at G3. **Source**: FR-023; agent authority matrix. | No tenant credential (guardrail GR-S10). |

## Data and classification

This feature handles no hub records. It adds configuration fields.

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Profile kind, environment names and types, regions, resource names (recovery-region names included) and sizes (log retention included), network posture, working hours | `general` (decided, D-24; DC-02) | New | No |
| Named references to the tenant, subscriptions, access groups (readers, `securityReaders`, elevation), alert recipients, deploying identities and entry point host names | `general` (decided, D-24; DC-02). Only the reference name is in the repository; the real value stays in a store outside it (D-04). A placed profile holds named references only, so it may be kept in the repository | New | No |
| Real values behind those references | Classified by the compliance owner (D06 under DC-02); never in the repository (D-04) | New | Only if a person is named (P-02 says never) |
| Owner and cost centre tag values | `general` if each names a role, team or cost centre; never a person or mailbox address (P-02, FR-025) | New | No |
| Security-event destination (UST log stores, one per environment and one for the mock hub; for a *client* profile, a named reference) | `security` (decided, D-24) | New | No |
| Logs, metrics and traces kept by the hosting | `security`; record IDs only, no `general-personal` or `opinion` content (DC handling table) | Existing classes | No |

**Source**: Data classification and privacy standard v2.4.0 (classes, DC-02, DC-13); NFR-SEC-D07.

## Integration touchpoints

This feature builds no connector and exchanges nothing with any backend.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| None added | None added | - | - | - | - |
| SYS-011 Security monitoring tool (reference only) | CON-13 | Out, from the hub | Hub security events; delivered by F-008, not this feature | `security` | Per F-008 |
| All 26 backends' mocks (reference only) | CON-01 to CON-26 mocks | - | The mock hub hosts the F-002 mock package; no mock behaviour is added | Synthetic only | Simulated only; never at a client (NFR-INT-10) |

**Source**: integration-catalogue.yaml v2.7.0; SIM-MCK-02, SIM-MCK-13 @ ISS v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-ARC-02 | Azure resources in Australian regions only, enforced by policy on the subscription. |
| NFR-ARC-03 | Only the listed platform; mocks are simulation only. |
| NFR-ARC-04 | Each environment has its own Azure resources. |
| NFR-ARC-10 | Custom components hold no client-specific value; client values are configuration. |
| NFR-ARC-11 | The web app holds no secret, key or application-only permission. |
| NFR-ARC-12 | Custom services hold no copy of business records. |
| NFR-AVL-04 | Recovery time objective: four hours. |
| NFR-AVL-12 | Recovery region in Australia. |
| NFR-SEC-A05 | Privileged access is just-in-time, time-limited, approved and logged. |
| NFR-SEC-A06 | Managed identities; secrets only from a key vault. |
| NFR-SEC-A13 | Groups and privileged access through the licensed identity features. |
| NFR-SEC-D01 | TLS 1.2 or higher in transit; encryption at rest. |
| NFR-SEC-D07 | Test data is synthetic. |
| NFR-SEC-D08 | The web app is served with a content security policy. |
| NFR-SEC-L02 | Logs go to the client's security monitoring tool. |
| NFR-SEC-N01 | One published entry point; private routes where offered. |
| NFR-SEC-N02 | Deny-by-default network rules. |
| NFR-LIC-02, NFR-LIC-03 | Azure hosting and mock hosting are listed with three-year cost. |
| NFR-LIC-04 | Monthly budget per environment with alerts at 70% and 90%; each cost recorded as build or run. |
| NFR-INT-10 | Mock services are never deployed to a client environment. |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | No | No surface for records is added. The feature does set hosting regions and log locations, so the residency part of the ring-fencing and residency assessment (D14) is still prepared before G3, for the compliance owner's region approval (F-002 plan; REG-002). |
| Scores, ranks, profiles or records opinion about a person | No | Nothing about a person is scored or recorded. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | No | No connector is built or called. The mock hub hosts the existing F-002 mock package. |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use; nothing is applied. |
| The web app would call a service directly, not through the backend-for-frontend | No | No call is added. |
| Sends anything to a person or system outside the organisation | No | Budget alerts go only to groups or role mailboxes of the organisation that owns the environment (FR-010, subject to P-02). Security events stay in the UST log stores and the CON-13 mock (D-02, D-08). |
| Adds an AI behaviour, source or agent | No | No AI behaviour, source or agent, and no AI service resource (FR-019). The coding agent writes the code, as in every feature; nothing produced by an AI is used as product data. |
| Adds a licence, service or usage charge | Yes | Azure hosting for three simulation environments and the mock hub. Cost model (D13) with a three-year estimate and cost owner per line before G3 (FR-024). |
| Touches a regulatory obligation | Yes | REG-002 (data sovereignty) and REG-010 (no route to operational technology or market systems) apply. REG-005 (critical-infrastructure security) does not apply to the UST internal environment of the pilot, which holds synthetic data only; whether it applies to a client deployment is confirmed with the client before release (D-24). |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002 provides the mock package and local start; F-001 provides `infra/` and the check pipeline. F-002 lacks an image definition, `/health` and a key vault read of the mock key; the product owner lists them at the next replanning. | Architect | G3 |
| A-02 | Assumption | Regions accepted only in the four exact code forms. | Compliance owner | G3 |
| A-03 | Assumption | A recovery region may equal the primary; the check does not require a difference. | Architect | G3 |
| A-04 | Assumption | Content security policy content belongs to F-010. | Architect | G3 |
| A-05 | Decided | Confirmed at G2 as decision D-06; no longer an assumption. | Product owner (as security lead) | Decided 2026-12-01 |
| P-01 | Proposal | Add "environment profile", "mock hub", "environment type" and "named reference" to the glossary. The glossary currently holds placeholders only. | Glossary term owners | Before G3 |
| P-02 | Proposal | Owner, alert recipients and access groups in a profile name groups or role mailboxes, never individual people. | Compliance owner | G3 |
| P-03 | Proposal | The UST profile proposes `australiaeast` as primary and `australiasoutheast` as recovery region for each environment and the mock hub. A proposal only; the compliance owner approves the region at G3. | Compliance owner | G3 |
| P-04 | Decided | In the UST profile, SIM-DEV has type *Development* (build), SIM-INT type *Test* (integration test) and SIM-DEMO type *UAT* (showcase to invited client viewers). No source maps them; the names come from SIM-TEN-03. Accepted at the plan gate (decision D-24). | Product owner | Decided 2026-12-01 |
| P-05 | Proposal | The rest of NFR-AVL-12 is carried by F-010, F-005 and F-012, as the coverage table says. The requirements for the primary region being down stay with those features (decision D-24). | Product owner | Next replanning |
| Q1 to Q5 | Decided | Decided at the G2 review as D-01 to D-05; see the decisions table. | Product owner | Decided 2026-12-01 |
| D-08 to D-11 | Decided | Decided at the second G2 review; see the second decisions table. | Product owner | Decided 2026-12-01 |
| P-06 | Proposal | Tenant-side set-up for the product owner at the next replanning: (1) the eligible, time-limited assignments of just-in-time elevation to the named groups in the UST tenant (D-09); (2) the Power Platform and SharePoint parts of NFR-ARC-02 and SIM-TEN-03. No feature in `features.yml` carries either. | Product owner | Next replanning |
| P-07 | Proposal | List for the product owner at the next replanning, each to be given a feature ID then: (1) the deployment feature (D-03: AZ-12, the pipeline part of AZ-13, NFR-ARC-05, drift and half-applied deployments); (2) the mock package items (container image definition, `/health` endpoint, key vault read of the mock key); (3) the tenant-side access set-up (P-06); (4) the backend-for-frontend feature, which has no ID yet. | Product owner | Next replanning |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-011 brief, 2026-12-01 (same text as `features.yml` F-011) | Not a file |
| `features.yml` | Roadmap, F-011 entry | `9dd2af7a712e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/technology-radar.yaml` | Unversioned | `9f509be5d13a` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/agentic/agent-authority-matrix.md` | 2.7.0 | `66d11203c91d` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `specs/002-connector-framework-and-mock/spec.md` | F-002 approved spec | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 approved plan | `03b84aa6cf4f` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd 2.7.0 | `b68c85187c06` |
| `specs/011-azure-hosting-as-code/review/spec-feedback-1.md` | G2 feedback 1 (decisions D-01 to D-07), 2026-12-01 | `b9ead13378a7` |
| `specs/011-azure-hosting-as-code/review/spec-feedback-2.md` | G2 feedback 2 (decisions D-08 to D-11), 2026-12-01 | `d48a68b0dc22` |
| `specs/011-azure-hosting-as-code/reviews/spec-review.md` | Independent review, pass 2 | `227ee398d6d2` |
| `specs/011-azure-hosting-as-code/review/plan-feedback-1.md` | G3 feedback 1 (decisions D-12 to D-24), 2026-12-01 | Not hashed (a person's note) |

## Gate status

G2: not approved (filled only by the approval record)

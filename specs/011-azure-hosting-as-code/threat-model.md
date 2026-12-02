# Threat model (D04): Azure Hosting as Code (F-011)

**Status:** draft for the security lead at G3. Each control has a test (`test-strategy.md`) or a
sandbox check (`research.md` R-13) with a pass and a fail criterion.

## Scope and data flows

Updated after G3 feedback 1 (2026-12-01): T-16 to T-18 and P-04 are new; T-08 and the residual risks are
revised.

**Components:** profile check and describe step (developer workstation or CI runner); profile files
(`infra/profiles/`, `environments/`); deploy-time references file (outside the repository); per
environment: Application Gateway (entry point), Container Apps environment and three container
apps, key vault, container registry, Log Analytics workspace and Application Insights, budget; the
mock hub (UST only); deploying identities; people's groups.

**Trust boundaries:** B1 internet ↔ entry point; B2 entry point ↔ components; B3 components ↔ Azure
services (key vault, registry, Monitor, Entra ID); B4 simulation environment ↔ mock hub (private
endpoints); B5 repository ↔ references store (a person carries values across at deploy time);
B6 person ↔ subscription (just-in-time elevation).

**Data classes (spec "Data and classification", D06 pending):** profile fields `general` (proposal);
security events and logs `security`; mock key `security`; no hub record, `general-personal` or
`opinion` data in any flow this feature adds.

**External services:** Azure Resource Manager (used only by a person), Entra ID, Azure Monitor.

## Security threats (STRIDE per element)

| ID | Element | Threat | Likelihood | Impact | Control | Test / evidence (pass / fail) | Owner |
|---|---|---|---|---|---|---|---|
| T-01 | Profile | Tampering: a region outside Australia is set (by mistake or on purpose) | Medium | High (REG-002) | Schema enum; per-resource region rule; `check_residency.py` on `infra/`; allowed-locations policy on each subscription, set by a person | TS-01, TS-02 (every listed region refused / any accepted); S-01 (all locations Australian / any other) | Security lead |
| T-02 | Profile check output | Information disclosure: the check prints a secret or identifier it found | Medium | High | Shape checks run first; `value` only for `region-not-australian` under a strict pattern; result schema forbids undeclared properties | TS-04, TS-09, TS-14 (value absent from output / present) | Tech lead |
| T-03 | Repository | Information disclosure: a real tenant, subscription, group or mailbox is committed in a profile | Medium | High | Named references (D-04); identifier and mailbox shapes refused anywhere (FR-025); Gitleaks; `environments/` written only by a person | TS-09, TS-14 (refused / accepted) | Security lead |
| T-04 | References file | Information disclosure: the file holding real values is committed or left in the repository folder | Medium | Medium | Describe refuses `--out` inside the repository; output goes to the system temporary folder; `.hosting/` git-ignored; quickstart tells the person to keep the references file in their store | TS-42 (refused / written) | Platform owner |
| T-05 | Mock hub | Elevation / spoofing: the hub is reachable from the internet, or ships in a client deployment | Low | High (NFR-INT-10) | No public IP; public network access disabled; private endpoints only, approved for `servedEnvironments`; client profile with a hub refused; client description has no hub link | TS-05, TS-22, TS-33 (no public route / any); S-04 (no answer from internet / answers) | Security lead |
| T-06 | Deploying identity | Elevation: one environment's identity changes another environment or the hub | Low | High | Grants scoped to its own resource group; role-assignment condition limits assignable roles; only the hub identity makes G-07 | TS-34, TS-35 (own scope only / wider) | Security lead |
| T-07 | Components | Spoofing / disclosure: a secret or connection string in configuration | Medium | High | Managed identity per component; settings are key vault references; local authentication disabled on registry and workspace | TS-26 (references only / any plain secret) | Tech lead |
| T-08 | People's access | Elevation: a group or person has standing write access | Low | High | Only Reader (resource group) and Log Analytics Reader (log store only, G-10) assigned; elevation groups get nothing from the hosting; just-in-time assignment by a person (D-09); no assignment to a person | TS-32 (read roles only, only to profile groups / any write role or any user principal) | Security lead |
| T-09 | Entry point | Tampering / disclosure: weak TLS, or the content security policy is removed | Low | Medium | TLS policy minimum 1.2; HTTPS back-ends; no rewrite on the CSP header | TS-29 (declared / not); S-02, S-03 (TLS 1.1 fails and CSP present / otherwise) | Security lead |
| T-10 | Network | Elevation: a route to a component, or to an OT, market or customer system, that the plan does not list | Low | High (REG-010) | NSG deny-all last rule; allowed rules equal the route list | TS-30 (equal / extra rule); S-10 | Security lead |
| T-11 | Mock key | Disclosure: an environment reads more than the mock key | Low | Medium | G-07 scoped to the one secret, not the vault | TS-27 (secret scope / vault scope) | Security lead |
| T-12 | Log store | Repudiation: security events lost or mixed between environments | Low | Medium | One workspace per environment and hub; diagnostics to own workspace only (D-08) | TS-39, TS-43 (own / shared) | Security lead |
| T-13 | Budget | Denial of service (cost): an environment runs up cost unnoticed | Medium | Medium | One budget, alerts at 70% and 90%; scale to zero outside hours | TS-37, TS-38; S-06, S-07 | Cost owner |
| T-14 | Profile check | Denial of service: a huge or deeply nested file hangs the check | Low | Low | 256 KiB limit before parsing; array limits in the schema | TS-19 (under 5 s / slower) | Tech lead |
| T-15 | Bicep build | Tampering: a compiled template pulls a module from a registry at build time | Low | Medium | No registry modules; `bicep build` offline; pinned CLI version (ADR-005) | TS-24 includes a search for `br:` and `ts:` module references (none / any) | Tech lead |
| T-16 | Deploying identity (decision PD-08, D-12) | Elevation: the standing Contributor and conditioned Role Based Access Control Administrator grant on a resource group (G-06, G-09) is used to give someone more rights, or the identity is a person's account | Low | High | The deploying identity is a service principal, never a person (`deployingIdentityKind` is always `ServicePrincipal`; a person confirms the value at deploy time, quickstart step 2). The condition lets it assign only Key Vault Secrets User, AcrPull, Reader and Log Analytics Reader, on its own resource group only, so it cannot assign Contributor or Owner to anyone and cannot reach another environment or the hub. The need for the role: the description declares role assignments, which Contributor alone cannot create. Elevation for people stays just-in-time (D-09) | TS-34 (scope and condition as listed / any wider scope or role), TS-47 (`ServicePrincipal` / anything else) | Security lead |
| T-17 | Entry point certificate (decision PD-10) | Denial of service: the certificate expires or is missing, so the entry point refuses handshakes or fails to deploy. Information disclosure: the certificate is shared outside the vault | Medium | Medium | Two-pass flow: the entry point is described only once a person has imported the certificate into the environment's vault; the gateway reads it through its own identity (G-03); the UST platform owner renews it | TS-44 (no gateway before the certificate is imported / gateway present); S-02 (handshake succeeds with the renewed certificate / fails) | Platform owner |
| T-18 | Recovery (decision PD-12) | Denial of service: a global name (key vault, registry) or a resource group name clashes with the primary's resource, so redeploy into the recovery region fails; or a secret is carried from the primary | Low | Medium | The profile names the recovery resource group, key vault and registry, each different from every primary name (`resource-name-shared`); the description carries no secret or certificate, and a person re-supplies them | TS-11 (clash refused / accepted), TS-31 (recovery description differs only in region and the three names / differs elsewhere); S-08 | Architect |

## Privacy threats (LINDDUN per new flow)

The new flows carry no personal or opinion data. The two that could name a person are covered:

| ID | Flow | Threat | Control | Test / evidence | Owner |
|---|---|---|---|---|---|
| P-01 | Budget alert to recipients | Identifying / unawareness: an alert goes to an individual person or outside the organisation | Recipients are named references to groups or role mailboxes of the owning organisation (FR-010, P-02); the person supplying the value confirms at deploy time | Deploy-time confirmation recorded in the G6 evidence (S-07); P-02 decision by the compliance owner at G3 | Compliance owner |
| P-02 | Tags (owner, cost centre) | Identifying: a tag names a person | `plainLabel` pattern allows no `@`; mailbox shape refused; P-02 says role or team only | TS-14 (refused / accepted) | Compliance owner |
| P-03 | Logs and security events | Data disclosure: personal content written to logs | Not decided here: components log record IDs only (DC handling table), owned by each component's feature | Per component feature | Compliance owner |
| P-04 | Reading security events (PD-11) | Identifying / disclosure: a group that should not see events can query the log store, or a person is given the right directly | Only the profile's `securityReaders` groups get Log Analytics Reader, on the one log store; no assignment to a person; the person supplying the group values confirms none is a UST support group (D-22) | TS-32 (read on the log store for `securityReaders` only / any other principal) | Compliance owner |

## Connector and mock threats

- **Connector set to live by mistake:** no connector is added; the write hook blocks a live setting.
- **A mock that accepts a real token or ships with the product:** the hub runs only for kind
  `ust-internal` (FR-008, TS-05, TS-22); F-002 refuses real tokens (F-002 FR-010).
- **A data class sent to a target not approved for it:** no data flow to any backend is added.

## AI-specific threats

Not applicable: no AI service, behaviour or source (FR-019, TS-41).

## Residual risk

| Risk | Why it remains | Proposed handling |
|---|---|---|
| R-1 Private DNS zones are `global` resources (PD-02) | The platform offers no regional form; the zones hold names only | Accepted 2026-12-01 (D-14, FR-006) |
| R-2 Azure Monitor ingestion over its public endpoint (PD-03) | Its private route needs a `global` private link scope | Accepted 2026-12-01 (D-14, FR-013), both postures, Entra ID sign-in |
| R-3 Platform routes RT-02 and RT-09 reach Microsoft service tags | Required by the platform; carry no hub data | Verified by S-10; accepted at G3 |
| R-4 Structural tests prove declarations, not behaviour | No tenant for agents | S-01 to S-10 run by a person before G6 |
| R-5 The check cannot see whether a `deployingIdentity` value is a service principal, or whether a group is a UST support group | The value is outside the repository | A person confirms both at deploy time (quickstart step 2) and records it for G6 |

Accepted by: the security lead (the product owner under WVR-001), at the G3 approval (not by this draft).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |

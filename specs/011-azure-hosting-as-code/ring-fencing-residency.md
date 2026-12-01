# Ring-fencing and data residency assessment (D14): Azure Hosting as Code (F-011)

Draft. Sections 1 to 4 are the agent's findings with evidence. Section 5 is the compliance owner's.
The spec flags no record surface; this assessment is prepared for the residency part and for the
compliance owner's region approval (spec "Governance flags"; F-002 plan CHK057).

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Column security | Refusal test |
|---|---|---|---|---|---|---|
| None: no screen, list, search, link, document, report, export, notification, feed or AI answer is added | — | — | — | — | — | — |
| Azure portal and resource views of the hosting (not a hub record surface) | Profile `readers` groups | Read resource configuration | One environment's resource group | No hub records | — | TS-32 (no write role to any group) |

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Counts, totals and "n more" hints do not reveal hidden records | Not applicable: no record surface | Spec governance flags |
| Error messages do not confirm a hidden record exists | Not applicable; the profile check never echoes secret or identifier values | TS-04, TS-09, TS-14 |
| Search suggestions and recent items respect access | Not applicable | — |
| AI answers cite only records the user may open | Not applicable: no AI | TS-41 |
| Administrators and support staff gain no standing access (NFR-RF-03) | Finding: the hosting grants only Reader (resource group) and Log Analytics Reader (log store) to profile groups and no write role to any group or person; no named group is a UST support group, confirmed by a person at deploy time (D-22); elevation is a person's tenant set-up (D-09) | TS-32 |
| Access log and "who saw what" report cover the new records | Not applicable: no new records | — |

## 3. Where the data goes

| Component, store, log | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| Container apps (web app, BFF, background service) | Radar: Azure hosting for services (ADR-001) | As each component's feature | Profile `primaryRegion` | Yes (four codes only, FR-006) |
| Mock hub | Radar: mock services | Synthetic only | Profile `mockHub.primaryRegion` | Yes |
| Application Gateway | ADR-002 | Traffic in transit | Profile `primaryRegion` | Yes |
| Key vaults | Radar: Azure Key Vault | `security` | Profile region | Yes |
| Container registries | ADR-001 | Images | Profile region | Yes |
| Log Analytics, Application Insights | Radar: Azure Monitor | `security`; record IDs only | Profile region, environment's own subscription | Yes |
| Private DNS zones (counts by kind in plan) | Platform | DNS records only | `global` | Accepted exception, finding F-01 |
| Azure Monitor ingestion endpoint (public, Entra ID sign-in) | Radar: Azure Monitor | `security` in transit | Regional endpoint of the workspace's region (Inferred; S-01) | Yes, to verify |
| Container Apps platform image pulls (`MicrosoftContainerRegistry`, `AzureFrontDoor.FirstParty`) | Platform requirement | Platform images, no hub data | Microsoft global service | **Finding F-02** |
| Profile check, describe step | Repository tools | Configuration only | Workstation or CI runner | Not a hub data processor |

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| F-01 | Medium | Private DNS zones are created with location `global`. They hold only DNS names of the environment's own private endpoints and the default domain of its Container Apps environment (research R-14), no hub data. AZ-02 says every resource is in an Australian region. **Accepted 2026-12-01** (option A), recorded in FR-006 | AZ-02, NFR-ARC-02 | Research R-06, R-14; decision PD-02, D-14 |
| F-02 | Low | Platform outbound routes RT-09 reach Microsoft global services for platform images; no hub data is sent | NFR-ARC-02 | Plan "Network routes"; S-10 |
| F-03 | Low | Azure Monitor private route not used, because it needs a `global` private link scope; ingestion uses the public endpoint with Entra ID sign-in in both postures. **Accepted 2026-12-01** (option A), recorded in FR-013 | NFR-SEC-N01, AZ-09 | Research R-06; decision PD-03, D-14 |
| F-04 | Info | Proposed regions: `australiaeast` primary, `australiasoutheast` recovery for every environment and the hub | P-03, REG-002 | Plan "Proposed UST profile" |

## 5. Decision (compliance owner only)

- Ring-fencing rules version used:
- Obligations considered (REG IDs): REG-002, REG-005, REG-010. The product owner (who holds the compliance owner role under WVR-001) wrote in G3 feedback 1 that REG-005 does not apply to the UST internal environment of the pilot (synthetic data only), and that whether it applies to a client deployment is confirmed with the client before release. The decision lines below are still for a person to sign.
- Conditions:
- Decision: Accepted / Accepted with conditions / Not accepted
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |

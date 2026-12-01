# Cost model (D13): Azure Hosting as Code (F-011)

Draft for the cost owner (the product owner, under WVR-001). Not accounting advice. Classes are
**proposed**; finance confirms them (FO-05). No unit price is invented (cost-estimation skill): unit
prices are question **CQ-01**. **Decision PD-01 (2026-12-01): G3 is decided on quantities.** The cost
owner supplies the unit prices from the Azure price list for `australiaeast` before the deployment
feature reaches its plan gate, and nothing is deployed before then (follow-up FUP-02 in
`checklists/open-items.md`). Quantities come from this plan's design and the proposed UST
profile, not from NFR 3.1 (this feature has no user-volume driver).

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | C-10 effort (G4 task count × rate, CQ-04) | 0 recurring | 0 recurring | C-10 |
| Run, UST environments (3) | Σ C-01, C-02, C-04 to C-09 for 3 environments × months live | 12 months of the same | 12 months of the same | 36 × monthly run |
| Run, mock hub (1) | Σ C-01, C-02, C-06 to C-09 for the hub × months live | 12 months | 12 months | 36 × monthly hub run |
| Total | Build + run as above, at CQ-01 prices | | | |

**Assumption:** the UST environments run for all three years (pilot then MVP, decision 6). A client
deployment is out of scope (brief) and is costed by that client's own profile later (FO-08).

New licence types needed: **None.** Existing register lines LIC-007 (Azure hosting for custom
services) and LIC-008 (Azure hosting for the simulation mock hub) cover every line; the G3 pack
proposes their quantities for a person to add.

## 2. Cost lines (proposed UST profile, *service-restricted*)

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| C-00 | Resource groups, virtual networks (no peering), NSGs, managed identities, diagnostic settings, role assignments, budgets, private endpoint approvals | LIC-007, LIC-008 | 4 of each set (plan "New resource types" 1–3, 8, 13–15, 18) | **0**: these types carry no charge | 0 | Run | cloud configuration | Core |
| C-01 | Container Apps, Consumption profile (vCPU-seconds, GiB-seconds, requests) | LIC-007 (apps), LIC-008 (hub) | 3 apps per environment + 1 hub app; 0.5 vCPU / 1 GiB; up to 2 replicas; running only Mon–Fri 07:00–19:00 (about 260 hours a month); 0 replicas otherwise | CQ-01 | quantity × CQ-01 (a monthly free grant per subscription may apply: CQ-05) | Run | usage | Core |
| C-02 | Log Analytics ingestion and retention (Application Insights billed here) | LIC-007, LIC-008 | 4 workspaces; 90 days retention (PD-05); GB per month to be measured in the first sandbox month (CQ-03) | CQ-01 | CQ-03 × CQ-01 | Run | usage | Core |
| C-03 | Application Insights, workspace-based | LIC-007 | 3 | **0** separately: its data is ingested and charged in the workspace (C-02) | 0 | Run | usage | Core |
| C-04 | Application Gateway v2 (fixed hours + capacity units) | LIC-007 | 3 gateways × 730 hours (not scaled down, research R-08); capacity up to 2 | CQ-01 | 3 × 730 × hourly + capacity units | Run | cloud configuration | Core |
| C-05 | Public IP, Standard, static | LIC-007 | 3 × 730 hours | CQ-01 | 3 × 730 × hourly | Run | cloud configuration | Core |
| C-06 | Key vault, Standard (operations, certificate operations) | LIC-007, LIC-008 | 4 vaults; low operation count (secret reads at component start) | CQ-01 | small, CQ-01 | Run | usage | Core |
| C-07 | Container registry, Basic (daily fee) | LIC-007, LIC-008 | 4 registries × 30 days | CQ-01 | 4 × 30 × daily | Run | cloud configuration | Core |
| C-08 | Private endpoints (hours + GB processed) | LIC-007, LIC-008 | 6 (UST *service-restricted*: 2 per environment for the hub link; 0 for the hub) × 730 hours. Counts by kind: plan "Private DNS zones and private endpoints, by kind" | CQ-01 | 6 × 730 × hourly + GB | Run | cloud configuration | Core |
| C-09 | Private DNS zones (per zone + queries; one virtual network link per zone) | LIC-007 | 9 zones (UST *service-restricted*: 3 per environment, namely the default domain of its Container Apps environment, the key vault link zone and the Container Apps hub link zone; 0 for the hub) | CQ-01 | 9 × monthly zone fee + queries | Run | cloud configuration | Core |
| C-10 | Implementation effort (pair) | — | Tasks counted at G4 (CQ-04) | Internal rate (CQ-04) | — | Build | new capability | Core |
| C-11 | Bicep CLI | — | Development tool | **0**: free, open-source licence | 0 | — | — | Core |
| C-12 | CI minutes for `test:infra` | — | One job per push | **0** new: inside the existing GitHub plan, as F-001 | 0 | Run | maintenance | Core |

The mock hub lines (C-01 hub app, C-02, C-06 to C-08 for the hub) are LIC-008, which the register
classes as *build* (simulation used to build the product); the cost owner confirms (CQ-06).

## 3. Options compared (FO-04; decision D-05)

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| A. *service-restricted* for the 3 UST environments and the hub | Section 2 total | Key vault behind service endpoints; registry public endpoint with Entra ID sign-in only | **Proposed (PD-04).** Cheaper by construction: it uses a strict subset of option B's resources and a cheaper registry size |
| B. *private* for the 3 UST environments and the hub | Option A + 8 more private endpoints (2 per environment, 2 for the hub; 14 in all) × 730 h + 5 more DNS zones (1 per environment for the registry, 2 for the hub; 14 in all) + 4 registries at Premium instead of Basic | Key vault and registry public access disabled; same code path as a client | Not proposed for UST. Mandatory for every *client* profile (FR-013) |

Because B adds resources to A and changes nothing else, B costs more than A whatever the unit prices,
so the choice does not wait on CQ-01. The size of the difference does.

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | One monthly budget in AUD per environment and for the hub; an alert at 70% of forecast cost and an alert at 90% of actual cost, to the profile's recipients (D-19); amount a placeholder until the cost owner sets it (NFR open item N25) | FO-09, NFR-LIC-04, FR-015 |
| Scale down outside working hours | Container apps to 0 replicas outside Mon–Fri 07:00–19:00; gateway, registry, vault, workspace, endpoints not scaled down (research R-08) | FO-13 |
| AI cap and alerts | Not applicable: no AI usage | NFR-AI-09 |
| Capacity alerts | Not applicable: no licensed capacity consumed | NFR-CAP-02 |
| Cost change review | Each later pull request that changes `infra/` shows its monthly cost change; above the cost owner's threshold it needs the cost owner (threshold not yet set: CQ-07) | FO-14 |

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| CQ-01 Unit prices for C-01, C-02, C-04 to C-09 in `australiaeast` (and Premium registry for option B). G3 is decided on quantities (PD-01) | Cost owner | Before the deployment feature reaches its plan gate; nothing is deployed before then |
| CQ-02 Stop the Application Gateways outside working hours by a person-run or later automated step? | Cost owner | G3 |
| CQ-03 Log ingestion GB per month, measured in the first sandbox month | Platform owner | G6 |
| CQ-04 Build effort from the G4 task count | Tech lead | G4 |
| CQ-05 Whether a Container Apps monthly free grant applies per subscription | Cost owner | G3 |
| CQ-06 Class of the mock hub lines (register says build) | Finance, via cost owner | G3 |
| CQ-07 FO-14 cost-change threshold | Cost owner | G3 |
| Monthly budget amounts (the 12 placeholders) | Cost owner | Before deploy (N25) |

**Rollback cost:** deleting each resource group stops every run line. Key vaults stay soft-deleted
for their retention period (no charge assumed, CQ-01 confirms). No data migration cost.

## 6. Classification (finance only)

| Line | Accounting class | Regulatory treatment | Decided by | Date |
|---|---|---|---|---|
| All | Not decided | Not decided | Finance | — |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |

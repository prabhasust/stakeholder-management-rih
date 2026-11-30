# Stakeholder Relationship Intelligence Hub — Baseline Change Proposal CP-01

**Version:** 0.1 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** Draft for decision. Applied on 30 November 2026 as new draft files: Functional Specification v1.2, Non-Functional Specification v1.2 and Integration Simulation Specification v1.1. The earlier versions are kept unchanged beside them.
**Changes:** Functional Specification v1.1, Non-Functional Specification v1.1, Integration Simulation Specification v1.0. The Synthetic Data Specification v1.0 needs no change.

---

## 1. About this document

### 1.1 Purpose

The specifications describe a model-driven Power App. The intended product is a custom React and TypeScript front end with a small set of custom services on Azure. This document lists every line that must change to remove that conflict, with the proposed new wording, so the baseline can be approved at gate G0.

It resolves conflicts C1, C2, C3 and C5 in `speckit-governed-sdd-library/00-governance/pack-alignment-review.md`, and gives a position on C4, C6, C7 and C8.

### 1.2 Who must decide

| Decision | Why it cannot be made by UST alone |
|---|---|
| Accept a custom front end and Azure-hosted services | NFR-ARC-03 says "No other platform without Evoenergy approval" |
| Accept the cost and licence effect | NFR-LIC-01 says no material licence increase; the SoR asks for existing licences to be used where possible |
| Accept a solution-owned network | NFR 5.5 currently says there is none, so SoR NFR-SEC-19 and 20 were treated as inherited |

### 1.3 Conventions

- **Now** quotes the current text, shortened. **Proposed** is the full replacement text.
- New requirement IDs continue each series. No existing ID is renumbered.
- **[Confirm]** marks a platform behaviour to check against current Microsoft documentation or prove in a short trial before build.
- **[Proposed]** marks a value UST suggests.

---

## 2. Options

| | Option A — Keep the baseline | Option B — Custom front end on the Microsoft data platform | Option C — Hybrid |
|---|---|---|---|
| Main screens | Model-driven Power App and custom pages | React and TypeScript app | React app for the 18 user screens; model-driven app for Admin (S18) and Migration review (S19) |
| Records and documents | Dataverse, SharePoint | Dataverse, SharePoint (unchanged) | Dataverse, SharePoint (unchanged) |
| Access rules | Enforced by Dataverse | Enforced by Dataverse, because every read is made as the signed-in user | As B |
| Custom services | None | A backend-for-frontend and connectors on Azure | As B |
| Spec changes | None | All of section 4 to 6 | As B, with S18 and S19 left as they are |
| What you gain | Lowest cost; least custom code; no new network | Full control of the experience, the theme and the social-style views; one front end that can later reach systems outside Microsoft 365 | Most of B; less to build for screens only administrators see |
| What you give up | Limited styling (FS 9.8); the look and feel in FS 9.1 only on four custom pages | Forms, views, search screens and admin screens the platform gives for free; higher build and run cost; a wider security surface and penetration-test scope; a licence question (CP-O2) | Two front ends to keep consistent |

**This proposal drafts Option B**, because that is the stated direction. Option C needs the same changes with two rows left alone, and is worth pricing: it removes two screens from the custom build without touching what most users see. The choice is for the product owner and Evoenergy.

**What does not change under any option:** Dataverse and SharePoint stay the system of record; the access model in FS section 4 stays; Power Automate, Power BI and Copilot Studio stay; MVP integration stays limited to Microsoft 365 (NFR-INT-01).

---

## 3. New decisions

Add to the Functional Specification section 1.3.

| # | Decision |
|---|---|
| D10 | The main screens are a custom React and TypeScript web app, opened in the browser and as a Teams tab. It replaces the model-driven Power App and custom pages. |
| D11 | Custom components (the web app, a backend-for-frontend and connectors) run in an Azure subscription that belongs to Evoenergy's own Entra ID tenant, in an Australian region. Together with Microsoft 365 this is "Evoenergy's Microsoft environment". |
| D12 | Dataverse and SharePoint remain the only system of record. Custom components hold no copy of business records. Every read and write is made as the signed-in user, so Dataverse and SharePoint apply the access rules. |
| D13 | Custom code is built by a human developer working with a coding agent, and is written so that the developer can read and explain every line. |

Decision D7 (MVP AI is Copilot Studio on Dataverse and SharePoint) is unchanged.

---

## 4. Functional Specification changes

### 4.1 Section 3 — Solution overview

Replace the three Experience rows and the Power BI row, add two rows, and replace the closing sentence.

| Layer | Component | Role |
|---|---|---|
| Experience | React and TypeScript web app, opened in the browser and as a Teams tab | All screens in section 9.4 |
| Experience | Outlook capture (add-in or flow) **[Confirm option, FS-CAP-01]** | Save email or meeting |
| Experience | Power BI reports embedded in the web app and Teams | Dashboards |
| Experience | Copilot Studio agent in the web app's Ask pane, in Teams and in Microsoft 365 Copilot | Ask and brief |
| Service | Backend-for-frontend on Azure | The only service the web app calls; acts as the signed-in user; holds no business records |
| Service | Connectors on Azure | One per external system, behind one interface; simulated or live by setting |

Closing sentence, **Now:** "All components run inside Evoenergy's Microsoft tenant in an Australian region."
**Proposed:** "All components run inside Evoenergy's Microsoft environment (the Microsoft 365 tenant and an Azure subscription in the same Entra ID tenant) in Australian regions."

The other rows (Intelligence, Context, Record, Capture, Identity, Security) are unchanged.

### 4.2 Requirements

| ID | Now | Proposed | Why |
|---|---|---|---|
| FS-ACC-01 | "…using the security roles in 2.2." | No change to the requirement. Add to the acceptance: "The web app shows only the menu items the user's roles allow, and the service refuses any request the role does not allow." | Hiding a menu item is not a control; the refusal must be tested |
| FS-ACC-05 | "…sees the field masked on forms, views, exports and reports." | "A user without the column profile sees the field masked on every screen, export and report. The masked value never reaches the browser. **[Confirm that column security is applied to data read through the Dataverse Web API as the signed-in user.]**" | The web app, not a platform form, now shows the field |
| FS-CAP-01 | Option (b) "Dynamics 365 App for Outlook if licensing allows" | Remove option (b). Keep (a) Outlook add-in and (c) category picked up by a flow. | Option (b) only suits a model-driven app |
| FS-CAP-08 | "The hub shall be available as a Teams app…" | "The hub shall be available as a Teams app, by adding the web app as a Teams tab with single sign-on, on desktop and mobile, with quick 'Log an interaction'." | States how |
| FS-ASK-05 | "…available inside the hub, in Teams and in Microsoft 365 Copilot." | No change to the requirement. Add to the acceptance: "**[Confirm the method for placing the Copilot Studio agent in the web app so that it runs as the signed-in user.]**" | The agent was previously inside the Power App |
| FS-RPT-04 | "**[Confirm Power BI method, for example live query with single sign-on]**" | "**[Confirm Power BI method: reports embedded in the web app with the viewer's own identity, so that row-level security applies.]**" | Embedding in a custom app has its own access methods |

**Section 2.2**, first sentence: no change. Dataverse security roles and Entra ID groups remain the source of access.

### 4.3 Section 9 — Front-end specification

| Place | Now | Proposed |
|---|---|---|
| 9.2, last line | "Tokens are held in one theme file and applied to the app header, custom pages, Power BI theme and Teams app." | "Tokens are held in one package and applied to the web app, the Power BI theme and the Teams tab." |
| 9.4, S14 | "Embedded Power BI: Board, Executive, Engager tabs." | No change |
| 9.8 | The three bullets on platform limits | Replace with the list below |

**9.8 Platform limits to plan for (replacement)**

- The web app has no built-in forms, views or search screens. Every screen in 9.4 is built, including Admin (S18) and Migration review (S19).
- The web app shows only what the service returns. Access is decided by Dataverse and SharePoint, never in the browser.
- Dataverse request limits apply per user. Lists are paged and screens ask only for the fields they show (NFR-PERF-10).
- Power BI uses a theme file built from the same tokens.
- The Copilot agent uses the same icon, name and tone.

### 4.4 Section 13 — Open items

| # | Change |
|---|---|
| O10 | Add: "…and the same behaviour when the agent is placed in the web app." |
| O13 | Reword: "Power BI access method when embedded in the web app, and its effect on the 10-second target." |
| O15 (new) | Column security and row security through the Dataverse Web API as the signed-in user. Needed from: UST proof of concept. |
| O16 (new) | Social-style views (activity feed, mentions, reactions) are part of the product intent but are **not in this specification or the Feature Set**. The product owner either writes requirements for them or confirms they are out of scope. Needed from: UST product owner, Evoenergy S&E. |
| O17 (new) | Option B or Option C (section 2 of CP-01). Needed from: UST product owner, Evoenergy. |

### 4.5 Section 14 — Changes

Add a "Changes in v1.2" table listing D10 to D13, section 3, FS-ACC-01, FS-ACC-05, FS-CAP-01, FS-CAP-08, FS-ASK-05, FS-RPT-04, sections 9.2 and 9.8, and O10, O13, O15 to O17, each with the reason "Custom front end (CP-01)".

---

## 5. Non-Functional Specification changes

### 5.1 Section 1.2 and 1.4

Add D10 to D13 to the list of decisions that shape the document.

**Responsibility split**, add a row and extend one:

| Party | Responsible for |
|---|---|
| Microsoft | Platform uptime, data-centre security, platform backup, platform patching, **for Microsoft 365, Power Platform and the Azure services used** |
| UST (managed service) | *(existing text)*, **plus the availability, patching and security of the custom web app, backend-for-frontend and connectors** |

### 5.2 Reworded requirements

| ID | Now | Proposed | Why |
|---|---|---|---|
| NFR-ARC-01 | "All components shall run in Evoenergy's Microsoft 365 tenant. No data store, index, cache or log shall sit outside it." | "All components shall run in Evoenergy's Microsoft environment: the Microsoft 365 tenant and an Azure subscription in the same Entra ID tenant. No data store, index, cache or log shall sit outside it." Measure unchanged. | D11. The intent, that nothing sits outside Evoenergy's control, is kept |
| NFR-ARC-02 | "Power Platform environments shall be created in the Australia geography. SharePoint data shall be held in Australia." | Add: "Azure resources shall be created in Australian regions only, enforced by policy on the subscription." Measure: add "Azure policy assignment and resource list." | D11 |
| NFR-ARC-03 | "The MVP platform is: model-driven Power App and custom pages; Dataverse; …" | "The MVP platform is: a React and TypeScript web app, a backend-for-frontend and connectors hosted on Azure; Dataverse; SharePoint Online; Power Automate; Power BI; Copilot Studio; Microsoft Graph; Entra ID. No other platform without Evoenergy approval." | D10 |
| NFR-ARC-04 | "Four environments shall exist…" | Add: "Each environment includes its own Azure resources for the custom components." | D11 |
| NFR-ARC-05 | "The solution shall ship as managed solutions through an automated pipeline…" | "Power Platform components shall ship as managed solutions, and custom components as versioned build artefacts, through one automated pipeline. No direct changes in UAT or Production." Measure: add "the same artefact version is deployed to each environment." | Two kinds of package now exist |
| NFR-ARC-08 | Measure: "Solution checker passes with no critical issues." | Requirement unchanged. Measure: "Solution checker passes with no critical issues for Power Platform components; custom code calls only documented, generally available interfaces (code review and dependency list)." | Solution checker does not cover custom code |
| NFR-ARC-10 | "…split into a core solution … and a client settings solution…" | Add: "Custom components contain no Evoenergy-specific value; client values are configuration." | D9 applies to custom code too |
| NFR-SEC-A06 | "Service accounts and connections shall use managed identities or service principals…" | Add: "Custom services shall use managed identities and read secrets only from a key vault." | Custom tier |
| NFR-SEC-D01 | "Data shall be encrypted in transit … and at rest." | Add: "This includes traffic between the web app, the custom services and Microsoft services." | Custom tier |
| NFR-SEC-L01 | Lists the events logged | Add "requests refused by the custom services" to the list. | The service is a new enforcement point |
| NFR-UX-01 | Measure: "…all MVP screens, custom pages and reports." | Measure: "…all MVP screens and reports." Level unchanged at WCAG 2.1 AA. | No custom pages. See CP-O4 on WCAG 2.2 |
| NFR-UX-07 | "…applied to the app, custom pages, Power BI and the Teams app." | "…applied to the web app, Power BI and the Teams tab." | D10 |
| NFR-MNT-02 | "Custom code shall be kept to a minimum; where used it shall be documented, unit-tested and reviewed." | "Custom code shall be limited to the web app, the backend-for-frontend and connectors. Business rules, security and data stay in the platform wherever a supported feature meets the requirement. All custom code shall be documented, unit-tested and reviewed." | The old wording cannot be met with a custom front end; the principle is kept |
| NFR-MNT-07 | Lists the documentation set | Add "custom component design and interface contracts". | Custom tier |
| NFR-OPS-05 | "UST shall monitor flow failures, sign-in failures, …" | Add "custom service health, error rate and response time". | Custom tier |
| NFR-LIC-02 | "Likely items to check: Power Apps premium use for Dataverse, …" | Add "Azure hosting for the custom components; the licence each user needs to reach Dataverse through a custom app". | CP-O2 |
| Section 5.5 | "NFR-SEC-19, 20 Network zones, default-deny — Inherited … no solution-owned network" | Remove this row. See NFR-SEC-N01 and N02 below. | The custom tier is a solution-owned network |
| Section 15 | "Unit and solution checks — Custom code, flows, solution checker" | "Unit, code and solution checks — Custom code (unit tests, static analysis, dependency scan), flows, solution checker" | Custom tier |

### 5.3 New requirements

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-ARC-11 | The web app shall call only the backend-for-frontend. It shall hold no secret, key or application-only permission. | Code review; secret scan of the built web app. | F | D10, NFR-SEC-A06 |
| NFR-ARC-12 | Custom services shall hold no copy of business records. Temporary data shall be limited to what a request needs and shall not outlive it, except queued items awaiting retry. | Data-flow statement; storage inventory. | F | D12, NFR-ARC-01 |
| NFR-ARC-13 | Every external system shall be reached through a connector behind a defined interface, with its address and mode (simulated or live) held as a setting. | Connector inventory; swap test in the simulation. | F | SIM-PRN-04 |
| NFR-SEC-A11 | The web app shall sign users in through Entra ID using the authorization code flow with proof key. Custom services shall call Dataverse, SharePoint and Microsoft Graph on behalf of the signed-in user, never with an identity that can see more than the user. | App registration review; access test pack run through the web app. | F | D12, NFR-SEC-A07 |
| NFR-SEC-A12 | Custom services shall check the caller's token on every request and refuse any request the user's role, scope or sensitivity clearance does not allow. | Refusal tests for each role. | F | FS-ACC-01 to 04 |
| NFR-SEC-D08 | The web app shall be served with a content security policy that blocks inline script and limits the hosts it may contact. User-entered text shall be shown as text. | Header check; injection test. | F | NFR-SEC-33 |
| NFR-SEC-N01 | Custom services shall not be reachable from the internet except through one published entry point. Traffic between custom services, the key vault and Microsoft services shall use private or service-restricted routes where the platform offers them. **[Confirm design with ActewAGL cyber]** | Network design review; external scan. | F | NFR-SEC-19 |
| NFR-SEC-N02 | Network rules for custom components shall deny by default and allow only the routes the design lists. | Rule export. | F | NFR-SEC-20 |
| NFR-SEC-S11 | Custom code shall pass static analysis, secret scanning and dependency scanning on every change. Each release shall carry a list of its third-party components. No known High or Critical vulnerability with a fix available shall be released. | Pipeline history; component list per release. | F | NFR-SEC-33, NFR-SEC-34 |
| NFR-AVL-12 | If the custom services are unavailable, no confirmed record shall be lost or changed, and users shall be told the hub is unavailable. Recovery of the custom services shall meet NFR-AVL-04. Their recovery region shall be in Australia. | Fault-injection test; redeploy test with timings. | MVP | NFR-21, NFR-SEC-25 |
| NFR-PERF-11 | The web app shall meet these targets on a standard Evoenergy laptop: main content shown within 2.5 seconds, response to input within 200 milliseconds. **[Proposed]** | Automated page test in the pipeline. | MVP | NFR-03 |
| NFR-MNT-10 | Custom code shall be written so that a developer who did not write it can explain it after one read: plain names from the glossary, short functions, comments that say why. Each change shall be read by the human developer before review. | Automated readability checks in the pipeline; reviewer sign-off on each change. | F | D13 |

### 5.4 Sections 18 and 19

Add open items N16 "Network design for the custom components" (ActewAGL cyber), N17 "Licence each user needs to reach Dataverse through the web app" (Evoenergy licensing, UST), N18 "Cost of Azure hosting across four environments" (UST). Add a "Changes in v1.2" table.

---

## 6. Integration Simulation Specification changes

| Place | Now | Proposed |
|---|---|---|
| SIM-PRN-03 | "…from the same managed solutions and pipeline that will deploy to Evoenergy." | "…from the same managed solutions, the same build artefacts for the custom components, and the same pipeline that will deploy to Evoenergy." |
| Section 3 diagram | `HUB["SRIH hub: Power App, Dataverse, Power Automate"]` | `HUB["SRIH hub: web app, backend-for-frontend, connectors, Dataverse, Power Automate"]` |
| SIM-TEN-03 | "…three Power Platform environments in the Australia geography…" | Add: "Each has a matching set of Azure resources for the custom components, in an Australian region." |
| Section 4.2 | "Power Apps with Dataverse — The hub" | "Dataverse — The hub's records". Add a row: "Azure subscription linked to Evo-Sim — Web app, backend-for-frontend, connectors, mock hub". |
| Section 4.3 | "Dataverse and model-driven app — The hub itself" | "Dataverse, web app and custom services — The hub itself" |
| SIM-MCK-03 | "The hub shall reach each mock through a Power Platform custom connector whose address is an environment variable." | "The hub shall reach each mock through a connector whose address is a setting: a Power Platform custom connector where a flow makes the call, and a code connector where a custom service makes the call." |
| Section 10.1 | Repository layout | Add `app/` (web app), `services/` (backend-for-frontend), `connectors/` beside `mocks/`. **[Confirm: one repository or two]** |
| Section 11.1, step 5 | "Deploy the hub solutions through the pipeline…" | "Deploy the hub solutions and the custom components through the pipeline…" |
| Section 13 | What the simulation cannot prove | Add: "The network design of the custom components in Evoenergy's Azure subscription." |

SIM-TEN-05 and step 6 of 11.1 are unchanged: flows still use custom connectors to the mocks.

---

## 7. Conflicts this proposal does not change

| Conflict | Position |
|---|---|
| C4 — Dynamics 365, data warehouse, databases, reporting tools other than Power BI, SaaS products | No change. They are not in MVP (NFR-INT-01). Each enters through NFR-INT-02 when a release needs it. NFR-ARC-13 means the front end will not need rework when one does. |
| C6 — Microsoft 365 Copilot is already covered by FS-ASK-05. Local user agents and custom agents | No change. Each is a new AI service under NFR-AI-11 and NFR-AI-12. |
| C7 — WCAG 2.2 | No change. The baseline stays at 2.1 AA (CP-O4). |
| C9, C10 — File location and approval | After this proposal is decided: apply it to produce v1.2 of each specification, have the owners approve them, move them to `governance/baseline/`, and record their hashes in the baseline manifest. `specs/` is then free for Spec Kit feature folders. |

---

## 8. Open items raised by this proposal

| # | Item | Needed from |
|---|---|---|
| CP-O1 | Evoenergy approval of a custom front end and Azure-hosted services (NFR-ARC-03) | Evoenergy Enterprise Architecture, ActewAGL cyber |
| CP-O2 | Licence each user needs to reach Dataverse through a custom app, and whether it differs from the Power Apps licence assumed so far | Evoenergy licensing, UST |
| CP-O3 | Extra build and run cost of Option B and Option C against Option A, for the three-year cost model (NFR-LIC-03) | UST |
| CP-O4 | Whether to raise the accessibility level to WCAG 2.2 AA | UST product owner, Evoenergy |
| CP-O5 | Proof of concept before G3: row and column security through the Dataverse Web API; the Copilot Studio agent in the web app as the signed-in user; embedded Power BI with row-level security | UST architecture |
| CP-O6 | Azure hosting service for the web app and services | UST architecture, by architecture decision record |
| CP-O7 | Whether Evoenergy's Azure subscription and policies allow the design in NFR-SEC-N01 | ActewAGL cyber |
| CP-O8 | Requirements for social-style views, or confirmation they are out of scope (FS open item O16) | UST product owner |

---

## 9. Traceability

| Conflict | Resolved by |
|---|---|
| C1 Experience layer | D10; FS section 3, 9.2, 9.8; NFR-ARC-03; NFR-UX-01, 07 |
| C2 Where things run | D11, D12; NFR-ARC-01, 02, 04, 12; NFR-SEC-N01, N02; NFR section 5.5 |
| C3 How systems are reached | NFR-ARC-13; SIM-MCK-03 |
| C5 Custom code | D13; NFR-MNT-02, NFR-MNT-10; NFR-ARC-08; NFR-SEC-S11 |
| C8 Licence effect | NFR-LIC-02; CP-O2, CP-O3 |

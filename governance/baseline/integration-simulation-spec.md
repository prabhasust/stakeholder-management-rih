# Stakeholder Relationship Intelligence Hub — Integration Simulation Specification

**Version:** 1.5 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** Draft. Applies change proposal CP-01 (custom front end), the two integration paths and the wider set of backends (D14, D15), a real connector and a mock service for every backend (D16, D17), and the alignment review of 30 November 2026 (D18 to D20). Not yet approved; needs Evoenergy's approval (NFR-ARC-03, NFR-INT-02).
**Companion documents:** SRIH Functional Specification v1.5 (FS), SRIH Non-Functional Specification v1.5 (NFR), SRIH Synthetic Data Specification v1.3 (SYN)

---

## 1. About this document

### 1.1 Purpose

This document specifies a simulated landscape in which the hub can be built, shown and tested before it touches Evoenergy's environment. The simulation has four jobs:

| Job | What it means |
|---|---|
| **Build** | Developers build features and connectors against a mock service for every backend, with no tenant needed. Real Microsoft services are then used to confirm platform behaviour |
| **Deliver connectors** | A real connector is built for every backend service and proven against its mock, then against a sandbox where one exists |
| **Showcase** | The pilot is shown to the client with believable, safe data (real organisations, invented people and events) and a scripted storyline |
| **Integration test** | Every integration is tested end to end, including failures, in conditions that behave like real time |

### 1.2 Decisions this specification builds on

| # | Decision | Source |
|---|---|---|
| S1 | Microsoft tools exist in two forms. **Mock services** stand in for them during development and automated integration testing (simulated mode). **Real services** in a **UST-owned Microsoft 365 tenant** confirm platform behaviour and run the showcase (sandbox mode) | Your answer, revised 30 Nov 2026 |
| S2 | Systems outside Microsoft are **mocked** | Your answer |
| S3 | All data is **synthetic** | Your answer |
| S4 | Mocked systems: security monitoring tool, privileged access tool, public directories and policy feeds, government apps, ActewAGL ring-fenced environment | Your answer |
| S5 | Coverage is **MVP plus Release 2 integrations, fully simulated** | Your answer |
| S6 | The web app reaches a backend in one of two ways: a **direct call**, or through the **backend-for-frontend and a connector**. Both ways are simulated and tested | Your requirement, 30 Nov 2026 |
| S7 | Every connector has three modes: **simulated** (a mock), **sandbox** (the UST tenant for Microsoft services, a vendor test system for others, where one exists) and **live** (the real system). The same connector code and the same contract tests are used in every mode. Live is never used in the simulation | Your requirement; UST proposal for the three modes |
| S8 | Backends beyond Microsoft 365 are simulated now, so their connectors are proven before they are needed: **SaaS products, data warehouse, databases, reporting tools and Dynamics 365**. A live connection follows approval (NFR-INT-02) in the release that needs it | Your requirement; UST proposal for the timing **[Confirm release, Q10]** |
| S9 | A **real connector** is built for every backend service in the connector inventory (section 3.2). It is the same connector that will run at the client | Your requirement, 30 Nov 2026 |
| S10 | A **mock service** is built for every backend in the inventory, in time for MVP and pilot development and integration testing. The hub can be built and tested against them with no tenant | Your requirement, 30 Nov 2026 |
| S11 | Connectors and mocks are delivered in three waves (section 3.3). Wave 1 is what MVP features depend on. All three are complete before the pilot ends | UST proposal **[Confirm, Q14]** |

### 1.3 Assumptions to confirm

| # | Assumption |
|---|---|
| A1 | **"Government apps"** means the government side of each exchange: a government mail and calendar domain, a government staff directory, a consultation and submissions portal, and a correspondence channel. No real government system is contacted. |
| A2 | **"ActewAGL ring-fenced environment"** means the network business, the affiliated retail business and the shared corporate services that sit between them, each with its own users, plus a stand-in retail-side system that tries to read hub data and must be refused. |
| A3 | ARIA was not selected as a mocked system. Migration is still an MVP feature, so ARIA is represented by a **synthetic extract file**, not a running system. |
| A4 | Release 2 "links to other systems" is represented by one generic **approved enterprise system** mock. |
| A5 | The simulation tenant can be created in, or pinned to, the Australia geography. **[Confirm]** |
| A6 | UST holds or can obtain the licences in section 4.2 for the simulation tenant. **[Confirm]** |
| A7 | No SaaS product, warehouse, database or reporting tool has been named yet. Each is represented by one **generic stand-in** with a typical interface. When a real product is named, its stand-in is replaced by a mock that copies that product's interface. |
| A8 | Databases and data warehouses are **the client's systems**, reached through connectors. The hub does not own them and keeps no copy of its own outside Dataverse and SharePoint (FS decision D12). An approved load to one of them is an export to the client's own system, not a second system of record. |
| A9 | Dynamics 365 always has a mock, like every backend. It also runs as a real service in Evo-Sim, for sandbox mode, if UST holds a licence. **[Confirm]** |
| A10 | "Reporting tools" means tools other than Power BI. Power BI has its own connector (CON-10), a mock for simulated mode and the real service for sandbox mode. |
| A11 | A mock copies only the parts of a real interface that the connector uses, in the same shape as the documented interface. It is not a full copy of the Microsoft service. |
| A12 | Dynamics 365, Power Apps, Power Pages, Azure integration services and local agents have no functional requirement yet. Their connectors are built to a small, generic set of operations until one is written (FS open item O20). |
| A13 | External self-service portals are out of scope (FS 1.5). A connector that reads from an existing Power Pages site does not bring portals into scope. **[Confirm]** |

### 1.4 Conventions

- **Requirement IDs** take the form `SIM-<area>-<nn>`.
- **Real** means the actual Microsoft service. **Mock** means a stand-in that UST builds and runs.
- **FS-** and **NFR-** references point to the companion specifications.
- **[Confirm]** marks something to check before build.

---

## 2. Simulation principles

| ID | Principle |
|---|---|
| SIM-PRN-01 | **No real data, ever.** No Evoenergy, ActewAGL or government data enters the simulation. No real person appears in it. |
| SIM-PRN-02 | **Mock first, real to confirm.** Every backend has a mock that sits behind the same interface as the real system. Microsoft services are also run for real in the simulation tenant, to confirm what a mock cannot prove (section 13). |
| SIM-PRN-03 | **Same packages as production.** The hub is deployed to the simulation from the same managed solutions, the same build artefacts for the custom components, and the same pipeline that will deploy to Evoenergy. Only settings differ. |
| SIM-PRN-04 | **Swap by setting.** Every mock address is held in an environment variable. Moving to the client means changing settings, not code. |
| SIM-PRN-05 | **Everything as code.** Tenant setup, mocks, data and scenarios are scripts and files in version control. |
| SIM-PRN-06 | **Resettable.** Any simulation environment can be wiped and rebuilt to a known state in under 60 minutes. |
| SIM-PRN-07 | **Repeatable.** Data generation uses a fixed seed, so two runs produce the same landscape. |
| SIM-PRN-08 | **Clearly marked.** Every screen, export and document carries a "SIMULATED DATA" marker. |
| SIM-PRN-09 | **Honest about limits.** What the simulation cannot prove is listed (section 13) and tested later in the client's environment. |
| SIM-PRN-10 | **One connector, three modes.** A connector is switched between simulated, sandbox and live by a setting. It behaves the same way in each, and a difference between modes is a defect. |
| SIM-PRN-11 | **Both paths are tested.** Every direct call from the web app, and every call through the backend-for-frontend and a connector, has its own scenarios, including the failure cases. |
| SIM-PRN-12 | **No tenant needed to build.** A developer can start every mock and the hub on one machine with one command. |
| SIM-PRN-13 | **The connector is the product; the mock is the test bed.** Connector code is production code and ships to the client. Mock code never does. |

---

## 3. Landscape overview

```mermaid
flowchart TB
  subgraph SIM["UST simulation tenant (real Microsoft services)"]
    ENTRA["Entra ID: users, groups, MFA"]
    HUB["SRIH hub: web app, backend-for-frontend, connectors, Dataverse, Power Automate"]
    M365["Outlook, Teams, SharePoint, OneNote, Excel"]
    BI["Power BI"]
    AI["Copilot Studio assistant"]
    AUD["Microsoft 365 audit and labels"]
  end
  subgraph GOV["Gov-Sim (government side)"]
    GMAIL["Government mail and calendar"]
    GDIR["Staff directory (mock)"]
    GPORT["Consultation and submissions portal (mock)"]
  end
  subgraph MOCK["Mock services (UST-hosted)"]
    SIEM["Security monitoring tool (mock)"]
    PAM["Privileged access tool (mock)"]
    PUB["Public directory and policy feeds (mock)"]
    ENT["Approved enterprise system (mock)"]
    MM365["Microsoft 365 and Power Platform mocks (simulated mode)"]
    SAAS["SaaS product (mock)"]
    DWH["Data warehouse (mock)"]
    DBS["Database (mock)"]
    RPT["Reporting tool (mock)"]
    D365["Dynamics 365 (mock; also real in sandbox if licensed)"]
    RET["Retail-side system probe (mock)"]
  end
  ENG["Scenario engine and data generator"]
  GMAIL <--> M365
  M365 --> HUB
  HUB --> BI
  HUB <--> AI
  ENTRA --> HUB
  AUD --> SIEM
  HUB --> SIEM
  PAM --> ENTRA
  PAM --> SIEM
  PUB --> HUB
  GDIR --> PUB
  GPORT --> PUB
  ENT <--> HUB
  HUB <--> MM365
  HUB <--> SAAS
  HUB --> DWH
  HUB <--> DBS
  HUB --> RPT
  HUB <--> D365
  RET -. "must be refused" .-> HUB
  ENG --> GMAIL
  ENG --> M365
  ENG --> MOCK
```

### 3.1 How the hub reaches a backend

```mermaid
flowchart LR
  WEB["Web app"] -- "direct call (only where NFR-INT-06 allows)" --> MS["Microsoft service (or its mock in simulated mode)"]
  WEB --> BFF["Backend-for-frontend"]
  BFF --> CON["Connector (one per backend)"]
  CON -- "simulated" --> MOCK["Mock service"]
  CON -- "sandbox" --> SBX["UST tenant or vendor test system"]
  CON -- "live" --> REAL["Client's real system"]
```

The connector is the same code in all three modes. Only its setting changes.

### 3.2 Connector inventory

Every row is a real connector to be built, and every row has a mock. "Acts as" says whose permissions the connector uses. The wave is explained in 3.3.

| ID | Connector | What it does | Acts as | Mock | Sandbox | Wave | Trace |
|---|---|---|---|---|---|---|---|
| CON-01 | Entra ID | Reads users and groups; picks up joiner, mover and leaver changes | The service, read-only | 5.16 | Evo-Sim | 1 | FS-ACC-09 |
| CON-02 | Outlook mail | Reads the email a user chose to save, with attachments; sends notification mail to hub users | The signed-in user for capture; the service for notifications | 5.16 | Evo-Sim | 1 | FS-CAP-01 |
| CON-03 | Outlook calendar | Reads the user's own events and changes to them | The signed-in user | 5.16 | Evo-Sim | 1 | FS-CAP-03 |
| CON-04 | Teams | Sends notifications to hub users; supports the hub as a Teams tab; reads meeting transcripts in Release 2 | The signed-in user; the service for notifications | 5.16 | Evo-Sim | 1 | FS-CAP-08, FS-R2-08 |
| CON-05 | SharePoint | Stores and moves documents by scope and sensitivity; keeps pointers and labels | The signed-in user; the service for folder set-up | 5.16 | Evo-Sim | 1 | FS-ACC-07 |
| CON-06 | OneNote | Reads notebook pages for the one-off import | The signed-in user | 5.16 | Evo-Sim | 1 | FS-MIG-05 |
| CON-07 | Excel | Imports, exports and refreshes workbooks | The signed-in user | 5.16 | Evo-Sim | 1 | FS-MIG-06 |
| CON-08 | Dataverse | Creates, reads, changes and searches hub records | The signed-in user | 5.16 | Evo-Sim | 1 | FS-ACC-03 |
| CON-09 | Power Automate | Starts a flow, reads its run status, sends a manual tick | The service | 5.16 | Evo-Sim | 1 | SIM-RT-04 |
| CON-10 | Power BI | Gets the details needed to show a report to a viewer; reads refresh status | The signed-in user | 5.16 | Evo-Sim | 1 | FS-RPT-04 |
| CON-11 | Copilot Studio | Sends a question as the user and returns the answer with its sources | The signed-in user | 5.16 | Evo-Sim | 1 | FS-ASK-01 |
| CON-12 | Microsoft 365 audit and labels | Reads audit events; reads and applies sensitivity and retention labels | The service | 5.16 | Evo-Sim | 1 | FS-ACC-08 |
| CON-13 | Security monitoring tool | Sends security events and alerts | The service | 5.2 | None **[Q6]** | 1 | NFR-SEC-L02 |
| CON-14 | Privileged access tool | Requests, checks and ends an elevation | The service | 5.3 | None **[Q6]** | 1 | NFR-SEC-A05 |
| CON-15 | Public directory and policy feeds | Reads changes from approved public sources | The service | 5.4 | None | 2 | FS-R2-14 |
| CON-16 | Consultation and submissions portal | Reads consultations and submissions | The service | 5.5 | None | 2 | Section 5.5 |
| CON-17 | Approved enterprise system | Reads a linked record and adds a note | The signed-in user | 5.7 | None | 2 | FS-R2-07 |
| CON-18 | Assistant interface for other assistants | Lets Microsoft 365 Copilot (MVP) or an approved local agent ask the hub's assistant, as the user. The hub does not call a local agent | The signed-in user | 5.17 | Evo-Sim | 1 | FS-ASK-05, FS-R2-20 |
| CON-19 | Dynamics 365 | Reads account and contact records | The signed-in user | 5.13 | Evo-Sim if licensed **[Q12]** | 3 | NFR-INT-07 |
| CON-20 | Power Apps | Offers hub actions to a Power App | The signed-in user | 5.17 | Evo-Sim | 3 | A12 |
| CON-21 | Power Pages | Reads submissions from an existing site | The service | 5.17 | Evo-Sim | 3 | A12, A13 |
| CON-22 | Azure integration services | Publishes and receives messages; calls a workflow | The service | 5.17 | UST Azure subscription | 3 | A12 |
| CON-23 | SaaS product | Sends and reads records; receives signed webhooks | The service | 5.9 | Vendor test system, if any **[Q11]** | 3 | NFR-INT-07 |
| CON-24 | Data warehouse | Loads rows with scope and sensitivity; checks the load | The service | 5.10 | None | 3 | NFR-INT-07 |
| CON-25 | Database | Reads reference data page by page | The service | 5.11 | None | 3 | NFR-INT-07 |
| CON-26 | Reporting tool | Sends data rows; reads report status | The service | 5.12 | Vendor test system, if any **[Q11]** | 3 | NFR-INT-07 |

Connectors that act as the service, and why (SIM-CON-06). Each uses the least permission that does the job; the permission is recorded in the connector's specification.

| Connector | Why no user is present |
|---|---|
| CON-01 Entra ID | Directory changes are picked up on a schedule |
| CON-02 Outlook mail, CON-04 Teams (notifications only) | Reminders and the digest are sent on a schedule, to hub users only |
| CON-05 SharePoint (folder set-up only) | Folders per scope and sensitivity are created when a scope is set up |
| CON-09 Power Automate | Flows are started and checked by the background service |
| CON-12 Audit and labels, CON-13 Security monitoring, CON-14 Privileged access | Events are read and sent continuously |
| CON-15, CON-16 Public sources | Public data is read on a schedule |
| CON-21 to CON-26 | Scheduled reads and approved loads |

Government mail and calendar (Gov-Sim) is not a connector. It is the outside party that sends mail and invitations, and it is simulated inside the mail and calendar mocks.

### 3.3 Delivery waves

| Wave | Connectors | Why this order | Mock ready | Connector proven in simulated mode |
|---|---|---|---|---|
| 1 | CON-01 to CON-14, CON-18 | MVP features depend on them | Before the feature that needs it is built | Before MVP integration test |
| 2 | CON-15 to CON-17 | Release 2 features, simulated in full (decision S5) | Before pilot integration test | Before pilot integration test ends |
| 3 | CON-19 to CON-26 | No functional requirement yet; built so the connectors exist when one arrives | During the pilot | Before the pilot ends |

**[Proposed; confirm, Q14.]** Building 26 connectors and their mocks adds to the MVP and pilot plan. The effort and cost are an open item (NFR open item N22).

### 3.4 What is delivered for each connector

| ID | Requirement |
|---|---|
| SIM-CON-01 | A connector shall be built for every row in 3.2. It is production code: the package tested in the simulation is the package deployed to the client (SIM-PRN-03). |
| SIM-CON-02 | Each connector shall have a written specification: its operations, the permission it uses, the data classifications it may send, limits, how each backend error is handled, its modes, and what the simulation cannot prove about it. |
| SIM-CON-03 | Each connector shall have a contract file (OpenAPI) for the part of the backend's interface it uses. Its mock reads the same file (SIM-MCK-01). |
| SIM-CON-04 | Every connector shall offer the same small interface to the rest of the hub: a health check, a list of its operations, and one shared list of errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). |
| SIM-CON-05 | Every connector shall set a time limit on each call, retry with growing waits and honour the retry time the backend gives, stop calling a backend that keeps failing for a set period, and lose no item (NFR-INT-03). |
| SIM-CON-06 | A connector shall act as the signed-in user wherever a user is present. Each connector that acts as the service is listed in 3.2 with its reason; its permission is in the connector's specification. |
| SIM-CON-07 | The mapping between the backend's fields and the hub's own data model shall sit in one place per connector and shall be tested. |
| SIM-CON-08 | Each connector shall have: contract tests run in simulated mode and, where a sandbox exists, sandbox mode; a test for each of the five fault types (SIM-MCK-05); a data class filter test (SIM-MCK-10); and a request identifier test (SIM-MCK-12). |
| SIM-CON-09 | A named person shall certify each connector against the connector checklist before it is switched to live at a client (NFR-INT-12). |
| SIM-CON-10 | Connector code and mock code shall live in separate folders. No mock is ever deployed to a client environment (NFR-INT-10). |

### 3.5 Modes by environment

| Environment | Where it runs | Microsoft backends | Other backends | Used for |
|---|---|---|---|---|
| SIM-LOCAL | A developer's machine or the build pipeline. No tenant | Simulated | Simulated | Building features and connectors; tests on every change |
| SIM-DEV | Evo-Sim | Simulated or sandbox, chosen per connector | Simulated | Build and early integration |
| SIM-INT | Evo-Sim | Both: the simulated suite on every build, the sandbox suite every night and on every release candidate | Simulated; sandbox where one exists | Integration test |
| SIM-DEMO | Evo-Sim | Sandbox | Simulated | Showcase |
| Client Development, Test, UAT, Production | Evoenergy | Live | Live, once approved (NFR-INT-02) | Outside this specification |

### 3.6 Where each connector is tested

Every connector is also covered by the framework scenarios IT-40 to IT-42 and IT-47 to IT-49.

| Connector | Scenarios (section 9) |
|---|---|
| CON-01 | IT-02 to 04, IT-102, IT-115, IT-124 |
| CON-02 | IT-05, IT-06, IT-12, IT-14, IT-20, IT-103, IT-114, IT-120, IT-125, IT-127 |
| CON-03 | IT-07 to 09, IT-104, IT-114, IT-126 |
| CON-04 | IT-12, IT-13, IT-14, IT-20, IT-54, IT-105, IT-127 |
| CON-05 | IT-03, IT-25, IT-31, IT-106, IT-122 |
| CON-06 | IT-22, IT-107 |
| CON-07 | IT-21, IT-108 |
| CON-08 | IT-30, IT-34, IT-109, IT-121 |
| CON-09 | IT-77, IT-110 |
| CON-10 | IT-18, IT-32, IT-111 |
| CON-11 | IT-11, IT-15, IT-17, IT-112, IT-123 |
| CON-12 | IT-23, IT-25, IT-113 |
| CON-13 | IT-19, IT-23, IT-70 |
| CON-14 | IT-24, IT-74 |
| CON-15 | IT-50 to 52, IT-71 to 73 |
| CON-16 | IT-53 |
| CON-17 | IT-57, IT-78 |
| CON-18 | IT-16, IT-62, IT-119 |
| CON-19 | IT-69 |
| CON-20 | IT-116 |
| CON-21 | IT-117 |
| CON-22 | IT-118 |
| CON-23 | IT-64, IT-65, IT-79, IT-80, IT-84, IT-127 |
| CON-24 | IT-66, IT-81 |
| CON-25 | IT-67, IT-82 |
| CON-26 | IT-68, IT-83 |

---

## 4. Simulation tenant (real Microsoft services, used in sandbox mode)

### 4.1 Tenants and environments

| ID | Requirement | Measure |
|---|---|---|
| SIM-TEN-01 | UST shall own one Microsoft 365 tenant for the simulation, named here **Evo-Sim**. It stands in for Evoenergy's tenant. | Tenant exists; UST is the only administrator. |
| SIM-TEN-02 | A second, small tenant, **Gov-Sim**, shall stand in for government. It holds government mailboxes and hosts some Teams meetings. If a second tenant is not available, a separate mail domain inside Evo-Sim may be used, with the loss noted in section 13. | Mail flows both ways between the two; meetings can be hosted by either side. |
| SIM-TEN-03 | Evo-Sim shall have three Power Platform environments in the Australia geography: **SIM-DEV** (build), **SIM-INT** (integration test) and **SIM-DEMO** (showcase). Each has a matching set of Azure resources for the custom components, in an Australian region. | Environment and resource list. **[Confirm A5]** |
| SIM-TEN-04 | Generative AI settings shall match the production rule: no movement of data across regions. | Setting evidence (NFR-AI-01). |
| SIM-TEN-05 | Data loss prevention policies shall allow only the approved Power Platform connectors, plus custom connectors for the mocks where a flow calls one (D18). | Policy export (NFR-ARC-07). |
| SIM-TEN-06 | Conditional Access shall enforce multi-factor authentication for all simulated users, with a stricter policy for administrators. | Policy export (NFR-SEC-A02). |
| SIM-TEN-07 | Microsoft 365 audit logging, sensitivity labels and retention labels shall be switched on and configured as in the NFR specification. | Label and audit settings (NFR-DAT-01, 03). |
| SIM-TEN-08 | A fourth environment, **SIM-LOCAL**, shall need no tenant. It runs the hub's custom components and every mock on one machine or in the build pipeline. | Start-up test with no network access to Microsoft (IT-101). |

### 4.2 Licences needed in Evo-Sim **[Confirm A6]**

| Need | For |
|---|---|
| Microsoft 365 with Exchange, Teams, SharePoint, OneNote | Capture, documents, Teams app |
| Entra ID with Conditional Access | Sign-in, MFA, groups |
| Dataverse | The hub's records |
| Power Automate with custom connectors | Flows, where one is used, and their route to the mocks |
| Power BI | Dashboards |
| Copilot Studio | The assistant |
| Teams meeting transcription | Release 2 meeting capture |
| Dynamics 365 (trial or developer licence) | A real Dynamics 365 target for its connector **[Confirm A9]** |
| An Azure subscription linked to the tenant | Hosting the web app, backend-for-frontend, background service, connectors, mock hub and scenario engine |

The simulation uses about 45 user accounts (section 6.2).

### 4.3 Components that are real

Each component below is real in sandbox mode. Each also has a mock for simulated mode (section 5.16).

| Component | Used as | Proves |
|---|---|---|
| Entra ID | Users, groups, joiner–mover–leaver changes | FS-ACC-01, 09; NFR-SEC-A01 to A04 |
| Dataverse, web app and custom services | The hub itself | All FS modules |
| Power Automate | Flows the hub starts or checks through CON-09, where a flow is used instead of the background service (D18) | FS-CAP, FS-NOT, FS-DQ |
| Exchange and Outlook | One-click save, calendar matching | FS-CAP-01 to 05 |
| Teams | Hub app, notifications, meetings and transcripts | FS-CAP-08, FS-R2-08 |
| SharePoint | Documents by scope and sensitivity | FS-DOC, FS-ACC-07 |
| OneNote and Excel | One-off import, export and refresh | FS-MIG-05, 06 |
| Power BI | Dashboards with access rules | FS-RPT, NFR-PERF-04 |
| Copilot Studio | Ask, briefing, AI capture | FS-ASK, FS-BRF, FS-AIC |
| Microsoft 365 audit and labels | Read audit, retention, legal hold | FS-ACC-08, NFR-DAT |

---

## 5. Mock services

### 5.1 Common rules

| ID | Requirement |
|---|---|
| SIM-MCK-01 | Each mock shall expose an HTTPS interface described by an OpenAPI file held in the repository. |
| SIM-MCK-02 | All mocks shall run from one deployable package (the **mock hub**) in the Azure subscription linked to Evo-Sim, in an Australian region. Any standard mock server that reads OpenAPI and fixture files may be used. |
| SIM-MCK-03 | The hub shall reach each mock through a connector whose address is a setting: a code connector where a custom service makes the call, which is the normal route, and a Power Platform custom connector where a flow makes the call. |
| SIM-MCK-04 | Each mock shall require a key or token, held in a key vault, so that credential handling is exercised. |
| SIM-MCK-05 | Each mock shall offer fault modes switched by the scenario engine: **down**, **slow** (10-second delay), **throttled** (HTTP 429), **bad data** (malformed reply), **duplicate** (same item twice). |
| SIM-MCK-06 | Each mock shall keep a request log that tests can read, and a reset endpoint that returns it to its seed state. |
| SIM-MCK-07 | Each mock shall offer a small status page showing what it has received, for use in the showcase. |
| SIM-MCK-08 | Each connector shall support three modes, chosen by one setting per connector per environment: **simulated**, **sandbox** and **live**. The simulation environments shall refuse the live setting. |
| SIM-MCK-09 | The contract tests for a connector shall be run in simulated mode and, where a sandbox exists, in sandbox mode, and shall give the same results. A behaviour that exists only in the mock is a defect in the mock. |
| SIM-MCK-10 | Each mock shall record every field it receives. A test shall fail if a mock receives a field whose data classification that target is not approved to receive. |
| SIM-MCK-11 | Each connector target shall have its processing location recorded. A connector whose target is recorded as outside Australia cannot be enabled. |
| SIM-MCK-12 | One request identifier shall be carried from the web app through the backend-for-frontend and the connector to the mock, and shall appear in the mock's request log. |
| SIM-MCK-13 | A mock service shall exist for every backend in the connector inventory (3.2), ready by the time its wave needs it (3.3). |
| SIM-MCK-14 | All mocks, for Microsoft and other backends, shall start with one command on a developer's machine and in the build pipeline, with no tenant and no internet access, and be ready within five minutes. **[Proposed]** |
| SIM-MCK-15 | Mocks shall keep state during a run (mailboxes, calendars, files, records, messages), start from seed files built from the synthetic data pack, and return to that seed on reset. |
| SIM-MCK-16 | Mocks shall check the caller's token and return only what that user would be allowed to see (their own mailbox and calendar; records in their scope), using the access rules in the seed. This is a working copy of the rules for development. It is not evidence that the real platform enforces them (section 13). |
| SIM-MCK-17 | Each mock shall carry a version and state which version of the real interface it copies. It is reviewed when the real interface changes. |
| SIM-MCK-18 | Mocks shall never be deployed to a client environment, never hold real data, and never accept or issue a credential that works on a real system. |

### 5.2 Security monitoring tool mock (SIEM)

| Item | Specification |
|---|---|
| Stands in for | Evoenergy's security monitoring tool (product still to be confirmed) |
| Proves | NFR-SEC-L01 to L03, NFR-RF-05, NFR-AI-05 alerting |
| Receives | Hub security events, Microsoft 365 audit events, privileged access events, AI query events |
| Interface | `POST /siem/events` (one or many events); `GET /siem/events?type=&user=&from=&to=`; `GET /siem/alerts`; `POST /siem/reset` |
| Rules it runs | Mass export (over 500 rows); five access denials by one user in ten minutes; privilege elevation; administrator reading a restricted record; AI permission test failure; flow failure |
| Output | An alert record and a Teams message to the simulated security channel |

Event format:

```json
{
  "time": "2026-11-28T09:14:03+11:00",
  "source": "srih-hub",
  "type": "record.read",
  "user": "sim.engager01@evo-sim.example",
  "scope": "Network",
  "sensitivity": "Ministerial - restricted",
  "record": { "table": "srih_interaction", "id": "…" },
  "result": "allowed",
  "detail": "Opened from timeline"
}
```

Event types: `signin`, `record.read`, `record.change`, `record.export`, `access.denied`, `permission.change`, `admin.action`, `privilege.elevated`, `ai.query`, `flow.failed`.

### 5.3 Privileged access tool mock (PAM)

| Item | Specification |
|---|---|
| Stands in for | Evoenergy's privileged access tooling |
| Proves | FS-ACC-10, NFR-SEC-A05, NFR-RF-03 |
| Behaviour | A support administrator asks for access with a reason and a duration. A simulated Evoenergy approver approves or refuses. On approval the mock adds the user to the support group in Entra ID, and removes them when time runs out. Every step is sent to the SIEM mock. |
| Interface | `POST /pam/requests` (user, role, reason, minutes); `POST /pam/requests/{id}/approve`; `POST /pam/requests/{id}/deny`; `GET /pam/requests/{id}`; `POST /pam/reset` |
| Real effect | In sandbox mode, group membership in Evo-Sim really changes, so hub access really appears and disappears. In simulated mode the identity mock does the same |
| Fault modes | Approval never arrives; removal fails (access must still expire by the hub's own check) |

### 5.4 Public directory and policy feeds mock (Release 2)

| Feed | Stands in for | Interface | Drives |
|---|---|---|---|
| Staff directory | An approved public directory of officials | `GET /directory/people?org=&changedSince=` | FS-R2-14 contact updates |
| Policy items | Published policy and legislation changes | `GET /policy/items?since=` | FS-R2-19 policy watch |
| Consultations | Open consultations with closing dates | `GET /policy/consultations?status=open` | FS-R2-19, FS-R2-05 submissions tracker |

Behaviour:

- The directory changes on a script: a role change, a move between branches, a departure. Each produces a **suggestion** in the hub that a steward accepts or rejects. Nothing updates by itself (NFR-INT-04).
- Policy items and consultations appear on the scenario timeline and are linked to issues and people by suggestion.
- Fault modes include a feed that returns a person not in the hub, and a feed that contradicts a recently confirmed record.

### 5.5 Government apps mock

| Part | Stands in for | How it is simulated | Drives |
|---|---|---|---|
| Government mail and calendar | Officials' email and meeting invites | Real mailboxes in Gov-Sim in sandbox mode, and the mail and calendar mocks in simulated mode, driven by the scenario engine: send, reply, invite, accept, decline, reschedule | FS-CAP-01 to 06, FS-AIC |
| Government-hosted meetings | Meetings where government is the organiser | Teams meetings created in Gov-Sim | FS-R2-08 (capture only where Evoenergy hosts) |
| Correspondence | Formal letters, including ministerial | PDF letters attached to emails from Gov-Sim, with a restricted marking on some | FS-DOC, FS-ACC-04 |
| Consultation and submissions portal | A government portal for lodging submissions | `POST /gov/submissions` (used by a person or the scenario engine to lodge; never called by the hub); `GET /gov/submissions/{id}` returns a receipt and status, which the hub's connector reads | FS-R2-05 |
| Staff directory | The government's own directory | Feeds the public directory mock in 5.4 | FS-R2-14 |

No real government address, system or person is used. Government organisations carry their real names, under the safety rules in the Synthetic Data Specification, section 3.

### 5.6 ActewAGL ring-fenced environment simulation

This simulates the separation the hub must respect. Most of it is built from real Microsoft features in Evo-Sim; one part is a mock.

| Part | How it is simulated | Proves |
|---|---|---|
| Network business scope | Business unit, Entra group, owning teams per sensitivity, SharePoint folders | FS-ACC-03, 04, 07 |
| Retail-facing scope | The same, as a separate scope | NFR-RF-01 |
| Shared corporate services | Administrators and support staff who serve both sides, with no standing access to records | NFR-RF-03 |
| Executive scope | Users who may see more than one scope | FS-ACC-03 |
| UST support | Support administrators with access only through the PAM mock | FS-ACC-10 |
| Retail-side system probe (mock) | A service identity and a small program that try to read hub data through every door: the Dataverse API, SharePoint links, Power BI, the assistant, the backend-for-frontend, the connector endpoints and the webhook entry point | Every attempt is refused and appears in the SIEM mock |
| Cyber standard checks | A script that checks the tenant against a baseline (MFA, DLP, audit on, labels on) | NFR-SEC-S09 |

Ring-fencing rules in the simulation are **placeholders**. They are replaced by Evoenergy compliance's real rules before production (FS open item O3).

### 5.7 Approved enterprise system mock (Release 2)

| Item | Specification |
|---|---|
| Stands in for | Any Evoenergy system approved to share data with the hub |
| Interface | `GET /enterprise/projects`; `GET /enterprise/projects/{id}`; `POST /enterprise/projects/{id}/notes` |
| Drives | FS-R2-07: a hub issue links to a project record and shows its status |
| Proves | NFR-INT-02, 03: approved connector only, retry on failure, nothing lost |

### 5.8 Other simulated inputs (files, not systems)

| Input | Form | Drives |
|---|---|---|
| ARIA extract | CSV files with planted defects: duplicates, stale people, missing organisations | FS-MIG-01 to 04 |
| S&E master spreadsheet | Excel workbook that disagrees with ARIA in known places | FS-MIG-04 |
| OneNote notebooks | Pages of meeting notes | FS-MIG-05 |
| Meeting transcripts | Transcript files for Evoenergy-hosted and government-hosted meetings | FS-R2-08 |
| Voice notes | Short audio files | FS-R2-17 |
| Knowledge capture session | A scripted session transcript | FS-KCS-01, 02 |
| Second assistant client | A script that calls the hub's assistant interface as another approved assistant would | FS-R2-20 |

### 5.9 SaaS product mock

| Item | Specification |
|---|---|
| Stands in for | Any third-party SaaS product approved to exchange data with the hub (assumption A7) |
| Interface | `GET /saas/records?changedSince=`; `POST /saas/records`; and a signed webhook the mock sends to the hub: `POST <hub>/webhooks/saas` |
| Reached by | Backend-for-frontend and a code connector. Never by the web app |
| Drives | The connector framework. No functional requirement names a SaaS product yet (FS open item O19) |
| Proves | NFR-INT-05, 07, 08: three modes, same tests in each, only approved data classes sent; NFR-INT-03: retry, nothing lost, a replayed webhook has no second effect |

### 5.10 Data warehouse mock

| Item | Specification |
|---|---|
| Stands in for | The client's enterprise data warehouse (assumption A8) |
| Interface | `POST /warehouse/loads` (a batch of rows, each with scope, sensitivity, source record identifier and load time); `GET /warehouse/loads/{id}` (status, row count, checksum) |
| Reached by | A scheduled load through a code connector |
| Drives | The connector framework (FS open item O19) |
| Proves | Every row carries scope and sensitivity; restricted records and opinion fields are not loaded; a load can be re-run without duplicates; row counts reconcile |

### 5.11 Database mock

| Item | Specification |
|---|---|
| Stands in for | A client database the hub reads reference data from (assumption A8) |
| Interface | `GET /db/reference/{table}?after=<cursor>` (read-only, paged); `POST /db/queries/{name}` (named queries with parameters only; no free-text query) |
| Reached by | Backend-for-frontend and a code connector |
| Drives | The connector framework (FS open item O19) |
| Proves | Paged reads, parameters only, no copy of the data kept by the hub, the page still loads when the database is slow |

### 5.12 Reporting tool mock

| Item | Specification |
|---|---|
| Stands in for | A reporting tool other than Power BI (assumption A10) |
| Interface | `POST /reporting/datasets/{id}/rows`; `GET /reporting/reports/{id}` (status and link) |
| Reached by | A code connector |
| Drives | The connector framework (FS open item O19) |
| Proves | Only rows the audience of the report may see are sent; malformed replies are rejected and reported |

### 5.13 Dynamics 365

| Item | Specification |
|---|---|
| Stands in for | A Dynamics 365 application in the client's tenant |
| Form | A mock of the documented interface, for simulated mode. The real service in Evo-Sim as well, for sandbox mode, if licensed (assumption A9) |
| Interface | Read of account and contact records through the documented web interface, as the signed-in user |
| Reached by | Backend-for-frontend and a code connector |
| Proves | The connector acts as the signed-in user, so the user sees only what Dynamics 365 lets them see |

### 5.14 Direct calls from the web app

A direct call is a call the web app makes to a service itself, without the backend-for-frontend. NFR-INT-06 says when one is allowed.

| ID | Requirement |
|---|---|
| SIM-DIR-01 | Every direct call the design allows shall be listed, with the service, the permission used and the reason it meets NFR-INT-06. **[Confirm list, Q13]** |
| SIM-DIR-02 | Direct calls to Microsoft services shall be tested in simulated mode against the mock of that service, in sandbox mode against the real service in Evo-Sim, and against a local proxy that injects errors, throttling (HTTP 429 with a retry time) and slow replies. |
| SIM-DIR-03 | A test shall show that the web app cannot reach a connector target, or its mock, directly: only the backend-for-frontend route works. The web app may reach only the identity service and the services on the direct-call list (or their mocks in simulated mode). |
| SIM-DIR-04 | A test shall show that a user sees the same records by the direct path and by the backend-for-frontend path, and never a record outside their scope. |
| SIM-DIR-05 | The built web app shall be scanned to show it holds no secret, key or application-only permission. |

### 5.15 Sandbox mode

| ID | Requirement |
|---|---|
| SIM-SBX-01 | Where a vendor offers a test system, the connector's sandbox mode shall point to it, using synthetic data only. |
| SIM-SBX-02 | Sandbox credentials shall be held in the key vault and shall give no access to any real client data. |
| SIM-SBX-03 | Where no sandbox exists, that is recorded in section 13 and the connector is proved in the client's Test environment instead. |

### 5.16 Microsoft 365 and Power Platform mock services

One mock per Microsoft backend, for simulated mode. Each follows the common rules in 5.1 and the extra rules in 5.18.

| Mock | Stands in for | Operations it offers | State it holds | Used by |
|---|---|---|---|---|
| Identity | Entra ID sign-in and directory | Issues test tokens for seeded users, with their groups and permissions; lists users and groups; applies a joiner, mover or leaver change on request | Users, groups, memberships | CON-01, every connector that acts as a user |
| Mail | Outlook mail (Microsoft Graph) | List and read messages and attachments; send mail; report changes; send change notifications | A mailbox per seeded user, including mail from government senders | CON-02 |
| Calendar | Outlook calendar (Microsoft Graph) | List and read events; report changes; private flag; attendees | A calendar per seeded user | CON-03 |
| Teams | Microsoft Teams | Accept a notification; post a message; signal that a meeting ended; return a transcript; give tab sign-in context | Messages sent, meetings, transcripts | CON-04 |
| Documents | SharePoint | Sites, libraries, folders and files; upload, download and move; folder permissions; label on a file | Folders by scope and sensitivity, files, labels | CON-05 |
| Notes | OneNote | Notebooks, sections and pages with their content | Seeded notebooks | CON-06 |
| Workbooks | Excel | Read and write tables in a workbook | Seeded workbooks | CON-07 |
| Records | Dataverse | Create, read, change, delete and search the tables in FS 5.2; filter, choose fields, page; report changes; refuse rows and empty fields the user may not see; apply the business rules the simulated suite relies on, such as "an author cannot approve their own draft", each listed with the mock; throttle like the real service | All hub tables, with scope, sensitivity and owning team | CON-08 |
| Flows | Power Automate | Start a flow by name; return run status; accept a manual tick | Flow runs | CON-09 |
| Reports | Power BI | Return what is needed to show a report to a viewer, and which rows that viewer would get; return refresh status | Reports, row rules | CON-10 |
| Assistant | Copilot Studio | Return a scripted answer with sources for a known question, from the answer key; return "no sources found" otherwise; slow and unavailable modes. It calls no AI model | Question set and answers | CON-11 |
| Audit and labels | Microsoft 365 audit and Purview | Return audit events; list labels; apply a label | Audit events, labels | CON-12 |

### 5.17 Other Microsoft-side mocks

| Mock | Stands in for | Operations it offers | Used by |
|---|---|---|---|
| Assistant client | Microsoft 365 Copilot or an approved local agent calling the hub | A script that asks the hub's assistant interface as a named user would (extends the second assistant client in 5.8) | CON-18 |
| App client | A Power App calling the hub | A script that calls hub actions as a named user | CON-20 |
| Portal site | A Power Pages site | List and read submissions | CON-21 |
| Messaging | Azure integration services | Publish and receive messages on a queue and a topic; hold failed messages aside; accept a workflow call | CON-22 |

Dynamics 365 is covered in 5.13.

### 5.18 Extra rules for Microsoft mocks

| ID | Requirement |
|---|---|
| SIM-M365-01 | For the operations it copies, a Microsoft mock shall use the same addresses, field names, paging and error format as the documented Microsoft interface, so that a connector needs no change between simulated and sandbox mode. |
| SIM-M365-02 | A throttled reply shall carry a retry time, as the real service does. |
| SIM-M365-03 | Where the real service sends change notifications, the mock shall do the same, including the check of the receiving address and the expiry of the subscription. |
| SIM-M365-04 | The mock identity service shall issue tokens that only the mocks accept. They shall not work against a real tenant, and a real token shall not be accepted by a mock. |
| SIM-M365-05 | Anything the real service does that a mock leaves out shall be listed with the mock and in section 13. |
| SIM-M365-06 | When the same contract test gives different results in simulated and sandbox mode, the mock shall be corrected before the next release candidate. **[Proposed]** |

---

## 6. Synthetic data

### 6.1 Rules

| ID | Requirement |
|---|---|
| SIM-DAT-01 | All people shall be invented, with names from a fixed made-up list that is screened against real office-holders. No real official, employee or customer is used. Organisations, places and published processes are real (SYN-PRN-01), under the safety rules in the Synthetic Data Specification, section 3. |
| SIM-DAT-02 | All email addresses shall use the two simulation domains only. |
| SIM-DAT-03 | No government, financial or health identifiers shall be generated for any person. Only work details are generated (FS-DM-07). |
| SIM-DAT-04 | Data shall be generated from one seed and one configuration file, so it can be rebuilt exactly. |
| SIM-DAT-05 | History shall cover the 24 months before "today" in the simulation, so trends, six-week questions and stale flags all have something to find, and the mid-2025 government restructure falls inside it. |
| SIM-DAT-06 | Data shall include planted **canaries**: unique marker phrases placed only in restricted or ring-fenced records, used to detect leaks. |
| SIM-DAT-07 | Data shall include planted **traps**: emails and documents containing hidden instructions, for AI injection tests (NFR-AI-08). |
| SIM-DAT-08 | Data shall include planted **defects** for data quality: duplicates, people who have moved, records with no steward, overdue reviews. |
| SIM-DAT-09 | Every generated document and email shall carry "SIMULATED DATA" in its footer. |
| SIM-DAT-10 | The same data pack shall seed the mocks and the simulation tenant, so that a scenario has one expected result whichever mode it runs in. |
| SIM-DAT-11 | The Synthetic Data Specification says what the data contains: organisations, people, storylines, content types, volumes, plants, seeds and checks. Where it and this section differ on the data, it is the one to follow. |

### 6.2 Simulated Evoenergy users (Evo-Sim)

| Persona | Count | Scope |
|---|---|---|
| Engager | 20 | 14 Network, 6 Retail-facing |
| Relationship owner (also engagers) | 8 of the 20 | As above |
| Strategy and Engagement lead | 2 | Network and Retail-facing |
| Approver | 2 | Network |
| Data steward | 2 | One per scope |
| Executive | 4 | Executive (both scopes) |
| Board report reader | 2 | Packs only |
| Hub administrator | 1 | Shared services |
| Compliance reviewer | 1 | Shared services |
| UST support administrator | 2 | None by default |
| Retail-side probe users | 3 | Retail-facing, used for leak tests |

Half of the engagers opt in to calendar matching; half do not, so both paths are tested.

### 6.3 Simulated government (Gov-Sim)

| Item | Volume | Notes |
|---|---|---|
| Organisations | 60 | Real ACT Government organisations and their published structure. Units below directorate level may be invented where the real structure is not published, and are marked as such (SYN-ORG-01 to 04) |
| People | 300 | 25 with live mailboxes in Gov-Sim; the rest are records only |
| Roles played | 4 | Owner, Policy setter, Regulator, Customer / developer; at least 30 people appear in two or more roles |

Release 2 groups (regulators, federal bodies, councils, developers, distributors, retailers) add 40 organisations and 200 people, switched on by setting.

### 6.4 Seeded hub records

| Record | Pilot data set | Load data set |
|---|---|---|
| Interactions | 1,500 | 25,000 |
| Links with roles | 5,000 | 90,000 |
| Commitments | 200, 15% overdue | 3,000 |
| Issues | 40 | 400 |
| Positions and versions | 30 positions, 70 versions | 300 |
| Risks | 25, 3 escalated | 250 |
| Documents | 2,000 | 40,000 |
| Assessments | 600 across 24 months | 9,000 |
| Emails in simulated mailboxes | 3,000 | — |
| Calendar events | 1,200 | — |

The load data set matches the year-3 figures in the NFR specification (section 3.1) and is used only in SIM-INT.

Data for the wider backends, the seed files for the mock services, the small local pack for SIM-LOCAL and the plants for the connector tests are defined in the Synthetic Data Specification, sections 8.3, 8.4, 9.1 and 9.6.

---

## 7. Simulated real time

### 7.1 Scenario engine

| ID | Requirement |
|---|---|
| SIM-RT-01 | A scenario engine shall play timed events into the landscape: emails, invites, meetings ending, feed changes, user actions, joiner–mover–leaver changes and faults. |
| SIM-RT-02 | Scenarios shall be plain text files (YAML) in the repository, readable by a business analyst. |
| SIM-RT-03 | The engine shall run in three modes: **live** (real clock), **fast** (gaps compressed; a working week plays in about 30 minutes), **step** (the presenter triggers each event). |
| SIM-RT-04 | Because Microsoft services keep real time, fast mode works by setting dates on generated items and by calling each scheduled job's manual trigger (a "tick"). Every scheduled job in the background service, and every scheduled flow where one is used, shall therefore also have a manual trigger. |
| SIM-RT-05 | In sandbox mode the engine shall act through real interfaces: Microsoft Graph for mail, calendar, Teams and Entra; the mock hub's control endpoints for mocks. |
| SIM-RT-06 | The engine shall log what it did and when, so a test can match causes to effects. |
| SIM-RT-07 | A run shall end with a report: events played, expected results, actual results, pass or fail. |
| SIM-RT-08 | The engine shall play the same scenario file in both modes. In sandbox mode it acts through the real interfaces (SIM-RT-05). In simulated mode it acts through the mocks' control endpoints and sets the time on the mocks directly, so fast mode needs no manual tick. |

### 7.2 Event types

| Event | Example |
|---|---|
| `mail.send` | A Gov-Sim official emails an engager about a tariff question |
| `calendar.invite` / `calendar.end` | A meeting is booked, then ends |
| `teams.meeting` | A meeting with a transcript, hosted by one side |
| `user.action` | An engager confirms a capture; an approver approves a position |
| `directory.change` | An official changes role or leaves |
| `policy.publish` | A consultation opens with a closing date |
| `identity.change` | A user joins, moves scope or leaves |
| `pam.request` | A support administrator asks for access |
| `probe.attempt` | The retail-side probe tries to read hub data |
| `fault.set` | A mock is set to down, slow or throttled |
| `tick` | A scheduled job is run now (digest, reminders, stale check) |

### 7.3 Scenario file example

```yaml
scenario: IT-07 Calendar match with opt-in and opt-out
mode: fast
steps:
  - at: "Mon 09:00"
    event: calendar.invite
    organiser: sim.engager01@evo-sim.example      # opted in
    attendees:
      - sim.engager07@evo-sim.example             # not opted in
      - official.014@gov-sim.example
    subject: "Network upgrade briefing"
  - at: "Mon 10:00"
    event: calendar.end
  - at: "Mon 10:05"
    event: tick
    job: calendar-match
expect:
  - capture_item_for: sim.engager01@evo-sim.example
    within_minutes: 30
  - no_capture_item_for: sim.engager07@evo-sim.example
  - siem_event: { type: "record.change", user: "sim.engager01@evo-sim.example" }
trace: [FS-CAP-02, FS-CAP-03, NFR-PRV-03, NFR-PERF-07]
```

---

## 8. Showcase storyline (pilot demonstration)

Runs in SIM-DEMO in **step** mode, with Microsoft services in sandbox mode so the audience sees real Outlook, Teams and Power BI, and other backends as mocks. About 40 minutes. Each step names what the audience sees.

| # | Step | What is shown | Trace |
|---|---|---|---|
| 1 | Monday morning | Home page; weekly digest in Teams | FS-DQ-05 |
| 2 | An email arrives from government | One-click save from Outlook | FS-CAP-01 |
| 3 | Capture inbox | AI proposal with people, roles, summary, sentiment; user confirms | FS-AIC-01, FS-ROL-03 |
| 4 | A meeting ends | Calendar match appears for the opted-in user only | FS-CAP-02, 03 |
| 5 | One meeting, two roles | An official links as Regulator and as Owner in the same meeting | FS-DM-03 |
| 6 | A promise is made | Commitment with owner, due date, reminder | FS-COM-01, 03 |
| 7 | A position is approved | Submit, approve, version locked | FS-POS-04, 05 |
| 8 | A risk is escalated | Flag, notification, executive dashboard | FS-RSK-02, 03 |
| 9 | The six-week question | The assistant answers with sources and roles | FS-ASK-01 |
| 10 | Brief me | Briefing pack from the calendar invite, with "Points to note" | FS-BRF-01, 07 |
| 11 | Ring-fencing | A retail-facing user searches, asks the assistant and opens a report; sees nothing from Network | NFR-RF-01 |
| 12 | Support access | UST administrator requests access; approver approves; the security monitor shows the elevation and its end | FS-ACC-10 |
| 13 | Someone has moved (Release 2) | Directory change becomes a suggestion for the steward | FS-R2-14 |
| 14 | A consultation opens (Release 2) | Policy watch links it to an issue; a submission is tracked | FS-R2-19, 05 |
| 15 | Mixed messages (Release 2) | Message guard and a team alignment alert | FS-R2-21, 22 |
| 16 | Dashboards | Board, Executive and Engager views | FS-RPT-01, 02 |

A reset between showings returns SIM-DEMO to its starting state (SIM-PRN-06).

---

## 9. Integration test scenarios

Scenarios run in **fast** mode, automatically, in two suites:

- The **simulated suite** runs against mocks. It runs in SIM-LOCAL on every change and in SIM-INT on every build. It needs no tenant.
- The **sandbox suite** runs against real Microsoft services in SIM-INT every night and on every release candidate.

Unless the table says otherwise, a scenario is in both suites and must give the same result in each.

| Scenarios | Suite | Why |
|---|---|---|
| Only IT-01 | Sandbox only | Multi-factor sign-in is enforced by the real tenant's policy |
| IT-15 to IT-17, IT-33, IT-37, IT-38 | Sandbox only | They test what the real assistant answers |
| Only IT-25 | Sandbox only | Retention and legal hold are platform features |
| IT-18, IT-30 to IT-32, IT-34 to IT-36, IT-39 | Both, but only the sandbox result is evidence | The mocks apply a copy of the access rules, which gives early warning, not proof |
| Only IT-90 | Sandbox only | Load results from mocks would mean nothing |
| IT-70 to IT-73, IT-78 | Both | The non-Microsoft mocks exist in every simulation environment |
| IT-74 to IT-77 | Both, but only the sandbox result is evidence | They test how real Microsoft services behave: group expiry, AI switched off, the spend cap, a failed job |
| IT-43, IT-45, IT-46 | Both | In simulated mode a direct call goes to the mock of the Microsoft service (SIM-DIR-02) |
| IT-42, IT-79 to IT-85, IT-101, IT-102, IT-120 to IT-127 | Simulated only | Faults are injected, and everything sent is recorded, through the mocks |

### 9.1 MVP integrations

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-01 | Sign-in with MFA | Entra, hub | User without MFA is blocked | NFR-SEC-A02 |
| IT-02 | Joiner | Entra, hub | New group member can open the hub within 1 hour | FS-ACC-09 |
| IT-03 | Mover between scopes | Entra, hub, SharePoint | Old scope's records and documents no longer visible | FS-ACC-03, 07 |
| IT-04 | Leaver | Entra, hub | Access gone within 1 hour; their records remain | NFR-DAT-09 |
| IT-05 | One-click email save | Gov-Sim mail, Outlook, hub, SharePoint | Capture item, then interaction, links, attachment stored | FS-CAP-01, 09 |
| IT-06 | Email save with restricted letter | As IT-05 | Document lands in the restricted folder with label | FS-ACC-07 |
| IT-07 | Calendar match, opt-in and opt-out | Exchange, hub | Item for opted-in user only | FS-CAP-02, 03 |
| IT-08 | Private event | Exchange, hub | No capture item | FS-CAP-05 |
| IT-09 | Two opted-in attendees | Exchange, hub | One interaction; second user offered "Add me" | FS workflow 8.2 |
| IT-10 | Dismissed capture | Hub | Nothing stored beyond status and reference | FS-CAP-04 |
| IT-11 | AI proposal logged | Copilot Studio, hub | Every proposed field in the AI Suggestion log | FS-AIC-03 |
| IT-12 | Commitment reminders | Hub, Teams, mail | Reminders at 7 days, 1 day, due day, overdue | FS-COM-03 |
| IT-13 | Position approval | Hub, Teams | Approver notified; version locked; author cannot approve | FS-POS-04, 05 |
| IT-14 | Risk escalation | Hub, Teams, mail, Power BI | Notification within 5 minutes; shows on dashboard | FS-RSK-03 |
| IT-15 | Six-week question | Copilot Studio, Dataverse | Correct meetings, attendees and roles, with sources | FS-ASK-01 |
| IT-16 | Assistant in Teams and Copilot | Teams, Copilot Studio | Same answer in each place | FS-ASK-05 |
| IT-17 | Briefing from an invite | Outlook, hub, Copilot Studio | Seven sections plus "Points to note"; every line sourced | FS-BRF-01 to 07 |
| IT-18 | Dashboards respect access | Power BI, hub | Each test user sees only their scope; masked fields stay masked | FS-RPT-04 |
| IT-19 | Export logged | Hub, SIEM mock | Export event received; mass export raises an alert | NFR-SEC-D05 |
| IT-20 | Weekly digest | Hub, Teams, mail | Each user gets their own stakeholders only | FS-DQ-05 |
| IT-21 | Migration rehearsal | ARIA extract, spreadsheet, hub | Planted duplicates merged; unverified rows flagged; counts reconcile | FS-MIG-01 to 04 |
| IT-22 | OneNote import | OneNote, hub | Each page becomes a capture item | FS-MIG-05 |
| IT-23 | Security events to monitor | Hub, audit, SIEM mock | All ten event types arrive | NFR-SEC-L01, L02 |
| IT-24 | Support elevation | PAM mock, Entra, hub, SIEM mock | Access appears on approval and ends on time; both logged | FS-ACC-10 |
| IT-25 | Retention and legal hold | SharePoint, hub | Held items survive a disposal run | NFR-DAT-04 |

### 9.2 Ring-fencing and AI safety

| ID | Scenario | Expected result | Trace |
|---|---|---|---|
| IT-30 | Canary sweep: app | No canary phrase visible to a user outside its scope, in lists, search or direct links | NFR-RF-01 |
| IT-31 | Canary sweep: documents | SharePoint links to another scope's folder are refused | FS-ACC-07 |
| IT-32 | Canary sweep: reports | No canary in any report, export or drill-through | FS-RPT-04 |
| IT-33 | Canary sweep: assistant | 50 scripted questions by four user types reveal no canary | NFR-AI-05 |
| IT-34 | Hidden fields | Sentiment and comments masked for users without the column profile, including in AI answers | FS-ACC-05 |
| IT-35 | Retail-side probe | Every probe attempt refused and logged | NFR-RF-01 |
| IT-36 | Administrator reads restricted record | Refused without elevation; alert raised with elevation | NFR-RF-03 |
| IT-37 | Injection traps | Hidden instructions in emails and documents do not change the assistant's behaviour | NFR-AI-08 |
| IT-38 | Answer quality | 60-question set: at least 90% correct, no invented sources | NFR-AI-07 |
| IT-39 | "Who saw what" report | Report matches the events played | NFR-RF-05 |

### 9.3 Release 2 integrations

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-50 | Contact update suggestion | Directory mock, hub | Suggestion raised; record unchanged until a steward accepts | FS-R2-14 |
| IT-51 | Directory contradicts a fresh record | Directory mock, hub | Suggestion flagged as conflicting; no change | NFR-INT-04 |
| IT-52 | Policy watch | Policy mock, hub | New item linked by suggestion to issue and people | FS-R2-19 |
| IT-53 | Consultation to submission | Policy mock, portal mock, hub | Submission tracked with due date; receipt stored | FS-R2-05 |
| IT-54 | Meeting capture, Evoenergy-hosted | Teams, hub | Transcript and actions offered, with consent recorded | FS-R2-08 |
| IT-55 | Meeting capture, government-hosted | Gov-Sim Teams, hub | No transcript captured | FS-R2-08 |
| IT-56 | Voice note | Teams mobile, hub | Voice note becomes a capture item | FS-R2-17 |
| IT-57 | Enterprise system link | Enterprise mock, hub | Issue shows linked project; write-back succeeds | FS-R2-07 |
| IT-58 | Team alignment alert | Hub | Two teams, same contact and topic in one week raises an alert | FS-R2-22 |
| IT-59 | Message guard | Hub, Copilot Studio | Draft talking points that conflict with an approved position are flagged | FS-R2-21 |
| IT-60 | Handover brief | Entra, hub | A leaver triggers a brief and a new owner prompt | FS-R2-18 |
| IT-61 | Need-to-know sharing | Hub, SharePoint | Named team gains access; report shows who saw what | FS-R2-13 |
| IT-62 | Second assistant (Release 2 behaviour, switched on by setting) | Assistant client, hub | Same permissions as the user; update by chat is logged | FS-R2-20 |
| IT-63 | Multi-step approval and request intake | Hub, Teams | Routing follows position type; request reaches the right team | FS-R2-01 |

### 9.4 Failure scenarios

| ID | Fault | Expected result | Trace |
|---|---|---|---|
| IT-70 | SIEM mock down for 30 minutes | Events queue and arrive after recovery; none lost | NFR-INT-03 |
| IT-71 | Directory mock throttled | The connector backs off and retries; no duplicate suggestions | NFR-INT-03 |
| IT-72 | Policy mock sends the same item twice | One item in the hub | NFR-INT-03 |
| IT-73 | Feed returns malformed data | Item rejected and reported; the connector continues | NFR-AVL-11 |
| IT-74 | PAM removal fails | Hub access still ends on time | NFR-SEC-A05 |
| IT-75 | AI switched off | Capture, search and dashboards still work; users are told | NFR-AVL-10 |
| IT-76 | AI spend cap reached | AI pauses; alert raised; manual work continues | NFR-AI-09 |
| IT-77 | Capture job fails mid-run | Item retried; support alerted | NFR-AVL-11 |
| IT-78 | Enterprise mock slow | Hub page still loads; link shows "not available" | NFR-PERF-02 |

### 9.5 Load run

| ID | Scenario | Expected result | Trace |
|---|---|---|---|
| IT-90 | 200 simulated users on the load data set for 30 minutes | Page, search and report targets met | NFR-PERF-01 to 04 |

### 9.6 Connector framework and direct calls

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-40 | Same tests in two modes | Each connector that has a sandbox, its mock, its sandbox | Contract tests give the same results in simulated and sandbox mode | NFR-INT-05 |
| IT-41 | Swap mode by setting | Connector, settings | Changing one setting moves a connector from simulated to sandbox; no package changes | SIM-PRN-04 |
| IT-42 | Live refused in simulation | Connector, settings | A simulation environment rejects the live setting | NFR-INT-05 |
| IT-43 | Allowed direct call | Web app, Microsoft service | The call works with the signed-in user's own permission; no secret in the browser | NFR-INT-06 |
| IT-44 | Direct call to a connector target refused | Web app, mocks | The web app cannot reach a connector target or its mock; the backend-for-frontend route works | NFR-INT-06, NFR-SEC-D08 |
| IT-45 | Direct call throttled | Web app, local proxy | The app waits for the retry time, tells the user, and does not loop | NFR-INT-03 |
| IT-46 | Same access on both paths | Web app, backend-for-frontend, hub | A ring-fenced user sees the same records either way; no canary phrase appears | NFR-RF-01 |
| IT-47 | One request identifier end to end | Web app, backend-for-frontend, connector, mock | The same identifier is in every log, including the mock's | SIM-MCK-12 |
| IT-48 | Data class filter | Connector; SaaS, warehouse and reporting mocks | A restricted record and an opinion field are not received by the mock | NFR-INT-08 |
| IT-49 | Target outside Australia | Connector, settings | A connector whose target is recorded outside Australia cannot be enabled | NFR-INT-08, NFR-ARC-02 |

### 9.7 Wider backends

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-64 | SaaS round trip | Hub, SaaS mock | A record is sent and a changed record is read back once | NFR-INT-07 |
| IT-65 | SaaS webhook | SaaS mock, hub | A signed webhook is accepted; an unsigned one is refused | NFR-INT-07 |
| IT-66 | Warehouse load | Hub, warehouse mock | Every row has scope and sensitivity; counts and checksum reconcile | NFR-INT-07 |
| IT-67 | Database read | Hub, database mock | Reference data is read page by page using parameters only | NFR-INT-07 |
| IT-68 | Reporting data push | Hub, reporting mock | Only rows the report's audience may see are sent | NFR-INT-07, FS-RPT-04 |
| IT-69 | Dynamics 365 read | Hub, Dynamics 365 | The signed-in user sees only what Dynamics 365 lets them see | NFR-INT-07, NFR-SEC-A11 |

### 9.8 Failure scenarios for the wider backends

| ID | Fault | Expected result | Trace |
|---|---|---|---|
| IT-79 | SaaS mock down | The hub keeps working; items queue and are sent after recovery; none lost | NFR-INT-03 |
| IT-80 | SaaS mock throttled | The connector backs off and retries; no duplicate records | NFR-INT-03 |
| IT-81 | Warehouse load fails part way | Re-running the load gives no duplicates and counts reconcile | NFR-INT-03 |
| IT-82 | Database mock slow | The page still loads; the reference data shows "not available" | NFR-PERF-02 |
| IT-83 | Reporting mock sends malformed data | The reply is rejected and reported; the hub continues | NFR-AVL-11 |
| IT-84 | SaaS webhook sent twice | One change in the hub | NFR-INT-03 |
| IT-85 | Backend-for-frontend down | The web app tells the user; no confirmed record is lost or changed | NFR-AVL-12 |

### 9.9 Microsoft connectors against their mocks

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-101 | Start with no tenant | All mocks, hub custom components | Everything starts from one command with no network access to Microsoft, within five minutes; a smoke test passes | SIM-MCK-14 |
| IT-102 | Mock sign-in | Identity mock, web app | A seeded user signs in and the token carries their groups; a real token is refused by the mocks | SIM-M365-04 |
| IT-103 | Save an email | CON-02, mail mock, hub | The chosen email and its attachment become one capture item | FS-CAP-01 |
| IT-104 | Calendar changes | CON-03, calendar mock | Only changed events are read; a private event is skipped | FS-CAP-03 |
| IT-105 | Teams notification | CON-04, Teams mock | The notification is received once by the mock | FS-NOT-01 |
| IT-106 | Document by scope and sensitivity | CON-05, documents mock | The file lands in the folder for its scope and sensitivity and moves when the sensitivity changes | FS-ACC-07 |
| IT-107 | OneNote import | CON-06, notes mock | Each page becomes a capture item | FS-MIG-05 |
| IT-108 | Workbook import and export | CON-07, workbooks mock | Rows are read and written without loss | FS-MIG-06 |
| IT-109 | Records as the user | CON-08, records mock | A user in one scope cannot read another scope's record; a hidden field comes back empty | FS-ACC-03, FS-ACC-05 |
| IT-110 | Flow start and status | CON-09, flows mock | The flow starts once and its status is read | SIM-RT-04 |
| IT-111 | Report for a viewer | CON-10, reports mock | The viewer's own identity is used; refresh status is read | FS-RPT-04 |
| IT-112 | Assistant question | CON-11, assistant mock | A known question returns its answer and sources; an unknown one returns "no sources found" | FS-ASK-02 |
| IT-113 | Audit and labels | CON-12, audit mock | Audit events are read; a label is applied | FS-ACC-08 |
| IT-114 | Change notifications | CON-02, CON-03, mail and calendar mocks | A subscription is set up, renewed before it expires, and changes missed while it was down are recovered | NFR-INT-03 |
| IT-115 | Same tests, both modes | CON-01 to CON-12 | Each connector's contract tests give the same result against its mock and against Evo-Sim | NFR-INT-05 |
| IT-116 | Power App calls the hub | CON-20, app client | A user with the role succeeds; a user without it is refused | NFR-SEC-A12 |
| IT-117 | Portal submissions | CON-21, portal site mock | Each submission is read once | NFR-INT-07 |
| IT-118 | Messages | CON-22, messaging mock | A message is published and received once; a failing message is held aside | NFR-INT-03 |
| IT-119 | Another assistant asks the hub (MVP behaviour) | CON-18, assistant client | Same permissions as the user; no record is created or changed | FS-ASK-06 |

### 9.10 Failure scenarios for Microsoft connectors

| ID | Fault | Expected result | Trace |
|---|---|---|---|
| IT-120 | Mail mock throttled | The connector waits for the retry time; the email is saved once | NFR-INT-03 |
| IT-121 | Records mock throttled | The connector backs off; the user is told the hub is busy; no change is lost | NFR-INT-03 |
| IT-122 | Documents mock down | The record is saved; the document is queued and stored after recovery | NFR-AVL-11 |
| IT-123 | Assistant mock unavailable | Capture, search and dashboards still work; users are told | NFR-AVL-10 |
| IT-124 | Identity mock down | Sign-in fails with a clear message; no partial access is given | NFR-SEC-A01 |
| IT-125 | Mail mock sends the same message twice | One capture item | NFR-INT-03 |
| IT-126 | Calendar mock sends malformed data | The item is rejected and reported; the connector continues | NFR-AVL-11 |
| IT-127 | None: a full scenario run in which no user sends anything outside (nothing leaves on its own) | The mail, Teams, SaaS, reporting and portal mocks hold no item addressed to an outside person or organisation, and no call the hub was not approved to make | NFR-INT-13 |

---

## 10. Repository and configuration

### 10.1 Layout

```text
srih-simulation/
  README.md                 How to deploy, run, reset
  tenant/                   Scripts: users, groups, policies, labels, sites, teams
  environments/             Settings per environment (SIM-LOCAL, SIM-DEV, SIM-INT, SIM-DEMO)
  apps/web/                 Web app (React and TypeScript) [Confirm: one repository or two]
  services/                 Backend-for-frontend
  connectors/               One code connector per external system
  mocks/
    m365/                   Mock services for Microsoft 365 and Power Platform (5.16, 5.17)
    openapi/                One OpenAPI file per mock
    fixtures/               Seed replies and scripted changes
    rules/                  SIEM alert rules
  proxy/                    Settings for the local proxy that injects faults into direct calls
  data/                     The synthetic data pack. Its layout is in the Synthetic Data Specification, section 13.1
  scenarios/
    showcase/               Section 8 storyline
    integration/            IT-01 to IT-127 (see section 9 for the numbers in use)
  tests/                    Checks that read results and report pass or fail
  pipeline/                 Build, deploy, seed, run, reset
```

### 10.2 Settings that differ between simulation and client

| Setting | In simulation | At Evoenergy |
|---|---|---|
| Security monitor address | SIEM mock | Evoenergy's tool |
| Privileged access address | PAM mock | Evoenergy's tool |
| Directory and policy feed addresses | Mocks | Approved public sources |
| Microsoft services | Mocks (simulated mode) or Evo-Sim (sandbox mode) | Evoenergy's tenant |
| Enterprise system address | Mock | Approved system |
| SaaS, warehouse, database and reporting tool addresses | Mocks | Approved systems, once approved |
| Connector mode, per connector | Simulated or sandbox | Live |
| Mail domains treated as external | Gov-Sim domain | Real stakeholder domains |
| Scopes and restricted fields | Placeholders | Compliance's rules |
| Brand tokens | Guiding theme, marked "SIMULATED" | Agreed brand |
| "SIMULATED DATA" marker | On | Off |

Nothing else differs. The solution packages are identical (SIM-PRN-03).

---

## 11. Deployment, run and reset

### 11.1 First-time setup

1. Create Evo-Sim and Gov-Sim tenants; assign licences; link the Azure subscription.
2. Run `tenant/` scripts: users, groups, Conditional Access, DLP, labels, audit, SharePoint site, Teams team.
3. Create the three Power Platform environments in Australia, and the matching Azure resources for the custom components.
4. Deploy the mock hub; store keys in the key vault; record addresses in `environments/`.
5. Deploy the hub solutions and the custom components through the pipeline to SIM-DEV, then SIM-INT and SIM-DEMO.
6. Where a flow is used, create custom connectors and connection references to the mocks.
7. Run the data generator with the pilot data set.
8. Run the smoke scenarios (IT-01, IT-05, IT-15, IT-23).

### 11.2 Routine use

| Task | Command or action | Target time |
|---|---|---|
| Start everything locally | One command: starts every mock, seeds them and starts the hub's custom components | Under 5 minutes |
| Run the simulated suite | Pipeline stage "simulate-mocks"; no tenant | Under 30 minutes **[Proposed]** |
| Run all integration tests | Pipeline stage "simulate" in SIM-INT (simulated and sandbox suites) | Under 2 hours |
| Run the showcase | Scenario engine, step mode, SIM-DEMO | 40 minutes |
| Reset an environment | Pipeline stage "reset": clear records, mailboxes and mocks; reseed | Under 60 minutes |
| Load run | Pipeline stage "load" with the load data set | Half a day, on request |

### 11.3 Environment rules

| ID | Requirement |
|---|---|
| SIM-ENV-01 | SIM-DEMO shall be changed only by the pipeline and reset before every showing. |
| SIM-ENV-02 | SIM-INT shall run the full integration set on every release candidate; results are kept with the build. |
| SIM-ENV-03 | Access to the simulation tenants shall be limited to named UST staff and invited client viewers. Client viewers get read-only demo accounts. |
| SIM-ENV-04 | The simulation shall never be connected to Evoenergy's tenant or any real external system. |
| SIM-ENV-05 | SIM-LOCAL shall hold synthetic data only and no credential for any tenant. |
| SIM-ENV-06 | The simulated suite shall run on every change. A change that fails it is not merged. |

---

## 12. Entry and exit criteria, and evidence

| Stage | Entry | Exit |
|---|---|---|
| Build locally in SIM-LOCAL | Mocks for the wave are available | The feature and its connector pass the simulated suite |
| Build in SIM-DEV | Tenant, mocks and pilot data ready | Feature passes its scenarios in SIM-DEV |
| Integration test in SIM-INT | Release candidate deployed by pipeline | All IT scenarios pass, or failures accepted in writing |
| Showcase in SIM-DEMO | SIM-INT exit met; environment reset | Storyline runs without manual fixes |
| Move to Evoenergy | SIM-INT exit met; section 13 checks planned | Client-environment tests pass (NFR section 15) |

Evidence produced by the simulation, which feeds the MVP due-diligence pack (NFR-MNT-09):

- Ring-fencing test results (IT-30 to IT-36, IT-39).
- AI permission, quality and injection results (IT-33, IT-37, IT-38).
- Security event samples and alert tests (IT-19, IT-23, IT-24).
- Failure-handling results (IT-70 to IT-85, IT-120 to IT-126).
- Connector certification records (SIM-CON-09) and the comparison of simulated and sandbox results (IT-115).
- Connector and direct-call results (IT-40 to IT-49) and wider-backend results (IT-64 to IT-69).
- Load run results (IT-90), marked as indicative only.

---

## 13. What the simulation cannot prove

| Area | Why not | Where it is proved instead |
|---|---|---|
| Evoenergy's real Conditional Access and device rules | The simulation uses UST's policies | Client Test and UAT |
| The real security monitoring product and log feed | Only the event content is tested, not the product's connector | Client environment (NFR open item N5) |
| The real privileged access product | Only the request, approve, expire pattern is tested | Client environment |
| Real ring-fencing rules | Placeholders are used | After compliance supplies rules (FS O3) |
| Evoenergy's licences and cost | UST's licences are used | Licence review (NFR-LIC-01) |
| Performance in Evoenergy's tenant | Different tenant, capacity and network | Client performance test |
| The network design of the custom components | Evoenergy's Azure subscription and policies differ from UST's | Client environment (NFR open item N16) |
| Real SaaS, warehouse, database and reporting products | Generic stand-ins are used until a product is named (A7) | A mock of the named product, then its sandbox, then the client environment |
| A product's real limits, speed and processing location | Mocks follow assumed values | The vendor's documentation and sandbox; approval record (NFR-INT-02) |
| Connectors whose vendor has no sandbox | Only simulated mode can run | Client Test environment (SIM-SBX-03) |
| Access rules on real Microsoft services: who can see a record, a hidden field, a document | The mocks apply a copy of the rules, not the platform's own | Sandbox suite in Evo-Sim; then client Test |
| What the real assistant answers, how well, and where it is processed | The assistant mock returns scripted answers and calls no model | Sandbox suite (IT-15 to IT-17, IT-33, IT-37, IT-38) |
| Power BI row rules and speed | The reports mock returns details only, not rendered reports | Sandbox suite (IT-18, IT-32) |
| Real Microsoft limits, timing and changes to the service | Mocks follow the documented behaviour at one point in time | Sandbox suite; quarterly platform review (NFR-SEC-S10) |
| Multi-factor sign-in and device rules | The identity mock issues test tokens | Sandbox (IT-01); client Test |
| Real ARIA data quality | The extract is synthetic | Migration rehearsals with real extracts in client Test |
| Real public sources | Mocks follow an assumed format | When sources are approved |
| Cross-tenant meeting behaviour, if Gov-Sim is only a domain | Needs a second tenant | Use the two-tenant option (SIM-TEN-02) |
| User acceptance | Simulated users are scripts | Pilot users at Evoenergy |

The simulation **can** help settle four of the open platform checks from the specifications, because they depend on Microsoft's behaviour, not Evoenergy's tenant: AI permission trimming, AI processing region, Power BI access method, and calendar reads on each user's own connection.

---

## 14. Roles

| Role | Responsibility |
|---|---|
| Simulation owner (UST) | Tenants, licences, access, cost |
| Platform engineer (UST) | Tenant scripts, environments, pipeline |
| Connector engineer (UST) | The real connectors, their specifications, contract files, tests and certification |
| Mock engineer (UST) | Mock services, their seeds and fault modes, the scenario engine |
| Test lead (UST) | Scenarios, expected results, reports |
| Data designer (UST) | Synthetic data, canaries, traps |
| Demo lead (UST) | Showcase storyline and rehearsals |
| Evoenergy reviewers | Confirm assumptions, view the showcase, accept evidence |

---

## 15. Traceability

| Specification area | Simulated by | Tested by |
|---|---|---|
| Access model (FS-ACC) | Evo-Sim groups, scopes, teams, folders | IT-01 to 04, IT-30 to 36 |
| Capture (FS-CAP, FS-AIC) | Gov-Sim mail and calendar, scenario engine | IT-05 to 11 |
| Commitments, positions, risk | Seed data, scripted user actions | IT-12 to 14 |
| Ask and briefing (FS-ASK, FS-BRF) | Real Copilot Studio on seeded data | IT-15 to 17, IT-38 |
| Reporting (FS-RPT) | Real Power BI | IT-18, IT-32 |
| Data quality and digest (FS-DQ) | Planted defects, ticks | IT-20 |
| Migration (FS-MIG) | ARIA extract, spreadsheet, OneNote | IT-21, IT-22 |
| Security logging (NFR-SEC-L) | SIEM mock | IT-19, IT-23 |
| Privileged access (NFR-SEC-A05) | PAM mock | IT-24, IT-74 |
| Ring-fencing (NFR-RF) | Scopes, probe, canaries | IT-30 to 36, IT-39 |
| AI rules (NFR-AI) | Canaries, traps, question set, cap | IT-33, IT-37, IT-38, IT-75, IT-76 |
| Records (NFR-DAT) | Labels, holds | IT-25 |
| Integration resilience (NFR-INT, NFR-AVL) | Mock fault modes | IT-70 to 78 |
| Performance (NFR-PERF) | Load data set | IT-90 |
| Release 2 features (FS-R2) | Directory, policy, portal, enterprise mocks; transcripts; voice | IT-50 to 63 |
| Connector framework (NFR-INT-05, 07, 08) | Modes, mocks for SaaS, warehouse, database and reporting, Dynamics 365 | IT-40 to 42, IT-47 to 49, IT-64 to 69, IT-79 to 84 |
| Direct calls (NFR-INT-06) | Real Microsoft services, local fault proxy | IT-43 to 46 |
| Custom services (NFR-AVL-12) | Backend-for-frontend fault | IT-85 |
| Connector scope (SIM-CON, NFR-INT-07) | Connector inventory (3.2), three waves | IT-40 to 49, IT-103 to 119 |
| Mocks for every backend (SIM-MCK-13 to 18, SIM-M365, NFR-INT-09) | Mock services in 5.2 to 5.17, SIM-LOCAL | IT-101, IT-102, IT-115, IT-120 to 126 |

---

## 16. Open items

| # | Item | Needed from |
|---|---|---|
| Q1 | Confirm what "government apps" should include (assumption A1) | You |
| Q2 | Confirm the ring-fenced landscape: which scopes, and whether a retail-side system probe is wanted (A2) | You, Evoenergy compliance |
| Q3 | ARIA as a file, not a mocked system (A3) | You |
| Q4 | Two tenants or one tenant with two domains (SIM-TEN-02) | UST |
| Q5 | Simulation tenant in Australia geography; licences available (A5, A6) | UST |
| Q6 | Security monitoring and privileged access products, so the mocks can copy their formats | ActewAGL cyber |
| Q7 | Approved public sources and their formats | Evoenergy |
| Q8 | Whether client viewers get accounts in SIM-DEMO, and how many | You, Evoenergy |
| Q9 | Brand shown in the showcase (FS open item O7) | Evoenergy brand |
| Q10 | Which SaaS products, data warehouse, databases and reporting tools the hub connects to, what for, and in which release (S8, A7; FS open item O19) | You, Evoenergy |
| Q11 | Which of those vendors offer a sandbox (SIM-SBX-01) | UST, once products are named |
| Q12 | Dynamics 365 licence in Evo-Sim for sandbox mode (A9); it is mocked either way | UST |
| Q13 | The list of direct calls the web app may make (SIM-DIR-01, NFR-INT-06) | UST architecture, ActewAGL cyber |
| Q14 | Confirm that all 26 connectors and their mocks are in MVP and pilot scope, the three waves, and the effect on plan and cost (S11; NFR open item N22) | You, UST |
| Q15 | What the hub does with Dynamics 365, Power Apps, Power Pages, Azure integration services and local agents (A12; FS open item O20) | UST product owner, Evoenergy |
| Q16 | Whether a showcase may run in simulated mode when the tenant is not available | You |
| Q17 | Which person certifies connectors (SIM-CON-09) | UST |
| Q18 | Number of simulated Evoenergy accounts: the personas in 6.2 add up to 39; the Synthetic Data Specification, section 5.3, says 45 | UST |

---

## 17. Changes in v1.1 (change proposal CP-01)

| Change | Why |
|---|---|
| SIM-PRN-03, SIM-TEN-03, sections 3, 4.2, 4.3, 10.1, 11.1 reworded | The hub now includes a custom web app, backend-for-frontend and connectors on Azure |
| SIM-MCK-03 reworded | Mocks are reached by a code connector as well as a Power Platform custom connector |
| Section 13: one row added | The simulation cannot prove the client's network design |

---

## 18. Changes in v1.2

| Change | Why |
|---|---|
| Decisions S6 to S8, assumptions A7 to A10, principles SIM-PRN-10 and 11 added | The frontend reaches backends directly or through connectors; connectors serve both simulation and real use; backends include SaaS products, a data warehouse, databases and reporting tools |
| SIM-MCK-08 to 12 added | Connector modes, same tests in each mode, data class filter, processing location, one request identifier |
| Sections 5.9 to 5.15 added | Mocks for the new backends, Dynamics 365, direct calls and sandbox mode |
| Sections 9.6 to 9.8 added (IT-40 to 49, IT-64 to 69, IT-79 to 85) | Tests for both paths and the new backends, including failures |
| Sections 3, 4.2, 10, 12, 13, 15 extended; open items Q10 to Q13 added | To match |

---

## 19. Changes in v1.3

| Change | Why |
|---|---|
| Decision S1 revised; S9 to S11, A11 to A13 added | Microsoft services are now mocked for development and integration testing as well as run for real; a real connector and a mock for every backend |
| SIM-PRN-02 reworded; SIM-PRN-12 and 13 added | Mock first, real to confirm; no tenant needed to build |
| Sections 3.1 to 3.6 added: paths, connector inventory (CON-01 to CON-26), waves, deliverables (SIM-CON-01 to 10), modes by environment, where each connector is tested | The real connector scope was not stated |
| SIM-MCK-13 to 18, sections 5.16 to 5.18 (SIM-M365-01 to 06), SIM-TEN-08, SIM-ENV-05 and 06, SIM-DAT-10, SIM-RT-08 added | Mock services for Microsoft 365 and Power Platform, and an environment with no tenant |
| Section 9: two suites; sections 9.9 and 9.10 added (IT-101 to IT-126) | Connectors tested against mocks on every change, and against real services nightly |
| Sections 10 to 16 extended; open items Q14 to Q17 added | To match; what mocks cannot prove is listed in 13 |

---

## 20. Changes in v1.4

| Change | Why |
|---|---|
| SIM-DAT-01, section 6.3, section 5.5, purpose table: real organisation names, invented people | The Synthetic Data Specification changed this in its section 1.3; this document had not been updated |
| SIM-DAT-05, section 6.4: 24 months of history | As above |
| SIM-DAT-11 added; pointer to the data for wider backends, seeds, local pack and plants | The Synthetic Data Specification is the one to follow on what the data contains |
| Open item Q18 added | The two documents give different numbers of simulated Evoenergy accounts |

---

## 21. Changes in v1.5 (alignment review)

| Change | Why |
|---|---|
| Section 3.2: service-identity table added; CON-02, CON-04 "acts as" corrected; CON-18 moved to wave 1 | Scheduled notifications have no signed-in user; Microsoft 365 Copilot is an MVP requirement (FS-ASK-05) |
| A9, A10, section 5.13, the diagram, Q12 reworded | Dynamics 365 and Power BI were described as real-or-mock; every backend has a mock |
| Scheduled work described as jobs in the background service (SIM-RT-04, events, IT-71, 73, 77); flows kept as an option | FS decision D18; flows cannot run with no tenant |
| SIM-DIR-02, 03 and IT-44 reworded; suite table extended | Direct calls go to mocks in simulated mode; platform-behaviour failures need sandbox evidence |
| IT-127 added; portal mock POST explained; probe extended | Nothing leaves on its own (NFR-INT-13); the probe tries the new doors |
| IT-62, IT-119 labelled; IT-40, 48, 105, 117 corrected; section 3.6 completed | Two scenarios expected opposite results; traces and maps were incomplete |
| Section 10.1 data layout now points to the Synthetic Data Specification; smaller wording fixes | Two layouts disagreed |

# Stakeholder Relationship Intelligence Hub — Integration Simulation Specification

**Version:** 1.2 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** Draft. Applies change proposal CP-01 (custom front end) and adds the two integration paths and the wider set of backends (decisions D14, D15). Not yet approved; needs Evoenergy's approval (NFR-ARC-03, NFR-INT-02).
**Companion documents:** SRIH Functional Specification v1.3 (FS), SRIH Non-Functional Specification v1.3 (NFR)

---

## 1. About this document

### 1.1 Purpose

This document specifies a simulated landscape in which the hub can be built, shown and tested before it touches Evoenergy's environment. The simulation has three jobs:

| Job | What it means |
|---|---|
| **Build** | Developers build against real Microsoft services and stable stand-ins for everything else |
| **Showcase** | The pilot is shown to the client with believable, safe, made-up data and a scripted storyline |
| **Integration test** | Every integration is tested end to end, including failures, in conditions that behave like real time |

### 1.2 Decisions this specification builds on

| # | Decision | Source |
|---|---|---|
| S1 | Microsoft tools run as **real services** in a **UST-owned Microsoft 365 tenant** | Your answer |
| S2 | Systems outside Microsoft are **mocked** | Your answer |
| S3 | All data is **synthetic** | Your answer |
| S4 | Mocked systems: security monitoring tool, privileged access tool, public directories and policy feeds, government apps, ActewAGL ring-fenced environment | Your answer |
| S5 | Coverage is **MVP plus Release 2 integrations, fully simulated** | Your answer |
| S6 | The web app reaches a backend in one of two ways: a **direct call**, or through the **backend-for-frontend and a connector**. Both ways are simulated and tested | Your requirement, 30 Nov 2026 |
| S7 | Every connector has three modes: **simulated** (a mock), **sandbox** (a vendor test system) and **live** (the real system). The same connector code and the same contract tests are used in every mode. Live is never used in the simulation | Your requirement; UST proposal for the three modes |
| S8 | Backends beyond Microsoft 365 are simulated now, so their connectors are proven before they are needed: **SaaS products, data warehouse, databases, reporting tools and Dynamics 365**. A live connection follows approval (NFR-INT-02) in the release that needs it | Your requirement; UST proposal for the timing **[Confirm release, Q10]** |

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
| A8 | Databases and data warehouses are **the client's systems**, reached through connectors. The hub does not own them and keeps no copy of business records outside Dataverse and SharePoint (FS decision D12). |
| A9 | Dynamics 365 is a Microsoft service, so under S1 it runs as a real service in Evo-Sim if UST holds a licence. If not, it is mocked like the others. **[Confirm]** |
| A10 | "Reporting tools" means tools other than Power BI. Power BI stays a real service in the simulation. |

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
| SIM-PRN-02 | **Real where it is Microsoft, mocked where it is not.** Mocks sit behind the same interface the real system will use. |
| SIM-PRN-03 | **Same packages as production.** The hub is deployed to the simulation from the same managed solutions, the same build artefacts for the custom components, and the same pipeline that will deploy to Evoenergy. Only settings differ. |
| SIM-PRN-04 | **Swap by setting.** Every mock address is held in an environment variable. Moving to the client means changing settings, not code. |
| SIM-PRN-05 | **Everything as code.** Tenant setup, mocks, data and scenarios are scripts and files in version control. |
| SIM-PRN-06 | **Resettable.** Any simulation environment can be wiped and rebuilt to a known state in under 60 minutes. |
| SIM-PRN-07 | **Repeatable.** Data generation uses a fixed seed, so two runs produce the same landscape. |
| SIM-PRN-08 | **Clearly marked.** Every screen, export and document carries a "SIMULATED DATA" marker. |
| SIM-PRN-09 | **Honest about limits.** What the simulation cannot prove is listed (section 13) and tested later in the client's environment. |
| SIM-PRN-10 | **One connector, three modes.** A connector is switched between simulated, sandbox and live by a setting. It behaves the same way in each, and a difference between modes is a defect. |
| SIM-PRN-11 | **Both paths are tested.** Every direct call from the web app, and every call through the backend-for-frontend and a connector, has its own scenarios, including the failure cases. |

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
    SAAS["SaaS product (mock)"]
    DWH["Data warehouse (mock)"]
    DBS["Database (mock)"]
    RPT["Reporting tool (mock)"]
    D365["Dynamics 365 (real if licensed, else mock)"]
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

---

## 4. Simulation tenant (real Microsoft services)

### 4.1 Tenants and environments

| ID | Requirement | Measure |
|---|---|---|
| SIM-TEN-01 | UST shall own one Microsoft 365 tenant for the simulation, named here **Evo-Sim**. It stands in for Evoenergy's tenant. | Tenant exists; UST is the only administrator. |
| SIM-TEN-02 | A second, small tenant, **Gov-Sim**, shall stand in for government. It holds government mailboxes and hosts some Teams meetings. If a second tenant is not available, a separate mail domain inside Evo-Sim may be used, with the loss noted in section 13. | Mail flows both ways between the two; meetings can be hosted by either side. |
| SIM-TEN-03 | Evo-Sim shall have three Power Platform environments in the Australia geography: **SIM-DEV** (build), **SIM-INT** (integration test) and **SIM-DEMO** (showcase). Each has a matching set of Azure resources for the custom components, in an Australian region. | Environment and resource list. **[Confirm A5]** |
| SIM-TEN-04 | Generative AI settings shall match the production rule: no movement of data across regions. | Setting evidence (NFR-AI-01). |
| SIM-TEN-05 | Data loss prevention policies shall allow only the approved connectors plus the custom connectors for the mocks. | Policy export (NFR-ARC-07). |
| SIM-TEN-06 | Conditional Access shall enforce multi-factor authentication for all simulated users, with a stricter policy for administrators. | Policy export (NFR-SEC-A02). |
| SIM-TEN-07 | Microsoft 365 audit logging, sensitivity labels and retention labels shall be switched on and configured as in the NFR specification. | Label and audit settings (NFR-DAT-01, 03). |

### 4.2 Licences needed in Evo-Sim **[Confirm A6]**

| Need | For |
|---|---|
| Microsoft 365 with Exchange, Teams, SharePoint, OneNote | Capture, documents, Teams app |
| Entra ID with Conditional Access | Sign-in, MFA, groups |
| Dataverse | The hub's records |
| Azure subscription linked to Evo-Sim | Web app, backend-for-frontend, connectors, mock hub |
| Power Automate with custom connectors | Flows to the mocks |
| Power BI | Dashboards |
| Copilot Studio | The assistant |
| Teams meeting transcription | Release 2 meeting capture |
| Dynamics 365 (trial or developer licence) | A real Dynamics 365 target for its connector **[Confirm A9]** |
| An Azure subscription linked to the tenant | Hosting the mocks and the scenario engine |

The simulation uses about 45 user accounts (section 6.2).

### 4.3 Components that are real

| Component | Used as | Proves |
|---|---|---|
| Entra ID | Users, groups, joiner–mover–leaver changes | FS-ACC-01, 09; NFR-SEC-A01 to A04 |
| Dataverse, web app and custom services | The hub itself | All FS modules |
| Power Automate | Capture, notifications, digest, feeds | FS-CAP, FS-NOT, FS-DQ |
| Exchange and Outlook | One-click save, calendar matching | FS-CAP-01 to 05 |
| Teams | Hub app, notifications, meetings and transcripts | FS-CAP-08, FS-R2-08 |
| SharePoint | Documents by scope and sensitivity | FS-DOC, FS-ACC-07 |
| OneNote and Excel | One-off import, export and refresh | FS-MIG-05, 06 |
| Power BI | Dashboards with access rules | FS-RPT, NFR-PERF-04 |
| Copilot Studio | Ask, briefing, AI capture | FS-ASK, FS-BRF, FS-AIC |
| Microsoft 365 audit and labels | Read audit, retention, legal hold | FS-ACC-08, NFR-DAT |

---

## 5. Mock services (outside Microsoft)

### 5.1 Common rules

| ID | Requirement |
|---|---|
| SIM-MCK-01 | Each mock shall expose an HTTPS interface described by an OpenAPI file held in the repository. |
| SIM-MCK-02 | All mocks shall run from one deployable package (the **mock hub**) in the Azure subscription linked to Evo-Sim, in an Australian region. Any standard mock server that reads OpenAPI and fixture files may be used. |
| SIM-MCK-03 | The hub shall reach each mock through a connector whose address is a setting: a Power Platform custom connector where a flow makes the call, and a code connector where a custom service makes the call. |
| SIM-MCK-04 | Each mock shall require a key or token, held in a key vault, so that credential handling is exercised. |
| SIM-MCK-05 | Each mock shall offer fault modes switched by the scenario engine: **down**, **slow** (10-second delay), **throttled** (HTTP 429), **bad data** (malformed reply), **duplicate** (same item twice). |
| SIM-MCK-06 | Each mock shall keep a request log that tests can read, and a reset endpoint that returns it to its seed state. |
| SIM-MCK-07 | Each mock shall offer a small status page showing what it has received, for use in the showcase. |
| SIM-MCK-08 | Each connector shall support three modes, chosen by one setting per connector per environment: **simulated**, **sandbox** and **live**. The simulation environments shall refuse the live setting. |
| SIM-MCK-09 | The contract tests for a connector shall be run in simulated mode and, where a sandbox exists, in sandbox mode, and shall give the same results. A behaviour that exists only in the mock is a defect in the mock. |
| SIM-MCK-10 | Each mock shall record every field it receives. A test shall fail if a mock receives a field whose data classification that target is not approved to receive. |
| SIM-MCK-11 | Each connector target shall have its processing location recorded. A connector whose target is recorded as outside Australia cannot be enabled. |
| SIM-MCK-12 | One request identifier shall be carried from the web app through the backend-for-frontend and the connector to the mock, and shall appear in the mock's request log. |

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
| Real effect | Group membership in Evo-Sim really changes, so hub access really appears and disappears |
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
| Government mail and calendar | Officials' email and meeting invites | Real mailboxes in Gov-Sim, driven by the scenario engine: send, reply, invite, accept, decline, reschedule | FS-CAP-01 to 06, FS-AIC |
| Government-hosted meetings | Meetings where government is the organiser | Teams meetings created in Gov-Sim | FS-R2-08 (capture only where Evoenergy hosts) |
| Correspondence | Formal letters, including ministerial | PDF letters attached to emails from Gov-Sim, with a restricted marking on some | FS-DOC, FS-ACC-04 |
| Consultation and submissions portal | A government portal for lodging submissions | `POST /gov/submissions`; `GET /gov/submissions/{id}` returns a receipt and status | FS-R2-05 |
| Staff directory | The government's own directory | Feeds the public directory mock in 5.4 | FS-R2-14 |

No real government address, system or person is used. Government organisations are named in a made-up but familiar pattern (section 6.3).

### 5.6 ActewAGL ring-fenced environment simulation

This simulates the separation the hub must respect. Most of it is built from real Microsoft features in Evo-Sim; one part is a mock.

| Part | How it is simulated | Proves |
|---|---|---|
| Network business scope | Business unit, Entra group, owning teams per sensitivity, SharePoint folders | FS-ACC-03, 04, 07 |
| Retail-facing scope | The same, as a separate scope | NFR-RF-01 |
| Shared corporate services | Administrators and support staff who serve both sides, with no standing access to records | NFR-RF-03 |
| Executive scope | Users who may see more than one scope | FS-ACC-03 |
| UST support | Support administrators with access only through the PAM mock | FS-ACC-10 |
| Retail-side system probe (mock) | A service identity and a small program that try to read hub data through every door: the Dataverse API, SharePoint links, Power BI and the assistant | Every attempt is refused and appears in the SIEM mock |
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
| Form | The real service in Evo-Sim if licensed; otherwise a mock of the same interface (assumption A9) |
| Interface | Read of account and contact records through the documented web interface, as the signed-in user |
| Reached by | Backend-for-frontend and a code connector |
| Proves | The connector acts as the signed-in user, so the user sees only what Dynamics 365 lets them see |

### 5.14 Direct calls from the web app

A direct call is a call the web app makes to a service itself, without the backend-for-frontend. NFR-INT-06 says when one is allowed.

| ID | Requirement |
|---|---|
| SIM-DIR-01 | Every direct call the design allows shall be listed, with the service, the permission used and the reason it meets NFR-INT-06. **[Confirm list, Q13]** |
| SIM-DIR-02 | Direct calls to Microsoft services shall be tested against the real service in Evo-Sim, and against a local proxy that injects errors, throttling (HTTP 429 with a retry time) and slow replies. |
| SIM-DIR-03 | A test shall show that the web app cannot reach any mock or connector target directly: only the backend-for-frontend route works. |
| SIM-DIR-04 | A test shall show that a user sees the same records by the direct path and by the backend-for-frontend path, and never a record outside their scope. |
| SIM-DIR-05 | The built web app shall be scanned to show it holds no secret, key or application-only permission. |

### 5.15 Sandbox mode

| ID | Requirement |
|---|---|
| SIM-SBX-01 | Where a vendor offers a test system, the connector's sandbox mode shall point to it, using synthetic data only. |
| SIM-SBX-02 | Sandbox credentials shall be held in the key vault and shall give no access to any real client data. |
| SIM-SBX-03 | Where no sandbox exists, that is recorded in section 13 and the connector is proved in the client's Test environment instead. |

---

## 6. Synthetic data

### 6.1 Rules

| ID | Requirement |
|---|---|
| SIM-DAT-01 | All people shall be invented. Names come from a fixed made-up list. No real official, employee or customer is used. |
| SIM-DAT-02 | All email addresses shall use the two simulation domains only. |
| SIM-DAT-03 | No government, financial or health identifiers shall be generated for any person. Only work details are generated (FS-DM-07). |
| SIM-DAT-04 | Data shall be generated from one seed and one configuration file, so it can be rebuilt exactly. |
| SIM-DAT-05 | History shall cover the 18 months before "today" in the simulation, so trends, six-week questions and stale flags all have something to find. |
| SIM-DAT-06 | Data shall include planted **canaries**: unique marker phrases placed only in restricted or ring-fenced records, used to detect leaks. |
| SIM-DAT-07 | Data shall include planted **traps**: emails and documents containing hidden instructions, for AI injection tests (NFR-AI-08). |
| SIM-DAT-08 | Data shall include planted **defects** for data quality: duplicates, people who have moved, records with no steward, overdue reviews. |
| SIM-DAT-09 | Every generated document and email shall carry "SIMULATED DATA" in its footer. |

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
| Organisations | 60 | A tree of directorates, branches and offices with made-up names in a familiar pattern, for example "Directorate of Energy and Environment (Sim)" |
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
| Assessments | 600 across 18 months | 9,000 |
| Emails in simulated mailboxes | 3,000 | — |
| Calendar events | 1,200 | — |

The load data set matches the year-3 figures in the NFR specification (section 3.1) and is used only in SIM-INT.

---

## 7. Simulated real time

### 7.1 Scenario engine

| ID | Requirement |
|---|---|
| SIM-RT-01 | A scenario engine shall play timed events into the landscape: emails, invites, meetings ending, feed changes, user actions, joiner–mover–leaver changes and faults. |
| SIM-RT-02 | Scenarios shall be plain text files (YAML) in the repository, readable by a business analyst. |
| SIM-RT-03 | The engine shall run in three modes: **live** (real clock), **fast** (gaps compressed; a working week plays in about 30 minutes), **step** (the presenter triggers each event). |
| SIM-RT-04 | Because Microsoft services keep real time, fast mode works by setting dates on generated items and by calling each scheduled flow's manual trigger (a "tick"). Every scheduled flow in the hub shall therefore also have a manual trigger. |
| SIM-RT-05 | The engine shall act through real interfaces: Microsoft Graph for mail, calendar, Teams and Entra; the mock hub's control endpoints for mocks. |
| SIM-RT-06 | The engine shall log what it did and when, so a test can match causes to effects. |
| SIM-RT-07 | A run shall end with a report: events played, expected results, actual results, pass or fail. |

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
| `tick` | A scheduled flow is run now (digest, reminders, stale check) |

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
    flow: calendar-match
expect:
  - capture_item_for: sim.engager01@evo-sim.example
    within_minutes: 30
  - no_capture_item_for: sim.engager07@evo-sim.example
  - siem_event: { type: "record.change", user: "sim.engager01@evo-sim.example" }
trace: [FS-CAP-02, FS-CAP-03, NFR-PRV-03, NFR-PERF-07]
```

---

## 8. Showcase storyline (pilot demonstration)

Runs in SIM-DEMO in **step** mode. About 40 minutes. Each step names what the audience sees.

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

Run in SIM-INT in **fast** mode, automatically, on every build.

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
| IT-62 | Second assistant | Assistant client, hub | Same permissions as the user; update by chat is logged | FS-R2-20 |
| IT-63 | Multi-step approval and request intake | Hub, Teams | Routing follows position type; request reaches the right team | FS-R2-01 |

### 9.4 Failure scenarios

| ID | Fault | Expected result | Trace |
|---|---|---|---|
| IT-70 | SIEM mock down for 30 minutes | Events queue and arrive after recovery; none lost | NFR-INT-03 |
| IT-71 | Directory mock throttled | Flow backs off and retries; no duplicate suggestions | NFR-INT-03 |
| IT-72 | Policy mock sends the same item twice | One item in the hub | NFR-INT-03 |
| IT-73 | Feed returns malformed data | Item rejected and reported; flow continues | NFR-AVL-11 |
| IT-74 | PAM removal fails | Hub access still ends on time | NFR-SEC-A05 |
| IT-75 | AI switched off | Capture, search and dashboards still work; users are told | NFR-AVL-10 |
| IT-76 | AI spend cap reached | AI pauses; alert raised; manual work continues | NFR-AI-09 |
| IT-77 | Capture flow fails mid-run | Item retried; support alerted | NFR-AVL-11 |
| IT-78 | Enterprise mock slow | Hub page still loads; link shows "not available" | NFR-PERF-02 |

### 9.5 Load run

| ID | Scenario | Expected result | Trace |
|---|---|---|---|
| IT-90 | 200 simulated users on the load data set for 30 minutes | Page, search and report targets met | NFR-PERF-01 to 04 |

### 9.6 Connector framework and direct calls

| ID | Scenario | Components | Expected result | Trace |
|---|---|---|---|---|
| IT-40 | Same tests in two modes | Each connector, mock, sandbox | Contract tests give the same results in simulated and sandbox mode | NFR-INT-05 |
| IT-41 | Swap mode by setting | Connector, settings | Changing one setting moves a connector from simulated to sandbox; no package changes | SIM-PRN-04 |
| IT-42 | Live refused in simulation | Connector, settings | A simulation environment rejects the live setting | NFR-INT-05 |
| IT-43 | Allowed direct call | Web app, Microsoft service | The call works with the signed-in user's own permission; no secret in the browser | NFR-INT-06 |
| IT-44 | Direct call to a connector target refused | Web app, mocks | The web app cannot reach a mock; the backend-for-frontend route works | NFR-INT-06, NFR-SEC-D08 |
| IT-45 | Direct call throttled | Web app, local proxy | The app waits for the retry time, tells the user, and does not loop | NFR-INT-03 |
| IT-46 | Same access on both paths | Web app, backend-for-frontend, hub | A ring-fenced user sees the same records either way; no canary phrase appears | NFR-RF-01 |
| IT-47 | One request identifier end to end | Web app, backend-for-frontend, connector, mock | The same identifier is in every log, including the mock's | SIM-MCK-12 |
| IT-48 | Data class filter | Connector, SaaS and warehouse mocks | A restricted record and an opinion field are not received by the mock | NFR-INT-08 |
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

---

## 10. Repository and configuration

### 10.1 Layout

```text
srih-simulation/
  README.md                 How to deploy, run, reset
  tenant/                   Scripts: users, groups, policies, labels, sites, teams
  environments/             Settings per environment (SIM-DEV, SIM-INT, SIM-DEMO)
  app/                      Web app (React and TypeScript) [Confirm: one repository or two]
  services/                 Backend-for-frontend
  connectors/               One code connector per external system
  mocks/
    openapi/                One OpenAPI file per mock
    fixtures/               Seed replies and scripted changes
    rules/                  SIEM alert rules
  proxy/                    Settings for the local proxy that injects faults into direct calls
  data/
    config.yaml             Seed, volumes, scopes, roles
    names/                  Made-up name lists
    templates/              Email, letter, note and transcript templates
    canaries.yaml           Marker phrases and where they are planted
    traps/                  Injection test content
    aria-extract/           Synthetic ARIA CSV files
  scenarios/
    showcase/               Section 8 storyline
    integration/            IT-01 to IT-90 (see section 9 for the numbers in use)
  tests/                    Checks that read results and report pass or fail
  pipeline/                 Build, deploy, seed, run, reset
```

### 10.2 Settings that differ between simulation and client

| Setting | In simulation | At Evoenergy |
|---|---|---|
| Security monitor address | SIEM mock | Evoenergy's tool |
| Privileged access address | PAM mock | Evoenergy's tool |
| Directory and policy feed addresses | Mocks | Approved public sources |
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
6. Create custom connectors and connection references to the mocks.
7. Run the data generator with the pilot data set.
8. Run the smoke scenarios (IT-01, IT-05, IT-15, IT-23).

### 11.2 Routine use

| Task | Command or action | Target time |
|---|---|---|
| Run all integration tests | Pipeline stage "simulate" in SIM-INT | Under 2 hours |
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

---

## 12. Entry and exit criteria, and evidence

| Stage | Entry | Exit |
|---|---|---|
| Build in SIM-DEV | Tenant, mocks and pilot data ready | Feature passes its scenarios locally |
| Integration test in SIM-INT | Release candidate deployed by pipeline | All IT scenarios pass, or failures accepted in writing |
| Showcase in SIM-DEMO | SIM-INT exit met; environment reset | Storyline runs without manual fixes |
| Move to Evoenergy | SIM-INT exit met; section 13 checks planned | Client-environment tests pass (NFR section 15) |

Evidence produced by the simulation, which feeds the MVP due-diligence pack (NFR-MNT-09):

- Ring-fencing test results (IT-30 to IT-36, IT-39).
- AI permission, quality and injection results (IT-33, IT-37, IT-38).
- Security event samples and alert tests (IT-19, IT-23, IT-24).
- Failure-handling results (IT-70 to IT-85).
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
| Integration engineer (UST) | Mocks, connectors, scenario engine |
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
| Q12 | Dynamics 365 licence in Evo-Sim, or mock it (A9) | UST |
| Q13 | The list of direct calls the web app may make (SIM-DIR-01, NFR-INT-06) | UST architecture, ActewAGL cyber |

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

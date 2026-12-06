# SRIH techno-functional architecture

**Ready for review** — a proposal for the product owner. It approves nothing and changes no approved artefact.

| | |
|---|---|
| Product | Stakeholder Relationship Intelligence Hub (SRIH), a client-neutral UST product |
| What this is | One view of the whole system: what it does (capabilities) and how it is built and connected (components, interfaces, integrations, hosting) |
| Status | **PROPOSAL** for review. The per-feature design detail stays in [`architecture.md`](architecture.md); this document summarises it and does not override it |
| Snapshot | Base branch `chore/sdd-factory-setup` at commit `0978795` (7 Dec 2026, after F-028 and its replanning merged) |
| Owner | Architect (drafted by a coding agent; a person reviews) |

## How to read this document

Every statement is one of three kinds:

- **Source** — taken from an approved input, with its ID (for example `FS-ACC-03`, `NFR-INT-06`, `CON-08`, `SYS-006`). The order of authority is the one in `governance/prompts/A4-context-and-source-handling.md`: baseline, then standards and registers, then feature specs and plans, then code.
- **ASSUMPTION:** — something this document takes to be true that no approved source states.
- **PROPOSAL:** — a suggestion for a person to accept or reject.

Build status is marked the same way everywhere:

| Mark | Meaning (as of the snapshot) |
|---|---|
| **Built** | Merged into the base branch, in simulated mode only. Several are still awaiting their G5 code gate; nothing is deployed |
| **In progress** | On a feature branch under the build driver, not merged |
| **Planned** | In `features.yml` and `docs/roadmap.md`, not started or only just started |

Names are synthetic and generic. "The client" means whichever organisation deploys the hub; client specifics are settings (environment profile), not code.

---

## 1. The system on one page

**Source (business intent, FS §3, `features.yml` mission):** SRIH gives an organisation one trusted record of its government stakeholders: who they are, what was said, what was promised, and what is at risk. It is not a customer CRM.

Fixed limits that shape every diagram below (**Source:** NFR-ARC-01, NFR-ARC-02, NFR-AI-01, NFR-AI-05, FS-AIG-05, NFR-INT-05, NFR-INT-10, REG-009, REG-010):

1. All data and AI processing stay in Australia.
2. Records live in Dataverse and documents in SharePoint Online. The hub's own services hold no business records.
3. The hub acts as the signed-in user wherever a user is present; service identities are the listed exceptions.
4. One access rule — ring-fence **scope** and **sensitivity** on every record, plus role, action and hidden fields — applies to screens, documents, reports and AI alike.
5. AI uses only what that user may open, cites its sources, and a person reviews every AI output before it is saved or used (manifest decision 1).
6. Nothing leaves the organisation on its own.
7. Every backend has a real connector and a mock. Development runs against the mocks (simulated mode); a person runs sandbox mode; live mode exists only in a client environment.
8. The hub never connects to operational technology, energy-market, or customer, billing, metering or life-support systems.

```mermaid
flowchart LR
  U["Hub users<br/>(nine security roles, FS §2.2)"] --> EXP["Experience<br/>React web app · Teams tab · Ask pane"]
  EXP --> SVC["Services on Azure (Australia)<br/>backend-for-frontend · background service"]
  SVC --> ACC["One access model<br/>scope · sensitivity · role · action · hidden fields"]
  SVC --> CON["Connectors<br/>26, one per backend, one interface"]
  CON -->|simulated| MOCK["Mock services<br/>development and test only"]
  CON -->|sandbox, a person| SBX["UST simulation tenant<br/>or vendor test system"]
  CON -->|live, client only| M365["Client Microsoft 365 and Power Platform<br/>Dataverse · SharePoint · Outlook · Teams · Power BI · Copilot Studio · Entra ID"]
  NO["Operational technology · energy market · customer systems"]
  CON -. "never" .-x NO
```

---

## 2. Functional view: capability map

**Source:** FS §4 and §6 (MVP), §7 (Release 2 and 3), `features.yml`, `docs/roadmap.md`. The colours show build status at the snapshot.

```mermaid
flowchart TB
  classDef built fill:#d8f0dc,stroke:#2e7d32,color:#0b3d10
  classDef prog fill:#fff3c4,stroke:#b08900,color:#4a3a00
  classDef plan fill:#eceff1,stroke:#78909c,color:#263238

  subgraph REL["Relationship record"]
    C1["Stakeholder register and<br/>organisation structure · F-014"]:::built
    C2["Role lens · F-015"]:::plan
    C3["Interaction history · F-016"]:::prog
    C4["Priority, relationship status<br/>and heat map · F-025"]:::plan
    C5["Accountability view · F-026"]:::plan
  end
  subgraph ENG["Engagement and capture"]
    E1["Capture: save an email,<br/>calendar match · F-018"]:::plan
    E2["AI capture, inbound · F-020"]:::plan
    E3["Documents and<br/>correspondence · F-024"]:::plan
    E4["Migration, import and<br/>knowledge capture · F-033"]:::plan
    E5["Activity feed and light<br/>social features · F-035"]:::plan
  end
  subgraph WRK["Work items"]
    W1["Commitments and<br/>obligations · F-021"]:::plan
    W2["Issues, positions and<br/>message library · F-022"]:::plan
    W3["Risk and escalation<br/>register · F-023"]:::prog
  end
  subgraph INT["Intelligence (AI)"]
    I1["Ask in plain English · F-028"]:::built
    I2["Assistant connector and<br/>AI controls · F-019"]:::built
    I3["One-click briefing pack · F-030"]:::plan
    I4["Assistant interface for<br/>other assistants · F-029"]:::plan
  end
  subgraph INS["Insight and reporting"]
    R1["Dashboards and role-based<br/>reporting, Power BI · F-027"]:::plan
    R2["Data quality, stewardship<br/>and weekly digest · F-031"]:::plan
    R3["Notifications · F-032"]:::plan
  end
  subgraph TRU["Trust and control"]
    T1["Sign-in with Entra ID · F-004"]:::built
    T2["Access model: scope, sensitivity,<br/>role, action, hidden fields · F-006"]:::built
    T3["Audit, labels, security monitoring,<br/>privileged access · F-008"]:::built
    T4["Joiners, movers and<br/>leavers · F-009"]:::built
    T5["Access settings restore,<br/>scope change and impact · F-049"]:::plan
  end
  subgraph PLT["Platform and administration"]
    P1["Web app shell · F-010"]:::built
    P2["Record screens framework · F-013"]:::built
    P3["Design system and theme · F-050"]:::built
    P4["Design system families for<br/>work items and feed · F-051"]:::prog
    P5["Administration · F-034"]:::prog
    P6["Background service and<br/>scheduled work · F-012"]:::built
    P7["Azure hosting as code · F-011"]:::built
  end
  subgraph SIMX["Integration and simulation"]
    S1["Connector and mock<br/>frameworks · F-002"]:::built
    S2["Record store · F-005, document store · F-007,<br/>Outlook mail and calendar · F-017"]:::built
    S3["Synthetic data pack · F-003, F-048"]:::built
    S4["Scenario engine · F-043"]:::built
    S5["Release 2 functions brought forward:<br/>public directories F-044, policy watch F-045,<br/>enterprise links F-046"]:::plan
    S6["Remaining connectors<br/>F-037 to F-042"]:::plan
    S7["Integration console · F-047"]:::plan
    S8["Pilot readiness · F-036"]:::plan
  end
```

Legend: green **Built**, amber **In progress**, grey **Planned**. F-023 and F-034 have a feature branch with an early commit; they are shown as in progress. **ASSUMPTION:** a branch with commits ahead of the base means the feature is in progress; the build coordinator's own state was not read.

### 2.1 What each capability does, in one line

| Capability (FS section) | What the user gets | Status |
|---|---|---|
| Register and organisation structure (6.1) | Find, view and maintain organisations and people, the organisation tree, owners and stewards | Built (F-014) |
| Role lens (6.2) | Filter everything by the role a person played on a link; roles live on the link, never on the stakeholder (decision D2, FS-DM-01 to 05) | Planned (F-015) |
| Interaction history (6.3) | Timeline of meetings, emails, calls and briefings with people and role chips | In progress (F-016) |
| Capture (6.4) | Save an email to the hub; match calendar events to interactions; staged as capture items until a person confirms | Planned (F-018), on the built CON-02 and CON-03 connectors (F-017) |
| AI capture (6.5) | AI proposes summary and fields for a captured item; a person accepts, edits or rejects | Planned (F-020) |
| Commitments (6.6), issues and positions (6.7), risks (6.8) | Work items with owners, due dates, approval of positions, escalation of risks | Planned (F-021, F-022); in progress (F-023) |
| Documents and correspondence (6.9) | Documents filed in the folder for their record's scope and sensitivity, with labels | Planned (F-024), on the built CON-05 (F-007) and CON-12 (F-008) |
| Priority, status, heat map (6.10); accountability (6.11) | Relationship health and who owns each relationship | Planned (F-025, F-026) |
| Dashboards (6.12) | Role-based Power BI reports embedded in the web app, with row-level security | Planned (F-027) |
| Ask in plain English (6.13) | Ask questions across records and documents; every answer cites sources and is labelled AI-generated | Built (F-019, F-028) |
| Briefing pack (6.14) | One-click brief for a stakeholder, organisation, issue or meeting; "AI draft" until a person marks it Reviewed | Planned (F-030) |
| AI controls (6.15) | AI switch and per-field mode (Off or Suggest; Auto is not built, manifest decision 1) | Built (F-019); admin screens planned (F-034) |
| Data quality and digest (6.16), notifications (6.17) | Stewardship reviews, weekly digest, reminders to hub users only | Planned (F-031, F-032) |
| Migration and knowledge capture (6.18) | One-off import from OneNote and Excel, staged and verified | Planned (F-033) |
| Administration (6.19) | Settings, reference values, AI controls, access settings | In progress (F-034) |
| Activity feed (6.20) | Light social feed over interactions and correspondence | Planned (F-035) |
| Access model (FS §4) | Role, action, scope, sensitivity, hidden fields, AI context, document folders, logging, joiners and leavers, no standing support access | Built (F-004, F-006, F-008, F-009) |
| Integration console (BI-21) | One admin screen listing every connector, its mode and reachability; sample calls against mocks only | Planned (F-047) |

---

## 3. C4 level 1: system context

**Source:** FS §3, integration catalogue (`governance/semantics/integration-catalogue.yaml` 2.7.0), SIM §3.

```mermaid
flowchart TB
  classDef person fill:#08427b,color:#fff,stroke:#052e56
  classDef hub fill:#1168bd,color:#fff,stroke:#0b4884
  classDef ext fill:#999,color:#fff,stroke:#6b6b6b
  classDef notappr fill:#fff,color:#555,stroke:#999,stroke-dasharray:4 3
  classDef never fill:#fde0e0,color:#7a0000,stroke:#c62828

  P1["Relationship and engagement staff<br/>executives · advisers · owners"]:::person
  P2["Hub administrator ·<br/>compliance reviewer"]:::person
  P3["UST support administrator<br/>no standing access, FS-ACC-10"]:::person
  GOV["Government stakeholders<br/>outside party: send mail and invitations;<br/>never users of the hub"]:::person

  HUB["SRIH hub<br/>web app · backend-for-frontend · background service · connectors"]:::hub

  ENTRA["Microsoft Entra ID · SYS-001"]:::ext
  M365["Microsoft 365<br/>Outlook mail SYS-002 · calendar SYS-021 · Teams SYS-003<br/>SharePoint SYS-004 · OneNote SYS-005 · Excel SYS-022<br/>audit and Purview labels SYS-010"]:::ext
  PP["Power Platform<br/>Dataverse SYS-006 · Power Automate SYS-007<br/>Power BI SYS-008 · Copilot Studio SYS-009"]:::ext
  SEC["Client security tools<br/>security monitoring SYS-011 · privileged access SYS-012"]:::ext
  PUB["Public sources, Release 2 functions<br/>directory and policy feeds SYS-013 · consultation portal SYS-023"]:::ext
  ENT["Approved enterprise system SYS-014"]:::ext
  OTH["Not approved for live use yet<br/>M365 Copilot and local agents SYS-018 · Dynamics 365 SYS-015<br/>Power Apps SYS-024 · Power Pages SYS-019 · Azure integration SYS-020<br/>SaaS SYS-017 · warehouse SYS-016 · database SYS-025 · other reporting SYS-026"]:::notappr
  NEVER["Operational technology · energy-market systems ·<br/>customer, billing, metering, life-support systems"]:::never

  P1 -->|"browser or Teams tab, HTTPS"| HUB
  P2 -->|"admin screens, reports"| HUB
  P3 -->|"elevation request, time-limited"| SEC
  GOV -->|"email and meeting invitations"| M365
  HUB -->|"sign-in, groups"| ENTRA
  HUB <-->|"as the signed-in user"| M365
  HUB <-->|"records as the user; flows; reports; questions"| PP
  HUB -->|"security events; elevation checks"| SEC
  PUB -->|"read only, suggestions only"| HUB
  HUB <-->|"read a linked record, add a note"| ENT
  OTH -. "connector and mock built; live needs NFR-INT-02 approvals" .- HUB
  HUB -. "never, REG-009, REG-010" .-x NEVER
```

Notes:

- **Source (SIM §3.2, catalogue SYS-018):** Microsoft 365 Copilot and approved local agents call **into** the hub (`pattern: inbound`); the hub does not call a local agent.
- **Source (FS-AIG-05, IA-20):** the hub sends nothing to an address outside the client on its own. Notification mail goes to hub users only.
- **Source (SIM §3.2):** government mail and calendar is not a connector; it is the outside party, simulated inside the mail and calendar mocks ("Gov-Sim").

---

## 4. C4 level 2: containers

**Source:** FS §3, NFR-ARC-03, NFR-ARC-11, `architecture.md` §3, §8 (F-011) and §9.2 (F-013), and the code at the snapshot (§13 below lists paths).

```mermaid
flowchart TB
  classDef built fill:#d8f0dc,stroke:#2e7d32,color:#0b3d10
  classDef prog fill:#fff3c4,stroke:#b08900,color:#4a3a00
  classDef plan fill:#eceff1,stroke:#78909c,color:#263238
  classDef store fill:#e3f2fd,stroke:#1565c0,color:#0d2a4d

  USER["Hub user"]
  subgraph DEV["User's device"]
    WEB["Web app · apps/web<br/>React + TypeScript SPA, MSAL sign-in<br/>shell · record screens · register · Ask pane<br/>also framed as a Teams tab"]:::built
  end
  subgraph AZ["Client Azure subscription, Australian region · per environment"]
    GW["Entry point<br/>Application Gateway v2, TLS 1.2+<br/>/ to web app · /api/* to BFF<br/>templates only, not deployed"]:::built
    BFF["Backend-for-frontend · services/bff<br/>token check · access layer · directory pick-up<br/>register · records · assistant · AI controls · elevation · access log<br/>documents and outlook gateways, no route yet"]:::built
    BG["Background service · services/background<br/>scheduled and event-driven jobs<br/>no ingress"]:::built
    CONS["Connectors · connectors/*<br/>in-process libraries, one per backend<br/>mode: simulated · sandbox · live"]:::built
    PKG["Shared packages · packages/*<br/>access-model · canonical-model · security-domain<br/>design-tokens · navigation-catalogue"]:::built
    KV["Key vault"]:::store
    MON["Log Analytics +<br/>Application Insights"]:::store
  end
  subgraph M365T["Client Microsoft 365 tenant, Australia"]
    DV[("Dataverse · SYS-006<br/>system of record")]:::store
    SP[("SharePoint Online · SYS-004<br/>documents, one folder per<br/>scope and sensitivity")]:::store
    CS["Copilot Studio agent · SYS-009"]
    GR["Microsoft Graph<br/>Outlook · Teams · OneNote · Excel · audit · labels"]
    PBI["Power BI · SYS-008"]
    PA["Power Automate · SYS-007"]
    ID["Entra ID · SYS-001"]
  end
  SIEM["Client security monitoring · SYS-011"]
  PAM["Client privileged access · SYS-012"]

  USER --> WEB
  WEB -->|"MSAL sign-in, delegated"| ID
  WEB -->|"HTTPS, bearer for the BFF scope only,<br/>X-Request-Id"| GW --> BFF
  BFF --> PKG
  BG --> PKG
  BFF --> CONS
  BG --> CONS
  BFF -. "job control relay" .-> BG
  CONS -->|"as the user"| DV
  CONS -->|"as the user; service for folder set-up"| SP
  CONS -->|"as the user"| CS
  CONS -->|"delegated scopes"| GR
  CONS -->|"as the user, RLS"| PBI
  CONS -->|"service"| PA
  CONS -->|"service, read-only"| ID
  CONS -->|"service"| SIEM
  CONS -->|"service"| PAM
  BFF --> KV
  BG --> KV
  BFF --> MON
  BG --> MON
```

| Container | Responsibility | Holds | Status |
|---|---|---|---|
| Web app `apps/web` | All screens; sign-in with MSAL; the Ask pane; Teams tab host mode. Calls the BFF only (no direct call is listed yet) | Nothing kept: view state and Ask exchanges in browser memory only; no token in `localStorage` (FE-07) | Built (F-004, F-010, F-013, F-014, F-028, F-050) |
| Backend-for-frontend `services/bff` | Checks the token on every request, applies the access model, masks hidden fields, writes the access log, calls connectors as the user; runs the directory pick-up and relays job control | No business records (FS §3) | Built (F-004 onward) |
| Background service `services/background` | Scheduled and event-driven work: audit forward, security-event dispatch, elevation reconcile, flow runs; later calendar matching, reminders, digest, feeds, loads (D18). The directory pick-up (F-009) runs inside the BFF, not here | Job state only | Built (F-012, F-008 jobs); more jobs planned |
| Entry point, Container Apps, key vault, registry, log store | Hosting per environment (F-011) | — | Bicep templates built; nothing deployed — a person deploys |
| Connectors `connectors/*` | One per backend behind one interface; field mapping, retries, circuit breaker, data-class filter, mode switch | Nothing | 12 built, the rest planned (§8) |
| Shared packages `packages/*` | The one access decision (pure), the canonical record model, security rules, design tokens, navigation catalogue | Code only | Built |
| Dataverse (SYS-006) | System of record for every hub table (FS §5.2), row and column security | Records, settings, access log, outbox | Reached through CON-08; real environment set up by a person |
| SharePoint Online (SYS-004) | Documents, one folder per scope and sensitivity, labels | Documents | Reached through CON-05 |

---

## 5. The access model: one rule for every surface

**Source:** FS-ACC-01 to FS-ACC-11, NFR-AI-05, `architecture.md` "F-006 access model", data-classification standard.

Every record carries two labels: a ring-fence **scope** (a Dataverse business unit; users see only the scopes they belong to) and a **sensitivity** level (setting; default General, Sensitive, Ministerial – restricted). On top of those the hub checks **role**, **action** (view, create, edit, approve, export, delete) and **hidden fields** (column security: notes, sentiment, stakeholder views, relationship comment). A masked value never reaches the browser.

```mermaid
flowchart LR
  classDef surf fill:#e3f2fd,stroke:#1565c0
  classDef rule fill:#d8f0dc,stroke:#2e7d32
  classDef plat fill:#fff,stroke:#555

  S1["Screens: lists, search,<br/>record pages, direct links"]:::surf
  S2["Exports and reports"]:::surf
  S3["Documents"]:::surf
  S4["AI answers and briefs"]:::surf
  S5["Background jobs"]:::surf

  subgraph ONE["One access decision · packages/access-model (pure, no network)"]
    D["role · action · scope · sensitivity · hidden fields<br/>settings rows read per request; fail closed"]:::rule
  end

  S1 --> D
  S2 --> D
  S3 --> D
  S4 -->|"every cited source re-checked as the user;<br/>one failure withholds the whole answer"| D
  S5 --> D

  D --> L["Access log, append-only<br/>restricted reads, exports, changes · FS-ACC-08"]
  D --> E["Security events to the client's<br/>monitoring tool · CON-13"]

  subgraph PLATFORM["Enforced again by the platform, acting as the user"]
    DVS["Dataverse row and column security · CON-08"]:::plat
    SPS["SharePoint folder permissions + Purview labels · CON-05, CON-12"]:::plat
    PBS["Power BI row-level security · CON-10"]:::plat
    CSS["Copilot Studio as the user · CON-11"]:::plat
  end
  D --> PLATFORM
```

Key properties (**Source** unless marked):

- **Defence in depth.** The hub's decision runs first; the platform applies its own security again because every connector that reads user data acts as the signed-in user (SIM-CON-06, NFR-AI-05).
- **A refused record and a missing record look the same** (404) on every route (F-013 data flow 4).
- **Joiners, movers and leavers** follow Entra ID group membership within one hour; membership is confirmed on every request (FS-ACC-09, F-009).
- **No standing support access:** UST support administrators request a time-limited, approved elevation through the client's privileged access tool (FS-ACC-10, NFR-SEC-A05, CON-14).
- **Ring-fencing rules are settings** a hub administrator changes without a release (FS-ACC-11).
- **Mocks copy the rules but never prove them.** The records mock applies a copy of the access rules as early warning; evidence comes from the real services in sandbox and client Test (NFR-INT-11).

---

## 6. The assistant: Ask, briefings and other assistants

### 6.1 Ask in plain English (built: F-019, F-028)

**Source:** FS-ASK-01 to FS-ASK-07, FS-AIG-01 to 06, NFR-AI-01 to 12, `architecture.md` §12 and §14.

```mermaid
sequenceDiagram
  autonumber
  actor U as Hub user
  participant W as Web app · Ask pane
  participant B as BFF · assistant module
  participant A as CON-11 assistant connector
  participant C as Copilot Studio SYS-009<br/>or assistant mock (simulated)
  participant R as CON-08 / CON-05<br/>records and documents
  participant L as Access log + outbox → SYS-011

  U->>W: types a question (≤ 2,000 characters)
  W->>B: POST /api/v1/assistant/questions {question}, bearer, X-Request-Id
  B->>B: token check, rate limit, AI switch on? (setting read as the user)
  B->>A: askQuestion(question, user's token, request id)
  Note over A: data-class filter first, only the question text and request id cross
  A->>C: new conversation, one message, as the user
  C-->>A: answer + citations | no message | write refused | declined
  A-->>B: mapped reply (vendor shape stays in the connector)
  loop every distinct cited source
    B->>R: read the source as the user
    R-->>B: allowed or refused
  end
  alt any source refused, or no source
    B-->>W: no_sources_found (answer withheld in full)
  else all sources allowed
    B-->>W: answer, labelled AI-generated, with source links
  end
  B->>L: one ai.query event + one access-log entry (no question or answer text)
  Note over W: reply held in browser memory only, cleared on sign-out or closing the pane
```

Failure paths (**Source:** F-019 and F-028 sequences): assistant unavailable or slow → circuit breaker and a fixed message, manual work continues (FS-AIG-06, NFR-AVL-10); AI switch off → the route answers with the AI-off outcome; off-topic or opinion question → `declined` (FS-ASK-07); spend cap reached → AI pauses (NFR-AI-09).

Controls that apply to all AI (**Source**): AI acts as the user (NFR-AI-05); draws only on confirmed Dataverse records and the hub's SharePoint libraries, no web search (NFR-AI-04); every output is labelled and sourced (NFR-AI-06); resists hidden instructions in mail, notes and documents (NFR-AI-08); prompts, topics and settings are version-controlled — the agent's configuration lives in `assistant/hub-assistant.configuration.yaml` and a person loads it into the real agent in sandbox (NFR-AI-10, F-028); no client data trains a model (NFR-AI-03); no AI vendor other than Microsoft (NFR-AI-02); Auto mode is not built (manifest decision 1).

Open point (**Source:** catalogue SYS-009 residency placeholder, F-019 FR-015): SYS-009's processing location is not yet recorded as Australia, so CON-11 refuses sandbox and live until it is.

### 6.2 Briefing pack (planned: F-030)

**Source:** FS-BRF-01 to FS-BRF-07. Generated from a stakeholder, organisation, issue or calendar invite; seven sections plus "Points to note"; every line sourced; status "AI draft" until a person marks it Reviewed; exports to Word and PDF. Stored as `srih_briefingpack` and `srih_briefingsource` in Dataverse (FS §5.2).

**PROPOSAL:** F-030 reuses the F-019 path unchanged (CON-11 as the user, source re-check, one access-log entry per generation) and adds only the briefing tables and the export through the BFF, so the access rule for briefs is the same code as for Ask. To be confirmed in F-030's plan.

### 6.3 Assistant interface for other assistants (planned: F-029, CON-18)

**Source:** FS-ASK-05, FS-ASK-06, FS-R2-20, SIM §3.2 and §5.17, catalogue SYS-018 (`status: not_approved`), radar (`trial`).

- Microsoft 365 Copilot (MVP) or an approved local agent asks the hub's assistant **on the user's behalf, with that user's permissions**. Read-only at MVP: no write action is exposed.
- Pattern **inbound**: the other assistant calls the hub; the hub never calls a local agent.
- In simulated mode the caller is the **assistant client mock** (SIM §5.17), a script that asks as a named seeded user.
- Each real assistant is a new AI service and needs the approvals in NFR-AI-11 and NFR-AI-12 and an E09 review before use (catalogue note).

```mermaid
flowchart LR
  classDef plan fill:#eceff1,stroke:#78909c
  classDef built fill:#d8f0dc,stroke:#2e7d32
  OA["Microsoft 365 Copilot,<br/>or an approved local agent"]
  MC["Assistant client mock<br/>SIM §5.17, simulated mode"]
  IF["Hub assistant interface · CON-18<br/>user's delegated token; read-only"]:::plan
  B["BFF assistant module<br/>same source checks as Ask"]:::built
  OA -->|"as the user · sandbox by a person, live after approvals"| IF
  MC -->|"as a seeded user"| IF
  IF --> B --> A["CON-11 → Copilot Studio / assistant mock"]:::built
```

**PROPOSAL (MCP):** no approved source names the Model Context Protocol for the product. F-029's plan could offer the CON-18 interface as an MCP server with a single read-only tool ("ask the hub") so that MCP-capable agents can use it. If chosen, it is a new public interface: it needs an ADR, a G3 change request, its contract in `contracts/`, the same token audience rule as the BFF, and the AI approvals above. Until then the interface is described protocol-neutrally.

---

## 7. APIs, contracts and interfaces

### 7.1 Interface map

```mermaid
flowchart LR
  classDef built fill:#d8f0dc,stroke:#2e7d32
  classDef plan fill:#eceff1,stroke:#78909c
  classDef test fill:#f3e5f5,stroke:#6a1b9a

  WEB["Web app"] -->|"① BFF API · REST/JSON over HTTPS<br/>/api/me, /api/v1/*"| BFF["BFF"]:::built
  OA["Other assistants"] -->|"④ assistant interface · CON-18"| BFF
  BFF -->|"② connector interface · in-process<br/>health · operations · shared errors"| CON["Connector"]:::built
  BG["Background service"] -->|"②"| CON
  CON -->|"③ backend contract · OpenAPI of the part used"| TGT["Backend or its mock"]
  TEST["Tests, scenario engine"]:::test -->|"⑤ mock-control API · loopback, test only"| MOCK["Mock"]:::test
  BFF -. "job control relay" .-> BG
```

| # | Interface | Who calls whom | Contract | Status |
|---|---|---|---|---|
| ① | **BFF API** | Web app → BFF. Bearer for the BFF's own scope `api://<bff-app-id>/access_as_user` only (FE-08), `X-Request-Id` on every call, versioned under `/api/v1/` | OpenAPI files per feature under `specs/<feature>/contracts/` and `contracts/`; linted with Spectral; contract-first (IA-03, api-contract-standard) | Built for the areas in §7.2 |
| ② | **Connector interface** | BFF and background service → connector, in process | One small interface for all 26: health check, list of operations, one shared error list — not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate (SIM-CON-04) — in code `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`, plus `not_allowed` for the hub's own access refusal (F-006); time limit, retry with jitter honouring `Retry-After`, circuit breaker, lose no item (SIM-CON-05) | Built in `connectors/shared` (F-002) |
| ③ | **Backend contract** | Connector → backend or mock | One OpenAPI file per connector for the part of the backend it uses; **the mock reads the same file** (SIM-CON-03, SIM-MCK-01). Microsoft mocks copy the documented addresses, fields, paging and error format (SIM-M365-01) | Built for each built connector |
| ④ | **Assistant interface for other assistants** | Microsoft 365 Copilot or approved agent → hub | To be written in F-029 (see §6.3 for the MCP proposal) | Planned |
| ⑤ | **Mock-control API** | Test runner, scenario engine → mocks | OpenAPI 3.1; run-bound mock persona credentials; reset, fault, status, end, clock, engine event intake (`architecture.md` §5, F-043 1.1.0) | Built, test only |
| — | **Direct calls** | Web app → Microsoft service | Allowed only where all four NFR-INT-06 conditions hold, listed in the plan and the Graph register, code in `apps/web/src/shared/direct/` (IA-18, SIM-DIR-01). **None is listed at the snapshot** | No direct call |
| — | **Job control** | BFF → background service | Background contracts in `contracts/background/` | Built (F-012) |
| — | **Environment profile** | Person → hosting templates, start-up | `contracts/environment-profile/` schema | Built (F-011) |

### 7.2 BFF API areas

**Observed** in `services/bff/src` at the snapshot. Every request passes, in order: request id → per-client rate limit → input limits → token check (F-004) → body validation → route. Every route that touches records goes through the access layer (`services/bff/src/access/`). Contracts are the OpenAPI files named in the last column, under `specs/<feature>/contracts/` unless a path is given.

| Area | Routes | Connectors behind it | Contract | Feature |
|---|---|---|---|---|
| Identity | `GET /api/me`, `GET /api/v1/me/access` | CON-01 (via the directory pick-up), CON-08 | bff-me, bff-auth, access-bff | F-004, F-006, F-010 |
| Register | under `/api/v1/register`: `GET /stakeholders`, `POST /stakeholders/search`; `POST /people`, `GET`/`PATCH /people/{id}`; `POST /organisations`, `GET`/`PATCH /organisations/{id}`, `GET /organisations/{id}/tree`, `GET /organisations/{id}/people`; `POST /{kind}/{id}/archive`, `POST /{kind}/{id}/confirm`; `PUT /{kind}/{id}/primary-owner`, `POST /{kind}/{id}/secondary-owners`, `POST …/secondary-owners/{aid}/end`; `POST /duplicate-check`; `GET`/`POST /reference-values/{list}`, `PATCH /reference-values/{list}/{id}` | CON-08 | register-bff | F-014 |
| Records framework | `GET /api/v1/records/{table}`, `GET /api/v1/records/{table}/{id}`, `POST /api/v1/records/{table}/search`, `POST /api/v1/records/{table}/{id}/scope-change` | CON-08 | records-bff, bff-access-change | F-006, F-013 |
| Access settings and log | `GET /api/v1/access/settings`, `PUT /api/v1/access/settings/{key}`, `POST /api/v1/access/settings/impact`, `GET /api/v1/access-log/entries`, `POST /api/v1/access-log/exports` | CON-08 | access-bff | F-006 |
| Assistant | `POST /api/v1/assistant/questions`, `GET /api/v1/assistant/suggested-questions` | CON-11; CON-08 and CON-05 for source checks | assistant-bff, ask-pane-bff | F-019, F-028 |
| AI controls | `GET`/`PUT /api/v1/ai/switch`, `GET /api/v1/ai/field-modes`, `GET`/`PUT /api/v1/ai/field-modes/{table}/{column}` | CON-08 | assistant-bff | F-019 |
| Elevation and security | `POST /bff/v1/elevation-requests`, `GET /bff/v1/elevation-requests/{id}`, `POST /bff/v1/elevation-requests/{id}/end`, `GET /bff/v1/security/access-report` | CON-14, CON-13 (through the outbox) | elevation-api | F-008 |
| Job-control relay | under `/api/job-control/v1`: jobs, runs, held-aside items (send back, discard, content) | relays to the background service | bff-job-control-relay; `contracts/background/job-control.openapi.yaml` | F-009, F-012 |
| Health | `GET /health/live`, `GET /health/ready` | — | — | F-001, F-013 |
| Test only | `/api/test/…`, refused outside simulated mode | — | — | F-013 |
| Documents, Outlook | **No HTTP route yet.** The gateways `documents/documents-gateway.ts` and `outlook/{mail,calendar}-gateway.ts` exist and are used by tests and scripts; their routes come with F-024 (documents) and F-018 (capture) | CON-05, CON-02, CON-03 | document-store-graph, outlook-mail-graph, outlook-calendar-graph (connector side) | F-007, F-017 |

Note the two route prefixes: most routes are under `/api/v1/`, the F-008 elevation routes under `/bff/v1/`. **PROPOSAL:** align them at the next contract version (IA-14); not urgent, both are versioned.

---

## 8. Integration and connector view

### 8.1 How the hub reaches a backend, and the three modes

**Source:** SIM §3.1, §3.5, NFR-INT-05, IA-19, CF-12.

```mermaid
flowchart LR
  WEB["Web app"] -->|"only where NFR-INT-06 allows;<br/>none listed yet"| MS["Microsoft service<br/>or its mock"]
  WEB --> BFF["Backend-for-frontend"]
  BG["Background service"] --> CON
  BFF --> CON["Connector<br/>same code in every mode"]
  CON -->|"simulated · default for development and CI"| MOCK["Mock service<br/>synthetic data, mock-only tokens"]
  CON -->|"sandbox · run by a person"| SBX["UST simulation tenant<br/>or vendor test system"]
  CON -->|"live · client environment only,<br/>after certification"| REAL["Client's real system"]
```

| Mode | Where | Who switches it | Data | Proves |
|---|---|---|---|---|
| **Simulated** | Developer machine, CI, UST simulation environments (SIM-LOCAL, SIM-DEV, SIM-INT) | Default; a start-up refuses `live` before any part starts | Synthetic only | Behaviour, contracts, faults, early warning on access rules |
| **Sandbox** | UST simulation tenant (real Microsoft services) or a vendor test system | A person, with credentials in the key vault (SIM-SBX-02) | Synthetic only | Access rules, AI behaviour, report security and platform limits (NFR-INT-11) |
| **Live** | Client Development, Test, UAT and Production only | A person, after a named person certifies the connector (NFR-INT-12) and, outside the MVP set, the NFR-INT-02 approvals | Client data | Production use |

A connector records where its target processes data and cannot be set to live for a target outside Australia (CF-12, NFR-INT-08). It sends a field only to a target whose catalogue entry allows that data class (IA-16).

### 8.2 All 26 connectors and their mocks

```mermaid
flowchart LR
  classDef built fill:#d8f0dc,stroke:#2e7d32,color:#0b3d10
  classDef plan fill:#eceff1,stroke:#78909c,color:#263238
  classDef mock fill:#f3e5f5,stroke:#6a1b9a,color:#2a0a3a
  classDef na fill:#fff,stroke:#999,stroke-dasharray:4 3,color:#555

  subgraph W1M["Wave 1 · Microsoft 365 and Power Platform · live at MVP"]
    C01["CON-01 Entra ID"]:::built
    C02["CON-02 Outlook mail"]:::built
    C03["CON-03 Outlook calendar"]:::built
    C04["CON-04 Teams"]:::plan
    C05["CON-05 SharePoint"]:::built
    C06["CON-06 OneNote"]:::plan
    C07["CON-07 Excel"]:::plan
    C08["CON-08 Dataverse"]:::built
    C09["CON-09 Power Automate"]:::built
    C10["CON-10 Power BI"]:::plan
    C11["CON-11 Copilot Studio"]:::built
    C12["CON-12 Audit and labels"]:::built
  end
  subgraph W1S["Wave 1 · client security tools"]
    C13["CON-13 Security monitoring"]:::built
    C14["CON-14 Privileged access"]:::built
  end
  subgraph W1A["Wave 1 · inbound, not approved"]
    C18["CON-18 Assistant interface<br/>for other assistants"]:::na
  end
  subgraph W2["Wave 2 · Release 2 functions brought forward"]
    C15["CON-15 Public directory<br/>and policy feeds"]:::plan
    C16["CON-16 Consultation portal"]:::plan
    C17["CON-17 Approved enterprise system"]:::plan
  end
  subgraph W3["Wave 3 · no functional requirement yet · not approved"]
    C19["CON-19 Dynamics 365"]:::na
    C20["CON-20 Power Apps, inbound"]:::na
    C21["CON-21 Power Pages"]:::na
    C22["CON-22 Azure integration"]:::na
    C23["CON-23 SaaS product"]:::na
    C24["CON-24 Data warehouse"]:::na
    C25["CON-25 Database"]:::na
    C26["CON-26 Other reporting tool"]:::na
  end

  M365M["Microsoft 365 and Power Platform mocks<br/>SIM §5.16: identity · mail · calendar · Teams · documents<br/>notes · workbooks · records · flows · reports · assistant · audit and labels"]:::mock
  SECM["SIEM mock §5.2 · PAM mock §5.3"]:::mock
  OTHM["Other Microsoft-side mocks §5.17<br/>assistant client · app client · portal site · messaging"]:::mock
  PUBM["Public feeds §5.4 · portal §5.5 ·<br/>enterprise system §5.7"]:::mock
  ENTM["Dynamics 365 §5.13 · SaaS §5.9 · warehouse §5.10<br/>database §5.11 · reporting tool §5.12"]:::mock

  W1M -->|simulated| M365M
  W1S -->|simulated| SECM
  W1A -->|simulated| OTHM
  W2 -->|simulated| PUBM
  W3 -->|simulated| ENTM
  W3 -->|"CON-20, 21, 22"| OTHM
```

Colours: green **Built** (connector code merged), grey **Planned**, dashed **Planned, and the catalogue marks live use not approved**.

| CON | SYS | System | Acts as (**Source:** catalogue) | Pattern | Mock (SIM §) | Sandbox | Live release · catalogue status | Connector code | Mock code |
|---|---|---|---|---|---|---|---|---|---|
| CON-01 | SYS-001 | Entra ID | service, read-only | platform for sign-in; bff + connector for directory | 5.16 identity | UST simulation tenant | F · baseline | Built `connectors/entra-directory` (F-004, F-009) | Built `mocks/identity` |
| CON-02 | SYS-002 | Outlook mail | user, own mailbox only | bff + connector | 5.16 mail | UST simulation tenant | MVP · baseline | Built `connectors/outlook-mail` (F-017) | Built `mocks/outlook-mail` :3445 |
| CON-03 | SYS-021 | Outlook calendar | user, own calendar only | bff + connector | 5.16 calendar | UST simulation tenant | MVP · baseline | Built `connectors/outlook-calendar` (F-017) | Built `mocks/outlook-calendar` :3446 |
| CON-04 | SYS-003 | Teams | user; platform for the tab | bff + connector | 5.16 Teams | UST simulation tenant | MVP · baseline | Planned (F-032 notifications; tab is platform only, F-010, F-028) | Planned |
| CON-05 | SYS-004 | SharePoint Online | user; service for folder set-up | bff + connector | 5.16 documents | UST simulation tenant | F · baseline | Built `connectors/document-store` (F-007) | Built `mocks/document-store` :3444 |
| CON-06 | SYS-005 | OneNote | user | bff + connector | 5.16 notes | UST simulation tenant | MVP · baseline | Planned (F-033) | Planned |
| CON-07 | SYS-022 | Excel | user | bff + connector | 5.16 workbooks | UST simulation tenant | MVP · baseline | Planned (F-033) | Planned |
| CON-08 | SYS-006 | Dataverse | user (one service use: directory sync of internal people) | bff + connector | 5.16 records | UST simulation tenant | F · baseline | Built `connectors/record-store` (F-005, F-006) | Built `mocks/record-store` :3443 |
| CON-09 | SYS-007 | Power Automate | service | bff + connector | 5.16 flows | UST simulation tenant | MVP · baseline | Built `connectors/power-automate` (F-012) | Built `mocks/flows` :3007 |
| CON-10 | SYS-008 | Power BI | user, row-level security | bff + connector; embedded reports | 5.16 reports | UST simulation tenant | MVP · baseline | Planned (F-027) | Planned |
| CON-11 | SYS-009 | Copilot Studio | user | bff + connector | 5.16 assistant | UST simulation tenant | MVP · baseline (location not recorded) | Built `connectors/assistant` (F-019) | Built `mocks/assistant` :3447 |
| CON-12 | SYS-010 | M365 audit and Purview labels | service (audit); user, on behalf of (labels) | bff + connector | 5.16 audit and labels | UST simulation tenant | F · baseline | Built `connectors/audit-labels` (F-008) — see open item O-3 | Built `mocks/sys-010-audit-labels` |
| CON-13 | SYS-011 | Security monitoring tool | service | bff + connector | 5.2 | none | F · baseline | Built `connectors/security-monitoring` (F-008) | Built `mocks/sys-011-security-monitoring` |
| CON-14 | SYS-012 | Privileged access tool | service | bff + connector | 5.3 | none | F · baseline | Built `connectors/privileged-access` (F-008) | Built `mocks/sys-012-privileged-access` |
| CON-15 | SYS-013 | Public directory and policy feeds | service | connector | 5.4 | none | R2 · baseline | Planned (F-037, used by F-044, F-045) | Planned |
| CON-16 | SYS-023 | Consultation and submissions portal | service | connector | 5.5 | none | R2 · baseline | Planned (F-037) | Planned |
| CON-17 | SYS-014 | Approved enterprise system (generic) | user | bff + connector | 5.7 | none | R2 · baseline | Planned (F-038, used by F-046) | Planned |
| CON-18 | SYS-018 | M365 Copilot and approved local agents | user | **inbound** | 5.17 assistant client | UST simulation tenant | MVP · **not approved** | Planned (F-029) | Planned |
| CON-19 | SYS-015 | Dynamics 365 | user | bff + connector | 5.13 | UST simulation tenant if licensed | none · **not approved** | Planned (F-039) | Planned |
| CON-20 | SYS-024 | Power Apps | user | **inbound** | 5.17 app client | UST simulation tenant | none · **not approved** | Planned (F-039) | Planned |
| CON-21 | SYS-019 | Power Pages (read an existing site) | service | connector | 5.17 portal site | UST simulation tenant | none · **not approved** | Planned (F-039) | Planned |
| CON-22 | SYS-020 | Azure integration services | service | connector | 5.17 messaging | UST Azure subscription | none · **not approved** | Planned (F-040) | Planned |
| CON-23 | SYS-017 | SaaS product (generic) | service | bff + connector; signed webhooks in | 5.9 | vendor test system, if any | none · **not approved** | Planned (F-041) | Planned |
| CON-24 | SYS-016 | Data warehouse (client-owned) | service | connector | 5.10 | none | none · **not approved** | Planned (F-042) | Planned |
| CON-25 | SYS-025 | Database (client-owned, read-only) | service | bff + connector | 5.11 | none | none · **not approved** | Planned (F-042) | Planned |
| CON-26 | SYS-026 | Reporting tool other than Power BI | service | connector | 5.12 | vendor test system, if any | none · **not approved** | Planned (F-042) | Planned |

Count at the snapshot (**Observed**): 10 connector folders and 10 system mock folders exist — 10 of 26 connectors (CON-01, 02, 03, 05, 08, 09, 11, 12, 13, 14) and their mocks. Mock ports are the local loopback defaults from `scripts/local-system/`; mock-control is on 3000, the BFF on 4443, the web app on 5173, the background service's job control on 3100.

**Source (manifest decision 2, NFR-INT-07):** all 26 connectors and their mocks are in the pilot build, in simulated mode; three Release 2 functions (FS-R2-07, FS-R2-14, FS-R2-19) are brought forward so their connectors are used by the product. No connector is switched to live by that decision. "Not approved" in the catalogue means built and proven against its mock, but live use needs NFR-INT-02 (and NFR-AI-11, 12 for an AI service).

### 8.3 The Microsoft 365 ecosystem

**Source:** integration catalogue, `graph-permission-register.yaml` 2.7.0, `m365-power-platform-guardrails.md`, NFR-SEC-A06, NFR-SEC-A07, NFR-INT-06.

```mermaid
flowchart TB
  classDef built fill:#d8f0dc,stroke:#2e7d32
  classDef plan fill:#eceff1,stroke:#78909c

  subgraph HUB["SRIH services"]
    BFF["BFF<br/>on-behalf-of exchange per user"]
    BG["Background service<br/>managed identity"]
  end
  subgraph ENTRAX["Entra ID · SYS-001"]
    APP["Hub app registrations<br/>web app (public client) · BFF (confidential, OBO)"]
  end
  subgraph GRAPH["Microsoft Graph · delegated, least privilege"]
    MAIL["Outlook mail · CON-02<br/>Mail.Read delegated, own mailbox"]:::built
    CAL["Outlook calendar · CON-03<br/>Calendars.Read delegated, own calendar"]:::built
    TEAMS["Teams · CON-04<br/>tab host; notifications"]:::plan
    SPX["SharePoint · CON-05<br/>as the user; Sites.Selected for folder set-up"]:::built
    ON["OneNote · CON-06<br/>one-off import"]:::plan
    XL["Excel · CON-07"]:::plan
    AUD["Audit and Purview labels · CON-12<br/>Files.Read.All / Files.ReadWrite.All delegated;<br/>AuditLogsQuery-*.Read.All application"]:::built
    DIR["Directory · CON-01<br/>Directory.Read.All application, UST pilot only"]:::built
  end
  subgraph PPX["Power Platform, Australia geography"]
    DVX["Dataverse · CON-08<br/>as the user"]:::built
    PAX["Power Automate · CON-09<br/>service"]:::built
    PBIX["Power BI · CON-10<br/>as the user, row-level security"]:::plan
    CSX["Copilot Studio · CON-11<br/>as the user"]:::built
  end
  BFF --> APP
  BFF --> MAIL & CAL & SPX & ON & XL & AUD & DVX & PBIX & CSX
  BG --> DIR & AUD & PAX & SPX
```

**Graph and API permission register at the snapshot** (**Source:** `graph-permission-register.yaml`; a scope may be used in code only once approved, MS-06):

| Scope | Type | Used by | Status |
|---|---|---|---|
| `api://<bff-app-id>/access_as_user` | delegated | Web app calling the BFF; the only scope the browser normally asks for | approved |
| `User.Read` | delegated | Web app sign-in | proposed |
| `Mail.Read` | delegated | CON-02, save an email; own mailbox only, opt-in, revocable | proposed |
| `Calendars.Read` | delegated | CON-03, calendar match | proposed |
| `Sites.Selected` | application | CON-05 folder set-up in the hub's own sites only | proposed |
| `Directory.Read.All` | application | CON-01 directory reads | approved for the UST internal pilot only; to be replaced by `User.Read.All` + `GroupMember.Read.All` before any client deployment |
| `AuditLogsQuery-SharePoint.Read.All`, `AuditLogsQuery-Entra.Read.All` | application | CON-12 audit read | approved for the UST internal pilot only |
| `Files.Read.All`, `Files.ReadWrite.All` | delegated | CON-12 read and apply labels on documents the user can already see | approved for the UST internal pilot only |

Banned in any form: `Mail.ReadWrite`, `Mail.ReadBasic.All`, `Calendars.ReadWrite`, `Sites.FullControl.All`, `Directory.ReadWrite.All`. `Mail.Read` and `Calendars.Read` are never allowed as application permissions (NFR-SEC-A07). Application permissions need an ADR, the security lead and the client's approval.

Platform notes (**Source:** FS §3, catalogue):

- **Teams:** the hub runs as a Teams tab — the same web app with the same sign-in; no data passes through Teams (F-028 boundary B6). Notifications and Release 2 meeting transcripts use CON-04.
- **Power BI:** reports are embedded in the web app; CON-10 gets what is needed to show a report to a viewer, as the user, so row-level security applies.
- **Power Automate:** started and checked by the background service as the service; keep 50% headroom on request limits (NFR-PERF-10).
- **OneNote:** one-off import, not a live integration.

---

## 9. Mock services and simulation

**Source:** SIM §5, §7, NFR-INT-09, NFR-INT-10, SIM-M365-01 to 06, `mocks/README.md`, `architecture.md` §5, §8.2 and F-043.

```mermaid
flowchart TB
  classDef built fill:#d8f0dc,stroke:#2e7d32
  classDef plan fill:#eceff1,stroke:#78909c
  classDef test fill:#f3e5f5,stroke:#6a1b9a

  subgraph RUN["Simulated run · loopback on a developer machine or CI, or the UST mock hub"]
    MC["Mock-control · one run manager<br/>reset · fault modes · status · clock"]:::test
    subgraph MSM["Microsoft 365 and Power Platform mocks"]
      MID["Identity · mock-only tokens"]:::built
      MRS["Records · copy of Dataverse Web API<br/>and of the access rules"]:::built
      MDS["Documents · copy of Graph drive API"]:::built
      MML["Mail"]:::built
      MCA["Calendar"]:::built
      MAS["Assistant · scripted answers,<br/>calls no model"]:::built
      MFL["Flows"]:::built
      MAL["Audit and labels"]:::built
      MOT["Teams · notes · workbooks · reports"]:::plan
    end
    subgraph OSM["Other enterprise and SaaS mocks"]
      MSI["SIEM"]:::built
      MPA["Privileged access"]:::built
      MRE["Public feeds · portal · enterprise system ·<br/>Dynamics 365 · SaaS · warehouse · database ·<br/>reporting tool · assistant client · app client ·<br/>portal site · messaging"]:::plan
    end
    ENG["Scenario engine<br/>fast and step timing; plays government-side events"]:::built
    PRB["Ring-fence probe<br/>a retail-side system that must be refused"]:::built
    DCP["Direct-call fault proxy<br/>429, slow, errors"]:::built
    SEED["Synthetic data pack and seeds<br/>data/synthetic, answer key for tests"]:::built
  end
  SEED --> MSM & OSM
  ENG --> MSM & OSM
  MC --> MSM & OSM
  PRB -. "must be refused" .-> HUBX["Hub BFF"]
```

Rules every mock follows (**Source**):

- Built for **every** backend, in time for development and integration testing; the hub builds and passes its simulated suite with no tenant and no external system (NFR-INT-09).
- **Never** deployed to a client environment, never holds real data, never accepts or issues a credential that works on a real system (NFR-INT-10, SIM-M365-04).
- Microsoft mocks copy the documented addresses, field names, paging, error format, throttling with a retry time, and change notifications (SIM-M365-01 to 03); anything left out is listed with the mock (SIM-M365-05).
- Five fault types per mock, driven through mock-control (SIM-MCK-05).
- A mock applies a copy of the access rules: early warning, never proof (NFR-INT-11).
- In the UST internal environments the mocks run in a separate **mock hub** subscription with no public entry point, reached through a private endpoint (F-011, ADR-006).

| Part | Stands in for or does | Local port | Status (**Observed**) |
|---|---|---|---|
| `mocks/shared` | Mock framework: run manager, seed loader, fault modes, request log with field names and classes only | — | Built (F-002) |
| Mock-control | One run manager for every mock: create run, reset, fault, status, end, clock (OpenAPI 3.1) | 3000 | Built (F-002, F-043 1.1.0) |
| `mocks/identity` | Entra ID sign-in and directory; mock-only tokens for seeded users; joiner, mover, leaver changes | set by the profile's trusted issuer | Built (F-004, F-009) |
| `mocks/record-store` | Dataverse Web API, with a copy of the access rules | 3443 | Built (F-005, F-006) |
| `mocks/document-store` | SharePoint via the Graph drive API: folders by scope and sensitivity, files, labels | 3444 | Built (F-007) |
| `mocks/outlook-mail`, `mocks/outlook-calendar` | Outlook through Graph, including government senders and invitations ("Gov-Sim") | 3445, 3446 | Built (F-017) |
| `mocks/assistant` | Copilot Studio: scripted answers from the answer key, "no sources found" otherwise; calls no model | 3447 | Built (F-019, F-028) |
| `mocks/flows` | Power Automate runs | 3007 | Built (F-012) |
| `mocks/sys-010-audit-labels` | M365 audit events and Purview labels | — | Built (F-008) |
| `mocks/sys-011-security-monitoring`, `mocks/sys-012-privileged-access` | Client SIEM and PAM tools | mounted on the shared server | Built (F-008) |
| `mocks/scenario-engine` | Plays YAML scenarios (12 event types), fast or step timing, simulated clock | 3001 | Built (F-043) |
| `mocks/ring-fence-probe` | A retail-side system that tries the hub's doors: 4 identities × 7 doors; must be refused | in the engine | Built (F-043) |
| `mocks/direct-call-proxy` | Injects 429 with retry time, slow replies and errors on direct calls | 3002 | Built (F-043) |
| `mocks/simulation-settings` | Per-environment simulation settings; `sim-local.json` has an empty direct-call list | — | Built |
| `data/synthetic` | Pack generator, generated pack, answer key (12 files), seeds per mock | — | Built (F-003, F-048) |
| Teams, notes, workbooks, reports mocks | SIM §5.16 | — | Planned (with CON-04, 06, 07, 10) |
| Public feeds, portal, enterprise system, Dynamics 365, SaaS, warehouse, database, reporting tool, assistant client, app client, portal site, messaging | SIM §5.4–5.13, §5.17 | — | Planned (F-029, F-037 to F-042) |
| Mock hub (UST internal Azure) | Runs the mock package for SIM-DEV, SIM-INT, SIM-DEMO, reached by private endpoint | — | Templates built (`infra/mock-hub.bicep`); not deployed |

---

## 10. Data flows and trust boundaries

**Source:** `architecture.md` trust boundaries (F-002 mock-control, F-006, F-011 B1 to B6, F-013 A to D, F-019 1 to 6, F-028 B5 and B6), data-classification standard, IA-15, IA-16.

```mermaid
flowchart LR
  classDef tb fill:none,stroke:#c62828,stroke-width:2px,stroke-dasharray:6 4

  subgraph TB0["TB0 · user's device"]
    BR["Browser or Teams tab<br/>web app; nothing stored"]
  end
  subgraph TB1["TB1 · client Azure subscription, Australian region"]
    GW["Entry point · TLS 1.2+"]
    BFF["BFF"]
    BG["Background service"]
    CONX["Connectors · data-class filter"]
    KV["Key vault"]
    LOG["Logs and traces<br/>record IDs only"]
  end
  subgraph TB2["TB2 · client Microsoft 365 tenant, Australia"]
    DV[("Dataverse")]
    SP[("SharePoint")]
    CS["Copilot Studio"]
    GRX["Graph: Outlook, Teams,<br/>OneNote, Excel, audit, labels"]
    ID["Entra ID"]
  end
  subgraph TB3["TB3 · client security tools"]
    SIEM["Security monitoring"]
    PAM["Privileged access"]
  end
  subgraph TB4["TB4 · outside the client, read only"]
    PUB["Public sources"]
  end
  subgraph TB5["TB5 · simulation only, never at a client"]
    MOCKS["Mocks · mock hub"]
  end

  BR -- "A · user token for the BFF scope; all classes the user may see, masked fields removed" --> GW --> BFF
  BR -- "sign-in · general-personal" --> ID
  BFF -- "in-process; user token never logged" --> CONX
  BG --> CONX
  CONX -- "B · as the user: public … restricted, per catalogue" --> DV
  CONX -- "B · as the user: general, sensitive, restricted" --> SP
  CONX -- "B · question text only · general … restricted" --> CS
  CONX -- "B · delegated, own mailbox and calendar · general, general-personal, sensitive" --> GRX
  CONX -- "C · security class only" --> SIEM
  CONX -- "C · elevation requests · security" --> PAM
  PUB -- "D · public class only, suggestions" --> CONX
  CONX -. "simulated mode only · synthetic" .-> MOCKS
  BFF --> KV
  BFF --> LOG
  BG --> LOG
```

| Boundary | What crosses | Controls (**Source**) |
|---|---|---|
| TB0 → TB1 (browser to entry point and BFF) | Requests with the user's token for the BFF scope; responses with only what the user may see | TLS 1.2+, token checked on every request, per-client rate limit, request id; no secret, key or application permission in the browser (NFR-ARC-11, SIM-DIR-05); no token in `localStorage` (FE-07); `frame-ancestors` limited to Teams hosts |
| TB1 → TB2 (services to Microsoft 365) | Record and document data by class, per the catalogue's `data_classes` | Acts as the user (on-behalf-of); data-class filter before sending (IA-16, NFR-INT-08); managed identities and key vault for service calls (NFR-SEC-A06); correlation id end to end (IA-15) |
| TB1 → TB3 (to client security tools) | `security` class only: events and elevation requests | Service identity; outbox so no event is lost (NFR-INT-03) |
| TB4 → TB1 (public sources) | `public` class only, read; nothing is sent | Approved list, read-only, suggestions only (NFR-INT-04) |
| TB1 ↔ TB5 (mocks) | Synthetic data, mock-only tokens | Loopback or private endpoint; never in a client environment (NFR-INT-10) |
| Repository → person → Copilot Studio agent | Agent configuration | By a person, sandbox only (F-028 B5) |
| Logs and telemetry | Record IDs only; never `general-personal`, `opinion`, `sensitive` or `restricted` content | Data-classification standard; logs stay in an Australian region in the client's subscription (AZ-17) |

Data classes (**Source:** data-classification standard): `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`, and `prohibited` — which must never enter the hub (government or financial identifiers, health records, personal contact details; customer, premises, metering and life-support data).

---

## 11. Deployment and Australian data residency

**Source:** NFR-ARC-01, NFR-ARC-02, NFR-ARC-04, AZ-02, AZ-17, technology radar `allowed_azure_regions`, manifest decision 6, `architecture.md` §8 (F-011), ADR-001 (Container Apps), ADR-002 (Application Gateway), ADR-006 (mock hub private endpoints).

```mermaid
flowchart TB
  classDef au fill:#e8f5e9,stroke:#2e7d32
  classDef person fill:#08427b,color:#fff
  classDef never fill:#fde0e0,stroke:#c62828,color:#7a0000

  PO["Platform owner, a person<br/>places a profile, previews, deploys"]:::person
  subgraph LOCAL["SIM-LOCAL · developer machine or CI runner · no tenant"]
    L1["Every part on loopback; simulated only;<br/>start-up refuses live"]
  end
  subgraph UST["UST internal Azure · Australian region · synthetic data only (manifest decision 6)"]
    subgraph ENV["Per environment: SIM-DEV · SIM-INT · SIM-DEMO · own subscription"]
      AGW["Application Gateway v2"]
      CA["Container Apps, internal:<br/>web app · BFF · background service"]
      KVU["Key vault · registry · Log Analytics · budget alerts"]
    end
    subgraph HUBM["Mock hub · own subscription · no public IP"]
      MH["Mock package · key vault · registry · logs"]
    end
    ENV -->|"private endpoint"| HUBM
    SIMT["UST simulation tenant<br/>real Microsoft services · sandbox mode"]
  end
  subgraph CLIENT["Client environment · Development · Test · UAT · Production"]
    CAZ["Client Azure subscription, Australian regions,<br/>same Entra ID tenant"]
    CM365["Client Microsoft 365 tenant, Australia;<br/>Power Platform, Australia geography"]
    CAZ --> CM365
  end
  PO --> ENV
  PO -. "adds the client's profile; no code change" .-> CLIENT
  CLIENT -. "no mock, ever" .-x HUBM
  class ENV,HUBM,CAZ,CM365 au
```

| Component | Processing location | Source |
|---|---|---|
| Web app, BFF, background service, connectors | Azure Container Apps in the profile's region: `australiaeast`, `australiasoutheast`, `australiacentral` or `australiacentral2`; recovery region also in Australia | AZ-02, NFR-AVL-12, radar |
| Key vault, registry, Log Analytics, Application Insights | Same Australian region; Azure Monitor ingestion endpoint is public with Entra sign-in, workspace in region | F-011 PD-03, AZ-17 |
| Private DNS zones | `global` metadata, DNS records only | F-011 PD-02 |
| Dataverse, Power Automate | Power Platform Australia geography | NFR-ARC-02, catalogue |
| SharePoint Online | Australia | NFR-ARC-02, catalogue |
| Outlook, Teams, OneNote, Excel, audit, Entra ID, Power BI capacity | **To confirm** — the catalogue holds `<confirm tenant location; must be Australia>` | Catalogue placeholders |
| Copilot Studio and its models | **Not recorded**; CON-11 refuses sandbox and live until recorded Australia | NFR-AI-01, F-019 FR-015 |
| Security monitoring, privileged access tools | **Client to confirm** | Catalogue |
| Mocks, mock hub | Developer machine or CI; UST Australian region for the mock hub; never at a client | NFR-INT-10, F-011 |
| Synthetic pack generator with an office-holder list | The data designer's own Australian machine only | DEC-05 (F-048) |

Rules (**Source**): no data store, index, cache or log owned by the hub outside the client's environment (NFR-ARC-01); Azure policy enforces Australian regions (NFR-ARC-02); any service or model outside Australia that touches hub data is banned (radar); four environments, production data never copied to Development, masked copies in Test and UAT (NFR-ARC-04); a person deploys, an agent never does.

---

## 12. What never connects

**Source:** catalogue `never_integrate`, IA-06, REG-009, REG-010, data-classification `prohibited`, FS-AIG-05.

```mermaid
flowchart LR
  classDef never fill:#fde0e0,stroke:#c62828,color:#7a0000
  HUB["SRIH hub<br/>(any connector, any mode, any route)"]
  OT["Operational technology<br/>network control, protection,<br/>outage, SCADA"]:::never
  EM["Energy-market systems"]:::never
  CU["Customer, billing, metering<br/>or life-support systems"]:::never
  EXT["Any address outside the client,<br/>sent automatically"]:::never
  HUB -.-x OT
  HUB -.-x EM
  HUB -.-x CU
  HUB -.-x EXT
```

- These are prohibitions, not gaps: no catalogue entry, connector, mock or test target will be added for them.
- The **ring-fence probe** mock plays a retail-side system that tries to reach the hub; the test passes only when it is refused (SIM §3 diagram, F-043).
- Customer, premises, metering, health or life-support data, and government or financial identifiers, are the `prohibited` data class and must never enter the hub, including in synthetic data.
- Nothing is sent outside the client automatically — not by AI, a scheduled job or a connector (FS-AIG-05, SIM IT-127).

---

## 13. Component-to-capability table

Status as at the snapshot. "Built" = merged into the base branch, simulated mode only, nothing deployed. Capabilities are the FS sections of §2.

| Component | Path | Capabilities it serves | Feature(s) | Status |
|---|---|---|---|---|
| Web app shell: header, navigation for nine roles, simulated-data marker, command palette, Teams host mode | `apps/web/src/features/shell` | All screens; Teams tab (FS-CAP-08 platform part) | F-010 | Built |
| Sign-in (MSAL, auth code + PKCE, session storage; the only MSAL import) | `apps/web/src/features/sign-in`, `apps/web/src/shared/direct/msal-client.ts` | Access model (FS-ACC-01) | F-004 | Built |
| Record screens framework: list, search, record page, forms, proving pages | `apps/web/src/shared/records`, `features/framework-proving` | Every record capability | F-013 | Built |
| Register screens: stakeholder list, person and organisation pages and forms, tree | `apps/web/src/features/register` | Register (6.1) | F-014 | Built |
| Ask pane | `apps/web/src/features/ask` | Ask (6.13) | F-028 | Built |
| Design system: tokens, light, dark and contrast themes, primitives, trust strip, style guide | `packages/design-tokens`, `apps/web/src/shared/components`, `features/style-guide` | All screens (FS §9) | F-050 | Built |
| Work-item and feed families, Ctrl-K command bar | `apps/web` (branch `sdd/F-051`) | Work items (6.6–6.8), feed (6.20) | F-051 | In progress |
| Interaction history and shared timeline | `apps/web`, `services/bff` (branch `sdd/F-016`) | Interaction history (6.3) | F-016 | In progress |
| Risk register screens and doors | branch `sdd/F-023` | Risks (6.8) | F-023 | In progress (early) |
| Administration screens | branch `sdd/F-034` | Administration (6.19), AI controls (6.15) | F-034 | In progress (early) |
| Navigation catalogue (15 items; unregistered items show "not ready yet") | `packages/navigation-catalogue` | All | F-010 | Built |
| BFF core: server, request pipeline, token check, health | `services/bff/src/server.ts`, `auth/`, `api/` | All | F-004, F-010, F-013 | Built |
| Access layer and the one access decision | `services/bff/src/access`, `packages/access-model` | Access model (FS §4) on every surface | F-006 | Built |
| Directory pick-up and per-request membership check (runs in the BFF) | `services/bff/src/directory-access` | Joiners, movers, leavers (FS-ACC-09); support access (FS-ACC-10) | F-009 | Built |
| Register and records doors | `services/bff/src/api/register-*-doors.ts`, `record-doors.ts` | Register (6.1), record screens | F-013, F-014 | Built |
| Assistant module and AI controls | `services/bff/src/assistant`, AI routes | Ask (6.13), AI controls (6.15); later briefings (6.14) | F-019, F-028 | Built |
| Elevation routes, access report | `services/bff/src/api/elevation-routes.ts`, `packages/security-domain` | Privileged access (FS-ACC-10), "who saw what" (FS-ACC-08) | F-008 | Built |
| Documents gateway (no route yet) | `services/bff/src/documents` | Documents (6.9), FS-ACC-07 | F-007; routes F-024 | Built; routes planned |
| Outlook mail and calendar gateways (no route yet) | `services/bff/src/outlook` | Capture (6.4) | F-017; routes F-018 | Built; routes planned |
| Background service: scheduler, job control, synthetic flow job | `services/background` | Platform; later calendar match, reminders, digest, feeds, loads | F-012 | Built |
| Background jobs: forward audit events, dispatch security events, reconcile elevations | `services/background/src/jobs` | Access logging (FS-ACC-08), security monitoring (NFR-SEC-L02), FS-ACC-10 | F-008 | Built |
| Canonical record model (25 tables) | `packages/canonical-model` | Data model (FS §5) | F-005, F-006 | Built |
| Connector framework: modes, retry, circuit breaker, rate limiter, data-class filter, errors, secret store | `connectors/shared` | All integrations | F-002 | Built |
| CON-01, 02, 03, 05, 08, 09, 11, 12, 13, 14 | `connectors/*` | See §8.2 | F-004 to F-019 | Built |
| CON-04, 06, 07, 10 | — | Notifications (6.17), migration (6.18), dashboards (6.12) | F-032, F-033, F-027 | Planned |
| CON-15 to CON-26 | — | Release 2 functions brought forward; integration console | F-029, F-037 to F-042, used by F-044 to F-047 | Planned |
| Mocks for the 10 built connectors, mock framework, scenario engine, ring-fence probe, direct-call proxy | `mocks/*` | Simulation (NFR-INT-09) | F-002, F-004 to F-019, F-043 | Built |
| Synthetic data pack, answer key, name screening, reconciliation | `data/synthetic` | Test data for every capability | F-003, F-048 | Built |
| Assistant configuration (reviewed agent settings; no code loads it) | `assistant/hub-assistant.configuration.yaml` | Ask (6.13), NFR-AI-10 | F-028 | Built |
| Hosting as code: entry point, Container Apps, key vault, registry, log store, budgets, mock hub; UST internal profile (`australiaeast`, recovery `australiasoutheast`) | `infra/`, `contracts/environment-profile` | Deployment, residency (NFR-ARC-02) | F-011 | Templates built; profile proposed; nothing deployed |
| Dataverse tables and security roles in a real environment | `infra/dataverse/proposed/` | System of record | DEC-F005-02 | Proposed; set up by a person |
| Assistant interface for other assistants (CON-18) | — | Ask in Microsoft 365 Copilot (FS-ASK-05) | F-029 | Planned |
| Integration console | — | BI-21 | F-047 | Planned |

---

## 14. Open items, assumptions and proposals

### 14.1 Open items found while writing this view

| # | Item | Who decides |
|---|---|---|
| O-1 | Processing location of Copilot Studio (SYS-009) and of the Microsoft 365 services marked `<confirm tenant location>` in the catalogue is not recorded. CON-11 refuses sandbox and live until SYS-009 is recorded Australia | Architect with the client (NFR-AI-01, NFR-ARC-02) |
| O-2 | Most Graph scopes are still `proposed` (`User.Read`, `Mail.Read`, `Calendars.Read`, `Sites.Selected`); the approved application scopes are for the UST internal pilot only, and `Directory.Read.All` is to be replaced before any client deployment | Security lead |
| O-3 | `connectors/README.md` and `mocks/README.md` still list CON-12 and its mock as "Held, not built", but the code is present and F-008 is merged with all tasks ticked. This view shows them as built. The two README files need a one-line correction | F-008 code owner |
| O-4 | No direct call from the web app is listed (SIM-DIR-01, Q13). The only network call outside the BFF is MSAL sign-in. Any future direct call needs the four NFR-INT-06 conditions and a register entry | Architect, at each feature's plan |
| O-5 | The method for placing the Copilot Studio agent in Microsoft 365 Copilot as the signed-in user, and the protocol for CON-18, are not yet decided (FS-ASK-05 confirm note) | F-029 plan, G3 |
| O-6 | The capture option for Outlook (add-in, or a "Save to Hub" category) is still to confirm (FS-CAP-01) | Product owner, F-018 |
| O-7 | Security monitoring and privileged access products and their residency are for the client to confirm (SIM Q6) | Client |
| O-8 | Two BFF route prefixes (`/api/v1/` and `/bff/v1/`) | Tech lead, at the next contract version |

### 14.2 Assumptions

- **ASSUMPTION:** a feature branch with commits ahead of the base means the feature is in progress (F-016, F-023, F-034, F-051). The build coordinator's own state was not read.
- **ASSUMPTION:** the UST simulation tenant named in the catalogue's `sandbox` column is the same tenant SIM §4 describes; this document calls it "the UST simulation tenant" to keep names generic.
- **ASSUMPTION:** CON-12 is built, based on the code present and the F-008 roadmap line, despite the README text (O-3).

### 14.3 Proposals

- **PROPOSAL:** keep this document as the one-page system view and fold each merged feature into it at replanning, next to the per-feature sections in `architecture.md` (architecture-artefacts skill, step 8).
- **PROPOSAL:** F-030 (briefing pack) reuses the F-019 assistant path unchanged (§6.2).
- **PROPOSAL:** if F-029 chooses MCP for the assistant interface, treat it as a new public interface with an ADR and a G3 change request (§6.3).
- **PROPOSAL:** align the BFF route prefixes at the next contract version (O-8).

---

## Sources used

Hashes are the first 12 characters of SHA-256 at the snapshot. The five baseline hashes match `BASELINE-MANIFEST.md`.

| Path | Version | Hash |
|---|---|---|
| `governance/baseline/BASELINE-MANIFEST.md` | as committed | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `docs/architecture/architecture.md` | at `0978795` | `771d4b5c764b` |
| `features.yml` | at `0978795` | `11669a7267aa` |
| `docs/roadmap.md` | at `0978795` | `16748d34976d` |
| Code: `apps/`, `services/`, `connectors/`, `mocks/`, `packages/`, `contracts/`, `assistant/`, `infra/`, `data/`, `scripts/local-system/` | at `0978795` | read-only survey; not hashed |

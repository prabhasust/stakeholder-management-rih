# Stakeholder Relationship Intelligence Hub — Functional Specification

**Version:** 1.5 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** Draft. Applies change proposal CP-01 (custom front end), the two integration paths and the wider set of backends (D14, D15), a real connector and a mock service for every backend (D16, D17), and the alignment review of 30 November 2026 (D18 to D20). Not yet approved; needs Evoenergy's approval (NFR-ARC-03, NFR-INT-02).

---

## 1. About this document

### 1.1 Purpose

This document says what the hub must do, in enough detail to build, test and deploy it. The companion document, *SRIH Non-Functional Specification v1.5*, says how well it must do it.

### 1.2 Sources

| Source | Version | Used for |
|---|---|---|
| Evoenergy RIH Feature Set | v0.9 | Business intent, features, releases |
| UST SRIH Founding Principles | v0.9 | Product rules (client-neutral) |
| SRIH Conceptual Architecture | v0.9 | Layers and platform |
| Evoenergy Statement of Requirements | v0.2 | BR, FR and NFR identifiers for traceability |
| actewagl.com.au home page | Read 27 Nov 2026 | Front-end guiding theme (section 9) |

### 1.3 Decisions this specification builds on

| # | Decision |
|---|---|
| D1 | MVP is everything Feature Set v0.9 marks MVP |
| D2 | A stakeholder's role is held on the link only, never on the stakeholder |
| D3 | Three licence tiers follow the releases: Foundation and MVP, Release 2, Release 3 |
| D4 | UST runs the hub as a managed service in Evoenergy's Microsoft environment |
| D5 | Calendar matching reads each user's own calendar, opt-in |
| D6 | Sentiment is in MVP; the privacy review must pass before pilot go-live |
| D7 | MVP AI is Copilot Studio on Dataverse and SharePoint; no separate AI index |
| D8 | ACT Government is the only stakeholder group live at MVP |
| D9 | Product principles are client-neutral; Evoenergy specifics are settings |
| D10 | The main screens are a custom React and TypeScript web app, opened in the browser and as a Teams tab. It replaces the model-driven Power App and custom pages |
| D11 | Custom components (the web app, a backend-for-frontend and connectors) run in an Azure subscription that belongs to Evoenergy's own Entra ID tenant, in an Australian region. Together with Microsoft 365 this is "Evoenergy's Microsoft environment" |
| D12 | Dataverse and SharePoint remain the only system of record. Custom components hold no copy of business records. Every read and write is made as the signed-in user wherever a user is present, so Dataverse and SharePoint apply the access rules; work with no user present uses a listed service identity (D19). An approved export to a system the client owns, such as its data warehouse, is allowed under NFR-INT-08 and is not a system of record |
| D13 | Custom code is built by a human developer working with a coding agent, and is written so that the developer can read and explain every line |
| D14 | The web app reaches a backend in one of two ways: a direct call to a Microsoft service, or through the backend-for-frontend and a connector. NFR-INT-06 says when a direct call is allowed |
| D15 | Backends are a mix of Microsoft 365 services, cloud services and custom services. Connectors for SaaS products, a data warehouse, databases, reporting tools and Dynamics 365 are built and proven in the simulation ahead of need; a live connection to any of them waits for approval (NFR-INT-02) |
| D16 | A real connector is built for every backend service: Entra ID, Outlook mail and calendar, Teams, SharePoint, OneNote, Excel, Dataverse, Dynamics 365, Power Automate, Power BI, Power Apps, Power Pages, Copilot Studio, Microsoft 365 Copilot and local agents (which call the hub; the hub does not call a local agent **[Confirm]**), Microsoft 365 audit and labels, Azure integration services, the client's security tools, public sources, the approved enterprise system, SaaS products, a data warehouse, databases and reporting tools. The list is the connector inventory in the Integration Simulation Specification, section 3.2 |
| D17 | A mock service is built for every one of those backends, for MVP and pilot development and integration testing. Real Microsoft services in the UST tenant are still used to confirm platform behaviour and to run the showcase |
| D18 | Work that runs with no user waiting (calendar matching after a meeting, reminders, the weekly digest, feeds, loads) runs in a custom background service that uses the connectors, so the same code runs against mocks, the sandbox and the client's systems. A Power Automate flow is used only where one already exists or Evoenergy prefers it, and is reached through the Power Automate connector (CON-09) **[Proposed; confirm]** |
| D19 | A connector acts as the signed-in user wherever a user is present. Work with no user present (directory sync, folder set-up, scheduled notifications to hub users, loads, feeds, audit and security events) uses a service identity with the least permission, listed with its reason in the connector inventory |
| D20 | The hub sends nothing to a person or organisation outside the client on its own. Notifications go to hub users only. A message to an outside person needs a named user to send it. A connector passes data to another system only where that system is approved to receive it (NFR-INT-02, NFR-INT-08) |

### 1.4 Conventions

- **Requirement IDs** take the form `FS-<module>-<nn>`.
- **Rel** is the release: **F** Foundation, **MVP**, **R2**, **R3**.
- **Trace** points to the SoR requirement (BR or FR) or Feature Set section (FSet).
- **"Shall"** is mandatory. **"Should"** is expected unless the design workshop agrees otherwise.
- **Core / Setting** marks whether a requirement is product behaviour (Core) or an Evoenergy value held in configuration (Setting). Only settings may differ between clients.
- Items marked **[Confirm]** need a decision or a check against current Microsoft documentation before build.

### 1.5 Scope

**In scope at MVP:** access control and ring-fencing; stakeholder register; organisation structure; role lens; interaction history; Outlook and Teams capture; AI capture; commitments; documents; issues and positions; message library and basic approval; basic risk; priority, status and heat map; accountability view; dashboards and role-based reporting; plain-English questions; briefing pack; AI controls; Copilot assistant (ask); basic data quality; weekly digest; migration and import; knowledge capture sessions.

**Out of scope (all releases unless re-approved):** customer CRM replacement; regulatory case management; media management; external self-service portals; mass public communications; land management; sales pipelines; participatory budgeting.

**Connectors and mock services:** building a connector to a backend does not bring that backend's function into scope. A connector that reads from an existing Power Pages site, for example, does not make external portals part of the hub, and a Dynamics 365 connector that reads accounts and contacts does not make the hub a customer CRM. **[Confirm, O20]**

---

## 2. Users and roles

### 2.1 Personas

| Persona | Who | Main jobs |
|---|---|---|
| Engager | About 20 staff who deal with government | Log interactions, confirm captures, keep commitments |
| Relationship owner | Engager accountable for a stakeholder | Keep status, plans and records current |
| Strategy and Engagement lead | Alison's team | See everything in scope, brief executives, govern messaging |
| Approver | Named position approvers | Approve positions and messages |
| Data steward | Named per record set | Review, merge, fix, recertify |
| Executive | CEO, SLT | Read dashboards and briefings, ask questions |
| Board report reader | Board members | Receive exported packs **[Confirm: log in or receive packs]** |
| Hub administrator | Business-side admin | Manage taxonomies, roles list, thresholds, AI field modes |
| Compliance reviewer | Risk, legal, compliance | Read audit and ring-fencing reports |
| UST support administrator | UST managed-service staff | Operate, deploy, fix. No standing access to business records |

### 2.2 Security roles

Each persona maps to one Dataverse security role and one Entra ID group. A user may hold several.

| Security role | Create | Read | Update | Approve | Export | Delete | Notes |
|---|---|---|---|---|---|---|---|
| SRIH Engager | Own | Scope | Own and shared | No | Own views | No | |
| SRIH Relationship Owner | Scope | Scope | Owned stakeholders | No | Yes | No | |
| SRIH S&E Lead | Scope | All in scope | All in scope | No | Yes | Soft delete | |
| SRIH Approver | No | Scope | Positions in review | Yes | Yes | No | Cannot approve own draft |
| SRIH Data Steward | Scope | Scope | Scope | No | Yes | Archive (merge in Release 2) | |
| SRIH Executive | No | Scope | No | No | Yes | No | Read-only |
| SRIH Hub Administrator | Config | Config | Config | No | Config | Config | No access to restricted records by default |
| SRIH Compliance Reviewer | No | Audit, access reports | No | No | Yes | No | |
| SRIH Support Admin (UST) | No | Technical only | Technical only | No | No | No | Just-in-time, logged |

"Scope" means the user's ring-fence scope and sensitivity clearance (section 4).

---

## 3. Solution overview

| Layer | Component | Role |
|---|---|---|
| Experience | React and TypeScript web app, opened in the browser and as a Teams tab | All screens in section 9.4 |
| Experience | Outlook capture (add-in, or a "Save to Hub" category picked up by the mail connector) **[Confirm option, FS-CAP-01]** | Save email or meeting |
| Experience | Power BI reports embedded in the web app and Teams | Dashboards |
| Experience | Copilot Studio agent in the web app's Ask pane, in Teams and in Microsoft 365 Copilot | Ask and brief |
| Service | Backend-for-frontend on Azure | The service the web app calls for hub data; acts as the signed-in user; holds no business records |
| Service | Direct calls from the web app | To a Microsoft service, with the user's own permission, only where NFR-INT-06 allows |
| Service | Background service on Azure | Scheduled and event-driven work: calendar matching, reminders, digest, feeds, loads (D18) |
| Service | Connectors on Azure | One per backend service (connector inventory, Integration Simulation Specification 3.2), behind one interface; simulated, sandbox or live by setting |
| Simulation | Mock services (never deployed to the client) | Stand in for every backend during development and integration testing |
| Intelligence | Copilot Studio with generative answers over Dataverse and SharePoint | Suggest, summarise, answer |
| Context | Dataverse security, SharePoint permissions, sensitivity | One access model |
| Record | Dataverse (records) and SharePoint Online (documents) | System of record |
| Capture | The mail, calendar and Teams connectors (Microsoft Graph) and the background service; Power Automate where a flow is preferred (D18); dataflows for migration | Email, calendar, migration |
| Identity | Entra ID | Sign-in, groups, MFA |
| Security | Evoenergy's security monitoring tool | Logs and alerts |

All components deployed at the client run inside Evoenergy's Microsoft environment (the Microsoft 365 tenant and an Azure subscription in the same Entra ID tenant) in Australian regions.

---

## 4. Access model (Foundation)

The same rules apply to screens, documents, reports and AI.

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-ACC-01 | The hub shall control access **by role** using the security roles in 2.2. | A user without a role cannot open the app. The web app shows only the menu items the user's roles allow, and the service refuses any request the role does not allow. | F | BR-33, NFR-26 |
| FS-ACC-02 | The hub shall control access **by action**: view, create, edit, approve, export, delete are granted separately. | A user with read but not export cannot export to Excel, Word or PDF. | F | NFR-SEC-06 |
| FS-ACC-03 | The hub shall control access **by scope**. Each record belongs to one ring-fence scope (a Dataverse business unit). Users see only scopes they belong to. A user may belong to more than one scope through team membership (for example S&E leads and executives). **[Confirm business unit and team design]** | Test users in two ring-fenced scopes cannot see each other's records in lists, search, reports or AI answers. | F | FSet 5 |
| FS-ACC-04 | The hub shall control access **by sensitivity**. Each record carries a sensitivity level (Setting; default: General, Sensitive, Ministerial – restricted). Each scope has one owning team per sensitivity level; the platform record owner is always that team, and only cleared users are members. The named person accountable for a record is held separately (FS-DM-08). | A user without clearance cannot find a restricted record by any route, including a direct link. | F | SoR 6.1 |
| FS-ACC-05 | The hub shall hide sensitive **fields** using column security (default fields: notes, sentiment, stakeholder views, relationship comment). | A user without the column profile sees the field masked on every screen, export and report. The masked value never reaches the browser. **[Confirm that column security is applied to data read through the Dataverse Web API as the signed-in user.]** | F | FSet 5 |
| FS-ACC-06 | The hub shall control access **by context** for AI: the assistant answers only from records and documents the signed-in user may open, and shows its sources. | Permission test pack passes: for 50 scripted questions across 4 user types, no answer cites or reveals a record the user cannot open. | F | NFR-24 |
| FS-ACC-07 | Documents in SharePoint shall carry the same scope and sensitivity as their parent record. Permissions are set on one library or folder per scope and sensitivity level, never on single files. | Changing a record's sensitivity moves its documents to the matching folder and updates the label within 15 minutes. | F | FSet 5 |
| FS-ACC-08 | Every read of a restricted record, every export, and every change shall be logged in the hub with user, time and record. Reads of other records shall be logged through Microsoft 365 audit so that every access is logged. **[Confirm platform read-audit coverage]** | Compliance reviewer can produce a "who saw what" report for any record. | F | NFR-16 |
| FS-ACC-09 | Joiners, movers and leavers shall update access automatically from Entra ID group membership. | Removing a user from the group removes hub access within one hour. | F | NFR-SEC-09 |
| FS-ACC-10 | UST support administrators shall have no standing access to business records. Access is requested, time-limited, approved by Evoenergy and logged. | Access report shows every elevation with approver and duration. | F | D4, NFR-SEC-40 |
| FS-ACC-11 | Ring-fencing rules (which teams sit in which scope, and which fields are restricted) shall be held as settings supplied by Evoenergy compliance. | Rules can be changed by the hub administrator without a code release. | F | Setting **[Confirm rules]** |

---

## 5. Data model

### 5.1 Building blocks

- **Categories:** stakeholder groups.
- **Entities:** organisations and people, including Evoenergy's own people.
- **Objects (artefacts):** interactions, issues, positions, commitments, risks, documents.
- **Links:** connect a person to an artefact and carry the role played at the time.

A stakeholder record has **no role field**. Roles shown on a stakeholder record are calculated from its links (D2).

### 5.2 Tables

Custom tables use the publisher prefix `srih_`. People and organisations use the standard Contact and Account tables, the common Dataverse shape for people and organisations.

| Table | Purpose | Key fields |
|---|---|---|
| Stakeholder Group `srih_stakeholdergroup` | Category | Name, description, parent group, live from release, active |
| Organisation (Account) | Department, agency, branch, company | Name, group, parent organisation, organisation type, status, steward, next review date, scope, sensitivity |
| Person (Contact) | Individual, external or internal | Full name, organisation, position title, branch, work email, work phone, person type (External, Internal), status (Active, Moved, Left), steward, next review date, scope, sensitivity, source, verified |
| Role `srih_role` | Configurable role list | Name, side (Stakeholder, Client), description, active, order |
| Interaction `srih_interaction` | Meeting, email, call, briefing, workshop, informal talk | Subject, type, date and time, summary, notes, decisions, outcomes, stakeholder views, sentiment, topics, source type, source link, status (Draft, Confirmed), scope, sensitivity |
| Link `srih_link` | Person-to-artefact connection | Person, artefact (interaction, issue, position, commitment, risk or document), link type, role, role source (User, AI confirmed), link date |
| Issue `srih_issue` | Issue, opportunity, sensitivity, emerging topic | Title, type, category, description, state of play, status, owner, scope, sensitivity |
| Position `srih_position` | Approved message, statement, template, Q&A | Title, type, issue, current approved version, status, owner, approver, next review date |
| Position Version `srih_positionversion` | Version history | Position, version number, body, status, submitted by and on, approved by and on, locked |
| Commitment `srih_commitment` | Promise made | Title, description, made by (Client, Stakeholder), owner, consulted, informed, due date, status, source interaction, closure note |
| Risk `srih_risk` | Stakeholder risk | Title, category, description, likelihood (1–5), consequence (1–5), rating (calculated), owner, actions, status, escalation flag, escalated to, escalated on |
| Document `srih_document` | Pointer to a SharePoint file | Title, URL, drive item ID, document type, sensitivity label, document date |
| Relationship Assignment `srih_relationshipassignment` | Who owns a relationship | Stakeholder (person or organisation), internal user, assignment type (Primary owner, Secondary, Steward), start, end |
| Assessment `srih_assessment` | Status and priority, with history | Stakeholder, status rating, sentiment, power, proximity, interest, urgency (each 1–5), priority score (calculated), comment, assessed by, assessed on |
| Capture Item `srih_captureitem` | Staging before a person confirms | Source type, source reference, proposed matches, proposed summary and fields, status (New, Confirmed, Dismissed), user |
| Briefing Pack `srih_briefingpack` | Generated brief | Subject, time frame, role filter, body, status (AI draft, Reviewed), generated by and on, export link |
| Briefing Source `srih_briefingsource` | Sources behind a brief | Briefing pack, source record, quoted line reference |
| AI Suggestion `srih_aisuggestion` | Log of every AI proposal | Target record, field, suggested value, sources, action (Accepted, Edited, Rejected), user, time |
| Knowledge Session `srih_knowledgesession` | Knowledge capture session | Participant, facilitator, date, transcript link, records proposed, records confirmed |
| Migration Batch and Row `srih_migrationbatch`, `srih_migrationrow` | Import staging | Source, status, row data, match result, verified |
| Topic, Category `srih_topic`, `srih_category` | Taxonomies | Name, parent, active |
| Setting `srih_setting` | Thresholds and periods | Key, value, description |
| AI Field Mode `srih_aifieldmode` | AI control per field | Table, column, mode (Off, Suggest, Auto), approved by, approved on |

Release 2 adds: Submission, Engagement Plan, Request, Theme, Policy Item, Digest Preference.

### 5.3 Link rules

| ID | Rule | Rel |
|---|---|---|
| FS-DM-01 | Every link shall carry exactly one role. The role's side must match the person's type: Stakeholder side for external people, Client side for internal people. | MVP |
| FS-DM-02 | A confirmed interaction shall have at least one internal person link, and at least one external person link unless its interaction type is set as "internal only" (for example an internal briefing about a stakeholder). | MVP |
| FS-DM-03 | One interaction may hold several links with different roles, so one meeting can cover several roles. | MVP |
| FS-DM-04 | Role is set per person on each interaction, issue, commitment, risk, document and position. | MVP |
| FS-DM-05 | An artefact "has role X" when any of its links has role X. Role filters use this rule. | MVP |
| FS-DM-06 | New stakeholder groups, roles and artefact types shall be added by setting or by adding a table to the link's artefact list, without redesign. | MVP |
| FS-DM-08 | Every artefact and stakeholder shall have a **Responsible person** field, separate from the platform record owner. "Owner" in this document means the responsible person. Rights described as "own" apply to records where the user is the responsible person. | MVP |
| FS-DM-09 | Each internal person shall be paired one-to-one with their hub user account. Links use the person; responsible person, assignments and approvals use the user. The directory sync keeps the pair in step. | MVP |
| FS-DM-07 | The hub shall not hold government or financial identifiers for individuals (for example licence, passport or card numbers), health records, or personal contact details. Only work contact details are held. | MVP |

### 5.4 Default settings for Evoenergy

| Setting | Default value |
|---|---|
| Stakeholder roles | Owner, Policy setter, Regulator, Customer / developer |
| Client roles | **[Confirm with Evoenergy]** |
| Stakeholder group live at MVP | ACT Government |
| Status rating scale | Strong, Steady, Cooling, At risk |
| Sentiment scale | Positive, Neutral, Negative |
| Sensitivity levels | General, Sensitive, Ministerial – restricted |
| Review period: person and organisation | 6 months |
| Review period: position | 3 months |
| Stale relationship threshold | No confirmed interaction in 60 days |
| Commitment reminder | 7 days before, 1 day before, on the day, then weekly while overdue |

---

## 6. Functional requirements — MVP

### 6.1 Stakeholder register and organisation structure

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-REG-01 | Users shall create, view, update, archive and search person and organisation records. | All five actions work for an authorised user; archive hides from default views but keeps history. | MVP | FR-01 |
| FS-REG-02 | The hub shall keep one record per person and per organisation, and warn on likely duplicates when saving (same email, or same name and organisation). | Saving a duplicate email shows a warning with a link to the existing record. | MVP | FR-02 |
| FS-REG-03 | A person record shall hold name, organisation, position title, branch, work contact details and relationship owners. | Fields present and searchable. No role field exists. | MVP | FR-05, D2 |
| FS-REG-04 | A person record shall show "Roles seen", calculated from the person's links, with a count and last date per role. | Adding a link with a new role updates the display without editing the person. | MVP | D2 |
| FS-REG-05 | Evoenergy's own people shall be held as people of type Internal, created from Entra ID. | Internal people cannot be created by hand; they sync from the directory. | MVP | FSet 6 |
| FS-REG-06 | Users shall assign one primary owner and any number of secondary owners to a stakeholder. | Exactly one primary owner at a time; history kept. | MVP | FR-06, FR-58 |
| FS-REG-07 | Organisations shall form a hierarchy (for example directorate, branch, team) of any depth, shown as a tree. | Tree view opens from any organisation; moving a branch keeps its people. | MVP | FR-56 |
| FS-REG-08 | Administrators shall add, change and retire stakeholder groups, roles and classifications without code. | A new role added in settings is available on links immediately. | MVP | FR-03, FR-04 |
| FS-REG-09 | Each stakeholder record shall show a single page: details, owners, roles seen, timeline, open commitments, issues, risks, documents, latest assessment. | Page loads as one record view with tabs or sections. | MVP | BR-06 |
| FS-REG-10 | Records migrated without checking shall carry an "Unverified" flag until a steward confirms them. | Unverified records show a badge and are excluded from AI answers by default **[Confirm]**. | MVP | FSet 8 |

### 6.2 Role lens

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-ROL-01 | Every view of interactions, issues, commitments, risks, documents and positions shall be filterable by stakeholder role and by client role. | Selecting "Regulator" shows only artefacts with a Regulator link. | MVP | FR-66, BR-32 |
| FS-ROL-02 | When a link is created, the hub shall require a role before the parent can be confirmed. | An interaction cannot move from Draft to Confirmed with a role missing. | MVP | D2 |
| FS-ROL-03 | AI shall suggest a role for each person on a captured interaction; the user confirms or changes it. | Suggested roles appear pre-filled and marked "AI suggested" until confirmed. | MVP | FSet 11 |
| FS-ROL-04 | The role lens is a filter, not a wall. It does not restrict access; ring-fencing and sensitivity do. | A user may clear the role filter and see all artefacts they are allowed to open. | MVP | — |

### 6.3 Interaction history

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-INT-01 | Users shall record interactions of type meeting, email, call, briefing, workshop and informal talk. Types are configurable. | All types selectable; a new type can be added in settings. | MVP | FR-15, FR-16 |
| FS-INT-02 | An interaction shall hold notes, decisions, outcomes and stakeholder views as separate fields. | Fields present; each can be reported on. | MVP | FR-17, FR-19 |
| FS-INT-03 | Users shall raise commitments, issues and risks from inside an interaction; each is linked back to it. | New commitment opens pre-linked to the interaction and its people. | MVP | FR-18 |
| FS-INT-04 | Each stakeholder and organisation shall show one timeline of all interactions, newest first, with filters for date, type, role, topic and person. | Timeline for an organisation includes interactions of its child branches. | MVP | FR-20, FR-21 |
| FS-INT-05 | An interaction shall keep a link to its source (email, calendar event, document) so it can be checked. | Clicking the source opens the original for users who may see it. | MVP | NFR-23 |
| FS-INT-06 | An interaction is Draft until its owner confirms it. Drafts are visible only to their owner and are excluded from reports and AI. | A draft does not appear in another user's timeline or in an AI answer. | MVP | FSet 7 |

### 6.4 Capture

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-CAP-01 | From Outlook, a user shall save an email or meeting to the hub in one click. | From a selected email, one action creates a capture item. **[Confirm option: (a) Outlook add-in, (b) "Save to Hub" category picked up by the mail connector]** | MVP | FR-50, FR-51 |
| FS-CAP-02 | Calendar matching shall be opt-in per user and shall read only that user's own calendar. | A user who has not opted in has no events read. Opt-in and opt-out are logged. | MVP | D5 |
| FS-CAP-03 | For an opted-in user, the hub shall find meetings whose attendees match known stakeholders by work email and offer them in the capture inbox. | A meeting with a known contact appears in the user's capture inbox within 30 minutes of the meeting ending. **[Confirm: runs on each user's own connection, with no tenant-wide mailbox permission]** | MVP | FR-52 |
| FS-CAP-04 | Nothing shall be saved from a calendar or mailbox without the user confirming it. | Dismissed items are not stored beyond the capture item's status and reference. | MVP | D5, FSet 7 |
| FS-CAP-05 | Private and confidential-marked calendar events shall never be offered. | An event marked Private does not appear. | MVP | Privacy |
| FS-CAP-06 | The capture inbox shall show each item with proposed people, organisation, roles, summary, sentiment, topics and deadlines, each editable. | User can accept all, edit, or dismiss. Accept creates a confirmed interaction and links. | MVP | FSet 7 |
| FS-CAP-07 | A user shall be able to paste or type notes and have AI propose a structured interaction. | Pasted notes of 500 words return a proposal the user can confirm. | MVP | FR-45 |
| FS-CAP-08 | The hub shall be available as a Teams app, by adding the web app as a Teams tab with single sign-on, on desktop and mobile, with quick "Log an interaction". | App pins in Teams; quick log works on a phone. | MVP | BR-26, NFR-10 |
| FS-CAP-09 | An attachment saved with an email shall be stored in SharePoint and linked as a document. | Attachment appears under the interaction's documents with the same sensitivity. | MVP | FR-22, FR-23 |
| FS-CAP-10 | The hub shall record a capture rate per user and overall: confirmed interactions divided by matched meetings. | Rate shown on the data quality dashboard. | MVP | Success measure |

### 6.5 AI capture (inbound)

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-AIC-01 | For each capture item, AI shall propose summary, sentiment, topics, people, organisations, roles and any deadlines. | Proposal present for email, meeting and pasted note sources. | MVP | FR-44, FR-45 |
| FS-AIC-02 | Every AI-proposed value shall be marked "AI suggested" until a person accepts or edits it. | Marker visible on the form and stored in the AI Suggestion log. | MVP | NFR-23 |
| FS-AIC-03 | Each proposal and its outcome (accepted, edited, rejected) shall be logged. | Log row exists for every proposed field. | MVP | FSet 7 |
| FS-AIC-04 | A proposed deadline shall be offered as a draft commitment for the user to accept. | Accepting creates a commitment linked to the interaction. | MVP | FR-18 |
| FS-AIC-05 | AI sentiment shall not be switched on in production until the privacy review has passed. | A go-live checklist item, signed by Evoenergy privacy, gates the setting. | MVP | D6 |

### 6.6 Commitments and obligations

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-COM-01 | Users shall create commitments with owner, due date, status and who made it (Client or Stakeholder). | All fields required except closure note. | MVP | FR-24, BR-11 |
| FS-COM-02 | A commitment shall record who is responsible, consulted and informed. | Consulted and informed users receive the notifications set in 6.16. | MVP | FSet 6 |
| FS-COM-03 | The hub shall send reminders before the due date and flag overdue commitments. | Reminders follow the schedule in 5.4; overdue items show red in all views. | MVP | FR-25 |
| FS-COM-04 | Closing a commitment shall require a closure note. | Status cannot change to Done without a note. | MVP | — |
| FS-COM-05 | Commitments shall be viewable as a list and as a card board by status. | Drag between columns updates status for users with edit rights. | MVP | FSet 6 |

### 6.7 Issues, positions and message library

**Basic approval at MVP** means a message library, one approver, and locked approved versions. Multi-step routing and request intake follow in Release 2.

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-POS-01 | Users shall record issues of type issue, opportunity, sensitivity and emerging topic, with a state-of-play summary. | Types selectable; state of play shown on linked stakeholders. | MVP | FR-13, FR-28 |
| FS-POS-02 | Issues shall link to stakeholders, interactions and positions. | Issue page lists all three. | MVP | FR-14, FR-29 |
| FS-POS-03 | The hub shall hold a library of positions: position statements, key messages, templates and question-handling notes. | Library searchable and filterable by issue, role and type. | MVP | FR-26, BR-12 |
| FS-POS-04 | A position shall move Draft → In review → Approved → Retired. One named approver approves. | Only the approver can approve; the author cannot approve their own draft. | MVP | FR-30, FR-31 |
| FS-POS-05 | Each approval shall create a numbered version. Approved versions are locked and cannot be edited by anyone. | Editing an approved position creates a new draft version. | MVP | FR-27, NFR-18 |
| FS-POS-06 | Only the current approved version shall be used in briefs and AI answers. | A briefing never quotes a draft or retired version. | MVP | — |
| FS-POS-07 | A position shall carry a review date; overdue reviews are flagged to the owner and steward. | Flag appears on the data quality view. | MVP | FR-63 |
| FS-POS-08 | Positions shall be linked to people through the link table with roles, like other artefacts. | Role filter works on the library. | MVP | D2 |

### 6.8 Risk and escalation register

**Basic risk at MVP** means a register with owner and a manual escalation flag. Automatic alerts and routing follow in Release 2.

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-RSK-01 | Users shall register risks with category, likelihood, consequence, owner and actions. | Rating is calculated from likelihood × consequence using a configurable matrix. | MVP | FR-32, FR-33 |
| FS-RSK-02 | A risk owner or S&E lead shall be able to flag a risk for escalation to ELT or Board. | Flag records who, when and to whom; escalated risks appear on the executive dashboard. | MVP | FR-36 |
| FS-RSK-03 | Setting the escalation flag shall notify the named escalation contacts. | Notification sent in Teams and email within 5 minutes. | MVP | FR-37 |
| FS-RSK-04 | Risks shall link to stakeholders, issues and interactions with roles. | Role filter works on the register. | MVP | FR-66 |

### 6.9 Documents and correspondence

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-DOC-01 | Documents shall be stored in SharePoint Online, in one site with libraries per scope, and linked to hub records. | No file content is stored in Dataverse. | MVP | FR-22 |
| FS-DOC-02 | Users shall upload, tag and link a document to any artefact and stakeholder. | A document can link to several records. | MVP | FR-23 |
| FS-DOC-03 | Co-authoring and review shall use standard Microsoft 365 features. | Two users can edit a linked Word file at once. | MVP | FSet 6 |
| FS-DOC-04 | Documents shall carry a sensitivity label and retention label matching the parent record. | Label applied on upload. | MVP | NFR-35 |

### 6.10 Priority, relationship status and heat map

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-PRI-01 | Relationship owners shall record an assessment: status rating, sentiment, power, proximity, interest, urgency and a comment. | Saving creates a new assessment row; earlier rows are kept. | MVP | FR-07, FR-08, FR-11 |
| FS-PRI-02 | The hub shall calculate a priority score from the four scores using configurable weights. | Changing weights in settings changes the ranked list. | MVP | FSet 6 |
| FS-PRI-03 | The hub shall show a priority list and a map (power against interest, sized by urgency). | Selecting a point opens the stakeholder. | MVP | BR-05 |
| FS-PRI-04 | The hub shall show a heat map of stakeholders by organisation and status rating. | Colour follows the rating scale; filter by role and owner. | MVP | FR-09 |
| FS-PRI-05 | The hub shall highlight stakeholders needing attention using configurable thresholds (for example status At risk, or no interaction in 60 days). | Highlighted list appears on Home and the dashboard. | MVP | FR-12, FR-64 |
| FS-PRI-06 | Status over time shall be shown from assessment history. | A simple trend line per stakeholder. The AI health score is Release 2. | MVP | FR-10 |

### 6.11 Accountability view

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-ACV-01 | One view shall show issues, commitments, risks and their owners together, filterable by owner, stakeholder, role and status. | A user can answer "who owns what" for a stakeholder on one screen. | MVP | FSet 6 |
| FS-ACV-02 | The view shall be available as a card board by status. | Cards show type, title, owner, due date. | MVP | FSet 6 |

### 6.12 Dashboards and role-based reporting

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-RPT-01 | Power BI dashboards shall show key relationships, relationship status, current risks, engagement activity and outstanding commitments. | Executive dashboard has those five areas. | MVP | FR-38, BR-18 |
| FS-RPT-02 | There shall be three views: Board, Executive, Engager. | Each role lands on its own view. | MVP | FR-39 |
| FS-RPT-03 | Every report shall filter by role, topic, organisation, owner and date. | Filters work together. | MVP | FSet 6 |
| FS-RPT-04 | Reports shall respect the same access rules as the app, including scope, sensitivity and hidden fields. | A ring-fenced user sees only their scope's numbers, and masked fields stay masked. **[Confirm Power BI method: reports embedded in the web app with the viewer's own identity, so that row-level security applies.]** | MVP | FS-ACC-03 |
| FS-RPT-05 | Reports shall export to Excel, Word and PowerPoint for users with export rights. | Export is logged. | MVP | FR-43 |
| FS-RPT-06 | Users shall build simple lists and charts from views without vendor help. | An engager can save a personal filter and a simple chart on any list screen. | MVP | FR-42 |
| FS-RPT-07 | Board packs shall be produced as an exported file from the Board view. | One action produces the pack. **[Confirm: Board log-in]** | MVP | BR-18 |

### 6.13 Ask in plain English and Copilot assistant

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-ASK-01 | Users shall ask questions in plain English across records and documents. | The reference question works: "Tell me all the meetings we've had with the ACT Government in the last six weeks, what they were about, who attended and which government role was involved." | MVP | NFR-30, NFR-34 |
| FS-ASK-02 | Every answer shall list its sources as links to records or documents. | No answer is shown without at least one source; if none are found, the assistant says so. | MVP | NFR-23, NFR-33 |
| FS-ASK-03 | Every answer shall be marked as AI-generated. | Label visible on each answer. | MVP | NFR-23 |
| FS-ASK-04 | The assistant shall act as the signed-in user and see only what that user may open. | See FS-ACC-06. | MVP | FSet 12 |
| FS-ASK-05 | The assistant shall be available inside the hub, in Teams and in Microsoft 365 Copilot. | Same answer quality in each. **[Confirm the method for placing the Copilot Studio agent in the web app so that it runs as the signed-in user.]** | MVP | FSet 7 |
| FS-ASK-06 | At MVP the assistant answers questions only. It does not create or change records. | No write action is exposed. Update by chat is Release 2. | MVP | FSet 7 |
| FS-ASK-07 | The assistant shall decline questions outside the hub's purpose and shall not give opinions on individuals beyond what records state. | Scripted off-topic and opinion prompts are declined. | MVP | Privacy |

### 6.14 One-click briefing pack

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-BRF-01 | From a stakeholder, organisation, issue or calendar invite, a user shall generate a briefing pack in one action. | Button present in each place. | MVP | FR-40, FR-46 |
| FS-BRF-02 | The pack shall contain relationship history, key contacts, current issues, risks, approved positions, open commitments and recent interactions. | All seven sections present; empty sections say "None recorded". | MVP | FR-41, BR-19 |
| FS-BRF-03 | The user shall be able to set time frame and role filter before generating. | Defaults: last 6 months, all roles. | MVP | FSet 7 |
| FS-BRF-04 | Each line shall carry a source link, and AI-written lines shall be labelled. | Selecting a line shows its source. | MVP | NFR-23 |
| FS-BRF-05 | A pack is "AI draft" until a person marks it Reviewed. | Status shown on the pack and on exports. | MVP | FSet 14 |
| FS-BRF-06 | The pack shall export to Word and PDF. | Export keeps labels and sources. | MVP | FR-43 |
| FS-BRF-07 | The pack shall end with "Points to note": overdue commitments, cooling or at-risk status, positions due for review, and AI-suggested insights, each labelled and sourced. | Section present; every point opens its source. | MVP | FR-47 |

### 6.15 AI controls

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-AIG-01 | Administrators shall set AI to Off, Suggest or Auto for each AI-enabled field. | Setting takes effect without a release. | MVP | FSet 7 |
| FS-AIG-02 | Auto shall be available only for fields Evoenergy has approved in writing; the approval is recorded against the setting. | Auto cannot be selected without an approver recorded. Default for all fields is Suggest. | MVP | FSet 7 |
| FS-AIG-03 | All AI content shall be labelled and carry sources. | See FS-ASK-02, FS-BRF-04, FS-AIC-02. | MVP | NFR-23 |
| FS-AIG-04 | Every AI change shall be logged. | AI Suggestion log is complete and reportable. | MVP | FSet 7 |
| FS-AIG-05 | The hub shall never send anything outside Evoenergy automatically. | No outbound email or message to an external address is created by AI, by a scheduled job or by a connector. Test scenario SIM IT-127 shows it (D20). | MVP | FSet 7 |
| FS-AIG-06 | Administrators shall be able to switch all AI off; the hub shall keep working for manual entry and reporting. | With AI off, capture, register and dashboards still work. | MVP | NFR-SEC-26 |

### 6.16 Data quality, stewardship and weekly digest

**Basic data quality at MVP** means named stewards, review dates and stale-record flags. Duplicate merge and gap reporting follow in Release 2.

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-DQ-01 | Each person, organisation, issue and position shall have a named steward. | Records without a steward are listed for the hub administrator. | MVP | FR-62 |
| FS-DQ-02 | Records shall carry a next review date set from configurable review periods. | Overdue reviews are listed for the steward. | MVP | FR-63, NFR-32 |
| FS-DQ-03 | The hub shall flag stale records: no confirmed interaction within the threshold, or a person marked Moved or Left. | Flags shown on the record and the steward view. | MVP | FR-64 |
| FS-DQ-04 | A steward shall recertify a record in one action, which resets its review date. | Recertify logs who and when. | MVP | NFR-32 |
| FS-DQ-05 | A weekly digest shall go to each user by email or Teams: what changed on their stakeholders, what is overdue, what is next. | Sent Monday 7:00 am local time by default; users choose channel. | MVP | FSet 7 |
| FS-DQ-06 | The S&E lead digest shall also list new interactions across all stakeholders in scope, by role. | Replaces the weekly manual chase. | MVP | Alison pain point |

### 6.17 Notifications

| ID | Event | To | Channel | Rel |
|---|---|---|---|---|
| FS-NOT-01 | Commitment due soon or overdue | Owner; informed users when overdue | Teams and email | MVP |
| FS-NOT-02 | Position submitted for approval | Approver | Teams | MVP |
| FS-NOT-03 | Position approved or returned | Author, owner | Teams | MVP |
| FS-NOT-04 | Risk escalated | Escalation contacts | Teams and email | MVP |
| FS-NOT-05 | Review overdue | Steward | Weekly digest | MVP |
| FS-NOT-06 | New capture items waiting | User | Daily Teams summary | MVP |
| FS-NOT-07 | Relationship owner changed | Old and new owner | Teams | MVP |

Users may mute any channel except risk escalation.

### 6.18 Migration, import and knowledge capture

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-MIG-01 | The hub shall import people, organisations and history from ARIA extracts and from the S&E master spreadsheet. | Import runs from a staged file with a mapping template. | MVP | SoR 5.1 |
| FS-MIG-02 | Imported rows shall be checked before loading: required fields, duplicate match, organisation match. | Each row ends as Loaded, Merged, or Rejected with a reason. | MVP | FSet 8 |
| FS-MIG-03 | Rows loaded without a steward's check shall be flagged Unverified. | See FS-REG-10. | MVP | FSet 8 |
| FS-MIG-04 | The S&E master spreadsheet is the primary source; ARIA fills gaps and is never allowed to overwrite it. | Conflict report lists every difference. | MVP | SoR comment |
| FS-MIG-05 | OneNote notes shall be imported once as documents, with AI proposing interactions for a person to confirm. | Each page becomes a capture item. | MVP | FSet 6 |
| FS-MIG-06 | Excel export and refresh shall be available on every list for users with export rights. | Export downloads the list the user can see. **[Confirm how refresh is offered now that lists are built in the web app.]** | MVP | FSet 6 |
| FS-MIG-07 | After go-live ARIA's stakeholder module becomes read-only. | Evoenergy action; hub provides a reconciliation report of counts by table. | MVP | FSet 13 |
| FS-KCS-01 | Knowledge capture sessions shall be recorded as a session record with a transcript or notes document. | Session record links to its document. | MVP | BR-23 |
| FS-KCS-02 | AI shall propose people, interactions, issues and state-of-play entries from the session; the participant confirms each. | Nothing from a session is saved without the participant's confirmation. | MVP | FSet 8 |

### 6.19 Administration

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-ADM-01 | Hub administrators shall manage roles, groups, topics, categories, interaction types, rating scales, thresholds, review periods and notification defaults in an admin area. | No vendor help needed for these changes. | MVP | FR-65, NFR-25 |
| FS-ADM-02 | Reference values shall be retired, not deleted, so history stays intact. | A retired role still shows on old links but cannot be picked. | MVP | NFR-17 |
| FS-ADM-03 | Administrators shall see usage: active users, captures, confirmations, AI suggestions accepted. | Usage report available. | MVP | Success measure |
| FS-ADM-04 | Administrators shall see the pilot success measures on one page (section 11). | Page shows each measure against its target. | MVP | FSet 13 |

---
### 6.20 Activity feed and light social features

The product intent asks for a CRM-style front end with a light social-media-themed concept. These requirements are **[Proposed; confirm in the design workshop]**. They add ways of seeing and reacting to records that already exist; they add no new place where data is stored and no new access path.

| ID | Requirement | Acceptance | Rel | Trace |
|---|---|---|---|---|
| FS-SOC-01 | The hub shall show an **activity feed** of recent changes to the stakeholders, issues and commitments a user follows or owns. | The feed shows only records the user may open; a record outside their scope or clearance never appears, in any form. | MVP | Product intent |
| FS-SOC-02 | A user shall be able to **follow** a stakeholder, organisation or issue, and stop following it. | Following adds that record's changes to the user's feed and grants no access. | MVP | Product intent |
| FS-SOC-03 | A user shall be able to **mention** a colleague on a record. | The colleague is notified only if they may open the record; otherwise the author is told the mention cannot be sent. | MVP | Product intent |
| FS-SOC-04 | A user shall be able to mark a feed item as **noted**, so authors can see their update was read. | The mark is recorded against the user and the record. | MVP | Product intent |
| FS-SOC-05 | Feed items, mentions and their notifications shall never show a hidden field (sentiment, comments, stakeholder views, notes) and shall carry the record's sensitivity badge. | Column security test passes on the feed and on notification text. | MVP | FS-ACC-05 |
| FS-SOC-06 | Social features shall be internal only: no public sharing, no external embeds, no post to any outside service. | No feed item, mention or mark leaves the hub (D20). | MVP | BRU-12 |

---

## 7. Functional requirements — Release 2 and 3

These are stated at feature level. Each will be detailed before its release.

| ID | Feature | Requirement summary | Rel |
|---|---|---|---|
| FS-R2-01 | Full approval | Multi-step routing by position type; request intake for update, review, advice | R2 |
| FS-R2-02 | Full risk | Automatic alerts from thresholds; routing to ELT and Board | R2 |
| FS-R2-03 | Full data quality | Duplicate merge; gap reporting (no owner, no recent contact, no approved message) | R2 |
| FS-R2-04 | Engagement plans and calendar | Goals, dates, planned meetings, one shared calendar | R2 |
| FS-R2-05 | Submissions tracker | Due date, owner, status. Tracking only, not case management | R2 |
| FS-R2-06 | Offline mobile | Notes and briefs with no signal; sync on reconnect | R2 |
| FS-R2-07 | Links to other systems | Approved platforms only | R2 |
| FS-R2-08 | Teams meeting capture | Transcript and actions, with consent, where Evoenergy hosts the meeting | R2 |
| FS-R2-09 | Relationship health | AI health score and trend | R2 |
| FS-R2-10 | Relationship network | Who knows whom, strength, last contact; professional links only | R2 |
| FS-R2-11 | Emerging themes | Recurring topics, each linked to sources | R2 |
| FS-R2-12 | AI-spotted commitments | Found in emails and meetings; owner accepts | R2 |
| FS-R2-13 | Need-to-know sharing | Share with named teams and partners; report who saw what | R2 |
| FS-R2-14 | Contact updates | Role changes and departures from approved public directories | R2 |
| FS-R2-15 | AI drafting (outbound) | Drafts replies, briefs, reports; human review; nothing sent automatically | R2 |
| FS-R2-16 | Report templates | Evoenergy Board and regulator formats, AI-filled with sources | R2 |
| FS-R2-17 | Voice notes | Voice note becomes a capture item | R2 |
| FS-R2-18 | Handover brief | Brief and new owner when someone moves or leaves | R2 |
| FS-R2-19 | Policy and consultation watch | Approved public sources only; linked to issues and people | R2 |
| FS-R2-20 | Assistant updates and other assistants | Log by chat; other approved assistants | R2 |
| FS-R2-21 | Message guard | Check talking points against approved positions; flag gaps and conflicts | R2 |
| FS-R2-22 | Team alignment alerts | Two teams, same contact, same topic; contact without the relationship owner | R2 |
| FS-R2-23 | Board trust score | Lines marked "from records" or "AI-generated"; overall score | R2 |
| FS-R2-24 | New stakeholder groups | Regulators, federal, councils, developers, distributors, retailers | R2 |
| FS-R3-01 | Shared workspace | Named outside parties. Outside current requirements; needs approval | R3 |
| FS-R3-02 | Area map | Stakeholders by electorate and council | R3 |
| FS-R3-03 | Policy-to-people links | ACT and national policy linked to issues, positions, people | R3 |

---

## 8. Key workflows

### 8.1 Save an email (FS-CAP-01, FS-AIC-01)

1. User selects an email in Outlook and chooses **Save to Hub**.
2. A capture item is created with the message reference.
3. AI proposes people, organisation, roles, summary, sentiment, topics and deadlines.
4. User opens the capture inbox, checks and edits the proposal.
5. User confirms. The hub creates the interaction, the links with roles, and any accepted commitments.
6. Attachments go to SharePoint with the record's sensitivity.
7. The AI Suggestion log records each proposed field and its outcome.

### 8.2 Calendar match (FS-CAP-02 to 05)

1. User opts in from their profile page.
2. After each meeting ends, the background service checks that user's event attendees against known stakeholder emails, through the calendar connector (D18).
3. A match creates a capture item for that user only.
4. The user confirms, edits or dismisses. Dismissed items are not stored further.
5. If several opted-in users attended, the first to confirm creates the interaction; the others are offered "Add me to this interaction".

### 8.3 Position approval, basic (FS-POS-04, 05)

1. Author drafts or revises a position and selects **Submit**.
2. Status moves to In review. The approver is notified.
3. Approver approves or returns with a comment.
4. On approval a new version is numbered and locked, and becomes the current approved version.
5. The previous version is kept as history and is no longer used by AI.

### 8.4 Commitment lifecycle (FS-COM-01 to 05)

Open → In progress → Done (closure note required) or Cancelled (reason required). A commitment past its due date and not Done shows Overdue and triggers reminders.

### 8.5 Risk escalation, basic (FS-RSK-02, 03)

1. Owner or S&E lead sets the escalation flag and chooses ELT or Board.
2. Escalation contacts are notified.
3. The risk appears on the executive dashboard until the flag is cleared with a note.

### 8.6 Briefing pack (FS-BRF-01 to 06)

1. User selects **Brief me** on a stakeholder, organisation, issue or invite.
2. User confirms time frame and role filter.
3. The hub gathers records the user may open and builds the seven sections.
4. AI writes summaries; each line keeps its source.
5. The pack opens as AI draft. The user reviews, edits and marks Reviewed.
6. The user exports to Word or PDF.

### 8.7 Migration (FS-MIG-01 to 04)

Extract → map → stage → check → steward review of exceptions → load → reconcile → sign-off. Two rehearsals in Test before the production load.

### 8.8 Knowledge capture session (FS-KCS-01, 02)

Schedule → run session (recorded or noted) → store document → AI proposes records → participant confirms each → steward spot-checks → session closed.

---

## 9. Front-end specification

### 9.1 Guiding theme

The front end follows the look and feel of actewagl.com.au. From that site's home page, these traits guide the design:

| Trait seen on the site | How the hub uses it |
|---|---|
| A strong green brand colour, with a darker green for banners and white for the logo on dark | Green header and hero band; dark green footer; white elsewhere |
| A slim utility bar above the main navigation | Top bar: search, Ask, capture inbox count, user menu |
| Navigation grouped by what the visitor wants to do ("I want to…") with quick links | Home leads with task tiles; left navigation grouped by task |
| A hero with one headline, one supporting line and one clear button in capitals | Home hero: greeting, one line, one primary button |
| A row of four short action tiles under the hero | Four quick actions on Home |
| Cards with one plain sentence and a "Learn more" link | Record cards with one line and an "Open" link |
| Section leads: a heading, a sentence, a link, separated by rules | Section headers on record pages |
| A help area and a dark footer with link columns | Help strip and a compact footer |
| Plain, friendly, second-person wording in short sentences | Same tone in labels, hints and messages |
| A search panel with popular searches | Search panel with recent and suggested searches |

**Two cautions:**

- **Exact colours and typeface are not in this document.** They could not be read from the page text. The design lead shall take the values from the live site's stylesheet or the ActewAGL brand guide and record them in the token table below before build.
- **Brand ownership needs a check.** ActewAGL is the retail brand; Evoenergy has its own brand. Feature Set v0.9 says the hub carries Evoenergy's brand. The theme is therefore built from tokens so the logo, colours and name can be switched in settings without rework. **[Confirm with Evoenergy brand and compliance]**

### 9.2 Design tokens

| Token | Use | Value |
|---|---|---|
| `color.brand.primary` | Header, hero, primary buttons, active states | From site: main green **[Sample]** |
| `color.brand.dark` | Footer, banner backgrounds, hover on primary | From site: dark green **[Sample]** |
| `color.brand.onPrimary` | Text and logo on green | White |
| `color.surface` | Page background | White |
| `color.surface.alt` | Cards, alternate rows | Light neutral grey |
| `color.text` | Body text | Near-black |
| `color.text.muted` | Hints, metadata | Mid grey, contrast ≥ 4.5:1 |
| `color.link` | Links | Brand primary if contrast passes; else brand dark |
| `color.status.good / steady / cooling / risk` | Status rating scale | Four distinct colours, each with an icon and text |
| `color.alert.overdue` | Overdue, errors | Red, with icon |
| `color.ai` | AI label and AI-suggested fields | A distinct accent not used for status |
| `font.family` | All text | Site typeface if licensed; fallback Segoe UI |
| `font.size.body` | Body | 14–16 px |
| `radius.card` | Cards and tiles | From site **[Sample]** |
| `space.unit` | Spacing grid | 8 px |
| `button.primary.case` | Primary buttons | Capitals, as on the site |

Rules:

- Colour is never the only signal. Status, AI and overdue each have an icon and a word.
- White text on the brand green must pass contrast (see NFR-UX-03). If it fails, use the dark green for buttons.
- Tokens are held in one package and applied to the web app, the Power BI theme and the Teams tab.

### 9.3 Application shell

| Zone | Content |
|---|---|
| Header (green) | Logo left; app name; global search; **Ask** button; capture inbox count; notifications; user menu |
| Left navigation | Grouped by task: **My work** (Home, Capture inbox, My commitments), **Relationships** (Stakeholders, Organisations, Priority map), **Engagement** (Interactions, Issues, Positions, Risks, Accountability), **Insight** (Dashboards, Briefings), **Care** (Data quality, Admin) |
| Page area | White; page title; role filter chip; content |
| Ask pane | Slides in from the right on any page; keeps the page in view |
| Footer (dark green) | Help, support contact, privacy notice, version, Acknowledgement of Country |

A persistent **role filter** sits at the top of every list page. A **sensitivity badge** shows on every restricted record.

### 9.4 Screens

| # | Screen | Layout and behaviour |
|---|---|---|
| S1 | Home | Hero: "Good morning, <name>" and a line such as "3 meetings to confirm, 2 commitments due this week", with the primary button **LOG AN INTERACTION**. Four tiles: Log an interaction, Prepare a briefing, Check commitments, Find a stakeholder. Then three card rows: To confirm, Due soon, Needs attention. Help strip at the foot. |
| S2 | Capture inbox | List of capture items left; proposal form right. AI-suggested fields carry the AI label. Buttons: CONFIRM, Edit, Dismiss. |
| S3 | Stakeholders list | Search, filters (organisation, owner, role seen, status), card or table toggle. Card: name, title, organisation, status chip, last contact, owner. |
| S4 | Person record | Header with name, title, organisation, status chip, owners, sensitivity badge, **Brief me**. Sections: Summary, Roles seen, Timeline, Commitments, Issues, Risks, Documents, Assessment history. |
| S5 | Organisation record | As S4, plus hierarchy tree and people list. |
| S6 | Interaction form | Type, date, subject; people grid with a role per person; summary; notes; decisions; outcomes; stakeholder views; topics; source link; buttons to add commitment, issue, risk. |
| S7 | Timeline | Vertical list, newest first; each entry shows type icon, date, subject, people, role chips. Filters across the top. |
| S8 | Commitments | Table and board toggle. Board columns: Open, In progress, Overdue, Done. |
| S9 | Issues | List with type chip; issue page with state of play, linked stakeholders, linked position. |
| S10 | Positions library | Cards with title, type, issue, status, review date. Position page shows current approved text, version history, and SUBMIT or APPROVE. Approved text shows a lock icon. |
| S11 | Risk register | Table with rating chip; matrix view; escalation flag. |
| S12 | Accountability | Combined list and board of issues, commitments, risks by owner. |
| S13 | Priority map and heat map | Scatter of power against interest; heat map grid by organisation and status. Select to open. |
| S14 | Dashboards | Embedded Power BI: Board, Executive, Engager tabs. |
| S15 | Briefing pack | Seven sections; each line has a source icon; AI lines carry the AI label; status banner "AI draft" until reviewed; EXPORT. |
| S16 | Ask pane | Chat with suggested questions; each answer shows the AI label and a sources list. |
| S17 | Data quality | Steward work list: reviews due, stale, unverified, no steward; RECERTIFY. |
| S18 | Admin | Settings tables, AI field modes, success measures page. |
| S19 | Migration review | Batch list; row exceptions; accept, merge, reject. |
| S20 | Profile | Calendar matching opt-in, notification channels, digest day. |
| S21 | Activity feed | Newest first; each item shows who, what changed, the record and its sensitivity badge; filters by followed, owned and mentioned; "noted" mark; link to the record. |

### 9.5 Components

| Component | Rules |
|---|---|
| Primary button | Green, capitals, one per view |
| Secondary button | Outline, sentence case |
| Tile | Icon, short title, one line; whole tile is the target |
| Card | Title, one sentence, metadata row, "Open" link |
| Status chip | Colour, icon and word |
| Role chip | Neutral chip with the role name; several per item allowed |
| AI label | Small "AI" tag with icon; on fields it sits beside the value until confirmed |
| Sensitivity badge | Lock icon and level name |
| Source link | Icon that opens the source record or document |
| Empty state | One sentence and one action, for example "No commitments yet. Add one." |
| Error message | Says what happened and what to do next, in plain words |

### 9.6 Content style

- Short sentences. Second person ("Your meetings to confirm").
- Buttons name the action ("Confirm", "Brief me"), not "OK" or "Submit" alone.
- No jargon on screen: "role" not "persona"; "scope" is never shown to users.
- Dates as "27 Nov 2026"; times in Canberra time.

### 9.7 Responsive behaviour

| Width | Behaviour |
|---|---|
| Desktop ≥ 1200 px | Full shell, Ask pane beside content |
| Tablet 768–1199 px | Navigation collapses to icons; Ask pane overlays |
| Phone < 768 px (Teams mobile) | Bottom bar: Home, Capture, Ask, Search, More. Forms in one column. Quick log is the first action |

### 9.8 Platform limits to plan for

- The web app has no built-in forms, views or search screens. Every screen in 9.4 is built, including Admin (S18) and Migration review (S19). Personal filters and charts (FS-RPT-06) and Excel export (FS-MIG-06) are built into the list screens.
- The web app shows only what the service returns. Access is decided by Dataverse and SharePoint, never in the browser.
- Dataverse request limits apply per user. Lists are paged and screens ask only for the fields they show (NFR-PERF-10).
- Power BI uses a theme file built from the same tokens.
- The Copilot agent uses the same icon, name and tone.

---

## 10. Business rules

| ID | Rule |
|---|---|
| BRU-01 | A stakeholder record never stores a role |
| BRU-02 | Nothing captured from email, calendar or AI is saved until a person confirms it. The only exception is a field set to Auto under FS-AIG-02 (open item O21) |
| BRU-03 | Drafts are private to their owner |
| BRU-04 | Approved position versions are locked |
| BRU-05 | An author cannot approve their own position |
| BRU-06 | AI uses only confirmed records and current approved positions. Unverified records are left out unless Evoenergy decides otherwise (O8) |
| BRU-07 | A commitment cannot close without a closure note |
| BRU-08 | Exactly one primary relationship owner per stakeholder |
| BRU-09 | Reference values are retired, not deleted |
| BRU-10 | Records are archived, not deleted, except under an approved disposal rule |
| BRU-11 | A record's documents inherit its scope and sensitivity |
| BRU-12 | The hub never sends content outside Evoenergy by itself, whether by AI, a scheduled job or a connector (D20) |
| BRU-13 | Only work contact details are held for individuals |
| BRU-14 | Assessments and sentiment about individuals must be professional and factual; the form shows this reminder |

---

## 11. Pilot success measures

| Measure | Target (to tune in the workshop) | Where measured |
|---|---|---|
| Capture rate | ≥ 80% of pilot users' ACT Government meetings in the hub | FS-CAP-10 |
| Six-week question | Answered with sources; checked as accurate by Alison | FS-ASK-01 |
| Briefing time | Pack ready in under five minutes | FS-BRF-01 |
| Commitments | 100% have an owner and a due date | FS-COM-01 |
| AI trust | 100% of AI lines carry a source; permission tests show no leaks | FS-ACC-06 |
| Use | Every pilot user active each week | FS-ADM-03 |

---

## 12. Traceability to the SoR

| SoR business requirement | Covered by | Release |
|---|---|---|
| BR-01 Central repository | FS-REG-01, 02 | MVP |
| BR-02 Configurable types and personas | FS-REG-08, FS-DM-06 | MVP |
| BR-03 Contact records | FS-REG-03, 04, 06 (role shown from links) | MVP |
| BR-04 Status and sentiment | FS-PRI-01 | MVP |
| BR-05 Heat maps and trends | FS-PRI-03 to 06; AI trend FS-R2-09 | MVP / R2 |
| BR-06 State of play | FS-POS-01, FS-REG-09 | MVP |
| BR-07 Interaction types | FS-INT-01 | MVP |
| BR-08 Notes, decisions, positions | FS-INT-02, 03 | MVP |
| BR-09 Chronological history | FS-INT-04 | MVP |
| BR-10 Documents and correspondence | FS-DOC-01 to 04 | MVP |
| BR-11 Commitments | FS-COM-01 to 05 | MVP |
| BR-12 Approved messaging repository | FS-POS-03 to 06 | MVP |
| BR-13 Issues and sensitivities | FS-POS-01, 02 | MVP |
| BR-14 Requests and approvals | FS-POS-04 (basic); FS-R2-01 | MVP / R2 |
| BR-15 Risk monitoring | FS-RSK-01, 04 | MVP |
| BR-16 Misalignment and conflicts | FS-R2-21, 22 | R2 |
| BR-17 Escalation | FS-RSK-02, 03; FS-R2-02 | MVP / R2 |
| BR-18 Dashboards | FS-RPT-01, 02, 07 | MVP |
| BR-19 Briefing packs | FS-BRF-01 to 06 | MVP |
| BR-20 Configurable reporting | FS-RPT-03, 05, 06 | MVP |
| BR-21 AI summaries | FS-AIC-01 | MVP |
| BR-22 On-demand briefings | FS-BRF-01, FS-ASK-01 | MVP |
| BR-23 Institutional knowledge | FS-KCS-01, 02; FS-MIG-05; FS-R2-18 | MVP / R2 |
| BR-24 Insights and trends | FS-PRI-06; FS-R2-09, 11 | MVP / R2 |
| BR-25 Outlook capture | FS-CAP-01 to 06 | MVP |
| BR-26 Teams capture | FS-CAP-08; FS-R2-08 | MVP / R2 |
| BR-27 Governance | FS-DQ-01 to 04, FS-ADM-01 | MVP |
| BR-28 Accountable owners | FS-REG-06 | MVP |
| BR-29 Relationship visualisation | FS-REG-07; FS-R2-10 | MVP / R2 |
| BR-30 Engagement planning | FS-R2-04 | R2 |
| BR-31 Information quality | FS-DQ-01 to 04; FS-R2-03 | MVP / R2 |
| BR-32 Stakeholder and client personas | FS-ROL-01 to 03, FS-DM-01 | MVP |
| BR-33 Security | FS-ACC-01 to 11 | F |

Five SoR requirements land partly or wholly in Release 2 (BR-14, 16, 26, 29, 30). The SoR has no phases, so Evoenergy should confirm this is acceptable.

SoR functional requirements delivered in Release 2: FR-34 and FR-35 (FS-R2-02, 21, 22); FR-48 and FR-49 (FS-R2-09, 11); FR-53 and FR-54 (FS-R2-08); FR-57 (FS-R2-10); FR-59 and FR-60 (FS-R2-04); FR-61 (FS-R2-01). FR-55 is met at MVP by FS-REG-08 and FS-ROL-01.

---

## 13. Open items

| # | Item | Needed from |
|---|---|---|
| O1 | Outlook capture option (FS-CAP-01) | UST architecture, Evoenergy licensing |
| O2 | Client roles list | Evoenergy S&E |
| O3 | Ring-fencing scopes and restricted fields | Evoenergy compliance |
| O4 | Who approves positions | Evoenergy S&E |
| O5 | Board access: log in or receive packs | Evoenergy |
| O6 | ICRC: ACT Government group or regulator group | Evoenergy S&E |
| O7 | Brand: ActewAGL theme or Evoenergy brand; colour and type values | Evoenergy brand, compliance |
| O8 | Unverified records in AI answers: excluded or labelled | Evoenergy S&E |
| O9 | Success measure targets | Design workshop |
| O10 | Copilot Studio behaviour to verify: user-level permissions on Dataverse and SharePoint answers, column security, Australian processing, and the same behaviour when the agent is placed in the web app | UST architecture, against current Microsoft documentation |
| O11 | SoR requirements delivered in Release 2 | Evoenergy |
| O12 | Security design: owning teams per scope and sensitivity, responsible person, multi-scope users | UST architecture, ActewAGL cyber |
| O13 | Power BI access method when embedded in the web app, and its effect on the 10-second target | UST architecture |
| O14 | Read-audit coverage for non-restricted records | UST architecture, ActewAGL cyber |
| O15 | Column security and row security through the Dataverse Web API as the signed-in user | UST proof of concept |
| O16 | Social-style views are part of the product intent. Section 6.20 proposes requirements for them (activity feed, follow, mention, noted). Confirm or change them | UST product owner, Evoenergy S&E |
| O17 | Decision D10 is the full custom front end (CP-01 Option B). A hybrid that keeps Admin and Migration review as a model-driven app (Option C) is considered only if Evoenergy asks for it | UST product owner, Evoenergy |
| O18 | Evoenergy approval of a custom front end and Azure-hosted services (NFR-ARC-03) | Evoenergy Enterprise Architecture, ActewAGL cyber |
| O19 | Which SaaS products, data warehouse, databases and reporting tools the hub connects to, what each is used for, and in which release. No functional requirement names them yet; their connectors are simulated so they are proven early (D15) | UST product owner, Evoenergy |
| O20 | What the hub does with Dynamics 365, Power Apps, Power Pages, Azure integration services and local agents. (Microsoft 365 Copilot is covered by FS-ASK-05.) Their connectors are built to a small generic set of operations until requirements are written. Confirm that a Power Pages connector does not bring external portals into scope | UST product owner, Evoenergy |
| O21 | Human approval before anything is used: Auto mode (FS-AIG-01, 02) saves an AI value with no person confirming it, and an "AI draft" briefing can be exported before review (FS-BRF-05, 06). Confirm whether to keep Auto, and whether an unreviewed draft may be exported | Evoenergy S&E, UST product owner |
| O22 | Which Microsoft 365 E5 or E7 features are used to manage groups, access reviews and privileged access (NFR-SEC-A13) | Evoenergy identity team, UST architecture |

---

## 14. Changes

### 14.1 Changes in v1.5 (alignment review)

| Change | Why |
|---|---|
| D12, D14 reworded; D18 to D20 added | Scheduled work runs in a background service through connectors; service identities are listed exceptions; nothing leaves the client on its own |
| Section 6.20 (FS-SOC-01 to 06) and screen S21 added; O16 reworded | The light social-media-themed concept had no requirement |
| Section 3, FS-CAP-01, workflow 8.2: capture through connectors and the background service | The text still described flows as the only route |
| FS-RPT-06, FS-MIG-06, section 9.8 reworded | They assumed views and refresh links that only a model-driven app provides |
| FS-AIG-05, BRU-02, BRU-12 reworded; O21 added | "Sends nothing outside" covered AI only; Auto mode conflicts with human approval |
| Sections 1.5, 5.2, O17, O20 reworded; O22 added | Dynamics 365 scope, an old reason, a decided option, and licence-based role management |

### 14.2 Changes in v1.4

| Change | Why |
|---|---|
| Decisions D16, D17 added | A real connector and a mock service for every backend |
| Sections 1.5 and 3 extended | A connector does not bring a backend's function into scope; mock services shown in the overview |
| O20 added | Five backends have no functional requirement yet |

### 14.3 Changes in v1.3

| Change | Why |
|---|---|
| Decisions D14, D15 added | Two ways to reach a backend; a wider set of backends, simulated ahead of need |
| Section 3: direct calls added; connector row extended | To match |
| O19 added | The products and their uses are not yet named |

### 14.4 Changes in v1.2 (change proposal CP-01)

| Change | Why |
|---|---|
| Decisions D10 to D13 added | Custom front end on the Microsoft data platform |
| Section 3: experience rows replaced; Service rows added; closing sentence reworded | The web app replaces the model-driven app; custom services run on Azure |
| FS-ACC-01, FS-ACC-05: acceptance extended | Access must be refused by the service, and masked values must not reach the browser |
| FS-CAP-01: Dynamics 365 App for Outlook option removed | It only suits a model-driven app |
| FS-CAP-08, FS-ASK-05, FS-RPT-04: method and platform checks restated | Teams tab, assistant and reports now sit in a custom app |
| Sections 9.2 and 9.8 reworded | No custom pages; new platform limits |
| O10, O13 reworded; O15 to O18 added | New checks and decisions from CP-01 |

### 14.5 Changes in v1.1

| Change | Why |
|---|---|
| FS-DM-08 added: responsible person separate from platform owner; FS-ACC-04 reworded | Sensitivity uses team ownership, which clashed with personal "owner" fields and "own" rights |
| FS-DM-09 added: internal person paired with user account | Internal people existed as both person and user with no rule joining them |
| FS-ACC-03: users may hold more than one scope | S&E leads and executives span scopes |
| FS-ACC-07: permissions by folder, not by file | File-level permissions do not scale to the document volumes planned |
| FS-ACC-08: all reads logged through Microsoft 365 audit | Feature Set and Principles say every access is logged |
| FS-DM-02: internal-only interaction types allowed | The rule blocked internal briefings |
| FS-RPT-04, FS-CAP-03: platform checks added | Report security and per-user calendar reads need proof |
| FS-BRF-07 added | SoR FR-47 (insights in briefings) was not covered |
| BRU-06 reworded | It contradicted open item O8 |
| Data steward merge moved to Release 2 in the role table | Merge is a Release 2 feature |
| Section 12: Release 2 SoR requirements listed | Twelve SoR functional requirements had no trace |

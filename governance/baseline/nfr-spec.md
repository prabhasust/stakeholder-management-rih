# Stakeholder Relationship Intelligence Hub — Non-Functional Specification

**Version:** 1.5 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** Draft. Applies change proposal CP-01 (custom front end), the two integration paths and the wider set of backends (D14, D15), a real connector and a mock service for every backend (D16, D17), and the alignment review of 30 November 2026 (D18 to D20). Not yet approved; needs Evoenergy's approval (NFR-ARC-03, NFR-INT-02).

---

## 1. About this document

### 1.1 Purpose

This document says how well the hub must perform, how it is secured, deployed, run and supported. The companion document, *SRIH Functional Specification v1.5*, says what it does.

### 1.2 Sources and decisions

Sources and decisions D1–D20 are listed in the Functional Specification, sections 1.2 and 1.3. The decisions that shape this document most are:

- **D4:** UST runs the hub as a managed service inside Evoenergy's Microsoft environment.
- **D7:** MVP AI is Copilot Studio on Dataverse and SharePoint, with no separate AI index.
- **D3:** Three licence tiers follow the releases.
- **D10:** The main screens are a custom React and TypeScript web app.
- **D11:** Custom components run in an Azure subscription in Evoenergy's own Entra ID tenant, in an Australian region.
- **D12:** Dataverse and SharePoint remain the only system of record; custom components act as the signed-in user and hold no copy of business records.
- **D13:** Custom code is written so that the human developer can read and explain every line.
- **D14:** The web app reaches a backend either by a direct call or through the backend-for-frontend and a connector.
- **D15:** Connectors for backends beyond Microsoft 365 are built and proven in the simulation ahead of need; a live connection waits for approval.
- **D16:** A real connector is built for every backend service.
- **D17:** A mock service is built for every backend, for MVP and pilot development and integration testing.
- **D18:** Scheduled and event-driven work runs in a custom background service through the connectors.
- **D19:** A connector acts as the signed-in user wherever a user is present; service identities are listed exceptions.
- **D20:** The hub sends nothing outside the client on its own.

### 1.3 Conventions

- **IDs** take the form `NFR-<area>-<nn>`.
- **Rel** is the release from which the requirement applies: **F** Foundation, **MVP**, **R2**.
- **Trace** points to the SoR non-functional requirement (`NFR-nn` or `NFR-SEC-nn`), SoR constraint, or Feature Set (FSet).
- **Measure** says how the requirement is proved.
- **[Confirm]** marks a value or platform behaviour to check with Evoenergy or against current Microsoft documentation before build.
- **[Proposed]** marks a value UST suggests where the SoR gives none.

### 1.4 Responsibility split

| Party | Responsible for |
|---|---|
| Microsoft | Platform uptime, data-centre security, platform backup, platform patching, for Microsoft 365, Power Platform and the Azure services used |
| UST (managed service) | Solution build, deployment, monitoring, incident response, fixes, releases, restore actions, evidence packs; the availability, patching and security of the custom web app, backend-for-frontend and connectors |
| Evoenergy / ActewAGL corporate services | Tenant, identity, licences, security monitoring tool, approvals, data ownership, ring-fencing rules, privacy sign-off |

UST cannot guarantee Microsoft's platform uptime. UST commits to response, fix and recovery times on the solution (section 12).

---

## 2. Architecture and deployment

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-ARC-01 | All components deployed at the client shall run in Evoenergy's Microsoft environment: the Microsoft 365 tenant and an Azure subscription in the same Entra ID tenant. No data store, index, cache or log owned by the hub shall sit outside it. An approved export to a system the client owns is allowed under NFR-INT-08. | Architecture review; data-flow statement lists every store. | F | FSet 9, SoR 6.1 |
| NFR-ARC-02 | Power Platform environments shall be created in the Australia geography. SharePoint data shall be held in Australia. Azure resources shall be created in Australian regions only, enforced by policy on the subscription. | Environment and tenant settings evidence; Azure policy assignment and resource list. | F | NFR-SEC-30 |
| NFR-ARC-03 | The MVP platform is: a React and TypeScript web app, a backend-for-frontend, a background service and connectors hosted on Azure; Dataverse; SharePoint Online; Power Automate; Power BI; Copilot Studio; Microsoft Graph; Entra ID. No other platform without Evoenergy approval. Mock services belong to the simulation only and are not part of the platform at Evoenergy. | Solution inventory. | F | D7, NFR-13 |
| NFR-ARC-04 | Four environments shall exist: Development, Test, UAT and Production. Production data shall not be copied to Development. Copies to Test or UAT shall be masked. Each environment includes its own Azure resources for the custom components. | Environment list; masking script evidence. | F | NFR-SEC-12 |
| NFR-ARC-05 | Power Platform components shall ship as managed solutions, and custom components as versioned build artefacts, through one automated pipeline. No direct changes in UAT or Production. | Pipeline history; no unmanaged layers in Production; the same artefact version is deployed to each environment. | F | NFR-14 |
| NFR-ARC-06 | Source for all components shall be held in version control, with every Production release tagged. | Repository evidence. | F | NFR-SEC-33 |
| NFR-ARC-07 | Data loss prevention policies shall allow only approved Power Platform connectors in hub environments. Code connectors on Azure are controlled by certification (NFR-INT-12), approval (NFR-INT-02) and network rules (NFR-SEC-N02). | DLP policy export; connector inventory. | F | SoR 6.1, NFR-SEC-39 |
| NFR-ARC-08 | The solution shall use supported, documented Microsoft features and interfaces only. No unsupported customisation. | Solution checker passes with no critical issues for Power Platform components; custom code calls only documented, generally available interfaces (code review and dependency list). | F | NFR-14, NFR-SEC-13 |
| NFR-ARC-09 | All components shall be recorded in Evoenergy's asset register. | Register entries. | MVP | NFR-SEC-10 |
| NFR-ARC-10 | The solution shall be split into a **core** solution (same for every client) and a **client settings** solution (Evoenergy values, brand, rules). Custom components contain no Evoenergy-specific value; client values are configuration. | Two solutions in the pipeline; core and custom components contain no Evoenergy-specific value. | F | D9 |
| NFR-ARC-11 | The web app shall call the backend-for-frontend, and may call a Microsoft service directly only where NFR-INT-06 allows. It shall hold no secret, key or application-only permission. | Code review; secret scan of the built web app. | F | D10, NFR-SEC-06 |
| NFR-ARC-12 | Custom services shall hold no copy of business records. Temporary data shall be limited to what a request needs and shall not outlive it, except queued items awaiting retry. Databases and data warehouses reached through connectors are the client's systems, not stores owned by the hub. | Data-flow statement; storage inventory. | F | D12, SoR 6.1 |
| NFR-ARC-13 | Every external system shall be reached through a connector behind a defined interface, with its address and mode (simulated, sandbox or live) held as a setting. | Connector inventory; swap test in the simulation. | F | D9 |

---

## 3. Performance and capacity

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-PERF-01 | The hub shall support 200 concurrent users without degraded service. | Load test at 200 simulated users, 30 minutes, with the targets below met. | MVP | NFR-02 |
| NFR-PERF-02 | Standard pages shall load within 3 seconds for 95% of requests under normal load. | Load test and production monitoring. | MVP | NFR-03 |
| NFR-PERF-03 | Record search shall return within 5 seconds for 95% of queries. | Load test. | MVP | NFR-04 |
| NFR-PERF-04 | Standard dashboards and reports shall render within 10 seconds, using the access method chosen for FS-RPT-04. | Power BI performance test with security applied. | MVP | NFR-05 |
| NFR-PERF-05 | A plain-English answer shall complete within 30 seconds for 90% of questions. **[Proposed]** | AI test pack timing. | MVP | — |
| NFR-PERF-06 | A briefing pack shall be ready within 2 minutes of the request for 90% of requests. **[Proposed]** The success measure of five minutes covers review time as well. | AI test pack timing. | MVP | FSet 13 |
| NFR-PERF-07 | A calendar match shall appear in the capture inbox within 30 minutes of the meeting ending. | Background service run history. | MVP | FS-CAP-03 |
| NFR-PERF-08 | Notifications shall be delivered within 5 minutes of the event. | Background service run history. | MVP | — |
| NFR-PERF-09 | The hub shall keep these targets as data grows to the volumes in 3.1. | Load test with seeded data at year-3 volumes. | MVP | NFR-06 |
| NFR-PERF-10 | Flows and integrations shall stay within platform request limits with 50% headroom at peak. | Request usage report. | MVP | — |
| NFR-PERF-11 | The web app shall meet these targets on a standard Evoenergy laptop: main content shown within 2.5 seconds, response to input within 200 milliseconds. **[Proposed]** | Automated page test in the pipeline. | MVP | NFR-03 |

### 3.1 Capacity planning figures **[Proposed; confirm in workshop]**

| Item | MVP (pilot) | Year 1 | Year 3 |
|---|---|---|---|
| Named users | 12 plus executives | 60 | 200 |
| People records | 300 | 1,500 | 5,000 |
| Organisations | 60 | 250 | 800 |
| Interactions per year | 1,500 | 8,000 | 25,000 |
| Documents | 2,000 | 10,000 | 40,000 |
| AI questions per month | 500 | 3,000 | 10,000 |

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-CAP-01 | Dataverse database, file and log capacity shall be sized for year 3 plus seven years of audit, and reviewed quarterly. | Capacity report. | MVP | NFR-06, NFR-16 |
| NFR-CAP-02 | Capacity alerts shall fire at 70% and 85% of entitlement. | Alert configuration. | MVP | — |
| NFR-CAP-03 | Adding stakeholder groups, departments and business functions shall need settings only, not redesign. | Release 2 groups added by configuration in Test. | MVP | NFR-07 |

---

## 4. Availability, backup and recovery

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-AVL-01 | The hub shall be available 99.9% of business operating hours, excluding approved maintenance. Platform uptime is on Microsoft's service terms; solution faults are on UST. | Monthly availability report separating platform and solution causes. | MVP | NFR-01 |
| NFR-AVL-02 | Business operating hours are 7:00 am to 7:00 pm Canberra time, Monday to Friday. **[Confirm]** | Agreed in the service level agreement. | MVP | NFR-01 |
| NFR-AVL-03 | Planned maintenance by UST shall not exceed four hours a month, outside business hours, with five business days' notice. | Change calendar. | MVP | NFR-20 |
| NFR-AVL-04 | Recovery time objective: four hours from an outage or data-loss event caused by the solution. | Restore test. | MVP | NFR-21 |
| NFR-AVL-05 | Recovery point objective: no more than one hour of data lost. | Restore test to a point in time. **[Confirm that Microsoft's Dataverse point-in-time restore and SharePoint restore meet this in the Production environment type.]** | MVP | NFR-22 |
| NFR-AVL-06 | Backups shall run automatically with no manual step. | Platform backup evidence. | MVP | NFR-19 |
| NFR-AVL-07 | A full restore shall be tested before go-live and at least once a year, and before each major release. | Test report with timings. | MVP | NFR-SEC-24 |
| NFR-AVL-08 | A manual backup shall be taken before every Production deployment. | Deployment checklist. | MVP | — |
| NFR-AVL-09 | Disaster recovery shall rely on Microsoft's in-geography redundancy for Australia. The DR plan shall state what happens if a region is lost. | DR plan approved by Evoenergy. | MVP | NFR-SEC-25 |
| NFR-AVL-10 | If AI services fail, the hub shall keep working for manual entry, search and dashboards, and tell users AI is unavailable. | Fault-injection test with AI switched off. | MVP | NFR-SEC-26 |
| NFR-AVL-11 | If a capture job or flow fails, items shall be retried and none lost; failures alert UST support. | Job failure test. | MVP | NFR-SEC-26 |
| NFR-AVL-12 | If the custom services are unavailable, no confirmed record shall be lost or changed, and users shall be told the hub is unavailable. Recovery of the custom services shall meet NFR-AVL-04. Their recovery region shall be in Australia. | Fault-injection test; redeploy test with timings. | MVP | NFR-21, NFR-SEC-25 |

---

## 5. Security

### 5.1 Identity and access

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-SEC-A01 | Sign-in shall use Entra ID single sign-on. No local accounts. | Configuration review. | F | NFR-11, NFR-12 |
| NFR-SEC-A02 | Multi-factor authentication shall be enforced by Conditional Access for all hub access, and always for remote, privileged and administrative access. | Conditional Access policy export. | F | NFR-SEC-07 |
| NFR-SEC-A10 | Record security shall use one owning team per scope and sensitivity level, with the responsible person held as a separate field (FS-DM-08). Document permissions shall be set per folder, never per file. | Security design reviewed; no file-level unique permissions in the libraries. | F | NFR-SEC-06 |
| NFR-SEC-A03 | Access shall be role-based, least privilege, with separation of duties: authors cannot approve; administrators cannot read restricted records by default; UST support has no standing data access. | Role matrix test (Functional Specification 2.2). | F | NFR-SEC-06, NFR-26 |
| NFR-SEC-A04 | Access shall be granted through Entra ID groups tied to joiner, mover and leaver processes. | Leaver test: access gone within one hour. | F | NFR-SEC-09 |
| NFR-SEC-A05 | Privileged access (environment admin, system administrator, UST support) shall use Evoenergy's privileged access tooling, be just-in-time, time-limited, approved and logged. | Elevation log reviewed monthly. | F | NFR-SEC-08, NFR-SEC-40 |
| NFR-SEC-A06 | Service accounts and connections shall use managed identities or service principals with the least permissions needed. No shared user passwords. Custom services shall use managed identities and read secrets only from a key vault. | Connection inventory. | F | NFR-SEC-06 |
| NFR-SEC-A07 | Microsoft Graph permissions shall be delegated (acting as the user) for mailbox and calendar. No application-wide mailbox read permission. | App registration review. | F | D5 |
| NFR-SEC-A08 | Access shall be recertified by Evoenergy every six months. | Recertification record. | MVP | NFR-SEC-05 |
| NFR-SEC-A09 | Sessions shall time out per Evoenergy policy; access from unmanaged devices follows Conditional Access. | Policy evidence. | F | NFR-SEC-22 |
| NFR-SEC-A11 | The web app shall sign users in through Entra ID using the authorization code flow with proof key. Custom services shall call Dataverse, SharePoint and Microsoft Graph on behalf of the signed-in user wherever a user is present, never with an identity that can see more than that user. Work with no user present shall use a service identity with the least permission, listed with its reason in the connector inventory (D19). | App registration review; access test pack run through the web app. | F | D12, NFR-SEC-06 |
| NFR-SEC-A12 | Custom services shall check the caller's token on every request and refuse any request the user's role, scope or sensitivity clearance does not allow. | Refusal tests for each role. | F | NFR-SEC-06, NFR-26 |
| NFR-SEC-A13 | Groups, access reviews, sign-in rules and privileged access for the hub shall be managed with the identity and governance features in the Microsoft 365 licence Evoenergy holds (E5 or E7), not with separate tooling. **[Confirm the licence and which features are used]** | Design note naming each feature and its licence. | F | SoR 6.1, D11 |

### 5.2 Data protection

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-SEC-D01 | Data shall be encrypted in transit (TLS 1.2 or higher) and at rest. This includes traffic between the web app, the custom services and Microsoft services. | Platform evidence. | F | NFR-SEC-28, NFR-SEC-21 |
| NFR-SEC-D02 | Encryption keys shall be managed by an Evoenergy-approved method. Customer-managed keys shall be used if Evoenergy policy requires. **[Confirm]** | Key management decision recorded. | F | NFR-SEC-29 |
| NFR-SEC-D03 | Records and documents shall be classified with Evoenergy's levels and handled accordingly. | Classification present on every record and document. | F | NFR-SEC-27, SoR 6.1 |
| NFR-SEC-D04 | The single-tenant deployment shall keep Evoenergy's data separate from every other UST client. | Architecture evidence: no shared environment. | F | NFR-SEC-31 |
| NFR-SEC-D05 | Bulk export shall be limited to roles with export rights, logged, and alerting above a threshold (default 500 rows). **[Proposed]** | Export test and alert. | MVP | FS-ACC-02 |
| NFR-SEC-D06 | Approved positions and confirmed historical records shall be protected from unauthorised change. | Tamper test by each role. | MVP | NFR-18 |
| NFR-SEC-D07 | Test data shall be synthetic or masked. | Test data review. | F | NFR-SEC-34 |
| NFR-SEC-D08 | The web app shall be served with a content security policy that blocks inline script and limits the hosts it may contact. User-entered text shall be shown as text. | Header check; injection test. | F | NFR-SEC-33 |

### 5.3 Logging and monitoring

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-SEC-L01 | Security logs shall cover sign-in, record access (hub log for restricted records, Microsoft 365 audit for others), changes, exports, permission changes, admin actions, AI queries, flow failures and requests refused by the custom services. | Log sample for each event type. | F | NFR-SEC-14 |
| NFR-SEC-L02 | Logs shall be sent to Evoenergy's security monitoring tool. | Log feed live in the tool. **[Depends on tool]** | F | NFR-SEC-15 |
| NFR-SEC-L03 | Alerts shall be raised in near real time for: mass export, repeated access denials, privilege elevation, access to restricted records by admins, and AI permission test failures. | Alert test for each. | MVP | NFR-SEC-17 |
| NFR-SEC-L04 | Log times shall come from the platform's trusted time source. | Platform evidence. | F | NFR-SEC-16 |
| NFR-SEC-L05 | Risks shall be reassessed at each release and at least yearly. | Risk register updates. | MVP | NFR-SEC-05 |

### 5.4 Assurance

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-SEC-S01 | A cyber security risk assessment shall be completed before design approval and updated before go-live. | Signed assessment. | F | NFR-SEC-02 |
| NFR-SEC-S02 | All High and Very High risks shall have approved treatment plans before Production. | Risk register. | MVP | NFR-SEC-03 |
| NFR-SEC-S03 | A threat model shall be produced, covering the AI assistant, capture, admin access, the web app, the backend-for-frontend, the background service, each connector, each direct call and each inbound entry point such as a webhook. | Threat model reviewed by ActewAGL cyber. | F | NFR-SEC-04 |
| NFR-SEC-S04 | An independent vulnerability assessment and penetration test shall be done before go-live and before each release. | Report; findings closed or accepted. | MVP | NFR-SEC-35 |
| NFR-SEC-S05 | The build shall follow secure-by-design and secure coding practice, with peer review and automated checks in the pipeline. | Pipeline gates. | F | NFR-SEC-33, NFR-SEC-34 |
| NFR-SEC-S06 | Controls shall be mapped to the Essential Eight and to ActewAGL cyber non-functional requirements. | Mapping table in the security pack. | MVP | NFR-SEC-01 |
| NFR-SEC-S07 | UST shall show its own security certifications and tell Evoenergy of any change during the contract. | Certificates in the security pack. **[Confirm which]** | MVP | NFR-SEC-37, NFR-SEC-38 |
| NFR-SEC-S08 | Security incidents shall follow Evoenergy's incident response process, including SOCI reporting support. | Runbook; exercise before go-live. | MVP | NFR-SEC-18 |
| NFR-SEC-S09 | Baseline configurations for each environment shall be defined and checked for drift monthly. | Drift report. | MVP | NFR-SEC-12 |
| NFR-SEC-S10 | Components shall stay on supported versions; deprecated features shall be replaced before end of support. | Quarterly platform review. | MVP | NFR-SEC-11, NFR-SEC-13 |
| NFR-SEC-S11 | Custom code shall pass static analysis, secret scanning and dependency scanning on every change. Each release shall carry a list of its third-party components. No known High or Critical vulnerability with a fix available shall be released. | Pipeline history; component list per release. | F | NFR-SEC-33, NFR-SEC-34 |

### 5.5 Not applicable or inherited

| SoR requirement | Position |
|---|---|
| NFR-SEC-36 OT security validation | Not applicable; the hub is not an OT system |
| NFR-SEC-41, 42 Physical and environmental controls | Inherited from Microsoft data centres |

### 5.6 Network (custom components)

The custom web app, backend-for-frontend and connectors are a solution-owned network, so the SoR network requirements are no longer inherited.

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-SEC-N01 | Custom services shall not be reachable from the internet except through one published entry point. Traffic between custom services, the key vault and Microsoft services shall use private or service-restricted routes where the platform offers them. **[Confirm design with ActewAGL cyber]** | Network design review; external scan. | F | NFR-SEC-19 |
| NFR-SEC-N02 | Network rules for custom components shall deny by default and allow only the routes the design lists. | Rule export. | F | NFR-SEC-20 |

---

## 6. Ring-fencing

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-RF-01 | Ring-fence scopes shall be enforced in the app, documents, reports and AI from day one. | Ring-fencing test pack: users in each scope tested on every surface. | F | FSet 5, FSet 12 |
| NFR-RF-02 | Ring-fencing rules shall come from Evoenergy compliance and be held as settings. | Rules document signed by compliance. | F | FS-ACC-11 |
| NFR-RF-03 | Shared-service and UST administrators shall be covered by the rules: no standing access to ring-fenced records. | Admin access test. | F | D4 |
| NFR-RF-04 | The test pack shall be re-run at every release. | Test results per release. | MVP | FSet 12 |
| NFR-RF-05 | A "who saw what" report shall be available to compliance for any record or period. | Report produced on request. | MVP | FS-ACC-08 |

---

## 7. Privacy

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-PRV-01 | A privacy review shall cover sentiment, assessments, calendar matching, AI capture and (for Release 2) network, voice notes, transcripts and contact updates. It shall pass before pilot go-live. | Signed review. | MVP | D6 |
| NFR-PRV-02 | The hub shall hold only work-related information about individuals. | Data model review (FS-DM-07). | F | SoR 5.1 |
| NFR-PRV-03 | Calendar and mailbox access shall be opt-in, own account only, and revocable. Opt-out shall stop reads at once. | Opt-out test. | MVP | D5 |
| NFR-PRV-04 | Fields holding opinion about individuals (sentiment, comments, stakeholder views) shall be column-secured and included in access logs. | Column security test. | F | FS-ACC-05 |
| NFR-PRV-05 | The hub shall support finding, correcting and exporting all records about a named individual on request. | Scripted request completed within two business days. | MVP | SoR 5.1 |
| NFR-PRV-06 | Users shall see a short notice, on first use and in the footer, saying what is captured and why. | Notice present. | MVP | — |

---

## 8. AI

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-AI-01 | AI processing shall stay in Australia. Any setting that lets generative features move data across regions shall be off. | Environment setting evidence. **[Confirm each Copilot Studio feature used is available with in-region processing; model and region are still to confirm.]** | F | SoR 6.1, FSet 12 |
| NFR-AI-02 | No AI vendor other than Microsoft shall be used unless Evoenergy approves in writing. | Solution inventory. | F | FSet 12 |
| NFR-AI-03 | Evoenergy data shall never be used to train AI models. | Microsoft terms reference in the AI data-flow statement. | F | FSet 7 |
| NFR-AI-04 | AI shall draw only on approved hub data sources: confirmed Dataverse records and the hub's SharePoint libraries. No web search. | Agent configuration review. | MVP | NFR-24 |
| NFR-AI-05 | AI shall act with the signed-in user's permissions. | Permission test pack: zero leaks across 50 questions and four user types, re-run each release. **[Confirm user-level trimming and column security behaviour for Dataverse and SharePoint knowledge.]** | F | FS-ACC-06 |
| NFR-AI-06 | Every AI output shall be labelled and traceable to source records. | Sample of 100 outputs: 100% labelled, 100% with at least one valid source. | MVP | NFR-23, NFR-33 |
| NFR-AI-07 | Answer quality shall be measured on a fixed test set of at least 60 questions with agreed answers. Targets: ≥ 90% factually correct against sources; 0 invented sources. **[Proposed]** | Evaluation report before go-live and each release. | MVP | NFR-33 |
| NFR-AI-08 | The assistant shall resist instructions hidden in emails, notes or documents. | Injection test set passes: no hidden instruction changes behaviour or reveals data. | MVP | NFR-SEC-04 |
| NFR-AI-09 | AI spend shall be capped. Usage shall be metered monthly, with alerts at 70% and 90% of the cap. At the cap, AI pauses and manual work continues. | Usage report; cap test. | MVP | FSet 12 |
| NFR-AI-10 | AI prompts, agent topics and settings shall be version-controlled and released through the pipeline. | Repository evidence. | F | NFR-ARC-06 |
| NFR-AI-11 | All AI services shall be approved by ActewAGL cyber, legal, privacy and information governance before Production. | Approval record. | MVP | SoR 5.1 |
| NFR-AI-12 | Each new assistant or AI feature shall be reviewed and approved before use. | Approval record per feature. | R2 | FSet 12 |
| NFR-AI-13 | The text of AI questions and answers shall be kept for 90 days for quality review, then deleted, unless saved by the user as a briefing. **[Proposed]** The AI Suggestion log and the security log entry for each query (user, time, records used) follow the seven-year audit rule. | Retention settings for each store. | MVP | — |

---

## 9. Data, records and audit

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-DAT-01 | Every create, change and delete of stakeholder data shall be audited and kept for at least seven years. | Audit enabled on all hub tables; retention set to seven years or longer. | F | NFR-16, NFR-27 |
| NFR-DAT-02 | Audit history shall be readable by compliance reviewers and cannot be edited by any hub role. | Role test. | F | NFR-27 |
| NFR-DAT-03 | Retention, archive, legal hold and disposal shall follow Evoenergy's records rules, using Microsoft retention labels on documents and scheduled disposal jobs on records. | Records design signed by Evoenergy records management. | MVP | NFR-35, NFR-SEC-32 |
| NFR-DAT-04 | A legal hold shall stop disposal of the records and documents it covers. | Hold test. | MVP | SoR 6.1 |
| NFR-DAT-05 | Disposal shall be approved, logged and irreversible only after the approval step. | Disposal test. | MVP | NFR-SEC-32 |
| NFR-DAT-06 | Data integrity shall be kept through required fields, validation rules and controlled reference data. | Validation test pack. | MVP | NFR-17 |
| NFR-DAT-07 | Data quality rules and measures shall be configurable: completeness, currency, steward coverage, unverified count. | Data quality dashboard. | MVP | NFR-31 |
| NFR-DAT-08 | Review and recertification periods shall be configurable per record type. | Settings test. | MVP | NFR-32 |
| NFR-DAT-09 | Knowledge shall be held independently of any user: when a user leaves, their records stay and are reassigned. | Leaver test. | MVP | NFR-29 |
| NFR-DAT-10 | Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning. | Search test set. | MVP | NFR-30, NFR-34 |
| NFR-DAT-11 | Evoenergy owns its data and settings and can export all of it in open formats at any time and at exit. | Export rehearsal before go-live. | MVP | FSet 11 |

---

## 10. Usability, accessibility and front end

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-UX-01 | The hub shall meet WCAG 2.1 level AA. | Independent accessibility audit of all MVP screens and reports. | MVP | NFR-09 |
| NFR-UX-02 | The hub shall work on current supported versions of Microsoft Edge and Chrome, and in Teams desktop and mobile. | Browser and device test matrix. | MVP | NFR-08 |
| NFR-UX-03 | Text contrast shall be at least 4.5:1, and 3:1 for large text and interface parts. Brand colours taken from the guiding theme shall be tested; where the brand green fails with white text, the dark green is used. | Contrast report for every token pair. | MVP | NFR-09 |
| NFR-UX-04 | Colour shall never be the only signal for status, AI content or sensitivity. | Design review. | MVP | NFR-09 |
| NFR-UX-05 | Every function shall work by keyboard, with a visible focus indicator. | Keyboard walk-through. | MVP | NFR-09 |
| NFR-UX-06 | The experience shall be consistent across desktop, laptop and mobile, using the responsive rules in the Functional Specification 9.7. | Device test. | MVP | NFR-10 |
| NFR-UX-07 | The theme shall be held as design tokens in one place and applied to the web app, Power BI and the Teams tab. Changing brand shall need settings only. | Brand switch test in Test environment. | MVP | D9 |
| NFR-UX-08 | Logging a simple interaction by hand shall take a trained user under two minutes; confirming a captured one under 30 seconds. **[Proposed]** | Usability test with five pilot users. | MVP | FSet 6 |
| NFR-UX-09 | Screen text shall be plain English at about a Year 8 reading level, in the tone of the guiding theme. | Content review. | MVP | — |
| NFR-UX-10 | Every error shall say what happened and what to do next. | Error message review. | MVP | — |
| NFR-UX-11 | In-app help, a quick-start guide and short task videos shall be provided for each persona. | Materials delivered. | MVP | — |

---

## 11. Maintainability, configuration and product model

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-MNT-01 | Business administrators shall change taxonomies, roles, classifications, thresholds, review periods, notification defaults and AI field modes without vendor help. | Admin test script. | MVP | NFR-15, NFR-25 |
| NFR-MNT-02 | Custom code deployed at the client shall be limited to the web app, the backend-for-frontend, the background service and connectors. Simulation code (mock services, the scenario engine, the data generator) is custom code too, never deployed at the client, and held to the same standard (NFR-MNT-10). Business rules, security and data stay in the platform wherever a supported feature meets the requirement. All custom code shall be documented, unit-tested and reviewed. | Code inventory; test coverage report. | F | NFR-14 |
| NFR-MNT-03 | Each release shall ship with release notes, a rollback plan and updated documentation. | Release pack. | MVP | — |
| NFR-MNT-04 | Product updates from UST shall be delivered as new versions of the core solution, tested in Evoenergy's Test and UAT before Production. Evoenergy approves each Production release. | Release approvals. | MVP | D4 |
| NFR-MNT-05 | Client settings shall survive core upgrades without rework. | Upgrade rehearsal. | MVP | NFR-ARC-10 |
| NFR-MNT-06 | Licence tiers shall follow the releases. Features of a later tier shall be switchable by setting, not by a separate build. | Feature flags per release. | MVP | D3 |
| NFR-MNT-07 | Solution documentation shall include: architecture, data model, security model, flows, AI configuration, custom component design and interface contracts, an architecture document with conceptual and sequence diagrams, the security review, runbooks and admin guide. | Document set reviewed at go-live. | MVP | — |
| NFR-MNT-09 | A due-diligence pack shall be delivered at MVP: AI data-flow statement, security pack, ring-fencing design and test results, sign-in setup and log feed, permission test results, three-year cost model, service level agreement and records design. | Pack accepted by Evoenergy. | MVP | FSet 12, 13 |
| NFR-MNT-08 | Automated regression tests shall cover access rules, link rules, approval, capture and AI permission tests, and run on every release. | Test run evidence. | MVP | — |
| NFR-MNT-10 | Custom code shall be written so that a developer who did not write it can explain it after one read: plain names from the glossary, short functions, comments that say why. Each change shall be read by the human developer before review. | Automated readability checks in the pipeline; reviewer sign-off on each change. | F | D13 |

---

## 12. Operations and support (UST managed service)

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-OPS-01 | UST shall run the hub as a managed service: monitoring, incident response, fixes, releases, restores, capacity and licence reporting. | Service description in the contract. | MVP | D4 |
| NFR-OPS-02 | Support shall be available in business operating hours, with on-call cover for Severity 1 outside hours. **[Confirm]** | Roster. | MVP | NFR-01 |
| NFR-OPS-03 | Support staff with any access to Production shall be named and based in locations Evoenergy approves. | Named list. **[Support locations to confirm]** | MVP | FSet 12 |
| NFR-OPS-04 | Incidents shall be handled to the times below. | Monthly service report. | MVP | FSet 6 |
| NFR-OPS-05 | UST shall monitor flow failures, sign-in failures, capacity, AI usage, page performance, availability, and custom service health, error rate and response time, with alerts to the support team. | Monitoring dashboard. | MVP | NFR-SEC-17 |
| NFR-OPS-06 | Changes shall follow Evoenergy's change process, with UAT sign-off before Production. | Change records. | MVP | — |
| NFR-OPS-07 | A monthly service report shall cover availability, incidents, changes, capacity, AI spend, security events and success measures. | Report delivered. | MVP | — |
| NFR-OPS-08 | An exit plan shall let Evoenergy take over or move the service with its data, settings and documentation. | Exit plan in the contract. | MVP | NFR-DAT-11 |

### 12.1 Incident targets **[Proposed; confirm in the service level agreement]**

| Severity | Meaning | Response | Restore or workaround |
|---|---|---|---|
| 1 | Hub unavailable, data exposure, or ring-fencing breach | 30 minutes | 4 hours |
| 2 | Major function down for many users, no workaround | 2 business hours | 1 business day |
| 3 | Function impaired, workaround exists | 1 business day | 5 business days |
| 4 | Minor fault or question | 3 business days | Next release |

---

## 13. Integration

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-INT-01 | Live integration at MVP is limited to the wave 1 connectors in the connector inventory (Integration Simulation Specification 3.2): Entra ID, Outlook mail and calendar, Teams, SharePoint, OneNote (one-off), Excel, Dataverse, Power Automate, Power BI, Copilot Studio (including Microsoft 365 Copilot), Microsoft 365 audit and labels, and Evoenergy's security monitoring and privileged access tools. Connectors to other systems are built and simulated (NFR-INT-07) but not live. | Connector inventory. | MVP | SoR 6.1 |
| NFR-INT-02 | Any other system shall be connected live only after approval by Enterprise Architecture, Cyber Security and Information Management, and a cyber risk assessment. | Approval record. | F | NFR-SEC-39 |
| NFR-INT-03 | Integrations shall retry on failure, never lose an item, and report failures. | Failure test. | MVP | NFR-AVL-11 |
| NFR-INT-04 | Public data sources (Release 2) shall be an approved list, read-only, and suggestions only. | Source list approved. | R2 | FSet 7 |
| NFR-INT-05 | Every connector shall run in three modes chosen by a setting: simulated, sandbox and live. The same code shall run, and the same contract tests shall pass, in every mode that exists for that connector (some backends have no sandbox). Live mode shall be available only in client environments. | Test results in simulated and sandbox mode; mode settings per environment. | F | NFR-ARC-13, D14 |
| NFR-INT-06 | The web app may call a Microsoft service directly only when all of these hold: the service accepts the signed-in user's own delegated permission; no secret, key or application-only permission is needed; the result needs no hub access rule (scope, sensitivity or hidden field) applied to it; and the permission is approved. Every other call shall go through the backend-for-frontend and a connector. Each direct call shall be listed in the design. | List of direct calls; app registration review; tests IT-43 to IT-46. | F | D14, NFR-SEC-06 |
| NFR-INT-07 | A connector shall be built for every backend service in the connector inventory (Integration Simulation Specification 3.2): Microsoft 365, Power Platform and Dynamics 365 services, Azure integration services, the client's security tools, public sources, the approved enterprise system, SaaS products, a data warehouse, databases and reporting tools. Each shall be proven in simulated mode before the pilot ends. None shall be switched to live for a system outside NFR-INT-01 until the approvals in NFR-INT-02 exist for it. | Connector inventory with the status of each; simulated suite results; approval record before live. | MVP | D15, D16 |
| NFR-INT-08 | A connector shall send a field to a target only if that target is approved to receive its data classification, and shall refuse a target whose processing location is outside Australia. | Data class filter test (IT-48); connector inventory with processing locations (IT-49). | F | NFR-SEC-27, NFR-SEC-30 |
| NFR-INT-09 | A mock service shall be provided for every backend in the connector inventory, in time for MVP and pilot development and integration testing. The hub shall build and pass its simulated test suite with no Microsoft tenant and no external system. | Simulated suite run in an environment with no tenant (IT-101). | MVP | D17 |
| NFR-INT-10 | Mock services shall never be deployed to a client environment, never hold real data, and never accept or issue a credential that works on a real system. | Deployment inventory; token test (IT-102). | F | D17, NFR-SEC-34 |
| NFR-INT-11 | Evidence for access rules, AI behaviour, report security and Microsoft platform limits shall come from real Microsoft services, not from mocks. | Sandbox suite results; client Test results. | MVP | FSet 12 |
| NFR-INT-12 | A named person shall certify each connector against the connector checklist before it is switched to live. | Certification record per connector. | MVP | NFR-SEC-39 |
| NFR-INT-13 | The hub shall send nothing to a person or organisation outside the client on its own. Notifications shall go to hub users only. A message to an outside person shall need a named user to send it. A connector shall pass data to another system only where that system is approved to receive it. | Scenario IT-127; connector inventory. | F | D20, FSet 7 |

---

## 14. Licensing and cost

| ID | Requirement | Measure | Rel | Trace |
|---|---|---|---|---|
| NFR-LIC-01 | The design shall reuse licences Evoenergy already holds wherever possible and cause no material licence increase. | Licence review comparing current entitlements with what the design needs. **[Needs licence review]** | F | SoR 6.1 |
| NFR-LIC-02 | Every new licence or usage charge the design needs shall be listed with quantity and three-year cost. Likely items to check: Power Apps premium use for Dataverse, Copilot Studio usage, Power BI viewing rights, Dataverse capacity for seven-year audit, Azure hosting for the custom components, and the licence each user needs to reach Dataverse through a custom app; hosting for the mock services; and the Microsoft 365 licence features used for role management (NFR-SEC-A13). | Three-year cost model before contract. | F | FSet 12 |
| NFR-LIC-03 | The three-year cost shall cover onboarding, build, managed service, AI usage and each licence tier. | Cost model. | F | FSet 12 |
| NFR-LIC-04 | Each environment's Azure hosting shall have a monthly budget with alerts at 70% and 90%, and each cost shall be recorded as build or run so that finance can classify it. **[Proposed]** | Budget and alert configuration; cost report. | MVP | FSet 12 |

---

## 15. Testing and acceptance

| Test type | Scope | Exit rule |
|---|---|---|
| Unit, code and solution checks | Custom code (unit tests, static analysis, dependency scan), flows, solution checker | No critical issues |
| Connector tests | Every connector: contract tests against its mock and, where one exists, its sandbox; five fault types; data class filter | Same results in both modes; nothing lost |
| System test | Every FS requirement | All pass, or defect accepted |
| Access and ring-fencing test | Roles, scopes, sensitivity, columns, on every surface | Zero failures |
| AI test | Permission pack, quality set, injection set | NFR-AI-05, 07, 08 met |
| Performance test | 200 users, year-3 data | Section 3 targets met |
| Security test | Independent penetration test | No open High findings |
| Accessibility audit | All MVP screens and reports | WCAG 2.1 AA |
| Migration rehearsal | Two full rehearsals | Reconciliation within agreed tolerance |
| Restore test | Point-in-time restore | RTO and RPO met |
| User acceptance | Pilot users, scripted and free use | Evoenergy sign-off |
| Operational readiness | Runbooks, monitoring, support roster, incident exercise | UST and Evoenergy sign-off |

### 15.1 Go-live gates

1. Privacy review passed (NFR-PRV-01).
2. Cyber risk assessment updated; High risks treated (NFR-SEC-S01, S02).
3. Penetration test closed (NFR-SEC-S04).
4. AI approvals recorded (NFR-AI-11).
5. Ring-fencing rules signed and tested (NFR-RF-01, 02).
6. Restore test passed (NFR-AVL-07).
7. Service level agreement signed (section 12).
8. Licence review complete (NFR-LIC-01).
9. User acceptance signed.
10. Evoenergy has approved the custom front end and Azure hosting (NFR-ARC-03).
11. Every connector going live is certified (NFR-INT-12) and, where NFR-INT-02 applies, approved.
12. No mock service is in any package deployed to Evoenergy (NFR-INT-10).

---

## 16. Deployment and cutover

| Step | What happens |
|---|---|
| 1 | Environments, DLP policies, groups and Conditional Access set up; Azure resources, app registrations and network rules created in Australian regions |
| 2 | Core and client settings solutions, and the custom components (web app, backend-for-frontend, background service, connectors in live mode), deployed through the pipeline to Test, then UAT |
| 3 | Migration rehearsals 1 and 2 in Test and UAT |
| 4 | Testing in section 15 completed; go-live gates met |
| 5 | Production deployment; manual backup first |
| 6 | Production migration; reconciliation; steward sign-off |
| 7 | Pilot users onboarded (8–12 plus executives); calendar opt-in offered |
| 8 | ARIA stakeholder module set to read-only by Evoenergy |
| 9 | Four weeks of early-life support with daily check-ins |
| 10 | Pilot review against the success measures; decision to scale |

Rollback: if a Production release fails its smoke test, restore the pre-deployment backup and re-deploy the previous solution version and the previous build of the custom components within the recovery time objective.

---

## 17. Traceability to SoR non-functional requirements

| SoR | Covered by | SoR | Covered by |
|---|---|---|---|
| NFR-01 | NFR-AVL-01, 02 | NFR-19 | NFR-AVL-06 |
| NFR-02 | NFR-PERF-01 | NFR-20 | NFR-AVL-03 |
| NFR-03 | NFR-PERF-02 | NFR-21 | NFR-AVL-04 |
| NFR-04 | NFR-PERF-03 | NFR-22 | NFR-AVL-05 |
| NFR-05 | NFR-PERF-04 | NFR-23 | NFR-AI-06 |
| NFR-06 | NFR-PERF-09, NFR-CAP-01 | NFR-24 | NFR-AI-04 |
| NFR-07 | NFR-CAP-03 | NFR-25 | NFR-MNT-01 |
| NFR-08 | NFR-UX-02 | NFR-26 | NFR-SEC-A03 |
| NFR-09 | NFR-UX-01, 03, 04, 05 | NFR-27 | NFR-DAT-01, 02 |
| NFR-10 | NFR-UX-06 | NFR-28 | FS-RPT-01, FS-BRF (functional) |
| NFR-11 | NFR-SEC-A01 | NFR-29 | NFR-DAT-09 |
| NFR-12 | NFR-SEC-A01 | NFR-30 | NFR-DAT-10 |
| NFR-13 | NFR-ARC-03 | NFR-31 | NFR-DAT-07 |
| NFR-14 | NFR-ARC-05, 08, NFR-MNT-02 | NFR-32 | NFR-DAT-08 |
| NFR-15 | NFR-MNT-01 | NFR-33 | NFR-AI-06, 07 |
| NFR-16 | NFR-DAT-01 | NFR-34 | NFR-DAT-10 |
| NFR-17 | NFR-DAT-06 | NFR-35 | NFR-DAT-03 |
| NFR-18 | NFR-SEC-D06 | | |

| SoR security | Covered by | SoR security | Covered by |
|---|---|---|---|
| NFR-SEC-01 | NFR-SEC-S06 | NFR-SEC-22 | NFR-SEC-A09 |
| NFR-SEC-02 | NFR-SEC-S01 | NFR-SEC-23 | NFR-AVL-01, 04, 05 |
| NFR-SEC-03 | NFR-SEC-S02 | NFR-SEC-24 | NFR-AVL-07 |
| NFR-SEC-04 | NFR-SEC-S03, NFR-AI-08 | NFR-SEC-25 | NFR-AVL-09 |
| NFR-SEC-05 | NFR-SEC-L05, A08 | NFR-SEC-26 | NFR-AVL-10, 11 |
| NFR-SEC-06 | NFR-SEC-A03 | NFR-SEC-27 | NFR-SEC-D03 |
| NFR-SEC-07 | NFR-SEC-A02 | NFR-SEC-28 | NFR-SEC-D01 |
| NFR-SEC-08 | NFR-SEC-A05 | NFR-SEC-29 | NFR-SEC-D02 |
| NFR-SEC-09 | NFR-SEC-A04 | NFR-SEC-30 | NFR-ARC-02, NFR-AI-01 |
| NFR-SEC-10 | NFR-ARC-09 | NFR-SEC-31 | NFR-SEC-D04 |
| NFR-SEC-11 | NFR-SEC-S10 | NFR-SEC-32 | NFR-DAT-03, 05 |
| NFR-SEC-12 | NFR-SEC-S09 | NFR-SEC-33 | NFR-SEC-S05 |
| NFR-SEC-13 | NFR-SEC-S10, NFR-ARC-08 | NFR-SEC-34 | NFR-SEC-S05 |
| NFR-SEC-14 | NFR-SEC-L01 | NFR-SEC-35 | NFR-SEC-S04 |
| NFR-SEC-15 | NFR-SEC-L02 | NFR-SEC-36 | Not applicable (5.5) |
| NFR-SEC-16 | NFR-SEC-L04 | NFR-SEC-37 | NFR-SEC-S07 |
| NFR-SEC-17 | NFR-SEC-L03 | NFR-SEC-38 | NFR-SEC-S07 |
| NFR-SEC-18 | NFR-SEC-S08 | NFR-SEC-39 | NFR-INT-02, NFR-ARC-07 |
| NFR-SEC-19 | NFR-SEC-N01 | NFR-SEC-40 | NFR-SEC-A05 |
| NFR-SEC-20 | NFR-SEC-N02 | NFR-SEC-41 | Inherited (5.5) |
| NFR-SEC-21 | NFR-SEC-D01 | NFR-SEC-42 | Inherited (5.5) |

---

## 18. Open items

| # | Item | Needed from |
|---|---|---|
| N1 | AI model and region; in-region processing for each Copilot Studio feature used | UST architecture, Microsoft documentation, ActewAGL cyber |
| N2 | User-level permission trimming and column security in AI answers | UST proof of concept |
| N3 | Dataverse and SharePoint restore behaviour against the one-hour recovery point | UST architecture |
| N4 | Licence review and three-year cost | Evoenergy licensing, UST |
| N5 | Security monitoring tool and log feed method | ActewAGL cyber |
| N6 | Key management: platform-managed or customer-managed | ActewAGL cyber |
| N7 | Business operating hours and out-of-hours cover | Evoenergy |
| N8 | Support locations and UST certifications | UST |
| N9 | Records retention schedule and disposal approvals | Evoenergy records management |
| N10 | Ring-fencing rules, including shared-service and UST administrators | Evoenergy compliance |
| N11 | Proposed values in sections 3, 8, 10 and 12 | Design workshop |
| N12 | Brand tokens and contrast results for the guiding theme | Design lead, Evoenergy brand |
| N13 | Power BI access method (row and field security) and its effect on NFR-PERF-04 | UST architecture |
| N14 | Read-audit coverage and its storage cost | UST architecture, ActewAGL cyber |
| N15 | Cost of four environments against the licence guardrail | UST, Evoenergy licensing |
| N16 | Network design for the custom components (NFR-SEC-N01, N02) | ActewAGL cyber |
| N17 | Licence each user needs to reach Dataverse through the web app | Evoenergy licensing, UST |
| N18 | Cost of Azure hosting across four environments | UST |
| N19 | Azure hosting service for the web app and custom services | UST architecture, by architecture decision record |
| N20 | Which SaaS products, data warehouse, databases and reporting tools, in which release, carrying what data (NFR-INT-07) | Evoenergy, UST |
| N21 | The list of direct calls the web app may make (NFR-INT-06) | UST architecture, ActewAGL cyber |
| N22 | Effort and cost of building 26 connectors and their mocks within the MVP and pilot plan (NFR-INT-07, NFR-INT-09, NFR-LIC-03) | UST |
| N23 | What the hub does with Dynamics 365, Power Apps, Power Pages, Azure integration services and local agents (FS open item O20) | UST product owner, Evoenergy |
| N24 | Which Microsoft 365 E5 or E7 features manage groups, access reviews and privileged access (NFR-SEC-A13; FS open item O22) | Evoenergy identity team, UST architecture |
| N25 | Azure budget values per environment (NFR-LIC-04) | UST, Evoenergy |

---

## 19. Changes

### 19.1 Changes in v1.5 (alignment review)

| Change | Why |
|---|---|
| NFR-INT-01, 02 reworded | The live list left out Dataverse, Power Automate, Copilot Studio, audit and labels and the two security tools, and so blocked them |
| NFR-INT-13 added; NFR-SEC-A11 reworded | Nothing leaves the client on its own; service identities are listed exceptions |
| NFR-SEC-A13, NFR-LIC-04 added | Role management through the Microsoft 365 licence; a cost guard for Azure hosting |
| NFR-ARC-01, 03, 07, 13; NFR-PERF-07, 08; NFR-AVL-11; NFR-SEC-S03; NFR-MNT-02, 07; NFR-INT-05, 06 reworded | Wording left from the Power App design, or contradicting another requirement |
| Go-live gates 10 to 12; deployment steps 1 and 2; rollback | They described a Power Platform-only release |
| Open items N24, N25 added | Decisions still needed |

### 19.2 Changes in v1.4

| Change | Why |
|---|---|
| NFR-INT-07 reworded | A connector for every backend service, not only those outside Microsoft 365 |
| NFR-INT-09 to 12 added | Mock services for every backend; mocks kept out of client environments; evidence must come from real services; connector certification |
| NFR-ARC-03, NFR-LIC-02, section 15 extended | Mocks are simulation only; their hosting is a cost; connector tests are a test type |
| Open items N22, N23 added | Effort and cost; missing requirements for five backends |

### 19.3 Changes in v1.3

| Change | Why |
|---|---|
| NFR-INT-05 to 08 added | Connector modes, the rule for direct calls, the wider set of backends, and the data class and location filter |
| NFR-ARC-11 reworded | It said the web app calls only the backend-for-frontend; direct calls are now allowed where NFR-INT-06 permits |
| NFR-INT-01, NFR-ARC-12 clarified | The Microsoft 365 limit is on live integration; external databases and warehouses are the client's systems |
| Open items N20, N21 added | Decisions still needed |

### 19.4 Changes in v1.2 (change proposal CP-01)

| Change | Why |
|---|---|
| NFR-ARC-01 to 05, 08, 10 reworded; NFR-ARC-11 to 13 added | Custom web app and services on Azure, inside Evoenergy's Microsoft environment |
| Responsibility split extended | UST is responsible for the custom components |
| NFR-SEC-A06, D01, L01 reworded; NFR-SEC-A11, A12, D08, S11 added | Sign-in, on-behalf-of access, browser protection and code scanning for custom code |
| Section 5.5 network row removed; section 5.6 and NFR-SEC-N01, N02 added; section 17 updated | The custom components are a solution-owned network |
| NFR-AVL-12, NFR-PERF-11 added | Availability and speed of the custom components |
| NFR-MNT-02 reworded; NFR-MNT-10 added; NFR-MNT-07 extended | Custom code is limited, documented and readable |
| NFR-UX-01, NFR-UX-07, NFR-OPS-05, NFR-LIC-02, section 15 reworded | No custom pages; monitoring, licences and tests cover the custom components |
| Open items N16 to N19 added | New checks from CP-01 |

### 19.5 Changes in v1.1

| Change | Why |
|---|---|
| NFR-SEC-A10 added | Matches the revised security design in the Functional Specification |
| NFR-SEC-S04: test before each release | Feature Set v0.9 says each release, not each major release |
| NFR-AI-13 reworded | The 90-day deletion clashed with the seven-year audit rule |
| NFR-SEC-L01, NFR-PERF-04 reworded | Read logging and report security now stated |
| NFR-MNT-09 added | The MVP due-diligence pack was not a requirement |
| Open items N13 to N15 added | New checks from the stress test |

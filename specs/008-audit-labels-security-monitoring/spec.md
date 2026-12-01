# Feature Specification: Audit, Labels, Security Monitoring and Privileged Access

**Feature Branch**: `sdd/F-008`

**Created**: 2026-12-01

**Status**: Draft for G3 re-approval (G2 approved 2026-12-01; approval record `governance/approvals/008-audit-labels-security-monitoring/G2.yaml`; plan feedbacks 1 and 2 of 2026-12-01 applied; see the Gate status line)

**Input**: User description: "Feature F-008 - Audit, labels, security monitoring and privileged access. Create the feature with --number 8 --short-name audit-labels-security-monitoring. Describe WHAT is wanted and why, never how it is built. Brief: The hub reads audit events and applies sensitivity and retention labels (CON-12), sends security events to the client's monitoring tool (CON-13), and gives UST support access only through a requested, time-limited elevation (CON-14, FS-ACC-10). Includes a mock for each. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated."

**Reading of the brief**: The brief asks for a seed for each mock in this feature. The baseline says that the security monitoring and privileged access tools (CON-13, CON-14) "receive events and requests; they are not seeded, and they are the only exceptions to SYN-SEED-01". This spec therefore gives a seed only to the audit and labels mock (CON-12). The other two mocks get pack-built test inputs instead (FR-034). This follows the order of authority (baseline over brief) and is not a conflict between two approved sources. **Source**: Synthetic Data Specification v1.3, section 8.3; A4 rule 1.

**Observed starting point**: `data/synthetic/seeds/sys-010.json`, built by F-003 for CON-12, holds 18 generic working-thread items. It holds no audit events and no document labels. The other two mocks have no files. This feature replaces the generic CON-12 items with the content the baseline names.

## Clarifications

### Session 2026-12-01

- Headless clarify run (no person available to answer), security focus, under `prompts/clarify-headless.md`. Five new questions, Q6 to Q10, were added to `clarifications-pending.md`, each with options and a recommended default.

### Decisions at G2 (spec feedback 1, 2026-12-01)

Every decision below was made by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001. Date: 2026-12-01. Source: `review/spec-feedback-1.md`.

| ID | Decision | Applied in |
|---|---|---|
| D-Q1 | Option A. F-008 builds the whole elevation lifecycle, the hub's own record of each elevation and the check "does this support administrator hold an active elevation now?". F-009 makes the support group change in the identity mock, uses the check to admit or refuse, and proves IT-24, IT-36 and IT-74 end to end. A person adds F-008 to F-009's `depends_on`. | FR-001, FR-006; Scope coverage |
| D-Q2 | Option A. The hub forwards the Microsoft 365 audit events it reads through CON-12 to the monitoring tool through CON-13, in every mode. | FR-016; US2-11 |
| D-Q3 | Option A. The monitoring mock holds the security-channel message on the alert record and its status page. F-032 delivers it to the Teams mock once that exists; a person adds this to F-032's brief. | FR-014; US2-8 |
| D-Q4 | Option A. F-034 (Administration) adds the page that shows the access report; a person adds this to F-034's brief. | FR-008; Scope coverage |
| D-Q5 | Option A. Records retention, legal hold and disposal (NFR-DAT-03 records design, NFR-DAT-04, NFR-DAT-05, IT-25) go to a new feature, which the product owner adds at the next replanning. That new feature is the carrier. | Scope coverage |
| D-Q6 | Option A. Support roles are a list held as a setting. Each role names the scopes and sensitivity levels it opens. A request for a role not on the list is refused. | FR-002; US1-2, US1-11, US1-12 |
| D-Q7 | Option A. An approver is a member of an approver group named in a setting. A member of the support group can never approve, even if they are also in the approver group. The spec says "client approver" and names no client. | FR-003; US1-4, US1-5, US1-13 |
| D-Q8 | Option A. A request over the maximum duration is refused when it is submitted. The clock starts on approval: the elevation ends at the approval time plus the requested minutes. A request that is not approved within its requested duration, counted from submission, lapses and gives no access. | FR-004; US1-4, US1-7, US1-14, US1-15; Edge Cases; SC-004 |
| D-Q9 | Option A. If the monitoring tool is down when an approval arrives, the elevation starts. Its events wait and are delivered after recovery, with none lost. The hub's own record holds every step meanwhile. | FR-007; US1-16 |
| D-Q10 | Option B. The retention period for elevation records is a setting, seven years by default. Nobody can change or delete an entry (NFR-DAT-02). Only compliance reviewers read them. | FR-008; US1-17 |
| D-CLS | SYS-010, SYS-011 and SYS-012 are each an approved target for `security` data, as `integration-catalogue.yaml` v2.7.0 lists. This is the compliance owner's decision on the conflict with the handling table of the Data Classification and Privacy Standard v2.4.0 ("Security monitoring tool only"). Correcting the standard's wording is open item OI-1. | FR-011, FR-027; Data and classification |
| D-LBL | A sensitivity or retention label on a document is general record metadata, visible to anyone who may see the record. The `security` class is kept for logs and elevation records only. | FR-019, FR-021; Data and classification |
| D-PLT | The audit and labels seed holds 20 access plants, as section 9.6 of the Synthetic Data Specification reads. | FR-036; SC-007 |
| D-ADM | This feature covers UST support administrators for NFR-SEC-A05 and NFR-RF-03. Environment administrators are carried by F-011 (access groups and just-in-time elevation in the hosting profile). System administrators and shared-service administrators are open item OI-2, for the product owner at the next replanning. | FR-001; Scope coverage |
| D-ALR | Where an alert rule needs a value the SIM 5.2 event format has no field for, the value is carried in the `detail` field. No field is added to the baseline format. Each rule says which administrator, if any, it means. | FR-013; US2-5 to US2-7, US2-12 |

### Decisions at G2 (spec feedback 2, 2026-12-01)

Every decision below was made by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001. Date: 2026-12-01. Source: `review/spec-feedback-2.md`.

| ID | Decision | Applied in |
|---|---|---|
| D-Q11 | Option A. The hub sends every elevation step to the monitoring tool through CON-13, from its own record and what it reads through CON-14. The privileged access mock does not send to the monitoring mock. The rule that the client's tool must not also forward the same events, or that a dedupe rule is needed, goes in the CON-14 connector specification. | FR-007, FR-025, FR-028; US1-2, US1-4, US1-18, US4-15 |
| D-OI3 | Option A. The label identifier is general, and SYS-010 is an approved target for it. The catalogue change is a person's edit to a human-owned file, to be made before G3 (open item OI-3). FR-019 and FR-027 agree. | FR-019, FR-027; Data and classification; Integration touchpoints |
| D-APR | Approval rules are enforced by the hub, not only trusted from the tool. When the hub reads an approval through CON-14, it gives access only if the approver is a member of the approver group, is not a member of the support group, and the approval arrived before the request lapsed. Any other approval gives no access and is recorded as a security event. The hub's check (FR-001) depends on it. | FR-001, FR-003, FR-004, FR-030; US1-5, US1-13, US1-15 |

No question is open and no clarification marker remains.

## User Scenarios & Testing

### User Story 1 - UST support reaches business records only through an approved, time-limited elevation (Priority: P1)

A UST support administrator sometimes needs to see business records to fix a problem. The client must stay in control: the administrator has no standing access, asks for access with a role, a reason and a duration, a client approver decides, and the access ends on time even if the tool that removes it fails. Compliance can later see every elevation, who approved it, what it opened and for how long.

**Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05, NFR-RF-03 @ Non-Functional Specification v1.5; SIM section 5.3, IT-24, IT-74 @ Integration Simulation Specification v1.5; CON-14.

**Why this priority**: UST runs the hub as a managed service (FS decision D4). Without this control, the service provider would hold standing access to ring-fenced, restricted records. **Source**: FS-ACC-10, D4 @ Functional Specification v1.5; NFR-RF-03 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** (owner: test lead; due G3) — Using the pack's support administrators and a simulated client approver, run each request outcome against the privileged access mock: approve, refuse, role not on the list, over the maximum, no approval, lapse, expiry, early end, failed removal and a monitoring outage. Then compare the access report with the steps played.

**Acceptance Scenarios**:

1. **Given** a UST support administrator with no approved elevation, **When** the hub checks whether that person holds an active elevation, **Then** the answer is no. **Source**: FS-ACC-10; NFR-RF-03.
2. **Given** a support administrator, **When** they request an elevation giving a role on the support role list, a reason and a duration in minutes no longer than the maximum, **Then** the request is recorded as awaiting approval, gives no access, and the hub sends a security event for the request through CON-13, which reaches the monitoring mock. **Source**: SIM 5.3 interface and behaviour; FS-ACC-10; D-Q6; D-Q8; D-Q11.
3. **Given** a request with no reason or no duration, **When** it is submitted, **Then** it is not accepted and the caller is told which item is missing. **Given** a reason of 500 characters after trimming, **Then** it is accepted; **given** one of 501, **Then** it is refused naming the reason and nothing is recorded. **Proposal** P-03 (owner: security lead; due G3), derived from SIM 5.3 interface (user, role, reason, minutes) and FS-ACC-10 ("requested ... logged"); the baseline does not state the refusal.
4. **Given** a request for 60 minutes awaiting approval, **When** a client approver approves it in the privileged access mock, **Then** the elevation starts at the approval time, the hub records its start and its approved end (the approval time plus 60 minutes), the mock records the support group addition that F-009 applies to the identity mock, and the hub sends a privilege-elevation event through CON-13, on which the monitoring mock raises a privilege-elevation alert. The hub gave access only after it checked the approver and the approval time (US1-5, US1-13, US1-15). **Source**: SIM 5.2 rules, SIM 5.3 behaviour; IT-24; NFR-SEC-L03; D-Q1; D-Q7; D-Q8; D-Q11; D-APR.
5. **Given** a request awaiting approval, **When** a member of the support group tries to approve it in the mock, including the requester and including a member who is also in the approver group, **Then** the mock refuses the approval, the request stays unapproved, and the mock logs the attempt (the privileged access tool logs each refused attempt, FR-003). That the hub sees the logged attempt and sends it to the monitoring tool is **Proposed**, in US1-20. **Given** the privileged access mock is set to let such an approval through (the mock's approval check switched off, to prove the hub does not trust the tool), **When** the hub reads that approval through CON-14, **Then** the hub refuses it: the hub's check answers no, no elevation starts, and the refusal is recorded as a security event that reaches the monitoring mock. **Source**: FS-ACC-10 (approved by the client); D-Q7; D-APR.
6. **Given** a request awaiting approval, **When** a client approver refuses it, **Then** no access is given and the refusal is logged and reaches the monitoring mock. **Source**: SIM 5.3 interface (deny) and behaviour ("every step is sent to the SIEM mock").
7. **Given** the privileged access mock is set so that the approval never arrives, **When** the requested duration passes, counted from submission, **Then** the request lapses, no access was ever given, and the request shows that it lapsed without approval. **Source**: SIM 5.3 fault modes; FS-ACC-10; D-Q8.
8. **Given** an active elevation, **When** its approved end time passes, **Then** the hub's check answers no from that time, the end is logged, and the monitoring mock's status page shows the elevation and its end. **Source**: IT-24; SIM section 8 showcase step 12.
9. **Given** an active elevation and the privileged access mock set so that removal fails, **When** the approved end time passes, **Then** the hub's check still answers no from that time, and the failed removal is logged and reaches the monitoring mock. **Source**: SIM 5.3 fault modes ("access must still expire by the hub's own check"); IT-74; NFR-SEC-A05.
10. **Given** an active elevation, **When** it is ended before its approved end, **Then** the hub's check answers no from that moment and the early end is logged. **Source**: CON-14 ("requests, checks and ends an elevation") @ SIM section 3.2.
11. **Given** elevations played over a period, including refused, lapsed and over-maximum requests, **When** the compliance reviewer asks for the access report for that period, **Then** every elevation is listed with requester, approver, role, the scopes and sensitivity levels the role opened, reason, requested duration, actual start, approved end and actual end. Each refused, lapsed or over-maximum request is listed with its outcome. **Source**: FS-ACC-10 acceptance ("Access report shows every elevation with approver and duration"); NFR-SEC-A05 measure ("Elevation log reviewed monthly"); FS section 2.2 (Compliance Reviewer: audit and access reports); D-Q6.
12. **Given** a support role list setting that names two placeholder roles, **When** a support administrator requests an elevation for a role not on the list, **Then** the request is refused when it is submitted, gives no access, and the refusal is logged. **Source**: D-Q6.
13. **Given** a request awaiting approval, **When** a person who is not in the approver group named in the setting tries to approve it in the mock, **Then** the mock refuses the approval, the request stays unapproved, and the attempt is logged. **Given** the mock is set to let such an approval through, **When** the hub reads it through CON-14, **Then** the hub refuses it: the hub's check answers no, no elevation starts, and the refusal is recorded as a security event that reaches the monitoring mock. **Source**: D-Q7; D-APR.
14. **Given** a maximum duration setting of M minutes, **When** a support administrator requests M + 1 minutes, **Then** the request is refused when it is submitted, the requester is told the maximum, and the refusal is logged. A request for exactly M minutes is accepted. **Source**: D-Q8; A-02.
15. **Given** a 60-minute request submitted at minute 0, **When** a client approver approves it at minute 50, **Then** the elevation runs from minute 50 to minute 110. **When**, instead, the approval arrives at minute 60 or at minute 61, **Then** the request has already lapsed (minute 60 is the end of the window, so it is too late), the mock refuses the approval, and no access is given. **Given** the mock is set to let a late approval through, **When** the hub reads it through CON-14 at minute 61 by its own clock (the tool's timestamp is kept as evidence only, FR-003), **Then** the hub refuses it: the hub's check answers no, no elevation starts, and the refusal is recorded as a security event that reaches the monitoring mock. **Source**: D-Q8; D-APR.
16. **Given** the monitoring mock is down, **When** a client approver approves a request, **Then** the elevation starts, the hub's own record holds the request, the approval and the start, and every one of those events reaches the monitoring mock after it recovers, with none lost. **Source**: D-Q9; IT-70; NFR-INT-03.
17. **Given** elevation records, **When** any hub role, including a hub administrator and a support administrator during an elevation, tries to change or delete an entry, **Then** the attempt is refused and logged. A person who is not a compliance reviewer and asks for the access report is refused. With no value set, the retention period reads seven years. **Source**: D-Q10; NFR-DAT-02.
18. **Given** a full elevation played through the suite (request, approval, start, end), **When** the monitoring mock's received events are read, **Then** each step arrived once, each with the hub as its `source`, and the privileged access mock sent nothing to the monitoring mock. The privilege-elevation alert was raised once. **Source**: D-Q11; P-07; SIM 5.2 rules.
19. **Given** an active elevation whose role opens named ring-fence scopes and sensitivity levels, **When** the hub's check is asked about that support administrator, **Then** the answer is yes and carries exactly those scopes and levels. With two overlapping elevations the answer carries the union of both. With no active elevation the answer is no and carries no scope or level. **Source**: FS-ACC-10; D-Q6; D-Q1; P-05; plan feedback 1 (CHK004).
20. **Proposed** (until the baseline is changed, CR-F008-04; **Proposal** P-16). **Given** an approval attempt that the privileged access mock refused (a support group member, someone outside the approver group, or the requester), **When** the hub next reads the mock's refused attempts through CON-14, **Then** one `access.denied` event for the approver reaches the monitoring mock, with detail `action=approve_elevation` and the refusal code, and a second read sends nothing more for the same attempt. **Given** an attempt the mock stamped earlier than the time of the hub's last read but made visible after it, **When** the hub next reads with the cursor it stored, **Then** that attempt is still listed and its event is sent once. **Source**: FS-ACC-10; D-Q7; plan feedback 1 (CHK005); plan feedback 2 (D-CUR).

### User Story 2 - The client's security team sees the hub's security events and alerts (Priority: P1)

The client's security team watches every system in one monitoring tool. The hub must send it every kind of security event without losing any, even when the tool is down. The tool must raise alerts for the patterns the baseline names. In the simulation, a mock stands in for that tool and runs the same alert rules.

**Source**: NFR-SEC-L01, NFR-SEC-L02, NFR-SEC-L03 @ Non-Functional Specification v1.5; SIM section 5.2, IT-19, IT-23, IT-70 @ Integration Simulation Specification v1.5; CON-13.

**Why this priority**: Security logging to the client's tool is a Foundation requirement. The MVP alerts depend on it, and so does the due-diligence evidence (SIM section 12: "Security event samples and alert tests (IT-19, IT-23, IT-24)"). **Source**: NFR-SEC-L02 (release F), NFR-SEC-L03 (MVP) @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** (owner: test lead; due G3) — Send one pack-built event of each type through the monitoring connector, then the alert-threshold sequences and the negative cases. Then repeat with the monitoring mock down and throttled, and compare the mock's received events and alerts with the answer key.

**Acceptance Scenarios**:

1. **Given** one event of each of the ten types (`signin`, `record.read`, `record.change`, `record.export`, `access.denied`, `permission.change`, `admin.action`, `privilege.elevated`, `ai.query`, `flow.failed`), **When** the hub sends them, **Then** each arrives once at the monitoring mock with its time, source, type, user, scope, sensitivity, record reference, result and detail. The user is the acting account's directory identifier, not a work email. **Source**: SIM 5.2 event format and types; IT-23; NFR-SEC-L01; spec feedback 1 (user identifier).
2. **Given** an event about a record that holds restricted content, an opinion field or work details of a stakeholder, **When** the event is sent, **Then** the monitoring mock receives the record's identifiers and access metadata only. Its record of received fields holds no field of any class except `security`. **Source**: Data Classification and Privacy Standard v2.4.0, handling table and DC-08; SIM-MCK-10; NFR-INT-08.
3. **Given** the monitoring mock is down for 30 minutes, **When** events occur during that time, **Then** they wait, and every one arrives after the mock recovers; none is lost. **Source**: IT-70; NFR-INT-03.
4. **Given** the monitoring mock is throttled (HTTP 429 with a retry time), **When** events are sent, **Then** the connector waits at least the retry time before trying again, and every event arrives. **Source**: SIM-MCK-05; SIM-CON-05.
5. **Given** the export threshold setting at its default of 500 rows, **When** the mock receives a `record.export` event whose detail carries a row count of 501, **Then** a mass-export alert is raised. An export of 500 rows raises none. With the setting changed to 1,000, an export of 501 rows raises none and one of 1,001 rows raises an alert. **Source**: SIM 5.2 rule ("Mass export (over 500 rows)"); NFR-SEC-D05 (default 500 rows); IT-19; D-ALR.
6. **Given** five access-denied events for one user within ten minutes, **When** the mock receives them, **Then** a repeated-denial alert is raised. Four denials in ten minutes raise none, and neither do five denials spread over more than ten minutes. **Source**: SIM 5.2 rule ("five access denials by one user in ten minutes"); NFR-SEC-L03.
7. **Given** four events: a `privilege.elevated` event whose detail marks the start of an elevation; a `record.read` event at the Ministerial – restricted level whose detail names the actor's administrator role (a UST support administrator during an elevation, or a hub administrator); an `ai.query` event whose detail marks a permission-test failure; and a `flow.failed` event, **When** the mock receives each, **Then** each raises its own alert. **Source**: SIM 5.2 rules; NFR-SEC-L03; NFR-AI-05 (alerting); IT-36 (alert part); D-ALR.
8. **Given** an alert is raised, **When** a tester looks at the mock, **Then** an alert record exists naming the rule and the events that triggered it, and the alert record and the status page hold the security-channel message the mock would send. **Source**: SIM 5.2 output; D-Q3.
9. **Given** events received over a period, **When** a tester asks the mock for events of a given type, user and time window, **Then** exactly the matching events are returned. **Source**: SIM 5.2 interface (events filtered by type, user, from, to; alerts).
10. **Given** the monitoring tool's processing location is recorded as outside Australia, **When** someone tries to enable the connector, **Then** it cannot be enabled. **Source**: NFR-INT-08; SIM-MCK-11; IT-49.
11. **Given** Microsoft 365 audit events the hub has read through CON-12, **When** the simulated suite runs, **Then** the hub forwards each of them through CON-13, and each arrives once at the monitoring mock. The audit and labels mock sends nothing to the monitoring mock itself. **Source**: SIM section 3 diagram (audit to SIEM); SIM 5.2 ("Receives ... Microsoft 365 audit events"); IT-23; D-Q2.
12. **Given** four events that each miss one condition of a single-event rule: a `record.read` event at the Ministerial – restricted level whose detail names no administrator role; a `record.read` event by a hub administrator at the General level; an `ai.query` event with no permission-test failure in its detail; and a `privilege.elevated` event whose detail marks a step other than the start, **When** the mock receives each, **Then** none raises an alert. **Source**: SIM 5.2 rules; NFR-SEC-L03; D-ALR; P-07 (privilege-elevation alert on the start only).
13. **Given** a refused call, such as a request for an elevation by a user who is not a support administrator or an attempt to change an elevation record, **When** the hub sends the `access.denied` event, **Then** the monitoring mock receives it with the door that was tried and the identifier of the refused call in its detail (`door=<door>;requestId=<id>`), and no field is added to the SIM 5.2 format. An `access.denied` event with a door and no request identifier, or the reverse, is refused before it is queued. **Source**: SIM 5.2 event format; SIM retail-side probe (`probe.attempt`); plan feedback 1 (F-043 need); **Proposal** P-17.

### User Story 3 - The hub reads Microsoft 365 audit events and reads and applies labels (Priority: P2)

Reads of ordinary records are logged by Microsoft 365 audit, not by the hub. The hub must read those audit events so compliance can see who saw what. Documents must carry the sensitivity and retention labels that match their records, so the hub must be able to list and apply those labels.

**Source**: CON-12 @ SIM section 3.2; SIM 5.16 (audit and labels row); IT-113 @ Integration Simulation Specification v1.5; FS-ACC-08 @ Functional Specification v1.5; Synthetic Data Specification v1.3, content type 25.

**Why this priority**: The "who saw what" report (F-006) and document labelling (F-007, F-024) depend on these operations, but they are their own features. This story supplies the operations they use. **Source**: features.yml F-006, F-007, F-024 descriptions.

**Independent Test**: **Proposal** (owner: test lead; due G3) — Start the audit and labels mock from its seed, read the audit events and compare them with the answer key. Then apply a sensitivity and a retention label to a seeded document and read them back.

**Acceptance Scenarios**:

1. **Given** the audit and labels mock started from its seed, **When** the hub reads audit events through CON-12, **Then** it receives the seeded reads, changes, exports, permission changes and administrator actions, each with its scope and sensitivity, and they match the answer key. **Source**: IT-113; content type 25; SYN-SEED-02.
2. **Given** the mock, **When** the hub lists labels, **Then** the sensitivity labels returned map one to one to the hub's sensitivity levels (default General, Sensitive, Ministerial – restricted), and the retention labels are listed. **Source**: SIM 5.16 ("list labels"); DC-04 @ Data Classification and Privacy Standard v2.4.0; FS-ACC-04.
3. **Given** a seeded document, **When** the hub applies a sensitivity label and a retention label to it, **Then** reading the document's labels back returns exactly those labels. **Source**: IT-113 ("a label is applied"); CON-12 ("reads and applies sensitivity and retention labels").
4. **Given** a sensitivity label that is not in the mapping to the hub's sensitivity levels, **When** the hub tries to apply it, **Then** the request is refused and the document's labels do not change. **Proposal** P-04 (owner: security lead; due G3), derived from DC-04 (one-to-one mapping); the baseline does not state the refusal.
5. **Given** a caller that the seed does not permit to read audit events, **When** it asks for them, **Then** it is refused. **Given** the 20 access plants in the seed, **When** each is read by the caller it is permitted to and by the caller it is not, **Then** each is returned to the first and not to the second. **Source**: SIM-MCK-16; SYN-SEED-02; Synthetic Data Specification 9.6 (access plants, 20); D-PLT.
6. **Given** the audit and labels mock is throttled or returns the same event twice, **When** the hub reads audit events, **Then** the connector waits at least the retry time, and each event is taken once; none is lost. **Source**: SIM-M365-02; SIM-MCK-05; NFR-INT-03.
7. **Given** a seeded document and two seeded callers, one who may see the document's record and one who may not, **When** each reads the document's labels, **Then** the first receives them and the second is refused as not found. **Source**: D-LBL; SIM-MCK-16; SIM-CON-04 (not found).
8. **Given** audit events read through CON-12, **When** a caller who is not permitted to read them asks the mock for them, **Then** the mock refuses (US3-5). **When** a send to an AI target is prepared, **Then** no audit event is sent, because SYS-009 and SYS-018 do not list `security` as an approved class, and the data-class filter refuses it (US4-11). The hub-screen half of FR-021, that only compliance reviewers see audit events, is tested with the feature that builds the screen, not here. **Source**: FR-021; D-CLS; integration-catalogue.yaml v2.7.0 (SYS-009, SYS-018).

### User Story 4 - Developers and testers run all three connectors with no tenant, on data from the pack (Priority: P1)

The team builds and tests these connectors on a laptop and in the build pipeline, with no tenant and no internet, against mocks that behave like the real tools. The data comes from the synthetic data pack, and every connector test has a known right answer.

**Source**: NFR-INT-09 @ Non-Functional Specification v1.5; SIM-MCK-13 to SIM-MCK-18, SIM-CON-08, IT-101 @ Integration Simulation Specification v1.5; SYN-SEED-01 to SYN-SEED-05, SYN-KEY-06 @ Synthetic Data Specification v1.3.

**Why this priority**: Wave 1 connectors must be proven in simulated mode before the MVP integration test (SIM 3.3), and later features build on these three. **Source**: SIM section 3.3.

**Independent Test**: **Proposal** (owner: test lead; due G3) — Run the one start command with the network to Microsoft blocked. Then run each connector's contract, fault, data-class and request-identifier tests and check the seed and answer key against the pack.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** the one start command runs, **Then** the audit and labels, monitoring and privileged access mocks are ready with the other mocks within five minutes. **Source**: SIM-MCK-14; IT-101; NFR-INT-09.
2. **Given** the pack, **When** the audit and labels seed is built, **Then** it is built by script from the pack. It holds the content type 25 audit events and the sensitivity of each document, and each item carries its scope, sensitivity, responsible person and who may see it. It records the pack version and keeps dates as offsets from T. **Source**: SYN-SEED-01 to SYN-SEED-04; Synthetic Data Specification 8.4 (CON-12 row); SYN-TIM-01.
3. **Given** a seed built from a different pack version, **When** the audit and labels mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04.
4. **Given** the audit and labels seed, **When** it is checked against the pack, **Then** it holds no item that is not in the pack, except its fault fixtures, its item counts match the pack, and each item's real-interface form has the same content and expected result as its seed form (FR-033). F-003's seed checks (SYN-CHK-15, SYN-CHK-16) still pass after F-003's generic items are replaced. **Source**: SYN-SEED-05; SYN-CHK-15; SYN-CHK-16; A-01 (F-003 dependency).
5. **Given** the monitoring and privileged access mocks, **When** the pack is built, **Then** neither has a seed. Their test inputs are built by script from the pack: security events of every type and elevation requests for every outcome in User Story 1. **Source**: Synthetic Data Specification 8.3 ("not seeded ... the only exceptions to SYN-SEED-01"); SYN-PRN-10; SYN-CHK-18.
6. **Given** any pack item used by a connector test in this feature, **When** the answer key is checked, **Then** it records which backends the item is seeded into (none for monitoring and privileged-access inputs) and the expected result of each connector test that uses it. The answer key is not loaded into the hub. **Source**: SYN-KEY-06; SYN-KEY-04.
7. **Given** each of the three mocks, **When** the fault fixtures are checked, **Then** each has one duplicate item and one malformed item, listed with the other fault fixtures and left out of the volume counts. **Source**: Synthetic Data Specification 9.6 (fault fixtures, 2 per mock); SYN-CHK-19.
8. **Given** each connector and its mock, **When** each fault mode is set in turn (down; slow, with a 10-second delay; throttled, HTTP 429; bad data; duplicate), **Then** the connector reports failures with the shared error list and loses no item. A malformed reply is rejected and reported, and a duplicate is taken once. **Given** a backend that keeps failing, **When** the connector has reached its stop-calling limit, **Then** it makes no call to that backend until the 30-second period has passed (FR-023). **Source**: SIM-MCK-05; SIM-CON-04; SIM-CON-05; SIM-CON-08; NFR-INT-03.
9. **Given** a simulation environment, **When** a connector's mode is set to live, **Then** the setting is refused. Changing one setting moves CON-12 between simulated and sandbox with no package change. **Source**: SIM-MCK-08; IT-41; IT-42; NFR-INT-05.
10. **Given** a call with a request identifier, **When** it passes through the connector to the mock, **Then** the same identifier is in the mock's request log. **Source**: SIM-MCK-12; IT-47.
11. **Given** a field whose data class the target is not approved to receive, **When** the connector sends to the mock, **Then** that field is not sent, and the mock's record of received fields confirms it. **Source**: SIM-MCK-10; SIM-CON-08; IT-48; NFR-INT-08.
12. **Given** a token issued for a real system, **When** it is presented to any of the three mocks, **Then** it is refused. A token issued by the mocks does not work against a real system. **Source**: SIM-MCK-04; SIM-MCK-18; SIM-M365-04; NFR-INT-10.
13. **Given** the items this feature adds to the pack, **When** they are checked, **Then** they are synthetic, marked as simulated data, use only people from the pack's screened cast, and contain no AI-written content. **Source**: SYN-PRN-01; SYN-SAF-01, SYN-SAF-10, SYN-SAF-11; SIM-PRN-08; WVR-002 (covers F-003 content only).
14. **Given** CON-12's contract tests, **When** a person runs them in sandbox mode against the simulation tenant (SIM section 4.1), **Then** they give the same results as in simulated mode. **Source**: SIM-MCK-09; IT-40; IT-115; NFR-INT-05. Sandbox runs are made by a person (AGENTS.md).
15. **Given** each connector's written specification, **When** a reviewer reads it, **Then** it states the operations, the permission used and why, the data classes it may send, its limits, how each backend error is handled, its modes, the target's processing location and what the simulation cannot prove. The CON-14 specification also states that the hub is the one sender of elevation events, that the client's tool MUST NOT also forward the same events (if it does, a dedupe rule keyed on the elevation request), and the approval checks the hub makes. **Source**: SIM-CON-02; SIM-CON-06; SIM-MCK-11; D-Q11; D-APR.
16. **Given** each mock, **When** a tester asks for its version, **Then** it states its own version and the version of the real interface it copies. **Source**: SIM-MCK-17.
17. **Given** the same pack configuration and seed, **When** the pack additions, the audit and labels seed and the monitoring and privileged-access test inputs are built twice, **Then** the two builds are identical. **Source**: SYN-PRN-07; SIM-DAT-04.

### Edge Cases

- **The monitoring tool is down for longer than 30 minutes**: events keep waiting and none is lost. The baseline sets no upper bound. **Source**: NFR-INT-03; IT-70.
- **The same security event is sent twice** (duplicate fault): the monitoring mock's duplicate fixture tests that the connector does not create a second copy of an event it already delivered. **Source**: SIM-MCK-05; Synthetic Data Specification 9.6.
- **An approval arrives at or after the end of the requested duration, counted from submission (submission plus the requested minutes)**: the request has already lapsed, so the approval is refused and no access is given (US1-15). An approval that arrives in time starts the clock: the elevation ends at the approval time plus the requested minutes. **Source**: D-Q8.
- **The approver is a member of the support group**, even if also in the approver group: refused, as in US1-5. **Source**: FS-ACC-10; D-Q7.
- **The monitoring tool is down when an approval arrives**: the elevation starts, and its events are delivered after recovery (US1-16). **Source**: D-Q9.
- **A required setting has no value** (the support role list, the approver group or the maximum duration): the rule fails closed. No request is accepted while the role list or the maximum has no value, and no approval gives access while the approver group has no value. The hub reports the missing setting. **Proposal** P-13 (owner: security lead; due G3). The retention period is the one setting with a default (seven years, US1-17).
- **The states are final**: a refused, lapsed or approval-refused request takes no later approval; an approval that arrives for an elevation that has already ended is refused and logged, and so is an end for an elevation that has already ended; a second request while one is awaiting approval is recorded separately and runs its own clock. **Proposal** P-14 (owner: security lead; due G3), derived from the state transitions in `data-model.md` section 8.
- **Two elevations for the same administrator overlap**: each is recorded and reported separately. The hub's check answers yes only while at least one approved elevation is within its time, and each elevation opens only what its own role opens. **Proposal** P-05 (owner: security lead; due G3), derived from FS-ACC-10 acceptance ("every elevation") and D-Q6.
- **The privileged access tool reports an elevation the hub has no request for**: the hub does not treat it as an active elevation, and it logs the mismatch. **Proposal** P-06 (owner: security lead; due G3), derived from FS-ACC-10 ("requested ... approved") and NFR-SEC-A05.
- **A label is applied to a document the hub does not hold**: refused as not found, using the shared error list. **Source**: SIM-CON-04.
- **A seed item has no scope, sensitivity, responsible person or "who may see it"**: the seed is not accepted as complete. **Source**: SYN-SEED-02.
- **The client's monitoring or privileged access product is named** (SIM open item Q6, NFR open items N5 and N24): the mock is reviewed and changed to copy that product's format. Until then it copies the SIM 5.2 and 5.3 formats. **Source**: SIM-MCK-17; SIM section 16 Q6.

## Requirements

### Functional Requirements

#### Privileged access (CON-14)

- **FR-001**: UST support administrators MUST have no standing access to business records. An approved elevation through the privileged access tool MUST be the only route to that access, and the hub MUST be able to tell whether a given support administrator holds an active elevation at a given time. The hub's check answers yes only for an approval the hub itself has accepted under the rules in FR-003 and FR-004; it does not rely on the tool's own check (D-APR). A yes also returns the ring-fence scopes and sensitivity levels that the active elevation's role opens (the union when elevations overlap, P-05). F-009 enforces them when it admits or refuses; this feature tests the returned value (plan feedback 1, CHK004). This feature covers UST support administrators. Environment administrators are carried by F-011; system administrators and shared-service administrators are open item OI-2 (D-ADM). Acceptance: US1-1, US1-5, US1-13, US1-15, US1-19. (src: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05, NFR-RF-03 @ Non-Functional Specification v1.5; CON-14 @ Integration Simulation Specification v1.5; D-ADM; D-APR)
- **FR-002**: A request for an elevation MUST carry the support administrator, the role, a reason and a duration in minutes. A request without any of these MUST NOT be accepted (**Proposal** P-03: the refusal is derived, not stated). The role MUST be one of the support roles in a list held as a setting, and each role on the list names the ring-fence scopes and sensitivity levels it opens. A request for a role not on the list MUST be refused when it is submitted. A reason is text that is not empty after trimming spaces and is at most 500 characters after trimming; a longer reason is refused, names the item and records nothing (**Proposal** P-03; limit decided by the product owner, plan feedback 2, D-RSN). The duration MUST be a whole number of minutes from 1 up to the maximum; zero, a negative or a non-whole value is refused when it is submitted (**Proposal** P-03). A request refused for a missing or malformed item is answered naming the item and records nothing, so the access report does not list it. An approved elevation opens only what its role names; the hub's check returns it (FR-001). Acceptance: US1-2, US1-3, US1-12, US1-19. (src: SIM 5.3 interface and behaviour @ Integration Simulation Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; D-Q6)
- **FR-003**: A request MUST be approved or refused only by a client approver: a member of the approver group named in a setting of the environment profile. A member of the support group MUST NOT be able to approve, even if they are also in the approver group; nor may anyone outside the approver group. The privileged access tool MUST log each refused attempt (the mock does, with an `attemptId`). The approver acts in the privileged access tool (the mock in simulation). The hub offers no approval operation; it reads the outcome through CON-14. **Proposed** (until the baseline is changed, CR-F008-04; **Proposal** P-16): the hub also reads the tool's refused approval attempts through CON-14 and sends each to the monitoring tool as an `access.denied` event for the approver, so the client's security team sees a self-approval attempt. The hub reads them page by page with an opaque cursor that the tool issues; the hub stores the last cursor it was given and passes it back, and no clock is compared, so an attempt the tool stamped earlier than the last read is still listed (plan feedback 2, D-CUR). SIM 5.3 has no such operation.

  The hub MUST enforce these rules itself and not only trust the tool. When the hub reads an approval through CON-14, it MUST give access only if the approver is a member of the approver group, is not a member of the support group, and the approval arrived before the request lapsed (FR-004). The arrival time is the hub's own clock at the moment the hub reads the approval through CON-14; the tool's own timestamp is kept in the record as evidence only and never decides (plan feedback 1, CHK003). The approver's group membership is not a field of SIM 5.3; that the tool reports it, with a timestamp kept as evidence, is **Proposal** P-10. Any other approval MUST give no access: the hub's check answers no, no elevation starts, and the refusal MUST be recorded as a security event (FR-007). This holds even when the tool's own check let the approval through. Acceptance: US1-4, US1-5, US1-6, US1-13, US1-20 (Proposed). (src: FS-ACC-10 @ Functional Specification v1.5; SIM 5.3 behaviour and interface, CON-14 "Requests, checks and ends an elevation" @ Integration Simulation Specification v1.5; BASELINE-MANIFEST decision 6; D-Q7; D-APR)
- **FR-004**: A request whose duration is over the maximum (a setting, A-02) MUST be refused when it is submitted, and the requester told the maximum. The approver only approves or refuses. An elevation MUST start at the approval time and end at the approval time plus the requested minutes. An approval is in time only if it arrives before the requested duration, counted from submission, has ended: an approval that arrives at or after submission plus the requested minutes is too late. The arrival time is the hub's clock when it reads the approval (FR-003). Because the clock starts at approval, access ends no later than 2M − 1 minutes after submission, where M is the requested minutes (approved in the last whole minute before submission plus M, then M more minutes; access itself lasts M minutes); the security lead accepted this bound as the meaning of "time-limited" in FS-ACC-10 on 2026-12-01 (plan feedback 1, CHK006). A request with no in-time approval MUST lapse and give no access. A too-late approval is refused, by the tool and again by the hub when it reads the approval with its arrival time (D-APR). The boundary is the G2 approval note of 2026-12-01 (`governance/approvals/008-audit-labels-security-monitoring/G2.yaml`). A refused request MUST give no access. The hub MUST be able to check an elevation's state and end it early. Acceptance: US1-4, US1-6, US1-7, US1-8, US1-10, US1-14, US1-15. (src: CON-14 "requests, checks and ends an elevation" @ SIM section 3.2; SIM 5.3 interface and fault modes @ Integration Simulation Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; D-Q8; D-APR)
- **FR-005**: The hub MUST keep its own record of each elevation's start and approved end. It MUST treat an elevation as ended from that time even when the privileged access tool fails to remove the access. Acceptance: US1-8, US1-9. (src: SIM 5.3 fault modes "access must still expire by the hub's own check", IT-74 @ Integration Simulation Specification v1.5; NFR-SEC-A05 @ Non-Functional Specification v1.5)
- **FR-006**: On approval the privileged access mock MUST record that the support administrator is added to the support group, and on the elevation's end that they are removed, as SIM 5.3 describes, and MUST show that state to a reader. F-009 applies the change to the identity mock, uses the check in FR-001 to admit or refuse, and proves IT-24, IT-36 and IT-74 end to end (D-Q1). Acceptance: US1-4, US1-8. (src: SIM 5.3 behaviour and real effect @ Integration Simulation Specification v1.5; D-Q1)
- **FR-007**: Every step of an elevation MUST be logged and sent to the monitoring tool: request, refusal at submission, approval, refusal, approval refused by the hub (FR-003, FR-004), lapse, start, end, early end and failed removal. The hub sends every step through CON-13, from its own record (FR-005) and from what it reads through CON-14. The privileged access mock sends nothing to the monitoring mock (D-Q11). Each step is a `privilege.elevated` event whose detail names the step, and whose record reference is the elevation request (**Proposal** P-07). If the monitoring tool is down when an approval arrives, the elevation MUST still start; its events wait and are delivered after recovery with none lost, and the hub's own record holds every step meanwhile (D-Q9). In live use the client's tool MUST NOT also forward the same events. If it does, the client MUST add a dedupe rule keyed on the elevation request, and that rule goes in the CON-14 connector specification (FR-025). Acceptance: US1-2, US1-4, US1-5, US1-6, US1-8, US1-9, US1-13, US1-15, US1-16, US1-18. (src: SIM 5.3 behaviour "Every step is sent to the SIEM mock"; SIM 5.2 "Receives" and event format; IT-24 "both logged" @ Integration Simulation Specification v1.5; FS-ACC-10 "logged" @ Functional Specification v1.5; D-Q9; D-Q11; D-ALR; D-APR)
- **FR-008**: The compliance reviewer MUST be able to get an access report for any period within the retention period. It lists every elevation with requester, approver, role, the scopes and sensitivity levels the role opened, reason, requested duration, actual start, approved end and actual end, and every refused, lapsed or over-maximum request with its outcome (a request refused for a missing or malformed item records nothing, FR-002). The hub appends each step as a new entry and works out the current outcome from them; it never updates an entry. Elevation records MUST be kept for the retention period, a setting that is seven years by default. The hub MUST NOT let anyone, including a hub administrator and a support administrator during an elevation, change or delete an entry. Only compliance reviewers MUST be able to read them. Shortening the retention setting never deletes an entry; what happens after the period is for the new records retention feature (D-Q5), and this feature deletes nothing. F-034 adds the page that shows the report (D-Q4). Acceptance: US1-11, US1-17. (src: FS-ACC-10 acceptance @ Functional Specification v1.5; NFR-SEC-A05 measure, NFR-DAT-01, NFR-DAT-02 @ Non-Functional Specification v1.5; FS section 2.2 Compliance Reviewer @ Functional Specification v1.5; D-Q4; D-Q10)

#### Security monitoring (CON-13)

- **FR-009**: The hub MUST send its security events to the client's monitoring tool through CON-13, covering all ten event types: `signin`, `record.read`, `record.change`, `record.export`, `access.denied`, `permission.change`, `admin.action`, `privilege.elevated`, `ai.query` and `flow.failed`. This feature provides the sending of each type. The action that produces each event belongs to the feature that owns that action (see Scope coverage). Acceptance: US2-1. (src: NFR-SEC-L01, NFR-SEC-L02 @ Non-Functional Specification v1.5; SIM 5.2 event types, IT-23 @ Integration Simulation Specification v1.5)
- **FR-010**: Each event MUST carry time, source, type, user, scope, sensitivity, record reference (table and identifier), result and detail, and no other field. The user MUST be the acting account's directory identifier, not a work email. A value an alert rule needs that the format has no field for MUST be carried in the detail (D-ALR). The detail is a list of `key=value` pairs separated by `;`. The keys are `step`, `rows`, `adminRole`, `permissionTest`, `origin`, `auditId`, `flowId`, `action`, `refusal`, `door` and `requestId`. A value matches `[A-Za-z0-9_.:-]` up to 64 characters, and the whole detail is at most 512 characters. Any other key or free text is refused before the event is queued. The values the rules read are `rows=<integer>` (`record.export`), `adminRole=ust_support_admin` or `adminRole=hub_admin` (`record.read`), `permissionTest=failed` (`ai.query`), `step=<step>` (`privilege.elevated`) and `origin=m365_audit;auditId=<id>` (forwarded audit events) (**Proposal** P-11; grammar in `data-model.md` section 3). An `access.denied` event for a refused call MUST carry `door=<door>` (the way in that was tried) and `requestId=<id>` (the identifier of the refused call) in its detail, both or neither refused, so that the retail-side probe (F-043) can match each refusal to its attempt; no field is added to the SIM 5.2 format (**Proposal** P-17). A refused approval attempt (FR-003) carries `action=approve_elevation` and `refusal=<code>`. A request's reason text is never a detail key and never leaves the hub; a detail carrying `reason=` is refused by the event builder and by the monitoring mock (plan feedback 3). Acceptance: US2-1, US2-5, US2-7, US2-13. (src: SIM 5.2 event format @ Integration Simulation Specification v1.5; D-ALR; spec feedback 1)
- **FR-011**: Events MUST carry record identifiers and access metadata only, never record content. The detail MUST NOT contain restricted content, an opinion field or a stakeholder's work details. Security events MUST be sent only to the client's monitoring tool (SYS-011). SYS-010, SYS-011 and SYS-012 are each an approved target for `security` data (D-CLS); the standard's handling-table wording "Security monitoring tool only" is open item OI-1. Acceptance: US2-2. (src: Data Classification and Privacy Standard v2.4.0, handling table and DC-08; NFR-INT-08, NFR-INT-13 @ Non-Functional Specification v1.5; SYS-010, SYS-011, SYS-012 data classes @ integration-catalogue.yaml v2.7.0; D-CLS)
- **FR-012**: No security event MUST be lost when the monitoring tool is unavailable, slow or throttled. Events MUST wait and be delivered after recovery, however long the outage lasts; the 30-minute outage is the tested case, and the baseline sets no upper bound. Acceptance: US2-3, US2-4. (src: IT-70, SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5)
- **FR-013**: The monitoring mock MUST raise an alert for each of these six rules. Values the SIM 5.2 format has no field for are carried in the detail (D-ALR).
  - **Mass export**: a `record.export` event whose detail carries a row count over the export threshold. The threshold is a setting, 500 rows by default. Any user; no administrator is meant.
  - **Repeated denials**: five `access.denied` events for one user within ten minutes. Any user; no administrator is meant. The ten minutes are counted from the first of the five. A sixth denial inside the same ten minutes raises no second alert; five denials starting after that window raise their own alert (**Proposal** P-15).
  - **Privilege elevation**: a `privilege.elevated` event whose detail marks the start of an elevation (**Proposal** P-07). The administrator meant is the UST support administrator being elevated.
  - **Administrator reading a restricted record**: a `record.read` event at the Ministerial – restricted level whose detail names the actor's administrator role. The administrators meant are a UST support administrator during an elevation (IT-36) and a hub administrator (FS section 2.2, SRIH Hub Administrator, "No access to restricted records by default"). `adminRole=ust_support_admin` is set only on a read made during an elevation; a support administrator outside an elevation is refused (FR-001) and produces no read event (P-11).
  - **AI permission-test failure**: an `ai.query` event whose detail marks a permission-test failure. No administrator is meant.
  - **Flow failure**: a `flow.failed` event. No administrator is meant.

  An event that misses a rule's condition MUST raise no alert under that rule. Acceptance: US1-4, US2-5, US2-6, US2-7, US2-12. (src: SIM 5.2 rules and event format, IT-36 @ Integration Simulation Specification v1.5; NFR-SEC-L03, NFR-SEC-D05, NFR-AI-05 @ Non-Functional Specification v1.5; FS section 2.2 @ Functional Specification v1.5; D-ALR)
- **FR-014**: Each alert MUST produce an alert record naming the rule and the events that triggered it. SIM 5.2 also names a Teams message to the simulated security channel: until the Teams mock exists, the monitoring mock MUST hold that message on the alert record and show it on its status page. F-032 delivers it to the Teams mock (D-Q3). Acceptance: US2-8. (src: SIM 5.2 output @ Integration Simulation Specification v1.5; features.yml F-032; D-Q3)
- **FR-015**: A tester MUST be able to find the events the monitoring mock received by type, user and time window, and list its alerts. Its status page MUST show an elevation and its end. Acceptance: US1-8, US2-9. (src: SIM 5.2 interface, SIM-MCK-07, SIM section 8 showcase step 12 @ Integration Simulation Specification v1.5)
- **FR-016**: Microsoft 365 audit events MUST reach the monitoring tool. The hub MUST forward the audit events it reads through CON-12 to the monitoring tool through CON-13, in every mode, each once. The audit and labels mock sends nothing to the monitoring mock itself. If the client later chooses a direct platform feed (NFR open item N5), that is a change request (D-Q2). Acceptance: US2-11. (src: SIM section 3 diagram, SIM 5.2 "Receives", IT-23 @ Integration Simulation Specification v1.5; NFR-SEC-L01, NFR-SEC-L02 @ Non-Functional Specification v1.5; NFR open item N5; D-Q2)

#### Audit and labels (CON-12)

- **FR-017**: The hub MUST read Microsoft 365 audit events through CON-12: reads, changes, exports, permission changes and administrator actions, each with its scope and sensitivity. Acceptance: US3-1. (src: CON-12, SIM 5.16, IT-113 @ Integration Simulation Specification v1.5; content type 25 @ Synthetic Data Specification v1.3; FS-ACC-08 @ Functional Specification v1.5)
- **FR-018**: The hub MUST be able to list the sensitivity and retention labels available. Sensitivity labels MUST map one to one to the hub's sensitivity levels (default General, Sensitive, Ministerial – restricted), and the mapping MUST be a setting. Acceptance: US3-2. (src: SIM 5.16 "list labels" @ Integration Simulation Specification v1.5; DC-04 @ Data Classification and Privacy Standard v2.4.0; FS-ACC-04 @ Functional Specification v1.5)
- **FR-019**: The hub MUST be able to apply a sensitivity label and a retention label to a document, and read a document's labels back. A label on a document is general record metadata: anyone who may see the document's record may see its labels, and anyone who may not is refused as not found (D-LBL). A label application sends only the document's identifier and the label's identifier. The label identifier is a `general` value, and SYS-010 is an approved target for it (D-OI3). `integration-catalogue.yaml` v2.7.0 lists only `security` for SYS-010. The base branch commit `bdacbb6` already lists `general` for SYS-010 and SYS-011; this branch does not yet include it. Adding `general` is therefore a merge of that commit into this branch, before implement (plan OD-5; open item OI-3), not a new edit. The data-class filter (FR-027) passes the label identifier once the merge is made. Deciding which label a document gets, and when, belongs to the document features. Acceptance: US3-3, US3-7. (src: CON-12 "reads and applies sensitivity and retention labels", IT-113 @ Integration Simulation Specification v1.5; NFR-DAT-03 @ Non-Functional Specification v1.5; DC-04 @ Data Classification and Privacy Standard v2.4.0; D-LBL)
- **FR-020**: A sensitivity label outside the mapping MUST be refused, leaving the document's labels unchanged (**Proposal** P-04: the refusal is derived, not stated). Acceptance: US3-4. (src: DC-04 @ Data Classification and Privacy Standard v2.4.0)
- **FR-021**: Audit events read through CON-12 MUST be treated as `security` data. They are visible in the hub only to compliance reviewers, are sent onward only to the monitoring tool (FR-016), and never appear in an AI answer. Labels are not `security` data (FR-019). Acceptance: US3-5, US2-11. (src: Data Classification and Privacy Standard v2.4.0, handling table; SYS-010 data classes @ integration-catalogue.yaml v2.7.0; D-CLS; D-LBL)

#### Connectors CON-12, CON-13 and CON-14

- **FR-022**: Each connector MUST offer the same small interface as every connector: a health check, a list of its operations, and the shared error list (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). Acceptance: US4-8. (src: SIM-CON-01, SIM-CON-04 @ Integration Simulation Specification v1.5)
- **FR-023**: Each connector MUST set a time limit on each call. It retries with growing waits, honours the retry time the backend gives, stops calling a backend that keeps failing for a set period, and loses no item. The values are: a time limit of 5 000 ms per call; up to three retries with growing waits from a base of 500 ms, with jitter; a 30 000 ms period after which calls stop while a backend keeps failing. Held as connector limits, not in this spec (**Proposal** R-16, `research.md`). Acceptance: US2-3, US2-4, US3-6, US4-8. (src: SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5)
- **FR-024**: Each connector's mode MUST be chosen by one setting, and a simulation environment MUST refuse live. CON-12 supports simulated, sandbox and live; its sandbox is the simulation tenant (SIM section 4.1), run by a person. CON-13 and CON-14 support simulated and live and have no sandbox (SIM section 3.2: "None [Q6]"); in this build they run simulated only. The addresses of the monitoring and privileged access tools MUST be settings in the environment profile. Acceptance: US4-9, US4-14. (src: SIM-MCK-08, SIM-PRN-04, SIM section 3.2 sandbox column, SIM section 10.2 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; BASELINE-MANIFEST decision 6)
- **FR-025**: Each connector MUST act as the service, with the least permission that does the job. It MUST have a written specification recording that permission and its reason, its operations, the data classes it may send, its limits, how each backend error is handled, its modes, its target's processing location and what the simulation cannot prove. It MUST also have a contract file for the part of the backend's interface it uses. Acceptance: US4-15. (src: SIM-CON-02, SIM-CON-03, SIM-CON-06, SIM section 3.2 "acts as" @ Integration Simulation Specification v1.5; NFR-SEC-A06, NFR-SEC-A11 @ Non-Functional Specification v1.5; FS decision D19)

  The CON-14 specification MUST also state that the hub is the one sender of elevation events to the monitoring tool, that the client's tool MUST NOT also forward the same events (if it does, a dedupe rule keyed on the elevation request is required), and the approval checks the hub makes on every approval it reads (D-Q11, D-APR), and the Proposed read of refused approval attempts (FR-003, P-16). Acceptance: US4-15.
- **FR-026**: Each connector MUST keep the mapping between the backend's fields and the hub's own data in one place, tested. Each MUST have contract tests, a test for each of the five fault types, a data-class filter test and a request-identifier test. Acceptance: US4-8, US4-10, US4-11. (src: SIM-CON-07, SIM-CON-08, SIM-MCK-12 @ Integration Simulation Specification v1.5)
- **FR-027**: Each connector MUST send a field only if its target is approved for that field's data class, and MUST refuse a target whose processing location is recorded outside Australia. The approved classes are those `integration-catalogue.yaml` lists for each target: `security` for SYS-010, SYS-011 and SYS-012 (D-CLS), and `general` for SYS-010, so that label identifiers can be sent (D-OI3). The catalogue lists `general` for SYS-010 only after the merge of base commit `bdacbb6` (open item OI-3; plan OD-5). Acceptance: US2-10, US3-3, US4-11. (src: NFR-INT-08 @ Non-Functional Specification v1.5; SIM-MCK-11, IT-48, IT-49 @ Integration Simulation Specification v1.5; integration-catalogue.yaml v2.7.0; D-CLS; D-OI3)

#### Mocks

- **FR-028**: Each of the three backends MUST have a mock:
  - **Security monitoring mock**: accepts one or many events, lists events by type, user and time window, lists alerts, and resets.
  - **Privileged access mock**: creates a request (user, role, reason, minutes), lets a client approver approve or refuse it (FR-003), lapses a request not approved in time (FR-004), records the support group change (FR-006), reads it, and resets. It reports each approval with the approver's group membership and its own timestamp as evidence, so the hub can make its own check (FR-003; **Proposal** P-10). It lists its refused approval attempts to the hub (**Proposed**, P-16). It sends nothing to the monitoring mock (D-Q11).
  - **Audit and labels mock**: returns audit events, lists labels, applies a label and reads a document's labels.

  Acceptance: US1-2 to US1-10, US1-13, US1-15, US1-20, US2-1, US2-9, US3-1 to US3-3, US3-7, US4-1. (src: SIM 5.2, SIM 5.3, SIM 5.16 audit and labels row, SIM-MCK-13 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5)
- **FR-029**: Each mock MUST follow the common mock rules:
  - It requires a key or token.
  - It offers the five fault modes: down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate.
  - It keeps a request log that tests can read, and resets to its starting state.
  - It shows what it has received on a status page.
  - It records every field it receives, and a test fails when a field of an unapproved class arrives.
  - It starts with the one start command, with no tenant and no internet, within five minutes.
  - It is never deployed to a client environment, never holds real data, and never accepts or issues a credential that works on a real system.

  Acceptance: US4-1, US4-8, US4-11, US4-12. (src: SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-14, SIM-MCK-15, SIM-MCK-18, SIM-CON-10 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5)
- **FR-030**: The privileged access mock MUST also offer three fault modes of its own: approval never arrives, removal fails, and approval check off. In the third, the mock accepts an approval that its own rules would refuse (a support group member, someone outside the approver group, or an approval after the request lapsed), so that tests can prove the hub refuses it (D-APR). The third mode is a **Proposal** (P-09); SIM 5.3 names only the first two. Acceptance: US1-5, US1-7, US1-9, US1-13, US1-15. (src: SIM 5.3 fault modes @ Integration Simulation Specification v1.5; D-APR)
- **FR-031**: The audit and labels mock, as a Microsoft mock, MUST use the same addresses, field names, paging and error format as the documented Microsoft interface for the operations it copies. That interface is Microsoft Graph v1.0 (the audit log query and label operations); the paths and permissions are **Proposal** values to confirm against current Microsoft documentation (OD-3, ADR-003). A throttled reply MUST carry a retry time. Where the real service sends change notifications, the mock MUST do the same; none is assumed for these resources (**Assumption**, `mock-specifications.md`). It MUST accept only mock-issued tokens. Whatever the real service does that the mock leaves out MUST be listed under "Leaves out" in `mock-specifications.md` (SIM-M365-05). Acceptance: US3-6, US4-12. (src: SIM-M365-01 to SIM-M365-05 @ Integration Simulation Specification v1.5)
- **FR-032**: Each mock MUST state its own version and the version of the real interface it copies. The monitoring and privileged access mocks copy the SIM 5.2 and 5.3 formats until the client names its products, and are then reviewed against those products. Acceptance: US4-16. (src: SIM-MCK-17, SIM section 16 Q6 @ Integration Simulation Specification v1.5; NFR open items N5, N24)

#### Seed, test inputs and answer key

- **FR-033**: The audit and labels mock's seed MUST be built by script from the pack. It holds the content type 25 audit events (reads, changes, exports, permission changes and administrator actions that match the events played) and the sensitivity of each document; these replace the generic items now in the seed. Each item MUST carry its scope, sensitivity, responsible person and who may see it. Dates MUST be offsets from T, re-based when the mock starts. The seed MUST record its pack version, and the mock MUST refuse a seed from another version. The seed MUST contain no item that is not in the pack, except fault fixtures. Each item's seed form and real-interface form MUST have the same content and expected result. Acceptance: US3-1, US4-2, US4-3, US4-4. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-PRN-09, SYN-CHK-15, SYN-CHK-16, section 8.4 CON-12 row, content type 25 @ Synthetic Data Specification v1.3; SIM-MCK-15, SIM-MCK-16 @ Integration Simulation Specification v1.5)
- **FR-034**: The monitoring and privileged access mocks MUST have no seed. Their test inputs MUST be built by script from the pack, using the pack's cast, including the two UST support administrators, who have no scope by default. The inputs are security events of every type, including the alert-threshold sequences, and elevation requests for every outcome in User Story 1. Acceptance: US4-5. (src: Synthetic Data Specification v1.3, section 8.3, SYN-PRN-10, SYN-CHK-18; SIM section 6.2 "UST support administrator, 2, none by default" @ Integration Simulation Specification v1.5)
- **FR-035**: For each pack item used by a connector test in this feature, the answer key MUST record which backends it is seeded into and the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub. Acceptance: US4-6. (src: SYN-KEY-06, SYN-KEY-04 @ Synthetic Data Specification v1.3)
- **FR-036**: Each of the three mocks MUST have two fault fixtures, one duplicate item and one malformed item, left out of the volume counts. The six fixtures are listed in `data/synthetic/answer-key/faults.json` (`research.md`, P-F008-05); their IDs are in `mock-specifications.md`. The audit and labels seed MUST include 20 access plants: items one seeded caller may see and another may not. Acceptance: US3-5, US4-7. (src: Synthetic Data Specification v1.3, section 9.6 fault fixtures and access plants ("Access plants for mocks | 20 | ... in each Microsoft mock"), SYN-CHK-19; D-PLT)
- **FR-037**: Everything this feature adds to the pack MUST be synthetic and marked as simulated data. It MUST use only people from the pack's screened cast, and the same pack configuration and seed MUST rebuild it exactly. It MUST be built from existing pack items and fixed values, with no AI-written content, because waiver WVR-002 covers only F-003's content. Acceptance: US4-13. (src: SYN-PRN-01, SYN-PRN-03, SYN-PRN-07, SYN-SAF-01, SYN-SAF-09, SYN-SAF-10, SYN-SAF-11 @ Synthetic Data Specification v1.3; SIM-PRN-08, SIM-DAT-04 @ Integration Simulation Specification v1.5; NFR-SEC-D07 @ Non-Functional Specification v1.5; WVR-002; BASELINE-MANIFEST decisions 4 and 5)

### Non-Functional Requirements

- **NFR-001**: The build and test runs of this feature MUST be in simulated mode. No connector is set to live, nothing signs in to a client tenant, and nothing is deployed. The sandbox run of CON-12's contract tests (FR-024, US4-14) is made by a person, outside the build. Acceptance: US4-9, US4-12. (src: NFR-INT-02, NFR-INT-05, NFR-INT-10 @ Non-Functional Specification v1.5; SIM-ENV-04 @ Integration Simulation Specification v1.5; AGENTS.md "Never")
- **NFR-002**: Mock results MUST be treated as early warning only. Proof that the real monitoring product, the real privileged access product and Microsoft 365 audit and labels behave as required comes from the client environment and the sandbox suite. Each connector specification states what the simulation cannot prove. Acceptance: US4-15. (src: NFR-INT-11 @ Non-Functional Specification v1.5; SIM section 13 rows "real security monitoring product", "real privileged access product" @ Integration Simulation Specification v1.5)
- **NFR-003**: The mocks MUST run on the local machine or in an Australian region, and each connector's target processing location MUST be recorded. Acceptance: US2-10, US4-15. (src: NFR-ARC-02, NFR-INT-08 @ Non-Functional Specification v1.5; SIM-MCK-02, SIM-MCK-11 @ Integration Simulation Specification v1.5)
- **NFR-004**: CON-12's contract tests MUST give the same result in simulated and sandbox mode. A behaviour that exists only in the mock is a defect in the mock, corrected before the next release candidate. Acceptance: US4-14. (src: SIM-MCK-09, SIM-M365-06, IT-40, IT-115 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5)
- **NFR-005**: The pack additions, seed and test inputs MUST rebuild identically from the same configuration and seed. Acceptance: US4-17. (src: SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5)

### Key Entities

- **Elevation request**: A support administrator's request for access, with role, reason, duration in minutes, submission time and its outcome (refused at submission, awaiting approval, approved, refused, approval refused by the hub, lapsed). **Source**: SIM 5.3; D-Q6; D-Q8; D-APR.
- **Elevation**: The period of access an approved request gives, with approver, the scopes and sensitivity levels its role opens, start (the approval time), approved end (start plus the requested minutes), actual end, and whether removal by the tool succeeded. Kept for the retention period; never changed or deleted. **Source**: FS-ACC-10; SIM 5.3; D-Q6; D-Q8; D-Q10.
- **Support role list**: A setting listing the support roles a request may name, each with the scopes and sensitivity levels it opens. **Source**: D-Q6.
- **Approver group**: A setting naming the group whose members are client approvers. **Source**: D-Q7.
- **Security event**: A record of a security-relevant action, with time, source, type, user (the account's directory identifier), scope, sensitivity, record reference, result and detail. **Source**: SIM 5.2; D-ALR.
- **Alert**: What the monitoring tool raises when an alert rule matches, naming the rule and its triggering events. **Source**: SIM 5.2; NFR-SEC-L03.
- **Audit event**: A Microsoft 365 audit record of a read, change, export, permission change or administrator action. **Source**: content type 25; CON-12.
- **Sensitivity label / retention label**: Labels on a document, held as general record metadata and visible to anyone who may see the record. Sensitivity labels map one to one to the hub's sensitivity levels. Retention labels follow the client's records rules. **Source**: DC-04; NFR-DAT-03; FS-DOC-04; D-LBL.
- **Audit and labels seed**: The pack-built starting state of the audit and labels mock. **Source**: SYN-SEED-01; Synthetic Data Specification 8.4.
- **Monitoring and privileged-access test inputs**: Pack-built events and requests for the two mocks that have no seed. **Source**: Synthetic Data Specification 8.3.
- **Answer-key connector-test entry**: For an item, the backends it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: In the simulated suite, 10 of 10 event types arrive at the monitoring mock, each once, with every field of the SIM 5.2 format present. (src: IT-23; SIM 5.2)
- **SC-002**: With the monitoring mock down for 30 minutes, 0 events are lost: the number received after recovery equals the number sent. (src: IT-70; NFR-INT-03)
- **SC-003**: Each of the 6 alert rules raises its alert for its positive case, and none for its negative cases. For the two threshold rules: with the default setting, 501 rows alert and 500 do not; five denials in ten minutes alert, and four in ten minutes or five over more than ten minutes do not. For the four single-event rules, each event that misses one condition in US2-12 raises 0 alerts. (src: SIM 5.2 rules; NFR-SEC-L03; NFR-SEC-D05; D-ALR)
- **SC-004**: 100% of elevations played appear in the access report with approver, role, what the role opened and duration. In 0 cases does a support administrator hold an active elevation without an approval by a client approver. In 0 cases is an elevation active before its approval time or after its approval time plus the requested minutes, including when removal fails. In 0 cases does a lapsed, refused or over-maximum request give access. In 0 cases does the hub accept an approval from a support group member, from someone outside the approver group, or that arrived after the request lapsed, even when the privileged access mock lets it through; each is recorded as a security event. (src: FS-ACC-10; IT-24; IT-74; D-Q6; D-Q7; D-Q8; D-APR)
- **SC-005**: Audit events read through CON-12 match the answer key with 0 differences, and a label applied to a document reads back the same. (src: IT-113; SYN-KEY-06)
- **SC-006**: All three mocks are ready within five minutes of the one start command, with no tenant and no internet. (src: SIM-MCK-14; IT-101)
- **SC-007**: 100% of audit and labels seed items carry scope, sensitivity, responsible person and who may see it, and the seed's pack version and item counts match the pack. The audit and labels seed holds exactly 20 access plants. Each of the three mocks has exactly 2 fault fixtures, and every pack item used by a connector test in this feature has an answer-key entry. (src: SYN-SEED-02, SYN-SEED-04, SYN-CHK-15, SYN-CHK-19, SYN-KEY-06; Synthetic Data Specification 9.6; D-PLT)
- **SC-008**: For each of the three connectors, the five fault-type tests, the data-class filter test and the request-identifier test pass, and 0 items are lost. (src: SIM-CON-08; NFR-INT-03)

## Assumptions

- **A-01 — F-002 dependency**: F-002 supplies the shared connector and mock framework: modes, errors, retries, request identifiers, seed loading, reset, fault modes, status page, mock tokens and the one start command. This feature adds three connectors and three mocks on that framework and builds no second framework. **Source**: features.yml F-002 and F-008 (depends on F-002); F-002 spec FR-001 to FR-018.
- **Dependency note — F-003**: This feature also depends on F-003, which `features.yml` does not list for F-008. It replaces F-003's generic items in `data/synthetic/seeds/sys-010.json` and extends F-003's answer key and pack generator. F-003 is merged, so nothing is blocked. F-003's seed checks (SYN-CHK-15, SYN-CHK-16) must stay green after the replacement (US4-4). A person may add F-003 to F-008's `depends_on` at the next replanning. **Source**: features.yml F-003; Observed starting point.
- The other assumptions are listed with owners in "Assumptions and proposals" below.

## Scope coverage (governed-sdd)

Every baseline ID that the brief names, or that the three connectors and their mocks trace to, is listed. Each is either covered, with the requirement and acceptance scenario, or out of scope, with the reason and the feature that carries it.

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario | Reason, or feature that carries it |
|---|---|---|---|---|
| CON-12 / SYS-010 | Integration Simulation Specification v1.5 §3.2; integration-catalogue.yaml v2.7.0 | Covered | FR-017 to FR-021, FR-022 to FR-027, FR-031; US3-1 to US3-8 | Label identifier class for SYS-010: `general` is approved (D-OI3); it is on base commit `bdacbb6`, so the change is a merge (OI-3, before implement) |
| CON-13 / SYS-011 | Integration Simulation Specification v1.5 §3.2; integration-catalogue.yaml v2.7.0 | Covered | FR-009 to FR-016, FR-022 to FR-027; US2-1 to US2-13 | - |
| CON-14 / SYS-012 | Integration Simulation Specification v1.5 §3.2; integration-catalogue.yaml v2.7.0 | Covered | FR-001 to FR-008, FR-022 to FR-027, FR-030; US1-1 to US1-20 | The hub-access effect is F-009 (D-Q1). The hub sends every elevation step (D-Q11) and enforces the approval rules itself (D-APR) |
| FS-ACC-10 | Functional Specification v1.5 | Covered | FR-001 to FR-008; US1-1 to US1-20 | The hub-access effect is F-009 (D-Q1). The access report page is F-034 (D-Q4) |
| FS-ACC-08 | Functional Specification v1.5 | Out of scope | FR-017 supplies the audit events it needs; US3-1 | F-006 owns restricted-read, export and change logging and the "who saw what" report |
| FS-ACC-07 | Functional Specification v1.5 | Out of scope | FR-019 supplies the label operation; US3-3 | F-007 decides when a document's label changes (within 15 minutes) |
| FS-DOC-04 | Functional Specification v1.5 | Out of scope | FR-019 supplies the label operation; US3-3 | F-024 applies labels on upload |
| NFR-SEC-A05 | Non-Functional Specification v1.5 | Covered in part: UST support administrators | FR-001 to FR-008; US1-1 to US1-20 | Environment administrators: F-011 (access groups and just-in-time elevation in the hosting profile). System administrators: open item OI-2, for the product owner at the next replanning (D-ADM) |
| NFR-SEC-A06 | Non-Functional Specification v1.5 | Covered | FR-025; US4-15 | - |
| NFR-SEC-A11 | Non-Functional Specification v1.5 | Covered | FR-025; US4-15 | - |
| NFR-SEC-A13 | Non-Functional Specification v1.5 | Out of scope | FR-032 keeps the mock to the SIM 5.3 format | Which Microsoft 365 features manage privileged access is NFR open item N24 (the client's identity team, UST architecture); not a build decision |
| NFR-RF-03 | Non-Functional Specification v1.5 | Covered in part: UST support administrators, elevation route | FR-001, FR-005; US1-1, US1-5, US1-9, US1-13, US1-15 | Refusing an administrator without elevation (IT-36) end to end: F-009 (D-Q1). Shared-service administrators: open item OI-2, for the product owner at the next replanning (D-ADM) |
| NFR-SEC-S08 | Non-Functional Specification v1.5 | Out of scope | - | The incident response runbook and SOCI reporting support have no feature in `features.yml`. Open item OI-4, for the product owner at the next replanning. This feature only supplies the events and alerts an incident starts from |
| NFR-RF-05 | Non-Functional Specification v1.5 | Out of scope | FR-017 supplies audit events; US3-1 | F-006 ("who saw what", FS-ACC-08) |
| NFR-SEC-L01 | Non-Functional Specification v1.5 | Covered for sending every event type | FR-009, FR-010; US2-1 | Producing each event belongs to its owning feature: sign-in F-004; record access, change, export, refusal and permission change F-006; AI query F-019; flow failure F-012 |
| NFR-SEC-L02 | Non-Functional Specification v1.5 | Covered | FR-009 to FR-012, FR-016; US2-1 to US2-4, US2-11 | The live feed is proved at the client (NFR open item N5) |
| NFR-SEC-L03 | Non-Functional Specification v1.5 | Covered in the mock | FR-013, FR-014; US2-5 to US2-8 | Real alerting is proved in the client's tool (NFR-002) |
| NFR-SEC-L04 | Non-Functional Specification v1.5 | Out of scope | - | Platform evidence in the client environment. The simulation sets time on the mocks (SIM-RT-08) |
| NFR-SEC-D05 | Non-Functional Specification v1.5 | Covered for the alert and its threshold setting (default 500 rows) | FR-013; US2-5 | F-006 limits and logs exports |
| NFR-AI-05 | Non-Functional Specification v1.5 | Covered for the alert | FR-013; US2-7 | F-019 runs the permission test pack |
| NFR-DAT-03 | Non-Functional Specification v1.5 | Covered for listing and applying retention labels | FR-018, FR-019; US3-2, US3-3 | The records design and disposal jobs: the new records retention, legal hold and disposal feature the product owner adds at the next replanning (D-Q5) |
| NFR-DAT-04 | Non-Functional Specification v1.5 | Out of scope | - | Legal hold: the new records retention, legal hold and disposal feature (D-Q5) |
| NFR-DAT-05 | Non-Functional Specification v1.5 | Out of scope | - | Disposal approval: the new records retention, legal hold and disposal feature (D-Q5) |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Out of scope | Its seven-year period is the default retention for elevation records (FR-008) | Auditing stakeholder data: F-006 |
| NFR-DAT-02 | Non-Functional Specification v1.5 | Covered for elevation records | FR-008; US1-17 | Audit history in general: F-006 |
| NFR-INT-01 | Non-Functional Specification v1.5 | Out of scope | NFR-001 | Live use happens only in a client environment |
| NFR-INT-03 | Non-Functional Specification v1.5 | Covered | FR-012, FR-023; US2-3, US2-4, US3-6, US4-8 | - |
| NFR-INT-05 | Non-Functional Specification v1.5 | Covered | FR-024, NFR-004; US4-9, US4-14 | - |
| NFR-INT-08 | Non-Functional Specification v1.5 | Covered | FR-011, FR-027, NFR-003; US2-2, US2-10, US4-11 | - |
| NFR-INT-09 | Non-Functional Specification v1.5 | Covered | FR-028; US4-1 | - |
| NFR-INT-10 | Non-Functional Specification v1.5 | Covered | FR-029, NFR-001; US4-12 | - |
| NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-002 | - |
| NFR-INT-12 | Non-Functional Specification v1.5 | Out of scope | - | Certification happens before live use, at the client |
| NFR-INT-13 | Non-Functional Specification v1.5 | Covered | FR-011; US2-2 | Events go only to the client's own tool |
| NFR-ARC-02 | Non-Functional Specification v1.5 | Covered | NFR-003; US2-10 | - |
| SIM 5.2 (SIEM mock) | Integration Simulation Specification v1.5 | Covered | FR-009, FR-010, FR-013 to FR-015, FR-028; US2-1 to US2-9, US2-12, US2-13 | Delivery of the Teams message: F-032 (D-Q3) |
| SIM 5.3 (PAM mock) | Integration Simulation Specification v1.5 | Covered | FR-002 to FR-007, FR-028, FR-030; US1-2 to US1-20 | Applying the group change to the identity mock: F-009 (D-Q1). The hub sends each step; the mock sends none (D-Q11) |
| SIM 5.16 audit and labels row | Integration Simulation Specification v1.5 | Covered | FR-017 to FR-019, FR-028; US3-1 to US3-3 | - |
| SIM-CON-01 | Integration Simulation Specification v1.5 | Covered | FR-022 to FR-027; US4-8 | - |
| SIM-CON-02 | Integration Simulation Specification v1.5 | Covered | FR-025; US4-15 | - |
| SIM-CON-03 | Integration Simulation Specification v1.5 | Covered | FR-025; US4-15 | - |
| SIM-CON-04 | Integration Simulation Specification v1.5 | Covered | FR-022; US4-8 | - |
| SIM-CON-05 | Integration Simulation Specification v1.5 | Covered | FR-023; US2-4, US4-8 | - |
| SIM-CON-06 | Integration Simulation Specification v1.5 | Covered | FR-025; US4-15 | - |
| SIM-CON-07 | Integration Simulation Specification v1.5 | Covered | FR-026; US4-8 | - |
| SIM-CON-08 | Integration Simulation Specification v1.5 | Covered | FR-026; US4-8, US4-10, US4-11 | - |
| SIM-CON-09 | Integration Simulation Specification v1.5 | Out of scope | - | Certification happens before live use, at the client |
| SIM-CON-10 | Integration Simulation Specification v1.5 | Covered | FR-029, NFR-001; US4-12 | - |
| SIM-MCK-01 | Integration Simulation Specification v1.5 | Covered | FR-028, FR-029; US4-1 | - |
| SIM-MCK-02 | Integration Simulation Specification v1.5 | Out of scope | NFR-003 | Hosting the mock hub on Azure is F-011 (as code, not applied); the local suite comes from F-002 |
| SIM-MCK-03 | Integration Simulation Specification v1.5 | Covered | FR-024; US4-9 | - |
| SIM-MCK-04 | Integration Simulation Specification v1.5 | Covered | FR-029; US4-12 | - |
| SIM-MCK-05 | Integration Simulation Specification v1.5 | Covered | FR-029; US2-3, US2-4, US4-8 | - |
| SIM-MCK-06 | Integration Simulation Specification v1.5 | Covered | FR-029; US4-10 | - |
| SIM-MCK-07 | Integration Simulation Specification v1.5 | Covered | FR-015, FR-029; US1-8 | - |
| SIM-MCK-08 | Integration Simulation Specification v1.5 | Covered | FR-024; US4-9 | - |
| SIM-MCK-09 | Integration Simulation Specification v1.5 | Covered | NFR-004; US4-14 | The sandbox run is made by a person |
| SIM-MCK-10 | Integration Simulation Specification v1.5 | Covered | FR-029; US2-2, US4-11 | - |
| SIM-MCK-11 | Integration Simulation Specification v1.5 | Covered | FR-027; US2-10 | - |
| SIM-MCK-12 | Integration Simulation Specification v1.5 | Covered | FR-026; US4-10 | - |
| SIM-MCK-13 | Integration Simulation Specification v1.5 | Covered | FR-028; US4-1 | - |
| SIM-MCK-14 | Integration Simulation Specification v1.5 | Covered | FR-029; US4-1 | - |
| SIM-MCK-15 | Integration Simulation Specification v1.5 | Covered | FR-029, FR-033; US4-2 | - |
| SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-033, FR-036; US3-5 | - |
| SIM-MCK-17 | Integration Simulation Specification v1.5 | Covered | FR-032; US4-16 | - |
| SIM-MCK-18 | Integration Simulation Specification v1.5 | Covered | FR-029; US4-12 | - |
| SIM-M365-01 to SIM-M365-05 | Integration Simulation Specification v1.5 | Covered | FR-031; US3-6, US4-12 | - |
| SIM-M365-06 | Integration Simulation Specification v1.5 | Covered | NFR-004; US4-14 | - |
| SIM-PRN-04 | Integration Simulation Specification v1.5 | Covered | FR-024; US4-9 | - |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | Covered | FR-037; US4-13 | - |
| SIM-DAT-04 | Integration Simulation Specification v1.5 | Covered | FR-037, NFR-005; US4-17 | - |
| SIM 6.2 (UST support administrator row) | Integration Simulation Specification v1.5 | Covered | FR-034; US4-5 | - |
| SIM 10.2 (monitor and privileged-access address rows) | Integration Simulation Specification v1.5 | Covered | FR-024 | - |
| SIM 13 (real monitoring and privileged-access product rows) | Integration Simulation Specification v1.5 | Covered | NFR-002 | - |
| SIM 16 Q6 | Integration Simulation Specification v1.5 | Covered | FR-032; US4-16 | The products are named by the client's cyber security team |
| IT-19 | Integration Simulation Specification v1.5 | Covered for event and alert | FR-009, FR-013; US2-5 | F-006 makes a real export produce the event |
| IT-23 | Integration Simulation Specification v1.5 | Covered | FR-009, FR-010, FR-016; US2-1, US2-11 | - |
| IT-24 | Integration Simulation Specification v1.5 | Covered for the elevation lifecycle | FR-004 to FR-007; US1-4, US1-8 | Access appearing in the hub, end to end: F-009 (D-Q1) |
| IT-25 | Integration Simulation Specification v1.5 | Out of scope | - | Sandbox only; the new records retention, legal hold and disposal feature (D-Q5) |
| IT-36 | Integration Simulation Specification v1.5 | Covered for the alert | FR-013; US2-7, US2-12 | Refusal without elevation, end to end: F-009 (D-Q1) |
| IT-39 | Integration Simulation Specification v1.5 | Out of scope | - | F-006 ("who saw what") |
| IT-40 | Integration Simulation Specification v1.5 | Covered for CON-12 | NFR-004; US4-14 | CON-13 and CON-14 have no sandbox |
| IT-41 | Integration Simulation Specification v1.5 | Covered | FR-024; US4-9 | - |
| IT-42 | Integration Simulation Specification v1.5 | Covered | FR-024; US4-9 | - |
| IT-47 | Integration Simulation Specification v1.5 | Covered | FR-026; US4-10 | - |
| IT-48 | Integration Simulation Specification v1.5 | Covered | FR-027; US4-11 | - |
| IT-49 | Integration Simulation Specification v1.5 | Covered | FR-027; US2-10 | - |
| IT-70 | Integration Simulation Specification v1.5 | Covered | FR-012; US2-3 | - |
| IT-74 | Integration Simulation Specification v1.5 | Covered | FR-005, FR-030; US1-9 | Refusal by the access model, end to end: F-009 (D-Q1) |
| IT-101 | Integration Simulation Specification v1.5 | Covered | FR-029; US4-1 | - |
| IT-113 | Integration Simulation Specification v1.5 | Covered | FR-017, FR-019; US3-1, US3-3 | - |
| IT-115 | Integration Simulation Specification v1.5 | Covered for CON-12 | NFR-004; US4-14 | The sandbox run is made by a person |
| SIM §8 showcase step 12 | Integration Simulation Specification v1.5 | Covered for what the monitor shows | FR-015; US1-8 | F-043 plays the storyline (`pam.request` event) |
| SIM §7.2 `pam.request` event | Integration Simulation Specification v1.5 | Out of scope | - | F-043 (scenario engine) |
| SYN-SEED-01 | Synthetic Data Specification v1.3 | Covered | FR-033 (CON-12), FR-034 (CON-13 and CON-14 exception); US4-2, US4-5 | - |
| SYN-SEED-02 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2, US3-5 | - |
| SYN-SEED-03 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2 | - |
| SYN-SEED-04 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2, US4-3 | - |
| SYN-SEED-05 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-4 | - |
| SYN-SEED-06 | Synthetic Data Specification v1.3 | Out of scope | - | Assistant mock seed: F-019 (CON-11); built first by F-003 |
| SYN-KEY-04 | Synthetic Data Specification v1.3 | Covered | FR-035; US4-6 | - |
| SYN-KEY-06 | Synthetic Data Specification v1.3 | Covered | FR-035; US4-6 | - |
| Content type 25 (audit events) | Synthetic Data Specification v1.3 §8 | Covered | FR-033; US3-1, US4-2 | - |
| §8.3 exception for CON-13, CON-14 | Synthetic Data Specification v1.3 | Covered | FR-034; US4-5 | - |
| §8.4 CON-12 row | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2 | - |
| §9.6 fault fixtures and access plants | Synthetic Data Specification v1.3 | Covered | FR-036; US3-5, US4-7 | - |
| SYN-PRN-01, SYN-PRN-03 | Synthetic Data Specification v1.3 | Covered | FR-037; US4-13 | - |
| SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | NFR-005; US4-17 | - |
| SYN-PRN-09 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2 | See A-06 |
| SYN-PRN-10 | Synthetic Data Specification v1.3 | Covered | FR-034; US4-5 | - |
| SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-2 | - |
| SYN-SAF-01, SYN-SAF-09, SYN-SAF-10, SYN-SAF-11 | Synthetic Data Specification v1.3 | Covered | FR-037, NFR-001; US4-13 | - |
| SYN-CHK-15, SYN-CHK-16 | Synthetic Data Specification v1.3 | Covered | FR-033; US4-4 | - |
| SYN-CHK-18 | Synthetic Data Specification v1.3 | Covered | FR-034; US4-5 | - |
| SYN-CHK-19 | Synthetic Data Specification v1.3 | Covered | FR-036; US4-7 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| UST support administrator | Requests an elevation with role, reason and duration. **Source**: FS section 2.1; SIM 5.3; SIM 6.2. | None by default. During an approved elevation, only the scopes and sensitivity levels its role opens (D-Q6). F-009 turns that into hub access (D-Q1). |
| Client approver (simulated in this build) | Approves or refuses an elevation in the privileged access tool (the mock in simulation). **Source**: FS-ACC-10; SIM 5.3; D-Q7. | A member of the approver group named in a setting of the environment profile, and never a member of the support group (D-Q7). Simulation personas proposed in P-01. Needs no access to business records. |
| Compliance reviewer | Reads the access report and, through F-006, audit-based reports. **Source**: FS section 2.2 (SRIH Compliance Reviewer: audit, access reports). | `security` data, as the data class handling table allows. The only role that reads elevation records (D-Q10). |
| Hub administrator | Named by the alert rule for an administrator reading a restricted record. **Source**: FS section 2.2 (SRIH Hub Administrator: "No access to restricted records by default"); D-ALR. | No change in this feature. Cannot change or delete elevation records (FR-008). |
| Client security team (outside the hub) | Receives events and alerts in its monitoring tool. **Source**: FS section 3 (the client's security monitoring tool, logs and alerts); NFR-SEC-L02. | Not a hub user; the monitoring mock stands in for its tool. |
| Hub service identity | Reads audit events, applies labels, sends events and requests, checks and ends elevations. **Source**: SIM section 3.2 "acts as the service"; FS decision D19. | Least permission, recorded with its reason in each connector specification (FR-025). |
| Connector engineer, mock engineer, test lead | Build and test the connectors, mocks, seed, test inputs and answer key. **Source**: SIM section 14. | Synthetic data only. |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Security event (all fields) | `security` | New | Yes. The user field is the acting account's directory identifier, not a work email (invented staff in simulation). Classing that identifier `security` was confirmed by the compliance owner under DC-02 on 2026-12-01 (plan feedback 1, CHK030) |
| Alert | `security` | New, in the monitoring mock | Yes. It may name a user, by the same identifier |
| Elevation request and elevation (requester, approver, role, scopes and levels opened, reason, duration, times, outcome) | `security` | New | Yes. Requester and approver (invented staff in simulation) |
| Access report | `security` | New | Yes. As above |
| Audit event read through CON-12 | `security` | New in the hub; seeded in the audit and labels mock | Yes. It names the acting user |
| A document's sensitivity and retention labels | General record metadata (`general`), visible to anyone who may see the record (D-LBL). SYS-010 is an approved target for the label identifier (D-OI3); the catalogue edit is OI-3. New fields, classified under DC-02 with the compliance owner's sign-off by G3 | Labels are new to the hub; the sensitivity levels exist (FS-ACC-04) | No |
| Label lists and the label mapping (settings) | `general` (proposed under DC-02; compliance owner, G3) | New | No |
| Support role list, approver group, maximum duration, export threshold, retention period (settings) | `general` (confirmed by the compliance owner under DC-02 on 2026-12-01, plan feedback 1, CHK032) | New | No. The approver group names a group, not a person |
| Audit and labels seed items | `security` for audit events; `general` for document labels; plus each item's scope and sensitivity | Replaces F-003's generic items | Invented people only |
| Monitoring and privileged-access test inputs | `security` | New pack items | Invented people only |
| Answer-key connector-test entries | Test-only; never loaded into the hub | Extends F-003's answer key | May reference invented people |

Every seed item carries its scope and sensitivity from creation. Security events carry record identifiers and access metadata only; no record content, opinion field or stakeholder work details are ever placed in an event or log (FR-011). SYS-010, SYS-011 and SYS-012 are each an approved target for `security` data (D-CLS); the standard's handling-table wording is open item OI-1. **Source**: DC-01, DC-02, DC-03, DC-08 and the handling table @ Data Classification and Privacy Standard v2.4.0; SYN-SEED-02 @ Synthetic Data Specification v1.3; SYS-010, SYS-011 and SYS-012 data classes @ integration-catalogue.yaml v2.7.0; D-CLS; D-LBL.

## Integration touchpoints

State what is exchanged and with which system (catalogue ID). Do not say how; that is the plan.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Approval owner and gate | Live in which release? |
|---|---|---|---|---|---|---|
| Microsoft 365 audit and Purview labels (SYS-010) | CON-12 | Inbound (audit events, labels); outbound (label applied to a document) | Audit events (inbound); sensitivity and retention label lists (inbound); label applications: document identifier and label identifier (outbound) | `security` for audit events; `general` for labels (D-LBL), approved for SYS-010 (D-OI3). The catalogue lists `security` only until base commit `bdacbb6` is merged: open item OI-3 (before implement) | Security lead: CON-12's application permission is not yet in the Graph permission register; ADR, security lead and client approval needed (register rule) before any code that requests the permission (G4) | Release F per the catalogue; live only at the client after certification (NFR-INT-12). Simulated in this build; sandbox run by a person |
| Security monitoring tool (SYS-011) | CON-13 | Outbound | Security events (ten types), including the Microsoft 365 audit events the hub forwards (D-Q2) and every elevation step, sent by the hub (D-Q11) | `security` | The client's cyber security team names the product and feed method (SIM Q6, NFR N5) | Release F per the catalogue; live only at the client. Simulated only in this build (no sandbox) |
| Privileged access tool (SYS-012) | CON-14 | Outbound: request, early end. Inbound: state (awaiting approval, approved, refused, lapsed, ended) | Elevation requests and their state. Approval and refusal happen in the tool, by a client approver; the hub offers no approval operation and reads the outcome, with the approver's group membership and the tool's timestamp (evidence only; the hub's clock decides). The hub checks each approval itself (D-APR). Proposed: the hub also lists the tool's refused approval attempts (P-16). The tool sends no events to the monitoring tool (D-Q11) | `security` | The client's cyber security team names the product (SIM Q6); NFR N24 | Release F per the catalogue; live only at the client. Simulated only in this build (no sandbox) |
| Entra ID (SYS-001) | CON-01 (identity mock) | Privileged access mock to identity mock | Support group membership added and removed | `security` | F-009 applies the change (D-Q1); not exchanged in this feature | Simulated only |
| Teams (SYS-003) | CON-04 (Teams mock) | Monitoring mock to Teams mock | Alert message to the simulated security channel | `security` | F-032 delivers it (D-Q3); held on the alert record in this feature | Simulated only |

**Residency**: The catalogue records the residency of SYS-010 as "confirm tenant location; must be Australia" and of SYS-011 and SYS-012 as "client to confirm". In this build each target is a mock run locally or in an Australian region (NFR-003). A connector whose target is recorded outside Australia cannot be enabled (FR-027).

**Source**: integration-catalogue.yaml v2.7.0 (SYS-010, SYS-011, SYS-012); SIM section 3.2; graph-permission-register.yaml v2.7.0 (no CON-12 entry; rule `application_permissions_need`).

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-A05 | Privileged access is just-in-time, time-limited, approved and logged. (src: NFR-SEC-A05 @ Non-Functional Specification v1.5) |
| NFR-SEC-A06, NFR-SEC-A11 | Each connector acts as a service identity with least permission. |
| NFR-SEC-L01, NFR-SEC-L02, NFR-SEC-L03 | Security events, the feed to the client's tool, and the alerts. |
| NFR-SEC-D05 | The mass-export alert threshold: a setting, 500 rows by default. |
| NFR-RF-03 | No standing access for UST administrators (support administrators in this feature; D-ADM). |
| NFR-DAT-01, NFR-DAT-02 | Seven years is the default retention for elevation records; nobody can edit audit history. |
| NFR-DAT-03 | Retention labels on documents. |
| NFR-SEC-S08 | Out of scope; listed so that its carrier is decided (OI-4). |
| NFR-INT-03, NFR-INT-05, NFR-INT-08 to NFR-INT-11, NFR-INT-13 | Retry with no loss; three modes; data class and location filter; mocks for every backend; mocks never at a client; evidence from real services; nothing leaves on its own. |
| NFR-ARC-02 | Australian regions only. |
| NFR-SEC-D07 | Test data is synthetic. |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | It adds the access report for compliance reviewers, makes a document's labels readable by anyone who may see the record (D-LBL), and sends record metadata (scope, sensitivity, record identifier) to the monitoring tool. Complete the ring-fencing and residency assessment (D14) before G3. |
| Scores, ranks, profiles or records opinion about a person | Yes (conservative) | The hub does not score anyone. It does send events naming staff to a tool whose rules flag a person's behaviour (repeated denials, administrator reading a restricted record), and the mock copies those rules. Complete the privacy and automated-decision assessment (D12) before G3. The register records REG-003 as `applies`; REG-004 is `to_confirm`, and the compliance owner decides whether it applies. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-010/CON-12, SYS-011/CON-13 and SYS-012/CON-14. A connector specification (D11) and a mock specification (D15) for each, before G3. The mocks are built in this feature before the connectors. |
| Needs live use of a system the catalogue marks `not_approved` | No | All three are `baseline` in the catalogue, and no live use is in this feature (NFR-001). |
| The web app would call a service directly, not through the backend-for-frontend | No | No web-app call is added. |
| Sends anything to a person or system outside the organisation | No | Events go only to the client's own monitoring tool, and requests to the client's own privileged access tool. An elevation lets UST staff see records temporarily under FS-ACC-10; that is access, not sending. |
| Adds an AI behaviour, source or agent | No | No AI runs in the hub or a mock. The pack additions are built by script from existing items and fixed values, with no AI-written content (FR-037), because waiver WVR-002 covers only F-003's content. The feature carries `ai.query` events and the AI permission-test alert, but adds no AI behaviour. If the plan finds AI-written content is needed, stop: that needs a new waiver decision by the product owner. |
| Adds a licence, service or usage charge | Yes | Microsoft 365 audit and Purview label features may need licence features (NFR-SEC-A13, NFR-LIC-02, N24), and the mocks need hosting (NFR-LIC-02). The monitoring and privileged access products are the client's. Complete the cost model (D13) before G3. |
| Touches a regulatory obligation | Yes | REG-001 (FS-ACC-08, NFR-RF-03, NFR-RF-05), REG-002 (residency of the three targets), REG-003 (staff personal information in security logs), REG-005 (security monitoring and incident support; NFR-SEC-S08 is out of scope, OI-4), REG-006 (retention labels, NFR-DAT-03; elevation-record retention, NFR-DAT-01, NFR-DAT-02). The register records REG-001, REG-002, REG-003 and REG-006 as `applies`, and REG-004 and REG-005 as `to_confirm`; the compliance owner decides those two. This spec makes no applicability decision. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002's framework is reused, as in the Assumptions section. | Tech lead | G3 |
| A-02 | Assumption | The baseline sets no maximum elevation duration. The limit comes from the client's privileged access policy as a setting. The simulation uses a placeholder value, marked as a placeholder, proposed at G3. A request over the maximum is refused at submission (D-Q8). | Security lead | G3 |
| A-03 | Assumption | The baseline names no retention labels. The simulation uses placeholder retention labels, marked as placeholders. The client's records rules supply the real ones as settings (NFR-DAT-03). The setting itself needs the SIM 10.2 change request in P-08. | Compliance owner, records management | G3 |
| A-04 | Removed | Removed at spec feedback 1: the seed holds 20 access plants, as Synthetic Data Specification 9.6 reads (D-PLT). | - | - |
| A-05 | Assumption | NFR-SEC-L03 says "near real time" and gives no figure. The simulated suite checks that the alert exists once its triggering event has been received; any time figure is the client tool's. | Security lead | G3 |
| A-06 | Assumption | Microsoft 365 audit records cannot be written through the real interface. The real-interface form of a content type 25 item (SYN-PRN-09) is therefore the audit record expected after the event is played in sandbox mode. | Data designer | G3 |
| P-01 | Proposal | In simulation, the approver group holds the two "Approver" personas of SIM 6.2, and never a support administrator. Those personas hold the SRIH Approver role, which approves positions and messages in review (FS section 2.2). No source gives that role any authority over privileged access: this reuses the personas, not the role. | Product owner (as security lead) | G3 |
| P-02 | Proposal | Add the terms "support administrator", "elevation", "security event", "alert", "audit event", "sensitivity label", "retention label", "client approver" and "approver group" to the glossary if their owners confirm them. | Product owner accepted the nine terms on 2026-12-01; glossary owners make the edit | G5 |
| P-03 | Proposal | A request with no reason or no duration is refused at submission, and the caller is told which item is missing (FR-002, US1-3). A reason is at most 500 characters after trimming; a longer one is refused and records nothing (limit decided by the product owner, plan feedback 2, D-RSN). | Security lead | G3 |
| P-04 | Proposal | A sensitivity label outside the mapping is refused, and the document's labels do not change (FR-020, US3-4). | Security lead | G3 |
| P-05 | Proposal | Overlapping elevations for one administrator are recorded and reported separately; the check answers yes while at least one is within its time, and each opens only what its role opens (Edge Cases). | Security lead | G3 |
| P-06 | Proposal | An elevation the privileged access tool reports with no matching hub request is not treated as active, and the mismatch is logged (Edge Cases). | Security lead | G3 |
| P-07 | Proposal | Each elevation step is a `privilege.elevated` event whose detail names the step and whose record reference is the elevation request. The privilege-elevation alert fires on the start step only, so one elevation raises one alert (FR-007, FR-013, US2-12). A request, a refusal, an approval, an approval refused by the hub, a lapse, an end, an early end and a failed removal are steps, not elevations. The step "approval refused by the hub" (D-APR) is also a `privilege.elevated` event, and raises no alert under that rule. | Security lead | G3 |
| P-08 | Proposal | Raise a SIM 10.2 change request (F14). SIM 10.2 lists the settings that differ between simulation and client and says "Nothing else differs". This feature adds seven more: maximum elevation duration (A-02), support role list (D-Q6), approver group (D-Q7), elevation-record retention period (D-Q10), export threshold (FR-013), sensitivity label mapping (FR-018) and retention labels (A-03). | Product owner | G3 |
| P-09 | Proposal | The privileged access mock has a third fault mode, "approval check off", so tests can prove the hub refuses an approval the tool should have refused (FR-030, US1-5, US1-13, US1-15). SIM 5.3 names two fault modes. | Test lead, security lead | G3 |
| P-10 | Proposal | SIM 5.3 names no approver group field. The privileged access tool is assumed to report the approver's groups, and a timestamp kept as evidence only (the hub's clock decides), on each approval, and the CON-14 contract must carry them; otherwise the hub cannot make its own check (FR-003, FR-028). The client must confirm that its tool reports approver groups before live. | Connector engineer, security lead | G3 |
| P-11 | Proposal | The `detail` grammar in FR-010 (keys, value pattern, length limit, refusal of unknown keys) and the alert-rule values it carries (FR-013). The baseline names no detail format. | Data designer, security lead | G3 |
| P-16 | Proposal | **Proposed until the baseline is changed (CR-F008-04).** The hub lists the privileged access tool's refused approval attempts through CON-14, by an opaque cursor the tool issues (no clock is compared, D-CUR), and sends each as an `access.denied` event for the approver (FR-003, US1-20). SIM 5.3 and SIM 5.2 name no such operation. | Security lead | Baseline change, before live |
| P-17 | Proposal | An `access.denied` event for a refused call carries `door` and `requestId` in its detail (FR-010, US2-13). Door values are the doors the retail-side probe tries (SIM, retail-side probe): `dataverse_api`, `sharepoint_link`, `power_bi`, `assistant`, `bff`, `connector_endpoint`, `webhook`. F-043 confirms the list. | Security lead; F-043 | G3 |
| P-13 | Proposal | A required setting with no value fails closed: no request is accepted without a support role list or a maximum, and no approval gives access without an approver group (Edge Cases). | Security lead | G3 |
| P-14 | Proposal | The elevation and request states are final once reached, and a second request while one is awaiting approval runs its own clock (Edge Cases; `data-model.md` section 8). | Security lead | G3 |
| P-15 | Proposal | The repeated-denial window is ten minutes from the first of five denials; one alert per window (FR-013, US2-6). | Security lead | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Support administrator, elevation, security event, alert, audit event, sensitivity label, retention label, client approver, approver group | Not listed; the glossary holds placeholders only. Accepted by the product owner on 2026-12-01 (Proposal P-02); the glossary edit is an open item before G5 |
| Scope, sensitivity | Not listed; used as in FS-ACC-03, FS-ACC-04 and the Data Classification and Privacy Standard |

### Open questions

Q1 to Q11 were decided at G2 (see Clarifications, "Decisions at G2" and "Decisions at G2 (spec feedback 2, 2026-12-01)"). No question is open and no clarification marker remains. Four items are listed for a person; each is in `clarifications-pending.md`.

- **OI-1** — correct the handling-table wording of the Data Classification and Privacy Standard to match D-CLS. Compliance owner (standard owner), by G3.
- **OI-2** — which feature carries system administrators (NFR-SEC-A05) and shared-service administrators (NFR-RF-03). Product owner, at the next replanning.
- **OI-3** — decided (D-OI3): `general` is an approved class for SYS-010. It is already in base commit `bdacbb6` of `integration-catalogue.yaml`, a human-owned file; merging that commit into this branch is needed so that label identifiers can be sent (FR-019, FR-027). Tech lead, before implement (plan OD-5).
- **OI-4** — which feature carries the incident response runbook and SOCI reporting support (NFR-SEC-S08). Product owner, at the next replanning.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-008 brief, 2026-12-01 | Not a file |
| `features.yml` | F-008 entry, 2026-12-01 | `9dd2af7a712e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 2026-12-01 | `8becd454d0de` |
| `specs/002-connector-framework-and-mock/spec.md` | F-002 approved spec | `2f74236774ef` |
| `data/synthetic/seeds/sys-010.json` | F-003 pack 1.0.0 | `3fba974dabea` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-1.md` | Spec gate feedback 1, 2026-12-01 | `a6968ba358b1` |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-2.md` | Spec gate feedback 2, 2026-12-01 | `91a98889ff5f` |
| `specs/008-audit-labels-security-monitoring/reviews/spec-review.md` | Independent review, pass 1 | `00f6ac65f6c3` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd 2.7.0 | `b68c85187c06` |

## Gate status

G2: approved 2026-12-01 by the approval record `governance/approvals/008-audit-labels-security-monitoring/G2.yaml`. The spec changed after that approval, first to resolve checklist items and then to apply plan feedbacks 1 and 2; the changes are listed in `checklists/spec-changes.md` for re-approval at the plan gate (G3).

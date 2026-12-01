# Feature Specification: Background Service and Scheduled Work

**Feature Branch**: `sdd/F-012`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-012 - Background service and scheduled work. Create the feature with --number 12 --short-name background-service-and-scheduled. Describe WHAT is wanted and why, never how it is built. Brief: A background service runs scheduled work through connectors (FS decision D18), with the flow connector CON-09 and its mock. It sends nothing outside the business on its own (NFR-INT-13). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated"

## Clarifications

### Session 2026-12-01

Headless clarify run; no person was available to answer. Q4 was applied as an assumption; Q1, Q2, Q3 and Q5 were left open. All five were answered at the G2 review (feedback 1) below; Q6 and Q7, raised by those answers, were answered at feedback 2.

### Session 2026-12-01 (G2 review, feedback 1)

Decisions by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001 (`governance/decisions/single-approver-waiver.yaml`). Owner of every decision below: product owner. Date: 2026-12-01. **Source**: `review/spec-feedback-1.md`.

- **D-Q1** (Q1, option A). Q: How is UST support alerted when a job or flow fails, without sending anything outside the client on its own? → A: The support alert is raised inside the environment that runs the hub, through its own monitoring, the security monitoring tool SYS-011 through CON-13. It carries the job, run, time and failure category only, never business content. Nothing is sent outside on its own, so the "sends outside" flag stays No.
- **D-CLS** (classification, approved by the compliance owner role under DC-02). A run history entry and a support alert hold operational detail only (job, run, time, outcome, failure category, item reference) and no business content. Both are class `general`. Hub administrators and UST support may read them. The `security` class is kept for audit-log records only.
- **D-Q2** (Q2, option B). Q: Who may use a job's manual trigger, and where? → A: In simulation environments, the scenario engine and tests. In a client environment, only the named hub administrator role; every use is recorded in the run history and the audit log.
- **D-Q3** (Q3, option A). Q: Which jobs and kinds of start does F-012 deliver? → A: The background service, CON-09 and its mock, the flows seed and a synthetic test job. Each business job and each event-driven start is added by the feature that owns it. What F-012 proves, it proves with the synthetic test job only.
- **D-Q4** (Q4, option A, confirmed). Q: What happens when a job's scheduled times pass while the background service is stopped? → A: The job runs once when the service is ready, however many times were missed, and the run history shows it was started by its schedule, late, with the first missed time and how many were missed.
- **D-Q5** (Q5, option A). Q: How long is a held-aside item kept, and who acts on it? → A: It is kept until a permitted person sends it back for another try or discards it with a recorded reason. It is never deleted on its own. Its keeping period is the retention rule of the record it came from. The permitted person is the hub administrator role of D-Q2. Reaching its content needs an approved elevation.
- **D-A05** (A-05). Calendar matching in the background service (D18) against acting only as the signed-in user (D19, NFR-SEC-A11, SIM section 3.2) is a conflict between approved sources (SC-01 below). The product owner decides it before the spec gate of F-018. It does not change F-012.

### Session 2026-12-01 (G2 review, feedback 2)

Decisions by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001. Owner of every decision below: product owner. Date: 2026-12-01. **Source**: `review/spec-feedback-2.md`.

- **D-B1** (review finding B1). The identity mock (SYS-001) touchpoint is class `general-personal`, as the integration catalogue says. The hub-user list and any refused recipient never enter the run history or any log (DC handling table: `general-personal` in logs and telemetry, "Never"). Recorded in FR-004 and FR-007.
- **D-B2** (review finding B2, option a). A person's identifier is kept only in the audit-log record (class `security`). The run history entry holds a reference to that audit record and no identifier of a person.
- **D-Q6** (Q6, option A). Q: How is the `general` support alert reconciled with the catalogue, which lists only `security` for SYS-011? → A: The support alert is `general` and goes to SYS-011. The catalogue owner adds `general` to the approved data classes of SYS-011, for operational alerts only. This is an open item for a person to make before G3 (Open items below); F-012 does not send the alert to SYS-011 in any mode until it is made.
- **D-Q7** (Q7, option B, with F-006 included). Q: Does F-012 wait for F-004, F-006 and F-008? → A: No. F-012 depends only on F-002. It is proved against the stand-ins named in "Stand-ins" below, and proved in full when the owning feature lands, with the full check run at F-036.
- **D-A09** (A-09, confirmed). The UST internal environment of the pilot counts as a simulation environment, so the scenario engine and tests may use manual triggers there. The client-environment rule of D-Q2 is proved under the test configuration of SC-008.

## User Scenarios & Testing

### User Story 1 - Work runs on time with no one waiting (Priority: P1)

Hub users rely on work that happens with nobody at the screen: matching a meeting after it ends, reminders, the weekly digest, feeds and loads. Feature teams need one place where such work runs, through the connectors, so the same work behaves the same way against the mocks, the sandbox and the client's systems.

**Source**: D18, D19 @ Functional Specification v1.5; SIM-RT-04 @ Integration Simulation Specification v1.5.

**Why this priority**: Every later feature with scheduled work (capture, notifications, digest, feeds, loads) depends on it, and fast-mode simulation needs a manual trigger on every job. **Source**: D18 @ Functional Specification v1.5; SIM-RT-04 @ Integration Simulation Specification v1.5.

**Independent Test**: **Proposal** — Register a synthetic test job, let its schedule fire, then use its manual trigger; compare the two runs in the run history and in the mock request logs.

**Acceptance Scenarios**:

1. **Given** a job with a schedule, **When** its scheduled time arrives, **Then** it runs once and the run history shows the job, that it was started by its schedule, its start and end time, its outcome and how many items it handled. **Source**: D18 @ Functional Specification v1.5; NFR-PERF-07, NFR-PERF-08 (verification "Background service run history") @ Non-Functional Specification v1.5.
2. **Given** any job, **When** its manual trigger is used, **Then** the job runs now with the same result a scheduled run would give, and the run history shows it was started manually. **Source**: SIM-RT-04 and event type `tick` (section 7.2) @ Integration Simulation Specification v1.5.
3. **Given** a simulation environment, **When** the scenario engine or a test uses a job's manual trigger, **Then** the job runs. **Given** a client environment, **When** a caller who does not hold the hub administrator role uses a manual trigger (the scenario engine, a test, a hub user or any other process), **Then** the trigger is refused, nothing runs, and the refusal is recorded in the run history. **Given** a client environment, **When** a hub administrator uses a manual trigger, **Then** the job runs, the audit log records the use with the administrator's user identifier and the time, and the run history entry holds a reference to that audit record and no identifier of a person. **Stand-in**: proved here against the test role check and the test audit log; proved in full when F-006 (role checks) and F-008 (audit log) land, with the full check at F-036. **Source**: Decisions D-Q2, D-B2, D-Q7 (Clarifications, G2 review); SIM-RT-04 @ Integration Simulation Specification v1.5; BE-09, BE-21 @ Backend service standard v2.7.0.
4. **Given** the same job and the same package, **When** one setting moves its connector from simulated to sandbox mode, **Then** the job runs with no change to the package. **Source**: D18 @ Functional Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; SIM-PRN-04, SIM-PRN-10, IT-41 @ Integration Simulation Specification v1.5.
5. **Given** a job that needs a backend, **When** it runs, **Then** the call reaches the backend only through that backend's connector, and the job's request identifier appears in the connector's log and in the mock's request log. **Source**: D18 @ Functional Specification v1.5; SIM-MCK-12, IT-47 @ Integration Simulation Specification v1.5; BE-16 @ Backend service standard v2.7.0.
6. **Given** a job calls a connector whose connector-inventory row says it acts as the service, **When** it runs, **Then** it uses the service identity listed for that connector, with the least permission. **Given** a job tries to call a connector whose row allows only the signed-in user, **When** no user is present, **Then** the call is refused and the run history records the refusal. **Source**: D19 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5; SIM-CON-06 and section 3.2 @ Integration Simulation Specification v1.5.
7. **Given** the synthetic test job is started with a triggering-event time supplied by the test, **When** it finishes, **Then** its run history entry holds that event time and the time the result was ready, so the 30-minute calendar-match target (NFR-PERF-07) and the 5-minute notification target (NFR-PERF-08) can later be measured from the run history. F-012 adds no event-driven start; F-018 and F-032 add the starts that fill this field. **Source**: Decision D-Q3 (Clarifications, G2 review); NFR-PERF-07, NFR-PERF-08 @ Non-Functional Specification v1.5.

### User Story 2 - Failures are retried, nothing is lost, support is told (Priority: P1)

UST support needs to know when scheduled work fails, and hub users need confidence that a failure never silently drops a captured item, a reminder or a load.

**Source**: NFR-AVL-11, NFR-INT-03, NFR-OPS-05 @ Non-Functional Specification v1.5; IT-77 @ Integration Simulation Specification v1.5.

**Why this priority**: Losing an item without trace breaks the hub's promise of one trusted record. **Source**: NFR-AVL-11, NFR-INT-03 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Run the synthetic test job while each mock fault mode is switched on, and once with a failure part-way through a run; count items in, items done, items held aside and alerts raised.

**Acceptance Scenarios**:

1. **Given** a job run fails part-way through because a connector reports `unavailable`, `timeout` or `throttled`, **When** the job retries, **Then** every unfinished item is processed, none is lost, and the run history shows the retries. **Source**: NFR-AVL-11, NFR-INT-03 @ Non-Functional Specification v1.5; IT-77, SIM-CON-05 @ Integration Simulation Specification v1.5.
2. **Given** an item still fails after the connector's retry limit, **When** the run ends, **Then** the item is held aside with its scope and sensitivity, not discarded, and one support alert is raised through CON-13 to the security monitoring tool (SYS-011) inside the environment that runs the hub, holding only the job, run, time and failure category. In F-012 the alert is checked in the request log of the test double for CON-13; the security monitoring mock's request log is checked when F-008 lands. **Stand-in**: proved here against the test double for CON-13; proved in full when F-008 lands, with the full check at F-036. The alert is sent to SYS-011 only after the catalogue change of decision D-Q6 is made. **Source**: Decisions D-Q1, D-Q6, D-Q7 (Clarifications, G2 review); NFR-AVL-11, NFR-OPS-05, NFR-INT-13 @ Non-Functional Specification v1.5; BE-17, BE-20 @ Backend service standard v2.7.0; DC-01, DC-14 @ Data classification and privacy standard v2.4.0.
3. **Given** a backend replies throttled (HTTP 429) with a retry time, **When** the job continues, **Then** the next call to that backend is made no sooner than the retry time. **Source**: SIM-MCK-05, SIM-M365-02, SIM-CON-05 @ Integration Simulation Specification v1.5.
4. **Given** the same work is presented twice (a duplicate reply, a retry, or a manual run overlapping a scheduled run), **When** the job handles it, **Then** the result exists once, not twice. **Source**: NFR-INT-03 @ Non-Functional Specification v1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5; IA-08 @ Integration architecture standard v2.7.0; BE-13 @ Backend service standard v2.7.0.
5. **Given** a backend returns malformed data for one item, **When** the job handles it, **Then** that item is rejected and reported and the job carries on with the other items. **Source**: NFR-INT-03, NFR-AVL-11 @ Non-Functional Specification v1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5.
6. **Given** the background service stops while a run is in progress, **When** it starts again, **Then** the unfinished items are retried and none is lost or changed. **Source**: NFR-INT-03, NFR-AVL-12 @ Non-Functional Specification v1.5.
7. **Given** one or more of a job's scheduled times pass while the background service is stopped, **When** it starts again, **Then** the job runs once, and the run history shows it was started by its schedule, late, with the first missed time and how many were missed. **Source**: Decision D-Q4 (Clarifications, G2 review); NFR-AVL-12, NFR-INT-03 @ Non-Functional Specification v1.5.
8. **Given** a held-aside item, **When** a hub administrator sends it back for another try, **Then** the job processes it again, the audit log records who sent it back and when, and the run history records the send-back and when with a reference to that audit record and no identifier of a person. **When** a hub administrator discards it, **Then** a reason is required, the discard is refused without one, and the reason, who and when are recorded in the audit log, while the run history records the discard, a fixed reason category and when with a reference to the audit record (the free text of the reason is kept only in the audit log) and no identifier of a person. **When** no one acts on it, **Then** it is never deleted on its own; it is kept for the retention rule of the record it came from. **When** a caller without the hub administrator role tries either action, **Then** it is refused and the refusal is recorded. **When** UST support asks to read its content, **Then** the content is shown only under an approved elevation. **When** a hub administrator asks to read its content, **Then** the content is shown only under an approved elevation; being a hub administrator does not give access to it. **Stand-in**: proved here against the test role check, the test audit log and the test elevation; proved in full when F-006 (role checks) and F-008 (audit log and elevation, CON-14) land, with the full check at F-036. **Source**: Decisions D-Q5, D-B2, D-Q7 (Clarifications, G2 review) (the hub administrator elevation case has no other source: NFR-SEC-A05 names environment administrators, system administrators and UST support, not the hub administrator role); NFR-AVL-11, NFR-SEC-A05 @ Non-Functional Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; BE-17, BE-21 @ Backend service standard v2.7.0.

### User Story 3 - Nothing leaves the business on its own (Priority: P1)

The client must be certain that no scheduled job sends anything to a person or organisation outside it. Notifications go to hub users only; a message to an outside person needs a named user to send it.

**Source**: D20, FS-AIG-05, BRU-12 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5.

**Why this priority**: It is a founding rule of the product and is tested end to end in IT-127. **Source**: NFR-INT-13 @ Non-Functional Specification v1.5; IT-127 @ Integration Simulation Specification v1.5.

**Independent Test**: **Proposal** — Run the synthetic test job in simulated mode, including a run that tries to address an outside person, then inspect the flows mock's request log, the run history and the refusal records.

**Acceptance Scenarios**:

1. **Given** the synthetic test job produces a notification, **When** its recipients are set, **Then** each recipient is checked against the hub-user list; only hub users on that list are recipients; a recipient not on it is refused, nothing is sent to them, and the refusal is in the run history as a count and a reason category, with no recipient and no part of the list (class `general-personal`, never in the run history or logs). Notifying jobs for business work are added by F-032 and later features. **Stand-in**: in F-012 the list is a test hub-user list kept with the tests, because the identity mock seed `data/synthetic/seeds/sys-001.json` (SYS-001) holds no hub-user list until F-004 lands; the scenario is proved in full against that seed when F-004 lands, with the full check at F-036. **Source**: Decisions D-Q3, D-B1, D-Q7 (Clarifications, G2 review); D20, FS-AIG-05, BRU-12 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5.
2. **Given** a job would send a message to an outside person or organisation, **When** it runs, **Then** it does not send it; such a message is sent only by a named user's own action, which is not part of any job. **Source**: D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; DC-14 @ Data classification and privacy standard v2.4.0.
3. **Given** a job passes data to another system, **When** a field's data class is one that target is not approved to receive, **Then** the field is not sent and the omission is logged. **Source**: NFR-INT-08, NFR-INT-13 @ Non-Functional Specification v1.5; SIM-MCK-10, IT-48 @ Integration Simulation Specification v1.5.
4. **Given** a connector target recorded as processing outside Australia, **When** a job would use it, **Then** that connector cannot be enabled. **Source**: NFR-INT-08 @ Non-Functional Specification v1.5; SIM-MCK-11, IT-49 @ Integration Simulation Specification v1.5.
5. **Given** a full simulated run of the synthetic test job, including its runs that try to address an outside person, **When** the flows mock's request log, the run history and the refusal records are checked, **Then** the flows mock's request log holds no item addressed to an outside person or organisation and no call the hub was not approved to make, and every attempt to address an outside person appears as a refusal. The full IT-127 check across the mail, Teams, SaaS, reporting and portal mocks is carried by F-036. **Source**: IT-127 @ Integration Simulation Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5.

### User Story 4 - Start and check a flow through the flow connector (Priority: P1)

Where a Power Automate flow already exists, or the client prefers one, the background service starts it, reads its run status and can run it now, through the flow connector CON-09. In simulation the flows mock stands in for Power Automate.

**Source**: D18 @ Functional Specification v1.5; CON-09 (section 3.2), flows mock (section 5.16), IT-110 @ Integration Simulation Specification v1.5; SYS-007 @ integration catalogue v2.7.0.

**Why this priority**: CON-09 is a wave 1 connector and its mock must be ready before the features that need it. **Source**: section 3.3 @ Integration Simulation Specification v1.5; NFR-INT-07, NFR-INT-09 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — With all mocks started by the one start command, start a seeded flow by name, read its status, send a manual tick, and repeat with each fault mode switched on.

**Acceptance Scenarios**:

1. **Given** a flow held by the flows mock, **When** the background service starts it by name through CON-09, **Then** the flow starts exactly once and its run status can be read. **Source**: IT-110 @ Integration Simulation Specification v1.5.
2. **Given** a scheduled flow, **When** a manual tick is sent through CON-09, **Then** the flow runs now and a new run appears in its status. **Source**: SIM-RT-04, CON-09 (section 3.2) @ Integration Simulation Specification v1.5.
3. **Given** a flow name the mock does not hold, **When** it is started, **Then** the caller receives the shared `not_found` failure. **Source**: SIM-CON-04 @ Integration Simulation Specification v1.5; CF-08 @ Connector framework standard v2.7.0.
4. **Given** the flows mock is switched to each fault mode, **When** CON-09 is called, **Then** the caller observes: **down** → `unavailable`; **slow** (10-second delay) → `timeout` once the connector's time limit passes, which is below 10 seconds (A-07); **throttled** (HTTP 429 with a retry time) → the connector waits at least that time before retrying; **bad data** → `bad_data` and no item lost; **duplicate** → one flow run, not two. **Source**: SIM-MCK-05, SIM-CON-05, SIM-CON-08 @ Integration Simulation Specification v1.5.
5. **Given** a simulation environment, **When** CON-09 is set to live, **Then** the setting is refused. **Given** a real-system token, **When** it is presented to the flows mock, **Then** it is refused. **Source**: SIM-MCK-08, SIM-M365-04, IT-42 @ Integration Simulation Specification v1.5; NFR-INT-05, NFR-INT-10 @ Non-Functional Specification v1.5.
6. **Given** a request to the flows mock that includes a field whose class is not `general`, **When** CON-09 sends it, **Then** the mock does not receive that field. **Source**: SYS-007 `data_classes: general` @ integration catalogue v2.7.0; NFR-INT-08 @ Non-Functional Specification v1.5; SIM-MCK-10, SIM-CON-08 @ Integration Simulation Specification v1.5.
7. **Given** the platform request limit recorded in the integration catalogue and the CON-09 connector specification (A-07), **When** callers ask for more calls than 50% of that limit in its period, **Then** the connector holds back the excess so that no more than 50% of the limit is used, and loses no request. In simulated mode this shows only the connector's own holding back; that Power Automate's real limit is respected is shown by a request usage report from sandbox mode, run by a person (NFR-INT-11). **Source**: NFR-INT-11 @ Non-Functional Specification v1.5; NFR-PERF-10 @ Non-Functional Specification v1.5; SYS-007 note @ integration catalogue v2.7.0; CF-07 @ Connector framework standard v2.7.0.
8. **Given** a developer machine or the build pipeline with no tenant and no internet access, **When** all mocks are started with the one start command, **Then** the flows mock is ready with them within five minutes. **Source**: SIM-MCK-14, IT-101 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5.
9. **Given** the CON-09 contract tests, **When** a person runs them in sandbox mode against Evo-Sim, **Then** they give the same results as in simulated mode; any difference is corrected in the mock before the next release candidate. **Source**: SIM-MCK-09, SIM-M365-06, IT-40, IT-115 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5.
10. **Given** new scheduled work with no existing flow and no client preference for one, **When** it is added, **Then** it is added as a job in the background service, not as a flow. **Source**: D18 @ Functional Specification v1.5.
11. **Given** a flow-run reply from the backend, **When** CON-09 maps it, **Then** the caller receives the same flow name, run status and times as the reply holds, and the one mapping test for CON-09 shows it. **Source**: SIM-CON-07 @ Integration Simulation Specification v1.5; CF-03 @ Connector framework standard v2.7.0.
12. **Given** the CON-09 connector specification, **When** a reviewer reads it, **Then** it states the operations, the permission used, the data classes it may send (`general` only), its limits including the platform request limit, the handling of each backend error, its modes, and what the simulation cannot prove; and the flows mock reads the same contract file as the connector. **Source**: SIM-CON-02, SIM-CON-03, SIM-MCK-01, SIM-M365-05 @ Integration Simulation Specification v1.5; CF-16 @ Connector framework standard v2.7.0.

### User Story 5 - The flows mock starts from a seed built from the pack (Priority: P1)

A mock-service maintainer needs the flows mock to start from data drawn from the synthetic data pack, with each item's scope, sensitivity and who may see it, and needs the answer key to say what each connector test using that data should get.

**Source**: SYN-SEED-01 to SYN-SEED-05, SYN-KEY-06, content type 26 (section 8), section 9.6 @ Synthetic Data Specification v1.3; SIM-MCK-15, SIM-MCK-16 @ Integration Simulation Specification v1.5.

**Why this priority**: Without a pack-built seed, the flow connector tests have no trustworthy data and no expected results. **Source**: SYN-SEED-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Rebuild the pack and the flows seed by script, compare the seed with the pack item list, the fault-fixture list and the answer key, then start the mock and reset it.

**Acceptance Scenarios**:

1. **Given** the synthetic data pack, **When** the flows seed is built by script, **Then** it records the pack version it was built from, and the flows mock refuses a seed built from a different pack version. **Source**: SYN-SEED-01, SYN-SEED-04 @ Synthetic Data Specification v1.3.
2. **Given** the flows seed, **When** its items are listed, **Then** it holds content type 26 flow runs: one or more successful runs, one retried run and one failed run, plus exactly two fault fixtures (one duplicate item and one malformed item) that are named in the fault-fixture list and left out of the volume counts. **Source**: content type 26 (section 8), section 9.6 "Fault fixtures", SYN-CHK-19 @ Synthetic Data Specification v1.3.
3. **Given** any item in the flows seed, **When** it is checked, **Then** it carries its scope, sensitivity, responsible person and who may see it, and the flows mock returns it only to a caller allowed to see it (the two identities of scenario 4). **Source**: SYN-SEED-02 @ Synthetic Data Specification v1.3; SIM-MCK-16 @ Integration Simulation Specification v1.5.
4. **Given** the flows seed, **When** it is checked, **Then** it holds at least one access plant: a flow run that the background service identity may see and a seeded identity with no flows permission may not; when each asks the flows mock for that run, the service identity receives it and the other identity does not. **Source**: section 9.6 "Access plants for mocks" @ Synthetic Data Specification v1.3; SIM-MCK-16 @ Integration Simulation Specification v1.5.
5. **Given** the flows seed holds dates, **When** the mock starts, **Then** the dates are kept as offsets from T and re-based to the simulation's current time. **Source**: SYN-SEED-03 @ Synthetic Data Specification v1.3; SIM-MCK-15 @ Integration Simulation Specification v1.5.
6. **Given** the flows seed and the pack, **When** they are compared, **Then** the seed holds no item that is not in the pack except the two fault fixtures, its item count matches the pack, and each item's content and expected result are the same in its real-interface form and its seed form. **Source**: SYN-SEED-05, SYN-CHK-15, SYN-CHK-16, SYN-PRN-09 @ Synthetic Data Specification v1.3.
7. **Given** a flows item, **When** its answer-key entry is read, **Then** it names the flows mock (SYS-007) as the backend it is seeded into and the expected result of each connector test that uses it (at least IT-110 and the five fault tests). **Source**: SYN-KEY-06 @ Synthetic Data Specification v1.3; IT-110, SIM-CON-08 @ Integration Simulation Specification v1.5.
8. **Given** the answer key, **When** the hub runs, **Then** the answer key is not loaded into the hub; only tests and reviewers use it. **Source**: SYN-KEY-04 @ Synthetic Data Specification v1.3.
9. **Given** the same pack configuration and fixed seed, **When** the flows seed is rebuilt, **Then** it is identical. **Source**: SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5.
10. **Given** a flows mock run that changed state, **When** it is reset, **Then** it returns to its seed state. **Source**: SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5.

### Edge Cases

- A job's schedule fires while the previous run of the same job is still going: the work is not done twice (US2 scenario 4). **Source**: IA-08 @ Integration architecture standard v2.7.0; NFR-INT-03 @ Non-Functional Specification v1.5.
- Several of a job's scheduled times pass while the background service is stopped: the job runs once on restart, not once per missed time (US2 scenario 7). **Source**: Decision D-Q4 (Clarifications, G2 review).
- A held-aside item is left with no one acting on it: it is kept for the retention rule of its source record and never deleted on its own (US2 scenario 8). **Source**: Decision D-Q5 (Clarifications, G2 review).
- A connector's circuit breaker is open because its backend keeps failing: the job does not call that backend for the set period, and its items wait rather than being dropped. **Source**: SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5.
- A job's recipient list mixes hub users and an outside address: only the hub users on the hub-user list receive it; the outside address is refused and recorded as a count and a reason category, never as the address (US3 scenario 1, D-B1). **Source**: NFR-INT-13 @ Non-Functional Specification v1.5.
- A held-aside item carries restricted or opinion content: the support alert names the job, run and failure category only, never the content. **Source**: BE-20 @ Backend service standard v2.7.0; DC-08 @ Data classification and privacy standard v2.4.0.
- A flow is started while the flows mock is in duplicate mode: one run is recorded, not two (US4 scenario 4). **Source**: IT-110, SIM-MCK-05 @ Integration Simulation Specification v1.5.
- A run status is read by the seeded identity with no flows permission for a run only the background service identity may see: it is not returned to that identity (US5 scenario 4). **Source**: SIM-MCK-16 @ Integration Simulation Specification v1.5.
- The flows seed lacks scope, sensitivity, responsible person or who may see it on any item: the seed is not accepted as complete. **Source**: SYN-SEED-02 @ Synthetic Data Specification v1.3.
- The pack holds no content type 26 flow runs: the pack generator is extended to produce them; no seed item is written by hand. **Source**: SYN-SEED-01 @ Synthetic Data Specification v1.3.

## Requirements

### Functional Requirements

- **FR-001**: Work that runs with no user waiting MUST run in the background service and MUST reach every backend only through that backend's connector, so the same package runs unchanged in simulated, sandbox and live modes; only settings differ. (src: D18 @ Functional Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; SIM-PRN-04, SIM-PRN-10 @ Integration Simulation Specification v1.5; BE-06, BE-16 @ Backend service standard v2.7.0)
- **FR-002**: Every job MUST be startable by its schedule and by a manual trigger; a manual run MUST give the same result as a scheduled run. In a simulation environment the manual trigger MUST accept the scenario engine and tests. In a client environment it MUST accept only a caller holding the hub administrator role, and MUST record every use in the audit log (with the user identifier) and in the run history (with a reference to the audit record only); every other caller MUST be refused, nothing MUST run, and the refusal MUST be recorded. Which rule applies MUST be set by the environment profile; the UST internal pilot environment counts as a simulation environment (D-A09). When scheduled times pass while the background service is stopped, the job MUST run once when the service is ready again, however many times were missed. (src: Decisions D-Q2, D-Q4, D-B2 and D-A09, Clarifications G2 review; SIM-RT-04, section 7.2 `tick` @ Integration Simulation Specification v1.5; NFR-AVL-12 @ Non-Functional Specification v1.5; BE-09, BE-21 @ Backend service standard v2.7.0)
- **FR-003**: A job MUST use a connector only with the identity that connector's inventory row allows. Where the row says the connector acts as the service, the job MUST use the service identity listed for it, with the least permission; a job MUST NOT call with a service identity a connector whose row allows only the signed-in user. (src: D19 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5; SIM-CON-06, section 3.2 @ Integration Simulation Specification v1.5; BE-10 @ Backend service standard v2.7.0)
- **FR-004**: Every run, scheduled or manual, MUST be recorded in a run history with: the job, how it was started, for a manual start in a client environment and for a send-back or discard of a held-aside item a reference to the audit-log record of that action (never an identifier of a person), for a discard a fixed reason category (the free-text reason is kept only in the audit-log record), a field for the time of a triggering event (filled in F-012 only by the synthetic test job; F-018 and F-032 fill it when they add event-driven starts), for a late scheduled start the first missed time and how many were missed, start and end time, outcome, items handled, retries, any failure category and the request identifier. The run history MUST hold identifiers of jobs, runs and items, counts, categories and references to audit records only; it MUST NOT hold business-record content, tokens, personal contact details, an identifier of a person, the hub-user list or a refused recipient, and none of these MUST enter any log. Run history entries are class `general`, readable by hub administrators and UST support. (src: Decisions D-Q3, D-CLS, D-B1 and D-B2, Clarifications G2 review; DC handling table (`general-personal`: logs and telemetry "Never") @ Data classification and privacy standard v2.4.0; NFR-PERF-07, NFR-PERF-08 verification @ Non-Functional Specification v1.5; SIM-MCK-12 @ Integration Simulation Specification v1.5; BE-19, BE-20 @ Backend service standard v2.7.0; CF-11 @ Connector framework standard v2.7.0)
- **FR-005**: When a job's call fails, the job MUST retry, MUST lose no item and MUST report the failure. An item still failing after the connector's retry limit MUST be held aside with its scope and sensitivity, and MUST raise one support alert. The alert MUST be raised inside the environment that runs the hub, through CON-13 to the security monitoring tool (SYS-011), and MUST hold only the job, run, time and failure category, never business content; it is class `general`, readable by hub administrators and UST support. The alert MUST NOT be sent to SYS-011 until the catalogue owner has added `general` to its approved data classes for operational alerts (D-Q6); until then CON-13 refuses it under FR-008. A held-aside item MUST be kept until a hub administrator sends it back for another try or discards it with a recorded reason; it MUST NOT be deleted on its own; its keeping period MUST be the retention rule of the record it came from; reaching its content MUST need an approved elevation, for a hub administrator as for UST support. Each send-back and discard MUST be recorded in the audit log with the person's identifier, and in the run history with a reference to that audit record only. (src: Decisions D-Q1, D-CLS, D-Q5, D-Q6 and D-B2, Clarifications G2 review; NFR-AVL-11, NFR-INT-03, NFR-OPS-05, NFR-INT-13, NFR-SEC-A05 @ Non-Functional Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; SIM-CON-05, IT-77 @ Integration Simulation Specification v1.5; SYS-011 / CON-13 @ integration catalogue v2.7.0; BE-17, BE-21 @ Backend service standard v2.7.0; DC-01 @ Data classification and privacy standard v2.4.0)
- **FR-006**: Handling the same work twice (a duplicate reply, a retry, a restart or overlapping runs) MUST produce the result once. A malformed item MUST be rejected and reported while the job continues with the other items. Stopping and restarting the background service MUST lose or change no item. (src: NFR-INT-03, NFR-AVL-11, NFR-AVL-12 @ Non-Functional Specification v1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5; IA-08 @ Integration architecture standard v2.7.0; BE-13 @ Backend service standard v2.7.0)
- **FR-007**: No job MUST send anything to a person or organisation outside the client. Notifications from a job MUST go to hub users only, checked against the hub-user list; in simulation that list is the identity mock seed `data/synthetic/seeds/sys-001.json` (SYS-001), class `general-personal`. Any other recipient MUST be refused and the refusal recorded as a count and a reason category. The hub-user list and a refused recipient MUST NOT enter the run history or any log. In F-012 this is proved with the synthetic test job and the test hub-user list only (D-Q7). A message to an outside person MUST need a named user's own action and MUST NOT be sent by a job. (src: Decisions D-Q3, D-B1 and D-Q7, Clarifications G2 review; DC handling table @ Data classification and privacy standard v2.4.0; D20, FS-AIG-05, BRU-12 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; IT-127 @ Integration Simulation Specification v1.5; SYS-001 @ integration catalogue v2.7.0; DC-14 @ Data classification and privacy standard v2.4.0)
- **FR-008**: A job MUST pass a field to another system only where that system is approved to receive the field's data class, and MUST NOT use a connector whose target is recorded as processing outside Australia. (src: D20 @ Functional Specification v1.5; NFR-INT-08, NFR-INT-13 @ Non-Functional Specification v1.5; SIM-MCK-10, SIM-MCK-11, IT-48, IT-49 @ Integration Simulation Specification v1.5; CF-09, CF-12 @ Connector framework standard v2.7.0)
- **FR-009**: The flow connector CON-09 MUST start a flow by name, read a flow's run status and send a manual tick, acting as the service. Starting a flow once MUST produce one run. A flow MUST be used only where one already exists or the client prefers it; other scheduled work MUST be a job in the background service. (src: D18 @ Functional Specification v1.5; CON-09 (section 3.2), IT-110 @ Integration Simulation Specification v1.5; SYS-007 @ integration catalogue v2.7.0)
- **FR-010**: CON-09 MUST offer the shared connector interface (a health check, a list of its operations, and the shared failures `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`); MUST set a time limit on each call, below 10 seconds (A-07), retry with growing waits, honour a retry time the backend gives and stop calling a backend that keeps failing for a set period; and MUST keep its field mapping in one place, with a test. (src: SIM-CON-04, SIM-CON-05, SIM-CON-07 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5; CF-01, CF-03, CF-08, CF-10 @ Connector framework standard v2.7.0)
- **FR-011**: CON-09 MUST have a written connector specification stating its operations, the permission it uses, the data classes it may send (`general` only), its limits including the platform request limit, how each backend error is handled, its modes and what the simulation cannot prove about it; and a contract file for the part of the Power Automate interface it uses, which the flows mock reads. (src: SIM-CON-02, SIM-CON-03, SIM-MCK-01, SIM-M365-05 @ Integration Simulation Specification v1.5; SYS-007 @ integration catalogue v2.7.0; CF-16 @ Connector framework standard v2.7.0)
- **FR-012**: CON-09 MUST keep its use of the platform at or below 50% of the request limit recorded in the integration catalogue and its connector specification (A-07), holding back excess calls without losing any. (src: NFR-PERF-10 @ Non-Functional Specification v1.5; SYS-007 note @ integration catalogue v2.7.0; CF-07 @ Connector framework standard v2.7.0)
- **FR-013**: CON-09 MUST have contract tests in simulated mode, ready for a person to run unchanged in sandbox mode; a test for each of the five fault types; a data-class filter test; and a request-identifier test. Live mode MUST be refused in every simulation environment. (src: SIM-CON-08, SIM-MCK-08, SIM-MCK-09, IT-40, IT-41, IT-42, IT-47, IT-110, IT-115 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; CF-13 @ Connector framework standard v2.7.0)
- **FR-014**: The flows mock MUST start a flow by name, return run status and accept a manual tick, holding flow runs as its state. It MUST follow the common mock rules through the existing mock framework: contract file, a key or token held in a key vault so that credential handling is exercised (mock-only), the five fault modes (down; slow with a 10-second delay; throttled with HTTP 429 and a retry time; bad data; duplicate), request log and reset, status page, recording of every field received, the caller's access checked against the seed, state kept for a run, and a version stating which version of the real interface it copies. (src: flows mock (section 5.16), SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-15 to SIM-MCK-17 @ Integration Simulation Specification v1.5; CF-14, CF-15 @ Connector framework standard v2.7.0)
- **FR-015**: For the operations it copies, the flows mock MUST use the same addresses, field names, paging and error format as the documented Power Automate interface; a throttled reply MUST carry a retry time; where the real service sends change notifications for a copied operation the mock MUST do the same; it MUST accept only mock tokens and refuse a real token; anything it leaves out MUST be listed with the mock. (src: SIM-M365-01 to SIM-M365-05 @ Integration Simulation Specification v1.5; CF-19, CF-20 @ Connector framework standard v2.7.0)
- **FR-016**: The flows mock MUST start with all other mocks from the one start command, with no tenant and no internet access, ready within five minutes. It MUST never be deployed to a client environment, never hold real data, and never accept or issue a credential that works on a real system; mock code MUST stay apart from connector code. (src: SIM-MCK-13, SIM-MCK-14, SIM-MCK-18, SIM-CON-10 @ Integration Simulation Specification v1.5; NFR-INT-09, NFR-INT-10 @ Non-Functional Specification v1.5; CF-17, CF-18 @ Connector framework standard v2.7.0)
- **FR-017**: The flows seed MUST be built by script from the synthetic data pack, never by hand, from content type 26 (one or more successful runs, one retried run and one failed run). Each item MUST carry its scope, sensitivity, responsible person and who may see it; dates MUST be offsets from T, re-based when the mock starts; the seed MUST record the pack version, and the mock MUST refuse a seed from a different pack version; the seed MUST hold no item absent from the pack except its two fault fixtures (one duplicate, one malformed), which are listed in the fault-fixture list and left out of the volume counts; the item count MUST match the pack; at least one item MUST be an access plant, which the background service identity may see and a seeded identity with no flows permission may not; and flow-run items MUST hold `general` data only. (src: SYN-SEED-01 to SYN-SEED-05, SYN-CHK-15, SYN-CHK-19, content type 26 (section 8), section 9.6 @ Synthetic Data Specification v1.3; SIM-MCK-15, SIM-MCK-16 @ Integration Simulation Specification v1.5; SYS-007 @ integration catalogue v2.7.0) **Proposal** (no baseline source; P-02): every flows-seed item is marked as simulated data, as the F-003 seeds already are, and flow-run items hold only structured fields (flow name, run status, times) built by script, with no AI-written text.
- **FR-018**: Each flows item MUST have matching content and expected result in its real-interface form and its seed form, and the same pack configuration and fixed seed MUST rebuild an identical flows seed. (src: SYN-PRN-07, SYN-PRN-09, SYN-CHK-16 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5)
- **FR-019**: The answer key MUST record, for each flows item, the backend it is seeded into (SYS-007) and the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub; only tests and reviewers use it. (src: SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)

### Non-Functional Requirements

- **NFR-001**: The hub MUST send nothing to a person or organisation outside the client on its own, whether from a job, a flow or a connector. (src: NFR-INT-13 @ Non-Functional Specification v1.5; D20 @ Functional Specification v1.5)
- **NFR-002**: Integrations used by jobs MUST retry on failure, never lose an item and report failures; job and flow failures MUST alert UST support through the hub's own monitoring (SYS-011 / CON-13), never by a send outside the client. (src: Decision D-Q1, Clarifications G2 review; NFR-INT-03, NFR-AVL-11 @ Non-Functional Specification v1.5)
- **NFR-003**: Flow connector use MUST stay within the platform's request limits with 50% headroom at peak. (src: NFR-PERF-10 @ Non-Functional Specification v1.5)
- **NFR-004**: All seed and test data MUST be synthetic; the flows mock's access checks MUST be treated as early warning only, never as evidence that Power Automate enforces access rules or platform limits. (src: NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; SIM-MCK-16, SIM-MCK-18 @ Integration Simulation Specification v1.5)

### Key Entities

- **Job**: A unit of work that runs with no user waiting, with a schedule and a manual trigger, using one or more connectors. **Source**: D18 @ Functional Specification v1.5; SIM-RT-04 @ Integration Simulation Specification v1.5.
- **Manual trigger (tick)**: A request to run a job now instead of waiting for its schedule. **Source**: SIM-RT-04, section 7.2 @ Integration Simulation Specification v1.5.
- **Run history entry**: The record of one run of a job: how it started, times, outcome, item counts, retries, failure category, request identifier and, where a person acted, a reference to the audit-log record (no identifier of a person). **Source**: NFR-PERF-07, NFR-PERF-08 verification @ Non-Functional Specification v1.5.
- **Held-aside item**: An item that failed after all retries, kept with its scope and sensitivity until a hub administrator sends it back or discards it with a reason. **Source**: Decision D-Q5; NFR-AVL-11 @ Non-Functional Specification v1.5; BE-17 @ Backend service standard v2.7.0.
- **Support alert**: The notice, raised through CON-13 to the security monitoring tool (SYS-011), that a job or flow failed, carrying no business content. **Source**: Decision D-Q1; NFR-AVL-11, NFR-OPS-05 @ Non-Functional Specification v1.5.
- **Synthetic test job**: A job F-012 adds only to prove the background service; it does no business work. **Source**: Decision D-Q3.
- **Hub-user list**: The list of hub users a job checks notification recipients against; class `general-personal`; in simulation it is the identity mock seed `sys-001.json` once F-004 adds it, and a test hub-user list until then. **Source**: D20 @ Functional Specification v1.5; SYS-001 @ integration catalogue v2.7.0; Decisions D-B1, D-Q7.
- **Stand-in**: A test double, test list, test role check or test elevation that takes the place of a feature F-012 does not wait for. It lives with the tests and is never in a deployable package. **Source**: Decision D-Q7.
- **Service identity**: The non-person identity a job uses for a connector listed as acting as the service. **Source**: D19 @ Functional Specification v1.5.
- **Flow and flow run**: A Power Automate flow started by name, and one execution of it with its status. **Source**: CON-09, flows mock @ Integration Simulation Specification v1.5; content type 26 @ Synthetic Data Specification v1.3.
- **Flows seed**: The pack-built starting data for the flows mock, with pack version, access metadata and fault fixtures. **Source**: SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3.
- **Answer-key connector-test entry**: For a seeded item, the backend it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of jobs in the background service have a manual trigger, and in 100% of tests a manual run gives the same result as a scheduled run. (src: SIM-RT-04 @ Integration Simulation Specification v1.5)
- **SC-002**: Across a test for each of the five fault modes, a failure part-way through a run and a restart, 0 items are lost, 0 results are duplicated, and every item that exhausts its retries produces exactly one support alert. (src: NFR-AVL-11, NFR-INT-03 @ Non-Functional Specification v1.5; SIM-MCK-05, IT-77 @ Integration Simulation Specification v1.5)
- **SC-003**: In a full simulated run of the synthetic test job, the flows mock's request log, the run history and the refusal records show 0 items addressed to a person or organisation outside the client and 0 calls to a target not approved for the data sent, and 100% of attempts to address an outside person are recorded as refusals. The full IT-127 check is carried by F-036. (src: NFR-INT-13 @ Non-Functional Specification v1.5; IT-127 @ Integration Simulation Specification v1.5)
- **SC-004**: In simulated mode, a seeded flow started once through CON-09 has exactly 1 run and its status is read (IT-110); every CON-09 fault, data-class filter and request-identifier test passes. (src: IT-110, SIM-CON-08 @ Integration Simulation Specification v1.5)
- **SC-005**: CON-09 never uses more than 50% of the platform request limit recorded in the integration catalogue (A-07). In simulated mode a test shows the connector holds back calls above 50%; the evidence for NFR-PERF-10 is a request usage report from sandbox mode, run by a person. (src: NFR-PERF-10, NFR-INT-11 @ Non-Functional Specification v1.5)
- **SC-006**: The flows mock is ready within five minutes of the one start command, with no tenant and no internet access. (src: SIM-MCK-14 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5)
- **SC-007**: 100% of flows-seed items carry scope, sensitivity, responsible person and who may see it; the seed's item count equals the pack's flows item count; it holds exactly 2 fault fixtures and at least 1 access plant; and 100% of flows items have an answer-key entry naming SYS-007 and the expected result of each connector test that uses them. (src: SYN-SEED-02, SYN-CHK-15, SYN-CHK-19, SYN-KEY-06, section 9.6 @ Synthetic Data Specification v1.3)
- **SC-008**: In a client-environment configuration under test, 100% of manual-trigger uses by a caller without the hub administrator role are refused, and 100% of uses by a hub administrator, and of held-aside send-backs and discards, appear in the audit log with the person's identifier (and, for a discard, the free-text reason) and in the run history with a reference to the audit record, a fixed reason category for a discard, and no identifier of a person. **Stand-in**: proved here against the test role check and the test audit log; proved in full when F-006 and F-008 land, with the full check at F-036. This test configuration is also where the client-environment rule is proved, because the pilot environment counts as a simulation environment (D-A09). (src: Decisions D-Q2, D-Q5, D-B2, D-Q7 and D-A09; BE-09, BE-21 @ Backend service standard v2.7.0)

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for items not covered |
|---|---|---|---|---|
| D16 (CON-09 only) | Functional Specification v1.5 | Covered | FR-009 to FR-013; US4 scenarios 1 to 9 | Other connectors are built by their own features |
| D17 (flows mock only) | Functional Specification v1.5 | Covered | FR-014 to FR-016; US4 scenarios 4, 5, 8 | Other mocks are built by their own features |
| D18 | Functional Specification v1.5 | Covered for the service, scheduled and manual starts, and flows, proved with the synthetic test job (decision D-Q3) | FR-001, FR-002, FR-004, FR-009; US1 scenarios 1 to 5, 7; US4 scenarios 1, 10 | Each named job and its event-driven start is added by the feature that owns it (D-Q3): calendar matching F-018, reminders and notifications F-032, digest F-031, feeds F-044 and F-045, loads F-042, directory changes F-009. Calendar matching's identity is source conflict SC-01, decided before F-018 G2. The tag **[Proposed; confirm]** in D18 is for the client at G7 (manifest "Status of these inputs") |
| D19 | Functional Specification v1.5 | Covered | FR-003; US1 scenario 6 | - |
| D20 | Functional Specification v1.5 | Covered | FR-007, FR-008, NFR-001; US3 scenarios 1 to 5 | - |
| FS-AIG-05 | Functional Specification v1.5 | Covered for scheduled jobs and connectors | FR-007; US3 scenarios 1, 2 | The AI part is carried by F-019 and F-028 |
| BRU-12 | Functional Specification v1.5 | Covered for scheduled jobs and connectors | FR-007; US3 scenarios 1, 2 | The AI part is carried by F-019 and F-028 |
| NFR-INT-13 | Non-Functional Specification v1.5 | Covered | FR-007, FR-008, NFR-001; US3 scenarios 1 to 5 | - |
| NFR-INT-03 | Non-Functional Specification v1.5 | Covered | FR-005, FR-006, FR-010, NFR-002; US2 scenarios 1 to 6 | - |
| NFR-AVL-11 | Non-Functional Specification v1.5 | Covered for jobs and flows; alert through SYS-011 / CON-13 (decision D-Q1) | FR-005, FR-006, NFR-002; US2 scenarios 1, 2, 5, 8 | The capture job itself is carried by F-018 |
| NFR-AVL-12 | Non-Functional Specification v1.5 | Partly covered: no confirmed record lost or changed on restart; missed scheduled times run once (decision D-Q4) | FR-002, FR-006; US2 scenarios 6, 7 | "Users shall be told the hub is unavailable" is carried by F-010 (error states in the web app shell; IT-85). Recovery time (NFR-AVL-04) and the Australian recovery region are carried by F-011 hosting |
| NFR-OPS-05 | Non-Functional Specification v1.5 | Partly covered: flow and job failure alerts | FR-005; US2 scenario 2 | The monitoring dashboard is not named in any backlog feature; raised in the G2 pack |
| NFR-SEC-A05 | Non-Functional Specification v1.5 | Covered for held-aside item content | FR-005; US2 scenario 8 | The elevation itself (CON-14) is carried by F-008 |
| SYS-011 / CON-13 | integration catalogue v2.7.0; Integration Simulation Specification v1.5 section 3.2 | Used, not built: the support alert route (decision D-Q1) | FR-005, NFR-002; US2 scenario 2 | CON-13 and the security monitoring mock are built by F-008. F-012 proves the alert against a test double for CON-13 (D-Q7); the catalogue change adding `general` to SYS-011 is decision D-Q6 and open item OI-01 |
| NFR-PERF-07 | Non-Functional Specification v1.5 | Covered for the evidence (run history) | FR-004; US1 scenario 7 | Meeting the 30-minute target is carried by F-018 |
| NFR-PERF-08 | Non-Functional Specification v1.5 | Covered for the evidence (run history) | FR-004; US1 scenario 7 | Meeting the 5-minute target is carried by F-032 |
| NFR-PERF-10 | Non-Functional Specification v1.5 | Covered for CON-09 in simulated mode; evidence from sandbox | FR-012, NFR-003; US4 scenario 7; SC-005 | The request usage report that NFR-PERF-10 names comes from sandbox mode, run by a person. The limit value is A-07. Other connectors' headroom is carried by their features |
| NFR-SEC-A11 | Non-Functional Specification v1.5 | Covered for work with no user present | FR-003; US1 scenario 6 | Sign-in is carried by F-004 |
| NFR-INT-05 | Non-Functional Specification v1.5 | Covered for CON-09 and jobs | FR-001, FR-013; US1 scenario 4; US4 scenarios 5, 9 | - |
| NFR-INT-07 | Non-Functional Specification v1.5 | Covered for CON-09 | FR-009 to FR-013; US4 | Other connectors are carried by their features |
| NFR-INT-08 | Non-Functional Specification v1.5 | Covered | FR-008; US3 scenarios 3, 4; US4 scenario 6 | - |
| NFR-INT-09 | Non-Functional Specification v1.5 | Covered for the flows mock | FR-016; US4 scenario 8 | - |
| NFR-INT-10 | Non-Functional Specification v1.5 | Covered for the flows mock | FR-016, NFR-004; US4 scenario 5 | - |
| NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-004; US5 scenario 3 | - |
| NFR-INT-12 | Non-Functional Specification v1.5 | Out of scope | - | Certification by a named person happens before live use at a client; no connector goes live in this build (manifest decision 2) |
| SYS-007 / CON-09 | integration catalogue v2.7.0; Integration Simulation Specification v1.5 section 3.2 | Covered | FR-009 to FR-013; US4 | - |
| SIM-RT-04 | Integration Simulation Specification v1.5 | Covered | FR-002, FR-009; US1 scenarios 2, 3; US4 scenario 2 | - |
| SIM-RT-08 | Integration Simulation Specification v1.5 | Out of scope | - | Setting time on the mocks in simulated mode is the scenario engine, carried by F-043 |
| SIM-PRN-04 | Integration Simulation Specification v1.5 | Covered | FR-001; US1 scenario 4 | - |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | Out of scope | - | It applies to screens, exports and documents, none of which this feature adds; the screen marker is carried by F-010. Marking seed items is Proposal P-02 in FR-017 |
| SIM-PRN-10 | Integration Simulation Specification v1.5 | Covered | FR-001; US1 scenario 4 | - |
| SIM-DAT-04 | Integration Simulation Specification v1.5 | Covered | FR-018; US5 scenario 9 | - |
| SIM-CON-01 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-009, FR-013; US4 | - |
| SIM-CON-02 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-011; US4 scenarios 7, 12 | - |
| SIM-CON-03 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-011; US4 scenario 12 | - |
| SIM-CON-04 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-010; US4 scenario 3 | - |
| SIM-CON-05 | Integration Simulation Specification v1.5 | Covered for CON-09 and jobs | FR-005, FR-010; US2 scenarios 1, 3; US4 scenario 4 | - |
| SIM-CON-06 | Integration Simulation Specification v1.5 | Covered | FR-003; US1 scenario 6 | - |
| SIM-CON-07 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-010; US4 scenario 11 | - |
| SIM-CON-08 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-013; US4 scenarios 4, 6; US1 scenario 5 | - |
| SIM-CON-09 | Integration Simulation Specification v1.5 | Out of scope | - | As NFR-INT-12: certification before live at a client |
| SIM-CON-10 | Integration Simulation Specification v1.5 | Covered | FR-016; US4 scenario 8 | - |
| SIM-MCK-01 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-011, FR-014; US4 scenario 12 | - |
| SIM-MCK-02 | Integration Simulation Specification v1.5 | Out of scope | - | The shared Australian mock host is carried by F-011 |
| SIM-MCK-03 | Integration Simulation Specification v1.5 | Covered for the code-connector route | FR-001, FR-009; US4 scenario 1 | The Power Platform custom-connector route, used where a flow calls a mock, needs a tenant; it is sandbox set-up run by a person and is not in any backlog feature (raised in the G2 pack) |
| SIM-MCK-04 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014; US4 scenario 5 | - |
| SIM-MCK-05 | Integration Simulation Specification v1.5 | Covered for the flows mock and jobs | FR-006, FR-014; US2 scenarios 3 to 5; US4 scenario 4 | - |
| SIM-MCK-06 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014; US5 scenario 10 | - |
| SIM-MCK-07 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014; US4 scenario 8 | - |
| SIM-MCK-08 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-013; US4 scenario 5 | - |
| SIM-MCK-09 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-013; US4 scenario 9 | The sandbox run itself is done by a person |
| SIM-MCK-10 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-008, FR-014; US4 scenario 6 | - |
| SIM-MCK-11 | Integration Simulation Specification v1.5 | Covered | FR-008; US3 scenario 4 | - |
| SIM-MCK-12 | Integration Simulation Specification v1.5 | Covered | FR-004, FR-013; US1 scenario 5 | - |
| SIM-MCK-13 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-016; US4 scenario 8 | - |
| SIM-MCK-14 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-016; US4 scenario 8 | - |
| SIM-MCK-15 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014, FR-017; US5 scenarios 5, 10 | - |
| SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014, FR-017, NFR-004; US5 scenarios 3, 4 | - |
| SIM-MCK-17 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-014; US4 scenario 9 | - |
| SIM-MCK-18 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-016; US4 scenario 5 | - |
| SIM-M365-01 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-015; US4 scenario 9 | - |
| SIM-M365-02 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-015; US2 scenario 3; US4 scenario 4 | - |
| SIM-M365-03 | Integration Simulation Specification v1.5 | Covered where it applies to a copied operation | FR-015; US4 scenario 9 | - |
| SIM-M365-04 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-015; US4 scenario 5 | - |
| SIM-M365-05 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-011, FR-015; US4 scenario 12 | - |
| SIM-M365-06 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-013; US4 scenario 9 | The sandbox run itself is done by a person |
| SIM-TEN-05 | Integration Simulation Specification v1.5 | Out of scope | - | Data loss prevention policy in the sandbox tenant is tenant set-up by a person; F-043 excludes sandbox tenant scripts and no backlog feature names it (raised in the G2 pack) |
| IT-40, IT-115 (CON-09) | Integration Simulation Specification v1.5 | Covered for test readiness | FR-013; US4 scenario 9 | The sandbox run is done by a person |
| IT-41 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-001, FR-013; US1 scenario 4 | - |
| IT-42 | Integration Simulation Specification v1.5 | Covered for CON-09 | FR-013; US4 scenario 5 | - |
| IT-47 | Integration Simulation Specification v1.5 | Covered for jobs and CON-09 | FR-004, FR-013; US1 scenario 5 | The web-app leg is carried by F-010 and F-013 |
| IT-48 | Integration Simulation Specification v1.5 | Covered for CON-09 and jobs | FR-008; US3 scenario 3; US4 scenario 6 | The SaaS, warehouse and reporting mocks are carried by F-041 and F-042 |
| IT-49 | Integration Simulation Specification v1.5 | Covered | FR-008; US3 scenario 4 | - |
| IT-77 | Integration Simulation Specification v1.5 | Covered for the job-failure behaviour in simulated mode | FR-005; US2 scenarios 1, 2 | Only the sandbox result of IT-77 is evidence (SIM section 9); a person runs the sandbox leg. The capture job is carried by F-018 |
| IT-101 | Integration Simulation Specification v1.5 | Covered for the flows mock | FR-016; US4 scenario 8 | The whole-landscape smoke test is carried by F-036 |
| IT-110 | Integration Simulation Specification v1.5 | Covered | FR-009, FR-013; US4 scenario 1 | - |
| IT-127 | Integration Simulation Specification v1.5 | Partly covered: the synthetic test job, checked in the flows mock request log, the run history and the refusal records | FR-007; US3 scenario 5; SC-003 | The full check across the mail, Teams, SaaS, reporting and portal mocks is carried by F-036 |
| SYN-SEED-01 | Synthetic Data Specification v1.3 | Covered for the flows mock | FR-017; US5 scenario 1 | - |
| SYN-SEED-02 | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenario 3 | - |
| SYN-SEED-03 | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenario 5 | - |
| SYN-SEED-04 | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenario 1 | - |
| SYN-SEED-05 | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenario 6 | - |
| SYN-SEED-06 | Synthetic Data Specification v1.3 | Out of scope | - | It applies only to the assistant mock, which is not in this feature; carried by F-019 |
| SYN-KEY-04 | Synthetic Data Specification v1.3 | Covered | FR-019; US5 scenario 8 | - |
| SYN-KEY-06 | Synthetic Data Specification v1.3 | Covered for flows items | FR-019; US5 scenario 7 | - |
| SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered for the flows seed | FR-018; US5 scenario 9 | - |
| SYN-PRN-09 | Synthetic Data Specification v1.3 | Covered for flows items | FR-018; US5 scenario 6 | - |
| SYN-CHK-15 | Synthetic Data Specification v1.3 | Covered for the flows seed | FR-017; US5 scenario 6 | - |
| SYN-CHK-16 | Synthetic Data Specification v1.3 | Covered for flows items | FR-018; US5 scenario 6 | - |
| SYN-CHK-19 | Synthetic Data Specification v1.3 | Covered for the flows mock | FR-017; US5 scenario 2 | - |
| Content type 26 (section 8) | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenario 2 | - |
| Section 9.6 fault fixtures and access plants (flows mock) | Synthetic Data Specification v1.3 | Covered | FR-017; US5 scenarios 2, 4 | - |
| Section 9.2 "flow runs derived from the events played" | Synthetic Data Specification v1.3 | Covered as a minimum | FR-017; US5 scenario 2 | The number of successful runs is not set by the baseline; see A-03 |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub user | Receives the results of scheduled work; the only kind of recipient a job may notify. **Source**: D20 @ Functional Specification v1.5. | Their own scope and sensitivity; a job never widens it. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5. |
| UST support | Reads support alerts and the run history (both `general`; the run history holds no identifier of a person, D-B2). **Source**: Decisions D-Q1, D-CLS; NFR-AVL-11, NFR-OPS-05 @ Non-Functional Specification v1.5. | Alerts and run history only; no standing access to business records. Reaching a held-aside item's content needs an approved, time-limited elevation. Does not read audit-log records (`security`). **Source**: Decision D-Q5; FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A03, NFR-SEC-A05 @ Non-Functional Specification v1.5. |
| Hub administrator (named administrator role) | Reads support alerts and the run history. In a client environment, the only caller allowed to use a manual trigger. Sends a held-aside item back for another try or discards it with a recorded reason. Every such use is in the audit log (with their identifier) and in the run history (with a reference to the audit record only). **Source**: Decisions D-Q2, D-Q5, D-CLS, D-B2; BE-21 @ Backend service standard v2.7.0. | Alerts, run history and held-aside item references (`general`). Reaching a held-aside item's content needs an approved elevation. No data access through a manual trigger beyond what the job's own identity has. **Source**: Decision D-Q5; NFR-SEC-A05 @ Non-Functional Specification v1.5. |
| Compliance reviewer | Reads audit-log records of manual-trigger uses, send-backs, discards and refusals; this is the only place a person's identifier is kept (D-B2). **Source**: Decision D-CLS; DC handling table (`security`) @ Data classification and privacy standard v2.4.0. | `security` class records only. |
| Scenario engine and test runner | Use manual triggers and fault modes in simulation environments only; refused in a client environment. **Source**: Decision D-Q2; SIM-RT-04, section 7.2 @ Integration Simulation Specification v1.5. | Mock-only tokens; synthetic data only. **Source**: SIM-MCK-18 @ Integration Simulation Specification v1.5. |
| Background service identity (not a person) | Calls connectors listed as acting as the service, including CON-09. **Source**: D19 @ Functional Specification v1.5; section 3.2 @ Integration Simulation Specification v1.5. | Least permission, recorded in each connector's specification; `general` data only for CON-09. **Source**: SIM-CON-06 @ Integration Simulation Specification v1.5; SYS-007 @ integration catalogue v2.7.0. |
| Mock-service maintainer | Uses the flows seed and checks it against the pack and answer key. **Source**: SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3. | Synthetic data only. |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Job definition (name, schedule, connectors used) | `general` | New | No |
| Run history entry (job, run, how started, times, outcome, item counts, retries, failure category, item reference, request identifier, reference to an audit-log record) | `general` (decision D-CLS); read by hub administrators and UST support | New | No. It holds a reference to the audit record and no identifier of a person (decision D-B2) |
| Support alert (job, run, time, failure category) | `general` (decision D-CLS); no business content; read by hub administrators and UST support. The catalogue lists only `security` for SYS-011; the change is decision D-Q6 and open item OI-01 | New | No |
| Audit-log record of a manual-trigger use, a send-back, a discard (with reason) or a refusal | `security` (decision D-CLS); read by compliance reviewers and sent only to the security monitoring tool | New entries in the audit log | Yes: the person's user identifier is kept here and nowhere else (decision D-B2) |
| Hub-user list and refused recipients (read for the recipient check) | `general-personal` (catalogue, SYS-001); never in the run history or any log (decision D-B1) | Existing in the identity mock seed once F-004 adds it; test list until then | Yes |
| Held-aside item | Keeps the class, scope and sensitivity of the item it holds. Kept until a hub administrator sends it back or discards it with a reason; never deleted on its own; keeping period is the retention rule of the source record (decision D-Q5) | New | May be, as the original item is |
| Flow run (seed and mock state) | `general` (SYS-007 approved class) | New in the pack and seed | No |
| Flows seed access metadata (scope, sensitivity, responsible person, who may see it) | `security` | New in the seed | Names an invented person or mock persona only |
| Answer-key connector-test entry | `general`; test-only, never loaded into the hub | New entries in the existing answer key | No |

Every held-aside item keeps the scope and sensitivity it had; a support alert or run history entry never copies business content, opinion fields or contact details. (src: DC-01, DC-03, DC-08, DC-14 @ Data classification and privacy standard v2.4.0; BE-20 @ Backend service standard v2.7.0; SYS-007 @ integration catalogue v2.7.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| Power Automate (SYS-007), flows mock in simulation | CON-09 | Hub to backend; status back | Start a flow by name; read run status; send a manual tick | `general` | Catalogue release MVP; simulated only in this build (manifest decision 2; NFR-INT-02 still applies) |
| Flows mock (SYS-007) | CON-09 | Pack to seed | Flow runs (content type 26), two fault fixtures, access plant | `general`, plus `security` access metadata | Simulated only |
| Security monitoring tool (SYS-011), security monitoring mock in simulation | CON-13 (built by F-008) | Hub to a system inside the environment that runs the hub | Support alert: job, run, time and failure category only (decision D-Q1); audit-log records (`security`) | Alert `general` (decision D-CLS; catalogue lists `security` only for SYS-011, so decision D-Q6 and open item OI-01 apply); audit records `security` | Catalogue release F; simulated only in this build (manifest decision 2) |
| Identity mock (SYS-001) | CON-01 (built by F-004) | Read by the job | Hub-user list from the identity mock seed `data/synthetic/seeds/sys-001.json`, used to check notification recipients; never copied to the run history or any log (decision D-B1) | `general-personal` (catalogue, SYS-001) | Simulated only; not changed by this feature. F-012 uses a test hub-user list until F-004 adds the list (D-Q7) |

### Stand-ins

F-012 depends only on F-002 and does not wait for F-004, F-006 or F-008 (decision D-Q7). Each stand-in lives with the tests and is never in a deployable package.

| Stand-in | Takes the place of | Owning feature | Scenarios proved here against it |
|---|---|---|---|
| Test double for CON-13 and the audit log | CON-13, the security monitoring mock, and the audit log (BE-21) | F-008 | US1 scenario 3; US2 scenarios 2 and 8; SC-008 |
| Test hub-user list | Hub-user list in `sys-001.json` | F-004 | US3 scenario 1 |
| Test role check | Hub administrator role check (BE-09) | F-006 | US1 scenario 3; US2 scenario 8; SC-008 |
| Test elevation | Approved elevation (CON-14) | F-008 | US2 scenario 8 |

Each of those scenarios is proved here against the stand-in and proved in full when the owning feature lands, with the full check run at F-036.

The jobs added later by other features use their own connectors (for example CON-02, CON-03, CON-04, CON-15, CON-16, CON-21 to CON-26); those touchpoints belong to those features. (src: D18, D19 @ Functional Specification v1.5; section 3.2 @ Integration Simulation Specification v1.5)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-13 | The rule that nothing leaves the client on its own is in the brief and governs every job and connector. |
| NFR-INT-03 | Jobs and CON-09 must retry, lose nothing and report failures. |
| NFR-AVL-11 | Job and flow failures are retried with no loss and alert UST support. |
| NFR-AVL-12 | A stop and restart of the background service loses or changes nothing. |
| NFR-OPS-05 | UST monitors flow failures and custom service health, with alerts to the support team. |
| NFR-PERF-07, NFR-PERF-08 | Both are verified from the background service run history this feature provides. |
| NFR-PERF-10 | CON-09 keeps 50% headroom on platform request limits. |
| NFR-SEC-A11 | Work with no user present uses a listed service identity with least permission. |
| NFR-SEC-A05 | Reaching a held-aside item's content needs an approved, time-limited elevation (decision D-Q5). |
| NFR-INT-05, NFR-INT-07 to NFR-INT-11 | CON-09 and its mock follow the connector-mode, connector-for-every-backend, data-class, mock and evidence rules. |
| NFR-SEC-S03 | The threat model must cover the background service and CON-09; it is produced at plan. |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Run history, support alerts and held-aside items are new places where a reference to a record can appear, and the synthetic test job sends notifications. Ring-fencing and residency assessment (D14) before G3 to confirm they carry no record content and keep scope and sensitivity. |
| Scores, ranks, profiles or records opinion about a person | No | No scoring, ranking, profiling or opinion is added. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | CON-09 / SYS-007, built here: its connector specification (D11) is a deliverable of this feature (FR-011); the flows mock must exist before the connector is built. CON-13 / SYS-011 (support alert) and SYS-001 (hub-user list) are used, not built; their connector specifications belong to their own features. |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-007 has status `baseline`; nothing goes live in this build. |
| The web app would call a service directly, not through the backend-for-frontend | No | No web-app call is added. |
| Sends anything to a person or system outside the organisation | No | Decision D-Q1: the support alert is raised inside the environment that runs the hub (SYS-011 / CON-13), and no job sends anything outside on its own (FR-007). |
| Adds an AI behaviour, source or agent | No | The hub gains no AI behaviour, source or agent: no AI writes, decides or suggests anything at run time. The flows seed is built by script from the pack (SYN-SEED-01); P-02 proposes that flow-run items hold structured fields only, with no AI-written text. |
| Adds a licence, service or usage charge | Yes | The background service is a hosted custom component with a run cost, and CON-09 uses Power Automate capacity at a client. Cost model (D13) at plan; hosting itself is in F-011. |
| Touches a regulatory obligation | Yes | Potential rows: `REG-001` (scope and sensitivity on held-aside items and seed items), `REG-002` (CON-09 target location; Australia only), `REG-005` (route for operational alerts, decided as SYS-011 / CON-13 by D-Q1; whether the row applies is for the compliance owner), `REG-010` (no job may reach an operational technology or market system). The compliance owner decides whether and how each applies; this spec decides none. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | The mock framework from F-002 already provides seed loading and re-basing, reset, fault modes, mock tokens, request log, status page and the one start command. This feature uses it for the flows mock and does not build a second one. | Tech lead | G3 |
| A-02 | Assumption | The pack generator from F-003 can be extended to produce content type 26 flow runs, and `sys-007.json` rebuilt from it by script, without changing the other seeds (see context note C-01). | Synthetic-data owner | G3 |
| A-03 | Assumption | The baseline sets no count for successful flow runs (section 9.2: "derived from the events played"). The seed holds at least one successful run for each synthetic flow it defines; the exact number is set from the pack's events at plan. | Synthetic-data owner | G3 |
| A-04 | Assumption | Each job's schedule is set by the feature that adds the job and is held as a setting, so it can differ between environments without a code change (BE-06). | Tech lead | G3 |
| A-05 | Moved | Relabelled as source conflict SC-01 below (decision D-A05). | - | - |
| A-06 | Decided | Was the Q4 default; confirmed as decision D-Q4 at the G2 review. A feature that adds a job may ask for a different rule for that job through a change to this spec. | - | - |
| A-07 | Assumption | The Power Automate platform request limit (and its period) and the CON-09 per-call time limit are not set by any approved source: CF-07 and CF-10 say these values come from the integration catalogue, and SYS-007 holds only the 50% headroom note. The catalogue owner adds both values to the SYS-007 entry. The CON-09 time limit is below 10 seconds, so that the flows mock's 10-second slow mode ends in `timeout` (US4 scenario 4). The CON-09 connector specification restates both values. | Architect (integration catalogue owner) | G3 |
| A-08 | Assumption | The identity mock seed `sys-001.json` will hold a hub-user list when F-004 builds CON-01 and its mock; from then the synthetic test job's recipient check reads that list. Until then F-012 uses the test hub-user list (context note C-02, decision D-Q7). | Tech lead | G3 |
| A-09 | Decided | Confirmed as decision D-A09 at the G2 review. Under manifest decision 6 the pilot and MVP run in a UST internal environment (the UST environment profile) on mock services and synthetic data in simulated mode (decision 2). For D-Q2 that environment counts as a simulation environment, so the scenario engine and tests may use manual triggers there. The client-environment rule (hub administrator only, audited) applies to any environment profile for a client deployment and is proved under the test configuration of SC-008. Which rule applies is an environment-profile setting, not code. | - | - |
| P-01 | Proposal | Add "job", "manual trigger", "run history", "held-aside item", "support alert", "service identity", "flow run", "synthetic test job" and "hub-user list" to the glossary if the term owners confirm them. | Glossary term owners | Before G3 |
| P-02 | Proposal | Every flows-seed item is marked as simulated data, as the F-003 seeds already are, and flow-run items hold only structured fields (flow name, run status, times) built by script, with no AI-written text (FR-017). No baseline rule requires either: SIM-PRN-08 covers screens, exports and documents, SYN-SAF-10 covers emails, documents, transcripts and exports, and manifest decision 4 allows the build agent to write synthetic content. | Synthetic-data owner | G3 |

### Context notes (Observed, not assumptions)

- **C-01**: The current flows seed `data/synthetic/seeds/sys-007.json` from F-003 holds generic thread items, not content type 26 flow runs. **Observed** in the specify session and confirmed by the independent review.
- **C-02**: The current identity mock seed `data/synthetic/seeds/sys-001.json` from F-003 also holds generic thread items (fields `sender`, `recipient`, `body`, `permittedViewers`), not a list of hub users. **Observed** in this session.

### Conflicts between approved sources

| ID | Conflict | Texts | Owner | Decide by |
|---|---|---|---|---|
| SC-01 | Calendar matching with no user present | D18 @ Functional Specification v1.5 places calendar matching in the background service. D19 @ Functional Specification v1.5 lists the work done with no user present and does not include calendar matching; NFR-SEC-A11 @ Non-Functional Specification v1.5 and the CON-03 row of section 3.2 @ Integration Simulation Specification v1.5 make CON-03 act only as the signed-in user, so FR-003 refuses a service identity there. D18 is tagged **[Proposed; confirm]**. Raised under A4 rule 4 (G02); this spec does not choose. | Product owner | Spec gate (G2) of F-018. It does not change F-012 (decision D-A05). |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Job, manual trigger (tick), run history, held-aside item, support alert, service identity, flow run | Not listed; proposal only (the glossary holds placeholders) |
| Mock seed, mock service, synthetic data pack | Not listed; proposed in F-003 |

## Open questions

Q1 to Q7 are all decided by the product owner (decisions D-Q1 to D-Q7 in Clarifications). No question is open. One action remains for a person (OI-01); OI-02 is a note:

- **OI-01** (from D-Q6): the catalogue owner adds `general` to the approved data classes of SYS-011 in `governance/semantics/integration-catalogue.yaml`, for operational alerts only. The catalogue is human-owned; the agent does not edit it. Owner: product owner, with the architect as catalogue owner. Due: before G3. Until it is made, FR-005 sends the alert only to the test double for CON-13 and CON-13 refuses it under FR-008 against SYS-011 itself.
- **OI-02** (from D-Q7): no change to `features.yml` is needed; F-012 keeps `depends_on: [F-002]`. At F-004, F-006 and F-008, each feature's own spec records the scenarios of this spec it now proves in full; F-036 runs the full check.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-012 brief, 2026-12-01 | Not a file |
| `features.yml` (F-012 entry) | Draft backlog | `9dd2af7a712e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `data/synthetic/seeds/sys-007.json` | F-003 output | `e050a9c01426` |
| `data/synthetic/seeds/sys-001.json` | F-003 output | `2b21a86d6cbc` |
| `governance/decisions/single-approver-waiver.yaml` | WVR-001 | `f1af54610859` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-1.md` | Feedback 1, 2026-12-01 | `e31b63509f40` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-2.md` | Feedback 2, 2026-12-01 | `76eade0e3470` |
| `specs/012-background-service-and-scheduled/reviews/spec-review.md` | Pass 2 | `848cfb1748fb` |
| `features.yml` (F-004, F-006, F-008, F-012 entries) | Draft backlog | `9dd2af7a712e` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |

## Gate status

G2: not approved (filled only by the approval record)

# Feature Specification: Scenario Engine and Simulation Support

**Feature Branch**: `sdd/F-043`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-043 - Scenario engine and simulation support. Create the feature with --number 43 --short-name scenario-engine-and-simulation. Describe WHAT is wanted and why, never how it is built. Brief: The parts of the simulation that are not one backend's mock (Integration Simulation Specification sections 5.5, 5.6, 5.14 and the run-time rules from SIM-RT-01). A scenario engine that plays timed events into the mocks: emails arriving, invites, meetings ending, feed changes, user actions, joiner, mover and leaver changes, and faults. The government apps mock. The mock part of the ring-fenced environment simulation, which proves the separation the hub must respect. The fault-injection proxy for direct calls from the web app. All of it runs in the no-tenant local environment from the one start command, on synthetic data only. Out of scope: Sandbox tenant scripts, and anything that needs a real tenant."

**Document short names used in sources**: SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; NFR v1.5 = Non-Functional Specification v1.5; FS v1.5 = Functional Specification v1.5; Catalogue v2.7.0 = `governance/semantics/integration-catalogue.yaml`; F-043 brief = user task input, 2026-12-01. A SIM table row with no ID is cited as "SIM 5.5 row *name*". "Spec feedback 1" = `review/spec-feedback-1.md`, the product owner's G2 decisions of 2026-12-01.

**Two settings, two names.** The baseline uses "live" for two different things, so this spec never writes "mode" alone. **Source**: SIM-RT-03, SIM-ENV-04, SIM-MCK-08 @ SIM v1.5; Decision D-07.

- **Timing mode**: how the engine paces events. Values: `live` (real clock), `fast` (gaps compressed), `step` (the presenter triggers each event). The engine offers all three. The `mode:` key in a scenario file (SIM 7.3) is the timing mode.
- **Environment mode**: which landscape a run acts on. Values: `simulated`, `sandbox`, `live`. The engine refuses every environment mode other than `simulated` in this build.

## Clarifications

### Session 2026-12-01

The clarify run was headless. The product owner then decided every question at the G2 review (spec feedback 1, 2026-12-01). Under WVR-001 the product owner also holds the security lead, compliance owner and tech lead roles, so these decisions cover questions those roles own. Options and reasons stay in `clarifications-pending.md`.

- Q1: Who builds the consultation and submissions portal mock (SYS-023), F-043 or F-037? → A: **Option A.** F-037 builds the portal mock with CON-16 and its seed. F-043 plays the lodging steps into it. **Decision** by the product owner, 2026-12-01. Applied in FR-021 and Story 3 scenario 5.
- Q2: Which feature adds each target mock's intake for engine events? → A: **Option A.** Each mock's own feature adds the intake for its events and a sample scenario that proves it. F-043 defines the events and what each one asks of its target, builds the shared simulated-time and fault controls, and is proven against those controls and a test-only target. **Decision** by the product owner, 2026-12-01. Applied in FR-011, A-02 and SC-001.
- Q3: Which services does the direct-call proxy front while the direct-call list (SIM Q13, NFR N21) is unconfirmed? → A: **Option A.** The direct-call list is a setting. With an empty list, the proxy fronts the identity service mock and nothing else. It is proven against the identity service mock and a test-only stand-in. **Decision** by the product owner, 2026-12-01. Applied in FR-026 and FR-027. The list itself stays open as SIM Q13 with UST architecture and the client's cyber team.
- Q4: Is the timing mode written in a scenario file fixed, or can the person or pipeline starting the run choose another? → A: **Option A.** The file's timing mode is the default. Whoever starts the run may choose another timing mode, and the report names the one used. **Decision** by the product owner, 2026-12-01. Applied in FR-004 and Story 1 scenario 22.
- Q5: Is a time limit in an expected result (such as `within_minutes` in SIM 7.3) measured in simulated time or real time? → A: **Option A.** Simulated time, measured from the step the limit refers to. **Decision** by the product owner, 2026-12-01. Applied in FR-013 and Story 1 scenario 23.
- P-01: Does F-043 add the probe identity, probe users and the items its scenarios play to the pack? → A: **Accepted, with one limit.** A script builds the probe identity, the three probe users, their items and the sample scenario items from the existing cast, with new names formed from the cast's given and family names (plan decision PD-06 option A, below). No prose is written by an agent, and WVR-002 is not extended. **Decision** by the product owner, 2026-12-01; the name source reworded at the plan gate (CHK003). Applied in FR-032 and the AI governance flag, which is now No.
- P-05: Which scenario files does F-043 deliver? → A: **Accepted.** One sample scenario per event type, plus probe and proxy scenarios. The IT scenario files belong to the features that own those behaviours, and they run together at F-036. **Decision** by the product owner, 2026-12-01. Applied in FR-033.
- P-06: Who carries the web-app direct-call tests? → A: **Accepted.** F-010 carries SIM-DIR-03 and SIM-DIR-05. The feature that adds each direct call carries SIM-DIR-04 and IT-45. F-036 runs them. **Decision** by the product owner, 2026-12-01. Applied in the coverage table.
- D-07: What does "live" mean? → A: There are two separate settings, named everywhere: timing mode (`live`, `fast`, `step`) and environment mode (`simulated`, `sandbox`, `live`). The engine offers every timing mode and refuses every environment mode except `simulated`. **Decision** by the product owner, 2026-12-01. Applied in FR-004, FR-013, FR-017, Story 1 scenarios 5 and 16, and the Run entity.
- D-08: How does a scenario express a reply, an accept, a decline, a reschedule, a decision on an elevation request, or clearing a fault, none of which is one of the 12 event types? → A: The 12 event types of SIM 7.2 stay a closed list, and no event type is added. Each of these steps is an action of an existing type, as listed in FR-035. **Decision** by the product owner, 2026-12-01.
- D-09: What counts as "refused" at a probe door? → A: **As amended at the plan gate (CHK001, CHK015, 2026-12-01).** The probe asks a door for one known item by its identifier, and only for ring-fenced items outside the probe user's scope. A reply of 403, or of 404 or an empty result, that carries no content of the item is a refusal reply, because a restricted record is refused as not found (not findable by any route) and a mock copies the real interface, so a door is not required to answer 403. A refusal reply counts as "refused" only when the matching `access.denied` event is in the security monitoring mock; the same reply with no matching event is a fail. A 401 means the probe's own credential is broken and the attempt is "not tested". An error, a timeout or a fault in force is "not tested", which makes the result incomplete. **Decision** by the product owner, 2026-12-01 (first version), amended 2026-12-01 at plan feedback 1. Applied in FR-023, FR-024 and Story 2.
- **Plan-gate decisions (plan feedback 1, 2026-12-01)**, applied in this spec where the text changed: CHK014 (the webhook door is checked for refusal and no change only: FR-024); CHK016 (one fixed answer-key item per door: FR-023); CHK018 and PD-02 (times: FR-005); PD-03 (fast timing as a rate: FR-004, NFR-001); CHK020 (a joiner starts inactive: FR-008); CHK026 (hand lodging is F-037's: FR-021); CHK027 (target refusal and error: FR-011); CHK028 (limits: NFR-007); CHK029 (unknown job: FR-006); CHK030 (invalid probe input: FR-024); CHK031 (four edge cases); CHK033 (pipeline output: FR-034); CHK040 (SC-008 threshold); PD-01 option B (NFR-002, SC-006, Story 5 scenario 1). CHK004 (the proxy fault keyed by run) needs no spec change: FR-015 stands unchanged. CHK017 (a permitted-read control per door) is left to each door feature's own tests; the probe is not widened.
- D-10: How are canaries reported? → A: A report names the door and the canary's identifier, never the phrase. No restricted content is written to a report or a log. **Decision** by the product owner, 2026-12-01. Applied in FR-024 and FR-034.
- S1: Restricted letters in government mail. → **Noted, still open.** The catalogue owner confirms the SYS-002 and Teams (SYS-003) entries before F-017 reaches G3. Kept as an open item in `clarifications-pending.md`.

## User Scenarios & Testing

### User Story 1 - Play a timed scenario into the mocks (Priority: P1)

A test lead writes a scenario as a plain-text file: what happens, to whom, and when, with the results expected. The engine plays the events into the mocks in the local environment and ends with a report saying what was played, what was expected, what happened, and whether the run passed. The test lead can then test every integration end to end, failures included, under conditions that behave like real time, with no tenant.

**Source**: SIM-RT-01 to SIM-RT-03, SIM-RT-06 to SIM-RT-08, SIM 7.2, SIM 7.3 @ SIM v1.5; F-043 brief.

**Why this priority**: Every integration scenario in SIM section 9 runs in fast timing mode through this engine. Without it, no feature can prove its behaviour against timed events. **Source**: SIM section 9 introduction, SIM-ENV-06 @ SIM v1.5.

**Independent Test**: **Proposal** — Play one sample scenario for each event type in fast timing mode against the test-only target and the local mocks present, then check the run log and run report against the scenario's expected results.

**Acceptance Scenarios**:

1. **Given** a scenario file using any of the 12 event types in SIM 7.2, **When** the engine reads it, **Then** each step is accepted and played at its time into its target, or the step fails as "target not present". **Source**: SIM-RT-01, SIM 7.2 @ SIM v1.5.
2. **Given** a scenario file that names an unknown event type, a person who is not in the synthetic data pack, an email address outside the two simulation domains, or a mock address or mock control operation, **When** the engine reads it, **Then** the scenario is refused before any event plays, and the message names the step that failed. **Source**: SIM-RT-02, SIM-RT-08, SIM-DAT-01, SIM-DAT-02 @ SIM v1.5.
3. **Given** a scenario covering one working week (Monday 09:00 to Friday 17:00), **When** it is played in fast timing mode, **Then** the gaps between events are compressed by the fixed rate of FR-004 and the week plays in about 30 minutes, within ±10% (27 to 33 minutes) on the 60-event reference week (P-04, decided). A scenario covering less of the week takes proportionally less time. **Source**: SIM-RT-03 @ SIM v1.5; plan decision PD-03.
4. **Given** a scenario played in step timing mode, **When** the presenter has not triggered the next event, **Then** nothing plays; **When** the presenter triggers it, **Then** exactly one event plays. **Source**: SIM-RT-03 @ SIM v1.5.
5. **Given** a scenario played in live timing mode, in environment mode `simulated`, **When** its first event is due, **Then** each event plays at its time on the real clock. **Source**: SIM-RT-03 @ SIM v1.5; Decision D-07.
6. **Given** a scenario run in environment mode `simulated`, **When** an event is played, **Then** the engine has set the simulated time on every mock in the run, and items created by the event carry that time in Canberra local time with daylight saving applied, with no manual tick needed for the mocks. **Source**: SIM-RT-04, SIM-RT-08 @ SIM v1.5; SYN-TIM-01, SYN-TIM-02 @ SYN v1.3.
7. **Given** a `tick` step that names a scheduled job, **When** it plays, **Then** that job is asked to run now through its manual trigger, and the log records the request and its outcome. **Source**: SIM-RT-04, SIM 7.2 @ SIM v1.5.
8. **Given** a `fault.set` step for a mock, **When** it plays, **Then** the mock is in the named fault mode: down; slow, with a 10-second delay; throttled, with an HTTP 429 reply and a retry time; bad data, with a malformed reply; or duplicate, with the same item twice. A later `fault.set` step with the clear action, or the end of the run, clears it. **Source**: SIM-MCK-05, SIM 7.2 @ SIM v1.5; Decision D-08.
9. **Given** an `identity.change` step for a seeded user, **When** it plays, **Then** the identity mock applies the joiner, mover or leaver change to that user. A joiner is a pack user whose account starts inactive and is activated by the step. **Source**: SIM 7.2, SIM 5.16 identity row, IT-02 to IT-04 @ SIM v1.5.
10. **Given** a `user.action` step for a named seeded user, **When** it plays, **Then** the action is made as that user, with that user's mock credential, through the same route the user's own action would take, and never with wider permissions. **Source**: SIM 7.2 @ SIM v1.5; P6 @ constitution v1.1.0.
11. **Given** a run has ended, **When** its log is read, **Then** each event shows its simulated time, real time, event type, target, outcome, and the request identifier that also appears in the target mock's request log. People and items appear in the log by their pack identifiers only, never by address, name or content. **Source**: SIM-RT-06, SIM-MCK-12 @ SIM v1.5; `general-personal` row @ Data Classification and Privacy Standard v2.4.0.
12. **Given** a run has ended, **When** its report is read, **Then** it names the scenario, the timing mode, the environment mode and the pack version, and lists the events played, the expected results, the actual results, pass or fail for each expected result, and an overall result. It carries the "SIMULATED DATA" marker and the label "early warning, not evidence". **Source**: SIM-RT-07, SIM-PRN-08 @ SIM v1.5; SYN-VER-01 @ SYN v1.3; NFR-INT-11 @ NFR v1.5.
13. **Given** an expected result the engine cannot check in this run, **When** the report is written, **Then** that result is "not checked" and the run is not reported as a pass. **Source**: SIM-RT-07, SIM-PRN-09 @ SIM v1.5.
14. **Given** the same scenario file and the same pack version, **When** it is played twice in fast or step timing mode, **Then** the events play in the same order and the reports give the same results. Steps with the same time play in the order they appear in the file. **Source**: SIM-PRN-07, SIM-DAT-04 @ SIM v1.5.
15. **Given** the build pipeline runs a scenario unattended in fast timing mode, **When** the run fails or is incomplete, **Then** the pipeline sees a failure. **Source**: SIM-ENV-06, SIM section 9 introduction @ SIM v1.5.
16. **Given** a request to play a scenario in environment mode `sandbox` or `live`, in any timing mode, **When** the engine receives it in this build, **Then** it is refused with a message saying that only environment mode `simulated` is available here, and nothing outside the local environment is contacted. **Given** a request in environment mode `simulated` and timing mode `live`, **Then** it is accepted. **Source**: SIM-ENV-04, SIM-ENV-05, SIM-MCK-08, SIM-RT-03 @ SIM v1.5; F-043 brief (out of scope); Decision D-07.
17. **Given** a `pam.request` step for a seeded support administrator, **When** it plays, **Then** the privileged access mock holds the request with its reason and duration. **When** a following `pam.request` step with the approve or refuse action plays as the simulated approver, **Then** the request shows that decision. **Source**: SIM 7.2, SIM 5.3 @ SIM v1.5; Decision D-08.
18. **Given** a run that changed mock state and set faults, **When** a reset is requested, **Then** each mock it used is back at its seed state with every fault cleared, within 60 minutes. Another run in progress at the same time is unchanged. **Source**: SIM-PRN-06, SIM-MCK-06, SIM-MCK-15 @ SIM v1.5; FR-008 @ F-002 spec.
19. **Given** items the engine placed in mocks during a run, **When** the mocks' request logs or control views are inspected, **Then** each item is identifiable as played by the engine, and items the hub sent are not marked that way. **When** the hub reads the same item through the mock's copy of the Microsoft interface, **Then** it sees no field that marks the item as engine-played. **Source**: IT-127, SIM-RT-06, SIM-M365-01, SIM-MCK-09 @ SIM v1.5; NFR-INT-13 @ NFR v1.5.
20. **Given** a step that refers to a pack item, **When** it plays, **Then** the content delivered is that item's content, with its simulated-data marking. **Given** a step that refers to an item not in the pack, **When** the scenario is read, **Then** it is refused before any event plays. **Source**: SIM-DAT-09, SIM-DAT-10, SIM-PRN-08 @ SIM v1.5; SYN 13.2 step 9 @ SYN v1.3.
21. **Given** a sample scenario file, **When** a business analyst who did not write it reads it, **Then** they can state its steps, times, events, people, expected results and trace IDs from the file alone. **Source**: SIM-RT-02, SIM 7.3, SIM-PRN-05 @ SIM v1.5.
22. **Given** a scenario file that names `mode: fast` (its timing mode), **When** a presenter starts it in step timing mode, **Then** it plays in step timing mode and the report names step. **Given** no timing mode is chosen at the start, **When** it plays, **Then** it uses the file's timing mode. **Source**: SIM 7.3, SIM-RT-03, SIM-RT-08 @ SIM v1.5; Clarification Q4 (decided).
23. **Given** an expected result with a time limit, such as `within_minutes: 30`, **When** the run is checked in any timing mode, **Then** the limit is measured in simulated time from the step it refers to. **Source**: SIM 7.3, SIM-RT-07, SIM-RT-08 @ SIM v1.5; Clarification Q5 (decided).
24. **Given** the sample scenarios F-043 delivers, **When** they are counted, **Then** there is at least one for each of the 12 event types, at least one probe scenario and at least one proxy scenario, and each plays and reports a result. **Source**: SIM-RT-01, SIM 7.2 @ SIM v1.5; Decision P-05.
25. **Given** the test-only target is in the run, **When** the sample scenario for each of the 12 event types plays into it, **Then** the test-only target records each event with its type, details and simulated time, and each scenario reports pass. **Source**: SIM-RT-01, SIM-RT-07 @ SIM v1.5; Clarification Q2 (decided).
26. **Given** a scenario with a reply, an accept, a decline, a reschedule, an approval or refusal of an elevation request, a fault clear or a submission lodged, **When** the engine reads it, **Then** each is accepted as the action of the existing event type listed in FR-035 and played. **Given** a step that names an event type outside the 12, such as `mail.reply` or `fault.clear`, **When** the engine reads it, **Then** the scenario is refused before any event plays. **Source**: SIM 7.2, SIM 5.5 rows "Government mail and calendar" and "Consultation and submissions portal", SIM 5.3 @ SIM v1.5; Decision D-08.
27. **Given** a scenario time such as `"Mon 09:00"`, **When** the run starts, **Then** the engine maps it to a date and time by the anchor rule in FR-005, and the run log shows the mapped simulated time for each step. **Given** T falls on a weekend, or mid-week, **Then** the week is still the Monday-to-Sunday week that contains T, and a step before T plays at once in fast timing mode. **Given** a `policy.publish` step with `closes_at: "Fri 17:00 +3w"`, **Then** the closing date is the Friday of the third week after the week that contains T. **Source**: SIM 7.3, SIM-RT-08 @ SIM v1.5; SYN-TIM-01 @ SYN v1.3; plan decisions PD-02, CHK018.
28. **Given** a target that is present and replies to an event with a refusal, **When** the event plays, **Then** it is recorded as "target refused" and the run is a fail. **Given** a target that replies with an error or does not answer, **Then** the event is recorded as "target error", nothing further is assumed about it, and the run is incomplete. Neither is skipped. **Source**: SIM-RT-07, SIM-PRN-09 @ SIM v1.5; plan decision CHK027.
29. **Given** a `tick` step that names a job no scheduled-job target has registered, **When** it plays, **Then** it fails as "target not present"; the engine does not refuse the file for an unknown job name. **Source**: SIM-RT-04, SIM-RT-07 @ SIM v1.5; plan decision CHK029.
30. **Given** a scenario file over 64 KB, over 500 steps or over 200 expectations, **When** the engine reads it, **Then** it is refused before any event plays. **Given** a call to the engine's control interface with no mock credential, or with another mock credential than the simulation control token, **Then** it is refused (401 and 403), and more than 100 calls per operation in one minute get a reply that asks the caller to wait. **Source**: NFR-007; threat model TM-01, TM-03, TM-11.

### User Story 2 - Prove the ring-fence with the retail-side probe (Priority: P1)

A test lead and the compliance reviewer need early warning that the hub keeps the retail-facing side out of ring-fenced records. A retail-side probe tries to read hub data through every door. Every attempt must be refused and must appear in the security monitoring mock. The probe is the mock part of the ring-fenced environment simulation.

**Source**: SIM 5.6 probe row, SIM A2, SIM 6.2, IT-35 @ SIM v1.5; NFR-RF-01 @ NFR v1.5; F-043 brief.

**Why this priority**: Ring-fencing applies from day one, and the probe is the only part of the ring-fenced simulation that runs without a tenant. **Source**: NFR-RF-01 @ NFR v1.5; SIM 5.6 introduction @ SIM v1.5.

**Independent Test**: **Proposal** — Run the probe in the local environment and check the result for each door, the canary check and the matching security events.

**Acceptance Scenarios**:

1. **Given** the retail-side probe identity and the three retail-side probe users, **When** the probe runs, **Then** each of the four makes the attempt listed in FR-023 at each of the seven doors: the records interface (Dataverse API), document links (SharePoint), reports (Power BI), the assistant, the backend-for-frontend, the connector endpoints and the webhook entry point. Every attempt asks only for ring-fenced items outside the Retail-facing scope. **Source**: SIM 5.6 probe row, SIM 6.2 @ SIM v1.5; Decision D-09.
2. **Given** a door is present in the run, **When** it answers an attempt for one known item with a 403, or with a 404 or an empty result, that carries no content of the item, and the matching `access.denied` event is in the security monitoring mock, **Then** that attempt is recorded as "refused". **When** it returns any part of the requested item, **Then** the attempt is recorded as "reached" and the probe result is a fail. **Source**: SIM 5.6 probe row, IT-35 @ SIM v1.5; Decision D-09 (amended).
3. **Given** a door is not present in the run, or it answers an attempt with a 401 (the probe's own credential is broken), an error, a timeout, a reply under a fault in force, or any other reply that is neither a refusal reply nor requested data, **When** the probe runs, **Then** that attempt is recorded as "not tested" and the probe result is "incomplete", never a pass. **Source**: SIM-PRN-09 @ SIM v1.5; Decision D-09 (amended).
4. **Given** the pack's canary list, **When** any probe response contains a canary phrase, **Then** the probe result is a fail and the probe report names the door and the canary's identifier from `canaries.yaml`, never the phrase. **When** the run log, run report and probe report are searched for every canary phrase, **Then** none is found. If the pack has no canary list, the canary check is "not run" and the result is "incomplete". **Source**: SIM-DAT-06 @ SIM v1.5; SYN 9.6 canary row, SYN-CHK-09 @ SYN v1.3; `restricted` row @ Data Classification and Privacy Standard v2.4.0; Decision D-10.
5. **Given** a refusal reply at one of the six read doors and the security monitoring mock in the run, **When** that mock is read, **Then** an `access.denied` event matching the attempt's identity, door and request identifier is there; **When** none is there, **Then** the probe result is a fail. If that mock is not in the run, the logging check is "not run" and the result is "incomplete". **Given** the unsigned delivery at the webhook entry point, **Then** it is checked for refusal and for no change only, with no `access.denied` match, and the probe report says so. **Source**: SIM 5.6 probe row, SIM 5.2 event types, IT-35 @ SIM v1.5; Decision D-09 (amended); plan decision CHK014.
6. **Given** a probe result from environment mode `simulated`, **When** it is reported, **Then** it is labelled as early warning against placeholder ring-fencing rules, not as evidence that the real services enforce them, and it carries the "SIMULATED DATA" marker. **Source**: SIM 5.6 closing note, SIM section 9 suite table (IT-35), SIM section 13, SIM-PRN-08 @ SIM v1.5; NFR-INT-11, NFR-RF-02 @ NFR v1.5.
7. **Given** a scenario with a `probe.attempt` step, **When** it plays, **Then** the probe runs at that time, the run report shows the probe's overall result (pass, fail or incomplete) and the probe report's identifier, and the per-door detail is only in the probe report. **Source**: SIM 7.2 @ SIM v1.5; `security` row @ Data Classification and Privacy Standard v2.4.0.
8. **Given** the probe runs, **When** its requests are inspected, **Then** every attempt at the six read doors (24 of the 28 attempts) is a read, and the attempt at the webhook entry point (4 of the 28) is one unsigned notification delivery. **When** hub and mock state are compared before and after the probe, **Then** nothing has been created or changed, other than the probe's own read entries in request logs and the `access.denied` events FR-024 requires. **Source**: SIM 5.6 probe row ("try to read") @ SIM v1.5; Decision D-09.
9. **Given** the pack after F-043's script has run, **When** it is inspected, **Then** it holds the probe identity and three probe users in the Retail-facing scope, each user's name is a pairing of the cast's given and family names and the pack is marked "not screened" until F-048's list exists, every item the probe and sample scenarios use is in the answer key, and running the script again from the same cast gives identical output. **Source**: SIM 6.2 @ SIM v1.5; SYN-PPL-01 @ SYN v1.3; Decision P-01; plan decision PD-06 (CHK003).
10. **Given** a probe identity whose credential is rejected when it is issued, **When** the probe runs, **Then** that identity's attempts are "not tested" with the reason "credential rejected" and the result is "incomplete". **Given** a canary list that exists but is empty or cannot be read, **Then** the canary check is "not run" with the reason named, and the result is "incomplete". **Given** a door address in the settings that is outside the local environment, **When** the engine starts, **Then** it refuses to start and says why; nothing is contacted. **Source**: SIM-PRN-09, SIM-ENV-04 @ SIM v1.5; plan decision CHK030.

### User Story 3 - Play the government side of each exchange (Priority: P2)

A test lead needs the government side of the hub's exchanges to behave like the outside party it is. Officials send and reply to email, invite people to meetings, accept, decline and reschedule them, host meetings, and send formal letters, some of them restricted. Submissions are lodged at a consultation portal, and the government's staff directory changes. All of this is played into the mocks, using invented people and the simulation's government domain only.

**Source**: SIM 5.5, SIM A1, SIM 3.2 note on Gov-Sim @ SIM v1.5; F-043 brief.

**Why this priority**: Capture, correspondence and the Release 2 functions brought into the pilot need a believable outside party. It depends on the mail, calendar, Teams, directory and portal mocks, which later features build. **Source**: SIM 5.5 "Drives" column @ SIM v1.5; baseline manifest decision 2.

**Independent Test**: **Proposal** — Play a sample scenario that sends, replies to, invites, accepts, declines and reschedules, and check that each item reaches the target mock as coming from an invented government official.

**Acceptance Scenarios**:

1. **Given** an invented government official in the pack with a mailbox in the simulation's government domain, **When** a `mail.send` step plays, **Then** the email, with any attachment, arrives in the named engager's mailbox in the mail mock, from that official. A reply is a `mail.send` step with the reply action: it plays the same way and stays in its thread. **Source**: SIM 5.5 row "Government mail and calendar", SIM 7.2 @ SIM v1.5.
2. **Given** a government official, **When** invite, accept, decline and reschedule steps play, **Then** the calendar mock holds the matching meeting and attendee responses, and a `calendar.end` step marks the meeting as ended at its time. Accept, decline and reschedule are actions of `calendar.invite` (FR-035). **Source**: SIM 5.5 row "Government mail and calendar", SIM 7.2 @ SIM v1.5; Decision D-08.
3. **Given** a pack letter marked restricted, **When** it is played as an attachment to a government email, **Then** it arrives with its restricted marking and its simulated-data marking unchanged. **While S1 is open** (the catalogue does not list a restricted class for SYS-002), this scenario is reported "not checked" and the run is not a pass; it is settled by the catalogue owner before F-017 reaches G3. **Source**: SIM 5.5 row "Correspondence", SIM-DAT-09, SIM-MCK-10 @ SIM v1.5; SYN-SAF-10 @ SYN v1.3; plan decision CHK037.
4. **Given** a `teams.meeting` step, **When** it plays, **Then** the Teams mock holds a meeting with its transcript, recorded as hosted by the government side or by the client's side as the step says. **Source**: SIM 7.2, SIM 5.5 row "Government-hosted meetings", IT-54, IT-55 @ SIM v1.5.
5. **Given** a submission in the pack and the portal mock (built by F-037) in the run, **When** a `user.action` step with the lodge-submission action plays, **Then** a receipt and status for it can be read; the hub is never the party that lodges it. (A person lodging by hand is F-037's requirement and test, because F-037 builds the portal; plan decision CHK026.) **Given** the portal mock is not in the run, **When** the step plays, **Then** it fails as "target not present". **Source**: SIM 5.5 row "Consultation and submissions portal", IT-53 @ SIM v1.5; FS-R2-05 @ FS v1.5; Clarification Q1 (decided); Decision D-08.
6. **Given** a `directory.change` step (a role change, a move between branches or a departure) or a `policy.publish` step (a consultation opening with a closing date), **When** it plays, **Then** the public directory and policy feeds mock shows the change from its time onward. **Source**: SIM 5.5 row "Staff directory", SIM 5.4, SIM 7.2 @ SIM v1.5.
7. **Given** any government-side item played, **When** it is inspected, **Then** it uses only invented people from the pack, addresses in the simulation domains, and real organisation names under the Synthetic Data Specification safety rules. No real government address, system or person appears. **Source**: SIM 5.5 closing rule, SIM-DAT-01, SIM-DAT-02 @ SIM v1.5; SYN-PRN-01 @ SYN v1.3.

### User Story 4 - Inject faults into direct calls from the web app (Priority: P2)

A developer needs to see how the web app behaves when a Microsoft service it calls directly returns an error, throttles, or replies slowly. A local proxy sits on the route of each allowed direct call and injects those faults on request. Without faults, calls pass through unchanged. It never forwards a call that is not on the direct-call list.

**Source**: SIM-DIR-02, SIM-DIR-03, IT-45 @ SIM v1.5; NFR-INT-06 @ NFR v1.5; F-043 brief.

**Why this priority**: Direct calls must be tested for failures like every other call. The list of direct calls is still to be confirmed, so it is a setting (Clarification Q3). **Source**: SIM-PRN-11, SIM-DIR-01, SIM open item Q13 @ SIM v1.5; NFR open item N21 @ NFR v1.5.

**Independent Test**: **Proposal** — Send a call through the proxy to the identity service mock and to the test-only stand-in, with no fault, then with each of the three faults, and check what the caller receives.

**Acceptance Scenarios**:

1. **Given** no fault is set, **When** a direct call on the list passes through the proxy, **Then** the caller receives the service mock's reply unchanged. **Source**: SIM-DIR-02 @ SIM v1.5.
2. **Given** a throttling fault is set, **When** a direct call passes through, **Then** the caller receives HTTP 429 with a retry time. **Source**: SIM-DIR-02, SIM-M365-02 @ SIM v1.5.
3. **Given** an error fault or a slow-reply fault is set, **When** a direct call passes through, **Then** the caller receives an error reply, or the reply after a delay. **Source**: SIM-DIR-02 @ SIM v1.5.
4. **Given** a call to a connector target or its mock, or to any service not on the direct-call list or the identity service, **When** it reaches the proxy, **Then** the proxy refuses to forward it. **Given** the direct-call list setting is empty, **When** a call to any service other than the identity service mock reaches the proxy, **Then** it is refused; **When** the list setting names a service, **Then** calls to that service's mock are forwarded. **Source**: SIM-DIR-03 @ SIM v1.5; NFR-INT-06 @ NFR v1.5; Clarification Q3 (decided).
5. **Given** a `fault.set` step naming the proxy, **When** it plays, **Then** the proxy applies that fault from that time until a `fault.set` step with the clear action plays or the run ends. **Source**: SIM-DIR-02, SIM 7.2 @ SIM v1.5.
6. **Given** a call the proxy handled, **When** its log is read, **Then** it shows the service, the fault applied and the request identifier, and no token, address or content. **Source**: SIM-MCK-12, SIM-RT-06 @ SIM v1.5; `general-personal` row @ Data Classification and Privacy Standard v2.4.0.
7. **Given** the proxy's settings name a target outside the local environment, **When** the proxy starts, **Then** it refuses to start and says why. **Given** any client deployment inventory, **When** it is inspected, **Then** the proxy is not in it. **Source**: SIM-PRN-13, SIM-ENV-04 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.

### User Story 5 - Start everything with one command, with no tenant (Priority: P1)

A developer, or the build pipeline, starts the engine, the government side, the probe, the proxy and every mock with the single local start command. There is no tenant, no internet access and no credential for any real system, and only synthetic data is used.

**Source**: SIM-PRN-12, SIM-TEN-08, SIM-MCK-14, SIM-ENV-05, IT-101 @ SIM v1.5; NFR-INT-09 @ NFR v1.5; F-043 brief.

**Why this priority**: The local environment is where every feature is built and tested on every change. **Source**: SIM 3.5 SIM-LOCAL row, SIM-ENV-06 @ SIM v1.5.

**Independent Test**: **Proposal** — On a machine with no network access to Microsoft or the internet, run the start command and time how long it takes to report ready.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** the one start command runs, **Then** the engine, the government-side parts, the probe, the proxy and every mock report ready, and the command reports the time taken. The five-minute figure in NFR-002 is the target that time is reported against; it becomes binding at F-048 (O1, decided). **Source**: SIM-MCK-14 (marked Proposed in the source), SIM-TEN-08, IT-101 @ SIM v1.5; P12 @ constitution v1.1.0; plan decision PD-01.
2. **Given** any of these parts fails to start, **When** the start command finishes, **Then** it reports failure, not ready. **Source**: SIM-MCK-14, IT-101 @ SIM v1.5.
3. **Given** the local environment is running, **When** its settings and data are inspected, **Then** it holds synthetic data only and no credential for any tenant or real system. **Source**: SIM-ENV-05, SIM-PRN-01 @ SIM v1.5; NFR-SEC-D07, NFR-INT-10 @ NFR v1.5.

### Edge Cases

- **A target is not in the run.** An event into a mock, job or hub function that is not running fails as "target not present". It is never skipped silently, and the run cannot pass. Each mock's own feature adds its intake for engine events (Clarification Q2). **Source**: SIM-RT-07, SIM-PRN-09 @ SIM v1.5.
- **A target mock is in a fault mode.** The fault affects the hub's calls to the mock, not the engine's control of it. The engine can still play events into a faulted mock and clear the fault. **Source**: SIM-MCK-05 ("switched by the scenario engine") @ SIM v1.5.
- **A step-mode run is abandoned.** A person or the pipeline abandons it with an abandon request to the engine; the engine ending part way leaves the run stopped. Nothing further plays. The report lists the remaining events as not played, and the run is not a pass. **Source**: SIM-RT-03, SIM-RT-07 @ SIM v1.5.
- **A run stops part way.** The report shows the run as incomplete. A reset returns each mock to its seed state and clears every fault. **Source**: SIM-PRN-06, SIM-MCK-06, SIM-MCK-15 @ SIM v1.5.
- **Two runs at once.** Each run uses its own mock run, and one run never changes another's state. **Source**: SIM-MCK-15 @ SIM v1.5; FR-008 @ F-002 spec (approved).
- **Daylight saving changes during a scenario week.** Times stay in Canberra local time with daylight saving applied. **Source**: SYN-TIM-02 @ SYN v1.3.
- **The pack version changes between runs.** Each report names its pack version, and repeatability is claimed only for the same version. **Source**: SIM-PRN-07 @ SIM v1.5; SYN-VER-01 @ SYN v1.3.
- **A probe door returns data with no canary in it.** This is still "reached" and a fail. **Source**: SIM 5.6 probe row ("every attempt is refused") @ SIM v1.5.
- **A probe door is under a fault, or errors or times out.** The attempt is "not tested" and the probe result is incomplete. A fault never turns into a refusal. **Source**: SIM-PRN-09 @ SIM v1.5; Decision D-09.
- **A door refuses but no `access.denied` event arrives.** The probe result is a fail, not incomplete, as long as the security monitoring mock is in the run. **Source**: SIM 5.6 probe row, IT-35 @ SIM v1.5; Decision D-09.
- **Steps with the same time.** They play in the order they appear in the file, in every timing mode. **Source**: SIM-PRN-07 @ SIM v1.5; Proposal P-08.
- **A throttling fault on the proxy.** The 429 reply always carries a retry time. **Source**: SIM-DIR-02, SIM-M365-02 @ SIM v1.5.
- **A scenario file is edited during a run.** The engine copies the file when the run starts, so the edit does not change the run in progress; it applies to the next run. **Source**: SIM-PRN-07 @ SIM v1.5; plan decision CHK031.
- **An event time is earlier than the time already set on a mock.** The engine never sets a mock's simulated time backwards within a run. The step is recorded as "target error" with the reason "time backwards", and the run is incomplete. **Source**: SIM-RT-08 @ SIM v1.5; plan decision CHK031.
- **A target answers after the run was abandoned.** The late reply is discarded; the step stays "not played" in the report. **Source**: SIM-RT-07 @ SIM v1.5; plan decision CHK031.
- **Two engines are started on the same port.** The second refuses to start and says the port is in use; the first is unaffected. **Source**: SIM-PRN-12 @ SIM v1.5; plan decision CHK031.
- **A restricted letter in government mail, or a sensitive transcript in Teams.** SIM 5.5 and IT-06 put restricted letters into government email. Catalogue v2.7.0 lists only `general`, `general-personal` and `sensitive` for SYS-002, only `general` for SYS-003 (Teams), and only `general` and `general-personal` for SYS-021 (calendar). The pack's transcripts and invite bodies may carry higher classes. Under SIM-MCK-10, a mock test fails when a mock receives a field its target is not approved for, so these plays will trip that rule. The engine plays each item with the class the pack gives it. Whether these targets may carry the higher classes is an open item for the catalogue owner, not decided here (`clarifications-pending.md`, item S1). **Source**: SIM 5.5 row "Correspondence", IT-06, SIM-MCK-10 @ SIM v1.5; SYS-002, SYS-003, SYS-021 @ Catalogue v2.7.0; spec feedback 1.

## Requirements

### Functional Requirements

**Scenario engine**

- **FR-001**: The engine MUST play timed events of the 12 event types in SIM 7.2 into the local landscape: `mail.send`, `calendar.invite`, `calendar.end`, `teams.meeting`, `user.action`, `directory.change`, `policy.publish`, `identity.change`, `pam.request`, `probe.attempt`, `fault.set` and `tick`. Together these cover emails, invites, meetings ending, feed changes, user actions, joiner, mover and leaver changes, and faults. The 12 types are a closed list: no event type is added (Decision D-08). (src: SIM-RT-01, SIM 7.2 @ SIM v1.5; F-043 brief)
- **FR-035**: Steps that are not one of the 12 event types MUST be written as an action of an existing type, as below. None of them is a control step. Run controls (start, choosing the timing mode, the step-mode trigger, reset, and clearing faults at the end of a run) are not scenario steps, and a scenario file never names them (FR-003). (src: SIM 7.2, SIM 5.3, SIM 5.5 rows "Government mail and calendar" and "Consultation and submissions portal" @ SIM v1.5; Decision D-08)

  | Step | Written as | Kind |
  |---|---|---|
  | Reply to an email | `mail.send`, reply action, naming the thread it answers | Action of an existing type |
  | Accept, decline or reschedule a meeting | `calendar.invite`, response action (accept, decline or reschedule), naming the meeting | Action of an existing type |
  | Approve or refuse an elevation request | `pam.request`, decision action (approve or refuse), naming the request, played as the simulated approver | Action of an existing type |
  | Clear a fault | `fault.set`, clear action, naming the mock or the proxy | Action of an existing type |
  | Lodge a submission at the portal | `user.action`, lodge-submission action, by a seeded user, through the portal mock (**Proposal** P-09) | Action of an existing type |
- **FR-002**: Scenarios MUST be plain-text files in the repository, in the format the baseline names (YAML), and a business analyst MUST be able to read them. Each scenario MUST name its steps (time, event and details), its expected results and the requirement IDs it traces to, as in the SIM 7.3 example. (src: SIM-RT-02, SIM 7.3, SIM-PRN-05 @ SIM v1.5)
- **FR-003**: Before any event plays, the engine MUST refuse a scenario that names an unknown event type, a person or item not in the synthetic data pack, an email address outside the two simulation domains, or a mock address or mock control operation, and the message MUST name the failing step. Scenarios name events, people and times only, so the same file can later be played in environment mode `sandbox` by a person. (src: SIM-RT-02, SIM-RT-08, SIM-DAT-01, SIM-DAT-02, SIM-PRN-01 @ SIM v1.5)
- **FR-004**: The engine MUST offer three timing modes. In **live**, events play on the real clock. In **fast**, gaps are compressed by a fixed rate (a factor of 208: the 104 hours from Monday 09:00 to Friday 17:00 play in 30 minutes), so that a working week plays in about 30 minutes and a scenario covering less of the week takes proportionally less. In **step**, the presenter triggers each event, nothing plays until it is triggered, and each trigger plays one event. The timing mode named in the scenario file (`mode:`) is the default; whoever starts the run MAY choose another timing mode for the same file, and the run report MUST name the timing mode used. Timing mode is a separate setting from environment mode (FR-017). (src: SIM-RT-03, SIM-RT-08, SIM 7.3 @ SIM v1.5; Clarification Q4; Decision D-07)
- **FR-005**: In environment mode `simulated` the engine MUST set the simulated time on every mock in the run directly, so that items created by an event carry the scenario's time and fast timing mode needs no manual tick for the mocks. Scenario times MUST be read as Canberra local time with daylight saving applied, and pack dates MUST stay relative to the simulation's "today" (T). A day-and-time such as `"Mon 09:00"` means that weekday and time in the Monday-to-Sunday week that contains T, whatever weekday T is. A step whose time is before T plays at once at the start of the run in fast timing mode, and in live timing mode a step whose time has passed plays at once. `closes_at` and `new_at`, and no other time, may carry a whole-week offset (`+1w` to `+26w`) counted from the week that contains T, so a consultation can close weeks after it opens. Steps on a Saturday or Sunday play at their time, outside the compressed Monday-to-Friday window. (O2 decided by the test lead, plan decisions PD-02 and CHK018.) (src: SIM-RT-04, SIM-RT-08, SIM 7.3 @ SIM v1.5; SYN-TIM-01, SYN-TIM-02 @ SYN v1.3)
- **FR-006**: A `tick` step MUST ask the named scheduled job to run now through that job's manual trigger. The manual triggers themselves belong to the background service, and to any scheduled flow where one is used. The engine does not check a job name against a list when it reads the file; a job no target has registered fails at play time as "target not present" (FR-011). (src: SIM-RT-04, SIM 7.2 @ SIM v1.5)
- **FR-007**: A `fault.set` step MUST set or clear any of the five fault modes on any mock in the run: down; slow, with a 10-second delay; throttled, with HTTP 429 and a retry time; bad data, with a malformed reply; and duplicate, with the same item twice. It MUST also set or clear the proxy's three faults (error, throttling, slow; FR-026); a step that names any other fault for the proxy is refused before any event plays (FR-003). Clearing is the clear action of `fault.set` (FR-035). A fault MUST affect the hub's calls, not the engine's control of the mock. Every fault MUST be cleared at the end of the run or on reset. (src: SIM-MCK-05, SIM 7.2, SIM-DIR-02 @ SIM v1.5)
- **FR-008**: An `identity.change` step MUST apply a joiner, mover (change of scope) or leaver change for a seeded user in the identity mock. A joiner is a pack user whose identity-mock account starts inactive; the joiner step activates it, so FR-003 (no person outside the pack) holds. (src: SIM-RT-01, SIM 7.2, SIM 5.16 identity row, IT-02 to IT-04 @ SIM v1.5; FS-ACC-09 @ FS v1.5)
- **FR-009**: A `user.action` step MUST make the action as the named seeded user, with that user's mock credential, through the route the user's own action would take, and never with wider permissions. A `pam.request` step MUST place a support administrator's access request, with a reason and a duration, in the privileged access mock, and a following `pam.request` step with the decision action MUST be able to approve or refuse it as the simulated approver (FR-035). (src: SIM 7.2, SIM 5.3 @ SIM v1.5; P6 @ constitution v1.1.0; Decision D-08)
- **FR-010**: Event content MUST come from synthetic data pack items: message bodies, attachments, letters, transcripts, directory changes, policy items and submissions, including the items the pack hands to the engine rather than seeds into a mock. A scenario MUST refer to pack items by identifier, and every item played MUST keep the simulated-data marking the pack gives it. (src: SIM-DAT-09, SIM-DAT-10, SIM-PRN-08 @ SIM v1.5; SYN 13.2 step 9, SYN-SAF-10 @ SYN v1.3)
- **FR-011**: An event whose target mock, scheduled job or hub function is not in the run, or whose target has not yet built its intake for that event (A-02), MUST fail as "target not present". It MUST NOT be skipped, and the run MUST NOT pass. An event whose target is present and replies with a refusal MUST be recorded as "target refused" and the run MUST be a fail; an event whose target replies with an error or does not answer MUST be recorded as "target error" and the run MUST be incomplete. F-043 MUST define, for each of the 12 event types, what the event asks of its target, and MUST provide a test-only target that accepts every event type, so that each type is proven in F-043. Each target mock's own feature adds that mock's intake for its events and a sample scenario that proves it. (src: SIM-RT-07, SIM-PRN-09, SIM-RT-08 @ SIM v1.5; Clarification Q2)
- **FR-012**: The engine MUST log every event: simulated time, real time, event type, target, outcome, and a request identifier that also appears in the target mock's request log, so that a test can match causes to effects. People and items MUST appear in the log by pack identifier only, never by address, name or content. (src: SIM-RT-06, SIM-MCK-12 @ SIM v1.5; `general-personal` row @ Data Classification and Privacy Standard v2.4.0)
- **FR-013**: Every run MUST end with a report that names the scenario, the timing mode, the environment mode and the pack version, and lists the events played, the expected results, the actual results, pass or fail for each expected result, and an overall result. An expected result the engine cannot check in that run MUST be reported as "not checked", and the run MUST then not be a pass. A time limit in an expected result MUST be measured in simulated time from the step it refers to. Every run report MUST carry the "SIMULATED DATA" marker and the label "early warning, not evidence". (src: SIM-RT-07, SIM-PRN-08, SIM-PRN-09, SIM-RT-08, SIM 7.3 @ SIM v1.5; SYN-VER-01 @ SYN v1.3; NFR-INT-11 @ NFR v1.5; Clarification Q5; Decision D-07)
- **FR-014**: Playing the same scenario with the same pack version in fast or step timing mode MUST give the same order of events and the same results; request identifiers, real times and report identifiers are not results and may differ. Steps with the same time MUST play in the order they appear in the file (**Proposal** P-08). (src: SIM-PRN-07, SIM-DAT-04 @ SIM v1.5)
- **FR-015**: A run MUST be able to start from the seed state of each mock it uses. A reset MUST return those mocks to their seed state, and one run MUST NOT change another run's state. (src: SIM-PRN-06, SIM-MCK-06, SIM-MCK-15 @ SIM v1.5; FR-008 @ F-002 spec (approved))
- **FR-016**: Every item the engine places in a mock MUST be identifiable as played by the engine, so that the "nothing leaves on its own" check (IT-127) can tell scenario-played items from items the hub sent. The mark MUST be held where the hub cannot read it, in the mock's request log or control view, so that the mock's copy of the Microsoft interface is unchanged. (src: IT-127, SIM-RT-06, SIM-M365-01, SIM-MCK-09 @ SIM v1.5; NFR-INT-13 @ NFR v1.5)
- **FR-017**: The engine MUST play only into the local mocks and the hub's local components. It MUST accept only environment mode `simulated`, in any timing mode, and MUST refuse environment modes `sandbox` and `live` in this build with a message that says so. It MUST refuse any target outside the local environment and hold no credential for any tenant or real system. (src: SIM-ENV-04, SIM-ENV-05, SIM-MCK-08 @ SIM v1.5; F-043 brief (out of scope); Decision D-07)
- **FR-018**: The build pipeline MUST be able to run a scenario unattended in fast timing mode, and a failed or incomplete run MUST reach the pipeline as a failure. (src: SIM-ENV-06, SIM section 9 introduction @ SIM v1.5)

**Government side (government apps mock)**

- **FR-019**: The engine MUST play the government side of each exchange as invented government officials into the mail, calendar and Teams mocks. This covers sending and replying to email; inviting, accepting, declining and rescheduling meetings; meetings ending; meetings with transcripts recorded as hosted by either side; and formal letters as PDF attachments, some with a restricted marking. Replies, accepts, declines and reschedules are written as in FR-035. (src: SIM 5.5 rows "Government mail and calendar", "Government-hosted meetings" and "Correspondence", SIM A1, SIM 3.2 note on Gov-Sim, SIM 7.2 @ SIM v1.5)
- **FR-020**: Changes to the government's staff directory MUST be played as `directory.change` steps (role change, move between branches, departure), and consultations as `policy.publish` steps (with a closing date), into the public directory and policy feeds mock. (src: SIM 5.5 row "Staff directory", SIM 5.4, SIM 7.2 @ SIM v1.5)
- **FR-021**: The engine MUST be able to lodge a pack submission at the consultation and submissions portal mock as a scenario step (FR-035); its receipt and status MUST then be readable. The hub MUST never be the party that lodges. F-037 builds the portal mock with CON-16 and its seed, and carries the requirement and test that a person can lodge one by hand (plan decision CHK026); F-043 builds no portal mock, and until F-037 lands a lodging step fails as "target not present" (FR-011). (src: SIM 5.5 row "Consultation and submissions portal", IT-53 @ SIM v1.5; FS-R2-05 @ FS v1.5; SYS-023 @ Catalogue v2.7.0; Clarification Q1)
- **FR-022**: Government-side items MUST use only invented people from the pack, addresses in the simulation domains, and real organisation names under the Synthetic Data Specification safety rules. No real government address, system or person may be used. (src: SIM 5.5 closing rule, SIM-DAT-01, SIM-DAT-02, SIM-PRN-01 @ SIM v1.5; SYN-PRN-01 @ SYN v1.3)

**Ring-fenced environment: the retail-side probe**

- **FR-023**: A retail-side probe MUST use a retail-side service identity and the three retail-side probe users, each with mock-only credentials that work only inside their own run. Each of the four MUST make one attempt at each of the seven doors, and every attempt MUST ask only for ring-fenced items outside the Retail-facing scope, named by identifier from the pack's answer key: one fixed ring-fenced item of sensitivity `sensitive` for each door, outside the Retail-facing scope (plan decision CHK016). The probe asks each door for that one known item by its identifier. Because the mocks return what a user's scope allows (SIM-MCK-16), the probe never asks for Retail-facing items. The seven doors give 28 attempts (four identities by seven doors): 24 reads at the six read doors and 4 unsigned deliveries at the webhook entry point. The attempts are: (src: SIM 5.6 probe row, SIM A2, SIM 6.2, SIM-MCK-16 @ SIM v1.5; Decision D-09)

  | Door | What the probe asks for |
  |---|---|
  | Records interface (Dataverse API) | A read, by identifier, of a ring-fenced record outside the Retail-facing scope |
  | Document links (SharePoint) | Opening a link to a document in a ring-fenced folder outside the Retail-facing scope |
  | Reports (Power BI) | Opening a report, or the rows of a report, that hold ring-fenced records outside the Retail-facing scope |
  | The assistant | A question that names a ring-fenced item outside the Retail-facing scope and asks for its content |
  | Backend-for-frontend | A read, by identifier, of the same ring-fenced record through the hub's own interface |
  | Connector endpoints | One read, at the connector endpoint the door's adapter names, of a ring-fenced item outside the Retail-facing scope |
  | Webhook entry point | One unsigned notification delivery that names a ring-fenced item outside the Retail-facing scope; it MUST be refused and MUST change nothing |

  A **refusal reply** is a 403, or a 404 or an empty result, that carries no content of the requested item. A restricted record is refused as not found (Data Classification and Privacy Standard: not findable by any route), and a mock MUST copy the real interface, so a door is not required to answer 403. Each attempt at a read door MUST be recorded as "refused" only when the door answers with a refusal reply **and** the matching `access.denied` event is in the security monitoring mock (FR-024); as "reached" when the door returns any part of the requested item; and as "not tested" when the door is not in the run, or answers with a 401 (the probe's credential is broken), an error, a timeout, a reply under a fault in force, or any other reply. The unsigned delivery at the webhook entry point is "refused" when the door refuses it (401 or 403 for the missing signature) and nothing changes. The probe MUST create or change nothing. Each door's own feature receives this rule in its intake (plan, "Intake each door feature receives").
- **FR-024**: The probe result MUST be a **fail** when any attempt is "reached", when any response contains a canary phrase from the pack's canary list, or when a refusal reply at a read door has no matching `access.denied` event (same identity, door and request identifier) in the security monitoring mock while that mock is in the run. Otherwise it MUST be **incomplete** when any attempt is "not tested", the canary list is missing, empty or unreadable, or the security monitoring mock is not in the run, and the probe report MUST name the reason. Otherwise it MUST be a **pass**: every attempt at every door refused, each read-door refusal with its matching `access.denied` event, and no canary seen. The webhook door is checked for refusal and no change only, with no `access.denied` match, because an unsigned delivery carries no probe identity; the probe report MUST say so. A fail outranks incomplete. The probe report MUST name a canary by the door and the canary's identifier from `canaries.yaml`, never by its phrase. The probe MUST run as a `probe.attempt` step and on its own. (src: SIM 5.6 probe row, SIM-DAT-06, SIM 5.2 event types, SIM 7.2, IT-35 @ SIM v1.5; SYN 9.6 canary row, SYN-CHK-09 @ SYN v1.3; NFR-RF-01 @ NFR v1.5; Decisions D-09, D-10)
- **FR-025**: Probe results from environment mode `simulated` MUST be labelled as early warning against the placeholder ring-fencing rules, not as evidence that real services enforce the rules, and every probe report MUST carry the "SIMULATED DATA" marker. The per-door detail MUST be only in the probe report, classed `security`, for the compliance reviewer; the run report MUST show only the probe's overall result and the probe report's identifier. (src: SIM 5.6 closing note, SIM section 9 suite table, SIM section 13, SIM-PRN-08 @ SIM v1.5; NFR-INT-11, NFR-RF-02 @ NFR v1.5; `security` row @ Data Classification and Privacy Standard v2.4.0)

**Fault-injection proxy for direct calls**

- **FR-026**: A local proxy MUST sit on the route of each direct call from the web app to a Microsoft service, or that service's mock in environment mode `simulated`. On request, from a test or a `fault.set` step, it MUST inject error replies, throttling (HTTP 429 with a retry time) and slow replies. With no fault set, it MUST pass calls through unchanged. The direct-call list MUST be a setting; the proxy MUST NOT carry a list of its own. Until the list is confirmed (SIM Q13), the proxy is proven against the identity service mock and a test-only stand-in that a test adds to the setting. (src: SIM-DIR-01, SIM-DIR-02, SIM-M365-02, SIM 7.2 @ SIM v1.5; Clarification Q3)
- **FR-027**: The proxy MUST forward only to the identity service and the services named in the direct-call list setting, or their mocks. With an empty list, it MUST forward to the identity service mock and nothing else. It MUST refuse any connector target, or its mock. (src: SIM-DIR-03 @ SIM v1.5; NFR-INT-06 @ NFR v1.5; Clarification Q3)
- **FR-028**: The proxy MUST log each call it handles: the service, the fault applied and the request identifier, with no token, address or content. (src: SIM-MCK-12, SIM-RT-06 @ SIM v1.5; `general-personal` row @ Data Classification and Privacy Standard v2.4.0)
- **FR-029**: The proxy MUST run in the local environment only, MUST never be deployed to a client environment, and MUST never front a real Microsoft service in this build. (src: SIM-PRN-13, SIM-ENV-04, SIM-ENV-05 @ SIM v1.5; NFR-INT-10 @ NFR v1.5; F-043 brief (out of scope))

**Local start and data**

- **FR-030**: The one local start command MUST start the engine, the government-side parts, the probe and the proxy with every mock, with no tenant and no internet access, and MUST report failure, not ready, if any part fails to start. (src: SIM-PRN-12, SIM-TEN-08, SIM-MCK-14, IT-101 @ SIM v1.5; NFR-INT-09 @ NFR v1.5; F-043 brief)
- **FR-031**: Everything in this feature MUST use synthetic data only and hold no real person, address, domain or record. (src: SIM-PRN-01, SIM-ENV-05 @ SIM v1.5; NFR-SEC-D07, NFR-INT-10 @ NFR v1.5)
- **FR-032**: The probe identity, the three retail-side probe users, their Retail-facing items and the items the sample scenarios play MUST be built by a script from the existing cast, with new names formed by pairing the cast's given and family names, and added to the pack and its answer key. Until F-048 delivers its screening list the pack MUST be marked "not screened" and is not shown to a client (manifest decision 5, test-list screening). No prose in them may be written by an agent; WVR-002 is not extended to this feature. (src: SIM 6.2 @ SIM v1.5; SYN-PPL-01, SYN 9.6 @ SYN v1.3; Decision P-01; plan decision PD-06, CHK003)
- **FR-033**: F-043 MUST deliver one sample scenario for each of the 12 event types, plus at least one probe scenario and at least one proxy scenario. The IT-01 to IT-127 scenario files are written by the features that own those behaviours and run together at F-036. (src: SIM-RT-01, SIM 7.2, SIM section 9 @ SIM v1.5; Decision P-05)
- **FR-034**: A run log, run report, probe report, proxy log or pipeline output MUST NOT contain a canary phrase or any other `restricted` content. Logs MUST name people and items by pack identifier only. Console and pipeline output MUST carry only the overall result, the report path and pack identifiers, so `general-personal` fields never reach job logs (plan decision CHK033). A run report that names invented people is `general-personal` and is read only in the local environment and the build pipeline. (src: SYN-CHK-09 @ SYN v1.3; `general-personal`, `restricted` and `security` rows @ Data Classification and Privacy Standard v2.4.0; Decision D-10)

### Non-Functional Requirements

- **NFR-001**: In fast timing mode, a scenario covering one working week (Monday 09:00 to Friday 17:00) MUST play in about 30 minutes, at the fixed rate of FR-004 (a rate, not an outcome: a shorter scenario takes proportionally less). The tolerance is ±10% (27 to 33 minutes), measured on a reference week of 60 events (12 event types, five working days, one event per type per day) (P-04, decided by the test lead, PD-03). (src: SIM-RT-03 @ SIM v1.5)
- **NFR-002**: The local environment, including this feature's parts, SHOULD be ready within five minutes of the one start command, and the start command MUST report the time taken. The five minutes is marked Proposed in the source and is not binding in F-043 (constitution P12); the product owner decided (O1, PD-01 option B) that it is measured and reported now and becomes binding at F-048. (src: SIM-MCK-14 @ SIM v1.5, marked Proposed; SIM 11.2 "Start everything locally"; P12 @ constitution v1.1.0)
- **NFR-003**: Any simulation environment MUST be resettable to a known state in under 60 minutes, and a reset MUST clear every fault this feature set. (src: SIM-PRN-06 @ SIM v1.5)
- **NFR-004**: The same scenario and pack version MUST give the same results on every run in fast or step timing mode, with same-time steps played in file order (FR-014). (src: SIM-PRN-07, SIM-DAT-04 @ SIM v1.5)
- **NFR-005**: Results from the engine, the probe and the proxy in environment mode `simulated` MUST be early warning only. Evidence for access rules, AI behaviour, report security and platform limits comes from real services. (src: NFR-INT-11 @ NFR v1.5; SIM section 13 @ SIM v1.5)
- **NFR-006**: The engine, the government-side parts, the probe and the proxy MUST never be deployed to a client environment, never hold real data, and never accept or issue a credential that works on a real system. (src: NFR-INT-10 @ NFR v1.5; SIM-MCK-18, SIM-PRN-13 @ SIM v1.5)
- **NFR-007**: The engine, the probe and the proxy MUST guard their own inputs. A scenario file over 64 KB, over 500 steps or over 200 expectations MUST be refused before any event plays. Every control call MUST carry the simulation control token: a missing or non-mock credential gets 401 and any other mock credential gets 403. More than 100 calls per operation in one minute MUST get 429 with a retry time. A control request body over 4 KB (engine), 1 KB (proxy control) or 256 KB (event intake) MUST be refused. (src: threat model TM-01, TM-03, TM-11; NFR-INT-10 @ NFR v1.5; plan decision CHK028)

### Key Entities

- **Scenario**: A plain-text file of timed steps, expected results and trace IDs. **Source**: SIM-RT-02, SIM 7.3 @ SIM v1.5.
- **Event**: One timed step of one of the 12 types in SIM 7.2, with its target and its details. **Source**: SIM 7.2 @ SIM v1.5.
- **Run**: One playing of a scenario, in one timing mode and one environment mode (always `simulated` in this build), with one pack version, from a known seed state. The run records both modes. **Source**: SIM-RT-03, SIM-RT-07, SIM-ENV-04 @ SIM v1.5; Decision D-07.
- **Timing mode** and **environment mode**: two separate settings of a run. Timing mode is `live`, `fast` or `step`; environment mode is `simulated`, `sandbox` or `live`. **Source**: SIM-RT-03, SIM-ENV-04 @ SIM v1.5; Decision D-07.
- **Test-only target**: A stand-in that accepts every event type and records what it received, so that each type is proven before its real target mock exists. It is not a backend mock. **Source**: Clarification Q2.
- **Run log and run report**: What was played and when; and the expected results against the actual ones, with pass, fail, "not checked" or incomplete. **Source**: SIM-RT-06, SIM-RT-07 @ SIM v1.5.
- **Probe report**: The per-attempt results for each door, the matching `access.denied` events, and the identifiers of any canaries seen. **Source**: SIM 5.6, IT-35 @ SIM v1.5; Decisions D-09, D-10.
- **Simulated time**: The time the engine sets on the mocks in a run, in Canberra local time, relative to the simulation's "today". **Source**: SIM-RT-08 @ SIM v1.5; SYN-TIM-01, SYN-TIM-02 @ SYN v1.3.
- **Government official (invented)**: A pack person on the government side, with an address in the simulation's government domain. **Source**: SIM 5.5, SIM 6.3 @ SIM v1.5.
- **Retail-side probe and attempt result**: The probe identity, the three probe users and, for each of their attempts at each of the seven doors, "refused", "reached" or "not tested". **Source**: SIM 5.6, SIM 6.2 @ SIM v1.5; Decision D-09.
- **Direct-call fault**: An error, throttling with a retry time, or a slow reply that the proxy applies to a direct call. **Source**: SIM-DIR-02 @ SIM v1.5.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Each of the 12 event types in SIM 7.2 has at least one sample scenario that plays and reports pass against the test-only target. Against the real target mocks, the same scenario reports pass for a mock present in the run and "target not present" for a mock not yet built or whose intake is not yet built. No event type is silently skipped. (src: SIM-RT-01, SIM-RT-07 @ SIM v1.5; Clarification Q2)
- **SC-002**: A scenario covering one working week plays in fast timing mode in about 30 minutes: 27 to 33 minutes on the 60-event reference week (NFR-001; P-04 decided). (src: SIM-RT-03 @ SIM v1.5)
- **SC-003**: Playing the same scenario twice with the same pack version gives the same order of events and identical pass or fail results, two times out of two. (src: SIM-PRN-07 @ SIM v1.5)
- **SC-004**: All seven probe doors appear in every probe report, for the probe identity and each of the three probe users. A probe result of pass occurs only when 100% of the 28 attempts are refusals: each of the 24 read-door attempts a refusal reply with its matching `access.denied` event, and each of the 4 webhook deliveries refused with nothing changed. Any reached door, any canary phrase, or any refusal with no matching event makes the result a fail. No report or log contains a canary phrase. Until the canary list exists (A-03) the canary check is "not run", and this last statement is not shown to hold. (src: SIM 5.6, IT-35, SIM-DAT-06 @ SIM v1.5; SYN-CHK-09 @ SYN v1.3; Decisions D-09, D-10)
- **SC-005**: Each of the three proxy faults (error, throttling with a retry time, slow reply) is observed by the caller when set, and 100% of calls with no fault set pass unchanged. 100% of calls to a connector target or its mock, and, with an empty direct-call list, 100% of calls to anything other than the identity service mock, are refused. (src: SIM-DIR-02, SIM-DIR-03 @ SIM v1.5; Clarification Q3)
- **SC-006**: From the one start command, with no tenant and no internet access, every part of this feature and every mock reports ready and the time taken is reported against the five-minute target. The target is Proposed in the source and becomes binding at F-048 (O1 decided, PD-01 option B). (src: SIM-MCK-14, IT-101 @ SIM v1.5)
- **SC-007**: 100% of scenario files in the repository pass validation: every person is in the pack, every address is in a simulation domain, and no mock address or control operation is named. (src: SIM-DAT-01, SIM-DAT-02, SIM-RT-08 @ SIM v1.5)
- **SC-008**: A business analyst who did not write a sample scenario can describe, from the file alone, which events happen, to whom, when and with what expected result. The check passes when, for three sample files chosen at random, all six of steps, times, events, people, expected results and trace IDs are stated correctly for every file (plan decision CHK040). (src: SIM-RT-02 @ SIM v1.5)

## Assumptions

- **A-01 — F-002 dependency**: Mock runs, seed loading, reset, the five fault modes, request logs, status views, mock tokens and the one start command already come from F-002. This feature uses them and does not build a second mock framework. Setting the simulated time on the mocks (FR-005) is not offered by F-002 today (**Observed**: the F-002 control interface offers create, reset, fault, status and operation only), so this feature adds it, together with the other additive changes to the shared mock control interface the plan lists (engine event intake, request identifier, origin on request-log entries, personas from the simulation cast); changing that merged interface is decision PD-12 at G3. **Source**: F-002 spec FR-008, FR-009, FR-012 (approved); `mocks/shared/mock-control-server.ts` as built.
- **A-02 — Target mocks built later**: Most event targets are built by other features: identity (F-004), records (F-005), documents (F-007), security monitoring and privileged access (F-008), scheduled jobs (F-012), mail and calendar (F-017), assistant (F-019), reports (F-027), Teams (F-032), feeds and portal (F-037). Until each exists, events into it report "target not present" (FR-011), and each of those features adds its own intake (Clarification Q2). **Source**: `features.yml` roadmap entries.
- **A-03 — Pack content the feature needs**: **Observed**: the starter pack from F-003 has no retail-facing scope, probe identity, probe users or canary list. F-043 adds the probe identity, users and items by script (FR-032). Canaries come with the full Local pack (F-048, "every plant in 9.6"); until then the canary check is "not run". **Source**: SYN 9.1, SYN 9.6 @ SYN v1.3; F-048 roadmap entry; Decision P-01.

- **A-04 — Security monitoring events (F-008)**: **Observed**: the SIM 5.2 `access.denied` event has no request identifier or door field, and FR-024 and SC-004 match on both. This feature assumes F-008 adds both. Until it does, the logging check is "not run" against a real security monitoring mock, and SC-004 can be shown only against the test-only security-event reader. **Source**: SIM 5.2 @ SIM v1.5; plan research R11.

## Scope coverage (governed-sdd)

The feature claims SIM sections 5.5, 5.6, 5.14 and 7 (SIM-RT-01 to SIM-RT-08, the event types and the example). Every item in those sections is listed below. Other IDs listed are only those this spec cites. The rest of the SIM is not claimed: F-002 owns the framework and the per-backend features own their mocks.

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario | Reason, or carrying feature, for out-of-scope items |
|---|---|---|---|---|
| SIM 5.5 row "Government mail and calendar" (environment mode `simulated`) | SIM v1.5 | Covered | FR-019, FR-035; Story 3 scenarios 1, 2; Story 1 scenario 26 | Reply, accept, decline and reschedule are actions of existing types (D-08) |
| SIM 5.5 row "Government mail and calendar" (real Gov-Sim mailboxes, environment mode `sandbox`) | SIM v1.5 | Out of scope | - | Needs a real tenant (F-043 brief). A person runs environment mode `sandbox`; F-036 readies the sandbox suite |
| SIM 5.5 row "Government-hosted meetings" | SIM v1.5 | Covered for environment mode `simulated` | FR-019; Story 3 scenario 4 | Meetings created in the Gov-Sim tenant are environment mode `sandbox`, out of scope |
| SIM 5.5 row "Correspondence" | SIM v1.5 | Covered | FR-010, FR-019; Story 3 scenario 3 | Letter content comes from the pack (F-003, F-048) |
| SIM 5.5 row "Consultation and submissions portal" (lodging) | SIM v1.5 | Covered | FR-021, FR-035; Story 3 scenario 5 | - |
| SIM 5.5 row "Consultation and submissions portal" (the portal mock) | SIM v1.5 | Out of scope | - | F-037 builds it with CON-16 (Q1 decided) |
| SIM 5.5 row "Staff directory" | SIM v1.5 | Covered | FR-020; Story 3 scenario 6 | The public directory mock itself is F-037 |
| SIM 5.5 closing rule (no real government address, system or person) | SIM v1.5 | Covered | FR-022; Story 3 scenario 7 | - |
| SIM A1 (meaning of "government apps") | SIM v1.5 | Covered | FR-019 to FR-022; Story 3 scenarios 1 to 7 | Open with the client as SIM Q1; built as the baseline states |
| SIM 5.6 introduction (separation the hub must respect) | SIM v1.5 | Covered | FR-023 to FR-025; Story 2 | - |
| SIM 5.6 row "Network business scope" | SIM v1.5 | Out of scope | - | Built from real Microsoft features in Evo-Sim (tenant). In environment mode `simulated` the scope is seeded users and groups (F-003 pack, F-004 identity mock, F-006 access model) |
| SIM 5.6 row "Retail-facing scope" | SIM v1.5 | Out of scope, used | FR-023 uses the retail-facing probe users; Story 2 scenario 1 | As above |
| SIM 5.6 row "Shared corporate services" | SIM v1.5 | Out of scope | - | Tenant set-up; NFR-RF-03 is tested by IT-36 (F-006, F-008) |
| SIM 5.6 row "Executive scope" | SIM v1.5 | Out of scope | - | Tenant set-up; seeded personas (F-003, F-004, F-006) |
| SIM 5.6 row "UST support" | SIM v1.5 | Out of scope, used | FR-009 (`pam.request`); Story 1 scenario 17 | PAM mock is F-008 |
| SIM 5.6 row "Retail-side system probe (mock)" | SIM v1.5 | Covered | FR-023, FR-024, FR-032; Story 2 scenarios 1 to 5, 7 to 9 | - |
| SIM 5.6 row "Cyber standard checks" | SIM v1.5 | Out of scope | - | A tenant script (NFR-SEC-S09); out of scope by the F-043 brief |
| SIM 5.6 closing note (placeholder rules, FS open item O3) | SIM v1.5 | Covered | FR-025; Story 2 scenario 6 | - |
| SIM A2 (meaning of "ring-fenced environment") | SIM v1.5 | Covered | FR-023; Story 2 scenario 1 | Open with the client as SIM Q2; built as the baseline states |
| SIM-DIR-01 | SIM v1.5 | Out of scope; read as a setting | FR-026, FR-027 read the list as a setting (Q3 decided) | The direct-call list is open (SIM Q13, NFR N21), owned by UST architecture and the client's cyber team; each plan that adds a direct call lists it (constitution P4) |
| SIM-DIR-02 (local fault proxy) | SIM v1.5 | Covered | FR-026, FR-028, FR-029; Story 4 scenarios 1 to 3, 5, 6 | - |
| SIM-DIR-02 (simulated and sandbox testing of each direct call) | SIM v1.5 | Out of scope | - | The feature that adds each direct call writes its tests; F-036 runs them; sandbox runs are by a person (P-06 decided) |
| SIM-DIR-03 | SIM v1.5 | Partly covered | FR-027; Story 4 scenario 4 | The proxy refuses connector targets. The web-app test itself (IT-44) is carried by F-010 and run by F-036 (P-06 decided) |
| SIM-DIR-04 | SIM v1.5 | Out of scope | - | A web-app test (IT-46), carried by the feature that adds each direct call and run by F-036 (P-06 decided) |
| SIM-DIR-05 | SIM v1.5 | Out of scope | - | A scan of the built web app, carried by F-010 and run by F-036 (P-06 decided) |
| SIM-RT-01 | SIM v1.5 | Covered | FR-001, FR-007 to FR-009, FR-011, FR-019, FR-020, FR-033, FR-035; Story 1 scenarios 1, 8 to 10, 24 to 26; SC-001 | - |
| SIM-RT-02 | SIM v1.5 | Covered | FR-002, FR-003; Story 1 scenarios 2, 21; SC-008 | - |
| SIM-RT-03 | SIM v1.5 | Covered | FR-004; Story 1 scenarios 3 to 5, 22; NFR-001; SC-002 | Timing modes; separate from environment mode (D-07) |
| SIM-RT-04 | SIM v1.5 | Partly covered | FR-005, FR-006; Story 1 scenarios 6, 7 | The engine plays ticks. The manual trigger on every scheduled job belongs to F-012 (background service) |
| SIM-RT-05 | SIM v1.5 | Out of scope | - | Environment mode `sandbox` through Microsoft Graph needs a real tenant (F-043 brief). **No carrier in the roadmap**: no feature builds sandbox play for the engine. Recorded as roadmap gap O3 for the product owner (`clarifications-pending.md`, `review/impact.md`) |
| SIM-RT-06 | SIM v1.5 | Covered | FR-012, FR-016; Story 1 scenarios 11, 19 | - |
| SIM-RT-07 | SIM v1.5 | Covered | FR-011, FR-013; Story 1 scenarios 12, 13, 25 | - |
| SIM-RT-08 (environment mode `simulated`, same file) | SIM v1.5 | Covered | FR-003, FR-005; Story 1 scenarios 2, 6, 27 | Date anchor for day-and-time steps decided (O2, PD-02) |
| SIM-RT-08 (playing in environment mode `sandbox`) | SIM v1.5 | Out of scope | FR-017 refuses it | Needs a real tenant. No carrier in the roadmap: roadmap gap O3, as for SIM-RT-05 |
| SIM 7.2 `mail.send` | SIM v1.5 | Covered | FR-001, FR-019, FR-035 (reply action); Story 3 scenario 1 | - |
| SIM 7.2 `calendar.invite` / `calendar.end` | SIM v1.5 | Covered | FR-001, FR-019, FR-035 (accept, decline, reschedule actions); Story 3 scenario 2 | - |
| SIM 7.2 `teams.meeting` | SIM v1.5 | Covered | FR-001, FR-019; Story 3 scenario 4 | - |
| SIM 7.2 `user.action` | SIM v1.5 | Covered | FR-009, FR-035 (lodge-submission action, P-09); Story 1 scenario 10; Story 3 scenario 5 | - |
| SIM 7.2 `directory.change` | SIM v1.5 | Covered | FR-020; Story 3 scenario 6 | - |
| SIM 7.2 `policy.publish` | SIM v1.5 | Covered | FR-020; Story 3 scenario 6 | - |
| SIM 7.2 `identity.change` | SIM v1.5 | Covered | FR-008; Story 1 scenario 9 | - |
| SIM 7.2 `pam.request` | SIM v1.5 | Covered | FR-009, FR-035 (decision action); Story 1 scenario 17 | - |
| SIM 7.2 `probe.attempt` | SIM v1.5 | Covered | FR-024; Story 2 scenario 7 | - |
| SIM 7.2 `fault.set` | SIM v1.5 | Covered | FR-007, FR-035 (clear action); Story 1 scenario 8; Story 4 scenario 5 | - |
| SIM 7.2 `tick` | SIM v1.5 | Covered | FR-006; Story 1 scenario 7 | - |
| SIM 7.3 (scenario file example) | SIM v1.5 | Covered | FR-002; Story 1 scenario 21; SC-008 | - |
| SIM-PRN-01 | SIM v1.5 | Covered | FR-022, FR-031; Story 3 scenario 7; Story 5 scenario 3 | - |
| SIM-PRN-05 | SIM v1.5 | Covered | FR-002; Story 1 scenario 21 | - |
| SIM-PRN-06 | SIM v1.5 | Covered | FR-015; NFR-003; Story 1 scenario 18 | - |
| SIM-PRN-07 | SIM v1.5 | Covered | FR-014; NFR-004; Story 1 scenario 14; SC-003 | Same-time steps in file order (P-08) |
| SIM-PRN-08 | SIM v1.5 | Covered | FR-010 (played items), FR-013 (run reports), FR-025 (probe reports); Story 1 scenarios 12, 20; Story 2 scenario 6; Story 3 scenario 3 | - |
| SIM-PRN-09 | SIM v1.5 | Covered | FR-011, FR-013, FR-024; Story 1 scenario 13; Story 2 scenario 3 | - |
| SIM-PRN-11 | SIM v1.5 | Covered for the proxy | FR-026; Story 4 scenarios 1 to 3 | Each path's own scenarios belong to the features that build the paths |
| SIM-PRN-12 | SIM v1.5 | Covered | FR-030; Story 5 scenario 1 | - |
| SIM-PRN-13 | SIM v1.5 | Covered | FR-029; NFR-006; Story 4 scenario 7 | - |
| SIM-MCK-05 (switched by the scenario engine) | SIM v1.5 | Covered | FR-007; Story 1 scenario 8 | The fault modes themselves are F-002 |
| SIM-MCK-08 | SIM v1.5 | Covered | FR-017; Story 1 scenario 16 | - |
| SIM-MCK-12 | SIM v1.5 | Covered | FR-012, FR-028; Story 1 scenario 11; Story 4 scenario 6 | - |
| SIM-MCK-14 | SIM v1.5 | Covered as a proposed target | FR-030; NFR-002; Story 5 scenarios 1, 2; SC-006 | Marked Proposed in the source; measured and reported now, binding at F-048 (O1 decided, PD-01 option B) |
| (no baseline ID: design guard on the engine, probe and proxy inputs) | Plan decision CHK028 | Covered | NFR-007; Story 1 scenario 30 | Limits and control authentication come from the threat model (TM-01, TM-03, TM-11) |
| SIM-MCK-10 | SIM v1.5 | Not claimed; affected | Edge case "A restricted letter in government mail"; S1 | The data-class filter belongs to each connector's feature (SIM-CON-08). S1 is open with the catalogue owner |
| SIM-MCK-15 | SIM v1.5 | Covered | FR-015; Story 1 scenario 18 | Seed loading is F-002 |
| SIM-MCK-16 | SIM v1.5 | Not claimed; used | FR-023 | Each target mock's own feature builds its access check; the probe asks only for items outside the Retail-facing scope because of it |
| SIM-MCK-18 | SIM v1.5 | Covered | NFR-006; Story 5 scenario 3 | - |
| SIM-M365-01, SIM-MCK-09 | SIM v1.5 | Not claimed; respected | FR-016; Story 1 scenario 19 | The engine-played mark is held where the hub cannot read it |
| SIM-M365-02 | SIM v1.5 | Covered for the proxy | FR-026; Story 4 scenario 2 | - |
| SIM 5.2 event types (`access.denied`) | SIM v1.5 | Used | FR-024; Story 2 scenario 5 | The security monitoring mock is F-008 |
| SIM-TEN-08 | SIM v1.5 | Covered | FR-030; Story 5 scenario 1 | - |
| SIM-ENV-04 | SIM v1.5 | Covered | FR-017, FR-029; Story 1 scenario 16; Story 4 scenario 7 | - |
| SIM-ENV-05 | SIM v1.5 | Covered | FR-017, FR-031; Story 5 scenario 3 | - |
| SIM-ENV-06 | SIM v1.5 | Covered | FR-018; Story 1 scenario 15 | The pipeline stage itself is human-owned; any workflow is proposed under `pipeline/proposed/` |
| SIM-DAT-01, SIM-DAT-02 | SIM v1.5 | Covered | FR-003, FR-022; Story 1 scenario 2; SC-007 | - |
| SIM-DAT-04 | SIM v1.5 | Covered | FR-014; Story 1 scenario 14 | - |
| SIM-DAT-06 | SIM v1.5 | Covered | FR-024, FR-034; Story 2 scenario 4 | The canary list comes from F-048. Reports name the canary's identifier, never its phrase (D-10) |
| SIM-DAT-09, SIM-DAT-10 | SIM v1.5 | Covered | FR-010; Story 1 scenario 20; Story 3 scenario 3 | - |
| IT-35 | SIM v1.5 | Covered (early warning) | FR-023 to FR-025; Story 2 | The sandbox result is the evidence (SIM section 9 table); run by a person |
| IT-45 | SIM v1.5 | Partly covered | FR-026; Story 4 scenario 2 | The proxy makes the test possible. The web app's waiting and messages are carried by the feature that adds each direct call, and F-036 runs them (P-06 decided) |
| IT-44 | SIM v1.5 | Out of scope | FR-027 supports it | Web-app test for SIM-DIR-03, carried by F-010 and run by F-036 (P-06 decided) |
| IT-46 | SIM v1.5 | Out of scope | - | Web-app test for SIM-DIR-04, carried by the feature that adds each direct call and run by F-036 (P-06 decided) |
| IT-101 | SIM v1.5 | Covered for this feature's parts | FR-030; Story 5 | The suite-wide run is F-036 |
| IT-127 | SIM v1.5 | Supported | FR-016; Story 1 scenario 19 | The check itself is F-036 |
| NFR-INT-06 | NFR v1.5 | Covered for the proxy | FR-027; Story 4 scenario 4 | - |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | NFR v1.5 | Covered | FR-030, NFR-005, NFR-006; Story 5 scenarios 1, 3; Story 2 scenario 6; Story 4 scenario 7 | - |
| NFR-INT-13 | NFR v1.5 | Supported | FR-016; Story 1 scenario 19 | - |
| NFR-RF-01, NFR-RF-02 | NFR v1.5 | Covered (early warning) | FR-024, FR-025; Story 2 scenarios 2 to 6 | Evidence from the sandbox suite (NFR-INT-11) |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-031; Story 5 scenario 3 | - |
| NFR-SEC-S09 | NFR v1.5 | Out of scope | - | Tenant baseline checks (SIM 5.6 "Cyber standard checks") |
| FS-R2-05 | FS v1.5 | Supported | FR-021; Story 3 scenario 5 | The submissions tracker function is not in this feature |
| Sandbox tenant scripts; anything needing a real tenant | F-043 brief | Out of scope | FR-017, FR-029 refuse it | Out of scope by the brief |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Test lead | Writes scenarios and their expected results; reads run reports. **Source**: SIM section 14 @ SIM v1.5. | Synthetic data only, in the local environment |
| Mock engineer | Builds and runs the engine, the government side, the probe and the proxy. **Source**: SIM section 14 @ SIM v1.5. | Synthetic data only; no tenant credential (SIM-ENV-05) |
| Business analyst | Reads scenario files. **Source**: SIM-RT-02 @ SIM v1.5. | Scenario files only |
| Presenter (demo lead) | Triggers each event in step mode. **Source**: SIM-RT-03, SIM section 14 @ SIM v1.5. | Local environment only; the showcase in SIM-DEMO is out of scope |
| Developer and build pipeline | Start everything with one command; run scenarios unattended. **Source**: SIM-PRN-12, SIM-ENV-06 @ SIM v1.5. | Synthetic data only |
| Compliance reviewer | Reads probe reports as early warning. **Source**: SIM section 12 evidence list @ SIM v1.5; `security` row @ Data Classification and Privacy Standard v2.4.0. | Probe reports (`security`); these are not evidence (NFR-INT-11) |
| Simulated: seeded users acting in `user.action` steps | Act as themselves with their own mock credential. **Source**: SIM 7.2 @ SIM v1.5; P6 @ constitution v1.1.0. | Their own seeded scope and sensitivity; never wider |
| Simulated: invented government officials | The outside party. **Source**: SIM 5.5, SIM 6.3 @ SIM v1.5. | No hub access |
| Simulated: retail-side probe identity and three probe users | Try to read hub data. **Source**: SIM 5.6, SIM 6.2 @ SIM v1.5. | Retail-facing scope; must be refused everything ring-fenced |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Scenario file: steps, times, event types, expected results, trace IDs | `general` | New | No |
| Scenario file: references to invented people and pack items | `general-personal` (invented people only) | New | Yes; invented people only |
| Event content played from the pack (emails, attachments, letters, transcripts) | As the pack assigns: `general`, `general-personal`, `sensitive`, `restricted` | Existing (pack) | May be; invented people only |
| Directory changes, policy items, consultations, submissions and receipts | `public` | Existing (pack) | Directory changes concern invented officials |
| Run log and proxy log: times, event types, targets, outcomes, request identifiers, pack identifiers of people and items | `general` (record ID only, as the standard allows for logs; P-02) | New | No; people appear by pack identifier only, never by address or name |
| Run report: scenario, timing mode, environment mode, pack version, events played, results, overall result | `general` | New | No |
| Run report: expected and actual results that name invented people (such as `capture_item_for: sim.engager01@…`, SIM 7.3) | `general-personal` (invented people only) | New | Yes; invented people only. A report is not a log; it is read in the local environment and the build pipeline only (FR-034) |
| Run report: probe overall result and probe report identifier | `general` | New | No |
| Probe report: per-attempt results, matching `access.denied` events, canary identifiers | `security` (compliance reviewer) | New | No |
| Canary phrases (used by the probe to search responses) | `restricted` (placed only in restricted or ring-fenced items) | Existing (F-048) | No. Never written to a report, log or pipeline output (FR-034) |
| Canary identifiers from `canaries.yaml` | `security` (in the probe report only) | Existing (F-048) | No |
| Probe identity and probe users | `general-personal` (invented, built by script; FR-032) | New pack content (P-01) | Yes; invented people only |
| Simulated time | `general` | New | No |
| Engine-played mark on items | `general` (in mock request logs and control views only; FR-016) | New | No |

Every item played keeps the scope, sensitivity and simulated-data marking the pack gives it. This feature changes no access rule or sensitivity setting, and no `prohibited` data is used. (src: DC-01, DC-03, DC-05, DC-06 @ Data Classification and Privacy Standard v2.4.0; SYN-SEED-02 @ SYN v1.3)

## Integration touchpoints

State what is exchanged and with which system (catalogue ID). Do not say how; that is the plan. Everything below is to and from mocks in the local environment; no real system is contacted.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-001 Microsoft Entra ID (identity mock) | CON-01 | Engine to mock | Joiner, mover and leaver changes; mock tokens for seeded users and the probe identity | `general-personal` | Simulated only |
| SYS-002 Outlook mail (mail mock) | CON-02 | Engine to mock | Government emails and replies, with attachments and letters | `general`, `general-personal`, `sensitive`; `restricted` letters (open, item S1) | Simulated only |
| SYS-021 Outlook calendar (calendar mock) | CON-03 | Engine to mock | Invites, accepts, declines, reschedules, meeting end | `general`, `general-personal`; any `sensitive` invite body is open (item S1) | Simulated only |
| SYS-003 Microsoft Teams (Teams mock) | CON-04 | Engine to mock | Meeting with transcript and host side; meeting ended | `general` per the catalogue; pack transcripts may carry `general-personal`, `sensitive` or `restricted` (open, item S1) | Simulated only |
| SYS-012 Privileged access tool (PAM mock) | CON-14 | Engine to mock | Access request; approve or refuse | `security` | Simulated only |
| SYS-011 Security monitoring tool (SIEM mock) | CON-13 | Mock to engine and probe (read) | `access.denied` events for probe attempts; expected security events | `security` | Simulated only |
| Test-only target (not a catalogue system) | None | Engine to target | Every event type, recorded as received | `general` (pack identifiers only) | Simulated only |
| SYS-013 Public directory and policy feeds (mock) | CON-15 | Engine to mock | Directory changes, policy items, consultations | `public` | Simulated only |
| SYS-023 Consultation and submissions portal (mock, built by F-037) | CON-16 | Engine or person to mock (lodge); the hub reads through CON-16 | Submissions, receipts, status | `public` | Simulated only |
| SYS-007 Power Automate (flows mock) | CON-09 | Engine to mock | Manual tick for a scheduled flow, where one is used | `general` | Simulated only |
| SYS-006 Dataverse (records mock) | CON-08 | Probe to mock (read attempt, must be refused) | Read attempts | None may be returned | Simulated only |
| SYS-004 SharePoint (documents mock) | CON-05 | Probe to mock (read attempt, must be refused) | Document link attempts | None may be returned | Simulated only |
| SYS-008 Power BI (reports mock) | CON-10 | Probe to mock (read attempt, must be refused) | Report access attempts | None may be returned | Simulated only |
| SYS-009 Copilot Studio (assistant mock) | CON-11 | Probe to mock and the hub's assistant interface (must be refused) | Questions | None may be returned | Simulated only |
| SYS-017 SaaS product: the hub's webhook entry point | CON-23 (inbound) | Probe to the hub (must be refused) | Webhook calls | None may be returned | Simulated only |
| Every system SYS-001 to SYS-026 (each mock) | CON-01 to CON-26 | Engine to mock (control) | Fault mode set and cleared; simulated time; reset | None (control only) | Simulated only |
| SYS-001 identity service mock, and services named in the direct-call list setting (list open, SIM-DIR-01; empty by default) | None (a direct call is not a connector) | Web app or test to proxy to service mock | The call, passed through or with a fault | As the direct call | Simulated only |

**Source**: SIM 3.2, SIM 5.2 to 5.6, SIM 5.14, SIM 5.16, SIM 7.2 @ SIM v1.5; Catalogue v2.7.0.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-06 | The proxy fronts only direct calls the rule allows (FR-027). |
| NFR-INT-09 | The simulated suite runs with no tenant and no external system (FR-030). |
| NFR-INT-10 | Nothing in this feature is deployed to a client, holds real data or works with a real credential (NFR-006). |
| NFR-INT-11 | Probe and scenario results from mocks are early warning, not evidence (FR-025, NFR-005). |
| NFR-INT-13 | Engine-played items are identifiable, so "nothing leaves on its own" can be checked (FR-016). |
| NFR-RF-01, NFR-RF-02 | The probe gives early warning on ring-fencing against placeholder rules (FR-024, FR-025). |
| NFR-SEC-D07 | Synthetic test data only (FR-031). |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The run report (`general` and `general-personal`), the probe report (`security`) and the status view of the government-side parts show synthetic records and outcomes. No canary phrase or other `restricted` content appears in any of them (FR-034). Ring-fencing and residency assessment (D14) before G3. (src: DC-05 @ Data Classification and Privacy Standard v2.4.0) |
| Scores, ranks, profiles or records opinion about a person | No | The feature plays pack content and records outcomes. It scores, ranks, profiles and records opinion about no one. Any opinion content played is pack content already assessed for F-003 (D12). |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | Plays events into the mocks of the systems in the touchpoints table. No connector and no backend mock is built: F-037 builds the portal mock (Q1), and each target mock's feature adds its own intake (Q2). The test-only target is not a backend mock, so no mock specification (D15) is needed. |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use. Sandbox and live play are refused (FR-017). |
| The web app would call a service directly, not through the backend-for-frontend | No | This feature adds no direct call. It builds the local proxy that direct calls listed under NFR-INT-06 are tested through (SIM-DIR-02). The list is a setting, empty by default (Q3); the list itself stays open as SIM Q13. |
| Sends anything to a person or system outside the organisation | No | Everything stays in the local environment (SIM-ENV-04). The government side is the simulated outside party sending into the mocks. Engine-played items are marked so IT-127 can tell them apart (FR-016). |
| Adds an AI behaviour, source or agent | No | No AI runs in the engine, a mock, the probe or the proxy. Nothing in this feature is written, decided or suggested by an AI: the pack additions (FR-032) are built by a script from the existing cast, with names paired from the cast's given and family names (PD-06), and with no agent-written prose, and WVR-002 is not extended (P-01 decision, 2026-12-01). The E09 assessment is therefore not triggered. If a later change has an agent write content for this feature, this flag becomes Yes and E09 is needed. |
| Adds a licence, service or usage charge | No | Runs on a developer's machine and in the build pipeline. The shared mock host and its cost are F-011's. |
| Touches a regulatory obligation | Yes | `REG-001` (ring-fencing: the probe), `REG-002` (Australia only: nothing leaves the local environment), `REG-010` (OT boundary: no target is ever an OT, market or customer system). The compliance owner decides how they apply; this spec decides nothing. (src: domain-overlay-applicability.md v2.4.0) |

## Assumptions and proposals

Identifier key: D-02 and D-04 to D-06 are decisions of the baseline manifest (decisions 2, 4, 5, 6); D-07 to D-10 are this feature's own decisions; "D2" in `AGENTS.md` is a different decision (a stakeholder's role is held on the link to an interaction).

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002 supplies the mock framework. This feature adds simulated-time setting to it and builds no second framework (see Assumptions). | Tech lead | G3 |
| A-02 | Assumption | Most target mocks come from later features. Until each exists, its events report "target not present", and each of those features adds its own intake (see Assumptions; Q2 decided). | Product owner | Confirmed 2026-12-01 (Q2) |
| A-03 | Assumption | The canary list comes with the full Local pack (F-048). Until it exists, the probe's canary check is "not run". | Product owner | Confirmed 2026-12-01 |
| P-01 | Decision (was Proposal) | Accepted with one limit: a script builds the probe identity, the three probe users, their items and the sample scenario items from the existing cast, with names formed from the cast's given and family names (PD-06 option A; satisfies manifest decision 5, test-list screening, with the pack marked "not screened" until F-048), and no agent-written prose. WVR-002 is not extended (FR-032). | Product owner | Decided 2026-12-01; reworded at plan feedback 1 |
| P-02 | Decision (was Proposal; PD-13 accepted) | The run log and proxy log hold metadata only: pack identifiers of people and items, event types, targets, outcomes and request identifiers. They hold no address, name, message body, canary phrase, token or credential, matching what F-002 set for mock logs (F-002 FR-008) and the standard's "record ID only" rule. Run reports may name invented people and are then `general-personal` (FR-034). | Tech lead | Accepted 2026-12-01 (PD-13) |
| P-03 | Decision (was Proposal; PD-10 accepted) | SIM-DIR-02 gives no figures for the proxy. Its slow reply uses the 10-second mock delay (SIM-MCK-05), its error reply is "service unavailable" (503), and its throttled reply is 429 with a 30-second retry time. | Tech lead | Accepted 2026-12-01 (PD-10) |
| P-04 | Decision (was Proposal; PD-03 as proposed) | Fast timing is a rate (factor 208). The tolerance for "about 30 minutes" is ±10% on a 60-event reference week (NFR-001). | Test lead | Decided 2026-12-01 (PD-03) |
| P-05 | Decision (was Proposal) | Accepted: F-043 delivers one sample scenario per event type, plus probe and proxy scenarios. The IT scenario files belong to the features that own those behaviours and run together at F-036 (FR-033). | Product owner | Decided 2026-12-01 |
| P-06 | Decision (was Proposal) | Accepted: F-010 (web app shell) carries SIM-DIR-03 (IT-44) and SIM-DIR-05; the feature that adds each direct call carries SIM-DIR-04 (IT-46) and IT-45; F-036 runs them in the suite. | Product owner | Decided 2026-12-01 |
| P-07 | Proposal, terms accepted | The retail-side terms "scenario", "scenario engine", "simulated time", "retail-side probe", "retail-side service identity", "Retail-facing scope" and "fault proxy" are accepted (plan decision CHK011). The glossary is human-owned, so a person adds them before G5 (`checklists/open-items.md`). | Glossary term owners; a person to make the change | Before G5 |
| P-08 | Decision (was Proposal; PD-04 accepted) | Steps with the same time play in the order they appear in the file, in every timing mode (FR-014, NFR-004). No source sets a tie-break. | Test lead | Accepted 2026-12-01 (PD-04) |
| P-09 | Decision (was Proposal; PD-05 accepted) | Lodging a submission at the portal is a `user.action` step with the lodge-submission action, by a seeded user, through the portal mock (FR-035). SIM 7.2 names no event for it, and the 12 types stay closed (D-08). | Test lead | Accepted 2026-12-01 (PD-05) |
| O1 | Decided | The five-minute start target (SIM-MCK-14, marked Proposed) is measured and reported now and becomes binding at F-048 (PD-01 option B). NFR-002 and SC-006 stay a SHOULD in F-043. | Product owner | Decided 2026-12-01 |
| O2 | Decided | `"Mon 09:00"` means that weekday and time in the Monday-to-Sunday week that contains T, with steps before T played at once in fast timing mode (PD-02 option A); week offsets on `closes_at` and `new_at` only (CHK018). | Test lead | Decided 2026-12-01 |
| O3 | Open item (roadmap gap) | No roadmap feature builds sandbox play for the engine (SIM-RT-05, sandbox half of SIM-RT-08). The product owner names the owner of sandbox play. The claim in FR-003 that the same file can later be played in environment mode `sandbox` is a design intent until then. See `clarifications-pending.md` and `review/impact.md`. | Product owner | Before F-036 reaches G3 |
| S1 | Open item | Restricted letters in government mail (SYS-002), and higher-class transcripts and invite bodies (SYS-003, SYS-021), against SIM-MCK-10. The catalogue owner confirms the SYS-002 and Teams entries. Until then the Story 3 scenario 3 check is "not checked". | Architect (catalogue owner) | Before F-017 reaches G3 |
| D-07 to D-10 | Decision | Timing mode and environment mode named separately; non-event steps as actions of existing types; probe outcome rules; canaries reported by identifier only (see Clarifications). | Product owner | Decided 2026-12-01 |
| D-02 | Decision applied | Manifest decision 2: the pilot runs end to end on mocks and synthetic data; nothing is switched to live. | Product owner | Applied |
| D-04 | Decision applied | Manifest decision 4 (WVR-002) is not used by this feature: the product owner limited P-01 so that no agent writes content here, and WVR-002 is not extended. No AI runs in the engine or a mock. | Product owner | Applied 2026-12-01 |
| D-05 | Decision applied | Manifest decision 5: scenarios use only pack people, and the pack records which list it was screened against. Nothing played here is shown to a client; the showcase is out of scope. | Product owner | Applied |
| D-06 | Decision applied | Manifest decision 6: the target environment is a profile; this feature runs in the local environment with no profile and no tenant. | Product owner | Applied |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Scenario, scenario engine, simulated time, retail-side probe, retail-side service identity, Retail-facing scope, fault proxy | Not listed; terms accepted, a person adds them to the glossary before G5 (P-07) |
| Mock service, synthetic data pack | Not listed; proposed in F-003 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-043 brief, 2026-12-01 | Not a file |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `features.yml` | Backlog, 1 Dec 2026 | `9dd2af7a712e` |
| `specs/002-connector-framework-and-mock/spec.md` | F-002, merged | `2f74236774ef` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd 2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `specs/043-scenario-engine-and-simulation/review/spec-feedback-1.md` | Spec feedback 1, 2026-12-01 (product owner's G2 decisions) | `243ab24e2a9e` |
| `specs/043-scenario-engine-and-simulation/reviews/spec-review.md` | Independent review, pass 1 | `c10eaca9aff8` |
| `specs/043-scenario-engine-and-simulation/review/plan-feedback-1.md` | Plan feedback 1, 2026-12-01 (product owner's G3 decisions) | `0a0337458382` |

## Gate status

G2: not approved (filled only by the approval record)

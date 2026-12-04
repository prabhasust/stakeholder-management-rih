# Feature Specification: Joiners, movers and leavers

**Feature Branch**: `sdd/F-009`

**Created**: 2026-12-03

**Status**: Draft, revised after G2 feedback 1 and 2 (held at the spec gate until F-006 merges, by the product owner's note in `features.yml`, 2026-12-03; F-007 merges before the plan starts)

**Input**: User description: "Feature F-009 - Joiners, movers and leavers. Create the feature with --number 9 --short-name joiners-movers-and-leavers. Describe WHAT is wanted and why, never how it is built. Brief: Access changes automatically when a person joins, moves or leaves, from their Entra ID group membership (FS-ACC-09). Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-03 (specify, no person available)

Five questions were raised at specify with assumed defaults. The product owner decided all five at the spec gate (below).

### Session 2026-12-03 (G2 feedback 1, product owner, also security lead and architect under WVR-001)

Source: `specs/009-joiners-movers-and-leavers/review/spec-feedback-1.md`. These are a person's decisions.

- Q1: Does the one-hour limit apply to every access change, or only to removal? → **Decided A**: one hour for every access change. A joiner gains access, and a mover, a person whose acting role ends and a leaver lose it, each within one hour of the change. Applied in FR-002 to FR-007, SC-001 to SC-005.
- Q2: What happens when the hub cannot confirm a user's current group membership? → **Decided A, fail closed** (constitution 1.2.0 P7): a user whose membership the hub has not confirmed within the last hour is refused and gets no hub data until it is confirmed. **Added by the decision**: when the hub's own pick-up of directory changes is late or failing, a security alert is raised well before the hour runs out (NFR-SEC-L03, through F-008), so operations can act before users are refused. **Consequence, corrected**: if the hub's pick-up fails (not only when the directory is down), sign-in still works but every user is refused once the hour has passed, so the whole hub is unavailable to them. Applied in FR-010, FR-025, Story 4 scenarios 4 and 6, SC-010, SC-011.
- Q3: What does this feature do to records when their responsible person leaves or moves? → **Decided A**: records stay, unchanged and visible to everyone else who may see them. Reassignment (the second half of NFR-DAT-09) and marking an internal person Moved or Left are not in this feature; P-01 proposes them for F-031. Applied in FR-009, Story 3 scenario 4, SC-006.
- Q4: How many directory changes of each kind does the pack hold? → **Decided A**: at least one of each kind listed in FR-019. Applied in FR-019, SC-008, SC-009.
- Q5: Who runs the documents half of IT-03? → **Decided B**: F-007 merges before F-009's plan starts, so F-009 runs all of IT-03, documents included, and depends on F-007. The coordinator updates `features.yml`. Applied in FR-005, FR-020, FR-021, Story 3 scenario 5, Dependencies, Scope coverage.
- Blocking 1 (joiner account and F-004 FR-035) → **Decided option (b)**: the joiner starts from an active account with no hub group, F-004's existing `no_hub_group` kind (outcome "not allowed"). F-004's account-kind table, its disabled-account count and its directory checks stay unchanged. The account-enable step is covered by playing the change at run time through the scenario engine (F-043). Applied in FR-004, FR-019 items 2 and 9, Story 2 scenarios 1 and 2, SC-002.
- Blocking 2 (a change reversed before the hub reads the directory) → **Decided**: after the hour, access matches the directory membership at that time; the hub logs each change it observes; a change reversed before the hub next reads the directory need not appear in the hub's log, because the directory's own audit records it. CON-01 picks up changes on a schedule (SIM 3.2). Applied in Edge Cases, FR-011, FR-012, FR-015, SC-007.

### Session 2026-12-03 (applying G2 feedback 1, no person available)

One new question arose from the Q2 decision ("well before the hour runs out" gives no number). Its default is applied, marked `(assumed - pending review)`; it is not a person's decision. Options are in `clarifications-pending.md`.

- Q6: How long may the hub's pick-up of directory changes go without success before the security alert is raised? → 30 minutes, held as a setting whose value MUST be less than one hour (option A). (assumed - pending review) Applied in FR-025, Story 4 scenario 6, SC-011.

### Session 2026-12-03 (G2 feedback 2, product owner, also security lead and architect under WVR-001)

Source: `specs/009-joiners-movers-and-leavers/review/spec-feedback-2.md`. These are a person's decisions. The feedback 1 decisions stand.

- Blocking 1 (how the late pick-up alert is raised) → **Decided option (i)**: the hub does not raise alerts; it sends events. When no directory read has succeeded for 30 minutes, the hub sends one `flow.failed` security event through F-008's merged route, with F-008's fixed detail keys only (for example `flowId=`, `step=`, `refusal=`), and F-008's existing "Flow failure" rule (F-008 FR-013) turns it into the alert. No new monitoring rule and no change to F-008. If the pick-up runs as an F-012 job, F-012 FR-005's support alert also fires for operations: one security event and one support alert, each once per outage, not per retry. "Alert route" is removed from the F-008 dependency and from Key Entities. Applied in FR-025, Story 4 scenario 6, SC-011, Key Entities, Dependencies, Integration touchpoints.
- Blocking 2 (F-008 D-Q1 work) → **Decided option (a)**: F-009 takes the work F-008's approved spec gives it. It applies the elevation's support-group change to the identity mock; it admits and refuses UST support administrators through F-008's active-elevation check, with the elevation's scopes and sensitivity levels (F-008 FR-001, FR-006); it proves IT-24, IT-36 and IT-74 end to end. Elevation access is exempt from the one-hour rule: it ends at the approved end, through F-008's check, never up to an hour later (fail closed, constitution 1.2.0 P7). Support-group membership exchange is data class `security`, as F-008's touchpoint table classes it. F-008 is added to the dependencies; the coordinator sets `depends_on` to [F-004, F-006, F-007, F-008]. Applied in FR-001, FR-007, new FR-026 to FR-029, FR-019 item 10, FR-020, FR-021, Story 6, SC-013, Edge Cases, Dependencies, Data and classification, Integration touchpoints, Scope coverage.
- Worth fixing (independent review pass 2) → applied: FR-011's note now says the group is logged by its identifier and names the event fields left to the plan (PI-01); FR-025 holds the one-per-outage rule that Story 4 scenario 6 tests; SC-010 is limited to the fault modes that stop confirmation.

### Session 2026-12-03 (applying G2 feedback 2, no person available)

One new question arose from Blocking 2 (support-group membership is `security`, but the catalogue approves SYS-001 for `general-personal` only). Its default is applied, marked `(assumed - pending review)`; it is not a person's decision. Options are in `clarifications-pending.md`.

- Q7: Does CON-01's pick-up read support-group membership from the directory? → No (option A): hub access for a UST support administrator is decided by F-008's active-elevation check (FR-026), so CON-01 neither needs nor carries support-group membership, and SYS-001 stays within its approved `general-personal` class. In simulated mode the support-group change passes from the privileged access mock to the identity mock only (FR-027). (assumed - pending review) Applied in FR-027, Integration touchpoints, A-05.

## User Scenarios & Testing

Terms: a **hub user**, **hub group**, **seeded user** and **mock token** are as defined in the F-004 spec (Terms paragraph before its Story 1); the glossary owner adds them before F-004's G5 (F-004 P-04). A **joiner** is a person newly added to a hub group; in the pack they start from an active account with no hub group (F-004's `no_hub_group` kind), and a joiner whose account is also enabled is played at run time (FR-019 item 9). A **mover** is a hub user whose membership changes from one scope's group to another's. A **leaver** is a hub user who loses hub access, either by removal from every hub group or by having their account disabled. An **acting role** is a role group a hub user holds for a limited time while acting in another position. An **access change** is any change in the directory to a hub user's account state or to their membership of a group that grants a role, a scope or a sensitivity clearance. **The hour** is one hour measured from the moment the access change is made in the directory (in simulated mode, the moment the identity mock applies it, in simulated time). An **elevation**, the **support group**, the **approved end** and the **active-elevation check** ("does this UST support administrator hold an active elevation now, and which scopes and sensitivity levels does it open?") are as defined in the F-008 spec (Key Entities, FR-001, FR-006). An **outage** of the pick-up runs from the first failed directory read after a successful one to the next successful read. (src: FS-ACC-09, FS 2.2 ("Each persona maps to one Dataverse security role and one Entra ID group. A user may hold several"), FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; SYN 8 content type 24 @ Synthetic Data Specification v1.3; SIM-RT-08 @ Integration Simulation Specification v1.5)

### User Story 1 - A leaver loses hub access within one hour (Priority: P1)

When a hub user leaves, the organisation removes them from the hub's directory groups or disables their account. Nobody in the hub has to do anything: within one hour the person can no longer see or change anything in the hub, even if they still had the hub open.

**Source**: FS-ACC-09 @ Functional Specification v1.5; NFR-SEC-A04 @ Non-Functional Specification v1.5; IT-04 @ Integration Simulation Specification v1.5.

**Why this priority**: A leaver who keeps access is the access risk the baseline names first ("Removing a user from the group removes hub access within one hour"). Every other change in this feature uses the same path. **Source**: FS-ACC-09 acceptance @ Functional Specification v1.5; NFR-SEC-A04 measure ("Leaver test: access gone within one hour") @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — In simulated mode, sign in as a seeded hub user, play a leaver change for them through the scenario engine, move simulated time on by one hour, and send the backend a request with the token they already hold.

**Acceptance Scenarios**:

1. **Given** a signed-in hub user holding an unexpired token, **When** they are removed from every hub group and the hour has passed, **Then** every request they make is refused as "not allowed" and returns no hub data. **Source**: FS-ACC-09 acceptance @ Functional Specification v1.5; IT-04 @ Integration Simulation Specification v1.5; "not allowed" outcome from F-004 FR-034.
2. **Given** a signed-in hub user holding an unexpired token, **When** their account is disabled and the hour has passed, **Then** every request they make is refused and returns no hub data, and a new sign-in is refused by the identity service with no token issued. **Source**: NFR-SEC-A04 @ Non-Functional Specification v1.5; IT-04 @ Integration Simulation Specification v1.5; F-004 FR-035 (disabled account: not signed in).
3. **Given** a leaver change, **When** it is applied, **Then** no person in the hub (administrator or otherwise) takes any action for the access to end. **Source**: FS-ACC-09 ("update access automatically") @ Functional Specification v1.5.
4. **Given** a leaver whose access has ended, **When** they open the web app, **Then** they see a plain-English message that they do not have access to the hub, and no hub content. **Source**: NFR-UX-09 @ Non-Functional Specification v1.5; F-004 FR-003.
5. **Given** the major projects lead, who left at T−45 days, **When** the pack is read, **Then** their leave is recorded as a dated directory change at T−45 days and their account is disabled at T, matching the F-004 identity seed. **Source**: SYN 5.3, SYN 6.3 event C7, SYN-TIM-01 @ Synthetic Data Specification v1.3; F-004 FR-036.

---

### User Story 2 - A joiner can open the hub within one hour (Priority: P1)

When a new person is added to a hub group, they can open the hub within one hour with the access their groups give, and not before.

**Source**: IT-02 @ Integration Simulation Specification v1.5; FS-ACC-09 @ Functional Specification v1.5.

**Why this priority**: A new starter needs briefing from the hub (SYN 5.3); access that waits on a manual step defeats the point of tying access to the directory. **Source**: SYN 5.3 (new starter) @ Synthetic Data Specification v1.3; NFR-SEC-A04 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Play a joiner change for a seeded user whose account is active with no hub group, send a request before and after the hour, and compare with the answer key; then play, in one scenario run, a disable and a later enable-and-add for one seeded account.

**Acceptance Scenarios**:

1. **Given** a seeded user whose account is active and who holds no hub group (F-004's `no_hub_group` kind), **When** they sign in and send a request before the joiner change, **Then** the request is refused as "not allowed" and returns no hub data. **Source**: IT-02 @ Integration Simulation Specification v1.5; F-004 FR-034, FR-035 (`no_hub_group`: not allowed); G2 feedback 1, Blocking 1 option (b).
2. **Given** a joiner change that adds that user to a hub group, **When** the hour has passed, **Then** the person can open the hub, and the backend gives them the roles, scopes and clearances their groups grant and nothing more. **Source**: IT-02 @ Integration Simulation Specification v1.5; FS-ACC-09 @ Functional Specification v1.5; NFR-SEC-A03 (least privilege) @ Non-Functional Specification v1.5; Q1 (decided A).
3. **Given** a person added to a directory group that is not a hub group, **When** the hour has passed, **Then** they are still refused as "not allowed". **Source**: F-004 FR-034.
4. **Given** the new starter, who joined at T−30 days, **When** the pack is read, **Then** their join is recorded as a dated directory change at T−30 days and their account is active at T, matching the F-004 identity seed. **Source**: SYN 5.3, SYN-TIM-01 @ Synthetic Data Specification v1.3; F-004 FR-036.
5. **Given** a scenario run that disables a seeded active account and later enables it and adds it to a hub group, played through the scenario engine, **When** the hour after the enable has passed, **Then** the person can sign in and open the hub with what their groups grant; between the disable and the enable, sign-in is refused with no token issued. **Source**: IT-02 @ Integration Simulation Specification v1.5; F-043 FR-008; F-004 FR-035; G2 feedback 1, Blocking 1 option (b).

---

### User Story 3 - A mover sees only their new scope, and their records stay (Priority: P1)

When a hub user moves from one ring-fence scope to another, they stop seeing the old scope's records and documents within one hour and see the new scope's. When anyone leaves or moves, the records they were responsible for stay in the hub for everyone else who may see them.

**Source**: IT-03, IT-04 @ Integration Simulation Specification v1.5; FS-ACC-03, FS-ACC-07 @ Functional Specification v1.5; NFR-DAT-09 @ Non-Functional Specification v1.5.

**Why this priority**: The retail-facing scope is ring-fenced from network users (SYN 5.3); a mover who keeps the old scope breaks the ring fence. Knowledge held only by one person is lost when they leave (SYN 6.3 C7). **Source**: SYN 5.3, SYN 6.3 C7 @ Synthetic Data Specification v1.3; NFR-RF-01 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Play a mover change from the Network scope to the Retail-facing scope and one the other way; after the hour, list, search and open by direct link a record and a document from each scope as the mover; then read the leaver's records as another user.

**Acceptance Scenarios**:

1. **Given** a hub user in the Network scope, **When** they are moved to the Retail-facing scope and the hour has passed, **Then** no Network record is returned to them in a list, a search or by direct link, and Retail-facing records are returned as their role and clearance allow. The same holds for a move the other way. **Source**: IT-03 @ Integration Simulation Specification v1.5; FS-ACC-03 acceptance ("cannot see each other's records in lists, search, reports or AI answers") @ Functional Specification v1.5; SYN 9.3 (scopes Network and Retail-facing) @ Synthetic Data Specification v1.3.
2. **Given** a mover whose access has changed, **When** any surface that exists when this feature is built (reports and AI answers included once their features exist) is checked, **Then** it applies the new scope; each later surface feature adds the mover case to the ring-fencing test pack. **Source**: FS section 4 ("The same rules apply to screens, documents, reports and AI") @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0.
3. **Given** a hub user who belongs to two scopes, **When** they are checked, **Then** they see the records of both; **and When** they are removed from one scope's group and the hour has passed, **Then** they see only the other scope's records. **Source**: FS-ACC-03 ("A user may belong to more than one scope through team membership") @ Functional Specification v1.5; SYN 8 content type 24 ("one person in two scopes") @ Synthetic Data Specification v1.3.
4. **Given** records whose responsible person is a leaver or a mover, **When** the change is applied, **Then** every such record, its links and its history are still present, unchanged, and visible to every other user who may see them; the leaver is still shown as responsible person. **Source**: IT-04 ("their records remain") @ Integration Simulation Specification v1.5; NFR-DAT-09 ("their records stay") @ Non-Functional Specification v1.5; FS-DM-08 @ Functional Specification v1.5; Q3 (decided A).
5. **Given** a hub user in the Network scope, **When** they are moved to the Retail-facing scope and the hour has passed, **Then** no document of a Network record is returned to them in a list, a search or by direct link, and documents of Retail-facing records are returned as their role and clearance allow. The same holds for a move the other way. **Source**: IT-03 ("Old scope's records and documents no longer visible"; components: Entra, hub, SharePoint) @ Integration Simulation Specification v1.5; FS-ACC-07 @ Functional Specification v1.5; Q5 (decided B).

---

### User Story 4 - Role, acting role and clearance changes follow the directory (Priority: P2)

When a hub user gains or loses a role group or a sensitivity clearance group, including an acting role that starts and later ends, what they may do in the hub follows within one hour. If the hub cannot confirm what groups a user holds, it does not guess in the user's favour.

**Source**: FS 2.2, FS-ACC-04, FS-ACC-09 @ Functional Specification v1.5; SYN 8 content type 24 ("acting roles") @ Synthetic Data Specification v1.3.

**Why this priority**: Roles and clearance are granted through the same groups (FS 2.2), so they must change the same way; acting roles are part of how the work really runs (SYN-PRN-02). **Source**: FS 2.2 @ Functional Specification v1.5; SYN-PRN-02 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Play an acting-role start and end for a seeded engager (for example acting as approver), check an approve action before, during and after; then set the identity mock to down and move simulated time past the hour.

**Acceptance Scenarios**:

1. **Given** a hub user who is added to a role group, **When** the hour has passed, **Then** the actions that role grants are allowed; **and When** they are removed from it and the hour has passed, **Then** those actions are refused. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02, FS-ACC-09 @ Functional Specification v1.5.
2. **Given** an acting role that starts and later ends, **When** each change is applied, **Then** the role's actions are allowed from within an hour of the start until within an hour of the end, and not after. **Source**: SYN 8 content type 24 @ Synthetic Data Specification v1.3; FS-ACC-09 @ Functional Specification v1.5.
3. **Given** a hub user removed from the group that clears them for a sensitivity level, **When** the hour has passed, **Then** no record of that level is returned to them by any route, including a direct link. **Source**: FS-ACC-04 acceptance @ Functional Specification v1.5; FS-ACC-09 @ Functional Specification v1.5.
4. **Given** the hub cannot confirm membership (the identity mock is set to any of the five SIM-MCK-05 fault modes, or the hub's own pick-up has stopped), **When** a user's membership has not been confirmed for more than one hour, **Then** that user's requests are refused with a plain-English message and return no hub data, until the membership is confirmed again. This holds for every user, so a stopped pick-up makes the hub unavailable to all users once the hour has passed. **Source**: FS-ACC-09 @ Functional Specification v1.5; SIM-MCK-05, SIM-CON-05 @ Integration Simulation Specification v1.5; constitution 1.2.0 P7; Q2 (decided A).
5. **Given** each access change the hub observes, **When** the security log is read, **Then** it holds one permission-change entry for it, and the entry reaches the security monitoring tool (its mock in simulated mode); it holds no name, email address or token. **Source**: NFR-SEC-L01, NFR-SEC-L02 @ Non-Functional Specification v1.5; Handling by class (`general-personal`) @ Data Classification and Privacy Standard v2.4.0.
6. **Given** the hub's pick-up of directory changes has had no successful read for 30 minutes of simulated time (the identity mock down, or the pick-up stopped), **When** the security monitoring mock is read, **Then** it holds exactly one `flow.failed` event from the pick-up, whose detail uses only F-008's fixed keys and holds no name, email address or token, and exactly one "Flow failure" alert raised from it by F-008's existing rule, both before any user is refused under scenario 4; **and When** the outage goes on with further failed retries, **Then** no second event or alert arrives; **and When** a read succeeds and a new outage then lasts 30 minutes, **Then** one new event and one new alert arrive. **Source**: NFR-SEC-L03, NFR-AVL-11, NFR-INT-03 @ Non-Functional Specification v1.5; F-008 FR-010, FR-013 ("Flow failure"); Q2 (decided A, alert added by the decision); G2 feedback 2, Blocking 1 option (i); Q6 (assumed - pending review).
7. **Given** the pick-up runs as an F-012 job and an outage lasts until the job's retries run out, **When** the security monitoring mock is read, **Then** for that outage it holds one `flow.failed` event (class `security`, FR-025) and at most one F-012 support alert (class `general`, F-012 FR-005, sent only once F-012 decision D-Q6 is made), never one per retry. **Source**: F-012 FR-005, D-CLS, D-Q6; G2 feedback 2, Blocking 1.

---

### User Story 5 - Changes can be played and checked in simulation (Priority: P1)

A tester, or the scenario engine, plays joiner, mover and leaver changes into the identity mock with no tenant, moves time on, and checks each result against the answer key. The same scenario has the same expected result when a person runs it in sandbox.

**Source**: SIM 5.16 (identity mock: "applies a joiner, mover or leaver change on request"), SIM-RT-01, SIM 7.2 (`identity.change`), SIM-DAT-10 @ Integration Simulation Specification v1.5; F-009 brief.

**Why this priority**: Without the change operation and the pack data, no requirement above can be tested in simulated mode; F-004 left the operation to this feature, and F-043's `identity.change` step needs a target that applies it. **Source**: F-004 FR-020, FR-036; F-043 FR-008; `mocks/identity/status-route.ts` (the operation is listed as left out, Observed).

**Independent Test**: **Proposal** — Run a scenario file that plays every change kind in FR-019 in fast mode; the run report shows each expected and actual result.

**Acceptance Scenarios**:

1. **Given** the identity mock in simulated mode, **When** a joiner, mover or leaver change is requested for a seeded user, **Then** the mock applies it (account enabled or disabled; group membership added or removed), logs it in its request log, and returns to the seed on reset. **Source**: SIM 5.16, SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5.
2. **Given** an `identity.change` step in a scenario run in the local landscape, **When** it plays, **Then** the identity mock applies it and the run report gives the expected and actual result. **Source**: SIM-RT-01, SIM-RT-06, SIM-RT-07, SIM 7.2 @ Integration Simulation Specification v1.5; F-043 FR-008.
3. **Given** a scenario in fast or step mode, **When** the hour must pass, **Then** the test moves simulated time and runs any scheduled work on demand; nobody waits a real hour. **Source**: SIM-RT-03, SIM-RT-04, SIM-RT-08 @ Integration Simulation Specification v1.5.
4. **Given** the pack, **When** it is built, **Then** it holds, by script and from nothing written by hand, a dated change record for each change kind in FR-019; every person in them is already in the cast, uses a simulation-domain address and is marked as simulated data; and two builds from the same pack and configuration are identical. **Source**: SYN 8 content type 24, SYN-SEED-01, SYN-PRN-07, SYN-TIM-01, SYN-SAF-01, SYN-SAF-10 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; F-009 brief.
5. **Given** each change record, **When** the answer key is read, **Then** it names the user, the change, the access expected before and after the hour, the backends the items are seeded into and the expected result of each test that uses it. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
6. **Given** the identity mock's status page, **When** it is read, **Then** the joiner, mover or leaver operation is no longer in the list of what the mock leaves out, and what simulation cannot prove about joiners, movers and leavers is listed. **Source**: SIM-MCK-07, SIM-M365-05, SIM section 13 @ Integration Simulation Specification v1.5.
7. **Given** a mock token, **When** it is used to request a change of a real directory, or a real token is used to request a change of the mock, **Then** the request is refused. **Source**: SIM-M365-04, SIM-MCK-04 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5.
8. **Given** the permissions this feature uses, **When** they are checked against the Graph permission register and the identity mock's request log, **Then** the only directory permission is the approved read-only `Directory.Read.All`, CON-01 sends no write to the directory, and the web app makes no directory call. **Source**: SIM 3.2 (CON-01) @ Integration Simulation Specification v1.5; NFR-SEC-A11 ("Work with no user present shall use a service identity with the least permission"), NFR-INT-06 @ Non-Functional Specification v1.5; Graph permission register v2.7.0.
9. **Given** each CON-01 read this feature adds to pick up changes, **When** its tests run, **Then** its contract tests pass against the identity mock, one test for each of the five SIM-MCK-05 fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate) shows the FR-010 outcome, and the contract tests give the same result when a person runs them in sandbox mode. **Source**: SIM-CON-08, SIM-MCK-05, IT-115, SIM-M365-01 @ Integration Simulation Specification v1.5.

---

### User Story 6 - A UST support administrator's access follows the elevation, not the hour (Priority: P1)

A UST support administrator has no standing access to business records. When a client approver approves their elevation, they can reach the records and documents its role opens, and nothing else; at the elevation's approved end that access stops at once, even if the privileged access tool fails to take them out of the support group.

**Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05, NFR-RF-03 @ Non-Functional Specification v1.5; SIM 5.3, IT-24, IT-36, IT-74 @ Integration Simulation Specification v1.5; F-008 D-Q1, FR-001, FR-006.

**Why this priority**: F-008 builds the elevation and the check; without this story no request is ever admitted or refused by it, and IT-24, IT-36 and IT-74 are proved by no feature (F-008 D-Q1). An administrator who keeps access past the approved end breaks FS-ACC-10 ("time-limited"). **Source**: F-008 D-Q1 and Scope coverage rows IT-24, IT-36, IT-74; FS-ACC-10 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Play an elevation for a seeded UST support administrator through the scenario engine's `pam.request` step (request, approve), read a record before the approval, during the elevation and just after the approved end in simulated time; repeat with the privileged access mock in its "removal fails" mode.

**Acceptance Scenarios**:

1. **Given** a signed-in UST support administrator with no active elevation, **When** they ask for any business record or document, including a record at the Ministerial – restricted level, **Then** the request is refused as "not allowed" and returns no hub data, and no `record.read` event is sent for it. **Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-RF-03 @ Non-Functional Specification v1.5; IT-36 ("Refused without elevation") @ Integration Simulation Specification v1.5; F-008 FR-001, FR-013 (P-11).
2. **Given** an elevation request approved by a client approver in the privileged access mock, **When** the administrator sends a request at the approval time, **Then** records and documents in the scopes and sensitivity levels F-008's check returns are returned, and any other record or document is refused as "not allowed"; with two overlapping elevations, the union of both is returned. **Source**: IT-24 ("Access appears on approval") @ Integration Simulation Specification v1.5; F-008 FR-001 (scopes and levels; union, P-05); NFR-SEC-A03 @ Non-Functional Specification v1.5.
3. **Given** an active elevation, **When** simulated time reaches its approved end (or the elevation is ended early), **Then** the administrator's next request for any business record is refused and returns no hub data; it is not served for any part of the following hour; and the security monitoring mock holds the elevation's start and end events (sent by F-008). **Source**: IT-24 ("ends on time; both logged") @ Integration Simulation Specification v1.5; F-008 FR-001, FR-007; constitution 1.2.0 P7; G2 feedback 2, Blocking 2.
4. **Given** the privileged access mock in its "removal fails" mode, **When** the approved end is reached, **Then** the identity mock still shows the administrator in the support group, and the hub still refuses their next request for any business record from the approved end. **Source**: IT-74 ("Hub access still ends on time"), SIM 5.3 fault modes @ Integration Simulation Specification v1.5; F-008 FR-030.
5. **Given** an active elevation that opens the Ministerial – restricted level for a scope, **When** the administrator reads a restricted record in that scope, **Then** the record is returned, the `record.read` event that reaches the security monitoring mock carries `adminRole=support_admin` in its detail, and the mock raises one "Administrator reading a restricted record" alert. **Source**: IT-36 ("alert raised with elevation") @ Integration Simulation Specification v1.5; F-008 FR-010, FR-013.
6. **Given** an approval or a removal recorded by the privileged access mock, **When** the identity mock is read, **Then** it shows the administrator added to the support group from the approval and removed at the end (unless removal failed, scenario 4), and returns to the seed on reset; the change is logged in the identity mock's request log. **Source**: SIM 5.3 ("Real effect": "In simulated mode the identity mock does the same") @ Integration Simulation Specification v1.5; F-008 FR-006; SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5.
7. **Given** a signed-in UST support administrator who is a member of the support group in the identity mock but holds no active elevation in F-008's record (for example after a failed removal), **When** they ask for any business record, **Then** the request is refused: support-group membership alone gives nothing. **Source**: FS-ACC-10 @ Functional Specification v1.5; F-008 FR-001 (the hub's own record decides); IT-74 @ Integration Simulation Specification v1.5.

### Edge Cases

- A leaver holds a token that is still unexpired: the hour still applies; the token does not extend access. **Source**: FS-ACC-09 acceptance @ Functional Specification v1.5.
- A leaver is removed from every hub group but their account stays enabled: refused as "not allowed" after the hour (F-004 FR-034). A leaver whose account is disabled: refused at sign-in by the identity service, and any request with an earlier token refused after the hour. **Source**: F-004 FR-034, FR-035; IT-04 @ Integration Simulation Specification v1.5.
- A change is reversed within the hour (for example removed and added back): after the hour, access matches the directory membership at that time. The hub logs each change it observes. A change reversed before the hub next reads the directory need not appear in the hub's log, because the directory's own audit records it. **Source**: FS-ACC-09 ("from Entra ID group membership") @ Functional Specification v1.5; NFR-SEC-L01 @ Non-Functional Specification v1.5; SIM 3.2 ("CON-01 Entra ID | Directory changes are picked up on a schedule") @ Integration Simulation Specification v1.5; G2 feedback 1, Blocking 2.
- A person moves into a scope and is also the responsible person on records in the old scope: they no longer see those records; the records stay and other users still see them (FR-009). **Source**: FS-ACC-03 @ Functional Specification v1.5; NFR-DAT-09 @ Non-Functional Specification v1.5.
- A hub administrator or UST support administrator is a leaver: the same hour applies to the access their hub groups give; their access has no special path. A UST support administrator who leaves during an active elevation loses the elevation's access at whichever comes first: the elevation's approved or early end (FR-028), or the hour after the leaver change (FR-002, FR-003). **Source**: FS-ACC-09, FS-ACC-10 @ Functional Specification v1.5; NFR-RF-03 @ Non-Functional Specification v1.5; constitution 1.2.0 P7.
- F-008's active-elevation check cannot answer (for example its record cannot be read): a UST support administrator's request for business records is refused; the hub never assumes an elevation is active. **Source**: constitution 1.2.0 P7; F-008 FR-001.
- The identity mock sends a duplicate or malformed change: a duplicate is treated as one change; a malformed one grants nothing and is reported. **Source**: SIM-MCK-05 @ Integration Simulation Specification v1.5; F-004 FR-008.
- A government person changes role or leaves (SYN 6.3 C8, content type 21): they are a stakeholder, not a hub user; this is not an access change. Contact updates are F-044; stale flags are F-031. **Source**: SIM 7.2 (`directory.change`) @ Integration Simulation Specification v1.5; SYN 6.3 C8 @ Synthetic Data Specification v1.3; FS-DQ-03 @ Functional Specification v1.5.
- How fast a real Entra ID change reaches the platform, and how Dataverse teams tied to directory groups follow it, cannot be proved with the mocks; IT-02 to IT-04 are run in sandbox by a person and in the client's Test environment. **Source**: SIM section 13 @ Integration Simulation Specification v1.5; NFR-INT-11 @ Non-Functional Specification v1.5.

## Requirements

### Functional Requirements

**Access follows the directory**

- **FR-001**: A hub user's access MUST follow their account state and group membership in the directory automatically. Which groups are hub groups is F-004's setting (F-004 FR-034); which role, scope and sensitivity clearance each group grants is F-006's. A hub user, administrator or support person MUST NOT need to act in the hub for an access change to take effect, and the hub MUST hold no grant of access that the directory does not give. The one exception is a UST support administrator's access to business records, which only an active elevation gives, through F-008's active-elevation check (FR-026); their directory groups give them no business records. (src: FS-ACC-09, FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A04 @ Non-Functional Specification v1.5; FS 2.2 @ Functional Specification v1.5; F-008 FR-001)
- **FR-002**: When a hub user is removed from every hub group, every request they make once the hour has passed MUST be refused as "not allowed" and MUST return no hub data, whatever token or open session they hold. (src: FS-ACC-09 acceptance ("Removing a user from the group removes hub access within one hour") @ Functional Specification v1.5; NFR-SEC-A04 measure @ Non-Functional Specification v1.5; IT-04 @ Integration Simulation Specification v1.5; F-004 FR-034)
- **FR-003**: When a hub user's account is disabled, every request they make once the hour has passed MUST be refused and MUST return no hub data, whatever token or open session they hold; a new sign-in is refused by the identity service with no token issued (F-004 FR-035). (src: NFR-SEC-A04 @ Non-Functional Specification v1.5; IT-04 @ Integration Simulation Specification v1.5; F-004 FR-035)
- **FR-004**: When a person whose account is enabled is added to a hub group, they MUST be able to open the hub once the hour has passed, with exactly the roles, scopes and clearances their groups grant. Before the change their requests MUST be refused as "not allowed" with no hub data (F-004's `no_hub_group` kind). When a disabled account is enabled and added to a hub group in the same run, the same MUST hold once the hour after the enable has passed, and sign-in MUST be refused with no token issued before the enable. (src: IT-02 ("New group member can open the hub within 1 hour") @ Integration Simulation Specification v1.5; FS-ACC-09 @ Functional Specification v1.5; NFR-SEC-A03 @ Non-Functional Specification v1.5; F-004 FR-034, FR-035; Q1 (decided A); G2 feedback 1, Blocking 1 option (b))
- **FR-005**: When a hub user moves from one scope's group to another's, once the hour has passed no record of the old scope, and no document of such a record, MUST be returned to them by any route that exists when this feature is built (lists, search, direct link, documents, and reports and AI answers once their features exist), and records and documents of the new scope MUST be returned as their role and clearance allow. A user in two scopes' groups MUST see both; removal from one MUST leave the other unchanged. (src: IT-03 ("Old scope's records and documents no longer visible") @ Integration Simulation Specification v1.5; FS-ACC-03, FS-ACC-07, FS section 4 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; SYN 8 content type 24 @ Synthetic Data Specification v1.3; Q1 (decided A); Q5 (decided B))
- **FR-006**: When a hub user is added to or removed from a group that grants a role (an acting role included) or a sensitivity clearance, once the hour has passed the actions that role grants, and the records that clearance opens, MUST follow the new membership. A record whose level the user is no longer cleared for MUST NOT be returned by any route, including a direct link. (src: FS 2.2, FS-ACC-01, FS-ACC-02, FS-ACC-04, FS-ACC-09 @ Functional Specification v1.5; SYN 8 content type 24 @ Synthetic Data Specification v1.3; Q1 (decided A))
- **FR-007**: The hour MUST be measured from the moment the change is made in the directory to the hub's first response that reflects it. It MUST hold for every access change, in every mode. Any value that controls how soon a change is picked up MUST be a setting, and its value MUST NOT make the delay longer than one hour. **Exemption**: access a UST support administrator gets through an elevation is not governed by the hour. It starts and ends as F-008's active-elevation check answers, and ends at the elevation's approved end (or early end), never up to an hour later and never when the support-group change is next picked up (FR-028). (src: the one-hour cap: FS-ACC-09 acceptance ("Removing a user from the group removes hub access within one hour") @ Functional Specification v1.5 and Q1 (decided A); that the value is a setting: NFR-ARC-10 @ Non-Functional Specification v1.5; the exemption: FS-ACC-10 @ Functional Specification v1.5, IT-24, IT-74 @ Integration Simulation Specification v1.5, constitution 1.2.0 P7, F-008 FR-001 and G2 feedback 2, Blocking 2)
- **FR-008**: A user whose access has ended or narrowed MUST see a plain-English message (about a Year 8 reading level) saying they do not have access to what they asked for, and no content they may no longer see. (src: NFR-UX-09 @ Non-Functional Specification v1.5; F-004 FR-003, FR-008)
- **FR-009**: An access change MUST NOT delete, hide from other users, or change any record, link or history. Records whose responsible person is a leaver or a mover MUST stay visible to every other user who may see them, with the responsible person unchanged. Choosing a new responsible person (NFR-DAT-09 "reassigned") and marking an internal person Moved or Left are not part of this feature (P-01 proposes them for F-031). (src: IT-04 ("their records remain") @ Integration Simulation Specification v1.5; NFR-DAT-09 @ Non-Functional Specification v1.5; FS-DM-08 @ Functional Specification v1.5; Q3 (decided A))
- **FR-010**: The hub MUST NOT give a user access on membership information older than one hour; access fails closed. When it cannot confirm a user's membership within the last hour, it MUST refuse that user's requests with a plain-English message and return no hub data until it confirms the membership again. This applies whatever the cause, including each of the five SIM-MCK-05 fault modes of the directory or its mock: **down**; **slow** (10-second delay); **throttled** (HTTP 429); **bad data** (malformed reply); **duplicate** (same item twice). It also applies when the hub's own pick-up fails or stops while sign-in still works; then every user is refused once the hour has passed. A failed directory read MUST be retried with growing waits, honouring the retry time the directory gives, and MUST lose no change (SIM-CON-05); each failure MUST be reported. A duplicate change MUST count as one; a malformed change MUST grant nothing and MUST be reported. (src: FS-ACC-09 @ Functional Specification v1.5; SIM-MCK-05, SIM-CON-04, SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03, NFR-AVL-11 @ Non-Functional Specification v1.5; constitution 1.2.0 P7 (access rules fail closed); Q2 (decided A))
- **FR-011**: Each access change the hub observes MUST be logged as a permission-change security event holding the user's directory object identifier, the kind of change (added to or removed from a named group; account enabled or disabled), when the hub observed it and the request identifier where one exists. It MUST hold no name, email address or token. The event MUST reach the security monitoring tool (SYS-011; its mock in simulated mode) by the route F-008 provides. Each request refused because of an access change MUST be logged as F-004 FR-011 says. A change reversed before the hub next reads the directory need not be logged by the hub; the directory's own audit records it. F-008's merged security event allows only its fixed detail keys (F-008 FR-010); the kind of change and the group MUST go in those keys (for example `action=`), never in new keys. The group MUST be logged by its directory identifier, never by its display name: a detail value must match `[A-Za-z0-9_.:-]` up to 64 characters, which a name with spaces cannot meet, and a name can reveal a clearance level. Every F-008 event also carries a record reference, a scope and a sensitivity (F-008 FR-010); a `permission.change` event has no natural record, so the values of those three fields are plan item PI-01. (src: NFR-SEC-L01 ("permission changes"), NFR-SEC-L02 @ Non-Functional Specification v1.5; F-004 FR-011; F-008 FR-010; Handling by class (`general-personal`) @ Data Classification and Privacy Standard v2.4.0; `packages/security-domain/src/events/security-event.ts` lines 38 to 40 (fixed detail keys and value rule, F-008); G2 feedback 1, Blocking 2 and worth-fixing note; independent review pass 2, worth fixing)

**Reading the directory**

- **FR-012**: The hub MUST pick up access changes by reading the directory through CON-01, read-only, acting as the service, with the one directory permission already approved for the UST environment (`Directory.Read.All`, F-004 FR-012). **Source fact**: CON-01 picks up directory changes on a schedule (SIM 3.2). This feature MUST add no Microsoft Graph permission, MUST NOT write to the directory, and the web app MUST NOT read the directory itself. F-009 is a new user of `Directory.Read.All` for the same read-only purpose; the register update is for a person (P-04). (src: SIM 3.2 (CON-01 row: "picks up joiner, mover and leaver changes"; acts as "the service, read-only"; table "Connectors that act as the service, and why": "CON-01 Entra ID | Directory changes are picked up on a schedule") @ Integration Simulation Specification v1.5; SYS-001 @ integration-catalogue.yaml v2.7.0; NFR-SEC-A11 ("Work with no user present shall use a service identity with the least permission"), NFR-INT-06 @ Non-Functional Specification v1.5; Graph permission register v2.7.0)
- **FR-013**: The scheduled pick-up, and any other scheduled work this feature adds, MUST also be startable on demand, so a scenario in fast or step mode can prove the hour without waiting. (src: SIM 3.2 (CON-01 on a schedule), SIM-RT-04, SIM-RT-08 @ Integration Simulation Specification v1.5)

**Identity mock and scenario engine**

- **FR-014**: The identity mock MUST apply a joiner, mover or leaver change on request: enable or disable an account, and add or remove a group membership, for a seeded user. It MUST record each change in its request log, keep it for the run, and return to the seed on reset. The request MUST need a key or token, and a mock token MUST NOT work against a real directory nor a real token against the mock. (src: SIM 5.16 (Identity), SIM-MCK-04, SIM-MCK-06, SIM-MCK-15, SIM-M365-04 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5; F-004 FR-020)
- **FR-015**: For each directory read the hub uses to pick up changes, the identity mock MUST copy the documented Microsoft interface (addresses, field names, paging, error format). Only if the plan adds change notifications to the schedule, the mock MUST send them as the real service does. Any CON-01 read this feature adds MUST have contract tests, a test for each of the five SIM-MCK-05 fault modes (SIM-CON-08), and the same contract-test result in simulated and sandbox mode (IT-115). (src: SIM-M365-01, SIM-M365-03, SIM-CON-08, IT-115 @ Integration Simulation Specification v1.5)
- **FR-016**: The identity mock's status page MUST no longer list the joiner, mover or leaver change as left out, and MUST list what simulation cannot prove: how fast a real directory change reaches the platform, and how platform teams tied to directory groups follow it. (src: SIM-MCK-07, SIM-M365-05, SIM section 13 @ Integration Simulation Specification v1.5)
- **FR-017**: An `identity.change` step (joiner, mover, leaver) played by the scenario engine in the local landscape MUST be applied by the identity mock, and the run report MUST give its expected and actual result. (src: SIM-RT-01, SIM-RT-06, SIM-RT-07, SIM 7.2 @ Integration Simulation Specification v1.5; F-043 FR-008)
- **FR-018**: The same scenario MUST have one expected result in simulated mode and in sandbox mode. IT-02, IT-03 and IT-04 MUST be listed for a person to run in sandbox; evidence that real services enforce the change comes from there, not from the mocks. (src: SIM-DAT-10, IT-02, IT-03, IT-04 @ Integration Simulation Specification v1.5; NFR-INT-11 @ Non-Functional Specification v1.5)

**Synthetic data pack and answer key**

- **FR-019**: The pack generator MUST be extended to produce the content type 24 changes as dated records (offsets from T), built by script from the existing cast and directory records, never by hand. The pack MUST hold at least one of each (Q4, decided A):
  1. the major projects lead's leave at T−45 days and the new starter's join at T−30 days, as history matching the F-004 identity seed;
  2. a joiner who starts from an active account with no hub group (F-004's existing `no_hub_group` kind, outcome "not allowed") and is added to a hub group;
  3. a mover from the Network scope to the Retail-facing scope, and one the other way;
  4. a leaver removed from every hub group with the account left enabled;
  5. a leaver whose account is disabled;
  6. an acting role that starts and later ends;
  7. a hub user in two scopes, and the removal of one of them;
  8. a gain and a loss of a sensitivity clearance group;
  9. a joiner whose account is enabled at run time: a scenario for the scenario engine (F-043) that disables a seeded active account and later enables it and adds it to a hub group;
  10. elevations for a seeded UST support administrator (the identity seed holds two such accounts), as scenarios for the scenario engine's `pam.request` step (F-043): one approved by a client approver, opening one scope and the Ministerial – restricted level for a duration within F-008's maximum; two that overlap, opening different scopes; one played with the privileged access mock in its "removal fails" mode; and a request that is never approved.

  Changes meant to be played while the hub runs MUST start from an account state that is in the identity seed. This feature MUST NOT change F-004's account-kind table, its one disabled account, or its directory checks. (src: SYN 8 content type 24, SYN 5.3, SYN 6.3 C7, SYN 9.3, SYN-TIM-01, SYN-SEED-01, SYN-SEED-05 @ Synthetic Data Specification v1.3; F-004 FR-035, FR-036; F-043 FR-008; SIM 5.3, SIM 7.2 (`pam.request`), IT-24, IT-36, IT-74 @ Integration Simulation Specification v1.5; F-008 FR-001, FR-030; `data/synthetic/config/directory.json` (`ust-support-administrator`, 2 accounts); F-009 brief; G2 feedback 1, Blocking 1 option (b); G2 feedback 2, Blocking 2)
- **FR-020**: The pack MUST hold hub records whose responsible person is a leaver or a mover in FR-019, so FR-009 can be tested, and documents of records in each of the two scopes, so the documents half of FR-005 can be tested, and at least one record at the Ministerial – restricted level in a scope an elevation of FR-019 item 10 opens and one in a scope it does not, so FR-026 and FR-029 can be tested. Where it does not, the generator MUST be extended to add them. (src: IT-36 @ Integration Simulation Specification v1.5; NFR-DAT-09 @ Non-Functional Specification v1.5; IT-03 @ Integration Simulation Specification v1.5; SYN 6.3 C7 ("Handover; knowledge loss") @ Synthetic Data Specification v1.3; F-009 brief; Q5 (decided B))
- **FR-021**: For each change record and each elevation scenario of FR-019 item 10 (where "the change" is the elevation and "once the hour has passed" reads "during the elevation and from its approved end"), the answer key MUST record, before the change is generated, the user, the change, the access expected before the change and once the hour has passed (outcome, roles, scopes and clearances), the backends its items are seeded into (SYS-001; SYS-006 for the records of FR-020; SYS-004 for the documents of FR-020; SYS-012 for the elevations of FR-019 item 10) and the expected result of each test that uses it. The answer key MUST NOT be loaded into the hub. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-022**: The seeds built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it; record the pack version; keep dates as offsets from T; and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. (src: SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07 @ Synthetic Data Specification v1.3)
- **FR-023**: The directory change records MUST be generated by script with no agent-written prose; WVR-002 is not extended to this feature. A record that fails a check or a review MUST be fixed by changing the generator or its configuration and regenerating, never by hand editing. Generation and every regeneration MUST be logged, and a named person's review MUST be recorded as an approval record before the records are used, as F-004 FR-033 sets for directory records. (src: baseline manifest decision 4; WVR-002 @ governance/decisions; SYN-SEED-01, SYN-GEN-06 @ Synthetic Data Specification v1.3; F-004 FR-033)
- **FR-024**: Every person in the change records MUST be invented and already in the cast; email addresses MUST use only the two simulation domains; a government, financial or health identifier MUST NOT appear; every item MUST be marked as simulated data. (src: SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; SYN-SAF-01, SYN-SAF-09, SYN-SAF-10 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5)

**Pick-up health**

- **FR-025**: The hub does not raise alerts; it sends events. When an outage of the hub's pick-up of directory changes has lasted 30 minutes with no successful read (Q6) (assumed - pending review), the hub MUST send one `flow.failed` security event to the security monitoring tool (SYS-011; its mock in simulated mode) through F-008's security event route (CON-13), so that F-008's existing "Flow failure" rule (F-008 FR-013) raises the alert and operations can act before users are refused under FR-010. F-009 MUST add no monitoring rule and MUST change nothing in F-008.
  - **Detail**: the event MUST use only F-008's fixed detail keys (F-008 FR-010), for example `flowId=<pick-up identifier>;step=<step>;refusal=<failure category>`, each value matching `[A-Za-z0-9_.:-]` up to 64 characters. It MUST hold no name, email address or token. The values of its user, record reference, scope and sensitivity fields are plan item PI-02.
  - **Once per outage**: one event per outage. Retries within the same outage MUST send no further event. After a successful read, the next outage that lasts 30 minutes MUST send one new event.
  - **Setting**: the 30 minutes MUST be a setting whose value MUST be less than one hour.
  - **With F-012**: if the pick-up runs as an F-012 job, F-012 FR-005's support alert (class `general`, for operations; sent to SYS-011 only once F-012 decision D-Q6 is made) also fires when the job's retries run out. The two are separate: one `flow.failed` security event (class `security`, with the Flow failure alert it raises) and one support alert, each at most once per outage, never once per retry. The plan states how the pick-up limits F-012 to one support alert per outage.

  (src: NFR-SEC-L03, NFR-AVL-11 ("failures alert UST support"), NFR-INT-03 ("report failures"), NFR-ARC-10 @ Non-Functional Specification v1.5; F-008 FR-009, FR-010, FR-013; F-012 FR-005, D-CLS, D-Q6; Q2 (decided A, alert added by the decision); G2 feedback 2, Blocking 1 option (i); Q6, assumed - pending review)

**Support elevation (F-008 D-Q1)**

- **FR-026**: A UST support administrator MUST get a business record or document from the hub only while F-008's active-elevation check (F-008 FR-001) answers yes for them at the time of the request, and only within the ring-fence scopes and sensitivity levels the check returns (the union when elevations overlap). The hub MUST ask the check on each such request, and MUST refuse every other request for business records as "not allowed", returning no hub data. Membership of the support group or of any hub group MUST NOT on its own give a support administrator any business record. If the check cannot answer, the request MUST be refused. (src: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05, NFR-RF-03, NFR-SEC-A03 @ Non-Functional Specification v1.5; IT-36 @ Integration Simulation Specification v1.5; F-008 FR-001, D-Q1; constitution 1.2.0 P7; G2 feedback 2, Blocking 2 option (a))
- **FR-027**: When the privileged access mock records that a support administrator is added to or removed from the support group (F-008 FR-006), the same change MUST be applied to the identity mock in simulated mode, logged in its request log and undone on reset, so the identity mock shows the membership the elevation gives (SIM 5.3 "Real effect"). This exchange is class `security`, as F-008's touchpoint table classes it, and passes only between the two mocks; CON-01 does not read support-group membership (Q7) (assumed - pending review). Applying the change MUST NOT decide hub access: when the privileged access mock's "removal fails" mode leaves the membership in place, hub access still ends as FR-028 says. (src: SIM 5.3 behaviour, real effect and fault modes, SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5; F-008 FR-006, FR-030, Integration touchpoints (support group membership, `security`); SYS-001 data classes @ integration-catalogue.yaml v2.7.0; G2 feedback 2, Blocking 2; Q7, assumed - pending review)
- **FR-028**: Elevation access is exempt from the hour (FR-007). It MUST start when F-008's check first answers yes (the approval time) and MUST end at the elevation's approved end or early end, as the check answers: a request at or after that moment MUST be refused, never served for any part of the following hour, whatever the support-group membership in the directory or the identity mock. (src: FS-ACC-10 ("time-limited") @ Functional Specification v1.5; NFR-SEC-A05 @ Non-Functional Specification v1.5; IT-24 ("Access appears on approval and ends on time"), IT-74 ("Hub access still ends on time") @ Integration Simulation Specification v1.5; F-008 FR-001; constitution 1.2.0 P7; G2 feedback 2, Blocking 2)
- **FR-029**: F-009 MUST prove IT-24, IT-36 and IT-74 end to end in simulated mode, each with these outcomes:
  - **IT-24** (Support elevation; privileged access mock, identity mock, hub, security monitoring mock): access appears on approval and ends on time (FR-026, FR-028), and both the start and the end reach the security monitoring mock as F-008 sends them (F-008 FR-007).
  - **IT-36** (Administrator reads restricted record): without an active elevation the read is refused (FR-026); with an active elevation that opens the Ministerial – restricted level, the read is returned, its `record.read` event carries `adminRole=support_admin` in its detail, and the monitoring mock raises one "Administrator reading a restricted record" alert (F-008 FR-013). Which component supplies `adminRole=support_admin` from the check's answer is plan item PI-03.
  - **IT-74** (Privileged access removal fails): with the privileged access mock in its "removal fails" mode, hub access still ends at the approved end (FR-028).

  F-008's monitoring rules, event types and elevation lifecycle are used unchanged. The privileged access tool (SYS-012) has no sandbox in the catalogue, so these three are proved in simulated mode only in this build; evidence that the real services enforce them comes from the client's Test environment, not from the mocks (NFR-INT-11). (src: IT-24, IT-36, IT-74, SIM 5.3 @ Integration Simulation Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; NFR-RF-03, NFR-SEC-A05 @ Non-Functional Specification v1.5; F-008 D-Q1, FR-006, FR-007, FR-010, FR-013, FR-030 and Scope coverage rows IT-24, IT-36, IT-74; G2 feedback 2, Blocking 2)

### Non-Functional Requirements

- **NFR-001**: Every access change MUST take effect within one hour of the change in the directory (FR-007). Elevation access is exempt: it ends at the elevation's approved or early end, with no delay (FR-028). (src: FS-ACC-09, FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A04 @ Non-Functional Specification v1.5; G2 feedback 2, Blocking 2)
- **NFR-002**: Messages shown to a user whose access changed MUST meet WCAG 2.1 level AA and be in plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-09 @ Non-Functional Specification v1.5)
- **NFR-003**: All test data in this feature MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real services enforce the change. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Access change**: A change in the directory to a hub user's account state or to their membership of a group that grants a role, scope or sensitivity clearance; kinds: joiner, mover, leaver (removed or disabled), acting role start and end, clearance gain and loss. **Source**: FS-ACC-09 @ Functional Specification v1.5; SYN 8 content type 24 @ Synthetic Data Specification v1.3.
- **Change record**: A pack item for one access change: the user, the kind, the groups or account state before and after, and the date as an offset from T. **Source**: SYN 8 content type 24, SYN-TIM-01 @ Synthetic Data Specification v1.3.
- **Answer-key entry for a change**: The access expected before the change and once the hour has passed, the backends seeded, and the expected result of each test. Test-only. **Source**: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3.
- **Permission-change event**: The security log entry for an access change the hub observes (FR-011). **Source**: NFR-SEC-L01 @ Non-Functional Specification v1.5.
- **Late pick-up event**: The one `flow.failed` security event the hub sends when an outage of its pick-up of directory changes has lasted the set time (FR-025); F-008's existing "Flow failure" rule turns it into the alert. **Source**: NFR-SEC-L03 @ Non-Functional Specification v1.5; F-008 FR-013; Q2 (decided A); G2 feedback 2, Blocking 1.
- **Hub user, hub group, group membership, token**: As in the F-004 spec, Key Entities.
- **Elevation, support group, active-elevation check**: As in the F-008 spec (Key Entities, FR-001, FR-006). F-009 uses the check's answer to admit or refuse; it creates and changes no elevation.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of leaver changes in the pack (both kinds), every request made once one hour of simulated time has passed is refused and 0 hub records are returned, including requests that carry a token issued before the change. (src: FR-002, FR-003; FS-ACC-09, NFR-SEC-A04)
- **SC-002**: For 100% of joiner changes in the pack (FR-019 items 2 and 9), the person's requests are refused before the change (as "not allowed" from the active account with no hub group; at sign-in, with no token, while the account is disabled) and they can open the hub once one hour has passed, with exactly the roles, scopes and clearances the answer key records. (src: FR-004; IT-02)
- **SC-003**: For 100% of mover changes in the pack (both directions), once one hour has passed 0 records of the old scope and 0 documents of those records are returned to the mover in lists, search or by direct link, and the new scope's records and documents match the answer key. (src: FR-005; IT-03, FS-ACC-03, FS-ACC-07)
- **SC-004**: For 100% of role, acting-role and clearance changes in the pack, the actions allowed and the records returned once one hour has passed match the answer key, and 0 records above the user's remaining clearance are returned by any route. (src: FR-006; FS-ACC-04)
- **SC-005**: For 100% of changes, 0 hub actions by any person are needed for the change to take effect. (src: FR-001; FS-ACC-09)
- **SC-006**: For 100% of records whose responsible person is a leaver or mover in the pack, the record, its links and history are present and unchanged after the change, and every other user who could see it before still can. (src: FR-009; IT-04, NFR-DAT-09)
- **SC-007**: 100% of access changes the hub observes produce exactly one permission-change event that reaches the security monitoring mock, and 0 events hold a name, email address or token. (src: FR-011; NFR-SEC-L01, NFR-SEC-L02)
- **SC-008**: 100% of the change kinds in FR-019 are present in the pack, each with an answer-key entry, and two pack builds from the same configuration are identical. (src: FR-019, FR-021, FR-022)
- **SC-009**: In a scenario run that plays every change kind in FR-019 in the local landscape, 100% of actual results equal the expected results in the run report. (src: FR-017, FR-018; SIM-RT-07, SIM-DAT-10; Q4 (decided A))
- **SC-010**: With the identity mock down, throttled (HTTP 429) beyond the retry limit, or sending bad data, or with the hub's pick-up stopped, for more than one hour of simulated time, 0 requests return hub data on membership not confirmed within the last hour. (The slow and duplicate modes still confirm membership; their FR-010 outcome is tested by Story 5 scenario 9 and SC-012.) (src: FR-010; SIM-MCK-05; Q2 (decided A); independent review pass 2, worth fixing)
- **SC-011**: With the hub's pick-up getting no successful read, exactly one `flow.failed` event from the pick-up reaches the security monitoring mock at 30 minutes of simulated time, and the mock raises exactly one "Flow failure" alert from it, both before the first user is refused under FR-010; the event's detail uses only F-008's fixed keys and holds no name, email address or token; 0 further events or alerts arrive for the same outage; a new outage after a successful read gives exactly one new event and alert. Where the pick-up runs as an F-012 job, at most 1 F-012 support alert is raised per outage. (src: FR-025; NFR-SEC-L03; F-008 FR-013; F-012 FR-005; Q6) (assumed - pending review)
- **SC-012**: For 100% of CON-01 reads this feature adds, the contract tests and the five fault tests pass in simulated mode. (src: FR-015; SIM-CON-08, IT-115)
- **SC-013**: For 100% of the elevation scenarios of FR-019 item 10, played in simulated time: 0 business records are returned to a UST support administrator without an active elevation; 0 records outside the scopes and levels F-008's check returns are returned during one; 0 records are returned at or after the approved end, including with the privileged access mock in "removal fails" mode; the identity mock's support-group membership matches the answer key; and IT-24, IT-36 and IT-74 each pass, with exactly one "Administrator reading a restricted record" alert per restricted read under elevation. (src: FR-026 to FR-029; FS-ACC-10, NFR-SEC-A05, NFR-RF-03; IT-24, IT-36, IT-74)

## Assumptions

- **A-01 — F-006 dependency**: The mapping of hub groups to roles, scopes and sensitivity clearances, and the refusal of requests a user's role, scope or clearance does not allow, are supplied by F-006. This feature makes that access follow changes in the directory; it builds no second access model. F-006's design is approved through its tasks gate and is being built. F-009 is held at this spec gate until F-006 merges, so F-009's plan is written against the merged access model; before G2 is approved, this assumption (in particular that scope and clearance are granted through directory groups, which FR-001 relies on) is checked against F-006's approved spec. (src: `features.yml` F-006 and F-009 entries; FS-ACC-01 to FS-ACC-05 @ Functional Specification v1.5; G2 feedback 1)
- **A-02 — Existing parts reused (Observed)**: CON-01, the identity mock and its seed (F-004), the scenario engine's `identity.change` step (F-043), and the security event route (F-008) exist in this checkout. The identity mock lists the change operation as left out (`mocks/identity/status-route.ts`), and the scenario engine's catalogue sends `identity.change` to SYS-001 in the local profile (`mocks/scenario-engine/event-catalogue.ts`). The identity seed configuration holds one group per persona and no scope or clearance groups (`data/synthetic/config/directory.json`), and two accounts for the UST support administrator persona. F-008's active-elevation check exists (`packages/security-domain/src/elevation/active-check.ts`; it reads only the hub's own elevation record and the hub's clock), and the scenario engine has a `pam.request` step sent to SYS-012 in the local profile. (src: files read in this session)
- **A-03 — Scope names**: The two scopes used in the change records are Network and Retail-facing, the two in SYN 9.3; their group names come from F-006. (src: SYN 9.3, SYN 5.3 @ Synthetic Data Specification v1.3)
- **A-04 — Disabled account refusal**: A request carrying a token issued before the account was disabled is refused as "not signed in", the outcome F-004 FR-035 gives a disabled account; the plan confirms the outcome category. (src: F-004 FR-035)
- **A-05 — Support-group membership is not read by CON-01** (Q7) (assumed - pending review): SYS-001 is approved for `general-personal` only (integration-catalogue.yaml v2.7.0), while support-group membership is `security` (F-008). Because FR-026 decides a support administrator's access from F-008's check, CON-01 does not need that membership; it passes only from the privileged access mock to the identity mock (FR-027). If a person picks another option, the catalogue owner changes SYS-001's data classes first. (src: SYS-001 @ integration-catalogue.yaml v2.7.0; F-008 Integration touchpoints; `clarifications-pending.md` Q7)

## Dependencies

| Feature | What F-009 needs from it | State |
|---|---|---|
| F-004 Sign-in with Entra | Hub groups, account kinds, CON-01, identity mock and seed | Merged |
| F-006 | Group-to-role, scope and clearance mapping; refusals (A-01) | Approved through tasks; being built. F-009 is held at the spec gate until it merges |
| F-007 Document store connector | Documents and their scope, for the documents half of IT-03 (FR-005) | Merges before F-009's plan starts (Q5, decided B) |
| F-008 Audit, labels, security monitoring and privileged access | Security event route through CON-13, with its ten event types and fixed detail keys (FR-011, FR-025); its existing "Flow failure" and "Administrator reading a restricted record" rules, used unchanged (FR-025, FR-029); the active-elevation check (FR-026, FR-028); the privileged access mock's support-group change and "removal fails" mode (FR-027, FR-029) | Merged |
| F-012 Background service and scheduled work | Only if the plan runs the pick-up as an F-012 job: its support alert (FR-025) | Merged |
| F-043 Scenario engine | `identity.change` and `pam.request` steps (FR-017, FR-019 items 9 and 10) | Merged |

The coordinator updates F-009's `depends_on` in `features.yml` to [F-004, F-006, F-007, F-008]; this feature does not edit it. F-012 is not added: FR-025 needs it only if the plan chooses to run the pick-up as an F-012 job, and then the plan raises it. (src: G2 feedback 1, Q5; G2 feedback 2, Blocking 2; F-008 D-Q1)

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-012, FR-018 (simulated in this build; sandbox run by a person; no live) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-023: change records are generated by script with no agent-written prose; WVR-002 not extended |
| 5 — Names screened against a test list only | FR-024: change records use only people already in the cast, so they add no new name to screen |
| 6 — Pilot in a UST Azure environment in Australia; environment is a profile | FR-001, FR-007, FR-012 (hub groups and settings in the environment profile; permission approved for the UST environment) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-ACC-09 | Functional Specification v1.5 | Covered | FR-001 to FR-007; Stories 1 to 4; SC-001 to SC-005 | - |
| FS 2.1 (personas) | Functional Specification v1.5 | Covered | Actors and access; Edge case "administrator is a leaver" (every persona follows the same rule) | - |
| FS 2.2 (one Entra ID group per role; several per user) | Functional Specification v1.5 | Covered | FR-001, FR-006; Story 4 scenarios 1 and 2 | Which group grants which role: F-006 |
| FS section 4 (same rule on every surface) | Functional Specification v1.5 | Covered in part | FR-005; Story 3 scenario 2 | Each later surface feature adds the mover case to the ring-fencing test pack (DC-05) |
| FS-ACC-01, FS-ACC-02 | Functional Specification v1.5 | Covered in part | FR-006; Story 4 scenario 1 | Access by role and by action themselves: F-006 |
| FS-ACC-03 | Functional Specification v1.5 | Covered in part | FR-005; Story 3 scenarios 1 and 3; SC-003 | Access by scope itself: F-006 |
| FS-ACC-04 | Functional Specification v1.5 | Covered in part | FR-006; Story 4 scenario 3; SC-004 | Access by sensitivity itself: F-006 |
| FS-ACC-07 | Functional Specification v1.5 | Covered in part | FR-005, FR-020; Story 3 scenario 5; SC-003 (a mover's documents follow the new scope) | Folder permissions and label moves themselves: F-007 (a dependency, Q5 decided B) |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-009; Story 3 scenario 4 (responsible person unchanged) | - |
| FS-DQ-03 | Functional Specification v1.5 | Out of scope | Edge case "government person" | Stale flags for a person marked Moved or Left: F-031 (Q3 decided A; P-01) |
| NFR-SEC-A04 | Non-Functional Specification v1.5 | Covered | FR-001 to FR-003; Story 1; SC-001 | - |
| NFR-SEC-A03 | Non-Functional Specification v1.5 | Covered in part | FR-004; Story 2 scenario 2; SC-002 (exactly what the groups grant) | Role design and separation of duties: F-006 |
| NFR-SEC-A11 | Non-Functional Specification v1.5 | Covered | FR-012; Story 5 scenario 8 (service identity, least permission) | - |
| NFR-SEC-A08 | Non-Functional Specification v1.5 | Out of scope | - | Recertification is a client process; noted for F-036 (F-004 Q6) |
| NFR-SEC-A13 | Non-Functional Specification v1.5 | Covered in part | Governance flag "licence" | Which licensed identity features are used is open with the client (FS O22) |
| NFR-SEC-L01, NFR-SEC-L02 | Non-Functional Specification v1.5 | Covered | FR-011; Story 4 scenario 5; SC-007 | - |
| NFR-SEC-L03 | Non-Functional Specification v1.5 | Covered in part | FR-025, FR-029; Story 4 scenarios 6 and 7; Story 6 scenario 5; SC-011, SC-013 (a late or failing pick-up sends one `flow.failed` event that F-008's existing "Flow failure" rule turns into an alert; the restricted-read alert under elevation, end to end; Q2 decided A; G2 feedback 2) | The monitoring rules themselves and the other alerts NFR-SEC-L03 lists: F-008 |
| NFR-AVL-11 | Non-Functional Specification v1.5 | Covered | FR-010 (retry, lose no change), FR-025 (failures alert); Story 4 scenarios 4 and 6; SC-010, SC-011 | - |
| NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-024, NFR-003 | - |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Covered in part | FR-009, FR-020; Story 3 scenario 4; SC-006 ("records stay") | "Reassigned": not in this feature; F-031 proposed (Q3 decided A; P-01) |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered in part | FR-005; Story 3 scenarios 1 and 2 | Other surfaces: their own features |
| NFR-RF-03 | Non-Functional Specification v1.5 | Covered in part: UST support administrators | FR-026 to FR-029; Story 6 scenarios 1, 2, 5 and 7; SC-013 (no standing access; IT-36 end to end); Edge case "administrator is a leaver" | Hub administrator access rules: F-006. Shared-service administrators: F-008 open item OI-2 |
| FS-ACC-10 | Functional Specification v1.5 | Covered in part: the hub-access effect of an elevation | FR-026 to FR-029; Story 6; SC-013 | The elevation lifecycle, approval rules, elevation record and access report: F-008 (D-Q1); the report page: F-034 |
| NFR-SEC-A05 | Non-Functional Specification v1.5 | Covered in part: UST support access is time-limited in the hub | FR-026, FR-028; Story 6 scenarios 3 and 4; SC-013 | Request, approval, logging and the monthly elevation-log review: F-008 and the client |
| SIM 5.3 (privileged access mock) | Integration Simulation Specification v1.5 | Covered in part: "Real effect" in simulated mode and the "removal fails" fault | FR-027, FR-029; Story 6 scenarios 4 and 6 | The mock itself, its interface and its other fault mode: F-008 |
| IT-24 | Integration Simulation Specification v1.5 | Covered | FR-026, FR-028, FR-029; Story 6 scenarios 2, 3 and 6; SC-013 (access appears on approval and ends on time; both logged by F-008) | Simulated only: SYS-012 has no sandbox; real-service evidence in the client's Test environment |
| IT-36 | Integration Simulation Specification v1.5 | Covered | FR-026, FR-029; Story 6 scenarios 1 and 5; SC-013 (refused without elevation; alert raised with elevation) | The alert rule itself: F-008 FR-013 |
| IT-74 | Integration Simulation Specification v1.5 | Covered | FR-027, FR-028, FR-029; Story 6 scenarios 4 and 7; SC-013 (hub access still ends on time when removal fails) | Simulated only, as IT-24 |
| NFR-ARC-10 | Non-Functional Specification v1.5 | Covered | FR-007, FR-025 (pick-up timing and alert delay are settings; the one-hour cap itself comes from FS-ACC-09) | - |
| NFR-INT-03 | Non-Functional Specification v1.5 | Covered | FR-010 (retry, lose no change, report each failure), FR-025; Story 4 scenarios 4 and 6; SC-010 | - |
| NFR-INT-06 | Non-Functional Specification v1.5 | Covered | FR-012 (no direct directory read from the web app) | - |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | FR-014, FR-018, NFR-003 | - |
| NFR-UX-01, NFR-UX-09 | Non-Functional Specification v1.5 | Covered | FR-008, NFR-002; Story 1 scenario 4 | - |
| CON-01 (SIM 3.2 row: "picks up joiner, mover and leaver changes"; "Directory changes are picked up on a schedule") | Integration Simulation Specification v1.5 | Covered | FR-012, FR-013; Story 5 scenarios 3 and 8 | - |
| SIM 5.16 (identity mock: "applies a joiner, mover or leaver change on request") | Integration Simulation Specification v1.5 | Covered | FR-014, FR-016; Story 5 scenarios 1 and 6 | - |
| SIM-RT-01, SIM 7.2 (`identity.change`, `pam.request`) | Integration Simulation Specification v1.5 | Covered | FR-017; Story 5 scenario 2; FR-019 item 10 and Story 6 (elevations played through `pam.request`) | - |
| SIM-RT-03, SIM-RT-04, SIM-RT-08 | Integration Simulation Specification v1.5 | Covered | FR-013; Story 5 scenario 3; FR-019 item 9 and Story 2 scenario 5 (the account-enable step is played at run time through the scenario engine, F-043) | - |
| SIM-RT-06, SIM-RT-07 | Integration Simulation Specification v1.5 | Covered | FR-017; SC-009 | - |
| SIM-MCK-04, SIM-MCK-06, SIM-MCK-15 | Integration Simulation Specification v1.5 | Covered | FR-014, FR-027; Story 5 scenario 1; Story 6 scenario 6 | - |
| SIM-MCK-05 | Integration Simulation Specification v1.5 | Covered | FR-010 (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate); Story 4 scenario 4; Story 5 scenario 9; SC-010; Edge case "duplicate or malformed" | - |
| SIM-MCK-07, SIM-M365-05, SIM section 13 | Integration Simulation Specification v1.5 | Covered | FR-016; Story 5 scenario 6 | - |
| SIM-M365-01, SIM-M365-03 | Integration Simulation Specification v1.5 | Covered | FR-015; Story 5 scenario 9 | SIM-M365-03 applies only if the plan adds change notifications to the schedule |
| SIM-M365-04 | Integration Simulation Specification v1.5 | Covered | FR-014; Story 5 scenario 7 | - |
| SIM-CON-04, SIM-CON-05 | Integration Simulation Specification v1.5 | Covered | FR-010; Story 4 scenario 4; SC-010 | - |
| SIM-CON-08 | Integration Simulation Specification v1.5 | Covered | FR-015 (contract tests and the five fault tests for any new CON-01 read); Story 5 scenario 9; SC-012 | Data class filter and request identifier tests for CON-01's existing operations: F-004 FR-019 |
| IT-115 | Integration Simulation Specification v1.5 | Covered | FR-015, FR-018; Story 5 scenario 9 (same contract-test result in both modes) | Sandbox run by a person |
| SIM-DAT-01 to SIM-DAT-03 | Integration Simulation Specification v1.5 | Covered | FR-024 | - |
| SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-018; SC-009 | Sandbox side run by a person; collected by F-036 |
| IT-02 | Integration Simulation Specification v1.5 | Covered | FR-004, FR-019 items 2 and 9; Story 2 scenarios 1, 2 and 5; SC-002. The joiner starts from F-004's `no_hub_group` kind; the account-enable step is covered by playing the change at run time through the scenario engine (F-043) | Sandbox run by a person |
| IT-03 | Integration Simulation Specification v1.5 | Covered | FR-005, FR-020; Story 3 scenarios 1 to 3 and 5; SC-003 (records and documents; Q5 decided B) | Sandbox run by a person |
| IT-04 | Integration Simulation Specification v1.5 | Covered | FR-002, FR-003, FR-009; Stories 1 and 3; SC-001, SC-006 | Sandbox run by a person |
| IT-60 | Integration Simulation Specification v1.5 | Out of scope | - | Handover brief on a leaver (FS-R2-18, Release 2): not in this build |
| SYN 8 content type 24 | Synthetic Data Specification v1.3 | Covered | FR-019; Story 5 scenario 4; SC-008 | Users, groups and memberships at T: F-004 (already built) |
| SYN 5.3 (major projects lead, new starter, retail-facing engagers) | Synthetic Data Specification v1.3 | Covered | FR-019 item 1; Story 1 scenario 5; Story 2 scenario 4 | - |
| SYN 6.3 C7 | Synthetic Data Specification v1.3 | Covered in part | FR-019, FR-020; Story 1 scenario 5 | Handover and knowledge capture: F-033 and Release 2 |
| SYN 6.3 C8 | Synthetic Data Specification v1.3 | Out of scope | Edge case "government person" | Government role change in the directory mock: F-044 |
| SYN 9.3 (scopes) | Synthetic Data Specification v1.3 | Covered | FR-019 item 3; A-03 | - |
| SYN-PRN-02, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-019, FR-022 | - |
| SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-019, FR-022 | - |
| SYN-SEED-01 to SYN-SEED-05 | Synthetic Data Specification v1.3 | Covered | FR-019, FR-022, FR-023 | - |
| SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 | Synthetic Data Specification v1.3 | Covered | FR-021; Story 5 scenario 5 | - |
| SYN-CHK-15, SYN-CHK-16 | Synthetic Data Specification v1.3 | Covered | FR-022 | - |
| SYN-GEN-06 | Synthetic Data Specification v1.3 | Covered | FR-023 (regeneration only) | - |
| SYN-SAF-01, SYN-SAF-09, SYN-SAF-10 | Synthetic Data Specification v1.3 | Covered | FR-024 | - |

Standards, registers and decisions cited (not baseline requirements):

| ID | Where it is applied |
|---|---|
| SYS-001, SYS-004, SYS-006, SYS-011, SYS-012 @ integration-catalogue.yaml v2.7.0 | FR-005, FR-011, FR-012, FR-020, FR-021, FR-025, FR-027, FR-029; A-05; Integration touchpoints |
| F-008 D-Q1, FR-001, FR-006, FR-007, FR-010, FR-013, FR-030 (merged, approved spec) | FR-011, FR-025, FR-026 to FR-029; Story 6 |
| F-012 FR-005, D-CLS, D-Q6 (merged spec) | FR-025; Story 4 scenario 7 |
| `Directory.Read.All` @ Graph permission register v2.7.0 | FR-012 (already approved for the UST environment); register update for a person (P-04) |
| Constitution 1.2.0 P7 (access rules fail closed) | FR-010, Story 4 scenario 4 |
| F-008 security event fixed detail keys (`packages/security-domain/src/events/security-event.ts`) | FR-011 note for the plan |
| DC-01, DC-05, DC-06, DC-09, Handling by class @ Data Classification and Privacy Standard v2.4.0 | FR-011, FR-022; Story 3 scenario 2; Story 4 scenario 5; Data and classification; governance flag "profiles" |
| FS open items O3, O22 @ Functional Specification v1.5 | Governance flag "licence" (O22); real ring-fencing rules stay with the client (O3, SIM section 13) |
| REG-001, REG-002, REG-003, REG-005 @ domain-overlay-applicability.md v2.4.0 | Governance flag "regulatory obligation" |
| WVR-002 @ governance/decisions | FR-023 |
| Baseline manifest decisions 1 to 6 | Baseline decisions applied |
| F-004 FR-003, FR-008, FR-011, FR-012, FR-020, FR-033 to FR-036; F-043 FR-008 | Reused behaviour, cited where used |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub user (any FS 2.1 persona) | Joins, moves or leaves; their access follows. **Source**: FS 2.1, FS-ACC-09 @ Functional Specification v1.5 | Whatever their groups grant at the time; nothing more |
| Client identity team (outside the hub) | Makes the change in the directory: adds, removes, enables, disables. **Source**: NFR-SEC-A04 @ Non-Functional Specification v1.5 | None in the hub |
| Hub service (CON-01) | Reads users, groups and memberships as the service, read-only. **Source**: SIM 3.2 @ Integration Simulation Specification v1.5 | The approved read-only directory permission (FR-012) |
| UST support administrator | Reaches business records only during an approved elevation, within the scopes and levels it opens; refused otherwise. **Source**: FS 2.1, FS-ACC-10 @ Functional Specification v1.5; NFR-RF-03 @ Non-Functional Specification v1.5; F-008 FR-001 | None by default; during an active elevation, exactly what F-008's check returns (FR-026) |
| Client approver (simulated; acts in the privileged access mock, F-008) | Approves an elevation in a scenario played for this feature. **Source**: F-008 FR-003, D-Q7 | None in the hub |
| Compliance reviewer | Reads permission-change events. **Source**: FS 2.2 @ Functional Specification v1.5; NFR-SEC-L01 @ Non-Functional Specification v1.5 | Audit and access reports (F-006, F-008) |
| Tester and scenario engine | Play changes into the identity mock and check results. **Source**: SIM-RT-01 @ Integration Simulation Specification v1.5 | Synthetic data only; the mock's change operation needs a key or token |
| Synthetic-data maintainer | Rebuilds the change records and answer-key entries. **Source**: SYN-SEED-01, SYN-KEY-06 @ Synthetic Data Specification v1.3 | Synthetic records only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Group membership and account state of a hub user | general-personal | Existing (F-004) | Yes; invented people only |
| Change record: user, kind, before and after, date offset | general-personal | New (pack content) | Yes; invented people only |
| Permission-change event | security | New | Directory object identifier only; no name, email or token |
| Answer-key entry for a change | general; test-only | New | References invented users |
| Hub records of FR-020 | As already classified by F-005 (scope and sensitivity on each) | Existing, or new pack content | Yes for people records; invented |
| Documents of FR-020 | As their parent record (FS-ACC-07, F-007) | Existing (F-007 seed), or new pack content | Invented content only |
| Late pick-up event (`flow.failed`, FR-025) | security | New use of an existing F-008 event type | No person named; no name, email or token |
| F-012 support alert for the same outage (only if the pick-up is an F-012 job) | general (F-012 D-CLS) | Existing (F-012) | No |
| Support-group membership of a UST support administrator (FR-027) | security (F-008 touchpoint table; G2 feedback 2) | Existing in the privileged access mock (F-008); new in the identity mock | Directory identifier only |
| Elevation scenarios and their answer-key entries (FR-019 item 10, FR-021) | general; test-only | New | References invented users |

Every pack item carries scope and sensitivity from creation (DC-01). This feature holds only work-related information (DC-06): account state, group membership and elevation state. (src: Data Classification and Privacy Standard v2.4.0; SYS-001 approved for `general-personal`, SYS-011 and SYS-012 for `security` @ integration-catalogue.yaml v2.7.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-001 Microsoft Entra ID | CON-01 | Directory to hub, read-only, as the service | Users, account state, groups, memberships and their changes, except support-group membership (Q7, A-05) | general-personal | Catalogue release F; simulated only in this build (decision 2) |
| SYS-012 privileged access mock (SIM 5.3) to SYS-001 identity mock | None (mock to mock, simulated mode only) | Privileged access mock to identity mock | Support-group membership added on approval and removed at the end (FR-027) | security | Never live; simulated only (SYS-012 has no sandbox) |
| SYS-012 Privileged access tool | CON-14 (built by F-008) | Used through F-008's active-elevation check only; F-009 makes no CON-14 call of its own | Whether an elevation is active now, with its scopes and levels (from the hub's own elevation record) | security | Catalogue release F; simulated only in this build |
| SYS-001 identity mock (SIM 5.16) | None (mock control, used by tests and the scenario engine) | Tester or engine to mock | A joiner, mover or leaver change for a seeded user | general-personal | Never live; never deployed to a client |
| SYS-004 SharePoint Online | CON-05 (built by F-007) | Hub to document store, as the signed-in user | Document reads that must reflect a mover's current scope (FR-005) | As each document | Catalogue release F; simulated only in this build |
| SYS-006 Dataverse | CON-08 | Hub to record store, as the signed-in user | Record reads that must reflect the user's current access | As each record | Catalogue release F; simulated only in this build |
| SYS-011 Security monitoring tool | CON-13 | Hub to tool, through F-008's security event route | Permission-change events; the late pick-up `flow.failed` event (FR-025), which F-008's "Flow failure" rule turns into an alert; `record.read` events of restricted reads under elevation (FR-029) | security | Catalogue release F; simulated only in this build |

**Source**: integration-catalogue.yaml v2.7.0; SIM 3.2, SIM 5.16 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-A04 | The requirement this feature delivers, with its one-hour leaver test |
| NFR-SEC-A03, NFR-SEC-A11 | Least privilege after a change; a service identity with the least permission (read-only) for the directory |
| NFR-SEC-L01, NFR-SEC-L02 | Permission changes are security-log events sent to monitoring |
| NFR-SEC-L03, NFR-AVL-11 | A late or failing pick-up sends one `flow.failed` event that F-008's rule turns into an alert before users are refused (Q2; feedback 2) |
| NFR-SEC-A05 | UST support access is just-in-time and ends at the approved end (FR-026, FR-028) |
| NFR-SEC-D07 | Synthetic test data |
| NFR-DAT-09 | A leaver's records stay |
| NFR-RF-01, NFR-RF-03 | A mover's ring fence; UST support administrators have no standing access (FR-026, IT-36) |
| NFR-ARC-10 | Pick-up timing is a setting |
| NFR-INT-03, NFR-INT-06, NFR-INT-09, NFR-INT-10, NFR-INT-11 | Fail safe on directory faults; no direct read; mock with no tenant; mock credentials; evidence from real services |
| NFR-UX-01, NFR-UX-09 | Accessible, plain-English refusal message |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | No new surface is added, but this feature changes who sees records and documents on every existing surface when a person moves or loses clearance, and when a UST support administrator's elevation starts and ends (FR-026). Ring-fencing and residency assessment (D14) before G3. (src: FR-005, FR-006) |
| Scores, ranks, profiles or records opinion about a person | No | Account state and group membership only; no score, ranking or opinion. (src: DC-06, DC-09 @ Data Classification and Privacy Standard v2.4.0) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-001/CON-01 (change pick-up), SYS-004/CON-05 (documents, through F-007), SYS-006/CON-08, SYS-011/CON-13, SYS-012 (through F-008's check and its mock only). The CON-01 connector specification and the identity mock specification (D11) are updated for the change pick-up, the change operation and the support-group change before code is built. (src: integration-catalogue.yaml v2.7.0) |
| Needs live use of a system the catalogue marks `not_approved` | No | All five are `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | FR-012 |
| Sends anything to a person or system outside the organisation | No | Events go to the organisation's own monitoring tool (its mock here) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock, and no pack content is AI-written (FR-023). The coding agent writes the generator and its configuration, which decide which seeded accounts change. Assessment: a short E09 check before G3 that the change records add no agent-written prose and reuse only cast content F-003 and F-004 already assessed. (src: baseline manifest decision 4; WVR-002) |
| Adds a licence, service or usage charge | Yes | No new charge is asserted. The cost model (D13) states whether any licensed identity governance feature is relied on to drive joiner, mover and leaver changes (NFR-SEC-A13; FS O22 open with the client). |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence after a move), REG-002 (where directory data and events are processed; SYS-001 and SYS-011 residency are placeholders), REG-003 (data about staff), REG-005 (access-change logging; To confirm). The compliance owner decides applicability; this spec decides none. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-006 supplies the group-to-role, scope and clearance mapping and the refusals; F-009 is held at this gate until F-006 merges, and the plan is written against the merged access model | Product owner | G2 (after F-006 merges) |
| A-02 | Assumption (Observed) | Existing parts from F-004, F-043 and F-008 are reused; scope and clearance groups are not yet in the identity seed | Tech lead | G3 |
| A-03 | Assumption | The two scopes are Network and Retail-facing | Product owner | G2 |
| A-04 | Assumption | A disabled account's earlier token is refused as "not signed in" | Security lead | G3 |
| A-05 | Assumption (Q7, assumed - pending review) | CON-01 does not read support-group membership; it passes only between the two mocks, so SYS-001 stays `general-personal` | Product owner and security lead; catalogue owner if another option is picked | G2 |
| PI-01 | Plan item | The record reference, scope and sensitivity values of a `permission.change` event, which has no natural record (FR-011) | Architect | G3 |
| PI-02 | Plan item | The user, record reference, scope and sensitivity values of the late pick-up `flow.failed` event, and how the pick-up limits F-012 to one support alert per outage (FR-025) | Architect | G3 |
| PI-03 | Plan item | Which component supplies `adminRole=support_admin` to a `record.read` event from the active-elevation check's answer (FR-029, IT-36) | Architect | G3 |
| P-01 | Proposal | F-031 carries the reassignment half of NFR-DAT-09 and the Moved or Left marking of internal people (Q3). Also (Wave 1 review X11): on a leaver or mover event, list the person's open commitments, owned relationships and drafts for their manager to reassign, with no AI, showing only what the manager may open. The product owner adds it to F-031's backlog entry | Product owner | Before F-031's spec |
| P-02 | Withdrawn | Q5 was decided B: F-009 runs all of IT-03, documents included, and depends on F-007 | - | - |
| P-03 | Proposal (later, not this spec) | Access change receipt: when a mover's access changes, tell the person in the hub what they gained and lost; for F-032 notifications | Product owner | Before F-032's spec |
| P-04 | Proposal (human-owned file) | Graph permission register: add F-009 to the `Directory.Read.All` entry's `used_by`, and its requirement ids (FR-012, FR-015) to `requirement_ids`, for the same read-only purpose; no new scope | Register owner | Before G3 |
| Q1 to Q5 | Decided | See Clarifications (G2 feedback 1) | Product owner | Done |
| Feedback 2, Blocking 1 and 2 | Decided | Option (i): one `flow.failed` event, F-008 unchanged. Option (a): F-009 takes F-008's D-Q1 work. See Clarifications (G2 feedback 2) | Product owner | Done |
| Q6 | Assumed default | `flow.failed` event after 30 minutes without a successful pick-up; see `clarifications-pending.md` | Product owner and security lead | G2 |
| Q7 | Assumed default | CON-01 does not read support-group membership (A-05); see `clarifications-pending.md` | Product owner and security lead | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Joiner, mover, leaver, acting role, access change, change record | Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph |
| Hub user, hub group, seeded user, mock token | Defined in the F-004 spec; glossary owner adds them (F-004 P-04) |
| Role, scope, sensitivity | Defined in FS 2.2, FS-ACC-03, FS-ACC-04 |
| Elevation, support group, approved end, active-elevation check | Defined in the F-008 spec (Key Entities, FR-001, FR-006) |
| Outage (of the pick-up) | Defined in this spec's Terms paragraph |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-009 brief, 2026-12-03 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `governance/decisions/single-approver-waiver.yaml` | WVR-001 | `f1af54610859` |
| `features.yml` | Backlog draft | `dbf47f8cd457` |
| `specs/004-sign-in-with-entra/spec.md` | F-004 spec (merged) | `e47ecd0ebdc5` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 spec (merged) | `cd55dda472ea` |
| `data/synthetic/config/directory.json` | Identity seed configuration 1.1.0 (read in this session) | `88fbb4167d15` |
| `mocks/identity/status-route.ts` | Identity mock 1.0.0 (read in this session) | `43983de308de` |
| `mocks/scenario-engine/event-catalogue.ts` | F-043 (read in this session) | `0799493726f0` |
| `data/synthetic/simulation-cast.ts` | F-043 (read in this session) | `809b193f8f1d` |
| `data/synthetic/directory/directory-checks.ts` | F-004 directory checks (read in this session) | `1b29af6c34d2` |
| `packages/security-domain/src/events/security-event.ts` | F-008 (fixed detail keys and value rule, lines 38 to 40; read in this session) | `663f91de8fac` |
| `packages/security-domain/src/elevation/active-check.ts` | F-008 active-elevation check (read in this session) | `620bf543b8bb` |
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 spec (merged, approved) | `99176c4147c3` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 spec (merged) | `c5c7fc6d6cfa` |
| `specs/009-joiners-movers-and-leavers/review/spec-feedback-1.md` | G2 feedback 1, product owner, 2026-12-03 | `2c976ffcdf86` |
| `specs/009-joiners-movers-and-leavers/review/spec-feedback-2.md` | G2 feedback 2, product owner, 2026-12-03 | `906e5f8d1844` |
| `specs/009-joiners-movers-and-leavers/reviews/spec-review.md` | Independent review, pass 2 | `089e020d0eb4` |
| `prompts/apply-feedback.md` | Apply-feedback protocol | `47bed2215f50` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)

# Pending Clarifications: Audit, Labels, Security Monitoring and Privileged Access

**Status**: Ready for review. Q1 to Q10 were answered on 2026-12-01 in `review/spec-feedback-1.md`, and Q11 and OI-3 in `review/spec-feedback-2.md`, by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001. Each answer is recorded below and applied in `spec.md` (Clarifications, "Decisions at G2"). No question is open and no `[NEEDS CLARIFICATION]` marker remains. Four items, OI-1 to OI-4, are listed at the end for a person; OI-3 is decided and waits only for a person's catalogue edit. Each recommended default is the agent's **proposal**, not a decision.

## Q1. How an approved elevation becomes access in the hub, and who proves it end to end

**Question**: F-008 depends only on F-002. The identity mock that holds the support group is in F-004. The rules that turn group membership into access to records are in F-006 (access model) and F-009 (joiners, movers and leavers). Which feature makes approved support access appear and disappear in the hub? And which feature proves IT-24 (access appears on approval and ends on time), IT-36 (administrator refused without elevation) and IT-74 (access ends on time when removal fails) end to end?

**Why it matters**: FS-ACC-10 and NFR-RF-03 are only proved when a support administrator is actually refused without an elevation and actually admitted with one. If no feature owns that, the control is built but never shown working. **Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-RF-03, NFR-SEC-A05 @ Non-Functional Specification v1.5; SIM 5.3, IT-24, IT-36, IT-74 @ Integration Simulation Specification v1.5; features.yml F-004, F-006, F-008, F-009.

| Option | Answer | Implications |
|---|---|---|
| A | F-008 builds the whole elevation lifecycle, the hub's own record of each elevation, and the check "does this support administrator hold an active elevation now?" (which answers no after the end, even when removal fails). F-009 makes the support-group change in the identity mock and uses the check to admit or refuse; it proves IT-24, IT-36 and IT-74 end to end. A person adds F-008 to F-009's `depends_on`. | F-008 stays unblocked. Group-driven access stays in one feature (F-009). One roadmap edit by a person. |
| B | Add F-004 and F-006 to F-008's `depends_on`. F-008 then proves IT-24, IT-36 and IT-74 end to end itself. | The proof sits in this feature, but F-008 waits for F-004, F-005 and F-006. |
| C | F-008 proves only the request, approve and expire pattern against its own mocks. No feature is named for the hub-access effect. | Fastest, but FS-ACC-10 and NFR-RF-03 would have no end-to-end proof in the simulated suite. Not recommended. |

**Recommended default**: A.

**Answer**: A. Product owner, 2026-12-01 (spec feedback 1). Applied in FR-001, FR-006 and the Scope coverage table. A person adds F-008 to F-009's `depends_on`.

## Q2. How Microsoft 365 audit events reach the monitoring tool

**Question**: Does the hub forward the Microsoft 365 audit events it reads through CON-12 to the monitoring tool through CON-13? Or does the monitoring tool receive them straight from Microsoft 365, as the SIM section 3 diagram draws ("AUD --> SIEM")?

**Why it matters**: IT-23 expects all ten event types to arrive. `record.read` for non-restricted records comes from Microsoft 365 audit, not the hub log (NFR-SEC-L01). The feed method is still open (NFR open item N5, SIM Q6). **Source**: NFR-SEC-L01, NFR-SEC-L02 @ Non-Functional Specification v1.5; SIM section 3 diagram, SIM 5.2 "Receives", IT-23 @ Integration Simulation Specification v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | The hub forwards the audit events it reads to the monitoring tool through CON-13, in every mode. | One path, the same in every mode. IT-23 runs fully in the simulated suite. If the client's cyber security team later picks a direct platform feed under N5, that is a change request. |
| B | The monitoring tool receives Microsoft 365 audit directly, and the hub reads audit only for its own reports. In simulated mode the audit mock sends to the monitoring mock itself. | Matches the diagram, but the simulated path exists only between mocks, which SIM-MCK-09 calls a defect risk. The hub does nothing to prove it. |
| C | Both: the hub forwards, and a direct feed may also be set up at the client. | Possible duplicates in the client's tool; needs a rule to remove them. |

**Recommended default**: A.

**Answer**: A. Product owner, 2026-12-01 (spec feedback 1). Applied in FR-016 and US2-11. This answer covers Microsoft 365 audit events only; privileged access events are Q11.

## Q3. Where the alert's security-channel message goes before the Teams mock exists

**Question**: SIM 5.2 says each alert produces "an alert record and a Teams message to the simulated security channel". The Teams mock is built in F-032 (Wave 2), and F-008 does not depend on it. What should F-008 do with the message?

**Why it matters**: FR-014 must say what a tester can observe when an alert is raised. **Source**: SIM 5.2 output @ Integration Simulation Specification v1.5; features.yml F-032.

| Option | Answer | Implications |
|---|---|---|
| A | The monitoring mock holds the message it would send on the alert record and its status page. F-032 delivers it to the Teams mock once that exists; a person adds this to F-032's brief. | F-008 is testable now; the Teams delivery follows later. |
| B | F-008 depends on F-032. | Moves a Wave 1 feature behind a Wave 2 one. Not recommended. |
| C | Drop the Teams message from the mock. | Departs from SIM 5.2. Needs a baseline change. Not recommended. |

**Recommended default**: A.

**Answer**: A. Product owner, 2026-12-01 (spec feedback 1). Applied in FR-014 and US2-8. A person adds the delivery to F-032's brief.

## Q4. Where the access report appears on screen

**Question**: FS-ACC-10's acceptance is "Access report shows every elevation with approver and duration". F-008 makes the report available to the compliance reviewer (FR-008), but no feature in `features.yml` names a screen for audit or access reports. Which feature adds the screen?

**Why it matters**: Without a named feature, the compliance reviewer can get the report from the backend but has no page that shows it. **Source**: FS-ACC-10, FS section 2.2 (Compliance Reviewer: audit, access reports) @ Functional Specification v1.5; features.yml.

| Option | Answer | Implications |
|---|---|---|
| A | F-034 (Administration) adds the page that shows the access report; a person adds this to F-034's brief. | The report content is built once (F-008), and the page follows with the admin area. |
| B | F-008 adds the page. | F-008 would need the web app shell (F-010) and become a screen feature. |

**Recommended default**: A.

**Answer**: A. Product owner, 2026-12-01 (spec feedback 1). Applied in FR-008. A person adds the page to F-034's brief.

## Q5. Which feature carries retention, legal hold and disposal

**Question**: CON-12 lists and applies retention labels (FR-018, FR-019). But no feature in `features.yml` names the records design, legal hold or disposal (NFR-DAT-03 records design, NFR-DAT-04, NFR-DAT-05), or the sandbox-only scenario IT-25 (held items survive a disposal run). Which feature carries them?

**Why it matters**: REG-006 lists NFR-DAT-01 to NFR-DAT-05. If no feature owns hold and disposal, they are not built. **Source**: NFR-DAT-03 to NFR-DAT-05 @ Non-Functional Specification v1.5; IT-25 @ Integration Simulation Specification v1.5; REG-006 @ obligations-register.yaml v2.4.0.

| Option | Answer | Implications |
|---|---|---|
| A | Add a new feature for records retention, legal hold and disposal, with IT-25 prepared for a person to run in sandbox mode. | Clear owner; one roadmap addition. |
| B | Add them to F-024 (Documents and correspondence). | Fits documents, but not hub-record disposal. |
| C | Leave them unassigned until the client's records rules are supplied. | Risk that MVP requirements are missed. |

**Recommended default**: A.

**Answer**: A. Product owner, 2026-12-01 (spec feedback 1). Retention, legal hold and disposal go to a new feature, which the product owner adds at the next replanning; that feature is the carrier in the Scope coverage table (NFR-DAT-03 records design, NFR-DAT-04, NFR-DAT-05, IT-25).

## Q6. What an approved elevation opens

**Question**: A request names a role (SIM 5.3 interface: user, role, reason, minutes). Which records does an approved elevation open? Every ring-fence scope and every sensitivity level, including Ministerial – restricted, or only what the requested role allows?

**Why it matters**: FS-ACC-10 and NFR-RF-03 say there is no standing access. Neither says how far an elevation reaches once approved. IT-36 expects an administrator with an elevation to be able to read a restricted record, with an alert raised. The answer decides whether the role in a request is checked against a list, what the access report shows for each elevation, and what F-006 and F-009 must enforce. **Source**: FS-ACC-10, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-03, NFR-SEC-A05 @ Non-Functional Specification v1.5; SIM 5.3 interface, IT-36 @ Integration Simulation Specification v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | The role must be one of a list of support roles held as a setting. Each role names the scopes and sensitivity levels it opens. A request for a role not on the list is refused. The simulation uses placeholder roles, marked as placeholders. | Least access that does the job. Client specifics stay in settings. The access report can show what each elevation opened. The client supplies the real roles. |
| B | There is one support role. An approved elevation opens every scope and every sensitivity level. | Simplest. Every approval exposes every ring-fenced and Ministerial – restricted record. |
| C | The request names a scope as well as a role. The elevation opens only that scope, at every sensitivity level. | Narrower than B, but adds a field the SIM 5.3 interface does not have, so it needs a baseline change request (F14). |

**Recommended default**: A. It keeps support access to the least that does the job, keeps client specifics in settings (AGENTS.md), and needs no change to the SIM 5.3 interface.

**Owner to answer**: Security lead, with the product owner.

**Handling in this run**: Material (security; ring-fenced and restricted records). Not assumed.

**Answer**: A. Product owner (as security lead), 2026-12-01 (spec feedback 1). Support roles are a list held as a setting; each names the scopes and sensitivity levels it opens; a role not on the list is refused. Applied in FR-002, US1-2, US1-11 and US1-12. Marker removed.

## Q7. Who counts as a client approver

**Question**: FR-003 lets only a client approver approve or refuse a request. What makes a person an approver, for the mock and for the hub?

**Why it matters**: The rule that a UST support administrator can never approve (FS-ACC-10: approved by the client) can only be tested if approver eligibility is defined. P-01 proposes which personas play the approver in simulation. It does not give the rule that makes someone eligible. **Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05 @ Non-Functional Specification v1.5; SIM 5.3 behaviour, SIM 6.2 (Approver, 2) @ Integration Simulation Specification v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | Membership of an approver group named in a setting. A member of the UST support group can never approve, even if they are also in the approver group; the attempt is refused and logged. | Testable. The client names the group. Separation of duties is checked on every approval. |
| B | Any account that is not a UST support administrator. | Every client user, including engagers and data stewards, could approve support access. |
| C | Only the two Approver personas from SIM 6.2, fixed in the mock. | Works in simulation only. Nothing carries over to the client's tool. Those personas hold the SRIH Approver role, which approves positions and messages in review (FS section 2.2); no source gives that role authority over privileged access, so this option reuses the role for a purpose it was not defined for. |

**Recommended default**: A. It gives a testable rule, keeps the client's choice in a setting, and enforces separation of duties.

**Owner to answer**: Security lead.

**Handling in this run**: Material (security; who may grant access). Not assumed.

**Answer**: A. Product owner (as security lead), 2026-12-01 (spec feedback 1). An approver is a member of an approver group named in a setting; a member of the support group can never approve. The spec says "client approver" and names no client. Applied in FR-003, US1-4, US1-5 and US1-13. P-01 now proposes only which personas sit in the simulated approver group. Marker removed.

## Q8. The longest elevation allowed, and what happens to a request over it

**Question**: The baseline sets no maximum elevation duration; A-02 proposes a setting with a placeholder value. What happens to a request whose duration is over the maximum? And may the approver change the duration?

**Why it matters**: "Time-limited" (FS-ACC-10, NFR-SEC-A05) is only enforceable with a limit and a rule for requests over it. This decides the request check, its tests, and whether the access report's requested and approved durations can differ. The SIM 5.3 approve call carries no duration. **Source**: FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A05 @ Non-Functional Specification v1.5; SIM 5.3 interface @ Integration Simulation Specification v1.5; spec A-02.

| Option | Answer | Implications |
|---|---|---|
| A | A request over the maximum is refused when it is submitted, and the requester is told the maximum. The approver only approves or refuses. The approved end is the start plus the requested minutes. | Matches the SIM 5.3 interface. Simple to test. |
| B | The request is accepted and cut to the maximum, and the requester and approver are told. | The requester may get less time than asked for and learn it only at approval. |
| C | The request is accepted, and the approver may shorten the duration when approving. | Adds a duration to the approve call, which SIM 5.3 does not have. Needs a baseline change request (F14). |

**Recommended default**: A. It matches the SIM 5.3 interface and keeps the limit a single, testable rule.

**Owner to answer**: Security lead (together with A-02).

**Handling in this run**: Material (security). Not assumed.

**Answer**: A. Product owner (as security lead), 2026-12-01 (spec feedback 1). A request over the maximum is refused when submitted. The clock starts on approval: the elevation ends at the approval time plus the requested minutes. A request not approved within its requested duration, counted from submission, lapses and gives no access. Applied in FR-004, US1-4, US1-7, US1-14, US1-15, the late-approval edge case and SC-004. The independent review found that FR-004, US1-7 and the edge case disagreed on when the clock starts; this answer settles it. Marker removed.

## Q9. Does support access wait when the monitoring tool is down?

**Question**: FR-007 sends every elevation step to the monitoring tool, and FR-012 makes events wait during an outage. If the monitoring tool is down when an approval arrives, does the elevation still start, with its events delivered after recovery? Or does it wait until the monitoring tool is back?

**Why it matters**: This decides whether the elevation route fails open or closed. If the elevation starts, the client's security team may not see a privilege elevation, or its alert, until the tool recovers, and the baseline sets no upper bound on an outage (edge case). If it waits, a monitoring outage can block a support fix during an incident. **Source**: SIM 5.3 behaviour ("Every step is sent to the SIEM mock"), IT-70 @ Integration Simulation Specification v1.5; NFR-SEC-L03 ("near real time"), NFR-INT-03 @ Non-Functional Specification v1.5; spec FR-007, FR-012.

| Option | Answer | Implications |
|---|---|---|
| A | The elevation starts. Its events wait and are delivered after recovery, with none lost. The hub's own record (FR-005) holds every step meanwhile, and the access report shows it. | Support is not blocked. The security team sees the elevation late. Uses the outage handling the baseline already sets (NFR-INT-03, IT-70). |
| B | The elevation does not start until the monitoring tool has received the request and approval events. Until then the request shows that it is waiting for monitoring. | The security team always sees an elevation before it is used. A monitoring outage blocks support access. Adds a dependency SIM 5.3 does not state. |

**Recommended default**: A. The baseline already handles monitoring outages by waiting with no loss, and the hub's own record stays complete. B adds a dependency the baseline does not state.

**Owner to answer**: Security lead, with the client's cyber security team.

**Handling in this run**: Material (security). Not assumed.

**Answer**: A. Product owner (as security lead), 2026-12-01 (spec feedback 1). The elevation starts; its events wait and are delivered after recovery with none lost; the hub's own record holds every step meanwhile. Applied in FR-007 and US1-16. The Q9 marker is removed.

## Q10. How long the hub keeps elevation records, and who may change them

**Question**: The hub keeps its own record of each elevation (FR-005) and gives an access report for any period (FR-008). How long must these records be kept? And may anyone change or delete them?

**Why it matters**: The NFR-SEC-A05 measure is a monthly review of the elevation log. NFR-DAT-01 sets seven years for stakeholder data. NFR-AI-13 puts the security log entry for each AI query under the seven-year audit rule. Nothing states the period for elevation records. NFR-DAT-02 reads: "Audit history shall be readable by compliance reviewers and cannot be edited by any hub role". If elevation records count as audit history, that already answers who may read them and whether anyone may change them. "Any period" in FR-008 cannot be tested without a period, and the records name staff. **Source**: NFR-SEC-A05, NFR-DAT-01, NFR-DAT-02, NFR-AI-13, NFR-CAP-01 @ Non-Functional Specification v1.5; `security` row of the handling table @ Data Classification and Privacy Standard v2.4.0.

| Option | Answer | Implications |
|---|---|---|
| A | Keep at least seven years, as the audit rule. Nobody, including hub administrators and support administrators during an elevation, can change or delete an entry. Only compliance reviewers read them. | Consistent with the other audit records. Capacity is counted under NFR-CAP-01. Meets NFR-DAT-02. Matches the NFR-DAT-01 period. |
| B | The retention period is a setting supplied by the client's records rules, with seven years as the default. Protection as in A. | Client-neutral. Links to the records rules in A-03 and Q5. Meets NFR-DAT-02. A client value under seven years would fall below the NFR-DAT-01 period, if that rule is read to cover elevation records. |
| C | The hub keeps them only long enough for the monthly review. The client's monitoring tool is the long-term record. | Less storage. An access report for an older period depends on the client's tool. May conflict with NFR-DAT-01 (seven years) and, once records are removed, with NFR-DAT-02 (audit history readable by compliance reviewers). |

**Recommended default**: B. Client specifics stay in settings, and the default matches the seven-year audit rule.

**Owner to answer**: Compliance owner and records management, with the security lead.

**Handling in this run**: Material (compliance; personal information about staff). Not assumed.

**Answer**: B. Product owner (as compliance owner), 2026-12-01 (spec feedback 1). The retention period is a setting, seven years by default. Nobody can change or delete an entry (NFR-DAT-02). Only compliance reviewers read them. Applied in FR-008 and US1-17. The setting is listed in the SIM 10.2 change request (P-08). Marker removed.

## Q11. Who sends each elevation step to the monitoring tool

**Question**: FR-007 sends every elevation step to the monitoring tool. Who sends it: the hub, through CON-13; the privileged access tool itself; or both?

**Why it matters**: SIM 5.3 says, of the privileged access mock, "Every step is sent to the SIEM mock". SIM 5.2 lists "privileged access events" as a source of its own, apart from "hub security events". FR-009 has the hub sending `privilege.elevated` through CON-13. If both send, the client's tool gets each step twice and may raise two privilege-elevation alerts for one elevation. This is the same duplicate risk as Q2 option C. The answer to Q2 covers Microsoft 365 audit events only. The independent review raised this under "Worth fixing" (FR-007, FR-009, US1-2). **Source**: SIM 5.2 "Receives", SIM 5.3 behaviour @ Integration Simulation Specification v1.5; spec FR-007, FR-009; D-Q2.

| Option | Answer | Implications |
|---|---|---|
| A | The hub sends every step through CON-13, from its own record (FR-005) and what it reads through CON-14. The privileged access mock does not send to the monitoring mock. | One path, the same in every mode, as the Q2 answer chose for audit events. The hub proves it in the simulated suite. In live use, the client's tool must not also forward its own events, or a dedupe rule is needed; that goes in the CON-14 connector specification. |
| B | The privileged access tool sends its own steps, as SIM 5.3 reads; the hub sends no elevation events. In simulation the privileged access mock sends to the monitoring mock. | Matches the SIM 5.3 wording. The path exists only between mocks in simulation (the risk Q2 option B named). Steps only the hub sees (refusal at submission, the hub's own end when removal fails) would not reach the monitoring tool unless the hub also sends those. |
| C | Both send. Each event's `source` tells them apart, and the privilege-elevation alert is raised once per elevation request. | Most complete. Needs a dedupe rule in the monitoring mock and in the client's tool. |

**Recommended default**: A. It matches the decision already made for Q2, keeps one path that the hub can prove, and covers the steps only the hub sees.

**Owner to answer**: Security lead (the product owner under WVR-001).

**Handling in this run**: Material (security monitoring). Not assumed.

**Answer**: A. Product owner (as security lead), 2026-12-01 (spec feedback 2). The hub sends every elevation step to the monitoring tool through CON-13, from its own record and what it reads through CON-14. The privileged access mock does not send to the monitoring mock. The rule that the client's tool must not also forward the same events, or that a dedupe rule is needed, goes in the CON-14 connector specification. Applied in FR-007, FR-025, FR-028, US1-2, US1-4, US1-18 and US4-15. Marker removed.

**Related decision, D-APR** (spec feedback 2): approval rules are enforced by the hub, not only trusted from the tool. When the hub reads an approval through CON-14, it gives access only if the approver is in the approver group, is not in the support group, and the approval arrived before the request lapsed. Any other approval gives no access and is recorded as a security event. Applied in FR-001, FR-003, FR-004, FR-030, US1-5, US1-13 and US1-15. **Proposal** P-09 adds a third mock fault mode ("approval check off") so tests can prove the hub's refusal; the owner confirms by G3.

## Open items for a person

These are not questions about what this feature builds. Each needs a person to act on a human-owned file or the roadmap.

### OI-1. The handling-table wording of the Data Classification and Privacy Standard

**Item**: The standard's handling table says `security` data may be "Sent to a connector target: Security monitoring tool only". `integration-catalogue.yaml` v2.7.0 lists `security` for SYS-010, SYS-011 and SYS-012. The compliance owner decided that the catalogue is right (D-CLS). The standard's wording is still wrong. **Source**: Data Classification and Privacy Standard v2.4.0, handling table; integration-catalogue.yaml v2.7.0; spec feedback 1.

| Option | Action | Implications |
|---|---|---|
| A | The standard's owner changes the cell to "Approved targets in the integration catalogue (today SYS-010, SYS-011, SYS-012)". | One source of truth: the catalogue. |
| B | The standard's owner lists the three targets by name in the cell. | Must be kept in step with the catalogue by hand. |

**Recommended default**: A. **Owner**: Compliance owner (standard owner). **By**: G3.

### OI-2. System administrators and shared-service administrators

**Item**: NFR-SEC-A05 names environment administrators, system administrators and UST support. NFR-RF-03 names shared-service and UST administrators. This feature covers UST support administrators. F-011 carries environment administrators (D-ADM). No feature in `features.yml` carries system administrators or shared-service administrators. **Source**: NFR-SEC-A05, NFR-RF-03 @ Non-Functional Specification v1.5; spec feedback 1.

| Option | Action | Implications |
|---|---|---|
| A | Add both groups to F-009's brief (joiners, movers and leavers), which already turns group membership into access and uses F-008's check. | Reuses F-008's elevation route; no new feature. |
| B | Add a new feature for privileged access of the other administrator groups. | Clear owner; one more roadmap item. |
| C | Widen F-008 at the next replanning. | Reopens this feature's scope after G2. |

**Recommended default**: A. **Owner**: Product owner. **By**: the next replanning.

### OI-3. The data class for label identifiers sent to SYS-010

**Item**: Labels on a document are general record metadata (D-LBL), so a label application sends a `general` value. SYS-010's catalogue entry names applying labels as its purpose but lists only `security` as its data class. The data-class filter (FR-027) would hold the label identifier back. **Source**: integration-catalogue.yaml v2.7.0 SYS-010; spec FR-019, FR-027; D-LBL.

| Option | Action | Implications |
|---|---|---|
| A | The catalogue owner adds `general` to SYS-010's data classes. | The filter lets label identifiers through; everything else stays as is. |
| B | The compliance owner rules that the label identifier in a label application is access metadata, and records that ruling under DC-02. | No catalogue change; adds a ruling that sits beside D-LBL. |

**Recommended default**: A. **Owner**: Compliance owner (catalogue owner). **By**: G3.

**Answer**: A. Product owner (as compliance owner), 2026-12-01 (spec feedback 2). The label identifier is general, and SYS-010 is an approved target for it. **Open action for a person**: add `general` to SYS-010's data classes in `governance/semantics/integration-catalogue.yaml`, a human-owned file, before G3. FR-019 and FR-027 now agree with the decision; until the edit is made, the catalogue still lists `security` only.

### OI-4. The incident response runbook (NFR-SEC-S08)

**Item**: NFR-SEC-S08 requires that security incidents follow the client's incident response process, including SOCI reporting support, with a runbook and an exercise before go-live. No feature in `features.yml` carries it. This feature only supplies the events and alerts an incident starts from. **Source**: NFR-SEC-S08 @ Non-Functional Specification v1.5; REG-005 @ obligations-register.yaml v2.4.0.

| Option | Action | Implications |
|---|---|---|
| A | Add it to the brief of F-036 (Pilot readiness), the feature that prepares go-live. | Fits "exercise before go-live". |
| B | Add a new feature for incident response support. | Clear owner; one more roadmap item. |

**Recommended default**: A. **Owner**: Product owner. **By**: the next replanning.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 draft, 2026-12-01 | See G2 pack |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-1.md` | Spec gate feedback 1, 2026-12-01 | `a6968ba358b1` |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-2.md` | Spec gate feedback 2, 2026-12-01 | `91a98889ff5f` |
| `specs/008-audit-labels-security-monitoring/reviews/spec-review.md` | Independent review, pass 1 | `00f6ac65f6c3` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `features.yml` | 2026-12-01 | `9dd2af7a712e` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `prompts/clarify-headless.md` | Unversioned | `797df6c20224` |

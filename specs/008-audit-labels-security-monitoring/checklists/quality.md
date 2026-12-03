# Requirements Quality Checklist: Audit, Labels, Security Monitoring and Privileged Access

**Purpose**: Unit tests for the requirements writing of F-008. Each item asks whether the written requirement is clear, complete, consistent and measurable. Items are not tests of the build.
**Created**: 2026-12-01
**Scope**: Whole feature: `spec.md` (including the G2 decisions and Scope coverage), with cross-checks against `plan.md`, `clarifications-pending.md`, the SIM 5.3 and SIM 5.2 text in the integration simulation specification v1.5, and `integration-catalogue.yaml` v2.7.0
**Severity**: **Blocker** = must be settled before G3. **High** = settle before G3 or record as a named proposal. **Medium** / **Low** = can follow at G4.

## Requirement Consistency

- [x] CHK001 - Does NFR-001 ("MUST run in simulated mode only") agree with FR-024, US4-14 and the plan's sandbox parity run, in which a person runs CON-12's contract tests in sandbox mode? [Conflict, Spec §NFR-001, §FR-024, US4-14] **Blocker**
- [x] CHK002 - Is the lapse boundary the same in FR-004, US1-15 and the G2 decision? FR-004 says "not approved within its requested duration"; the G2 note says an approval "at or after" the end is too late; US1-15 tests minute 50 and minute 61 only, so the exact minute S + M is not specified. [Conflict, Spec §FR-004, §US1-15, §D-Q8] **Blocker**
- [x] CHK003 - Is the clock that sets the approval's arrival time named (the privileged access tool's, the hub's or the mock's), and is it stated what happens when two clocks disagree? FR-003 and FR-004 compare that time with the lapse, and the plan's lapse rule depends on it. [Gap, Spec §FR-003, §FR-004; Plan D-LAPSE] **Blocker**
- [x] CHK004 - Is FR-002's "an approved elevation opens only what its role names" given an owner and an acceptance scenario in this feature? FR-001's check answers only yes or no per administrator, and D-Q1 gives F-009 the admit or refuse decision without mentioning scope. [Gap, Spec §FR-001, §FR-002, §D-Q1, US1-11] **Blocker**
- [x] CHK005 - Do FR-003 ("Each refused attempt MUST be logged") and FR-007 ("every step ... sent to the monitoring tool") agree on whether an attempt that the privileged access tool refuses reaches the monitoring tool? The hub reads only outcomes through CON-14 (D-Q11), so an attempt the tool refuses may never reach CON-13. [Gap, Spec §FR-003, §FR-007, US1-5, §D-Q11] **Blocker**
- [x] CHK006 - Is the effect of an early approval on the approved end stated in one place? An approval at minute 59 of a 60-minute request gives access until minute 119, so a request can give up to twice its duration from submission. Is that the bound FS-ACC-10 means by "time-limited"? [Clarity, Spec §D-Q8, §FR-004, §SC-004] **High**
- [x] CHK007 - Do FR-028 and FR-003 rely on the privileged access tool reporting each approver's group membership and the approval's arrival time, given that SIM 5.3 lists no such fields? Is that dependency labelled as an Assumption or a Proposal? [Assumption, Spec §FR-028, §FR-003; SIM 5.3] **Blocker**
- [x] CHK008 - Does FR-025 say which path applies if the client's tool forwards the same events? "...or else a dedupe rule is needed" leaves two options open. [Ambiguity, Spec §FR-007, §FR-025, §D-Q11] **Medium**
- [x] CHK009 - Is the status of spec.md consistent with the G2 approval record? The header says "Status: Draft" and the Gate status line says "G2: not approved", while the G2 record dated 2026-12-01 says approved. [Consistency, Spec header, §Gate status] **Medium**

## Requirement Clarity and Measurability

- [x] CHK010 - Is the content of the event `detail` field defined? Six alert rules and the step names in P-07 depend on values such as "marks the start of an elevation", "names the actor's administrator role" and "marks a permission-test failure", and FR-010 says detail is the only place for them. No requirement defines their keys or values; the plan's "detail grammar" is a proposal only. [Gap, Spec §FR-010, §FR-013, §P-07, §D-ALR] **Blocker**
- [x] CHK011 - Can the "during an elevation" condition of the administrator-restricted-read rule be carried in an event, and is the field that carries it named? [Clarity, Spec §FR-013, US2-7] **High**
- [x] CHK012 - Are the repeated-denial rule's window and re-alert behaviour defined? Is the ten-minute window fixed or sliding, and does a sixth denial, or a further five, raise another alert? [Ambiguity, Spec §FR-013, US2-6] **Medium**
- [x] CHK013 - Are the event types for steps other than the start defined? FR-007 sends request, refusal, lapse, end and early end as `privilege.elevated` events, and the rule fires on the start only. Is it stated that a request is not an elevation? [Clarity, Spec §FR-007, §FR-013, §P-07] **High**
- [x] CHK014 - Is "a reason" defined (non-empty text, length or content rule)? A reason is free text that may name a person, and the elevation record that holds it is `security` data. [Clarity, Spec §FR-002, §Data and classification] **Medium**
- [x] CHK015 - Are the values of "a duration in minutes" defined for zero, negative and non-whole inputs? [Edge Case, Spec §FR-002, §FR-004] **Medium**
- [x] CHK016 - Does FR-023 give the per-call time limit, the growing waits and the "set period" after which a failing backend is no longer called, or does it name where those values are held? No acceptance scenario tests the stop-calling rule. [Measurability, Spec §FR-023, §SIM-CON-05] **High**
- [x] CHK017 - Does FR-012's "including after an outage of 30 minutes" state a minimum requirement or only a test case, given the Edge Case says the baseline sets no upper bound? [Clarity, Spec §FR-012, §Edge Cases] **Low**
- [x] CHK018 - Is "near real time" (NFR-SEC-L03) given a measurable bound in the spec? A-05 says the suite checks only that the alert exists, but no requirement says that. [Measurability, Spec §NFR-SEC-L03, §A-05] **Low**
- [x] CHK019 - Does FR-031 name the documented Microsoft interface it copies, with its version, and does it name where the list of what the mock leaves out must live? FR-031 also makes change notifications conditional on "where the real service sends" them, and does not say which baseline fact that depends on. [Ambiguity, Spec §FR-031; SIM-M365-01 to 05] **Medium**

## Scenario and Edge Case Coverage

- [x] CHK020 - Do acceptance scenarios cover both FR-021 rules: audit events are visible in the hub only to compliance reviewers, and they never appear in an AI answer? US3-5 tests only the mock's caller check. [Coverage, Spec §FR-021, US3-5] **High**
- [x] CHK021 - Is the behaviour defined when a required setting has no value (support role list, approver group, maximum duration)? A-02 says the maximum is a placeholder "proposed at G3", and no requirement says whether a request is refused or accepted in that case. [Gap, Spec §A-02, §FR-002, §FR-004] **High**
- [x] CHK022 - Are edge cases defined for an approval that arrives after an early end, after a refusal, or for an elevation already ended, and for a second request while one is awaiting approval? [Coverage, Spec §Edge Cases, US1-10] **Medium**
- [x] CHK023 - Is it defined what happens to elevation entries when the retention setting is shortened, given FR-008 says entries cannot be changed or deleted? Is the behaviour after the retention period stated in this feature, or deferred to the new records feature (D-Q5) with its ID? [Edge Case, Spec §FR-008, §D-Q5, §D-Q10] **Medium**
- [x] CHK024 - Do acceptance scenarios cover the requirement that a seed item and its real-interface form have the same content (FR-033), and that the answer key is never loaded into the hub (FR-035)? [Coverage, Spec §FR-033, §FR-035] **Medium**
- [x] CHK025 - Where do the two fault fixtures for the monitoring and privileged access mocks live? FR-034 says those mocks have no seed, and FR-036 requires two fixtures for each mock. [Gap, Spec §FR-034, §FR-036] **Medium**
- [ ] CHK026 - Are the features that produce the nine event types other than `privilege.elevated` (F-004, F-006, F-019, F-012) named as dependencies or briefs, or only in the Scope coverage table? [Dependency, Spec §FR-009, §Scope coverage] **Low**

## Dependencies and Assumptions

- [ ] CHK027 - Is F-003 recorded as a dependency? FR-033 and the A-01 note say F-008 replaces F-003's seed items and extends its answer key, but features.yml lists only F-002 for F-008, and the spec says a person "may add" F-003. [Dependency, Spec §A-01 note, §FR-033; features.yml F-008] **Medium**
- [x] CHK028 - Is it stated whether the CON-12 Graph permission, which is not yet in the permission register, blocks any build work before G3? The integration touchpoints table gives "by G3" without saying whether that blocks code. [Dependency, Spec §Integration touchpoints; AGENTS.md "Never"] **High**
- [x] CHK029 - Is the `general` class for SYS-010 (OI-3) described as a merge of an existing change or as a new edit? The spec says "a person's edit", and the G3 pack (OD-5) says the change is on another branch. [Conflict, Spec §FR-019, §FR-027, §OI-3] **Medium**
- [x] CHK030 - Is the classification of the user field (the directory identifier, `security`) confirmed under DC-02 before G3, since FR-010 requires that field in every event? [Dependency, Spec §Data and classification] **Medium**
- [ ] CHK031 - Are the nine terms in P-02 confirmed before G3, given that FR text already uses them as defined terms? [Dependency, Spec §Terms used, §P-02] **Low**
- [x] CHK032 - Is the `general` class for the support role list justified, given that the list names the access scopes and sensitivity levels each role opens? [Assumption, Spec §Data and classification, §D-Q6] **Low**

## Plan feedbacks 2 and 3 (2026-12-01)

- [x] CHK033 - Is it stated which clock the read of CON-14 uses, so that an approval attempt or request the tool stamped earlier than the hub's last read is still listed? Decided: an opaque cursor the tool issues, stored by the hub, no clock compared. [Gap, Spec §FR-003, §US1-20; plan D-CUR] **Blocker**
- [x] CHK034 - Is the length limit of the reason stated in FR-002 and P-03 and the same in the data model and the contract? Decided: 500 characters after trimming; longer is 400 and records nothing. [Conflict, Spec §FR-002, §P-03; plan D-RSN] **Blocker**
- [x] CHK036 - Is it stated that the free-text reason never leaves the hub, so that `reason` is not a detail key in FR-010, the data model, the mock contract and the threat model, and a detail carrying `reason=` is refused by the builder and the mock? Decided (plan feedback 3): yes; the refusal code of a refused approval attempt moves to the key `refusal`. [Consistency, Spec §FR-010; Data model §3; Plan D-REASON; TS-EVT-03] **Blocker**
- [x] CHK037 - Is it stated what the hub does when the tool answers 400 to a stored cursor, in the data model and the connector specification, with a hub-side test? Decided (plan feedback 3): clear that cursor, re-read from the first page, ignore duplicates by `eventKey`. [Gap, Data model §2; CON-14 §7; Plan D-CUR-400; TS-CUR-02] **Blocker**
- [ ] CHK035 - Does the `.dependency-cruiser.cjs` rule that keeps `packages/security-domain` free of connector, mock and HTTP imports exist, so that principle P4 can pass? It does not; the file is human-owned. Listed in `open-items.md` for the architect. [Dependency, plan Constitution Check P4; ADR-005] **Medium**

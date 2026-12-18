# Plan requirements-quality checklist: SaaS Product Connector (F-041)

**Purpose**: check that the requirements and the design written for them are complete, clear and consistent before G3. It tests the writing, not the code.
**Created**: 2026-12-08 (`/speckit.checklist`, asked for by plan feedback 1). **Depth**: standard. **Reader**: the G3 approver.
**Focus**: what may leave the hub; the webhook entry point; failure and recovery; contracts.

A ticked item is answered in the place it names (checked by the author, so it is not an independent review). An unticked item is listed in `open-items.md`.

## Requirement completeness

- [x] CHK001 Is a data class defined for every field that can be sent, including one the hub has not classed? [Completeness, Spec §FR-010] — data-model §2, §3 step 4
- [x] CHK002 Is every result of a delivery mapped to a work-item outcome, a send state and an alert? [Completeness, Spec §FR-013] — data-model §4.3
- [x] CHK003 Is the retry limit named, with a value and its source? [Clarity, Spec §FR-013] — data-model §4.3, research R-10
- [x] CHK004 Are scope, sensitivity and data class stated for both kinds of work item? [Completeness, Spec §FR-012] — data-model §4.4
- [x] CHK005 Are requirements stated for a source record that changes while its send waits? [Coverage, Spec §FR-013] — data-model §4.2
- [x] CHK006 Is repeat behaviour defined for the hub's send route and for the product's create? [Completeness, Spec §FR-013] — `saas-bff`, `saas-product` contracts
- [x] CHK007 Are metrics, as well as a span, specified for each connector call? [Completeness, Spec §FR-017] — `saas-ports.md` "Telemetry"
- [ ] CHK008 Is the source of the record that a send is made from specified? [Gap, Spec §FR-012] — OPEN-06
- [ ] CHK009 Are the data classes the target may receive recorded in the approved catalogue? [Gap, Spec §FR-010] — OPEN-01

## Requirement clarity and consistency

- [x] CHK010 Is the order of the location, approved-list, source and field checks stated once and referred to elsewhere? [Consistency, Spec §FR-010, §FR-011] — data-model §3
- [x] CHK011 Are the time limit, the total budget and the point at which "throttled" is returned quantified? [Clarity, Spec §FR-013] — data-model §7
- [x] CHK012 Is "superseded" defined against a processed change only, including the equal-time case? [Clarity, Spec §FR-008] — data-model §5.4
- [x] CHK013 Do the accepted event-id characters agree with the work-item reference rule? [Consistency, Spec §FR-007] — data-model §5.1, plan "Reviewer notes" B8
- [x] CHK014 Are state, outcome and field names spelled the same in plan, data model, contracts and tests? [Consistency, Spec §FR-008]
- [x] CHK015 Is each health state defined by how it is found, including when it cannot be checked? [Clarity, Spec §FR-014] — `saas-ports.md`
- [ ] CHK016 Does the spec's wording for the probe door (every run reports it tested) agree with the design for a run with no backend? [Conflict, Spec §SC-011] — OPEN-07
- [ ] CHK017 Does the support alert's content agree with F-012's rule for alerts? [Conflict, Spec §FR-013] — OPEN-08

## Scenario and edge-case coverage

- [x] CHK018 Are logging and security-event requirements defined for every refused delivery, whatever its status? [Coverage, Spec §FR-009] — data-model §5.2
- [x] CHK019 Is behaviour under a flood of refusals defined without losing a count? [Edge Case, Spec §FR-009] — data-model §5.2
- [x] CHK020 Are "no token" and "not allowed" outcomes defined for each hub route? [Coverage, Spec §FR-018] — `saas-bff` contract; T-AUTH-01 to 03
- [x] CHK021 Is paging defined for the change route, including the case the product has too much to read? [Edge Case, Spec §FR-001] — `saas-bff` contract
- [x] CHK022 Are recovery paths defined for held-aside items: send back and discard? [Coverage, Spec §FR-013] — data-model §4.3, §5.4
- [x] CHK023 Is a disabled connector's behaviour defined for each operation? [Coverage, Spec §FR-015] — `saas-ports.md`

## Non-functional requirements, dependencies and assumptions

- [x] CHK024 Is a rotation period stated for the key and the webhook secret? [Completeness, Spec §FR-006] — DEC-F041-12
- [x] CHK025 Are the changes to other features' interfaces listed as change requests with an approver? [Dependency, Gap] — CR-F041-02, -04
- [x] CHK026 Does every seeded form, including the product-shaped one, require the simulated-data marking? [Completeness, Spec §FR-022] — seed schema; data-model §8
- [x] CHK027 Is it specified that the mock returns no opinion or restricted content? [Coverage, Spec §FR-019] — `saas-mock.md` SM-04
- [ ] CHK028 Is a processing location recorded for the target? [Gap, Spec §FR-011] — OPEN-02
- [ ] CHK029 Is the regulatory applicability (REG-001, 002, 003, 009) recorded for this feature? [Gap, Spec "Governance flags"] — OPEN-03
- [ ] CHK030 Are the spec's data classes approved by their owner? [Assumption, DC-02] — OPEN-04
- [ ] CHK031 Has the build-time content approach had its AI review (E09)? [Gap, WVR-002] — OPEN-05
- [ ] CHK032 Are the contracts checked against the contract standard's linter? [Gap, API standard] — OPEN-09

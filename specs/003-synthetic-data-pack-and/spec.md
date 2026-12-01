# Feature Specification: Synthetic Data Pack and Seed Files

**Feature Branch**: `sdd/F-003`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-003 - Synthetic data pack and seed files. Create the feature with --number 3 --short-name synthetic-data-pack-and. Describe WHAT is wanted and why, never how it is built. Brief: The synthetic data pack described in the Synthetic Data Specification. Organisations, places, published policies and public processes are real; people and events are invented (SYN-PRN-01). The pack is generated repeatably by script, passes the safety rules for using real organisation names (Synthetic Data Specification section 3), and is built into a seed file for each mock service that holds data (SYN-SEED-01 to SYN-SEED-06). Everything it produces is marked as simulated data. F-002 already provides how a mock loads a seed: this feature builds the pack and the seed files, and does not build a second loader. Out of scope: Names of real people, real mail domains, and any production data. A second seed loader."

## User Scenarios & Testing

### User Story 1 - Prepare a safe, repeatable data pack (Priority: P1)

A synthetic-data maintainer needs a coherent pack that reflects real public organisations and settings while inventing every person and event, so the team can demonstrate and test the hub without using real personal or production data.

**Source**: F-003 user brief @ task input v1, 2026-12-01; SYN-PRN-01, SYN-PRN-04, SYN-PRN-06 @ Synthetic Data Specification v1.3.

**Why this priority**: The pack is the source for mock data and its expected results. If it is unsafe or inconsistent, neither the mocks nor their tests can be trusted. **Source**: SYN-PRN-04, SYN-PRN-06, SYN-PRN-09 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Review one generated pack against its configuration, source facts, name-screening evidence, safety checks and simulated-data markings.

**Acceptance Scenarios**:

1. **Given** a pack configuration and seed, **When** the same pack is regenerated, **Then** its content is identical and its real-world facts remain traceable to their source and check date. **Source**: SYN-PRN-07, SYN-SAF-05 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5.
2. **Given** a generated person whose name matches a current or recent real office-holder, **When** the pack is checked, **Then** that name is rejected and replaced before the pack is accepted. **Source**: SYN-SAF-01, SYN-SAF-02 @ Synthetic Data Specification v1.3.
3. **Given** an item about a real organisation, **When** it describes a decision, determination, price, date or position, **Then** the statement is supported by a published fact or is clearly identified as hypothetical. **Source**: SYN-SAF-04, SYN-SAF-05 @ Synthetic Data Specification v1.3.
4. **Given** a pack item contains a communication or document, **When** it is presented, **Then** it is clearly marked as simulated data, with the required footer or watermark for its format. **Source**: F-003 user brief @ task input v1, 2026-12-01; SYN-SAF-10 @ Synthetic Data Specification v1.3.
5. **Given** a candidate item contains production data or identifies a real person, **When** the pack is reviewed, **Then** that item is excluded. **Source**: NFR-SEC-D07 @ Non-Functional Specification v1.5; SYN-SAF-01, SYN-SAF-11 @ Synthetic Data Specification v1.3.
6. **Given** the fictional phone-range source is not recorded with its source and check date, **When** the pack is prepared, **Then** no phone value is generated and the phone field is marked incomplete. **Source**: SYN-SAF-06 @ Synthetic Data Specification v1.3; product-owner decision in `review/spec-feedback-1.md`.
7. **Given** the pack is ready for a client showcase, **When** Evoenergy's nominated reviewer has not confirmed the organisation names and storylines, **Then** client showcase use remains blocked. **Source**: SYN-SAF-12 @ Synthetic Data Specification v1.3; product-owner decision in `review/spec-feedback-1.md`.
8. **Given** a pack contains working friction, **When** it is checked, **Then** it includes the specified uneven writing and rescheduling, about 15% acting roles, competing priorities and ordinary workload; it does not clean out these traits. **Source**: SYN-PRN-02, SYN-MSY-01 to SYN-MSY-14, SYN-PPL-04 @ Synthetic Data Specification v1.3.
9. **Given** the pack storyline plan is reviewed, **When** problems the hub solves are selected, **Then** at least one tagged case is present for mixed messages, missed promises, role confusion and key-person loss, and each case identifies the extraction or relationship result that it tests. **Source**: SYN-PRN-05 @ Synthetic Data Specification v1.3.

### User Story 2 - Supply seeds to data-holding mocks (Priority: P1)

A mock-service maintainer needs seeds derived from the same pack, so that each mock starts with consistent test data, access metadata and expected results without maintaining a separate copy of the data.

**Source**: F-003 user brief @ task input v1, 2026-12-01; SYN-SEED-01 to SYN-SEED-06 @ Synthetic Data Specification v1.3.

**Why this priority**: The pack is useful only when the data-holding mocks can use corresponding seeds and verify that seed contents remain aligned with the pack. **Source**: SYN-PRN-09, SYN-SEED-01, SYN-SEED-04, SYN-SEED-05 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Compare each data-holding mock's seed with the pack version, item list, scope, sensitivity, visibility metadata and expected results.

**Acceptance Scenarios**:

1. **Given** a mock service that holds data, **When** the pack is prepared, **Then** a corresponding seed exists and identifies the pack version from which it was produced. **Source**: SYN-SEED-01, SYN-SEED-04 @ Synthetic Data Specification v1.3.
2. **Given** a pack item has real-interface and mock-seed forms, **When** the forms are compared, **Then** their content and expected result match, except for an explicitly defined fault fixture. **Source**: SYN-PRN-09, SYN-SEED-05 @ Synthetic Data Specification v1.3; SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** a seed for the assistant mock, **When** it is reviewed, **Then** each known question has its expected answer and sources, and the answer key is not loaded into the hub. **Source**: SYN-SEED-06, SYN-KEY-04 @ Synthetic Data Specification v1.3.
4. **Given** a seed contains dates relative to the simulation timeline, **When** a mock starts, **Then** those dates can be rebased to the current simulation time by the existing mock behavior. **Source**: SYN-SEED-03 @ Synthetic Data Specification v1.3; SIM-MCK-15 @ Integration Simulation Specification v1.5.
5. **Given** a seed item, **When** its access metadata is reviewed, **Then** scope, sensitivity, responsible person and permitted viewers are present. **Source**: SYN-SEED-02 @ Synthetic Data Specification v1.3; SIM-MCK-16 @ Integration Simulation Specification v1.5.
6. **Given** wider-backend data for CON-17 to CON-26, **When** it is checked, **Then** it uses the same cast, organisations and timeline, derives from existing pack items where possible and contains no restricted or opinion content outside filter plants. **Source**: SYN-EXT-01 to SYN-EXT-05 @ Synthetic Data Specification v1.3.
7. **Given** cast or automated-check output, **When** it is reviewed, **Then** person rules, decision-word findings, repetition scores and voice-profile reading levels are traceable to SYN-PPL-01 to SYN-PPL-06 and SYN-CHK-12 to SYN-CHK-14. **Source**: SYN-PPL-01 to SYN-PPL-06, SYN-CHK-12 to SYN-CHK-14 @ Synthetic Data Specification v1.3.
8. **Given** a generic backend is later assigned a real product under FS open item O19, **When** that product is approved, **Then** the wider-backend data is redesigned to its objects and fields and to the operations and answer-key results the hub performs, with no restricted or opinion content outside approved filter plants. **Source**: SYN-EXT-05 @ Synthetic Data Specification v1.3.
9. **Given** the assistant-mock question set is prepared, **When** it is reviewed, **Then** it contains at least 60 questions, every question has an agreed answer and source reference, and the reference six-week question is included with the full required meeting, attendee and role result. **Source**: SYN-KEY-05 @ Synthetic Data Specification v1.3; NFR-AI-07 @ Non-Functional Specification v1.5.

### Edge Cases

- A generated name matches a real or recent office-holder: reject it and regenerate it; retain screening evidence. **Source**: SYN-SAF-02 @ Synthetic Data Specification v1.3.
- A public fact has no recorded source or check date: exclude it or mark the related storyline as hypothetical; do not present it as fact. **Source**: SYN-SAF-04, SYN-SAF-05 @ Synthetic Data Specification v1.3.
- A generated item attributes an unpublished decision, determination, price, date or position to a real body: reject or revise it so the statement is clearly hypothetical. **Source**: SYN-SAF-04 @ Synthetic Data Specification v1.3.
- Phone-number range decision: until a person records ACMA fictional-use ranges in the world facts file with the source and date checked, the pack generates no phone values and marks the phone field incomplete. **Approved decision**: SYN-SAF-06; product-owner decision recorded in `review/spec-feedback-1.md`.
- Showcase reviewer decision: the pack may be built and used for development and testing now, but real organisation names and storylines are not shown to a client until Evoenergy's nominated reviewer confirms them under SYN-SAF-12; the reviewer remains to be named and is checked at pilot readiness F-036. **Approved decision**: SYN-SAF-12; product-owner decision recorded in `review/spec-feedback-1.md`.
- The seed refers to an item absent from the pack, or its pack version differs: identify the mismatch; the existing mock-loading behavior remains responsible for refusing a mismatched version. **Source**: SYN-SEED-04, SYN-SEED-05 @ Synthetic Data Specification v1.3; SIM-MCK-15 @ Integration Simulation Specification v1.5.
- A seed item has no scope, sensitivity, responsible person or visibility information: do not accept the seed as complete. **Source**: SYN-SEED-02 @ Synthetic Data Specification v1.3.
- A data-holding mock is not identified in the integration catalogue: do not invent a target; raise it for the owner to resolve. **Source**: SYN-SEED-01 @ Synthetic Data Specification v1.3.

## Requirements

### Functional Requirements

- **FR-001**: The pack MUST use real organisations, places, published policies and public processes while inventing every person and event. (src: SYN-PRN-01 @ Synthetic Data Specification v1.3; SIM-DAT-01 @ Integration Simulation Specification v1.5)
- **FR-002**: The pack MUST follow the Synthetic Data Specification's content, storyline, timeline, volume and expected-result requirements. Public facts used by the pack MUST be recorded with their source and date checked. (src: SYN-PRN-03, SYN-PRN-04, SYN-PRN-10, SYN-SAF-05, SYN-CHK-04 to SYN-CHK-10 @ Synthetic Data Specification v1.3)
- **FR-003**: The same pack configuration and seed MUST produce the same pack content. (src: SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5)
- **FR-004**: The pack MUST exclude real people, real email addresses or domains, real phone numbers and street addresses, and government, financial or health identifiers. Generated people MUST be screened against current and recent office-holder lists for the relevant organisations. (src: SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09 @ Synthetic Data Specification v1.3; SYN-CHK-01, SYN-CHK-02, SYN-CHK-11 @ Synthetic Data Specification v1.3; FS-DM-07 @ Functional Specification v1.5; SIM-DAT-02, SIM-DAT-03 @ Integration Simulation Specification v1.5)
- **FR-005**: Content involving a real minister or statutory office MUST remain procedural. No generated item may present an unpublished government decision, regulatory determination, price, date or position as fact, portray an organisation as acting improperly, or contain partisan content. Opinion fields MUST concern invented people and use professional language. (src: SYN-SAF-03, SYN-SAF-04, SYN-SAF-07, SYN-SAF-08 @ Synthetic Data Specification v1.3)
- **FR-006**: Every item and file produced for the pack or its seeds MUST be recognisable as simulated data. Each email, document, transcript and export MUST carry the specified simulated-data footer; letters and PDFs MUST also carry the specified watermark. (src: F-003 user brief @ task input v1, 2026-12-01; SYN-SAF-10, SYN-CHK-03 @ Synthetic Data Specification v1.3)
- **FR-007**: Every item MUST have a form for its real-interface use and a corresponding mock-seed form with matching content and expected result. (src: SYN-PRN-09 @ Synthetic Data Specification v1.3; SYN-CHK-16 @ Synthetic Data Specification v1.3)
- **FR-008**: A seed MUST be provided for every mock service that holds data. Each seed item MUST include its scope, sensitivity, responsible person and permitted viewers; dates MUST be relative to the simulation timeline; the seed MUST identify its pack version and contain no item absent from the pack except an approved fault fixture. (src: SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3; SYN-CHK-15, SYN-CHK-19 @ Synthetic Data Specification v1.3; SIM-MCK-15, SIM-MCK-16 @ Integration Simulation Specification v1.5)
- **FR-009**: The assistant-mock seed MUST include each known question, its expected answer and its sources. The answer key MUST remain outside the hub and be used only by tests and reviewers. (src: SYN-SEED-06, SYN-KEY-04 @ Synthetic Data Specification v1.3)
- **FR-010**: Pack and seed contents MUST remain synthetic and be limited to the approved simulation and mock-development uses. They MUST NOT contain production data or be used as evidence that real services enforce access rules. (src: SYN-SAF-11 @ Synthetic Data Specification v1.3; NFR-SEC-D07, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; SIM-MCK-16, SIM-MCK-18 @ Integration Simulation Specification v1.5)
- **FR-011**: Wider-backend data MUST use the same cast, organisations and timeline as the pack, be derived from existing pack items wherever possible, and apply the full safety rules. It MUST contain no restricted or opinion content outside the data-class filter plants. (src: SYN-EXT-01 to SYN-EXT-04 @ Synthetic Data Specification v1.3)
- **FR-012**: The generated cast MUST reflect the source-defined person rules: Canberra name-list diversity, invented work details, realistic position titles, acting-role practice, deliberate look-alike cases and stable habits. Work phone values MUST follow the approved fictional-range decision. (src: SYN-PPL-01 to SYN-PPL-06 @ Synthetic Data Specification v1.3)
- **FR-013**: The pack check MUST detect decision words attached to real bodies without matching world facts, repetition across senders, and reading-level or length differences from voice profiles. (src: SYN-CHK-12 to SYN-CHK-14 @ Synthetic Data Specification v1.3)
- **FR-014**: The pack MUST place data-class filter plants only in the listed wider-backend positions and MUST provide data or scripted calls for every backend in the connector inventory. (src: SYN-CHK-17 to SYN-CHK-18 @ Synthetic Data Specification v1.3)
- **FR-015**: The pack MUST preserve realistic working friction by retaining uneven writing, unfinished threads, rescheduled meetings, acting roles and competing priorities rather than cleaning them out. It MUST apply the source-defined distributions for the specified mess and voice-profile behaviour. (src: SYN-PRN-02, SYN-MSY-01 to SYN-MSY-14, SYN-PPL-04 @ Synthetic Data Specification v1.3)
- **FR-016**: The pack MUST contain visible, traceable examples of the hub's solved problems: mixed messages, missed promises, role confusion and key-person loss. Each example MUST be tagged to the intended extraction or relationship-management result. (src: SYN-PRN-05 @ Synthetic Data Specification v1.3)
- **FR-017**: The pack MUST include a domain-review sign-off stage for Tier 1 content and a pack-level review record before showcase use. (src: SYN-PRN-08, SYN-SAF-12 @ Synthetic Data Specification v1.3)
- **FR-018**: The organisation reference MUST contain organisation names, short names, types, parents, stakeholder groups and last-check source and date; it MUST use official published names and structures, mark invented below-directorate units, and record organisation changes that affect historical views. (src: SYN-ORG-01 to SYN-ORG-04 @ Synthetic Data Specification v1.3)
- **FR-019**: Pack dates and date text MUST use offsets from T and Canberra local time, including daylight saving; re-basing MUST leave relative working dates and month text coherent. (src: SYN-TIM-01 to SYN-TIM-03 @ Synthetic Data Specification v1.3)
- **FR-020**: The pack MUST include the source-defined mess cases and distributions, including typographical and shorthand variation, vague dates, missing attachments, duplicate receipt, missing meeting notes, rescheduling, shared inboxes, consultant senders, unknown senders, private events, mixed tone, soft commitments and multiple topics. (src: SYN-MSY-01 to SYN-MSY-14 @ Synthetic Data Specification v1.3)
- **FR-021**: When a generic wider backend is assigned a real product, the pack data for that backend MUST be redesigned to the approved product's objects and fields and to the hub operations performed on it. Until a product is approved, no real-product-specific objects or claims may be invented. (src: SYN-EXT-05 @ Synthetic Data Specification v1.3)
- **FR-022**: Every generated item MUST have a pre-generation answer-key record, and the answer key MUST describe extracted people and organisations, role per person, interaction type, topics, sentiment, decisions, commitments, issues or risks, sensitivity and scope. The answer key MUST also include the question set, with at least 60 questions, agreed answers and source references, including the reference six-week question, and MUST record seeded backends and expected connector-test results for each item. (src: SYN-KEY-01 to SYN-KEY-06 @ Synthetic Data Specification v1.3; NFR-AI-07 @ Non-Functional Specification v1.5)
- **FR-023**: The data-writing process MUST give the AI writer only the plan entry, sender and recipient voice profiles, earlier thread context, relevant world facts and safety rules; threads MUST be written in order and prompts, model settings, source facts, safety decisions, outputs and hand-edits MUST be retained in a traceable audit trail. The writing AI MUST be separate from the hub assistant, use no real client material as a style sample, and regenerate or hand-edit failed items with a logged change. AI-generated synthetic opinion fields and writing outputs MUST receive named-person review and approval before use or storage. (src: SYN-GEN-01 to SYN-GEN-07 @ Synthetic Data Specification v1.3)
- **FR-024**: Each pack MUST have a version, and a showcase MUST identify the version used. Tier 1 changes after sign-off and world-fact or organisation re-checks MUST trigger the source-defined fresh review and re-check schedule. (src: SYN-VER-01 to SYN-VER-03 @ Synthetic Data Specification v1.3)

### Non-Functional Requirements

- **NFR-001**: Rebuilding the pack with the same configuration and seed MUST yield identical pack content. (src: SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5)
- **NFR-002**: All test data in the pack and seeds MUST be synthetic; no production data may be used. (src: NFR-SEC-D07, NFR-INT-10 @ Non-Functional Specification v1.5; SYN-SAF-01, SYN-SAF-09, SYN-SAF-11 @ Synthetic Data Specification v1.3)
- **NFR-003**: Mock seeds MUST remain simulation-only and MUST NOT be deployed to a client environment or treated as proof of real-service access enforcement. (src: NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; SIM-MCK-16, SIM-MCK-18 @ Integration Simulation Specification v1.5)

### Key Entities

- **Synthetic data pack**: The coherent set of synthetic records, communications, public facts and expected results used for demonstration and testing. **Source**: SYN-PRN-04, SYN-PRN-09 @ Synthetic Data Specification v1.3.
- **Synthetic person**: An invented individual with work-related attributes; their identity and role must pass the source-defined screening and safety rules. **Source**: SYN-SAF-01, SYN-SAF-02 @ Synthetic Data Specification v1.3.
- **World fact**: A published fact about a real organisation, place, policy or public process, recorded with its source and check date. **Source**: SYN-SAF-05 @ Synthetic Data Specification v1.3.
- **Mock seed**: The pack-derived form for a data-holding mock, carrying the pack version and item access metadata. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ Synthetic Data Specification v1.3.
- **Answer key and question set**: Test-only expected answers and their sources for known assistant-mock questions. **Source**: SYN-SEED-06, SYN-KEY-04 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Rebuilding from the same configuration and seed produces identical pack content. (src: SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5)
- **SC-002**: 100% of mock services that hold data have a seed tied to the current pack version; seed item counts match the pack, with only specified fault fixtures excluded from normal volume counts. (src: SYN-SEED-01, SYN-SEED-04, SYN-SEED-05 @ Synthetic Data Specification v1.3; SYN-CHK-15, SYN-CHK-19 @ Synthetic Data Specification v1.3)
- **SC-003**: 100% of generated names pass the required office-holder screening, no prohibited identifiers or real contact details are present, and every produced item is marked as simulated data. (src: SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10 @ Synthetic Data Specification v1.3; SYN-CHK-01 to SYN-CHK-03, SYN-CHK-11 @ Synthetic Data Specification v1.3; F-003 user brief @ task input v1, 2026-12-01)
- **SC-004**: Pack volumes and distributions are within 5% of the values specified for the pack. (src: SYN-CHK-08 @ Synthetic Data Specification v1.3)
- **SC-005**: A reviewer can trace every real published fact to a recorded source and check date, and can complete the required review of organisation names and storylines before the showcase. (src: SYN-SAF-05, SYN-SAF-12 @ Synthetic Data Specification v1.3)

## Assumptions

- **A-01 — F-002 dependency**: Mock seed-loading and reset behavior is already supplied by F-002. F-003 provides pack and seed content and does not add a second loader. (src: F-003 user brief @ task input v1, 2026-12-01; SIM-MCK-15 @ Integration Simulation Specification v1.5)

## Scope coverage (governed-sdd)

| Baseline requirement ID | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope items |
|---|---|---|---|
| SYN-PRN-01 | Covered | FR-001; Story 1 scenario 1 | - |
| SYN-PRN-02 | Covered | FR-015; Story 1 scenario 8 | - |
| SYN-PRN-03 | Covered | FR-002; Story 1 scenario 1 | - |
| SYN-PRN-04 | Covered | FR-002 and FR-022; Story 1 scenario 1 | - |
| SYN-PRN-05 | Covered | FR-016; Story 1 scenario 9 | - |
| SYN-PRN-06 | Covered | FR-004 to FR-006; Story 1 scenarios 2 to 7 | - |
| SYN-PRN-07 | Covered | FR-003 and NFR-001; Story 1 scenario 1 | - |
| SYN-PRN-08 | Covered | FR-017; Story 1 scenario 7 | - |
| SYN-PRN-09 | Covered | FR-007; Story 2 scenario 2 | - |
| SYN-PRN-10 | Covered | FR-014; Story 2 scenario 6 | - |
| SYN-SAF-01 | Covered | FR-004; Story 1 scenario 2 and 5 | - |
| SYN-SAF-02 | Covered | FR-004; Story 1 scenario 2 | - |
| SYN-SAF-03 | Covered | FR-005; Story 1 scenario 3 | - |
| SYN-SAF-04 | Covered | FR-005; Story 1 scenario 3 | - |
| SYN-SAF-05 | Covered | FR-002; Story 1 scenario 1 and 3 | - |
| SYN-SAF-06 | Covered | FR-004 and FR-012; Story 1 scenario 6 | - |
| SYN-SAF-07 | Covered | FR-005; Story 1 scenario 3 | - |
| SYN-SAF-08 | Covered | FR-005; Story 2 scenario 6 | - |
| SYN-SAF-09 | Covered | FR-004; Story 1 scenario 5 | - |
| SYN-SAF-10 | Covered | FR-006; Story 1 scenario 4 | - |
| SYN-SAF-11 | Covered | FR-010; Story 1 scenario 5 | - |
| SYN-SAF-12 | Covered | FR-017; Story 1 scenario 7 | - |
| SYN-ORG-01 | Covered | FR-018; Story 1 scenario 1 | - |
| SYN-ORG-02 | Covered | FR-018; Story 1 scenario 1 | - |
| SYN-ORG-03 | Covered | FR-018; Story 1 scenario 1 | - |
| SYN-ORG-04 | Covered | FR-018; Story 1 scenario 1 | - |
| SYN-PPL-01 | Covered | FR-012; Story 2 scenario 7 | - |
| SYN-PPL-02 | Covered | FR-012; Story 2 scenario 7 | - |
| SYN-PPL-03 | Covered | FR-012; Story 2 scenario 7 | - |
| SYN-PPL-04 | Covered | FR-012 and FR-015; Story 1 scenario 8 | - |
| SYN-PPL-05 | Covered | FR-012 and FR-016; Story 1 scenario 9 | - |
| SYN-PPL-06 | Covered | FR-012; Story 2 scenario 7 | - |
| SYN-TIM-01 | Covered | FR-019; Story 2 scenario 4 | - |
| SYN-TIM-02 | Covered | FR-019; Story 2 scenario 4 | - |
| SYN-TIM-03 | Covered | FR-019; Story 2 scenario 4 | - |
| SYN-MSY-01 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-02 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-03 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-04 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-05 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-06 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-07 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-08 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-09 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-10 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-11 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-MSY-12 | Covered | FR-020 and FR-016; Story 1 scenarios 8 to 9 | - |
| SYN-MSY-13 | Covered | FR-020 and FR-016; Story 1 scenarios 8 to 9 | - |
| SYN-MSY-14 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-EXT-01 | Covered | FR-011; Story 2 scenario 6 | - |
| SYN-EXT-02 | Covered | FR-011; Story 2 scenario 6 | - |
| SYN-EXT-03 | Covered | FR-011; Story 2 scenario 6 | - |
| SYN-EXT-04 | Covered | FR-011; Story 2 scenario 6 | - |
| SYN-EXT-05 | Covered | FR-021; Story 2 scenario 8 | - |
| SYN-SEED-01 | Covered | FR-008; Story 2 scenario 1 | - |
| SYN-SEED-02 | Covered | FR-008; Story 2 scenario 5 | - |
| SYN-SEED-03 | Covered | FR-008 and FR-019; Story 2 scenario 4 | - |
| SYN-SEED-04 | Covered | FR-008; Story 2 scenario 1 | - |
| SYN-SEED-05 | Covered | FR-008; Story 2 scenario 2 | - |
| SYN-SEED-06 | Covered | FR-009 and FR-022; Story 2 scenario 3 and 9 | - |
| SYN-KEY-01 | Covered | FR-022; Story 1 scenario 1 | - |
| SYN-KEY-02 | Covered | FR-022; Story 1 scenario 1 | - |
| SYN-KEY-03 | Covered | FR-022; Story 1 scenario 1 | - |
| SYN-KEY-04 | Covered | FR-009; Story 2 scenario 3 | - |
| SYN-KEY-05 | Covered | FR-022; Story 2 scenario 9 | - |
| SYN-KEY-06 | Covered | FR-022; Story 2 scenario 7 | - |
| SYN-GEN-01 | Covered | FR-023; Story 1 scenario 1 | - |
| SYN-GEN-02 | Covered | FR-023; Story 1 scenario 8 | - |
| SYN-GEN-03 | Covered | FR-023; Story 1 scenario 1 | - |
| SYN-GEN-04 | Covered | FR-023; Story 1 scenario 1 | - |
| SYN-GEN-05 | Covered | FR-023; Story 1 scenario 1 | - |
| SYN-GEN-06 | Covered | FR-023; Story 1 scenario 1 | - |
| SYN-GEN-07 | Covered | FR-023; Story 1 scenario 8 | - |
| SYN-CHK-01 | Covered | FR-004; Story 1 scenario 2 | - |
| SYN-CHK-02 | Covered | FR-004; Story 1 scenario 6 | - |
| SYN-CHK-03 | Covered | FR-006; Story 1 scenario 4 | - |
| SYN-CHK-04 | Covered | FR-002 and FR-022; Story 1 scenario 1 | - |
| SYN-CHK-05 | Covered | FR-002 and FR-019; Story 1 scenario 1 | - |
| SYN-CHK-06 | Covered | FR-002 and FR-012; Story 2 scenario 7 | - |
| SYN-CHK-07 | Covered | FR-012; Story 2 scenario 7 | - |
| SYN-CHK-08 | Covered | FR-002 and SC-004; Edge case volume check | - |
| SYN-CHK-09 | Covered | FR-020; Story 1 scenario 8 | - |
| SYN-CHK-10 | Covered | FR-022; Story 1 scenario 1 | - |
| SYN-CHK-11 | Covered | FR-004; Story 1 scenario 5 | - |
| SYN-CHK-12 | Covered | FR-013; Story 2 scenario 7 | - |
| SYN-CHK-13 | Covered | FR-013; Story 2 scenario 7 | - |
| SYN-CHK-14 | Covered | FR-013; Story 2 scenario 7 | - |
| SYN-CHK-15 | Covered | FR-008 and SC-002; Story 2 scenario 1 | - |
| SYN-CHK-16 | Covered | FR-007; Story 2 scenario 2 | - |
| SYN-CHK-17 | Covered | FR-014; Story 2 scenario 6 | - |
| SYN-CHK-18 | Covered | FR-014; Story 2 scenario 6 | - |
| SYN-CHK-19 | Covered | FR-008; Story 2 scenario 2 | - |
| SYN-VER-01 | Covered | FR-024; Story 2 scenario 1 | - |
| SYN-VER-02 | Covered | FR-024; Story 1 scenario 7 | - |
| SYN-VER-03 | Covered | FR-024; Story 1 scenario 7 | - |
| Names of real people, real mail domains, production data; a second seed loader | Out of scope | FR-004 and FR-010 exclude the prohibited data; FR-008 uses F-002 loader behavior. | F-003 intentionally builds pack and seed content, not real identities, real domains, production data or a second loader. |
| Loading data into a tenant or live system | Out of scope | FR-010 and NFR-003 keep seeds simulation-only. | Showcase loading and live tenant use remain outside F-003; F-002 and pilot-readiness work carry mock and sandbox behavior. |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Synthetic-data maintainer | Prepares and reviews the pack and its safety evidence. **Source**: SYN-PRN-08 @ Synthetic Data Specification v1.3. | Synthetic records only; respects each record's scope and sensitivity. |
| Mock-service maintainer | Uses the seed corresponding to their data-holding mock and validates pack alignment. **Source**: SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3. | Seed metadata identifies the responsible person, scope, sensitivity and permitted viewers; it does not grant access. |
| Domain reviewer | Reviews source facts, name-screening evidence and storylines before showcase use. **Source**: SYN-SAF-05, SYN-SAF-12 @ Synthetic Data Specification v1.3. | Review access is limited to the synthetic pack and evidence required by SYN-SAF-12. |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Organisation names, places, published policies and public processes | public | Synthetic pack content | No |
| Invented people and work details | general-personal | Synthetic pack content | Yes; invented individuals only |
| Opinion fields about invented people | opinion | Synthetic pack content, where specified | Yes; invented individuals only |
| Pack items with sensitive or restricted content | sensitive or restricted, as classified in the baseline | Synthetic pack content, where specified | May be |
| Seed item scope, sensitivity, responsible person and permitted viewers | security, plus the classification of the seeded item | Seed content | May identify an invented person |
| Answer key and expected results | general, general-personal or opinion as applicable; test-only | Synthetic pack support content | May reference invented people |

Every seed item carries scope and sensitivity from creation. Content keeps the classification assigned by the approved baseline; this feature does not change access rules or sensitivity settings. (src: SYN-SEED-02 @ Synthetic Data Specification v1.3; FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; DC-01, DC-03, DC-06, DC-09 @ Data Classification and Privacy Standard v2.4.0)

**Source**: The data classes and handling rules are from the Data Classification and Privacy Standard v2.4.0; seed access metadata is from SYN-SEED-02 @ Synthetic Data Specification v1.3.

## Integration touchpoints

State what is exchanged and with which system (catalogue ID). Do not say how; that is the plan.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Approval owner and gate | Live in which release? |
|---|---|---|---|---|---|---|
| Identity mock (SYS-001) | CON-01 | Pack to seed | Users, groups, memberships and joiner-mover-leaver cases | general-personal | Baseline classification; no new approval | Simulated only |
| Mail mock (SYS-002) | CON-02 | Pack to seed | Seed mailboxes, messages and attachments | general, general-personal, sensitive | Baseline classification; no new approval | Simulated only |
| Calendar mock (SYS-021) | CON-03 | Pack to seed | Seeded meetings and attendees | general, general-personal | Baseline classification; no new approval | Simulated only |
| Teams mock (SYS-003) | CON-04 | Pack to seed | Notifications, meetings and transcripts | general | Baseline classification; no new approval | Simulated only |
| Documents mock (SYS-004) | CON-05 | Pack to seed | Files, folders, scope and sensitivity metadata | general, sensitive, restricted | Baseline classification; no new approval | Simulated only |
| Notes mock (SYS-005) | CON-06 | Pack to seed | Seeded notebook pages | general, sensitive, opinion | Baseline classification; no new approval | Simulated only |
| Workbooks mock (SYS-022) | CON-07 | Pack to seed | Seeded spreadsheets and tables | general, general-personal | Baseline classification; no new approval | Simulated only |
| Records mock (SYS-006) | CON-08 | Pack to seed | Hub records and access metadata | general, general-personal, opinion, sensitive, restricted, security | Baseline classification; no new approval | Simulated only |
| Flows mock (SYS-007) | CON-09 | Pack to seed | Seed flow-run cases and scripted events | general | Baseline classification; no new approval | Simulated only |
| Reports mock (SYS-008) | CON-10 | Pack to seed | Seed report rows and viewer rules | general, sensitive | Baseline classification; no new approval | Simulated only |
| Assistant mock (SYS-009) | CON-11 | Pack to answer-key seed | Known questions, expected answers and sources | general, general-personal, sensitive, restricted | Baseline classification; no new approval | Simulated only |
| Audit and labels mock (SYS-010) | CON-12 | Pack to seed | Audit events and sensitivity-label cases | security | Baseline classification; no new approval | Simulated only |
| Public directory and policy feeds mock (SYS-013) | CON-15 | Pack to seed | Public contacts, policy items and consultation changes | public | Baseline classification; no new approval | Simulated only |
| Consultation and submissions portal mock (SYS-023) | CON-16 | Pack to seed | Consultation submissions and receipts | public | Baseline classification; no new approval | Simulated only |
| Approved enterprise system mock (SYS-014) | CON-17 | Pack to seed | Project records and status changes | class set at product approval; pending | Product owner; approve at G3 | Simulated only |
| Assistant client mock (SYS-018) | CON-18 | Question set to seed | Named-user questions and write attempts | general, sensitive | Baseline classification; no new approval | Simulated only |
| Dynamics 365 mock (SYS-015) | CON-19 | Pack to seed | Overlapping accounts and contacts | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Power Apps mock (SYS-024) | CON-20 | Scripted calls to seed | Named-user hub-action calls | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Power Pages mock (SYS-019) | CON-21 | Pack to seed | Invented consultation submissions | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Azure integration messaging mock (SYS-020) | CON-22 | Pack to seed | Event messages, duplicate and malformed cases | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| SaaS product mock (SYS-017) | CON-23 | Pack to seed | Records and webhook events | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Data warehouse mock (SYS-016) | CON-24 | Pack-derived rows | Scoped and sensitivity-labelled records plus filter plants | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Database mock (SYS-025) | CON-25 | Pack to seed | Project and site reference rows | data classes not yet approved | Product owner; approve at G3 | Simulated only |
| Reporting tool mock (SYS-026) | CON-26 | Pack-derived rows | One executive report's audience-scoped rows | data classes not yet approved | Product owner; approve at G3 | Simulated only |

**Exceptions**: Security monitoring (SYS-011 / CON-13) and privileged access (SYS-012 / CON-14) receive scripted events and requests but are explicitly exempt from seed files by the baseline, because they are the only exceptions to SYN-SEED-01.

**Source**: SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-MCK-15 @ Integration Simulation Specification v1.5; integration-catalogue.yaml v2.7.0.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-D07 | Pack and seed contents are test data and must be synthetic. (src: NFR-SEC-D07 @ Non-Functional Specification v1.5) |
| NFR-INT-09 | The pack supplies seeds for mock services used in development and integration testing. (src: NFR-INT-09 @ Non-Functional Specification v1.5) |
| NFR-INT-10 | Mock seeds must not introduce real data or be deployed to a client environment. (src: NFR-INT-10 @ Non-Functional Specification v1.5) |
| NFR-INT-11 | Mock seed behavior is early warning only; it is not evidence that real services enforce access rules. (src: NFR-INT-11 @ Non-Functional Specification v1.5) |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | No | **Inferred**: no new user surface is added; the feature supplies data to existing mocks. (src: F-003 user brief @ task input v1, 2026-12-01) |
| Scores, ranks, profiles or records opinion about a person | Yes | Synthetic opinion fields are in scope. Complete the privacy and automated-decision assessment (D12) before G3; no applicability decision is made here. (src: SYN-SAF-08 @ Synthetic Data Specification v1.3; DC-09 @ Data Classification and Privacy Standard v2.4.0) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | Supplies seeds to existing data-holding mocks for catalogue backends; no connector is added. Confirm each target connector's D11 specification is already available before G3. (src: SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-MCK-15 @ Integration Simulation Specification v1.5) |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use. (src: F-003 user brief @ task input v1, 2026-12-01; SYN-SAF-11 @ Synthetic Data Specification v1.3) |
| The web app would call a service directly, not through the backend-for-frontend | No | No web-app call is introduced. (src: F-003 user brief @ task input v1, 2026-12-01) |
| Sends anything to a person or system outside the organisation | No | No outbound communication or external call. (src: SYN-SAF-11 @ Synthetic Data Specification v1.3) |
| Adds an AI behaviour, source or agent | Yes | FR-023 defines a data-writing AI with prompts, model settings and regeneration; complete the E09 AI feature-safety assessment before G3. (src: FR-023 @ Feature Specification v1, 2026-12-01; SYN-GEN-01 to SYN-GEN-07 @ Synthetic Data Specification v1.3) |
| Adds a licence, service or usage charge | No | No new licence, service or usage charge is identified. (src: F-003 user brief @ task input v1, 2026-12-01) |
| Touches a regulatory obligation | Yes | Potential rows are REG-001, REG-002, REG-003 and REG-004. The compliance owner has not decided whether or how they apply; the draft overlay remains **To confirm** and this spec makes no applicability decision. (src: domain-overlay-applicability.md v2.4.0; DC-09 @ Data Classification and Privacy Standard v2.4.0) |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| D-001 | Approved decision | No phone values are generated until ACMA fictional-use ranges are recorded in the world facts file with source and check date; the field is marked incomplete. | Product owner / synthetic-data owner | Generation |
| D-002 | Approved decision | The pack may be used for development and testing now. Client showcase use requires Evoenergy's nominated reviewer to confirm organisation names and storylines under SYN-SAF-12; the reviewer is still to be named and is checked at F-036 pilot readiness. | Evoenergy reviewer / compliance owner | F-036 pilot readiness |
| P-01 | Proposal | Add the source-defined terms "synthetic data pack", "mock seed" and "mock service" to the approved glossary if their owners confirm them. | Glossary term owners | Before G3 |

### Proposed terms

| Term | Proposed use | Source |
|---|---|---|
| Synthetic data pack | Use as named in the baseline for the related synthetic records and expected results. | SYN-PRN-09 @ Synthetic Data Specification v1.3 |
| Mock seed | Use for the pack-derived data form provided to a data-holding mock. | SYN-SEED-01 @ Synthetic Data Specification v1.3 |
| Mock service | Use for the existing simulated backend service. | SIM-MCK-15 @ Integration Simulation Specification v1.5 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Synthetic data pack | Not listed; proposal only |
| Mock seed | Not listed; proposal only |
| Mock service | Not listed; proposal only |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-003 brief, 2026-12-01 | Not a file |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `0b2cf4e2b592` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)

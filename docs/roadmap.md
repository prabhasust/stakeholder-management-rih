# Product roadmap

**Source (current task):** Wave names, goals, feature IDs and titles are from the current request; each one-line outcome restates the supplied title without adding scope.

## Wave W1: Foundation (Release F)
**Goal (Source: current task):** A running skeleton with sign-in, the access model, the record and document stores, and the connector and mock frameworks.

### Foundation
- [x] F-001 Repository skeleton and delivery pipeline: Establish the repository skeleton and delivery pipeline. Deliberately leaves runnable placeholders and the installed delivery workflow/branch protection for later hand-off.
- [ ] Install and verify the delivery pipeline and branch protection (proposed): Apply the proposed CI workflow and required checks, then verify the branch rule as a person.
- [x] F-002 Connector framework and mock framework: Provide the shared connector and mock frameworks. Deliberately leaves backend-specific connectors and mocks, live or sandbox certification, and a shared Australian mock host out of scope.
- [x] F-003 Synthetic data pack and seed loader: Provide the synthetic data pack and seed loader. Deliberately leaves the Local pack scale, office-holder screening, the ACMA phone-range decision and the client showcase reviewer for later work.
- [ ] Complete deferred Local pack scale and checks (proposed): Add the 10-organisation, 40-person, 150-interaction Local pack, source-volume reconciliation and real office-holder screening.
- [ ] Record synthetic-backend processing locations (proposed): Resolve the 12 SYS catalogue processing locations in the human-owned integration catalogue and rerun strict residency evidence.
- [ ] Person-run sandbox parity and live-certification evidence (proposed): Rerun the connector and mock contract, fault and mode-equivalence cases in sandbox; live remains unavailable until later D11 certification and approval.
- [ ] Shared Australian mock-host decision (proposed): Approve residency and provision the shared host only after F-002's local suite is complete.

### Features
- [ ] F-004 Sign-in with Entra ID: Provide sign-in with Entra ID. (review: replaces F-012's mock-token caller verifier and test hub-user list; the job-control interface needs a verifier that reports its kind.)
- [ ] F-005 Record store connector and data model: Provide the record store connector and data model.
- [ ] F-006 Access model: Provide the access model. (review: replaces F-012's test role check for hub administrator.)
- [ ] F-007 Document store connector: Provide the document store connector.
- [ ] F-008 Audit, labels, security monitoring and privileged access: Provide audit, labels, security monitoring and privileged access. (review: replaces F-012's audit log, elevation and CON-13 support-alert doubles; must set audit class `security` and refuse targets with no Australian location.)
- [ ] F-009 Joiners, movers and leavers: Provide joiner, mover and leaver capabilities.
- [ ] F-010 Web app shell: Provide the web app shell.
- [ ] F-011 Azure hosting as code: Provide Azure hosting as code. (review: F-002 revealed that the shared Australian mock host, its residency approval and release evidence belong to this feature; F-012 adds durable run history and held-aside stores (DEC-F012-02), recovery time and region (NFR-AVL-04), and `/health/ready` reachable only from the private network.)
- [x] F-012 Background service and scheduled work: Provide background service and scheduled work. Simulated mode only: one synthetic test job, in-memory stores, test stand-ins for sign-in, roles, elevation, audit log and support alerts; sandbox runs, real CON-09 limits, durable restart and the live-ready Power Automate interface check deliberately left out.
- [ ] Hold-aside condition for business jobs (proposed): No business job may use hold-aside until DEC-F012-02 (durable stores) closes at F-011 G3, because held-aside items keep content with no time limit (constitution P20).
- [ ] Person-run F-012 sandbox evidence (proposed): Run CON-09 contract tests against Evo-Sim, set the real request and time limits (DEC-F012-01), run the request usage report (SC-005) and the IT-77 sandbox leg, and run Spectral on the four contract files.
- [ ] Human-owned file changes from F-012 (proposed): Add the `product-code-never-imports-stand-ins` rule to `.dependency-cruiser.cjs`, and decide with an ADR whether `js-yaml` is declared as a dev dependency (used by `tests/support/contract-shape.ts`).

## Wave W2: MVP / Pilot
**Goal (Source: current task):** The MVP functions of FS section 6, usable end to end in simulated mode and ready for sandbox testing.

### Foundation
- [ ] F-013 Record screens framework: Provide the record screens framework.

### Features
- [ ] F-014 Stakeholder register and organisation structure: Provide the stakeholder register and organisation structure.
- [ ] F-015 Role lens: Provide the role lens.
- [ ] F-016 Interaction history: Provide interaction history.
- [ ] F-017 Outlook mail and calendar connectors: Provide Outlook mail and calendar connectors.
- [ ] F-018 Capture: Provide capture capability.
- [ ] F-019 Assistant connector and AI controls: Provide the assistant connector and AI controls.
- [ ] F-020 AI capture (inbound): Provide inbound AI capture.
- [ ] F-021 Commitments and obligations: Provide commitments and obligations capabilities.
- [ ] F-022 Issues, positions and message library: Provide issues, positions and a message library.
- [ ] F-023 Risk and escalation register: Provide the risk and escalation register.
- [ ] F-024 Documents and correspondence: Provide documents and correspondence capabilities.
- [ ] F-025 Priority, relationship status and heat map: Provide priority, relationship status and a heat map.
- [ ] F-026 Accountability view: Provide the accountability view.
- [ ] F-027 Dashboards and role-based reporting: Provide dashboards and role-based reporting.
- [ ] F-028 Ask in plain English and Copilot assistant: Provide plain-English questions and a Copilot assistant.
- [ ] F-029 Assistant interface for other assistants: Provide an assistant interface for other assistants.
- [ ] F-030 One-click briefing pack: Provide a one-click briefing pack.
- [ ] F-031 Data quality, stewardship and weekly digest: Provide data quality, stewardship and a weekly digest.
- [ ] F-032 Notifications: Provide notifications.
- [ ] F-033 Migration, import and knowledge capture: Provide migration, import and knowledge capture capabilities.
- [ ] F-034 Administration: Provide administration capabilities.
- [ ] F-035 Activity feed and light social features: Provide an activity feed and light social features.
- [ ] F-036 Pilot readiness: Provide pilot readiness. (review: include person-run sandbox parity, deferred live-certification boundaries, named Evoenergy showcase approval and the deferred Local pack scale revealed by F-002 and F-003; also confirm the copied Power Automate interface (plan OI-02) and run the full IT-127 outside-recipient check from F-012.)

## Wave W3: Remaining connectors
**Goal (Source: current task):** A real connector and a mock for every wave 2 and wave 3 backend, proven in simulated mode. None is switched to live.

### Foundation
- [ ] Redesign generic wider-backend synthetic data for an approved real product (proposed): Trigger at the G3 gate of the feature assigning a real product to a generic backend; redesign objects, fields, operations and answer keys without inventing them beforehand.

### Features
- [ ] F-037 Public feeds and consultation portal connectors: Provide public feeds and consultation portal connectors.
- [ ] F-038 Approved enterprise system connector: Provide the approved enterprise system connector.
- [ ] F-039 Dynamics 365, Power Apps and Power Pages connectors: Provide Dynamics 365, Power Apps and Power Pages connectors.
- [ ] F-040 Azure integration services connector: Provide the Azure integration services connector.
- [ ] F-041 SaaS product connector: Provide the SaaS product connector.
- [ ] F-042 Data warehouse, database and reporting tool connectors: Provide data warehouse, database and reporting tool connectors.
- [ ] F-043 Scenario engine time control (proposed): Carry SIM-RT-08, which F-012 deferred to F-043; F-043 is not on this roadmap yet.

## Sequencing notes
**Source (current task):** W1 establishes the running skeleton and shared identity, access, storage, connector and mock foundations before the remaining W1 capabilities. W2 follows with the MVP/Pilot functions, with F-013 as its prerequisite foundation for the record screens. W3 follows the MVP/Pilot wave to deliver the remaining connectors; its goal requires simulated-mode proof and excludes live mode. F-003 also adds one conditional W3 foundation for redesign when a generic wider backend receives an approved real product.

## Terms used
| Term | Status |
|---|---|
| Stakeholder | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Organisation | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Interaction | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Commitments | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Risk | Source-provided feature label; retained verbatim, not treated as a glossary approval. |

## Sources used
| Path / source | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/roadmap.md` | Repository prompt; no version stated | Not recorded |
| User-provided wave goals and feature sequence in the current request | Current request | N/A (not a repository file) |
| `specs/001-repository-skeleton-and-delivery/spec.md` | Feature F-001 specification | `785aaa6040ab` |
| `specs/001-repository-skeleton-and-delivery/plan.md` | Feature F-001 plan | `d529b20de018` |
| `specs/001-repository-skeleton-and-delivery/tasks.md` | Feature F-001 tasks | `464e62ba82e2` |
| `specs/001-repository-skeleton-and-delivery/analysis.md` | Feature F-001 analysis | `2f05722ccdbf` |
| `specs/001-repository-skeleton-and-delivery/implementation-notes.md` | Feature F-001 implementation hand-off | `01dce79e20a8` |
| `specs/002-connector-framework-and-mock/spec.md` | Feature F-002 specification | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feature F-002 plan | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/tasks.md` | Feature F-002 tasks | `4f4842812d99` |
| `specs/002-connector-framework-and-mock/analysis.md` | Feature F-002 analysis | `fc34c154729f` |
| `specs/003-synthetic-data-pack-and/spec.md` | Feature F-003 specification | `ac05ea7b8117` |
| `specs/003-synthetic-data-pack-and/plan.md` | Feature F-003 plan | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/tasks.md` | Feature F-003 tasks | `7a7fb9fe2d40` |
| `specs/003-synthetic-data-pack-and/analysis.md` | Feature F-003 analysis | `cd2f0800c8b9` |
| `specs/003-synthetic-data-pack-and/implementation-notes.md` | Feature F-003 implementation hand-off | `8a50537217a8` |
| `specs/012-background-service-and-scheduled/analysis.md` | Feature F-012 analysis | Not recorded |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | Feature F-012 implementation hand-off | Not recorded |

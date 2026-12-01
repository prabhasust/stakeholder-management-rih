# Ring-fencing and data residency assessment — F-008

**Status:** Ready for review. Sections 1 to 4 drafted by the agent as findings with evidence. The agent does not state that any obligation is met; the compliance owner decides in section 5.

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Column security | Refusal test |
|---|---|---|---|---|---|---|
| Submit elevation request (API) | UST support administrator | create | none held by default | — | — | TS-ELEV-02c |
| Read one request (API) | Requester (own); compliance reviewer | read | — | `security` | `reason`: requester and reviewer only | TS-RPT-03 |
| End early (API) | Requester | append a step (no row is updated) | — | — | — | TS-ELEV-10 |
| Access report (API; page is F-034) | Compliance reviewer | read | all | `security` | — | TS-RPT-03 |
| Change or delete a record | none | refused | — | — | — | TS-RPT-02 |
| Business records during an elevation (F-009 applies) | UST support administrator | as the role opens | the role's `scopesOpened` only | the role's `levelsOpened` only | as F-006 | TS-ELEV-19 (union), TS-ELEV-20 (the check returns the scopes and levels; F-009 enforces them); F-009 end to end |
| Document labels | Anyone who may see the record | read | record's | record's | — | TS-LBL-04 |
| Security event feed | Client security team (outside the hub) | receive | identifiers and access metadata only | identifiers only | no content fields | TS-EVT-03 |
| Alert channel message | Client security team | receive | rule and identifiers only | — | — | TS-SIEM-09 |

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Counts, totals and "n more" hints do not reveal hidden records | Finding: the report is reviewer-only; no count is shown to others | Access design in plan |
| Error messages do not confirm a hidden record exists | Finding: a request the caller may not see returns 404, not 403 | `contracts/elevation-api.openapi.yaml` |
| Search suggestions and recent items respect access | Not applicable: no search added | — |
| AI answers cite only records the user may open | Not applicable: no AI; audit events never in an AI answer (FR-021) | — |
| Administrators and support staff gain no standing access | Finding: only an approved, hub-checked, in-time elevation answers yes; removal failure does not extend it | TS-ELEV-01, 08, 09; TS-APPR-* |
| Access log and "who saw what" cover the new records | Finding: every elevation step is an event; reads of business records during an elevation are F-006's `record.read` with `adminRole` | TS-ELEV-18; F-006 brief |

## 3. Where the data goes

| Component, store, log, SaaS product or model | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| Dataverse tables | SYS-006; radar Dataverse | `security` | Australia geography | Yes |
| Hub services and connectors | Radar runtime; LIC-007 | `security`, `general` | Workstation/CI now; UST Australian region (decision 6) | Yes |
| SYS-010 | Catalogue 2.7.0 | `general`, `security` (base branch, OD-5) | "confirm tenant location; must be Australia" | To confirm before sandbox and live |
| SYS-011 | Catalogue 2.7.0 | `security` (and `general` on the base branch) | "client to confirm" | Unknown; connector cannot be enabled until recorded as Australia |
| SYS-012 | Catalogue 2.7.0 | `security` | "client to confirm" | Unknown; same rule |
| Mocks | Radar "Mock services" | synthetic | Loopback | Yes |

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| RF-01 | Medium | The residency of SYS-011 and SYS-012 is unknown; live use is blocked until each is recorded as Australia | FR-027; NFR-ARC-02 | catalogue entries |
| RF-02 | Medium | Approver membership is taken from the tool until F-009 reads the directory | FR-003; D-APR | research R-08; T-PAM-04 |
| RF-03 | Low | All access-rule results in this feature come from mocks and are early warning only | NFR-INT-11 | test strategy |
| RF-04 | Low | The `general` class for label identifiers to SYS-010 is on the base branch, not yet in this branch | FR-019, FR-027; OI-3 | OD-5 |

## 5. Decision (compliance owner only)

- Ring-fencing rules version used:
- Obligations considered (REG IDs): REG-001, REG-002, REG-003, REG-006 (`applies`); REG-004, REG-005 (`to_confirm`)
- Conditions:
- Decision:
- Name and date:

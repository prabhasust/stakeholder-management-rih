# Ring-fencing and residency assessment (D14) — F-025

**Ready for review.** Drafted by the agent; the compliance owner and the security lead decide. Spec governance flag
"adds a surface where a record can be seen": Yes.

## Surfaces added (list `RELATIONSHIP_SURFACES` in `tests/security/ring-fencing-surfaces.ts`, `builtBy: "F-025"`, CR-F025-01 part D)

| Surface id | Door / place | Rule applied | Test |
|---|---|---|---|
| `relationship-assessments` | `getStakeholderAssessments` (pill, header fact, latest, history, trend) | F-006 read as the user; 404 one body; opinion only to holders; one access-log entry | TS-03, TS-04, TS-05, TS-06 |
| `relationship-record` | `recordAssessment`, `refuseAssessmentChange`, `refuseAssessmentDelete` | stakeholder read as the user first (404 one body); owner rule + profile; append-only | TS-07, TS-08 |
| `relationship-priority` | `listPriority` (rows, positions, `total`, filters) | over stakeholders and assessments read as the user; holders only | TS-03, TS-04, TS-13 |
| `relationship-map` | `getPriorityMap` (points, counts, members) | as `relationship-priority` | TS-03, TS-04, TS-14 |
| `relationship-heat-map` | `getHeatMap` | counts over people the user may open; organisations the user may open | TS-03, TS-04, TS-15 |
| `relationship-heat-cell` | `listHeatMapCell` | as `relationship-heat-map`; hidden organisation → empty | TS-03, TS-15 |
| `relationship-needs-attention` | `listNeedsAttention` and Home's row | over stakeholders, links and interactions read as the user; status reason holders only | TS-03, TS-04, TS-16, TS-23 |
| `relationship-settings` | `getRelationshipSettings` and the three changes | configuration; writes hub administrator only | TS-12 |
| `register-relationship-status` | `listStakeholders` chip and filter (CR-F025-03) | F-014's rule unchanged; status only to holders; filter 400 for non-holders | TS-20 |

No new surface bypasses F-006. No store aggregate or service identity is used for a user-facing count (P6, P7).

## Fail closed

- Missing or unreadable sensitivity: F-006 treats it as most restrictive (P7), unchanged.
- Missing hidden-field settings: F-006 hides every opinion field (`noAccess`, **Observed** `user-access.ts:44`), so the
  caller is a non-holder.
- Missing assignment facts: `owned-stakeholder-assessment` grants nothing.
- Missing or unreadable weights, attention statuses or stale days: `settingsReady: false`, nothing ordered or flagged.

## Residency

| Component | Where | In Australia? |
|---|---|---|
| Relationship screens | browser, loopback; hosted F-011 | Yes (local) |
| Relationship doors | backend, loopback; hosted F-011 | Yes (local) |
| CON-08, records mock | loopback; Dataverse per catalogue (SYS-006) | Yes |
| Pack, answer key, CI | F-001 pipeline | As approved |

No new region, service or model.

## For the compliance owner and security lead

Confirm that the surfaces above meet FS-ACC-03, FS-ACC-04 and FS-ACC-05 (OI-F025-03). Interim: the same default as
F-023's OI-F023-03 (F-051's interim, flagged for the compliance owner); **not recorded as confirmed**.

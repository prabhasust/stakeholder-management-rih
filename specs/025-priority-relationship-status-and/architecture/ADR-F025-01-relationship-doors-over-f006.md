# ADR-F025-01 — Relationship doors in the backend-for-frontend, over F-006, worked out over rows read as the user

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-007, FR-009 to FR-019; constitution P3, P6, P7;
research R-01, R-02, R-07, R-10.

## Context
F-025's views (priority order, map points, heat-map cells, needs-attention reasons, relationship status) are derived
from assessments, assignments, links and interactions. The record store has no aggregate a user may call
(`RecordStorePort`, **Observed**); its only count is for a service identity (RS-17). Every count must be over records
the user may open (FR-019), and every opinion value must reach only column-profile holders (FR-007).

## Decision
- One contract, `relationship-bff.openapi.yaml` (13 operations: 7 read, 6 write), in `services/bff`, following F-013's
  record-door conventions and F-006's read and change sequences.
- Every view is worked out in `services/bff/src/relationships/*` from rows read **as the signed-in user** through F-014's
  register reader, capped at 1,000 rows per table, `complete: false` beyond.
- Relationship status is never stored: one function, `latestAssessmentOf`, decides the latest assessment (R-03).
- A caller without the column profile (decided by F-006 `hiddenFieldsOf`, no role name) gets `assessmentAccess: false`
  and no assessment is read for them.
- The priority score is worked out per request and never returned; the stored `priorityScore` is never written or read
  (R-04, A-03).

## Consequences
- No new table, column, service identity, package or external call.
- Reads grow with the number of assessments; at 600 (Local and Pilot packs) a view reads at most 6 assessment pages.
  The 9,000-row load data set is F-036's (OI-F025-06).
- Later features (F-015 role lens, F-027 dashboard, F-030 briefing, F-031 digest) reuse `relationship-status.ts`,
  `latest-assessment.ts` and `needs-attention.ts` instead of reading assessments themselves.

## Alternatives
- F-013's generic record doors: no derived views, and they would expose assessment rows to change.
- A stored relationship status on each stakeholder: a second definition, a second write, its own column security.
- Store aggregates or the count-only service identity: a count over rows the user may not open (P6, P7).

# plan gate feedback #1

F-027 plan gate (G3) returned by the coordinator under DLG-001, 10 Dec 2026, for the one blocking finding.

Fix with option 1 (the one consistent with the approved spec FR-010 and the plan's own P7 claim): the hub's second check re-reads the current scope, sensitivity and state of every report row's record id as the viewer, at the moment of the request (batched with whereIn 100, through F-006 listRecords or readOne, which apply canSee live). Drop any row the store no longer returns. This covers figures, drill-through, export and the board pack. Add a failing-first test: a record's level is raised (and another moved to a scope the viewer lacks) after the reporting seed's refresh; the viewer's figures, drill-through, export and pack then show nothing of either. Update data-model.md 4.3, threat-model.md (remove the residual lag risk), plan.md P7 and "Access design", and count the extra store calls in the store-call budget for each view (quick checks only, WVR-PERF-01). Option 2 (accepting the lag) is not taken: it weakens an access control and is the product owner's decision as security lead, not the coordinator's.

Spec changes SCH-01 to SCH-05 are accepted (they narrow, add nothing): no embedded report in any mode; theme-file wording; no organisation name or responsible-person id in report rows; CON-12 not used; status line.

Also fix the review's worth-fixing items in the plan documents. Keep Q1 option A (general and sensitive only; OI-09 with the product owner). Screens per design-system.md section 12 and concept 04, theme v3 with the owner palette.

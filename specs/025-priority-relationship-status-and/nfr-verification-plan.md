# NFR verification plan (D05) — F-025

**Ready for review.** Each NFR the spec references, how it is met and how it is verified. Speed checks follow waiver
WVR-PERF-01 (approved 9 Dec 2026): quick checks inside the feature; the 95% measure over many loads in the end-to-end
performance pass before F-036.

| NFR | Target | How met | Verified by | Evidence kind |
|---|---|---|---|---|
| NFR-PERF-02 (NFR-001) | pages ≤ 3 s for 95% | store-call budgets below; only needed fields read; caps; non-holders read no assessment | TS-33 quick loads + planted delay; 95% at the end-to-end pass (WVR-PERF-01) | simulated, quick |
| NFR-PERF-01 | 200 concurrent users | not measured here | F-036 | carried |
| NFR-UX-01, 05, 06 (NFR-002) | WCAG 2.1 AA; keyboard; responsive | shared parts; table twins; arrow keys; one-column forms | TS-24, TS-25 | automated + review |
| NFR-UX-03, 04 | contrast; colour never alone | status tokens; icon and word | TS-29, TS-22 | automated |
| NFR-UX-07 | theme from tokens | no literal | TS-30 | lint |
| NFR-UX-09, 10 | plain English; busy/unavailable told, input kept | UI-06; F-013 messages | TS-32, TS-26 | automated |
| NFR-PRV-04 | opinion column-secured and logged | F-006 hidden fields; access log | TS-05, TS-06 | simulated (sandbox: a person) |
| NFR-RF-01 | ring fence on every surface | F-006 reads as the user; surfaces listed | TS-03, TS-04 | simulated |
| NFR-DAT-01 | change history ≥ 7 years | store audit (F-005 FR-028) | TS-28 | contract |
| NFR-DAT-06 | validation | input schema + reasons | TS-09 | system |
| NFR-SEC-D07 | synthetic data | pack only | TS-34 | integration |
| NFR-INT-09, 10, 11 | mocks with no tenant; evidence from real services | offline config; sandbox file for a person | TS-37, TS-27 | simulated |

## Store-call budgets per door (Local pack; upper bounds; counted in the system suite)

A "store call" is one CON-08 request (one page of a list). Caps: 10 pages per table read (1,000 rows).

| Door | Budget | Breakdown |
|---|---|---|
| `getStakeholderAssessments` | ≤ 6 | stakeholder 1; owner facts 1; assessments ≤ 2 (200 cap); hub user names 1; setting 0; access log not counted |
| `recordAssessment` | ≤ 8 | stakeholder 1; assignments 1; create 1 (+1 read-back on a repeated id); assessments ≤ 2; names 1; (+1 change-log write, F-006, not counted) |
| `refuseAssessmentChange`, `refuseAssessmentDelete` | ≤ 1 | stakeholder 1 |
| `listPriority` | ≤ 42; ≤ 62 with `role` | weights 1; people ≤ 10; organisations ≤ 10; assessments ≤ 10; assignments ≤ 10; names 1; role: links and interactions ≤ 20 |
| `getPriorityMap` | ≤ 41; ≤ 61 with `role` | as `listPriority` without names |
| `getHeatMap`, `listHeatMapCell` | ≤ 30; ≤ 60 with `owner` and `role` | people ≤ 10; organisations ≤ 10; assessments ≤ 10; owner: assignments ≤ 10; role ≤ 20 |
| `listNeedsAttention` | ≤ 62 | settings 2; people ≤ 10; organisations ≤ 10; contact links and interactions ≤ 20; assignments ≤ 10; assessments ≤ 10 (holders only) |
| `getRelationshipSettings` | ≤ 3 | three setting rows |
| settings changes | ≤ 5 | row 1; write 1; read back 3 |
| `listStakeholders` (CR-F025-03) | F-014 budget + ≤ 3; + ≤ 10 with `relationshipStatus` | assessments `whereIn` the page's ids; with the filter, all assessments ≤ 10 |

In the Local pack (40 people, 10 organisations, 600 assessments) every read is well under its cap (assessments: 6
pages). The budgets are upper bounds for the test; the quick loads of TS-33 measure time.

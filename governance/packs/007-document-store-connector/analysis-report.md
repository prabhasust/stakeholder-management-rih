# Analysis report — 007-document-store-connector

**Blocked.** One CRITICAL finding blocks G4. The full report, with locations, the coverage table and the sources, is in `specs/007-document-store-connector/analysis.md` (written in the same step, per `prompts/analyze-report.md`).

Analysed: `spec.md` `2ec56454077b`, `plan.md` `849d921116c0`, `tasks.md` `4b6765edb57c`, `test-strategy.md` `017662c9ee2b`, constitution 1.1.1. G3 check **Observed** passed.

| ID | Severity | Summary |
|----|----------|---------|
| C1 | CRITICAL | The cross-scope move removes the old item as the **service** while a user is present. This conflicts with constitution P6, NFR-SEC-A11, SIM-CON-06, SIM §3.2 ("CON-05 SharePoint (folder set-up only)") and SYS-004 `acts_as`. The plan requests no waiver. A person decides (G02): waiver with a baseline change request, redesign, or a G1 interpretation. |
| H1 | HIGH | FR-011 still says the service permission is "for folder set-up only". FR-001/006/008, Story 7 s7 and ADR-003 add the cross-scope removal. |
| H2 | HIGH | No design gets an audit event from the documents mock (SYS-004) to the CON-12 audit read (SYS-010). T071/T-AUDIT-01 cannot pass as written. |
| H3 | HIGH | The plan says contract lint (P5) closes "by G4". Tasks defer it to T088, after implementation. |
| M1 | MEDIUM | "24 seeds" is hard-coded but was observed before F-008 merges. Read the count at T002. |
| M2 | MEDIUM | test-strategy, connector and mock specifications, ADRs and the other plan-stage files are not in the G3 hash list, yet tasks build from them. |
| M3 | MEDIUM | SC-013's "no label calls by F-018/F-024 code" has no task or hand-off. |
| M4 | MEDIUM | The change-notification wording in FR-020 / Story 4 s20 is ambiguous next to DEC-F007-09. |
| L1–L7 | LOW | T001/T002 naming drift, stale spec hash in test-strategy, SC-004 coverage line, loose tags on T001/T002, at-rest evidence missing from the hand-off, deliberate "assumed" wording, file-size limit with no FR. |

Coverage: 41/41 FR and NFR have tasks; 14/14 SCs map to tests (SC-013 partial). Tasks: 92. Ambiguities: 2. Duplications: 0.

Critical Issues Count: 1

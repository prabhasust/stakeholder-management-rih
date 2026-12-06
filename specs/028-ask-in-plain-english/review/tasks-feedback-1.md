# tasks gate feedback #1

Tasks feedback 1 for F-028 (coordinator agent under DLG-001, 6 Dec 2026). Tasks review pass 1: 1 blocking finding, 36 tasks. Decided:

**Blocking: T-CTRD-02 narrowed.** Do not narrow the G3 control. After T004 changes F-019's contract files, a test step (in T004, or a T004 part) parses each changed F-019 file: the BFF contract, the vendor contract, the seed schema and the answer-key schema. It fails on any new property without `x-data-class`. Write it so it fails first, against a property planted without the tag in a temporary copy.

**OI-02 (the security lead's confirmation of DEC-F019-05, due "before G4").** This is the security lead's decision, not the coordinator's. Decided as F-019 did: **the due gate moves to G5.** DEC-F019-05 is fail-closed and stays in force meanwhile. T001 records the move. Write it in spec OI-02 and plan line 103/376 by the tasks that touch them.

**Worth fixing (decided, all in this round):**
- T019 and the plan note: the path is `apps/web/src/features/shell/components/Shell.tsx`. Do not create a second Shell.
- The tests the review lists (T-FENCE-01, -02, -03, -05, T-MSG-03, the Teams parity checks) cannot fail first because they run after the pane is built. Record them as regression guards, and for each show one mutation that makes it fail, noted in "First failing run". Never record them as failing first.
- T021: add the route file (`services/bff/src/assistant/ask-route.ts`, or wherever the leak would be) as a possible file. Leak fixes go to the route, never to a client-side filter.
- T015: add the T-PANE-05 browser part, and T-MEM-01's check that the BFF and mock logs hold no question text.
- Trace tags: prefix F-019's ids as `F019-FR-031` and so on. Drop `NFR-030` and `NFR-034`.
- T031 and the G4 record carry FR-012, FR-015 and FR-022 as partly met: document link-opens to F-024 (DEC-F028-06), the seven-year audit rule not built (DEC-F028-07).
- T027: also test the AI-off message when the pane is opened (Story 6 sc. 1).

Stay within 40 tasks. Then stop at the tasks gate.

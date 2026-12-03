# plan gate feedback #1

Plan feedback 1 (product owner, also security lead and architect under WVR-001). Not approved: one blocking finding. Fix it, then refresh the G3 pack. The spec changes listed in checklists/spec-changes.md are accepted and re-approved here.

1. Blocker, the move that fails after the old item is removed. Decided: option (a). Ring-fencing comes first: a file may be in no reachable place for a short time, never in two. Amend spec Story 2 scenario 5 and SC-004 to say this: a file is never reachable in both folders. If the promote fails after the old item is removed, the file is held, unreachable, in the target's _srih-move until the move completes. During that time:
   - the hub shows the record with the status "moving", not as a missing file;
   - the move is repeated automatically with back-off within the 840,000 ms move limit, then raised as IncompleteMove (F-008 event, F-006 alert);
   - no route returns the held item.
   Record the amendment in checklists/spec-changes.md. Rewrite T-MOV-05 to assert "never in two places at any step" and "in neither place only in the held state, with status moving", and add a test that the automatic repeat completes the move.
2. Repeat after removal: the port contract says a repeat tells "old item removed by an earlier try" from "wrong item reference" by the move's own journal entry (step completed), never by a 404 alone. A 404 with no journal entry is a wrong-reference error. Add a failing test.
3. Delete guard (ADR-003, T-03): also read the old item as the user and check that its own name carries the same hubDocumentId prefix before the service identity removes it. Add a failing test for a "from" item with a different id.
4. Contract lint: Spectral is not installed. Record "not run" in the Constitution Check and the G3 pack. Do not mark P5 as passed.
5. Order with F-008: F-008 merges first (it is at its pr gate now). F-007 implement starts after F-008 merges. Say so in plan.md and drop the fallback.
6. CR-F007-01: F-008 edits F-005's record-store contract in place and bumps it to 1.1.0. F-007 edits the same file in place after F-008 merges and bumps it to 1.2.0. Name this in the plan so tasks can cite it.
7. Defaults DEC-F007-07, 08, 09, 12 and 16 are confirmed as proposed.

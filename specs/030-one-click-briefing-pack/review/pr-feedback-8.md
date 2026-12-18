# pr gate feedback #8

F-030 pr gate, round 8: rejected by claude-coordinator under DLG-001, to apply the product owner's ruling. THIS IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10).

THE OWNER'S RULING (chat, 18 Dec 2026, answer verbatim: "Allow page shifts (Recommended)"). Your round 7 notes showed that no data change can keep c1, c4 and c5 overdue without moving earlier rows to the next page:
- the list sorts by due date, then id;
- SEED-USER-004 sees both scopes at restricted;
- T is 2026-12-01 and the latest earlier due date is 2027-01-25.
The owner chose the option put to them, worded as follows: DEC-F031-PACK-01's "the counts that follow from" a feature's added ids covers an earlier row's page number. The guard may let `page` change only by what F-030's added rows cause. It must still prove that every earlier row keeps its relative order and every other field. Full overdue coverage (FS-COM-03, Story 1 step 5) is kept. Nothing about security changes.

BUILD TO THIS:
1. In tests/contract/earlier-keys-only-gain-briefing-ids.test.ts, the guard allows an earlier row's `page` to differ from the base only when both of these hold:
   (a) the earlier rows of that list key, taken in order without F-030's rows, are exactly the base's rows in the same order, with every field other than `page` equal;
   (b) each earlier row's new page equals the page its new position gives, with F-030's rows included, at the list key's own page size.
   Any other difference fails: a dropped row, a reordered row, any other changed field, or a page that does not match its position.
2. Keep the existing self-tests, and add three more that must fail the guard:
   - an earlier row moved to a page that does not follow from its position;
   - two earlier rows swapped;
   - a changed `page` together with a changed `id`.
   One case must pass: the real 20-row shift that c1, c4 and c5 cause.
3. Keep c1, c4 and c5 overdue as they are. Do not change T. Do not change any other list key's rule.
4. Name the rule in the guard's comment and in implementation-notes.md as "DEC-F031-PACK-01, page follows position (owner ruling 18 Dec 2026)".
5. Run the guard file alone and record the result. Then tick T001, T036 and T040 with evidence, or say why each stays open. Do not run the full npm test; the coordinator runs the gate suite at the next pr gate.
6. The pack: keep the round 7 tidy-up, and add this ruling to the decisions table.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

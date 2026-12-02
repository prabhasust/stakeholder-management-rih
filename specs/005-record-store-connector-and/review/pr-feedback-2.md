# pr gate feedback #2

The build is not finished: 28 of 98 tasks are ticked. The last run stopped again on the two stop notes of 2026-12-01 without checking the branch. Both notes are closed, and each now ends with a closing section. Check for yourself before anything else: run the isolation test and the foundation scan test (both pass), and read data/synthetic/config/pack.json (the pack is srih-local-pack 2.1.0 on F-048's generator). Then continue.

Restart decision (G10) by the product owner, also holding the tech lead and compliance owner roles under WVR-001. Both stop notes of 2026-12-01 are closed. A person merged the base branch into this branch and committed it; F-005's seed work now sits on F-048's generator as pack 2.1.0.

Decisions:
1. Isolation test: it compares JSON keys with the answer-key field names, not raw text. Done in the merge.
2. Foundation scan: it flags only a string literal assigned to a secret-like name. Done in the merge.
3. Access plants: the baseline's 20 access plants are 20 in total across the Microsoft mocks, with at least one in each, as F-048 built and reconciled them. The records seed holds the access plants the pack defines for CON-08 (four today). Amend FR-041 and its tests to say the pack's CON-08 access plants, and record it as a decision; the spec is re-approved at the code gate.
4. The two contract edits made in the merge are accepted: the additive change to F-048's local pack contract for pack 2.1.0, and the records seed contract taking F-048's item ids, fixtures and personas.
5. Viewers: a seed row names the two mock personas, as the pack does. Which seeded user may read a row is decided by the mock's access rule RS-09 when it is built.
6. Real-interface form: for the pack's own items the seed keeps the pack's real-interface form and the row is the mock-seed form; the equality check covers hub-only records. Say so in the mock specification.

Continue the build from T029 and work through the remaining tasks in order, test first, without stopping to ask whether to continue. Tests read the pack version from the pack configuration. Write the How to read this change note and the G5 pack when the last task is done.

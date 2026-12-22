# pr gate feedback #7

F-032 pr gate, round 5: sent back by the coordinator under DLG-001 for one blocking test. Every other round 4 fix is confirmed by review pass 6; change nothing else.

Ruling 1 (blocking): tests/system/capture-observability.test.ts, "fr_043 save / review / source: the reply and the records mock carry the id".
- Observed by the coordinator, 20 Dec 00:02 UTC, file run alone: on sdd/F-032 at 273658f00d, 3 failed and 12 passed; on a clean checkout of the base 39aace2a92, 15 of 15 pass. F-032 causes it.
- What the failures show: the three requests made first (save, review, source) are missing from the records mock request log, while the later ones (confirm, meeting) are found. So either the earliest log entries are dropped (a log cap, or a reset or clear of the log), or those three doors no longer send the request id to the records mock.
- Fix: find which it is. Print the records mock request log (origin and requestIdentifier of each entry) at the point the test reads it (about line 66), on the base and on F-032, and compare. Look first at what F-032 starts with the test system (the notification job and its reads through the new notification job identity) and at anything that resets or trims the records mock log. Stop F-032's own calls from removing or crowding out those entries. Do not change the test, and do not change the records mock log for other features.
- Then correct implementation-notes.md: the earlier note said the test passes and blamed the start-up reminder run, which this test does not use.

Ruling 2: restore test-results/ as the very last step with git checkout HEAD -- test-results, and commit nothing under it.

Ruling 3: in implementation-notes.md, record that tasks.md T039, T043 and T055 still name port 3455 while the code uses 3458 (CR-F032-10), and that the notifications live in data/synthetic/generated/teams-notifications.json, not under seeds/. The product owner confirms both at approval; do not change tasks.md text.

Evidence to give at the end:
- capture-observability.test.ts run alone: 15 of 15 (Observed).
- These files run alone as well: document-store-calls, commitment-served, local-start, messaging-seed, teams-answer-key, access-plants, nothing-leaves.
- lint and type-check passing.
- Do not run the full npm test; the coordinator runs the gate suite after your return.
- tasks.md changes only to tick boxes.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.

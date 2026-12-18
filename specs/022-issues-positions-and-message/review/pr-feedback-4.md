# pr gate feedback #4

G5 (code) returned for F-022 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-022), 17 Dec 2026. The coordinator ran the cloud gate suite on a9a79dba364c (F-022-20261216T195647-c271: 1687 files, 87 failed, gitleaks 0 findings; report under .sdd/coordinator/gate-suite/F-022/). It also re-ran 14 of the failing files on the base branch on the laptop (Observed): 12 pass there. So F-022 causes the failures below. One of them is an access failure in the unsafe direction, so the code gate cannot pass.

Gate suite failures that F-022 causes (pass on the base, fail on F-022; all Observed):
- tests/security/access-mock-parity.test.ts: "hub ... PACK-POS-001 (key false, hub true)". The hub now shows an earlier placeholder position to a user who the access answer key says may not see it. This WIDENS access.
- tests/system/record-cursor.test.ts: a record moved out of a user's reach still answers 200 where 404 is expected.
- tests/security/document-ring-fence.test.ts, tests/system/document-answer-key-replay.test.ts, document-tab, document-page, document-upload, document-record-links, document-store-calls: DOC-PARENT-POSITION-RETAIL-SENSITIVE and other position-parented documents now answer 404 where the key says 200.
- tests/integration/record-scope-no-change.test.ts (not_found where success is expected), record-store-search-changes (6 kinds where 7), f009-roles (not_found where allowed), access-log-entries (extra edit and archive entries).
- tests/system/relationship-priority.test.ts fr_009, relationship-settings, relationship-needs-attention, relationship-budgets (listNeedsAttention 93 store calls against 62; the holder adds 12 against 3).
- tests/system/role-lens-coverage.test.ts: 8 served read doors carry no lens marker.
- tests/integration/assistant-start.test.ts and assistant-performance.test.ts: 87 questions where 79 are expected.
- tests/integration/accountability-pack.test.ts and commitment-pack.test.ts (known: the 13 placeholder records).
- The *-offline wrapper suites fail because they re-run the suites above.
Failures that are not F-022's (they also fail on the base, or come from the cloud machine): activity-no-literals, relationship-no-literals, design-banned-patterns, web-direct-call-boundary (F-035's cycle), commitment-timeline-kind, the local-start, start-token, tls-web-dev-server and port tests, and timeouts under load. Do not fix these here; list them as known.

Rulings (coordinator, within DLG-001; access rules are not delegated, so each ruling takes the most restrictive option):
1. F-022 must not change who can see, search, link to or change any earlier record. That holds for the 13 placeholder records (PACK-POS-001 to 006, PACK-PVR-001 to 007) and for every record that hangs off them, such as documents whose parent is a position. FR-028 and A-07 allow F-022 to change an earlier placeholder's type and status values to meet RS-21 and RS-24. They do not allow a change of scope, sensitivity, audience, owner, parent or visibility. For each of the 13 records:
   - keep scope, sensitivity, audience, owner and parent exactly as they were;
   - choose the type and status that leave every user's access to the record, and to everything under it, exactly as the earlier answer keys say.
   If no allowed status gives the same access, do not change that record. Leave it as it was, give F-022 its own new record for the case instead, and list the record for the owner. Then all of the access, document, record-cursor, scope, search, f009-roles and access-log tests above must pass with no change to any earlier key or test.
2. Once ruling 1 holds, the accountability-pack and commitment-pack files may leave out the type and status columns of those 13 records only, through the named withoutF022Changes list, as relationship-pack and document-pack do. List each test that reads them in implementation-notes, as FR-028 requires. No other column, record or test may be left out.
3. Relationship tests (priority fr_009, settings, needs-attention, budgets): F-022's new rows must not move an earlier person's priority, needs-attention entry or settings result. Place the F-022 rows so they do not, as ruling 1 of feedback 3 asked for F-031. If F-025's listNeedsAttention store calls still rise above 62 only because of the new rows, record the numbers before and after for the tech lead under OI-F022-BUDGETS. Do not raise the budget.
4. Role lens (role-lens-coverage, 8 doors): every new F-022 read door carries the lens marker and applies the lens. A door that cannot is listed with the reason for the owner; do not add it to a pending list yourself.
5. Assistant question count (87 against 79): F-022's approved key adds 8 questions, as seed-routing already records. Update assistant-start.test.ts and assistant-performance.test.ts to the new count, the same way, with a comment naming F-022. Change nothing else in them.
6. Run each file named above alone on this branch, then once together, and record the results. Do not run the whole npm test; the coordinator runs the gate suite again at the next gate.
7. Earlier rulings stand: OI-F022-BUDGETS (six F-022 doors) and DEC-F022-10 (RS numbering) wait for the owner or tech lead; test-results/ is restored and never committed; one current "How to read this change" section at the top of implementation-notes.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.

Open for the owner: OI-F022-BUDGETS; DEC-F022-10; any placeholder record listed under ruling 1.

# tasks gate feedback #2

F-042 tasks gate, round 2: rejected by the coordinator under DLG-001, for the one blocking finding in review pass 2.

T013 (DB-01), with L7: the P10 rule (constitution 1.6.0) covers every test that checks seeded records.
- T013's DB-01, and its paging and `duplicate` row checks that count seeded rows, take their expected rows from the `CT-DB-PAGES-<requester>` answer-key entries, never from the mock's own rule.
- Count them through the T039 helper and fail when the count is zero.
- Add T013 to the list in L7.

Fix the review's "worth fixing" items in the same pass. Stay at 40 tasks or fewer.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

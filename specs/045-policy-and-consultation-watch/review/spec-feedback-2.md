# spec gate feedback #2

F-045 spec gate, round 2: rejected by the coordinator under DLG-001 (most restrictive option). Fix `specs/045-policy-and-consultation-watch/spec.md` only. Do not edit any human-owned file. Do not start the plan.

The review is right: the round-1 text says the no-user watch read reads no hub record, but FR-010 has it refresh recorded receipts, which needs the receipt identifiers users recorded. Settle it the restrictive way, which keeps user-recorded data away from the no-user job:

RULING 1 (receipt refresh moves to the viewing user): a receipt's status is read through CON-16 on behalf of the user who opens the watched consultation (or the watch list row that shows it), with that user's own access, never by the no-user watch read. Show the status with the time it was last checked. If the read fails, show the last known status and say in words that the check failed. Rewrite FR-010, US3 and its acceptance scenarios, the CON-16 / SYS-023 touchpoint row and the FR-022 cases to match. Nothing is sent to the portal when no user is present.

RULING 2 (exact read and write set of the no-user watch read):
- It reads CON-15, its own stored watch items (only to match items across reads, FR-002) and its own read position.
- It writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position.
- It does not read or write receipts, receipt identifiers, people, issues, links or any other hub record, and it does not call CON-16.

Write this same set in each of these places:
- line 26, the "three jobs" decision, and FR-001;
- the "Watch read (service identity)" row in Actors and access;
- the SYS-006 row ("not yet listed");
- OI-F045-SVC at line 417. Replace "limited to storing public watch items and receipt status" with the exact set above. Keep its owners (Catalogue owner and security lead), keep "before the plan gate", and keep "the plan gate will not pass while it is open".

RULING 3 (tests): reword US2-9 (line 84) and SC-002 (line 244) to check the exact set in Ruling 2: the request log shows no CON-16 call with no user present, and the store log shows no read of a person, issue, link or receipt by the service identity. Update the NFR-SEC-A11 rows at lines 318 and 375 if they repeat the old set. Add an acceptance scenario showing that a receipt status is refreshed only when a user opens it.

RULING 4 (worth fixing, same pass):
- Add a case for two users accepting or rejecting the same suggestion at once: one change takes effect, and the other user sees the result in words.
- State that the FR-013 refusal log (US4-5), the FR-014 accepted-link and rejected-suggestion records and the receipt record are audit records (who, when, what), so tests can find them.
- Mark the effect of a rejection across both items of a pair (US2-3, FR-007, P-01) as a Proposal for the approver to confirm, if it is not already marked.

Re-run the self-check and update the counts in `clarifications-pending.md` and `checklists/requirements.md`. Keep everything else from round 1.

Test values: no credential-like values anywhere in the spec, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".

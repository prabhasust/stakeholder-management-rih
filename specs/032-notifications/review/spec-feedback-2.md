# spec gate feedback #2

Fix blocking finding B10 from `specs/032-notifications/reviews/spec-review.md`, plus the "worth fixing" items below. Edit only `specs/032-notifications/spec.md`. Then update the `clarifications-pending.md` and `checklists/requirements.md` entries that cite the changed requirements. Do not edit any human-owned file.

1. **B10, FR-043, FR-010, FR-045 in `spec.md`:**
   - Add one more item to the stored notification entry: "Teams allowed: yes or no".
   - Say that the request that raises the event sets this item, as the causing user, under FR-010. A restricted or ring-fenced record gets "no".
   - Say that the job reads only this stored decision. It never reads the record.
   - Say that the send-back check in FR-045 and Story 7 scenario 12 uses the stored decision plus the hub-user list for event-driven items. For reminders it uses SYS-006 step 1 sensitivity and scope.
   - Say what happens if the record is reclassified between raising and sending. The stored "no" stays "no". Decide and state whether a stored "yes" is re-checked. The most restrictive choice is to send in-hub only.
   - Update the Notification entry row in Key Entities, the Data table, and the D12 coverage row (line 430) to list the new item.
2. **SC-007:** change "appear once in the Teams mock's request log" to "once per job send". In duplicate mode the mock may log two copies, and the job's sent record shows one send.
3. **Story 8 scenario 9 and SC-010:** add that the plant's record produces an in-hub entry only for its permitted viewer. The other seeded user gets no entry and no count.
4. **FR-002:** limit "writes nothing" to the SYS-006 read. Name where reminder entries are stored.
5. **FR-007:** exclude the capture summary (FR-006) from the 5-minute rule, because it has no event time.
6. **Story 8 scenario 19 and FR-044:** say the meeting transcript content is at or below `general`, so that scenario 10's check covers it.
7. **A-03 (consulted users get nothing):** keep it as a Proposal against FS-COM-02, and list it in the G2 pack for the approver.

COORDINATOR RULING on item 1 (the choice left open): a stored "Teams allowed: yes" never outlives a change to the record. The request that reclassifies a record, or moves it into a ring-fenced scope (as the user who makes that change, under FR-010), also sets every pending notification entry for that record to "Teams allowed: no". The job stays record-blind. It sends to Teams only an entry whose stored decision is still "yes" at send time, and the same holds on send-back (FR-045). State this in FR-010, FR-043, FR-045, the edge cases and Story 7 scenario 12, and add an acceptance scenario: the record is reclassified to restricted after the event and before the send, so no Teams message goes and the in-hub entry stays.

Rejected by the coordinator under DLG-001 (most restrictive option). Keep everything from spec feedback 1. Do not start the plan.

Test values: no credential-like values anywhere in the spec, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".

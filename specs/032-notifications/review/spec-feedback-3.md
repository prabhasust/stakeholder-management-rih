# spec gate feedback #3

F-032 spec gate, round 3: rejected by the coordinator under DLG-001, for three small spec fixes so the plan does not have to change the spec after G2. Review pass 3 has 0 blocking findings. Edit only `specs/032-notifications/spec.md`, then update `clarifications-pending.md` and `checklists/requirements.md` where they cite the changed lines. Do not edit any human-owned file. Do not start the plan.

1. A-03 (consulted users get nothing) cuts FS-COM-02, which says consulted users receive notifications. Follow the baseline. Consulted users are recipients of commitment notifications under exactly the same rules as informed users:
   - the in-hub entry only for a record they may open;
   - a content-free Teams message only when "Teams allowed" is yes;
   - muting per Q4.
   Change A-03, FR-001 and the recipient rows. Add an acceptance scenario for a consulted user, and one for a consulted user who may not open the record (nothing). Mark FS-COM-02 covered.

2. FR-046 and A-01: name who wires the "set to no" step. F-032 wires it in the access model's change path, the single place where a record's sensitivity or scope changes (F-006), so every reclassification and scope move sets the record's pending entries to "Teams allowed: no" whichever feature's screen made the change. Say so in FR-046 and A-01. Add a case to the ring-fencing test pack (FR-041): a record moved into a ring-fenced scope after the event gets no Teams message and keeps its in-hub entry.

3. Reminders: add one sentence to FR-002. For a reminder, the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends it, so there is no second path.

For the plan (do not put this in the spec now): the race between the stored-decision check and the Teams call must be closed by a single decision point. The plan reads the stored decision in the same step that sends, or states the accepted window in plain words with a test. The most restrictive design wins.

Keep everything from spec feedback 1 and 2. Test values: no credential-like values anywhere in the spec, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".

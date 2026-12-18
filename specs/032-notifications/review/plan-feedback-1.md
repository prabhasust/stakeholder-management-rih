# plan gate feedback #1

F-032 plan gate, round 1: rejected by the coordinator under DLG-001 (most restrictive option). Re-raise the G3 pack after these fixes.

THE BLOCKING FINDING IS CLOSED BY THE BASE. The base is merged (laptop, 18 Dec 2026, commit a0224e9ed8). It brings commit 19ea4778f (product owner): the catalogue's SYS-003 `acts_as` now lists "the notification job's send (F-032 FR-043)": a content-free message to hub users only, only for an entry whose stored "Teams allowed" is yes, never for a restricted or ring-fenced record, and nothing read from Teams. Mark OI-F032-SVC-TEAMS closed, citing that commit. Make the plan's Teams send match that text exactly; it may do nothing more.

Rulings on the review's other points:
1. RS-45 and RR-02 (rows a user could create directly): a signed-in user cannot set `recipient`, `record` or `teamsAllowed` on a notification entry.
   - The store rule refuses a row unless `raisedBy` is the caller, the caller may open `record`, and `recipient` is a hub user the record names as a recipient (owner, informed or consulted).
   - `teamsAllowed` is worked out by the hub from the record's sensitivity and scope at creation, never taken from the caller.
   - Add the threat row and a test for each refusal.
2. Retention: the compliance owner decides the retention period. Add OI-F032-RETENTION (compliance owner, due before sandbox).
   - Until then, entries are hidden from the in-hub list after the 30-day setting, and nothing is deleted by a no-user job: a deletion job would be a service use the catalogue does not list.
   - Size the cost model for no deletion, and say so.
3. P10 and DEC-F032-17 (the "set to no" step, RS-48): accepted. The hook sits in F-006's change path, and it is tested through the seam while F-049's scope-change route refuses every caller. Record it as a hand-over to F-049: when F-049 opens that route, the hook must fire through it, with a test.
4. P5: T-CTR-00 (contract parse) is the first task. The Spectral lint is a G5 entry condition and needs a person; keep it in the G4 pack.
5. P3: "PASS at plan", not "reviewed by E06".
6. Summary: "six operations on five paths", the same wording everywhere.
7. OI-03 (SYS-003 residency not recorded): keep it on the G5 list. Sandbox stays blocked on it.
8. DEC-F032-09 (`notification.ringFencedScopes` = `["retail-facing"]`; an unreadable setting means every scope): accepted as the fail-closed interim. The compliance owner confirms it before G5.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

# pr gate feedback #1

PR gate decision for F-016, pass 1 review, coordinator agent under DLG-001, 8 Dec 2026, 01:25. **Not approved yet.** Fix every blocking finding, test first, then return to this gate. Where a person must decide, the decision below is the more restrictive one and adds no new identity, permission or dependency.

## Blocking findings: decisions
1. **Hidden columns on write:** fix as the reviewer says. Both doors refuse any field in `hiddenFieldsOf(user, "interaction")`, including `null`, with a failing test first (F-006 FR-003, FR-016).
2. **Safe retries:** fix as the reviewer says. Derive ids from caller and key (or keep them before writing); look up the replay before the "is it removed" check; add a fault on the write step alone followed by a retry, and make the single-write bad-data and duplicate cases assert their result.
3. **Reload after a conflict:** keep the typed values to re-apply after reload, tell the user what changed, and clear the old conflict message.
4. **Links the editor cannot read (T045): no service identity.** It would add a privileged identity, which needs an ADR and the security lead. Instead, if a confirm or a date change touches any link the editor cannot read, **refuse it** with one message that names and counts nobody ("This interaction includes people you cannot see. Ask the record owner to make this change."). Test it on both confirm and date change. This also closes the gap F-015 relies on (F-015 spec decision B7).
5. **Teams and sensitivity choices (T057, CR-F016-08): accept CR-F016-08.** The form offers only the teams and sensitivity levels the user holds. Record the decision in `implementation-notes.md`.
6. **One access-log entry per request:** keep FR-011 as written. Gather the entries of one request into one entry. Do not change FR-011 or the plan.
7. **Screens:** fix every item listed: keep the Idempotency-Key on unknown outcomes (as `RemoveInteraction.tsx` does); show loading and failed states with retry for roles and topics; never lose the pre-linked person silently; word each refusal truthfully (too-long subject, failed edit load with retry).
8. **Accessibility:** live region for outcomes, focus the refused field, keep "Show more" mounted and disabled while loading.
9. **Filter proof:** add key combinations for person, owner and keyword, several together, and a `to` that excludes something. Add a test that sends the owner filter.
10. **Tests that claim more than they check:** add the negative cases (a role held only by a hidden link, a word in an unreadable summary), try "access log down" on every read door, and read the change history itself. Extend the mock to keep old and new values for every column the history needs.

## Worth fixing: decisions
- Accepted, fix in this round: `access-changes.ts` returns the store failure instead of "owns nobody"; "now" in the cursor (FR-004); reject 30 February and dates outside the timeline window (NFR-DAT-06); separate retry keys for Soft delete and Archive; a deleted document is reported as deleted, not "not yours"; removed list paging that cannot skip rows, and say when rows past 5,000 are not shown; a clear message when replaced links would pass the 60-write change set; messages use the contract's words; honour `complete: false`; "Log one" runs the named action; remove stale comments; fix the F-009 date test to use the test clock or correct the record (T072).
- Test strength: compare timelines for every seeded user (SC-001); take expected access from the answer key, not `decideAction`; the retired-type test must have a non-empty case; no silent skips.
- Organisation page store calls (41 against 14 at 300 people): batch the topic reads in `filter-choices.ts`, then record the new count. Long speed runs are deferred (WVR-PERF-01, owner decision 7 Dec 2026, record pending); record the count, do not chase the target in this round.
- A draft saved with no people: record **OI-F016-20** for the owner ("where a draft with no people can be found again"). No behaviour change in this round.
- `InteractionForm.tsx` size (RD-03, RD-06): split mapping and loading out of the form if it helps the fixes above; not required.
- Secret scan: run it through the project's npm script if one exists; if none, write "gitleaks not run" in the pack.

## Not in this round
- Rebase to the base branch and pack 2.12.0: after F-051 merges (`f016-pr-decision-rebase.md`). Do not merge anything.
- Q6 (Relationship Owner may update interactions of owned stakeholders): stays as applied; it is on the owner's list for G5.
- Calendar-event sources: left to release (DEC-F016-09, CR-F016-06), as the G4 notes say.

## Stale approvals
G3 (plan documents the tasks told you to update) and G4 (`tasks.md`) are stale; note them and carry on, per AGENTS.md.

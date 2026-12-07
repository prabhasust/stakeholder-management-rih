# Independent review: pr gate

Pass: 3

Blocking findings: 0

**Ready for review.** The fix round did what PR feedback 2 asked, and nothing in it blocks approval. The branch is still
on hold until F-051 merges and F-016 is rebased.

Reviewed: the changes since `582b7b4` (the PR feedback 2 round), including the uncommitted files, with
`E06-code-review.prompt.md`.

Run in this review (**Observed**, simulated mode): type check and lint passed; the 12 test files changed or touched by
this round, 287 tests, passed; `check_gate.py --baseline` passed. Not run: the full suite, build, browser tests,
`gitleaks`, residency and Graph scope checks. The full-suite result in the G5 pack is the builder's, not mine.

## First: stale approvals

`check_gate.py --gate G4` (Observed) reports G3 stale for `data-model.md`, `plan.md`, `research.md`, `threat-model.md`,
`contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml`,
`contracts/interaction-screens-ui.md` (new this round, one line) and `contracts/timeline-building-block.md`, and G4 stale
for `tasks.md`. All are expected. Re-approve them at this gate.

## Earlier findings (pass 2)

| Finding | Now |
|---|---|
| CR-F016-09 and ADR-F016-09 still Proposed | Open by decision: architect and security lead (OI-F016-21) |
| Full test run not green (`register-list-search`) | Fixed. A scheduled sync added people during the test; the test now stops it. Full run not repeated here |
| Temporary measurement test | Fixed (deleted) |
| `test-results/` changes | Fixed in the working tree; the deletion of `debug-t016.txt` is not committed (below) |
| `main` ahead; `gitleaks` never run | Not fixed: still 35 commits behind, F-051 not on local `main`, `gitleaks` not run |
| `hasHiddenLinks` had no mode gate | Fixed, tested at connector and door |
| Reload: replaced source not reported; people and topics not named | Fixed |
| Retried edit offered no Reload | Fixed |
| Focus lost on last page; wrong field focused for a pasted link | Fixed. One narrow case left (below) |
| Silent skips in four tests | Fixed |
| No source change in the change-history test; wrong retry header | Fixed |
| Organisation page store calls; calendar-event sources; draft with no people; topic names in history | Not fixed, left with the owner |
| `door-registry.ts:80` says "later tasks"; `InteractionForm.tsx` large | Not fixed (not required) |

## Blocking

None.

## Worth fixing

### Know before you approve

- **Outside simulated mode nobody can confirm an interaction or change its date** (`record-store-connector.ts`,
  `hasHiddenLinks`). So FR-021 (confirm) and the date part of FR-019 do not work in sandbox or live, and FR-029's "same
  result in simulated and sandbox mode" does not hold for this operation. This is the restrictive interim the PR gate
  chose, and the release note says so; G5 pack section 4 gap 1 does not name these requirements. Fix: name them there,
  and have the architect and security lead decide OI-F016-21 before any sandbox run of confirmation.
- **Test time limits were raised** from 5 s to 30 s (`tests/integration/records-offline.test.ts`, an F-005 test, and the
  fault-mode cases of `tests/contract/record-store-interactions.test.ts`). No assertion changed. The G5 pack asks a
  person to agree. A hosting template case also timed out once and was left as it is, so a full run can still fail
  under load.

### Before merge

- `G5-pack.md`, `implementation-notes.md`, `review/impact.md` and the deletion of `test-results/debug-t016.txt` are
  uncommitted. The committed copies are older than what you are reading. Fix: commit all four.
- After the rebase on F-051 and pack 2.12.0, run the whole suite, the browser tests and `gitleaks`, and have the rebased
  change reviewed again. This review does not cover it.

### Code (new in this round)

- `apps/web/src/features/interactions/reapply-typed-values.tsx` with `interaction-messages.ts` (Inferred): Reload is now
  also offered when a change could not be confirmed, but its words assume someone else made a change. If nobody did, it
  says "Nothing on this form was changed by them". If the user's own change did land, it is listed under "Changed while
  you were typing". Nothing is lost or written twice. Fix: use neutral words after an unknown outcome.
- `apps/web/src/shared/timeline/Timeline.tsx`, `useFocusKeptAfterMore` (Inferred): "Try again" is removed while the page
  loads, and focus is restored only on success. If it fails again, keyboard focus stays at the top of the document.
  Fix: when it fails, focus the new "Try again" button, with a test.

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| Q6 (confirm or change before G5) | A Relationship Owner updates interactions of owned stakeholders as well as their own |
| Q1 to Q5 | Never overdue; follow-up places hidden; system entries look different; confirmed stays confirmed; organisation timeline includes units below |
| DEC-F016-07, -09, -12 | Engager "shared" read as own only; calendar events unavailable; `/interactions` holds only restore links |
| Build | Restore accepts no `If-Match`; ids of a new interaction come from caller and `Idempotency-Key`; a type can only be retired; 20 people per query; record header only; bad filters named `filters.<name>`; RS-20 kept in the mock |
| Deleted source document | The owner is told "no longer available", because the store gives one reply for removed and hidden |

Also open for named people: OI-F016-22 (F-006 owner, access-log changes) and T069 (store calls for large organisations).

## Checked and found sound

- Outside simulated mode the hidden-link question sends no request; confirm and date change answer 503 and change
  nothing.
- Reload after an unknown outcome clears the old `Idempotency-Key` and sends only what still differs, on the new version.
  A new interaction offers no Reload.
- The other screens that use `interactionSaveMessage` read only its text, so the added Reload action does not reach them.
- "Show more" stays mounted with `aria-disabled`, so the focus hook does not move focus between middle pages.
- The tightened tests now fail if nothing is checked, and the removed lists require 200 for a holder and 403 for others.
- The G5 pack's document hashes match the files.
- The round added no dependency and changed no seed or pack data, so pass 1's counts were not repeated. Under
  human-owned paths it changed only this feature's G5 pack.
- No secret, real data or live connector setting was seen in this round's diff (read by eye; not a scan).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` |
| `specs/016-interaction-history/review/pr-feedback-2.md` | 8 Dec 2026 | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |

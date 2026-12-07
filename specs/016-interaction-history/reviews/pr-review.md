# Independent review: pr gate

Pass: 1

Blocking findings: 10

**Needs input.** Reviewed: the working tree of `sdd/F-016` against `560edd6`, with `E06-code-review.prompt.md`. Three
read-only reviewers read the backend, the screens and the tests. Nothing was run in this review (no build, tests or
scans). Line numbers are as on this branch.

## Blocking

1. `services/bff/src/api/interaction-write-doors.ts:132, 201, 263-309`: create and update never check hidden columns.
   A user without the column profile who may edit (a Data Steward, under F-006's default) can send
   `PATCH {"fields":{"notes":null}}` and erase or replace notes or stakeholder views they cannot see. Only the web form
   stops this, and the reviewer found no check in the mock. FR-016; F-006 FR-003. Not on the convergence list.
   Fix: refuse any text field in `hiddenFieldsOf(user, "interaction")` on both doors, with a failing test first.
2. `services/bff/src/api/interaction-write-doors.ts:128-146, 436-441`: retries are not safe. A create takes a new
   random id each time, so a retry after an unknown outcome (for example the read-back at line 144 fails) makes a second
   interaction (T062). A retried successful restore answers 400 (T064). The tests would not catch the first: for single
   writes the bad-data and duplicate cases assert nothing (`tests/contract/record-store-interactions.test.ts:457-468`),
   and the reviewer found that the backend fault tests never fault the write step alone. FR-017, FR-029, SC-005.
   Fix: derive the ids from caller and key (or keep them before writing), look up the replay before the "is it removed"
   check, and add a fault on the write alone followed by a retry.
3. `apps/web/src/features/interactions/InteractionForm.tsx:195-206, 314-317`: after a save conflict, **Reload**
   overwrites everything the user typed, with no warning, and the old conflict message stays (T063). FR-017, FR-028.
   Fix: keep the typed values to re-apply and clear the save state.
4. `services/bff/src/api/interaction-write-doors.ts:229-260` (T045, approved and still open): links the editor cannot
   read are neither counted by the confirm rule nor moved with a new date. A valid change can be refused and a link
   keeps the wrong date. The builder infers that a draft could confirm with a role missing. FR-019, FR-021.
   Fix: a person decides between a record-store rule and a service identity, then it is built.
5. `InteractionForm.tsx:283-284` (T057, approved and still open): the form offers both teams and all three sensitivity
   levels to everyone. A wrong pick is refused with a message that blames the user's role. FR-013, FR-028.
   Fix: decide `CR-F016-08`, then offer only what the user holds.
6. `services/bff/src/access/access-logging-steps.ts:60-77` and the interaction read doors (T066): one request writes
   several access-log entries (the builder's own store-call record shows two on a person timeline). FR-011 says one per
   request. Fix: gather them into one, or the security lead approves a change to FR-011 and the plan.
7. Screens give false or no information (FR-017, FR-025, FR-028):
   - `InteractionRecordPage.tsx:112`: Confirm drops its Idempotency-Key on every failure. After a lost reply, the next
     click is refused although the first one worked. `RemoveInteraction.tsx:55` already does this correctly.
   - `InteractionForm.tsx:294, 306`; `PeopleGrid.tsx:65-69`: while roles load, or if they fail, held roles show
     "(retired)" and no failure or retry is shown. A failed topic list just hides Topics (T067).
   - `InteractionForm.tsx:162-175, 208-211`: "Log an interaction" silently loses the pre-linked person if the read
     fails or is slow, or if the user adds someone else first.
   - `interaction-messages.ts:117-121`, `InteractionForm.tsx:213`: a too-long subject is told "Subject is needed"; a
     failed edit load talks about "history" and offers no retry (T068).
   Fix: keep the key on unknown outcomes, show loading and failed states, and word each refusal truthfully.
8. Accessibility (NFR-002, WCAG 4.1.3 and 2.4.3): `SourcePanel.tsx:81-90` does not announce the outcome that replaces
   "loading"; `register-form-parts.tsx:44` (reviewer) a server refusal beside Subject or Source is neither announced nor
   focused; `Timeline.tsx:313-315` "Show more" unmounts itself, so keyboard focus is lost.
   Fix: a live region for outcomes, focus the refused field, keep the button mounted and disabled.
9. `data/synthetic/interaction-answer-key.ts:165-185`; `tests/system/interaction-filters.test.ts`: the filter proof is
   far smaller than specified. The key's 27 combinations are type, role, topic, from+to and role+type only: none for
   person, owner or keyword. **No test sends the owner filter at all.** Every key `to` is the newest entry's day, so
   ignoring `to` still passes. Person and keyword are checked only against the hub's own replies. FR-012, FR-032,
   SC-004, Story 5 sc. 1. Fix: add those combinations (several together too) to the generator and key, with a `to` that
   excludes something.
10. Access and audit controls whose tests claim more than they check:
    - `interaction-filters.test.ts:84-107`: roles and words come from what the user already sees, so a role held only by
      a hidden link, or a word in an unreadable summary, is never tried (TS-09 names both). FR-011, FR-012.
    - `tests/security/interaction-canary-sweep.test.ts:153-171`: "access log down" is tried on one person timeline only,
      not the page, source, removed list, filter choices or organisation timeline. FR-011.
    - `tests/contract/interaction-change-history.test.ts`, `interaction-removal-history.test.ts`: neither reads the
      change history; they read the access log and timestamps. The mock also keeps old and new values for only a few
      columns (reviewer). FR-017, FR-019, FR-035, SC-005, SC-013.
    Fix: add the negative cases and read the history itself.

## Worth fixing

- **Re-approve at this gate:** G3 is stale for `plan.md`, `data-model.md`, `research.md`, `threat-model.md`,
  `contracts/interaction-bff.openapi.yaml` and `contracts/interaction-answer-key.schema.json`. G4 is stale for
  `tasks.md` (convergence appended Phase 16, uncommitted). Other features' contracts and tests also changed; see the G5
  pack.
- **Merge state:** `main` is 35 commits ahead (F-019, F-050) and also uses pack 2.8.0. `pack.json`, `generate-pack.ts`,
  `derive-seeds.ts`, `server.ts`, `problem.ts` and `door-registry.ts` changed on both sides. G4 plans the rebase to pack
  2.11.0 here. The checks must run again afterwards; what you approve now is the code before that merge.
- **Evidence still missing:** per the G5 and G6 packs, `gitleaks` was never run, the latest runs did not repeat the
  browser tests, and two port-bound tests did not pass. `records-offline` runs close to or over its time limit.
- **Organisation page store calls:** 41 measured against 14 planned at 300 people (T069). Needs a decision.
  `filter-choices.ts:56-62` also reads topics one interaction at a time (reviewer).
- **Calendar-event sources** cannot be set or opened (FR-023, FR-024, Story 6 sc. 1, 5). Not blocking here: the G4 notes
  leave DEC-F016-09 and CR-F016-06 to release.
- `access-changes.ts:56, 62` (reviewer; line 56 checked): a failed link or person read counts as "owns nobody", so a
  Relationship Owner is refused and logged during an outage. Return the store failure.
- `interaction-entry-kind.ts:59-72` (reviewer): "now" is not in the cursor, so an entry that passes its time between
  pages can appear twice (FR-004).
- `interaction-write-input.ts:47-50` (reviewer): 30 February is rolled into March; years outside the timeline's window
  save but never show (NFR-DAT-06).
- A draft saved with no people is on no timeline and there is no interaction list, so its owner cannot find it again.
  Needs a product decision.
- `RemoveInteraction.tsx:45-55`: Soft delete and Archive can share one retry key (T065).
- `source-view.ts:117-120` (reviewer): a deleted document is reported to its owner as "not yours".
- `interaction-removed-door.ts:73-81` (reviewer): offset paging can skip a row after a restore; rows past 5,000 are
  dropped silently.
- More than about 30 replaced links exceeds the 60-write change set with an unexplained `people` error (reviewer).
- Test strength (reviewer): timelines are compared for the one to three users each case names, not every seeded user
  (SC-001); `interaction-confirm.test.ts` takes expected access from the product's own `decideAction`; the retired-type
  filter test passes on an empty result; some source and removal cases skip silently.
- Other small items (reviewer): messages say "SRIH S&E Lead" rather than the contract's words; the `complete: false`
  filter-choices flag is ignored; "Log one" runs whichever action registered first; stale comments about 501 replies,
  future tasks and "2 to 10 writes" (RD-19).
- RD-03, RD-06 (advisory): `InteractionForm.tsx` is 327 lines and does mapping, loading, saving and layout.
- The G4 notes say the F-009 date test compares with the test clock; the G6 pack says it still uses the real clock
  (T072). Correct the code or the record.

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| **Q6** (G3 notes: confirm or change before G5) | A Relationship Owner updates interactions of owned stakeholders as well as their own |
| Q1 | Interactions are upcoming or history, never overdue |
| Q2 | Follow-up places stay hidden until a later feature fills them |
| Q3 | System entries look different; none are added here |
| Q4 | A confirmed interaction stays confirmed when changed |
| Q5 | An organisation timeline includes every unit below it |
| DEC-F016-07, -12 | Engager "shared" read as own only; `/interactions` holds only restore links |
| DEC-F016-09 | Calendar events answer "unavailable" |
| Build (G5 pack section 5) | Restore accepts no `If-Match`; a type can only be retired; 20 people per query; record header only; bad filters named `filters.<name>`; draft rule RS-20 kept in the mock |

## Checked and found sound

- **Pack output, counted from `sys-006.json`:** 198 interaction rows (150 base, matching SYN 9.1; 47 case rows; 1 fault
  row), 189 confirmed and 9 draft. 729 links; every interaction has at least one; 1 link has no role. 2 cases of one
  person with two roles. 10 people have more than 25 interactions and 7 have exactly one (maximum 164). The six default
  types plus one retired code. Both scopes (167 and 31) and all three levels (163, 27, 8). 7 topics. Notes on 7 rows,
  decisions 8, outcomes 7, stakeholder views 1. Sources: 2 email, 2 document, 1 calendar. 1 archived and 1 soft-deleted.
  Future-dated rows exist (stored as offset 0 with a later date).
- **Answer key:** 93 entries over 14 users: 40 timelines (15 people, 6 organisations), 14 confirmations, 50 removal
  steps, 10 sources, 50 writes. It uses its own access rule, not product code (reviewer).
- **Access (by reading, no run):** no leak of another user's draft, a removed interaction or a hidden person was found
  on the surfaces traced. Owner, status and link scope cannot be set by the caller. Source references accept only the
  named forms. The merged assistant on `main` rejects any record that is not active, so removed interactions would not
  become answer sources.
- **Writes:** interaction, links and topics go in one all-or-nothing change set with `If-Match`.
- **Screens:** mounted and reachable; group order, empty states, stale replies on filter change, masked fields and
  Canberra time behave as specified (reviewer, static read).
- **Scope of change:** no dependency added. Under human-owned paths the branch holds only this feature's approval
  records and packs. `implementation-notes.md` has "How to read this change" sections.
- Calendar events were raised as blocking by two reviewers; downgraded on the G4 decision above.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` (from the G5 pack) |
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` (from the G5 pack) |
| `governance/approvals/016-interaction-history/G3.yaml`, `G4.yaml` | as on this branch | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |

# UI contract: issue list and page, message library, position page (F-022)

**Owner patterns**: `design/design-system.md` (the design reference; P21), with the merged F-050 design system and modern
theme (`specs/050-design-system-and-modern/`, the record page and list patterns F-014 uses). F-050 theme and
components reused (`SensitivityBadge`, `StatusPill`, `Chip`, `MaskedValue`, `RecordPage`, `RecordHeader`, `RecordList`,
`RecordForm`, `useSave`). **Re-checked against `design/design-system.md` at tasks feedback 1 (Observed: the file exists)**:
lists use §8 `Toolbar`, `FilterPills`/`FilterChips` and `CardGrid` or `DataTable`, with `Skeleton`, `EmptyState` and
`ErrorState` for the loading, empty and error states; the record pages use the §12.1 header and two-column frame and the
status words use `StatusPill`; the forms and dialogs follow §12.4 (label above the field, 44 px inputs, error under the
field with an icon, a footer `ActionBar` with the secondary button then the navy primary, one primary per view); the
colours, type sizes and spacing are tokens only (§13 rule 3). No new pattern is added; if the pictures show one is
needed, it goes to the design reference first (§13 rule 2) and is recorded as a decision. The screens, themes and
named states to be pictured are in `plan.md` "P21 screen list"; the widths are the design-system §11 widths, **1440, 1024 and 390 px**. Words are Year 8 and say what happened and what to do next (FR-025). Every status is an icon
plus a word (`data-model.md` §7). The word "scope" never appears. Dates "27 Nov 2026", Canberra time.

## UI-01 Issue list (`/issues`; navigation item `issues` set `built: true`, CR-F022-06)
- Columns/cards: title, type chip, status (icon + word), owner, sensitivity badge.
- Filters: type, status, stakeholder role, client role; keyword search box (title, state of play).
- Empty: "No issues match. Clear the filters to see all issues you can open."
- Action **New issue** shown when the role allows create.

## UI-01a Issue form (`IssueForm`)
- The **State of play** field carries the hint "Where the issue stands, not views about a person." (PA-1, decided as
  `sensitive`; F-050's field-hint slot). The form, the link dialog, the version editor, the decision dialog and the
  blocked message with its discard offer are each in axe and keyboard checks (T-A11Y-01, T-KBD-01).

## UI-02 Issue page (`/issues/{id}`)
- Header: title, type chip, status, owner, sensitivity badge (no priority, no review date; A-05).
- Sections: State of play; Description; People (name, role, organisation); Interactions; Positions (title, type, and
  the current approved wording with the approved mark, or "No approved version yet").
- A position linked only in a draft the viewer may see says "Proposed, not approved".
- Actions from `allowedActions`: Edit, Close / Reopen, Link, New position.
- After creating an issue from a meeting, people in `notLinked` are listed with the message in UI-05 and a **Try
  again** button (only when the user may update the issue).

## UI-03 Message library (`/positions`; navigation item `positions` `built: true`)
- Cards: title, type, issue (or nothing), status (icon + word), marker for the audience only ("Draft v4 in progress",
  "v4 in review"), review date, "Review overdue" (icon + word), sensitivity badge.
- Filters: issue, stakeholder role, client role, type, status (Draft, In review, Approved, Retired, Discarded), and
  "My positions with a review overdue".

## UI-04 Position page (`/positions/{id}`)
- Approved section: wording with the **approved mark** (lock icon + "Approved"), "Version 3, approved 27 Nov 2026 by
  …". History: every approved version, newest first, each with the approved mark and "Not current" on earlier ones.
- Open version section (audience only): labelled "Draft — not approved" or "In review — not approved", never the lock;
  authors; for the owner and authors, the return comment ("Returned by … : …" or "Returned by the owner: …").
- Retired: "Retired" in words; history only; no current wording.
- Discarded (never approved, owner): **New version** opens an empty editor; title, type and wording must be filled in.
  Nothing from the discarded draft is shown or filled in (DEC-F022-13).
- Buttons only from `allowedActions`: New version, Edit draft, Submit, Approve, Return, Return to draft, Discard,
  Name approver, Change owner, Change review date, Link person, Retire.
- **Discard change in progress** is not a page button: it appears only inside the blocked message when the reply says
  `discardPossible`, with "This change in progress can be set aside."
- After a return that ends the approver's sight of the position, the screen goes to the library with the UI-05 message.
- Approve sends the `submissionNumber` shown on the page.

## UI-05 Messages (FR-025, FR-033; one list in `apps/web/src/features/message-library/library-messages.ts`)

| Case | Message |
|---|---|
| `change_in_progress` | "This position has a change in progress. Ask the position owner." (nothing else) |
| `change_in_progress` with `discardPossible` | the message above, then "This change in progress can be set aside." |
| `new_version_needed` | "Start a new version of this position and choose the issue there." |
| some people not linked, user may update | "The issue was saved, but these people were not linked. Try again." |
| some people not linked, user may not update | "The issue was saved, but these people were not linked. Ask someone who can change this issue to link them." |
| returned, no longer visible | "You returned this version. You can no longer see this position." |
| `own_draft` | "You helped write this version, so you can't approve it. Ask the position owner to name another approver." |
| `not_named_approver` | "Only the approver named on this position can approve or return it." |
| `approver_not_eligible` | "The named approver can't approve this position. Name another approver, then submit again." |
| `approver_is_self` | "You can't name yourself as the approver. Choose someone else." |
| `approver_still_eligible` | "The named approver can still decide this version, so only they can return it." |
| `content_changed`, `stale_submission` | "This version changed after it was submitted. Nothing was approved. Open it again to see the latest." |
| `version_open` | "There is already a version in progress. Finish or discard it first." |
| `version_in_review` | "This version is waiting for approval, so it can't be changed or discarded." |
| `version_locked` | "This version is locked. To change the wording, start a new version." |
| `not_retirable` | "Only a position with an approved version and no change in progress can be retired." |
| `retired` | "This position is retired. It can't have new versions." |
| return without comment | "Add a comment so the authors know what to change." |
| link without a role (400 `role`) | "Choose the role this person plays." |
| `role_side_mismatch` | "That role is not for this kind of person. Choose another role." |
| `link_target_not_found` | "<Field> can't be found. Choose another." (F-014's message, reused) |
| conflict (412) | "Someone changed this first. Nothing was changed." + Reload |
| unavailable / throttled / outcome_unknown | F-013's messages, reused |

## UI-06 Record pages (F-014, CR-F022-05)
- The Issues list on a person's and an organisation's page shows, for each issue: title, type chip, status and the
  state of play (F-006's masked word only if the setting ever names the field; it does not today).

## Test ids
`issue-list`, `issue-card`, `issue-page`, `library`, `position-card`, `position-page`, `approved-mark`,
`not-approved-label`, `open-version-marker`, `review-overdue`, `return-comment`, `blocked-message`.

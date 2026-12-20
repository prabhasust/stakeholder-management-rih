# Run book: F-018 capture

For the person who runs or supports the hub. Everything here is in simulated mode: no tenant, nothing deployed.

## Start

| To | Run |
|---|---|
| Start the whole system | `npm run start:local` |
| Build the data pack again | `npm run generate` |
| Build the Teams app package (written to `dist/teams-app/`, never deployed) | `npm run package:teams-app` |
| Run the capture suites with no network | `npm test -- --config vitest.capture-offline.config.ts` |
| Capture browser tests with matching switched on | `npm run test:e2e:capture-matching` |
| Quick speed check | `npm run test:perf:capture` |

The package script reads the hub's web address from `SRIH_HUB_ADDRESS`; without it the package names a placeholder.

The screens are at `/capture-inbox` and `/profile`, for users who may create interactions and hold a team.

## The calendar matching switch

- Calendar matching **ships off**. The switch is the constant `CALENDAR_MATCHING_SWITCHED_ON` in
  `services/bff/src/capture/calendar-matching-switch.ts`. It is not a setting: no user or administrator can change it.
- It is set to `true` only by a reviewed change that cites the security lead's recorded yes to DEC-F018-27.
- While off, no calendar is read, no opt-in or read-point row is written, and the profile page says matching is not
  switched on.
- Tests switch it on with the start option `calendarMatchingTestSwitch`, which the backend refuses outside a simulated
  test harness.

## Alerts

Each alert is a `flow.failed` security event holding the flow, the reason and the time. It holds no subject, address,
file name or note.

| Flow | Reason | Meaning | What to do |
|---|---|---|---|
| `capture-matching` | `calendar_unavailable` | Three matching runs in a row could not read one user's calendar | Check the calendar service. The next run after recovery carries on from where it was |
| `capture-attachment` | `label_not_applied` | A file was stored but its sensitivity label was not applied | Check the labels service. The hub stores it again with the same id until the label is on |
| `capture-attachment` | `still_waiting` | The 8th attempt found the service still unavailable or throttling | Check the document store. Attempts go on, at least an hour apart |
| `capture-attachment` | `retries_used_up` | A file could not be stored after 8 failures of another kind, or a file left the email before it was listed | Tell the user: the file is still in their mail if they kept it |
| `capture-attachment` | `interaction_closed` | The user can no longer open the interaction, so the file was not stored | Check whether the user's access was meant to change |

## Attachment states

A file the user chose to keep is tried at confirm, then by the session tick while the user is signed in. Time signed out
uses no attempt. The hub holds references only, never file content.

| State | Shown to the user who confirmed | Tried again? |
|---|---|---|
| `waiting` | "Not stored yet. It will be stored while you are signed in." | Yes |
| `label_not_applied` | "Stored, label not applied" | Yes |
| `stored` | The file appears under "Documents" | No |
| `email_gone` | "Could not be stored: the email has left your mailbox" | No |
| `retries_used_up` | "Could not be stored" | No |
| `interaction_closed` | Nothing: the user cannot open the interaction | No |

Two cases lose a file: the email is deleted before it is stored, or the user can no longer read the waiting reference.

## Common questions

| Report | Likely cause |
|---|---|
| "My inbox is empty" | In a normal start only pasted notes and seeded items reach the inbox: matching is off and there is no Outlook add-in |
| "I cannot add notes" | The user's role does not hold the column profile |
| "This item can only be dismissed" | A note whose owner lost the column profile, an email that has left the mailbox, or a colleague already recorded it without them |
| Kept files stay waiting outside simulated mode | Expected: no document filing is wired for sandbox or live yet |

## Rollback

1. Revert the F-018 merge commits.
2. Run `npm run generate`.

The new columns are optional and the tables are new, so nothing is migrated. Anything a person installed in a sandbox
(Teams app, app registration change) is removed by that person.

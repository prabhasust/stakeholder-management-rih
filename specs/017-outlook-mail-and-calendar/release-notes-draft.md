# F-017 Outlook mail and calendar connectors — release notes (draft)

**Needs input.** This is a draft for G5 and G7. Not released, not deployed. Every check was run in simulated mode only, against the two Outlook mocks.

## What is new

- **CON-02 Outlook mail connector** (`MailPort` 1.0.0).
  - Reads one message the signed-in user chose to save, from their own mailbox: sender, recipients, subject, body and
    the attachment list.
  - Reads a file attached to it, up to the attachment ceiling (**Proposal**: 4 MiB, DEC-F017-19).
  - Lists attached messages and links but never reads them.
  - No list, search, send or change.
- **CON-03 Outlook calendar connector** (`CalendarPort` 1.0.0).
  - Reads the signed-in, opted-in user's own events: a window, one event, and changes since a point the caller holds.
  - Private, confidential and personal events are never returned; a list reports only how many it left out.
  - Change subscriptions: set up after the receiving address answers its check; renewed; removed on opt-out.
  - Notifications are checked entry by entry against the caller's records.
- **Both connectors**:
  - Act only as the signed-in user, keep nothing between calls, and refuse live mode and any location other than
    Australia.
  - Retry within limits and stop behind a breaker.
  - Hold each user to a request limit.
  - Send only approved data classes.
  - Write one diagnostic per call with no content.
- **Two mocks**:
  - The Outlook mail and Outlook calendar mocks, started with the system.
  - Seeded from the synthetic pack, with five fault modes and the scenario engine's mail and meetings.
- **Ring-fence probe**: five sub-doors under `connector-endpoints`: `mail-message`, `mail-attachment`,
  `calendar-events`, `calendar-event` and `calendar-changes`.
- **Gateways** in the backend-for-frontend fill each call from the validated sign-in. There are no HTTP routes yet;
  F-018 adds them.

## What is not in this release

- No sandbox or live run. A person runs the sandbox checks after the items in `sandbox-handoff.md`: OI-01 (permission
  approvals), OI-03 (tenant location), OI-F017-03 (on-behalf-of exchange) and DEC-F017-11 (vendor facts).
- Pack 2.6.0 (T016) is blocked on F-006's and F-009's version pins. The seeds are at 2.5.0 with F-017's content.
- No read with no user present (OI-08); no notification mail to hub users (OI-05, F-032).

## Decisions a person owes before G5

- DEC-F017-19 and DEC-F017-23 values (architect).
- DEC-F017-21 confirmation and the C-03 residual (security lead).
- Contract lint (tech lead).
- The Story 1 scenario 8 wording (product owner).
- T016 (tech lead with the F-006 and F-009 owners).

## Rollback

Revert the merge commit. This restores pack 2.5.0, the 25 seed files and the generic mock parts. There is no partial
rollback and no data migration.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2 approved | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | — |
| `specs/017-outlook-mail-and-calendar/sandbox-handoff.md` | this run | — |

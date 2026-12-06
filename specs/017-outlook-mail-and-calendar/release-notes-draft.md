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
- No new pack version on this branch. The product owner decided on 6 Dec 2026 ("One bump, F-014 first";
  `review/convergence-feedback-1.md` item 1) that F-014 alone takes pack 2.6.0. F-017's seeds stay at 2.5.0 with
  F-017's content, and the F-006 and F-009 schema pins are unchanged on this branch. The code gate decided F-017's
  version on 6 Dec 2026 (`review/pr-feedback-1.md` items 1 to 3): **2.7.0**, set when F-017 is rebased on the merged
  F-014, with the F-006 and F-009 pins raised to 2.7.0 under CR-F017-05 (`change-requests.md`). F-017 merges only
  after F-014 and after the conditions in item 3 are met.
- No read with no user present (OI-08); no notification mail to hub users (OI-05, F-032).
- **Requirement IDs F-017 does not close** (the five that `check_traceability.py --stage implement` reports with no
  test). None is claimed here:
  - FS-CAP-06 (capture inbox), FS-CAP-07 (notes capture), FS-CAP-09 (storing attachments) and FS-CAP-10 (capture
    rate): **carried to F-018** (Capture), which owns them (`spec.md` coverage rows; `docs/roadmap.md` F-018 entry).
    F-017's FR-004 only supplies the attachment content FS-CAP-09 stores.
  - NFR-PRV-01 (privacy review of calendar matching): **Partial**. It is a review, not a behaviour a test can show.
    F-017 drafted `privacy-assessment.md`; the compliance owner signs the review before pilot go-live, and the
    calendar-matching part is F-018's.

## Decisions a person owes before G5

- DEC-F017-19 and DEC-F017-23 values (architect).
- DEC-F017-21 confirmation and the C-03 residual (security lead).
- Contract lint (tech lead).
- The Story 1 scenario 8 wording (product owner).
- F-017's pack version at merge, and the two version tests that fail until then (coordinator, at the code gate;
  T016 decision in `implementation-notes.md`).

## Rollback

Revert the merge commit. This restores the pack version and the 25 seed files the base had before the merge, and the
generic mock parts. There is no partial
rollback and no data migration.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2 approved | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | — |
| `specs/017-outlook-mail-and-calendar/sandbox-handoff.md` | this run | — |
| `specs/017-outlook-mail-and-calendar/review/convergence-feedback-1.md` | feedback 1, 6 Dec 2026 | `808d62318865` |
| `docs/roadmap.md` | F-018 entry | — |

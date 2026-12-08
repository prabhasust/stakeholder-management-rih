# Connector impact (D11) — F-018 Capture

**Ready for review.** F-018 adds no backend and no connector. It uses four connectors and changes two (CON-03, CON-08)
with their mocks in the same change. Every connector stays in simulated mode here; sandbox runs are by a person; `live`
is refused by each connector's factory (F-002). Mocks exist for all four.

| Connector | Target | Change | Mock | Sandbox | Live |
|---|---|---|---|---|---|
| CON-02 | SYS-002 Outlook mail | None | `mocks/outlook-mail` (F-017) | Person, after OI-01 and OI-F017-03 | Refused |
| CON-03 | SYS-021 Outlook calendar | 1.0.0 → 1.1.0 (CR-F018-03) | `mocks/outlook-calendar` (F-017), changed | Person | Refused |
| CON-05 | SYS-004 SharePoint | None | documents mock (F-007) | Person | Refused |
| CON-08 | SYS-006 Dataverse | Schema and rule (CR-F018-01) | records mock (F-005), changed | Person | Refused |
| — | SYS-003 Teams | No connector (platform for the tab) | — (tab view tested at 390×844) | Person | — |
| CON-01 | SYS-001 Entra ID | None to the connector; a nested app sign-in path in the web app (CR-F018-05) | identity mock (F-004) | Person | — |

## CON-02 Outlook mail (unchanged)

Operations used: `readSavedMessage` (save, source view, confirm check), `readAttachment` (store and retry). Values
used: `stableIdentity` (hashed into `SharedIdentity`), attachment `kind`, `sizeBytes`, `isInline`, `contentStatus`.
**Observed** `connectors/outlook-mail/port.ts`. Refusals and the attachment ceiling are F-017's (DEC-F017-19). Fault
modes exercised end to end by TS-37 and TS-06. A message has at most 250 attachments in CON-02's contract; capture
checks that itself and refuses a longer list, and stores every kept file up to it (data-model §9.2; TS-49).

## CON-03 Outlook calendar (CalendarPort 1.1.0)

- **Part A — `sharedIdentity`** (architect, DEC-F018-22): `CalendarEvent.sharedIdentity` from Graph `iCalUId`, string
  1 to 1,024 or `null`. The calendar Graph slice adds `iCalUId` to the `$select` of `listEvents`, `readEvent`,
  `readChanges`; `mapping.ts` stays the one mapping. The mock's seed (`sys-021.json`) gives the copies of one meeting
  in each attendee's calendar the same `iCalUId`, and each occurrence of a series its own **[Confirm]** (DEC-F018-19).
- **Part B — `readChosenEvent(context, {eventRef})`** (security lead, DEC-F018-05, OI-09): one chosen event, own
  calendar, no opt-in state; the privacy skip runs first; `not_found` for a marked event; `capabilities()` gains it. The
  mock serves the same `GET /me/events/{id}` path. **Built only if approved**; until then `saveToCaptureInbox` answers
  `calendar_matching_off` for a user not opted in.
- **Unchanged**: every other operation, the common refusals, opt-in refusal on `listEvents` and `readEvent`, the
  privacy skip. `setUpSubscription`, `takeNotification` and `answerAddressCheck` stay unused (Q2).
- **Tests**: contract tests for both parts against the slice; the five fault modes (down; slow, 10-second delay;
  throttled, 429; bad data; duplicate) for `listEvents`, `readEvent` and `readChosenEvent`; parity of simulated and
  sandbox results (by a person) — TS-46, TS-37.
- **Certification** for sandbox and live is left for a person (connector certification checklist).

## CON-05 SharePoint documents (unchanged)

Used through F-007's documents gateway: `storeDocument` with a `hubDocumentId` made at confirm, target = the
interaction's scope and sensitivity read at store time. **Observed**
`connectors/document-store/document-store-connector.ts:362-395`: a repeat with the same `hubDocumentId` finds the same
file (stored once) and applies the label again; it returns `stored_label_not_applied` with the failure category.
Capture never calls CON-12 (ADR-F018-04). Tests TS-31, TS-33, TS-37.

## CON-08 Dataverse records (CR-F018-01)

- Capture item columns: `interaction`, `sharedIdentity`, `noteText` (opinion, secured); `sourceType` value `note`.
- Interaction column: `sharedIdentity`.
- New tables: `srih_calendaroptin`, `srih_calendarreadpoint`, `srih_capturerate`, `srih_waitingattachment`, each
  `x-owner-column: user`; `TableName` gains them.
- New relationship `srih_interaction_document` through the existing `associate` and `listRelated`.
- Records mock rule **RS-21** (`mocks/record-store/capture-owner-rule.ts`): owner-only reads and writes, service identity
  refused, RS-17 count leaves the tables out; a confirmed or dismissed item refuses every change, and an opt-in row
  every change except archiving. A copy of the F-006 rule (CR-F018-02 A), early warning only.
- Change sets stay within the existing 60 writes (data-model §9). Real store: user-owned tables at User depth (§8).
- Operations used: `createRecord`, `readRecord`, `listRecords`, `updateRecord`, `archiveRecord`, `applyChangeSet`,
  `associate`, `listRelated`. Tests TS-24, TS-25, TS-37.

## SYS-003 Teams and CON-01 sign-in

No connector for Teams: the Teams client hosts the web app's tab (`pattern: platform for the tab`). Sign-in in the tab
and in the add-in uses MSAL nested app authentication from the existing `@azure/msal-browser` 5.30.0, falling back to
F-004's sign-in (DEC-F018-14 **[Confirm]**). No Graph scope is added; the app registration change is OI-02. Test TS-34.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/contracts/capture-ports.md`, `architecture/change-requests.md` | this stage | current hashes in `governance/packs/018-capture/G3-pack.md` §1 |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` | F-017 | `a8ee99e1f33f` |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-02.md` | F-017 | `4e655284dfa0` |
| `connectors/document-store/document-store-connector.ts` | F-007 | `a1239fd3e6a1` |

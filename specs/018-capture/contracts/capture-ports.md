# Contract: in-process interfaces and packages of F-018

**Ready for review (G3).** Written before code (P5). Names match `data-model.md`, `capture-bff.openapi.yaml` and
`docs/architecture/architecture.md` §16.

## 1. `CalendarPort` 1.1.0 (CON-03, change request CR-F018-03)

**Source**: FR-020 (shared identity), FR-038 (one chosen event without opt-in); OI-09. **Observed** today:
`connectors/outlook-calendar/port.ts` is `CalendarPort` 1.0.0 with ten operations; `CalendarEvent` has no shared
identity; `readEvent` refuses `optInState` missing or `opted_out` (`forbidden`, `ruleId: "opted_out"`).

Both parts are additive (minor version, IA-14). Every other operation, the common refusals and the privacy skip are
unchanged.

### Part A — `sharedIdentity` on `CalendarEvent` (decided at G3 by the architect)

| Field | Graph source | Type | Rule |
|---|---|---|---|
| `sharedIdentity` | `iCalUId` (added to the `$select` of `listEvents`, `readEvent`, `readChanges`) | string 1 to 1,024, or `null` when Graph sends none | The same for one meeting in every attendee's calendar; different for each occurrence of a series **[Confirm]** (a person checks in the sandbox before the first sandbox run; research R-05) |

The calendar mock gives every seeded event an `iCalUId` from the seed (`sys-021.json` gains it; CR-F018-07), the same
for the copies of one meeting in each attendee's calendar. `mapping.ts` stays the one place Graph names meet hub names.

### Part B — `readChosenEvent` (built **only** if DEC-F018-05 approves it; owner: security lead; at G3)

| Operation | Input (limits) | Success | Failures (besides the common ones) |
|---|---|---|---|
| `readChosenEvent(context, {eventRef})` | `eventRef` 1 to 512, `[A-Za-z0-9=+/_-]` | `CalendarEvent` | `not_found` (also for a privacy-marked event, unchanged), `bad_data` |

It reads exactly one event the signed-in user chose, from their own calendar, with no opt-in state. The privacy skip
runs first, as on every route. It is used only by `saveToCaptureInbox` (a meeting the user saves) and by
`getCaptureItemSource` for a hand-saved item. It does not depend on the calendar matching switch. `capabilities()` gains `"readChosenEvent"`. The mock serves the same
`GET /me/events/{id}` path, so no Graph slice changes. Until DEC-F018-05 is approved, the operation does not exist,
`saveToCaptureInbox` answers a not-opted-in user's meeting with `calendar_matching_off`, and the source of a hand-saved
meeting is read only while the user is opted in (else outcome `matching_off`). While calendar matching is not switched
on nobody can be opted in, so without DEC-F018-05 a meeting save answers `meeting_save_not_available`. CR-F016-06 (`readEventOpenedByUser`,
F-016) asks for the same kind of read; the two are decided together (OI-11).

## 2. Capture modules (backend, `services/bff/src/capture/`)

Domain modules import no vendor name (BE-03). Each is one job, named for it (P2).

| Module | Exports | Requirement |
|---|---|---|
| `capture-access.ts` | `mayUseCapture(user)`, `captureAccessOf(user) → {scope, sensitivity}` (data-model §8), `mayAddNotes(user)` | FR-040, FR-041, FR-025 |
| `capture-records.ts` | `ownItems`, `ownItem`, `ownOptInDecision`, `ownReadPoint`, `ownRateRecords`, `ownWaitingAttachments`: every read with `user eq me` | FR-041 |
| `source-people.ts` | `sourcePeopleOfMessage`, `sourcePeopleOfEvent` (the user kept in; listed by data-model §2.1) | FR-004, FR-011, FR-020 |
| `fit-to-column.ts` | `fitSourcePeople`, `fitProposedFields`, `attachmentKeyOf(ref)`: the caps and cutting rules (measured as written) that keep both columns within 4,000 (data-model §2.1, §2.2) | FR-019 |
| `calendar-matching-switch.ts` | `CALENDAR_MATCHING_SWITCHED_ON` (`false` until DEC-F018-27 has a recorded yes), `isMatchingSwitchedOn(testSwitch)`; the backend start option `calendarMatchingTestSwitch` is refused outside the simulated test harness (data-model §3.1) | FR-006, FR-007 |
| `confirm-writes.ts` | `confirmChangeSets(input, rateRecord, keptFiles) → {confirm, followUps}`: the arithmetic of data-model §9 and §9.2, a pure function | FR-016, FR-021 |
| `capture-locks.ts` | `withSourceLock(user, identity, work)` (save **and** matching), `withAttachmentLock(user, work)` (confirm and retries), `withRunLock(user, work)`; in memory, one process (data-model §9.1) | FR-003, FR-012, FR-024 |
| `people-matching.ts` | `matchPeople(sourcePeople, onDate, reader) → ProposedPerson[]` over people the user may open; shared addresses never matched | FR-004, FR-044 |
| `review-marks.ts` | `marksOf(item, matches, settings)`; automatic reply by subject prefix (setting `capture.automaticReplyPrefixes`, DEC-F018-10) | FR-005, FR-008 |
| `save-to-inbox.ts` | email and meeting save (dedupe, create, audit, event) | FR-001 to FR-003, FR-038 |
| `notes-to-inbox.ts` | note item | FR-025, FR-042 |
| `already-recorded.ts` | `findRecorded(sharedIdentity, matchedPeople, reader)` → `closed` \| `needs_owner` \| `none`; `withIdentityLock(identity, work)` | FR-020; ADR-F018-06 |
| `confirm-capture.ts` | the confirm sequence and its change sets (data-model §9) through F-016's `confirmedInteractionWrites` (CR-F018-04 part B) | FR-016, FR-018, FR-021 |
| `dismiss-capture.ts` | dismissal (emptying in one update) | FR-017 |
| `calendar-matching.ts` | `currentDecision` (R1 and the access test, data-model §3), `setDecision`, `runMatching` (windows, selection, dedupe, re-check, read point, failed-run count) | FR-006 to FR-012 |
| `waiting-attachments.ts` | `writePendingReferences(remainderRow)`, `tryStore(reference)`, `retryDue(user)`, state changes, support alerts | FR-021, FR-024 |
| `capture-rate.ts` | `rateOf(user, from, to)` | FR-027 |
| `capture-logging.ts` | access-log entries for restricted or ring-fenced capture reads (F-006 `logged-read`), audit and `record.change` (F-008) | FR-043, FR-045 |

HTTP handlers: `services/bff/src/api/capture-doors.ts` (reads) and `capture-write-doors.ts` (writes), mounted in
`server.ts`; inputs checked against the contract before any domain call.

## 3. F-016 write path used by capture (CR-F018-04 part B)

```ts
// services/bff/src/interactions/confirmed-write.ts (extracted from interaction-write-doors.ts, behaviour unchanged for F-016's doors)
export type SourceAcceptance =
  | { kind: "checked-by-f016"; source: ParsedSource }          // email or document: F-016's checkSource, as today
  | { kind: "own-capture-item"; sourceType: "calendar-event"; reference: string } // kept without a calendar read
  | { kind: "note" }                                             // sourceType "note", empty sourceLink
  | { kind: "none" };
export function confirmedInteractionWrites(input: InteractionInput, owner: string, source: SourceAcceptance, sharedIdentity: string | null): ChangeSetWrite[];
```

F-016's own create door never builds `own-capture-item` or `note`, so a `calendar-event` reference sent through it is
refused exactly as today (Story 3 sc. 19). Only `confirm-capture.ts` builds `own-capture-item`, and only after checking
that the reference equals the reference of the confirming user's own `new` item. `viewSource` answers `no_source` for
`note` and still `source_unavailable` for `calendar-event` (DEC-F016-09 unchanged).

## 4. Support alerts

Capture raises an alert by sending F-008's security event `flow.failed` with `{flow: "capture-attachment" |
"capture-matching", reason: "label_not_applied" | "still_waiting" | "retries_used_up" | "interaction_closed" |
"calendar_unavailable",
occurredAt}`, no user content, no file name and no address (D20, BRU-12). F-008's "Flow failure" rule turns it into the
UST support alert, as F-007's documents gateway already does for held moves (**Observed**
`services/bff/src/documents/documents-gateway.ts:206-235`). DEC-F018-07.

## 5. Web session tick (`apps/web/src/features/capture/capture-session-tick.ts`)

On sign-in (after the shell has the user's access) the app reads `getCaptureSettings`, ticks once, and then ticks every
`sessionTickMinutes` (setting `capture.sessionTickMinutes`; default 10, allowed 5 to 15; DEC-F018-02) while the app is
open, for a capture user only. A tick is: `POST
/api/v1/capture/calendar-matching/runs`, then `POST /api/v1/capture/waiting-attachments/retries`, then refresh the count.
A failed tick is silent and tried at the next interval; it never shows data. Ten minutes plus one run stays inside the
30 minutes of FR-009 for a signed-in user. Teams tabs and the browser use the same code.

## 6. Outlook add-in package (`apps/outlook-add-in/`)

**Source**: FR-039; ADR-F018-05. **Built only if the security lead approves DEC-F018-13 at G3.** The interim is the
most restrictive: no manifest, no add-in page, no office.js and no content-security-policy exception are built, and
FR-039 and the one action in Outlook (FS-CAP-01) are not met. `saveToCaptureInbox` is built and tested either way.

| Part | Content |
|---|---|
| `manifest.template.xml` | Add-in-only XML manifest **[Confirm]** (version 1.1, `MailApp`), `Permissions: ReadItem`, one command button "Save to Hub" on the read surface of a message and of an appointment, `SourceLocation` = `{hubAddress}/outlook-add-in/save.html`. `{hubAddress}` and the add-in id are filled from the environment profile by `npm run package:outlook-add-in`; no secret, key or application permission. |
| `save.html`, `src/save.ts` | Loads office.js from Microsoft's address (the only script not served by the hub; CSP allows only that host), gets the open item's id (`Office.context.mailbox.item.itemId`, converted to the REST form **[Confirm]**) and its kind, signs the user in through the hub's own MSAL configuration (nested app authentication, falling back to a dialog) **[Confirm]**, and calls `saveToCaptureInbox` on the backend-for-frontend with the user's hub token. Shows the outcome in plain words. Reads nothing else from Outlook. |
| Output | `dist/outlook-add-in/manifest.xml` and the two static files in the web build. Not deployed or installed by this feature. |

## 7. Teams app package (`apps/teams-app/`)

**Source**: FR-026; ADR-F018-05; F-010 R-09 (**Observed** `specs/010-web-app-shell/plan.md:100`).

| Part | Content |
|---|---|
| `manifest.template.json` | Teams app manifest **[Confirm]** schema version, one static personal tab whose address is `{hubAddress}/?host=teams&theme={theme}&page=home`, `validDomains` = the hub host only, `webApplicationInfo` = the hub's client id and its `api://` resource (for single sign-on; no Graph scope), no bot, no message extension. |
| `color.png` (192×192), `outline.png` (32×32) | Made by `scripts/teams-app/make-icons.ts` from the product mark (no organisation logo). |
| Output | `dist/teams-app/` (manifest and two icons). A person zips and loads it in the sandbox. Not deployed or installed by this feature. |

Single sign-on in the tab uses MSAL's nested app authentication from the existing `@azure/msal-browser` 5.30.0
(**Observed** `package.json`), with no Teams library (DEC-F018-14). If the sandbox check shows Teams needs the Teams
JavaScript client library (radar `trial`, `proposed`), adding it is a new dependency with its own ADR and change request.
A failed single sign-on shows the sign-in message and no data (FR-026; P-15).

## 8. Versioning

`capture-bff.openapi.yaml` starts at 1.0.0. `CalendarPort` becomes 1.1.0 (CR-F018-03). A breaking change is a new
version and a change request (IA-14).

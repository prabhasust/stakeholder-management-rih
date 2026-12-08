# Data model: Capture (F-018)

**Ready for review (G3).** Phase 1 output of `/speckit-plan`. Every name here is spelled the same way in `plan.md`,
`contracts/capture-bff.openapi.yaml`, `contracts/capture-ports.md`, `contracts/capture-screens-ui.md` and
`docs/architecture/architecture.md` §16. Labels: **Source** (with id), **Decision** (with owner), **Proposal** (this
plan's; approving G3 confirms the ones marked so), **Observed** (checked in this checkout on 2026-12-08).

Every table below lives in the record store (SYS-006 Dataverse; the records mock in simulated mode) and is reached only
through CON-08 as the signed-in user (A-02; P20). Each is a schema change under CR-F018-01 (ADR-F018-01), classified
under DC-02 here before any model, contract or screen uses it.

## 1. Values used everywhere

| Name | Values (code spelling) | Shown to the user as | Source |
|---|---|---|---|
| `sourceType` (capture item and interaction) | `email`, `calendar-event`, `note` | "Email", "Meeting", "Note" (icon and word) | FS 5.2; F-016 `SOURCE_TYPES` (**Observed** `services/bff/src/interactions/source-reference.ts:9`: `email`, `calendar-event`, `document`); `note` added by CR-F018-04 (P-14) |
| `status` (capture item) | `new`, `confirmed`, `dismissed` | "New", "Confirmed", "Dismissed" | **Observed** existing enum, `capture-item.schema.json` |
| `matchingState` (calendar matching) | `on`, `off` | "On", "Off" | FS-CAP-02 |
| `reviewMark` (computed, never stored except `meeting_cancelled`) | `automatic_reply`, `no_known_stakeholder`, `meeting_cancelled`, `source_gone`, `already_recorded_needs_owner`, `note_masked` | "Automatic reply", "No known stakeholder", "Meeting cancelled", "The email is no longer in your mailbox", "Already recorded", "Notes hidden" | FR-005, FR-008, FR-020, FR-042; F-016 FR-024 |
| `attachmentState` (waiting attachment reference) | `waiting`, `label_not_applied`, `stored`, `email_gone`, `retries_used_up` | "Not stored yet", "Stored, label not applied", (not listed: shown as a document), "Could not be stored: the email has left your mailbox", "Could not be stored" | FR-021, FR-024 |
| `notSavedReason` (attachment that is never stored) | `attached_item`, `link`, `too_large`, `not_ticked` | "An attached message is not saved", "A link to a file kept elsewhere is not saved", "Larger than 4 MB, not saved", (unticked: no reason shown) | FR-022; F-017 Decision Q6; DEC-F017-19 |
| `outcome` of a save | `created`, `already_saved`, `already_confirmed` | (201) / "Already in your capture inbox" / "Already recorded as an interaction" | FR-003 |
| `alreadyRecorded.kind` (review) | `closed`, `needs_owner` | "Already recorded" (closed) / "Already recorded. Ask {owner} to add you." | FR-020 |

## 2. Capture item (`srih_captureitem`, F-005, extended)

**Source**: FS 5.2; FR-019, FR-041, FR-042; DEC-F005-03. **Observed** existing columns:
`packages/canonical-model/schemas/capture-item.schema.json` (`sourceType` ≤ 50, `sourceReference` ≤ 2,000,
`proposedMatches` ≤ 4,000 `general-personal`, `proposedSummaryAndFields` ≤ 4,000 `restricted`, `status`, `user`, plus
the common columns).

| Column | Type and limits | Data class | New? | Meaning |
|---|---|---|---|---|
| `sourceType` | enum above | general | existing (values `note` added) | Where the item came from |
| `sourceReference` | ≤ 2,000; `messageRef` or `eventRef` (`[A-Za-z0-9=+/_-]`, 1 to 512); empty for `note` | general | existing | The one item the user chose or matching found |
| `proposedMatches` | ≤ 4,000; JSON `SourcePeople` (§2.1) | general-personal | existing | The source's people as the source gives them (name, work email, part). **Not** the register matches: those are worked out each time the item is opened (FR-004) |
| `proposedSummaryAndFields` | ≤ 4,000; JSON `ProposedFields` (§2.2) | restricted | existing | Title, type, times, attachment list, stored marks |
| `status` | `new` \| `confirmed` \| `dismissed` | general | existing | |
| `user` | uuid of the hub user | general-personal | existing | The owner; the only reader and writer (RS-21) |
| `interaction` | uuid, lookup to `srih_interaction`, nullable | general | **new** | Set when confirmed or closed as "Already recorded" (FR-016, FR-020) |
| `sharedIdentity` | 64 lowercase hex characters, nullable | general | **new** | `SharedIdentity` (§7); cleared at dismissal (FR-017) |
| `noteText` | ≤ 4,000 characters, nullable; `x-secured: true` | opinion | **new** | Pasted notes (FR-042); never in a list, count, message, event or log |
| common columns | `scope`, `sensitivity`, `state`, `owningTeam`, `version`, `createdOn`, `modifiedOn` | general | existing | Scope and sensitivity by the rule of §8, fixed at creation (RS-13) |

**Proposal**: `noteText` holds at most **4,000 characters** (DEC-F018-04): the interaction's `notes` column holds 4,000
(**Observed** `interaction.schema.json`), and confirming carries the note whole into it (FR-042). The pack's 500-word
note must fit (a test, TS-27). A longer note is refused with "Notes can be up to 4,000 characters."

### 2.1 `SourcePeople` (in `proposedMatches`)

```json
{"people": [{"name": "string ≤ 200", "workEmail": "string ≤ 320", "part": "sender|recipient|organiser|attendee", "declined": false}],
 "notListed": 0}
```

At most 40 people (**Proposal**, DEC-F018-15); `notListed` counts the rest (the review says "and {n} more people not
listed"). A person who declined a meeting is kept with `declined: true` and never matched (FR-008). The user's own
address is left out. Nothing here names a register person: matching happens at open, over people the user may open now.

### 2.2 `ProposedFields` (in `proposedSummaryAndFields`)

```json
{"title": "string ≤ 200", "interactionType": "email|meeting|note", "occurredAt": "date-time", "endsAt": "date-time|null",
 "attachments": [{"attachmentRef": "string ≤ 512", "name": "string ≤ 255", "kind": "file|attached_item|link",
                  "sizeBytes": 0, "isInline": false, "notSavedReason": "attached_item|link|too_large|null"}],
 "storedMarks": ["meeting_cancelled"], "countedOn": "date|null"}
```

`interactionType` uses the interaction type codes of the setting `interaction.types` (F-016 ADR-F016-03); `email`,
`meeting` and `note` must be active codes there (**Assumption**, checked by TS-27; a missing code leaves the type empty
on the form). At most 20 attachments listed (**Proposal**). After dismissal, confirmation or "Already recorded" closing,
`proposedMatches`, `proposedSummaryAndFields`, `noteText` and `sharedIdentity` are all emptied (FR-017, FR-020).

### 2.3 States

```text
          save / match / add notes
                    │
                    ▼
                 ┌─────┐  confirm (one change set) ┌───────────┐
                 │ new │──────────────────────────▶│ confirmed │  points to its interaction; values emptied
                 └─────┘──┐                        └───────────┘
                    │     └─ open or confirm finds an interaction the user may open that links every matched person
                    │        ("Already recorded", kind closed) ──▶ confirmed
                    ▼ dismiss
              ┌───────────┐
              │ dismissed │  keeps only status, sourceType, sourceReference, user, time, scope, sensitivity
              └───────────┘
```

No other transition exists. A `confirmed` or `dismissed` item is never changed again (RS-21 refuses a change unless the
status is `new`).

## 3. Calendar matching opt-in (`srih_calendaroptin`, **new**)

**Source**: FS-CAP-02; FR-006, FR-007, FR-041; **G2 binding condition R1** (DEC-F018-01).

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | The owner |
| `decision` | `on` \| `off` | general-personal | |
| `decidedAt` | date-time (UTC) | general-personal | When the user decided (or when the hub recorded `off`, below) |
| `recordedBy` | `user` \| `no_readable_record` | general | `no_readable_record`: the hub wrote `off` because the user could read no opt-in record (R1) |
| common columns | scope, sensitivity by §8 | general | |

**Append only.** A change is a new row; no row is ever updated or archived (RS-21 refuses both).

**The current decision** (R1, the restrictive rule): read as the user, own rows only, newest `decidedAt` first, one row.
- The newest readable row is `on` → matching is on, and the **current opt-in** is that row (`decidedAt` is the opt-in
  time). An older `on` row never turns matching back on.
- The newest readable row is `off` → off.
- No readable row → **off**, and on a request from a capture user (FR-040) the hub writes a row `{decision: off,
  recordedBy: no_readable_record}` under the user's current access before answering. This newer row still wins after
  the old access returns.

Test TS-14 plays the R1 scenario: the user loses a scope; then opts out, or does nothing; then regains the scope. The
calendar mock's request log shows no read.

## 4. Calendar read point (`srih_calendarreadpoint`, **new**)

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner |
| `optIn` | uuid of the `srih_calendaroptin` row it belongs to | general | A read point counts only for the current opt-in |
| `readUpTo` | date-time (UTC), nullable | general | Every meeting that ended at or before this was looked at |
| common columns | | general | |

Created with `readUpTo: null` in the same change set as an `on` row. At opt-out it is **discarded**: `readUpTo` set to
`null` and the row archived, in the same change set as the `off` row (FR-007). A read point whose `optIn` is not the
current opt-in is never used. Survives a restart (P-16): it is a store record.

## 5. Capture rate record (`srih_capturerate`, **new**)

**Source**: FS-CAP-10; FR-027.

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner |
| `captureItem` | uuid | general | The item matching found or the hand-saved item matching also found |
| `countedOn` | date (Canberra day of the meeting's end) | general-personal | |
| `confirmed` | boolean | general-personal | `true` once the item is confirmed or closed as "Already recorded" |
| common columns | | general | |

One per item (a second create for the same `captureItem` is refused by the BFF's check and the change-set order, §9).
Nothing about the meeting or its people. Figures (§10) are computed from the user's readable rows only.

## 6. Waiting attachment reference (`srih_waitingattachment`, **new**)

**Source**: FR-021, FR-024; IT-122; Q5.

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner (the user who confirmed) |
| `interaction` | uuid | general | The interaction the file belongs to |
| `messageRef` | 1 to 512 | general | The saved email |
| `attachmentRef` | 1 to 512 | general | The attachment |
| `attachmentName` | ≤ 255 | sensitive | Shown to the owner only ("letter.pdf: Not stored yet") |
| `hubDocumentId` | uuid | general | Made at confirm; CON-05 stores once by this prefix (DEC-F007-06) |
| `attachmentState` | `waiting` \| `label_not_applied` \| `stored` \| `email_gone` \| `retries_used_up` | general | |
| `attempts` | integer 0 to 8 | general | Only requests from the user's signed-in app count (FR-024) |
| `nextAttemptAt` | date-time | general | At least 10 minutes after the last attempt (DEC-F018-06) |
| `alerted` | `none` \| `label_not_applied` \| `retries_used_up` | general | Which support alert was raised (no content) |
| common columns | scope, sensitivity by §8 | general | |

No content, ever (P20). A row in `stored` is archived. A row the owner can no longer read is never retried (the second
exception to "none lost", FR-024).

## 7. Shared identity (`SharedIdentity`)

**Source**: FR-020; F-017 DEC-F017-07; ADR-F018-06.

`SharedIdentity = lowercase hex SHA-256 of "<kind>:<identity>"`, where kind is `email` or `calendar-event` and identity
is CON-02's `stableIdentity` (Graph `internetMessageId`) or CON-03's new `sharedIdentity` (Graph `iCalUId`, CR-F018-03
part A; different for each occurrence of a series **[Confirm]**). The hash keeps a sender's domain out of the record.
Held on the capture item (cleared at dismissal) and on the interaction (new column, CR-F018-01; data class general).
A note has none.

## 8. Scope and sensitivity of every capture record (FR-041)

**Source**: FR-041; DC-01; NFR-SEC-D03; **Observed** scope values `network`, `retail-facing`,
`network-and-retail-facing`, `hub-wide` and levels `general`, `sensitive`, `restricted` (`common.schema.json`).

`captureAccessOf(user)` (one function, `services/bff/src/capture/capture-access.ts`):
1. `teamScopes` = the user's team scopes (not `hub-wide`). None → the user may not use capture (FR-040; refused 403).
2. `scope` = the one team scope, or `network-and-retail-facing` when the user holds both (the combined scope, which
   needs both).
3. `sensitivity` = the **lowest** of the user's clearances across `teamScopes` (the highest level cleared in every one).
   Example: cleared `restricted` in `network` and `sensitive` in `retail-facing` → `network-and-retail-facing`,
   `sensitive` (Story 3 sc. 17).

Applied to the capture item, the opt-in row, the read point, the rate record and the waiting attachment reference at
creation, and never pre-filled onto the interaction (FR-015, FR-041).

**Owner-only (RS-21, CR-F018-01 part E; F-006 rule CR-F018-02 part A)**: for the five tables above, a row is read,
listed, counted, created, changed or archived only by the hub user named in its `user` column, and only within the usual
scope and sensitivity rule (RS-09). Every other caller, every role and the backend service identity get the answer for
a missing row. The five tables are left out of RS-17's count by scope. Every BFF read asks with `user eq <me>`; the
hub never reads wider and filters afterwards.

## 9. What one confirm writes (one change set, all or nothing)

**Source**: FR-016, FR-020, FR-024, FR-027; F-016 CR-F016-01 part F (change sets up to 60 writes).

1. Create `srih_interaction`: `status: confirmed`, `responsiblePerson` = the user, the form's fields, scope and
   sensitivity the user chose, `sourceType` and `sourceLink` (the item's `sourceReference`; empty for `note`), `notes`
   = form notes (the note text for a note item, only with the column profile), `sharedIdentity`.
2. Create each `srih_link` (person, role, `roleSource: user`) and associate each topic.
3. Update the capture item: `status: confirmed`, `interaction`, values emptied (§2.2) — with `If-Match`.
4. Update the rate record, when one exists: `confirmed: true`.
5. Create one `srih_waitingattachment` per kept storable attachment, `attachmentState: waiting`.

At most 40 links and 10 topics (DEC-F016-08) plus 20 attachments keep the set under 60 writes. After the set is
committed, the BFF tries each waiting attachment once (§11); a failure there never undoes the interaction (FR-024).

## 10. Capture rate figures (`CaptureRate`)

`matched` = the user's readable rate records with `countedOn` in the range; `confirmed` = those with `confirmed: true`;
`rate` = `confirmed / matched` rounded to a whole per cent, or `null` when `matched` is 0 (FR-027; P-07). Range: at most
366 days; default the last 90 days ending today (**Proposal**, DEC-F018-18).

## 11. Waiting attachment life

```text
 confirm ─▶ waiting ──store ok──────────────────────────────▶ stored  (srih_document created and associated; row archived)
              │  └──store ok, label not applied ─▶ label_not_applied ─(repeat store, same hubDocumentId)─▶ stored
              │                                       │ alert support at first entry (no content)
              ├──CON-02 not_found ─▶ email_gone (user told on the interaction)
              └──8 attempts used ─▶ retries_used_up (user told; support alerted, no content)
```

An attempt runs only inside a request from the owner's signed-in app (confirm, or `retryWaitingAttachments` on the
session tick). It re-reads the attachment from the user's own mailbox through CON-02 and stores it through CON-05 in
the folder for the interaction's scope and sensitivity **read at that time** (FR-024). Capture makes no label call: a
label is retried by repeating `storeDocument` with the same `hubDocumentId`, which finds the same file and applies the
label again (**Observed** `connectors/document-store/document-store-connector.ts:374-381`).

## 12. Interaction documents (`srih_interaction_document`, **new** many-to-many)

**Source**: FR-021 ("listed as a document of the interaction"). **Observed**: no relationship between an interaction and
a document exists (`mocks/record-store/scope-change.ts:132-139`: a document is reached only as a link artefact). CR-F018-01
part D adds the relationship `srih_interaction_document`, used through F-005's `associate` and `listRelated` (added by
CR-F016-01 part D). A `srih_document` row (title = attachment name, `url`, `driveId`, `driveItemId`, `documentType:
"Correspondence"`, `sensitivityLabel`, `documentDate` = the email's received date, scope and sensitivity of the
interaction, `responsiblePerson` = the user) is created only when the file is stored **with** its label; until then only
the owner sees the file, from their waiting reference (FR-021, P-19).

## 13. Seeds and answer key (pack 2.13.0)

**Source**: FR-034 to FR-037. Base **Observed**: `data/synthetic/config/pack.json` `packVersion: "2.12.0"` at this
branch's base (`ef4f7804` on `main`, plus the F-016 merge `9a1d42d8`). F-018 takes **2.13.0** (DEC-F018-09); task T001
re-reads the base and takes the next minor if another feature merged first.

- `data/synthetic/capture-items.ts` (**new**, named for later features): builds every FR-035 case by script from
  `config/capture-plan.json` (**new**; WVR-002 text, screened under manifest decision 5).
- Seeds touched: `sys-002.json` (mail cases), `sys-021.json` (calendar cases), `sys-006.json` (capture items, opt-in
  rows, rate records, the access plant), `seeded-hub-users.json` (unchanged shape; `calendarOptIn` marks read as the
  seeded opt-in rows). Every seed records `2.13.0`.
- `data/synthetic/capture-answer-key.ts` → `answer-key/capture-answer-key.json`, validated by
  `contracts/capture-answer-key.schema.json`. Each entry is written **before** its item's text is generated (SYN-KEY-04).
- Classes: mail items ≤ `sensitive`, calendar items ≤ `general-personal` (Q3).

## 14. Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `packages/canonical-model/schemas/capture-item.schema.json` | F-005 | `1be08e8f42bd` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-016 | observed in this session |
| `packages/canonical-model/schemas/common.schema.json` | F-005 | observed in this session |
| `connectors/outlook-calendar/port.ts` | CalendarPort 1.0.0 | `9f73c7b74493` |
| `connectors/outlook-mail/port.ts` | MailPort 1.0.0 | `ea0574dd86a6` |
| `connectors/document-store/document-store-connector.ts` | F-007 | observed lines 362-395 |
| `data/synthetic/config/pack.json` | 2.12.0 | observed |

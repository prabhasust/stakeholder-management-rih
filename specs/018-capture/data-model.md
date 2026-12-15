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
| `attachmentState` (waiting attachment reference) | `waiting`, `label_not_applied`, `stored`, `email_gone`, `retries_used_up`, `interaction_closed` | "Not stored yet", "Stored, label not applied", (not listed: shown as a document), "Could not be stored: the email has left your mailbox", "Could not be stored", (not shown: the user cannot open the interaction) | FR-021, FR-024; P-18 |
| `origin` (capture item, while `new`) | `saved` (the user saved or added it by hand), `matched` (calendar matching made it) | (not shown) | FR-007, FR-008, FR-038 |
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
| `proposedSummaryAndFields` | ≤ 4,000; JSON `ProposedFields` (§2.2) | restricted | existing | Origin, title, type, times, attachment list, stored marks |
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
{"people": [{"name": "≤ 80", "workEmail": "≤ 254", "part": "sender|recipient|organiser|attendee", "declined": false}],
 "notListed": 0}
```

A person who declined a meeting is kept with `declined: true` and never matched (FR-008). **The user is kept in the
list** like anyone else, so they are proposed (as an internal person) and counted in the "Already recorded" comparison
(FR-004, FR-011, FR-016, FR-020). Nothing here names a register person: matching happens at open, over people the user
may open now.

**What is listed** (**Proposal**, DEC-F018-15; one function, `fit-to-column.ts`):
1. Order: the user; the sender or organiser; people outside the user's own mail domain who did not decline; everyone
   else. Source order inside each group.
2. A person is added while fewer than **25** are listed **and** the JSON, measured as written
   (`JSON.stringify(…).length`), stays within 4,000. Names are first cut to 80 characters as written. An address longer
   than 254 is not listed (a cut address could not be matched).
3. `notListed` counts everyone left out. The review says "{n} more people are not listed. Add them with Add someone."

With ordinary values (name 20, address 35, about 120 characters a person) 25 people take about 3,000. At the largest
values one entry is under 700 characters even when every address character must be escaped, so the user's own entry
always fits and the measured rule stops before 4,000. Calendar
matching's own test for a known stakeholder (FR-008) runs over **every** attendee of the event, not over this list.
**Limit**: a person who is not listed is neither proposed nor compared for "Already recorded".

### 2.2 `ProposedFields` (in `proposedSummaryAndFields`)

```json
{"origin": "saved|matched", "title": "≤ 200", "interactionType": "email|meeting|null", "occurredAt": "date-time",
 "endsAt": "date-time|null",
 "attachments": [{"key": "16 hex", "name": "≤ 80", "size": 0, "inline": false, "not": "attached_item|link|too_large|null"}],
 "filesNotListed": 0, "storedMarks": ["meeting_cancelled"]}
```

**`origin`** is set when the item is created and never changes: `saved` for a save from Outlook or for notes, `matched`
for calendar matching. A hand-saved meeting that matching also finds stays `saved` and gets its rate record; a matched
meeting that the user then saves stays `matched` (the stricter reading of FR-007). Only `new` items use it (the source
read while opted out, `readChosenEvent`, the cancellation re-check, the DEC-F018-05 interim), so it is emptied with the
other values (FR-017 allows no more to remain).

**`interactionType`** is `email` or `meeting` (codes of the setting `interaction.types`, F-016 ADR-F016-03; **Observed**
both active in `data/synthetic/config/interaction-plan.json`). A note item has `null`: **the user chooses the type**
(DEC-F018-18). A code that is missing or retired also leaves the type empty.

**Attachments** (DEC-F018-15): `key` is the first 16 hex characters of SHA-256 of the attachment's reference. The full
reference is not kept on the item. The list on the item is only what the review shows **before the original is open**:
files that are not inline first, then those never saved, then inline images. `filesNotListed` counts the rest.

**The list the user chooses from is complete.** `getCaptureItemSource` returns every attachment of the message, read
now, and "Attachments to keep" uses that list. While `filesNotListed` is above 0 and the original has not opened, the
review says "{n} more files are not listed yet. Open the original to choose them." and cannot confirm. A message has at
most **250** attachments (**Observed** `outlook-mail-graph.openapi.yaml`, `Message.attachments.maxItems`); capture
refuses a longer list at save, source view and confirm as `source_unavailable`, so no file is left out unnoticed.

**At confirm**, the message is read again and the request must name **every storable attachment of that message exactly
once**, and nothing else. A key that is not found in the message, a storable file that is not named, a repeated key or
an unstorable one gives 400 `attachment_not_listed`: **nothing is saved and no file is dropped**.

**It fits 4,000**. Both texts are cut **as written** (as `JSON.stringify` writes them, never inside an escape): the title
at 200, each name at 80 keeping the extension (the stored document takes the full name from the message). An attachment
is then added while fewer than **20** are listed **and** the measured JSON of the whole column stays within 4,000, as
§2.1 does. Without attachments the column is at most about 420 characters, so it always fits. TS-24 builds the worst
cases (every text at its limit and every character one that JSON escapes, a title of 200 quote marks included) for both
columns.

After dismissal, confirmation or "Already recorded" closing, `proposedMatches`, `proposedSummaryAndFields`, `noteText`
and `sharedIdentity` are all emptied (FR-017, FR-020).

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

**Source**: FS-CAP-02; FR-006, FR-007, FR-041; **G2 binding condition R1** (DEC-F018-01); plan feedback 1 B1 and
feedback 2 N1 (coordinator under DLG-001, 8 Dec 2026).

**Calendar matching is not switched on** until the security lead records yes to DEC-F018-27 (interim C). While it is
not, **the product writes and reads no row of this table or of §4, and matching reads no calendar**. §3 and §4 are
built and tested behind the switch (§3.1), so a yes needs no redesign.

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | The owner |
| `decision` | `on` \| `off` | general-personal | |
| `decidedAt` | date-time (UTC) | general-personal | When the user decided (or when the hub recorded `off`, below) |
| `recordedBy` | `user` \| `access_changed` \| `no_readable_record` | general | Who wrote the row, and why when it was the hub |
| `decidedUnderAccess` | ≤ 100; the team scopes held when the row was written, in name order, each with the clearance in it, e.g. `network:restricted,retail-facing:sensitive` | general-personal | The access the decision was made under |
| common columns | `scope: hub-wide`, `sensitivity: general` (**not** §8; DEC-F018-27) | general | |

**A row is never edited.** A new decision (the user's or the hub's) is a new row, and the same change set archives the
user's older rows. RS-21 allows an opt-in row that one change only: archiving.

**The current decision** (`currentDecision`, the one function every caller uses): read as the user, own rows that are
not archived, newest `decidedAt` first, one row.
- `on`, and `decidedUnderAccess` equals the user's access now → matching is on; this row is the **current opt-in**
  (`decidedAt` is the opt-in time).
- `on`, but the access differs → **off**. The hub writes `{decision: off, recordedBy: access_changed}` under the access
  now, and archives the older rows, before answering.
- `off` → off.
- No row → **off**, and the hub writes `{decision: off, recordedBy: no_readable_record}` before answering (R1).

The hub writes only on a request from a capture user (FR-040); for anyone else matching is refused and nothing is read.

**Why the rows are `hub-wide` and `general`** (**Proposal**, DEC-F018-27, security lead, G3). Under the §8 scope, a user
who moves from `network` to `retail-facing` cannot read the `network` "on" row, and the "off" row written there cannot
be read after they move back. The old "on" row would then match their access again and the calendar would be read. No
rule over rows labelled that way can see the move. Labelled `hub-wide` and `general`, the newest row is always readable
by its owner, so the rule above sees every change. Owner-only (§8) still applies: **nobody else can read the row at any
scope**. The row holds on or off, a time and the user's own scope names and levels. This departs from FR-041's labelling
rule, and from Story 3 scenario 17, for this one table.

**Limit** (threat model R-08, for the security lead with DEC-F018-27): the hub sees a change of access only on a
request it accepts from a capture user. Two changes are therefore not seen, and the "on" stands: one that starts and
ends with no capture request (for example while signed out); and **the capture role lost and given back with the same
scopes**, because requests without the role are refused and write nothing. No calendar is read during either.

TS-14 plays the G2 R1 scenario and the three paths of plan review B1. The calendar mock's request log shows no read.

### 3.1 The switch (DEC-F018-27, interim C)

One constant, `CALENDAR_MATCHING_SWITCHED_ON = false` (`services/bff/src/capture/calendar-matching-switch.ts`). It is
not a setting: no user or administrator can change it. A recorded yes is followed by one reviewed change that sets it to
`true` and cites the record. Tests turn it on with the backend start option `calendarMatchingTestSwitch`, which the
backend refuses outside simulated mode with the test harness (the rule F-013 uses for test routes).

| While not switched on | Behaviour |
|---|---|
| `getCaptureSettings` | `calendarMatchingAvailable: false` |
| `getCalendarMatching` | `off`; nothing read or written |
| `setCalendarMatching` | `on` → 409 `calendar_matching_not_available`; `off` → 200 `off`; nothing written either way |
| `runCalendarMatching` | `off`, `offered: 0`; no calendar call, no cancellation re-check |
| Original of a `matched` item | outcome `matching_off`; no read |
| A meeting saved by hand (FR-038) | The switch is not consulted. With DEC-F018-05 approved: saved, and read again, with `readChosenEvent`. Without it: 409 `meeting_save_not_available`, because the only other route needs an opt-in, which cannot exist yet |

## 4. Calendar read point (`srih_calendarreadpoint`, **new**)

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner |
| `optIn` | uuid of the `srih_calendaroptin` row it belongs to | general | A read point counts only for the current opt-in |
| `readUpTo` | date-time (UTC), nullable | general | Every meeting that ended at or before this was looked at |
| `failedRuns` | integer, 0 or more | general | Matching runs in a row that failed because the calendar could not be read; set to 0 by a run that succeeds. Support is alerted once, when it reaches 3 (DEC-F018-03) |
| common columns | scope, sensitivity by §8 | general | |

Created with `readUpTo: null` and `failedRuns: 0` in the same change set as an `on` row. At any `off` row, **a read
point the user can still read** is **discarded**: `readUpTo` set to `null` and the row archived, in the same change set
(FR-007). One the user can no longer read (after `access_changed` it may carry a label they have lost) cannot be
changed: it is left as it is and never used. A read point whose `optIn` is not the current opt-in is never used. Survives a restart (P-16): it is a store record.

## 5. Capture rate record (`srih_capturerate`, **new**)

**Source**: FS-CAP-10; FR-027.

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner |
| `captureItem` | uuid | general | The item matching found or the hand-saved item matching also found |
| `countedOn` | date (Canberra day of the meeting's end) | general-personal | |
| `confirmed` | boolean | general-personal | `true` once the item is confirmed or closed as "Already recorded" |
| common columns | | general | |

One per item: the BFF looks, then creates, inside the per-user source lock (§9.1).
Nothing about the meeting or its people. Figures (§10) are computed from the user's readable rows only.

## 6. Waiting attachment reference (`srih_waitingattachment`, **new**)

**Source**: FR-021, FR-024; IT-122; Q5.

| Column | Type | Data class | Meaning |
|---|---|---|---|
| `user` | uuid | general-personal | Owner (the user who confirmed) |
| `interaction` | uuid | general | The interaction the file belongs to |
| `messageRef` | 1 to 512 | general | The saved email |
| `attachmentRef` | 1 to 512; empty on a remainder row | general | The attachment |
| `attachmentName` | ≤ 255; empty on a remainder row | sensitive | Shown to the owner only ("letter.pdf: Not stored yet") |
| `hubDocumentId` | uuid; empty on a remainder row | general | Worked out from the capture item id and the attachment key, so writing it again gives the same id; it is also the reference row's own id. CON-05 stores once by this prefix (DEC-F007-06) |
| `pendingFileKeys` | ≤ 4,000, nullable: 16-hex attachment keys written one after another (250 × 16 = 4,000) | general | Set only on a **remainder row** (§9.2): the kept files whose references are not written yet |
| `attachmentState` | `waiting` \| `label_not_applied` \| `stored` \| `email_gone` \| `retries_used_up` \| `interaction_closed` | general | |
| `attempts` | integer, 0 or more | general | Every attempt, all made inside requests from the user's signed-in app (FR-024) |
| `countedFailures` | integer 0 to 8 | general | Attempts that failed for a reason other than a service being unavailable or throttling (§11) |
| `nextAttemptAt` | date-time | general | At creation: confirm time + 10 minutes for the (at most 10) files confirm tries itself and for a remainder row; the confirm time, so due at the next tick, for every other. After each attempt, §11 |
| `delayAlerted` | boolean | general | The "still waiting after 8 attempts" alert was raised |
| `labelAlerted` | boolean | general | The "label not applied" alert was raised |
| common columns | scope, sensitivity by §8 | general | |

No content, ever (P20). A row in `stored` is archived. `email_gone`, `retries_used_up` and `interaction_closed` are
final: no further attempt and no further alert. A row the owner can no longer read is never retried (the second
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

Applied to the capture item, the read point, the rate record and the waiting attachment reference at creation, and
never pre-filled onto the interaction (FR-015, FR-041). Opt-in rows are the one exception (§3; DEC-F018-27).

**Owner-only (RS-21, CR-F018-01 part E; F-006 rule CR-F018-02 part A)**: for the five tables above, a row is read,
listed, counted, created, changed or archived only by the hub user named in its `user` column, and only within the usual
scope and sensitivity rule (RS-09). Every other caller, every role and the backend service identity get the answer for
a missing row. The five tables are left out of RS-17's count by scope. Every BFF read asks with `user eq <me>`; the
hub never reads wider and filters afterwards.

**In the real store (Dataverse)** (**Proposal**, with OI-10, security lead; **[Confirm]** in the sandbox; MS-16):

| Setting | Value | Why |
|---|---|---|
| Table ownership, all five tables | **User or team owned**; each row's owner is the hub user named in `user`, never a team | MS-17's owning team per scope and level would let team colleagues read each other's rows |
| Security-role depth for the capture roles | Create, Read, Write, Append, Append To at **User** depth only; no Delete, Share or Assign | Only the owner's own rows are visible |
| Every other hub role and the service identity | No privilege on the five tables | Owner-only |
| `noteText` | Column security with the existing column profile | FR-042 |

This departs from MS-17 for these five tables. User depth does **not** apply the scope and level test to the owner: the
backend adds the user's own scopes and levels to every query's filter, so the hub never reads such a row, but a user
querying Dataverse directly could still see their own old rows. A Dataverse System Administrator cannot be shut out by
a security role. Both are residuals for the security lead (threat model R-07).

## 9. What one confirm writes (one change set, all or nothing)

**Source**: FR-016, FR-020, FR-024, FR-027; F-016 CR-F016-01 part F (change sets up to 60 writes).

1. Create `srih_interaction`: `status: confirmed`, `responsiblePerson` = the user, the form's fields, scope and
   sensitivity the user chose, `sourceType` and `sourceLink` (the item's `sourceReference`; empty for `note`), `notes`
   = form notes (the note text for a note item, only with the column profile), `sharedIdentity`.
2. Create each `srih_link` (person, role, `roleSource: user`) and associate each topic.
3. Update the capture item: `status: confirmed`, `interaction`, values emptied (§2.2) — with `If-Match`.
4. Update the rate record, when one exists: `confirmed: true`.
5. Create one `srih_waitingattachment` per kept storable attachment, `attachmentState: waiting`. When they do not all
   fit, as many as fit and one remainder row (§9.2).

**Caps** (**Proposal**, DEC-F018-15; the store's limit of 60 writes is unchanged, **Observed**
`connectors/record-store/record-store-connector.ts:49`):

| Write | At most |
|---|---|
| Interaction | 1 |
| Links (one per person and role) | **27** (capture's cap; F-016's own forms allow 40) |
| Topic associations | 10 |
| Capture item | 1 |
| Rate record | 1 |
| Waiting attachment rows (whatever room is left) | at least 20 (19 references and the remainder row) |
| **Total** | **60** |

A 28th link is refused (400, "You can link up to 27 people here. Add the others on the interaction after saving.") and
nothing is saved; F-016's edit then takes the interaction to 40. **Files have no cap of capture's own**: every storable
file the user keeps is stored (FR-021, FR-030).

### 9.2 More files than the confirm change set holds (plan feedback 2, N2)

Room for waiting rows = 60 − (1 interaction + links + topics + 1 item + rate records). If the kept files fit, each gets
its reference in the confirm set. If not, the set holds (room − 1) references and **one remainder row** with the other
files' keys. So the fact that those files are still owed is saved in the same all-or-nothing write as the interaction.

After the commit, and on any retry while a remainder row is left, **follow-up change sets** write the missing
references: read the message once, find each pending key, then one change set of at most 59 new references and one
update of the remainder row (those keys removed, with `If-Match`; the last set archives the row). A reference's id comes
from the item id and the key, and its creation and the removal of its key are one write, so a retry, or an unknown
outcome, never doubles or loses one. A follow-up that fails follows §11 like any attachment, on the remainder row.

**Largest case** (27 links, 10 topics, a rate record, 250 kept files):

| Change set | Writes | References written | Keys left |
|---|---|---|---|
| Confirm | 1 + 27 + 10 + 1 + 1 + 19 + 1 = **60** | 19 | 231 (3,696 characters) |
| Follow-ups 1, 2, 3 | 59 + 1 = **60** each | 59 each | 172, 113, 54 |
| Follow-up 4 | 54 + 1 = **55** | 54 | 0 (row archived) |
| **Total** | | **250** | |

Only a meeting has a rate record, and a meeting has no attachments, so **through the door** the largest email has no
rate record: the confirm set holds 20 references and the change sets are **60, 60, 60, 60 and 54**. TS-49 runs that case
through the door and the table's case (with a rate record) as a unit test of `confirmChangeSets`.

**A pending key that is no longer in the message** (**Proposal**, plan review pass 3) stays on the remainder row. Once
every file that can be found has its reference, the row ends `retries_used_up`: the owner sees "{n} more files could not
be stored.", support is alerted once, and the row is never dropped.

After the references are written, confirm tries at most **10** files itself (the per-request limit
of §11), holding the user's attachment lock so a tick cannot try the same one; the rest are due at the next tick. A
failure there never undoes the interaction (FR-024).

### 9.1 Locks (one backend process; DEC-F018-08)

| Lock | Key | Covers |
|---|---|---|
| Source lock | user + shared identity (else the source reference) | "Look for an item or rate record, then create", in **both** save and matching |
| Identity lock | shared identity | "Already recorded" check and the confirm change set (ADR-F018-06) |
| Run lock | user | One matching run at a time |
| Attachment lock | user | The follow-up change sets and attempts at confirm and the tick's retries never overlap |

An item is for the same source when its source reference **or** its shared identity matches. All four are in memory. A second backend process would not see them, which is why F-011 must settle DEC-F018-08 first.

## 10. Capture rate figures (`CaptureRate`)

`matched` = the user's readable rate records with `countedOn` in the range; `confirmed` = those with `confirmed: true`;
`rate` = `confirmed / matched` rounded to a whole per cent, or `null` when `matched` is 0 (FR-027; P-07). Range: at most
366 days; default the last 90 days ending today (**Proposal**, DEC-F018-17).

## 11. Waiting attachment life

```text
 confirm ─▶ waiting ──store ok──────────────────────────────▶ stored  (one change set, below)
              │  └──store ok, label not applied ─▶ label_not_applied ─(repeat store, same hubDocumentId)─▶ stored
              │                                       │ alert support at first entry (no content)
              ├──CON-02 not_found ─▶ email_gone (user told on the interaction)
              ├──the user can no longer open the interaction ─▶ interaction_closed (support alerted once)
              └──8th counted failure ─▶ retries_used_up (user told; support alerted once, no content)
```

**What an attempt that fails does next** (DEC-F018-06):

| Failure from mail, documents or records | Counted? | Next attempt | Alert |
|---|---|---|---|
| `unavailable`, `timeout`, `throttled` | **No**: it never ends the retries | + 10 minutes while `attempts` < 8, then + 60 minutes (or the service's later retry time) | Once, when `attempts` reaches 8 (`delayAlerted`) |
| any other category | Yes (`countedFailures`) | + 10 minutes | Once, at the 8th, with `retries_used_up` |

A label failure follows the same table by its category; the file stays `label_not_applied` while it waits.

A **remainder row** (§9.2) follows the same table and can end the same three ways (`email_gone`, `retries_used_up`,
`interaction_closed`). The owner sees it as one line with the number of files ("{n} more files: Not stored yet"). A
retry request finishes due remainder rows first, then tries at most 10 files, oldest due first.

**Storing, once**: the change set [create `srih_document` with **id = `hubDocumentId`**; associate it with the
interaction; set the reference `stored` and archived]. If its outcome is unknown, the next attempt finds the same file
(CON-05) and the same document id, so no second file or row can be made.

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
  rows with `decidedUnderAccess` taken from each seeded user's access, rate records, items with their `origin`, the
  access plant), `seeded-hub-users.json` (unchanged shape; `calendarOptIn` marks read as the seeded opt-in rows). Every
  seed records `2.13.0`.
- `data/synthetic/capture-answer-key.ts` → `answer-key/capture-answer-key.json`, validated by
  `contracts/capture-answer-key.schema.json`. Each entry is written **before** its item's text is generated (SYN-KEY-04).
- Classes: mail items ≤ `sensitive`, calendar items ≤ `general-personal` (Q3).

## 14. Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `packages/canonical-model/schemas/capture-item.schema.json` | F-005 | `1be08e8f42bd` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-016 | `e5b9f09e61a3` |
| `packages/canonical-model/schemas/common.schema.json` | F-005 | `6d40fc0d0083` |
| `connectors/record-store/record-store-connector.ts` | F-016 | `562e96f5abd5` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/018-capture/review/plan-feedback-1.md`, `plan-feedback-2.md` | Feedback 1, 2 | see `plan.md` "Sources used" |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml` | merged F-017 | see `plan.md` "Sources used" |
| `connectors/outlook-calendar/port.ts` | CalendarPort 1.0.0 | `9f73c7b74493` |
| `connectors/outlook-mail/port.ts` | MailPort 1.0.0 | `ea0574dd86a6` |
| `connectors/document-store/document-store-connector.ts` | F-007 | `a1239fd3e6a1` |
| `data/synthetic/config/pack.json` | 2.12.0 | `9babb7cfb30a` |

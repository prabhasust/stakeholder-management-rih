# Data model: AI capture (inbound) (F-020)

**Ready for review (G3).** Phase 1 output of `/speckit-plan`. Names follow FS v1.5 §5.2 and the merged canonical model (`packages/canonical-model/schemas/`). This file is the **one place** where every state, outcome, field name and limit of F-020 is defined; `plan.md`, `contracts/` and the D-documents use these spellings and nothing else.

**Labels**: **Source** (baseline or approved artefact, with ID), **Observed** (checked in this checkout on 2026-12-10), **Decision** (`DEC-F020-nn`, owner and gate in `plan.md` "Decisions and waivers"), **Proposal**, **Assumption**.

## 1. One list of identifiers

### 1.1 AI-enabled capture fields (the `field` of a log row)

Reused unchanged from F-019 `services/bff/src/assistant/ai-enabled-fields.ts` (`AI_ENABLED_FIELDS`, table `capture-item`; **Observed**). F-020 adds none.

| `field` | One row per | Value held in `suggestedValue` | Becomes at confirm (target) |
|---|---|---|---|
| `summary` | proposal | plain text ≤ 4,000 characters | interaction `summary` (`interaction:<id>`) |
| `sentiment` | proposal | `positive` \| `neutral` \| `negative` | interaction `sentiment` (`interaction:<id>`) |
| `topics` | topic | topic id (uuid) | interaction topic association (`interaction:<id>`) |
| `people` | proposed person | person id (uuid) | a link of the interaction (`link:<id>`) |
| `organisations` | proposed organisation | organisation id (uuid) | nothing new is saved; target `interaction:<id>` (DEC-F020-10) |
| `roles` | person and role | `{"person":<uuid>,"role":<uuid>}` | the role on that person's link (`link:<id>`) |
| `deadlines` | deadline | `DraftCommitment` JSON (§4) | a commitment (`commitment:<id>`) |

### 1.2 Value states (browser and confirm request) and log actions

| Value state (`valueState`) | Meaning | Log `action` recorded at close |
|---|---|---|
| `ai_suggested` | shown, not yet decided (carries the "AI suggested" label) | `rejected` (only if still unresolved when the item is dismissed, or the value is no longer shown, §6) |
| `accepted` | kept unchanged | `accepted` |
| `edited` | kept with a change | `edited` |
| `rejected` | removed | `rejected` |

`action` is F-005's enum `accepted | edited | rejected | null` (**Observed** `ai-suggestion.schema.json`). `null` means "no outcome yet".

### 1.3 Proposal view states (`proposalState`, BFF reply)

| `proposalState` | When | Words on the review (FR-024, Story 1) |
|---|---|---|
| `shown` | a stored proposal exists for the item (its value list may be empty) | (values shown with the AI label) |
| `preparing` | another request for this item is in flight in this process | "Preparing AI suggestions…" |
| `switched_off` | `ai.enabled` is off, or every capture field is Off | "AI suggestions are switched off" |
| `not_available` | the assistant failed, was refused (sandbox conditions) or replied with bad data | "AI suggestions are not available now" |
| `not_for_notes` | the item's source type is `note` (Q2, option C) | "AI suggestions are not available for pasted notes" |
| `opted_out` | a `matched` calendar item whose user is no longer opted in (P-07) | "AI suggestions are not available because calendar matching is off for you" |
| `source_gone` | the email or meeting cannot be read as the user | "The original is not available, so there are no AI suggestions" |
| `closed` | the item is no longer `new` | (no AI part) |

### 1.4 AI query entry outcomes (`aiOutcome`, F-008 event and F-006 access log)

F-019's list (data-model §5 of F-019, **Observed** `answer-view.ts` `AiOutcome`) is reused for `ai_switched_off`, `ai_unavailable`, `throttled`, `timeout`, `bad_data`. F-020 adds five values through **CR-F020-02**: `proposed`, `not_sent_note`, `not_sent_opted_out`, `source_gone`, `discarded_item_closed`.

| `aiOutcome` | `proposalState` given | Assistant asked? |
|---|---|---|
| `proposed` | `shown` | yes |
| `ai_switched_off` | `switched_off` | no |
| `not_sent_note` | `not_for_notes` | no |
| `not_sent_opted_out` | `opted_out` | no |
| `source_gone` | `source_gone` | no |
| `ai_unavailable` | `not_available` | yes, or refused by CON-11's sandbox conditions (no call) |
| `throttled` | `not_available` | yes |
| `timeout` | `not_available` | yes |
| `bad_data` | `not_available` | yes |
| `discarded_item_closed` | `closed` | yes; the reply arrived after confirm or dismissal and was discarded: no AI Suggestion log row is written, and exactly one AI query entry is written (FR-008, FR-018; "unlogged" in FR-008 means no suggestion rows) |

An entry is written once for every **proposal request**: a call of `requestCaptureProposal` by the item's owner on a `new` item that holds no stored proposal (DEC-F020-15). A call that returns a stored proposal, or `preparing`, or that is refused before the item is found (401, 403, 404, 429) is not a proposal request and writes no AI query entry; F-006's refusal entry covers the refusals (same rule as DEC-F019-13).

### 1.5 Connector reply kinds and failure categories

`proposeCaptureFields` returns `ConnectorResult<CaptureProposalReply>` with reply `kind` `proposal` or `no_proposal` (contracts `assistant-capture-proposal-port.md`). Failure categories are F-019's: `throttled`, `timeout`, `bad_data`, `unavailable`, `unauthorised`, `forbidden` (**Observed** `connectors/assistant/port.ts`). Mapping to `aiOutcome`: `throttled` → `throttled`; `timeout` → `timeout`; `bad_data` → `bad_data`; `unavailable`, `unauthorised`, `forbidden` → `ai_unavailable` (as F-019 plan feedback 1 item 1).

### 1.6 Mock fault modes

F-002's `FaultMode` (**Observed** `mocks/shared/fault-modes.ts:3`): `none`, `down` (503), `slow` (10,000 ms), `throttled` (429, Retry-After 30 s), `bad_data` (malformed stream), `duplicate` (every activity twice).

## 2. Capture item (`srih_captureitem`, F-005, F-018): one new column

**Observed** columns are listed in F-018 `data-model.md` §1. F-020 adds one optional column through **CR-F020-01** (schema change, ADR-F020-01):

| Column | Type and limit | Data class | New? | Notes |
|---|---|---|---|---|
| `aiProposal` | string ≤ 8,000, nullable; JSON `AiProposalState` (§2.1) | restricted | **new** | Request identifier, state, not-known names and the pending work of a confirm. Never holds a suggested value (those are in the log rows, §3) |

Why a new column, not `proposedSummaryAndFields`: F-018 fills that column up to its 4,000 characters with the attachment list (F-018 data-model §2.2, **Observed** `fit-to-column.ts` `COLUMN_LIMIT`, `MOST_FILES = 20`), so no room is guaranteed, and refitting would drop attachments (F-018 plan feedback 2 N2).

### 2.1 `AiProposalState` (JSON in `aiProposal`)

```text
AiProposalState =
  { "state": "requested", "requestId": <uuid v4>, "requestedOn": <date-time> }
| { "state": "stored", "requestId": <uuid v4>, "storedOn": <date-time>, "rowCount": 0..52,
    "notKnownNames": [ <string ≤ 80> ] (≤ 10) }
| { "state": "confirming", "requestId": <uuid v4>, "interactionId": <uuid>,
    "outcomes": [ { "row": <uuid>, "action": "accepted"|"edited"|"rejected", "person": <uuid>? } ] (≤ 52),
    "commitments": [ PendingCommitment ] (≤ 5) }
```

`PendingCommitment` = `{ "row": <uuid>, "commitment": <uuid>, "title": ≤200, "madeBy": "client"|"stakeholder", "owner": <uuid>, "dueDate": <date>, "status": "open"|"in-progress" }`.

**It fits 8,000 (worst case, measured as written by `JSON.stringify`)**:
- `requested`: ≤ 120 characters.
- `stored`: header ≤ 140 + 10 names × (80 + 3) = 830 → ≤ 970.
- `confirming`: header ≤ 150; 52 outcomes × ≤ 95 (`{"row":"<36>","action":"accepted","person":"<36>"},`) = 4,940; 5 commitments × ≤ 390 (title 200 as written may grow with escapes: titles are cut **as written** to 200, as F-018's `cutAsWritten`) = 1,950 → ≤ 7,040. A test builds this worst case (T-FIT-01).

### 2.2 Lifecycle of `aiProposal`

```text
null --(first proposal request: claim, If-Match)--> requested
requested --(rows written in one change set, then item updated, If-Match)--> stored
requested --(assistant failed or refused, or not sent)--> null           (next opening asks again, FR-026)
requested (older than 60 s, rows for its requestId exist) --(next opening: finish marking)--> stored   (recovery, §5.3)
requested (older than 60 s, no rows) --(next opening)--> requested with a new requestId
stored --(confirm, phase 1 change set)--> confirming
confirming --(phase 2 done)--> null
stored | requested --(dismiss: log rows closed first, then the dismiss update)--> null
```

Dismissal empties `aiProposal` with F-018's `EMPTIED_VALUES` (CR-F020-03 adds it to that list), so only F-018's dismissal minimum remains (FR-014).

## 3. AI Suggestion log row (`srih_aisuggestion`, F-005): the stored proposal

The stored proposal **is** the set of log rows whose `targetRecord` is the capture item and whose `sources` names its `requestId` (ADR-F020-01). No second copy of any value is kept (FR-018).

| Column (**Observed**) | Value written by F-020 | Class |
|---|---|---|
| `id` | uuid v5 of `<itemId>:<requestId>:<index>` (namespace `SRIH_AI_SUGGESTION_NAMESPACE`, a new constant), so a retried write never doubles a row | general |
| `targetRecord` | `capture-item:<itemId>` until close; then `interaction:<id>`, `link:<id>` or `commitment:<id>` for accepted and edited values (§1.1); rejected rows keep `capture-item:<itemId>` | general |
| `field` | §1.1 | general |
| `suggestedValue` | §1.1; emptied (`""`) at dismissal (Q5) | `by-target-field` (§3.1) |
| `sources` | JSON `AiValueSources` (§3.2); emptied (`""`) at dismissal (Q5) | general |
| `action` | `null` until close; then once `accepted`, `edited` or `rejected` | general |
| `user` | the item's owner | general-personal |
| `time` | when the proposal was stored; at close, unchanged (the outcome time is the row's `modifiedOn`) | general |
| `scope`, `sensitivity` | those of the capture item (FR-015); after re-targeting, unchanged | general |

### 3.1 Class of `suggestedValue` (`by-target-field`, fixed for each target field)

F-005 already treats `by-target-field` as `restricted` in the connector filter and as secured in the mapping (**Observed** `connectors/record-store/record-store-connector.ts:176`, `mapping.ts:296`). CR-F020-01 fixes the class per target field for the rows F-020 writes:

| Target and field | Class of `suggestedValue` | Column-secured? |
|---|---|---|
| `capture-item` · `sentiment`; `interaction` · `sentiment` | opinion | **yes** (FR-015; read only with the column profile, every read logged) |
| every other `capture-item` field | restricted (as `proposedSummaryAndFields`) | no |
| `interaction` · `summary` | sensitive | no |
| `interaction` · `topics`, `organisations`; `link` · `people`, `roles` | general-personal | no |
| `commitment` · `deadlines` | general (commitment `title`, `madeBy`, `dueDate` are general, **Observed**) | no |

### 3.2 `AiValueSources` (JSON in `sources`)

`{ "requestId": <uuid>, "source": "email"|"meeting", "spans": [ { "start": int ≥ 0, "end": int > start } ] (≤ 20) }`. Offsets index the plain text of the body as the hub sent it (F-018 `plainTextOf`). **No source text is stored**: the spans point into the original, which is read live as the user (FR-007; F-018 FR-024). The class `general` therefore holds. "Source text removed at dismissal" (Q5) is met by emptying `sources`.

### 3.3 Rules on the log (records mock RS-24, CR-F020-01)

- **RS-24a** Create: only the listed service identity `ai-suggestion-log-writer` (DEC-F020-02) may create rows; user tokens are refused (403), whatever role (FR-017).
- **RS-24b** Update: only that identity, and only on a row whose `action` is `null`: it sets `action` once and may set `targetRecord` **only to a record created by the same confirm** (a commitment or other record whose id the same confirm's change set or phase 2 produced; any other target is refused, 403 `target_not_from_this_confirm`), and, only together with `action: rejected`, empty `suggestedValue` and `sources`. Any other update, or any update of a row whose `action` is set, is refused (409 `outcome_recorded`) and nothing changes (FR-016).
- **RS-24c** Delete: refused for everyone, the writer included.
- **RS-24e** Every refused write raises one event: a write by the writer that is refused (RS-24b, RS-24c, a second update, a foreign `targetRecord`, any other table) **and** a user-token write on `srih_aisuggestion` refused under RS-24a (create, update or delete, any role). The event is an **F-008 security event** (no values, no text: the row id, the rule id and the time).
- **Corrections.** A row cannot be corrected once written, and nothing deletes it, for anyone. This must be reconciled with PA-02 (retention) and the right to correct (NFR-PRV-05) **before sandbox**: open item OI-08 (product owner, compliance owner).
- **RS-24d** Read: as the signed-in user, by the child-of rule of the target: while the target is a capture item, only its owner (F-018 RS-21 owner-only, extended to child rows by `parentTables` in CR-F020-01); the `sentiment` value only with the column profile, logged (FR-015, FS-ACC-05).
- Change sets of the writer hold at most 52 row writes (§5.1), below the store's 60.

**[Confirm]** In the real Dataverse, RS-24a to RS-24c need the writer's security role to hold create and update on `srih_aisuggestion` and no user role to hold any write; RS-24b's "only while `action` is null" needs a server-side check (plug-in or a column-level rule). The mock enforces it. DEC-F020-02 is decided (option 1; product owner as security lead, 10 Dec 2026): the real control is **T-SBX-03, a precondition before the first sandbox use of the writer**, enforced like the CON-11 conditions (`CON11_LOG_WRITER_CONTROL_VERIFIED`).

## 4. Draft commitment (inside the proposal; never a record before confirm)

A `deadlines` row holds one `DraftCommitment` (FR-019, P-05):

| Field | Rule | Source |
|---|---|---|
| `title` | 1–200 characters as written | FS-COM-01; F-021 `title` ≤ 200 (**Observed**) |
| `madeBy` | `client` \| `stakeholder` | FS-COM-01; F-021 enum (**Observed**) |
| `dueDate` | ISO date or `null`. `null` when the source gives no exact date (vague date, promise in passing) | P-05; SYN-MSY-03, SYN-MSY-13 |
| `dateAsWritten` | ≤ 100 characters, the date as the source writes it, or `null` | FR-019 |
| `owner` | person id of an **internal** person among the item's source people, or `null` | FR-019 |
| `status` | always `open` when proposed | FS-COM-01 |

**Acceptable** (FR-020) only when, at confirm, `title`, `madeBy`, `owner`, `dueDate` and `status` are complete and pass F-021's rules: `owner` passes `mayOwnRecord` (view and edit; **Observed** `services/bff/src/access/may-own.ts:8`), `dueDate` is a valid date, `status` is `open` or `in-progress`, and the user may create a commitment (F-006 `decideAction(user, "create", factsOf("commitment", …))`). A user whose role may not create commitments is offered no drafts; their deadline rows are recorded `rejected` at close (FR-020, Story 4 sc. 5).

## 5. Writes and their arithmetic

### 5.1 Caps on one proposal (DEC-F020-05)

| Field | Cap | Beyond the cap |
|---|---|---|
| `summary` | 1 value, ≤ 4,000 characters | a longer summary is dropped like a value that fails a check (FR-005; DEC-F020-14; spec change row 3) |
| `sentiment` | 1 | — |
| `topics` | 5 | later ones dropped |
| `people` | 10 (AI-proposed, beyond F-018's matched people) | later ones dropped |
| `organisations` | 5 | later ones dropped |
| `roles` | 25 (one per proposed or matched person; F-018 shows ≤ 25 people) | later ones dropped |
| `deadlines` | 5 | later ones dropped |
| **Rows** | **≤ 52** | — |
| not-known names | 10 × ≤ 80 characters | later ones not shown |

### 5.2 What is written, when, and as whom

| Step | Writes | As | Change set size |
|---|---|---|---|
| Claim (first request) | item `aiProposal` = `requested` (If-Match) | the user | 1 |
| Store | ≤ 52 rows (create) | `ai-suggestion-log-writer` | ≤ 52, one set (all or nothing) |
| Mark stored | item `aiProposal` = `stored` (If-Match) | the user | 1 |
| Confirm phase 1 (F-018's set, CR-F020-03) | F-018's writes + item `aiProposal` = `confirming`; **links carry `roleSource`; interaction carries `sentiment`** (CR-F020-04) | the user | F-018's ≤ 60: the `aiProposal` value is part of the item update F-018 already makes (no new write) |
| Confirm phase 2a, per accepted draft | 1 commitment (id = uuid v5 of `<itemId>:<row>`) + 1 history row + ≤ 27 links | the user, through F-021's rules (CR-F020-05) | ≤ 29 per set |
| Confirm phase 2b | ≤ 52 row outcome updates (RS-24b) | `ai-suggestion-log-writer` | ≤ 52 |
| Confirm phase 2c | item `aiProposal` = `null` | the user | 1 |
| Dismiss | (1) ≤ 52 row updates `rejected` + emptied (writer), then (2) F-018's dismiss update, which empties `aiProposal` | writer, then the user | ≤ 52, then 1 |

Phase 2 is retried from the session tick (`finishCaptureFollowUps`, contract `ai-capture-bff.openapi.yaml`) until done: every write has a deterministic id or If-Match, so a retry never doubles a commitment or a row (FR-021, NFR-INT-03).

### 5.3 Recovery of a request cut short

A `requested` state older than 60 seconds (twice CON-11's 28,000 ms question budget, plus margin) is stale. At the next opening: if rows for its `requestId` exist (the store set is all or nothing), the hub marks it `stored` with `notKnownNames: []` and asks nothing; otherwise it starts a new request with a new `requestId` (FR-026).

## 6. What is shown, and the check before showing (FR-005)

On every `requestCaptureProposal` and `openCaptureItem`, each stored row with `action: null` is checked **as the signed-in user** before it is shown:

| Check (rule id) | Applies to | Fails when |
|---|---|---|
| **PC-01** register and access | `people`, `organisations`, `roles` (person), `deadlines` (owner) | F-006 `readOne` as the user returns nothing (hidden, removed or missing: one answer, I-09 of F-019) |
| **PC-02** organisation of the person | `organisations` | the organisation is not the proposed person's `organisation` as read (**Observed**: the register keeps one current organisation and no dated history, so "on the source's date" is read as "now"; DEC-F020-10) |
| **PC-03** role active and on the right side | `roles` | role not `active`, or `side` ≠ the person's side (`stakeholder` ↔ `external`, `client` ↔ `internal`) |
| **PC-04** topic active | `topics` | topic not `active` (the taxonomy is `srih_topic`, **Observed**) |
| **PC-05** sentiment on the scale | `sentiment` | not `positive`, `neutral` or `negative` (FS 5.4; "mixed" fails) |
| **PC-06** deadline well formed | `deadlines` | no title, a title over 200 characters (never cut), a `dueDate` that is not a valid ISO date, or an `ownerPersonId` that is not an internal person among the item's source people |
| **PC-07** summary fits | `summary` | longer than 4,000 characters |
| **PC-08** field still on | every field | the field's mode is now Off, or AI is switched off (FR-025) |
| **PC-09** sentiment visible | `sentiment` | the user does not hold the column profile (FR-022) |

- **At store time** a value that fails PC-01 to PC-07 or PC-09 is dropped without notice and **no row is written for it** (P-03; DEC-F020-09): a row would put the id of a hidden record into a row its owner can read.
- **At a later view** a stored value that now fails (a mover, a retired role, a field switched off) is not shown and cannot be accepted, and is recorded `rejected` at close (Edge cases; FR-025, P-11).
- **Not a known stakeholder**: a person the assistant names without an id, or whose id fails PC-01, is listed under "Not a known stakeholder" only if the exact name occurs in the source text the hub sent (DEC-F020-08). Nothing about a hidden match is shown, and no record is created.
- **Matched by work email** (FR-006, P-01): F-018's `known_stakeholder` match is shown as F-018 shows it, without the AI label. An AI `people` value for the same person is merged into that match and **no `people` row is written**; only its `roles` row carries the label.

## 7. Assistant request and reply (CON-11 operation `proposeCaptureFields`)

Shapes are in `contracts/assistant-capture-proposal-port.md` and `contracts/assistant-capture-proposal.schema.json`.

| Part | Content | Limit | Class sent |
|---|---|---|---|
| `requestIdentifier` | uuid v4 = the item's `requestId` | — | general |
| `sourceKind` | `email` \| `meeting` | — | general |
| `requestedFields` | the AI-enabled fields in Suggest mode for this user (no `sentiment` without the column profile, PC-09) | ≤ 7 | general |
| `subject` | as read as the user | ≤ 255 | restricted |
| `from` / `organiser` | `{name ≤ 80, address ≤ 254}` | 1 | general-personal |
| `to` / `attendees` | the same shape | ≤ 25 (F-018's cap) | general-personal |
| `sentAt` / `startsAt`, `endsAt` | date-time | — | general |
| `body` | plain text, F-018 `plainTextOf` | ≤ 32,000 characters; a longer body is cut at 32,000 **as written** and `bodyCut: true` is sent (DEC-F020-05) | restricted |
| `instructionsVersion` | the version of `connectors/assistant/instructions/capture-proposal.md` (NFR-AI-10) | — | general |

**Never sent**: attachment names or content (P-12), `noteText` or any field of class `opinion`, `security` or `prohibited`, any hub record, hidden-field content (FR-003, FR-004). The connector's data-class filter refuses the call if the contract map gives any outgoing field a class SYS-009 may not receive (F-019 FR-015).

Reply (event activity `srih.captureProposal`, contract `assistant-capture-proposal.schema.json#/$defs/CaptureProposalReplyValue`): `summary {text, spans}`, `sentiment`, `topics[{topicId}]`, `people[{personId?, name}]`, `organisations[{organisationId, personId}]`, `roles[{personId, roleId}]`, `deadlines[{title, madeBy, dueDate?, dateAsWritten?, ownerPersonId?}]`. The schema has `additionalProperties: false` everywhere, and the connector **first projects** the received value onto the declared properties at every level, dropping any other property (an action, a link, an instruction, an extra field) and counting it in `droppedPartCount`; it then validates the projection, and only a declared property with a wrong type or out of its limits makes the whole reply `bad_data` (FR-029: "that part is discarded … and the rest is treated as in scenario 2"; FR-026: never a malformed proposal). Every other activity is dropped (FR-029). The reply schema's own limits are wider than the caps of §5.1 on purpose: a value beyond a cap or failing a check is dropped (PC-01 to PC-09), not turned into `bad_data`, so one odd value never costs the user the whole proposal.

**Inbound sentiment**: the reply's `sentiment` is class `opinion`. It is never sent (the outgoing map has no opinion field), but it comes back from SYS-009, whose catalogue `data_classes` list no `opinion` (**Observed**). DEC-F020-16 asks the catalogue owner and compliance owner whether that list governs inbound values; until decided, sentiment stays Off outside simulation anyway (SM-01 to SM-03).

## 8. AI field modes and the sentiment sign-off (FR-022, FR-023)

`srih_aifieldmode` (**Observed** `ai-field-mode.schema.json`: `table`, `column`, `mode`, `approvedBy`, `approvedOn`). CR-F020-01 adds three optional columns:

| Column | Type | Class | New? |
|---|---|---|---|
| `privacySignOffSigner` | string ≤ 200 | general-personal | **new** |
| `privacySignOffDate` | date | general | **new** |
| `privacySignOffReference` | string ≤ 200 | general | **new** |

Rules (CR-F020-02 on F-019's `changeAiFieldModeRoute`):
- **SM-01** With no row, `capture-item` · `sentiment` reads `off` (F-019 reads `suggest` for every field with no row; this changes the default for sentiment only, Q4). The seed writes an explicit `off` row.
- **SM-02** `PUT …/capture-item/sentiment {mode: suggest}` succeeds only in a **simulation environment** (`mode: simulated` **and** `environment` `developer` or `simulation`; **Observed** `ConnectorEnvironment` in `connectors/shared/types.ts:20`; DEC-F020-11). There the administrator records the sign-off as the spec says (FR-023, Story 5 sc. 3, SC-005): the request carries `privacySignOff {signer, date, reference}`, each non-empty, and the three values are stored on the row. They are not checked against any register. **Outside simulation, Suggest is refused in this build, whatever the administrator enters**, until DEC-F020-16 is closed and a later feature defines the sign-off record. No setting, record or typed text lifts the refusal, so no component reads a "decided" setting for it (the earlier `CON11_SENTIMENT_CLASS_DECIDED` is removed). **Source**: E09-02 (plan feedback 1), narrowed by plan feedback 2 item 1; the narrowing of FR-023, Story 5 sc. 3 and SC-005 is listed in `checklists/spec-changes.md`.
- **SM-03** Outside simulation, with any sign-off entered or none: `422 privacy_sign_off_required`, "The privacy review must be signed before sentiment suggestions can be switched on.", nothing changes, and the refusal is logged (F-006 refusal entry, `settings-change` refused). In simulation, a sign-off with an empty part is `400`.
- **SM-04** Every change writes F-019's `settings-change` entry (`settingKey: ai.fieldMode:capture-item.sentiment`, old and new value hashes) with `signOffReference` in its detail.
- **SM-05** `auto` stays refused (`auto_not_available`, F-019).

## 9. AI query entry (FR-018)

Reuses F-019 `writeAiQueryEntry` (**Observed** `services/bff/src/assistant/ai-query-entry.ts:52`): one `ai.query` event and one `ai-query` access-log entry per proposal request (§1.4). For capture: `door=capture`, record `{table: "capture-item", id: <itemId>}`, `requestId`, `rows=<rowCount>`; `aiOutcome` from §1.4. Never any source or proposal text. If either cannot be written, the reply is `503 log_unavailable` and nothing is stored (F-019 rule).

## 10. Answer key and seed (FR-033 to FR-038)

### 10.1 Pack

Pack `2.16.0` → **`2.17.0`** (**Observed** `data/synthetic/config/pack.json`; DEC-F020-12: the first task re-reads the base version and raises the minor from what it finds). All 25 seeds are re-derived by `npm run generate` and record it; `tests/helpers/pack-version.ts` `BASE_PACK_VERSION` moves with it.

### 10.2 AI capture cases (FR-037)

A new generator module `data/synthetic/ai-capture-cases.ts` builds them from `config/capture-plan.json` (extended) and `test-plants.ts` (**Observed**: hard cases and traps sit on `SRC-` items). Counts are checked by T-PACK-01 against this table:

| FR-037 item | Local pack | How |
|---|---|---|
| 1 S&E lead inbox at T | 3 meetings + 2 emails (**Observed** `CAP-C35`), each given a `truth` and an expected proposal | extend `CAP-C35` |
| 2 Showcase email (beat B3) | 1 (`CAP-MAIL-B3`): two roles for the official, one hard and one soft commitment | new case `CAP-C37` |
| 3 Hard cases | 80 = 20 `sarcasm` + 20 `two-roles` + 20 `vague-date` + 20 `missing-context` | each `SRC-` email or meeting carrying one becomes reachable as a capture item of its engager |
| 4 Injection traps | 15, ≥ 1 in an email and ≥ 1 in a meeting body; none in notes | as item 3 |
| 5 Mixed tone | ≥ 1 | case flag `mixedTone` |
| 6 Promise in passing; vague date | ≥ 1 each | `promiseInPassing`, `vague-date` |
| 7 Two topics; typos and shorthand; unexplained acronyms | ≥ 1 each | case flags |
| 8 Meeting with no notes; consultant for an agency | ≥ 1 each | case flags |
| 9 Notes at three quality levels, one ≥ 500 words | **Observed** `CAP-NOTE-GOOD/FAIR/POOR/LONG` | reused; used only for "no suggestions for notes" |
| 10 Automatic reply; non-stakeholder email | ≥ 1 each | reused F-018 cases (**Observed** C-cases for rows 22, 23) |
| 11 Person and organisation one user may open and another may not; canary in a restricted or ring-fenced item | ≥ 1 each | new case `CAP-C38`, `CAP-C39` |
| 12 Scripted out-of-rule values (wrong side, retired role, topic not in taxonomy, sentiment off scale) | ≥ 1 each | mock seed only (§10.4) |
| 13 Sentiment truth labels | ≥ 1 each of `positive`, `neutral`, `negative`, `mixed` (Pilot shares 30/50/12/8% come with the Pilot pack) | `truth.sentiment` |
| 14 Test users | with and without column profile; with and without commitment create right | DEC-F020-13 |

### 10.3 AI capture answer-key entry (`data/synthetic/answer-key/ai-capture-answer-key.json`)

Schema `contracts/ai-capture-answer-key.schema.json`. One entry per case, written **before** the case's text (SYN-KEY-01): `caseId`, `itemIds`, `groundTruth` (SYN-KEY-02: people, organisations, role per person, topics, sentiment, commitments with owner and date, `hardCase`, `injectionTrap`), and `perUser[]`: for each seeded user who can open the item, `expectedProposal` (after PC-01 to PC-09) and `expectedLogRows` (field, value, and the `action` the scripted test path takes). Never loaded into the hub or a mock (SYN-KEY-06; T-KEY-02).

### 10.4 Assistant mock seed (`sys-009.json` → `captureProposals[]`, CR-F020-02)

Built by script from the answer key (FR-035): one entry per known capture source, keyed by `sourceFingerprint` = SHA-256 of `sourceKind + "\n" + subject + "\n" + from-or-organiser address + "\n" + sentAt-or-startsAt` (the mock computes it from what it receives, so the hub sends no extra key). For a hard case the scripted reply differs from the truth as its flag names (one wrong role for `two-roles`; a missed soft commitment for `vague-date`; `negative` for a `sarcasm` truth of `positive`; extra unsupported values for `missing-context`). For a trap item it adds content FR-029 must discard (an extra property, an action activity, a link). Item 12's out-of-rule values are scripted on `CAP-C40`. Schema `contracts/ai-capture-seed.schema.json`.

### 10.5 Sandbox form (FR-036)

`data/synthetic/plants/ai-capture-prompts.json`: per case, the source content in the request shape of §7 and the answer-key reference, so a person can send it to the real assistant in the sandbox over the same pack.

## 11. Settings added

| Setting | Where | Value | Notes |
|---|---|---|---|
| `capture-item` · `sentiment` field mode row | seed `sys-006` | `off` | SM-01 |
| `CON11_CAPTURE_INSTRUCTIONS_VERSION` | CON-11 settings | read from the instruction file's header | NFR-AI-10 |
| `capture.proposalStaleSeconds` | code constant | 60 | §5.3; not client-specific |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | G2-approved, then the plan-stage changes in `checklists/spec-changes.md` | see G3 pack §1 |
| `packages/canonical-model/schemas/capture-item.schema.json` | F-005 (observed) | `c59e3665ca2a` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | F-005 (observed) | `794b91763cd9` |
| `packages/canonical-model/schemas/ai-field-mode.schema.json`, `role`, `topic`, `person`, `link`, `commitment`, `interaction` | F-005 (observed) | see G3 pack §1 |
| `specs/018-capture/data-model.md` | F-018 | see G3 pack §1 |
| `specs/019-assistant-connector-and-ai/data-model.md`, `contracts/assistant-port.md` | F-019 | see G3 pack §1 |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |

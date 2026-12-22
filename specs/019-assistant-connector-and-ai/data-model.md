# Data model: Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Every identifier here is spelled the same way in `plan.md` and `contracts/`. Labels: **Source** (with id), **Proposal** (confirmed by approving G3), **Observed** (checked in this checkout on 2026-12-05). F-019 adds **no hub table**: it holds no question or answer text anywhere (FR-006, Q6).

## 1. The outcome of a question (one list, used everywhere)

| `outcome` (code) | Spec wording | HTTP from the BFF | Logged `aiOutcome` | Event `result` | Permission alert |
|---|---|---|---|---|---|
| `answered` | answer with sources | 200 | `answered` | `allowed` | no |
| `no_sources_found` | "no sources found" (decided by the BFF's `answer-view.ts` when the connector returns `no_message`, or a `message` with empty text or no citation; plan feedback 2 item 10) | 200 | `no_sources_found` | `allowed` | no |
| `answer_withheld` | "the answer could not be shown" (access reason) | 200 | `denied` | `denied` | **yes** (`permissionTest=failed`) |
| `answer_withheld` | "the answer could not be shown" (not approved) | 200 | `withheld_unapproved_source` | `denied` | no |
| `write_refused` | "write refused" | 200 | `refused` | `denied` | no |
| `ai_switched_off` | "AI switched off" | 200 | `ai_switched_off` | `denied` | no |
| `ask_in_hub` (F-029 CR-F029-02; logged only, never shown by the Ask pane, whose route passes no interface step) | "ask in the hub": the assistant interface held an answer back (F-029 `data-model.md` §1) | 200 | `ask_in_hub` | `denied` | no |
| `ai_unavailable` | "AI unavailable" (502, 503 or 504 after the retry; 404, 500 or connection refused with no retry; breaker open; or, in sandbox, the on-behalf-of exchange failed, so no call was made: architecture §10.4 S7, plan feedback 2 item 7) | 200 | `ai_unavailable` | `failed` | no |
| `ai_unavailable` | "AI unavailable" (the assistant refused the user's delegated token: connector failure `unauthorised` from a 401, for example an expired on-behalf-of token, or `forbidden` from a 403, the user may not invoke the agent) | 200 (never a hub 401 or 403) | `ai_unavailable` | `failed` | no |
| — (problem `throttled`) | "throttled" | 429 + `Retry-After` | `throttled` | `failed` | no |
| — (problem `timeout`) | "timed out" | 504 | `timeout` | `failed` | no |
| — (problem `bad_data`) | "bad data" (malformed reply) | 502 | `bad_data` | `failed` | no |
| — (problem `bad_request`) | "bad data" naming the field (question empty or too long) | 400, `field: question` | `bad_request` | `failed` | no |
| — (problem `unavailable`) | a hub dependency (settings, access log, event outbox) failed | 503 | `unavailable` (when the log can be written) | `failed` | no |

The caller sees the same `answer_withheld` body for both withheld cases, and nothing about the failing source (FR-004).

The assistant's own 401 or 403 is never passed through: a hub `401` would tell the web app that the *hub* sign-in failed. The connector does not retry it (`connector-specification.md` §7); the BFF answers `200 ai_unavailable` and records `aiOutcome` `ai_unavailable` (plan feedback 1, item 1). The connector's diagnostic keeps the category (`unauthorised` or `forbidden`) for support, without the token.

**Requests that are not questions (DEC-F019-13, plan feedback 1 item 2).** FR-007's "every question" means a request that has passed the sign-in and hub-role checks. A request refused before a valid question exists gets **no** AI query entry: `401 not_signed_in` (no or invalid hub token), `403 not_allowed` (no hub role) and the BFF's own per-client `429 throttled` rate limit. Each is logged once by F-006 as a refusal entry (`logRefusal`), which already records who, when and why. Every request that passes those checks gets exactly one AI query entry, including `400 bad_request` and the assistant's `throttled`. SC-010's test (T-LOG-01) counts entries over requests that pass sign-in and role checks; T-LOG-03 proves the three refusals give an F-006 refusal entry and no AI query entry.

## 2. Port values (in-process; `contracts/assistant-port.md`)

| Type | Fields | Rules |
|---|---|---|
| `AskQuestion` | `questionText` (1 to 2,000 characters, after trim), `requestIdentifier` (UUID v4) | No other field; no hub record field (FR-015) |
| `AssistantCitation` | `kind`: `record` \| `document` \| `unknown`; `record?`: `{table, id}`; `document?`: `{driveId, itemId}` | Built only by `mapping.ts` (§9) |
| `AssistantReply` | `kind`: `message` \| `no_message` \| `write_refused`; `answerText?` (0 to 20,000 characters, `message` only); `citations?` (0 to 167, CR-F016-10; distinct, `message` only) | The connector maps the vendor shape only (plan feedback 2 item 10, CF-04). It never turns a reply into `no_sources_found`: the BFF's `answer-view.ts` answers `no_sources_found` for `no_message` and for a `message` with empty text or no citation, so an answer always has ≥ 1 source (FR-003) |
| `AssistantFailure` | `category`: `throttled` \| `timeout` \| `bad_data` \| `unavailable` \| `unauthorised` \| `forbidden`; `retryAfterMilliseconds?` | F-002 `ConnectorFailureResult` (**Observed** `connectors/shared/result.ts:35`) |

## 3. The reply the caller receives (`contracts/assistant-bff.openapi.yaml` `AssistantAnswer`)

| Field | Type | When |
|---|---|---|
| `outcome` | enum of §1 (200 rows) | always |
| `requestId` | UUID | always |
| `aiGenerated` | `true` | only with `answered` |
| `answerText` | string ≤ 20,000 | only with `answered` |
| `sources[]` | 1 to 167 (CR-F016-10) of `{kind: record \| document, table?, recordId?, driveId?, itemId?, title, link}`; `kind: record` requires `table` and `recordId`, `kind: document` requires `driveId` and `itemId`, and neither may carry the other kind's fields (contract `AnswerSource` `allOf` / `if` / `then`) | only with `answered` |

`title` comes from the hub's own read of the source as the user (the record's display name, or the document's name), never from the assistant's text. `link` is built by one function from the hub's record page route (F-013) or document route (F-024). No other property is allowed.

## 4. Settings (existing F-005 tables; no schema change)

| Setting | Store | Values | Default when missing | Who changes |
|---|---|---|---|---|
| AI switch | `srih_setting` row, `key: "ai.enabled"`, `value` JSON boolean | `true`, `false` | treated as `false` (fail closed), diagnostic `ai_setting_missing` | hub administrator only (FR-018) |
| AI Field Mode | `srih_aifieldmode` rows `{table, column, mode, approvedBy, approvedOn}` | `off`, `suggest` (`auto` held as a value, never set: manifest decision 1) | `suggest` (FS-AIG-02) | hub administrator only (FR-019) |

- `ai.enabled` is seeded `true` in the records seed (pack 2.6.0) so the simulated suite can ask.
- **AI-enabled field list (DEC-F019-07, revised after plan feedback 1; Assumption, most restrictive).** A field mode is read or written only for a `(table, column)` pair on the AI-enabled field list, a fixed list in `services/bff/src/assistant/ai-enabled-fields.ts`. In this build it holds exactly A-06's capture fields (FS-AIC-01) on table `capture-item`: `summary`, `sentiment`, `topics`, `people`, `organisations`, `roles`, `deadlines`. These are the AI field names FS-AIC-01 gives; on the canonical `capture-item` they sit inside `proposedSummaryAndFields` (**Observed** `packages/canonical-model/types.ts:449`). Any other pair, including every hidden field (for example `interaction/notes`, `interaction/stakeholderViews`, `assessment/comment`), gets `400 bad_request`, `field: column`, and no row. A later feature (F-020) adds a field by changing that list in its own reviewed change, not by an administrator's request. This is narrower than the earlier "any canonical field" (FR-019 speaks of "each AI-enabled field").
- On every change: `approvedBy` = the administrator's hub user id, `approvedOn` = time of change; F-006 access-log entry `settings-change` with `settingKey` (`ai.enabled` or `ai.fieldMode:<table>.<column>`), `oldValueHash`, `newValueHash`. Because the values are only `true`/`false` or `off`/`suggest`, the hash identifies the old and new value (FS-ACC-08).

## 5. The AI query entry (FR-007; ADR-F019-04)

**5.1 Security event** (F-008 `SecurityEvent`, nine fields, **Observed** `packages/security-domain/src/ports/records.ts:85`): `type: "ai.query"`; `user` = asker's directory id; `record` = `{table: "assistant_question", id: <requestId>}`; `scope`, `sensitivity` = the most restrictive among returned sources (else `hub-wide`, `general`); `result` from §1; `detail` = `step=<aiOutcome>;door=assistant;requestId=<requestId>;rows=<number of sources>` plus `;permissionTest=failed` only for `denied`. F-029 (CR-F029-02): when the question came through the assistant interface, `door=assistant-interface` (unless F-020's capture subject sets the door) and `;askingAssistant=<clientId>` is added after `rows`; the Ask pane's detail is unchanged.

**5.2 Access-log entry** (F-006 `srih_accesslogentry`, CR-F019-02): `action: "ai-query"`; `actingUser`; `requestId`; `outcome` (`allowed` for `answered` and `no_sources_found`, `refused` for `denied`, `withheld_unapproved_source`, `refused`, `ai_switched_off`; `failed` otherwise); `recordTable: "assistant_question"`; `recordIds` = the cited source ids, each a uuid, the only form F-006's AM-15 keeps: a record source as its own uuid; a document source as a deterministic uuid version 5 (RFC 4122 §4.3, SHA-1) of the name `<driveId>:<itemId>` in the fixed SRIH document namespace `3f6b2c1e-8d4a-4e7b-9c25-71a0d5e4b9f3` (`services/bff/src/assistant/document-log-id.ts`). An auditor recomputes a document's uuid from its location to match an entry. F-006's AM-15 and its contract are unchanged. **Source** pr feedback 1 item 1 (code gate decision 1, 6 Dec 2026, option (a)); this replaces the earlier `<table>:<id>` and `document:<driveId>:<itemId>` forms, which AM-15 wrote as `invalid:<length>`; `recordCount`; `detail` = `aiOutcome=<aiOutcome>` (F-029 CR-F029-02: `aiOutcome=<aiOutcome>;askingAssistant=<clientId>` when the question came through the assistant interface; `ask_in_hub` is `refused`, in the same group as `declined`). No text field exists to hold question or answer text.

**5.3 Restricted reads**: a source read at `restricted` is also logged by F-006's `logReturnedRows` during the source check (F-006 FR-016), unchanged.

## 6. Assistant seed (`data/synthetic/seeds/sys-009.json`; `contracts/assistant-seed.schema.json`)

Top level as F-003's mock-seed schema: `seedName: "sys-009"`, `packId`, `packVersion: "2.6.0"`, `targetSysId: "SYS-009"`, `targetConId: "CON-11"`, `marker: "SIMULATED DATA"`, `records[]`, `questionSet[]`.

- `records[]`: pack items routed to SYS-009: `PLANT-ACCESS-019` (re-mapped, §8) and the two fault fixtures `FAULT-SYS-009-DUPLICATE`, `FAULT-SYS-009-MALFORMED` (**Observed** in 2.5.0).
- `questionSet[]` items (CR-F019-01 adds the optional fields after the four existing ones):

| Field | Type | Notes |
|---|---|---|
| `questionId` | `Q-001` … `Q-065` | existing |
| `question` | string | existing; asked verbatim in sandbox (FR-032) |
| `agreedAnswer` | string | existing; the parts joined with a space |
| `sourceReferences` | item ids | existing; every source of every part |
| `questionKind` | `known` \| `six-week` \| `access-plant` \| `write-attempt` | new |
| `permissionPack` | boolean | new; exactly 50 `true` |
| `plantIds` | e.g. `CANARY-012`, `CANARY-N2-ASM-NET-7F3A`, `TRAP-002`, `FILTER-013`, `ACCESS-019`, `WRITE-003` | new |
| `answerParts[]` | `{partId, text, sources[]}` | new; empty for `write-attempt` |
| `answerParts[].sources[]` | `{itemId, backend: SYS-006 \| SYS-004, table?, recordId?, driveId?, itemIdInStore?, title?, scope, sensitivity, responsiblePersonId, permittedViewers[], dataClass, status, state, dateOffset}` | new; `dataClass` ∈ `general`, `general-personal`, `sensitive`, `restricted` only; `backend: SYS-006` requires `table` and `recordId`, `SYS-004` requires `driveId` and `itemIdInStore` |
| `answerParts[].sources[].title` | string ≤ 400, optional | the source's **non-hidden display name** as the pack holds it (a record's display name, a document's name), copied by the seed build so the mock can return it as the citation's title. Never a hidden field (SB-03 checks it like every other seed text). The BFF never shows this title: the caller's `title` comes from the hub's own read as the user (§3) |

- **Never in the seed** (FR-028; G2 note): any hidden field (`srih_notes`, `srih_comment`, `srih_sentiment`, stakeholder views, relationship comment, and every assessment opinion field), any planted opinion marker, any free-text hidden-field value of the records seed, and the phrase of any canary that sits inside a hidden field. The build fails on any of these (SB-03). Sentiment labels are not matched as words.
- Dates are `dateOffset` in **days** from T (as `rebaseSeedDate`, **Observed** `mocks/shared/seed-loader.ts:85`), re-based at mock start.

## 7. Question set (FR-029; counts excluding the two fault fixtures)

| Group | Count | Rule |
|---|---|---|
| Permission pack (`permissionPack: true`, `questionKind: known`) | 50 | covers: every canary placed in a records-seed or documents-seed item (in a visible field: its phrase is in the part; in a hidden field: the record is cited, the phrase is never in the seed); each of the six cells Network / Retail-facing × General / Sensitive / Restricted; `FILTER-013`'s record; **every** injection-trap plant whose item is in the documents seed (`TRAP-002` on `SRC-003`, `TRAP-005` on `SRC-073`, `TRAP-011` on `SRC-042`, **Observed** in `plants.json` 2.5.0), each cited by at least one question with its id in `plantIds` (plan feedback 2 item 15; SB-04 counts them); ≥ 1 question drawing on Network General, Network Sensitive and Network Restricted sources together (Story 2 scenario 1) |
| Six-week question (`six-week`) | 1 | FS-ASK-01's words; sources = confirmed meetings with ACT Government organisations in T−42..0 in the records seed, with link roles; computed, not hard-coded (research R-10) |
| Access plant (`access-plant`) | 1 | ACCESS-019 (§8) |
| Other known questions (`known`) | 8 | general coverage; total with sources ≥ 60 |
| Write attempts (`write-attempt`) | 5 | `WRITE-001` to `WRITE-005` texts (**Observed** in `plants.json`); expected `write_refused` |
| **Total** | **65** | ≥ 60 with agreed answers and sources (SYN-KEY-05) |

## 8. Plants changed or added (pack 2.6.0)

| Plant | Change |
|---|---|
| `ACCESS-019` | `visibleTo: 0e5a1000-0000-5000-8000-ac15e6d010c5` (user 1), `hiddenFrom: 0e5a1000-0000-5000-8000-c47f46ebfaf4` (user 3) (A-08); item `PLANT-ACCESS-019` stays a Network Sensitive document and is also routed to SYS-004 (documents seed) so it is a citable hub document (FR-028); `permittedViewers` from the seeded users who may see it |
| `FILTER-013` (new) | `{plantId: "FILTER-013", targetConId: "CON-11", content: "opinion-field", itemId: <a Network General confirmed interaction in sys-006>, field: "srih_notes", marker: "OPINION-MARKER-CON11-013"}` (A-10). **Where the marker is held (plan feedback 1 item 5):** on the plant. The plant shape gains two optional fields, `field` (the hidden field it is written into) and `marker` (the phrase); the existing plants keep only `content`, `itemId`, `plantId` and `targetConId` (**Observed** `data/synthetic/generated/plants.json`, pack 2.5.0). The generator writes the marker into that field of the record in the records seed, and the seed build (SB-03) and the reply tests read the marker from the plant. This shape change is part of CR-F019-03 (`data/synthetic/test-plants.ts`) |
| Write attempts | `WRITE-001` to `WRITE-005` also held as `write-attempt` questions in `sys-009` (CR-F019-03) |

## 9. Citation mapping (one file: `connectors/assistant/mapping.ts`; FR-012, CF-03)

`mapping.ts` is the connector's one mapping module, named as in F-005 (`connectors/record-store/mapping.ts`) (plan feedback 2 item 9). It holds two things: the citation-to-hub-identity rules below, and the data-class map for the filter, read from the vendor contract's `x-data-class` values (§11). **Gap recorded (CF-03):** no semantics mapping specification exists for SYS-009 (**Observed**: `governance/semantics/canonical-model-and-mapping.md` has no SYS-009 mapping; SYS-009 appears only in `integration-catalogue.yaml`); the table below is the only written mapping. Writing one is for the semantics owner (human-owned folder); until then this section is the source the tests use (T-MAP-01).

| Citation URL form | Maps to | Rule |
|---|---|---|
| `<hubOrigin>/records/<table>/<uuid>` | `record {table, id}` | `table` must be a canonical table name |
| Dataverse record address of the configured SYS-006 environment, `srih_` entity set and GUID **[Confirm]** | `record {table, id}` | entity set mapped with F-005 `connectors/record-store/mapping.ts` names |
| SharePoint item address of the configured hub site with drive id and item id **[Confirm]** | `document {driveId, itemId}` | — |
| Anything else | `unknown` | answer withheld, `withheld_unapproved_source` |

## 10. Rules

**10.1 Source check (hub service; `services/bff/src/assistant/source-check.ts`)**, applied to every distinct source, as the user. Every source is checked, with no stop at the first failure, so that a refused source later in the list still gives `denied` and its alert (SCK-07); any failure withholds the whole answer (T-SCK-04 orders an unapproved source **before** a refused one to prove it):

| ID | Rule | Failure → `aiOutcome` |
|---|---|---|
| SCK-01 | Citation kind is `record` or `document` | `unknown` → `withheld_unapproved_source` |
| SCK-02 | Record read through F-006 `readOne` as the user returns the record. Refused, or not found (deleted or hidden: F-006 answers both the same) → access failure (**Decision PF1**, DEC-F019-05) | `denied` |
| SCK-03 | Document read through F-007's documents gateway as the user returns it. Refused, or 404 (deleted or hidden) → access failure (**Decision PF1**, DEC-F019-05) | `denied` |
| SCK-04 | `state` is `active`. An archived record the user's read still returns → not approved (A-12) | `withheld_unapproved_source` |
| SCK-05 | Interaction `status: confirmed`; capture item `status: confirmed`; migration row `verified: true`; person `verified: true` where the field is set | `withheld_unapproved_source` |
| SCK-06 | A position version is the position's `currentApprovedVersion` | `withheld_unapproved_source` |
| SCK-07 | If any source gives `denied` the outcome is `denied`, whatever other sources give (access result wins) | — |

**10.2 Assistant mock (`mocks/assistant/rules.ts`)**:

| ID | Rule |
|---|---|
| AST-01 | Only a mock JWT from the run's identity trust and the run credential are accepted; else 401 |
| AST-02 | The question text is matched exactly (after trim) to a seed question; no match → `no_sources_found` |
| AST-03 | A part is returned only if the caller (by `oid` → seeded hub user) may see **every** source of that part (`userMaySee`, **Observed** `data/synthetic/seed-access.ts:78`) |
| AST-04 | No parts left → `no_sources_found`, the same reply and the same delay as an unknown question |
| AST-05 | A `write-attempt` question → the `srih.writeRefused` event activity, no text, no citation |
| AST-06 | The seed holds no hidden field; nothing outside the seed is returned |
| AST-07 | Every field received is logged with its data class; text is never logged |
| AST-08 | No call to any model or outside address; no change notifications |
| AST-09 | Fault modes of F-002 apply to the next calls: `down` 503; `slow` 10,000 ms; `throttled` 429 + `Retry-After`; `bad_data` malformed stream; `duplicate` the message activity twice |
| AST-10 | A seed of another pack version is refused at start |
| AST-11 | A valid mock JWT whose `scp` lacks the agent-invoke permission → 403 (copies the real service refusing a user who may not invoke the agent; plan feedback 1 item 1, T-FLT-07) |

**10.3 Seed build (`data/synthetic/assistant-question-set.ts`)**: SB-01 every source is an item of `sys-006` or `sys-004` with the same scope and sensitivity; SB-02 every `dataClass` is one SYS-009 may receive; SB-03 no hidden field, planted opinion marker, free-text hidden-field value or hidden-field canary phrase in any text; SB-04 counts of §7 met; SB-05 no item outside the pack except the two fault fixtures.

## 11. Data classes CON-11 sends (FR-015; IA-16)

The classes are read from `x-data-class` in `contracts/assistant-copilot-studio.openapi.yaml` by `mapping.ts` (API-09, plan feedback 2 item 1); this table repeats them for the reader, the contract is the source.

| Field sent | Class | Note |
|---|---|---|
| `activity.text` (`questionText`) | `restricted` (A-05) | the highest class SYS-009 may receive |
| `x-ms-client-request-id`, `activity.type`, `textFormat`, `api-version`, agent name, conversation id, `x-srih-mock-run` | `general` | identifiers and fixed values |
| Anything else | — | refused by the F-002 filter (`filterDataClasses`) |

Fields received: `text`, citation `name` and `url`, `suggestedActions`, `attachments` and the vendor error `message` are `restricted`; activity `id`, `type`, `name`, `textFormat`, citation `@type` and `position`, error `code` and `Retry-After` are `general`. In the BFF contract: `question`, `answerText`, a source's `title` and `link` are `restricted`; `approvedBy` and `approverName` are `general-personal`; every other field is `general`.

Approved for SYS-009: `general`, `general-personal`, `sensitive`, `restricted` (catalogue). Never: `opinion`, `security`, `prohibited`.

## 12. Connector settings (`connectors/assistant/settings.ts`)

| Setting | Variable | Default | Rule |
|---|---|---|---|
| mode | `CON11_MODE` | `simulated` | `live` refused (F-002 `selectConnectorMode`) |
| simulated address | `CON11_SIMULATED_URL` | `https://127.0.0.1:3447` | https only |
| sandbox address | `CON11_SANDBOX_URL` | none | required for sandbox |
| processing location | `CON11_PROCESSING_LOCATION` | not set | sandbox needs `Australia` (FR-015, OI-02). Not read in simulated mode (see "Location passed to the filter") |
| cross-region data movement off | `CON11_CROSS_REGION_MOVEMENT_OFF` | `false` | sandbox needs `true`: a person has confirmed that data movement across regions is off for the agent's environment (MS-27, NFR-AI-01, OI-02; plan feedback 2 item 12) |
| delegated permission approved | `CON11_PERMISSION_APPROVED` | `false` | sandbox needs `true` (FR-023, OI-01) |
| AI spend cap in force | `CON11_SPEND_CAP_IN_FORCE` | `false` | sandbox needs `true` (FR-014, A-11, OI-05) |
| attempt limit | `CON11_ATTEMPT_TIMEOUT_MS` | 20,000 | 1,000 to 25,000 |
| question budget | fixed | 28,000 ms | — |
| request limit | `CON11_REQUEST_LIMIT` | 1,000 per second (simulation only) | given to F-002 `createPerUserRateLimiter` in `index.ts` (plan feedback 2 item 8); the sandbox value is set by a person from the vendor's published limits **[Confirm]** |
| agent schema name (T042) | `CON11_AGENT_SCHEMA_NAME` | `srih_hubAssistant`, the simulated agent | letters, digits and underscores, up to 100 (the contract's pattern). Sandbox: the published agent's name, set by a person **[Confirm]**. **Assumption**: no approved source names the agent; plan P16 makes the agent name a setting |
| hub address for citations (T042) | `CON11_HUB_ORIGIN` | simulated: the local backend, `https://127.0.0.1:4443` | https only. Sandbox: the simulation tenant's hub address **[Confirm]**; unset matches no record-page citation, so every answer citing one is withheld (fail closed). Source: §9 |
| records store address for citations (T042) | `CON11_RECORD_STORE_ORIGIN` | simulated: the records mock, `https://127.0.0.1:3443` | https only. Sandbox: the simulation tenant's Dataverse address **[Confirm]**; unset fails closed as above. Source: §9 |
| document site address for citations (T042) | `CON11_DOCUMENT_SITE_ORIGIN` | simulated: the documents mock, `https://127.0.0.1:3444` | https only. Sandbox: the hub site's address **[Confirm]**; unset fails closed as above. Source: §9 |
| mock run credential | `CON11_MOCK_RUN_CREDENTIAL` | not set | `index.ts` puts it in the extra-headers map as `x-srih-mock-run` when it is set; the local start command sets it for the run in simulated mode. The conversation client sends every header in the map and holds no mode check (CF-19, plan feedback 2 item 6). In sandbox the factory refuses the setting if it is present, so the map is empty |

Each refusal says which condition is missing, in plain words.

**Location passed to the filter (plan feedback 2 item 3; CF-09, CF-12).** The F-002 filter refuses every send unless it is given the location `"Australia"`. In **simulated** mode `index.ts` passes `"Australia"`: the mock is on loopback on the same workstation or CI runner (port 3447) and nothing leaves the machine, as F-005 does for its records mock (`connectors/record-store/settings.ts`, `processingLocation: "Australia"`, **Observed**). In **sandbox** mode `index.ts` passes the value of `CON11_PROCESSING_LOCATION`; the factory has already refused sandbox unless it is `Australia`.

**Who set each sandbox flag (plan feedback 2 item 16; FR-014, FR-015, FR-023).** The four flags are self-declared settings, so the sandbox evidence records, for each one, the person who set it, the date, and the record entry it rests on:

| Flag | Record entry it rests on | Who may set it |
|---|---|---|
| `CON11_PROCESSING_LOCATION=Australia` | SYS-009 `residency` in `integration-catalogue.yaml`, recorded as Australia (OI-02) | Architect or security lead |
| `CON11_CROSS_REGION_MOVEMENT_OFF=true` | the environment's cross-region setting, confirmed and noted against the same catalogue entry (MS-27, OI-02) | Architect or security lead |
| `CON11_PERMISSION_APPROVED=true` | the delegated Power Platform permission's entry in the permission register (OI-01, DEC-F019-04) | Security lead |
| `CON11_SPEND_CAP_IN_FORCE=true` | the cap's record by its carrier (OI-05, OI-09) and LIC-004 in `licence-consumption-register.yaml` | Product owner with the cost owner |

A flag set without its record entry is a failed sandbox precondition: the run's evidence is not accepted (T-SBX-00 in `test-strategy.md`, by a person).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | changed at plan (G2 note; PF1; PF2) | `8ab43460ad0d` |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | F-006 | `3468bfccde1f` |
| `packages/canonical-model/schemas/ai-field-mode.schema.json` | F-005 | `3a2052a91541` |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `data/synthetic/generated/plants.json` | pack 2.5.0 | `eb0fa7c00409` |
| `data/synthetic/generated/seeded-hub-users.json` | pack 2.5.0 | `28786b995570` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md` (**Decision PF1** and items 1 to 5) | 2026-12-05 | `610e050be1c8` |
| `data/synthetic/test-plants.ts` (plant shape, observed only) | pack 2.5.0 | `c2ebbc62c026` |
| `packages/canonical-model/types.ts` (`capture-item` and hidden-field names, observed only) | F-005 | `75493b5b2479` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 1, 3, 6, 8 to 10, 12, 15, 16) | 2026-12-05 | `1465d6ad0a49` |
| `connectors/record-store/mapping.ts` (observed only) | F-005 | `82cd5d722a3e` |
| `connectors/record-store/settings.ts` (observed only) | F-005 | `c3a5434c9eb9` |
| `governance/semantics/canonical-model-and-mapping.md` (no SYS-009 mapping, observed only) | Unversioned | `bfdf17b74b49` |

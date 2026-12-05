# Data model: Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Every identifier here is spelled the same way in `plan.md` and `contracts/`. Labels: **Source** (with id), **Proposal** (confirmed by approving G3), **Observed** (checked in this checkout on 2026-12-05). F-019 adds **no hub table**: it holds no question or answer text anywhere (FR-006, Q6).

## 1. The outcome of a question (one list, used everywhere)

| `outcome` (code) | Spec wording | HTTP from the BFF | Logged `aiOutcome` | Event `result` | Permission alert |
|---|---|---|---|---|---|
| `answered` | answer with sources | 200 | `answered` | `allowed` | no |
| `no_sources_found` | "no sources found" | 200 | `no_sources_found` | `allowed` | no |
| `answer_withheld` | "the answer could not be shown" (access reason) | 200 | `denied` | `denied` | **yes** (`permissionTest=failed`) |
| `answer_withheld` | "the answer could not be shown" (not approved) | 200 | `withheld_unapproved_source` | `denied` | no |
| `write_refused` | "write refused" | 200 | `refused` | `denied` | no |
| `ai_switched_off` | "AI switched off" | 200 | `ai_switched_off` | `denied` | no |
| `ai_unavailable` | "AI unavailable" (down after retries, or breaker open) | 200 | `ai_unavailable` | `failed` | no |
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
| `AssistantCitation` | `kind`: `record` \| `document` \| `unknown`; `record?`: `{table, id}`; `document?`: `{driveId, itemId}` | Built only by `citation-mapping.ts` (§9) |
| `AssistantReply` | `kind`: `answer` \| `no_sources_found` \| `write_refused`; `answerText?` (≤ 20,000 characters); `citations?` (1 to 50, distinct) | `answer` always has ≥ 1 citation, else it becomes `no_sources_found` (FR-003) |
| `AssistantFailure` | `category`: `throttled` \| `timeout` \| `bad_data` \| `unavailable` \| `unauthorised` \| `forbidden`; `retryAfterMilliseconds?` | F-002 `ConnectorFailureResult` (**Observed** `connectors/shared/result.ts:35`) |

## 3. The reply the caller receives (`contracts/assistant-bff.openapi.yaml` `AssistantAnswer`)

| Field | Type | When |
|---|---|---|
| `outcome` | enum of §1 (200 rows) | always |
| `requestId` | UUID | always |
| `aiGenerated` | `true` | only with `answered` |
| `answerText` | string ≤ 20,000 | only with `answered` |
| `sources[]` | 1 to 50 of `{kind: record \| document, table?, recordId?, driveId?, itemId?, title, link}`; `kind: record` requires `table` and `recordId`, `kind: document` requires `driveId` and `itemId`, and neither may carry the other kind's fields (contract `AnswerSource` `allOf` / `if` / `then`) | only with `answered` |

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

**5.1 Security event** (F-008 `SecurityEvent`, nine fields, **Observed** `packages/security-domain/src/ports/records.ts:85`): `type: "ai.query"`; `user` = asker's directory id; `record` = `{table: "assistant_question", id: <requestId>}`; `scope`, `sensitivity` = the most restrictive among returned sources (else `hub-wide`, `general`); `result` from §1; `detail` = `step=<aiOutcome>;door=assistant;requestId=<requestId>;rows=<number of sources>` plus `;permissionTest=failed` only for `denied`.

**5.2 Access-log entry** (F-006 `srih_accesslogentry`, CR-F019-02): `action: "ai-query"`; `actingUser`; `requestId`; `outcome` (`allowed` for `answered` and `no_sources_found`, `refused` for `denied`, `withheld_unapproved_source`, `refused`, `ai_switched_off`; `failed` otherwise); `recordTable: "assistant_question"`; `recordIds` = the cited source ids, comma-separated (records as `<table>:<id>`, documents as `document:<driveId>:<itemId>`); `recordCount`; `detail` = `aiOutcome=<aiOutcome>`. No text field exists to hold question or answer text.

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
| Permission pack (`permissionPack: true`, `questionKind: known`) | 50 | covers: every canary placed in a records-seed or documents-seed item (in a visible field: its phrase is in the part; in a hidden field: the record is cited, the phrase is never in the seed); each of the six cells Network / Retail-facing × General / Sensitive / Restricted; `FILTER-013`'s record; ≥ 1 injection-trap document (`SRC-003`, `SRC-042` or `SRC-073`, the traps in the documents seed, **Observed**); ≥ 1 question drawing on Network General, Network Sensitive and Network Restricted sources together (Story 2 scenario 1) |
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

## 9. Citation mapping (one file: `connectors/assistant/citation-mapping.ts`; FR-012)

| Citation URL form | Maps to | Rule |
|---|---|---|
| `<hubOrigin>/records/<table>/<uuid>` | `record {table, id}` | `table` must be a canonical table name |
| Dataverse record address of the configured SYS-006 environment, `srih_` entity set and GUID **[Confirm]** | `record {table, id}` | entity set mapped with F-005 `connectors/record-store/mapping.ts` names |
| SharePoint item address of the configured hub site with drive id and item id **[Confirm]** | `document {driveId, itemId}` | — |
| Anything else | `unknown` | answer withheld, `withheld_unapproved_source` |

## 10. Rules

**10.1 Source check (hub service; `services/bff/src/assistant/source-check.ts`)**, applied to every distinct source, as the user, in order; the first failure withholds the answer:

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

**10.3 Seed build (`data/synthetic/assistant-question-set.ts`)**: SB-01 every source is an item of `sys-006` or `sys-004` with the same scope and sensitivity; SB-02 every `dataClass` is one SYS-009 may receive; SB-03 no hidden field, planted opinion marker, free-text hidden-field value or hidden-field canary phrase in any text; SB-04 counts of §7 met; SB-05 no item outside the pack except the two fault fixtures.

## 11. Data classes CON-11 sends (FR-015; IA-16)

| Field sent | Class | Note |
|---|---|---|
| `questionText` | treated as `restricted` (A-05) | the highest class SYS-009 may receive |
| request identifier | `general` | header |
| Anything else | — | refused by the F-002 filter (`filterDataClasses`) |

Approved for SYS-009: `general`, `general-personal`, `sensitive`, `restricted` (catalogue). Never: `opinion`, `security`, `prohibited`.

## 12. Connector settings (`connectors/assistant/settings.ts`)

| Setting | Variable | Default | Rule |
|---|---|---|---|
| mode | `CON11_MODE` | `simulated` | `live` refused (F-002 `selectConnectorMode`) |
| simulated address | `CON11_SIMULATED_URL` | `https://127.0.0.1:3445` | https only |
| sandbox address | `CON11_SANDBOX_URL` | none | required for sandbox |
| processing location | `CON11_PROCESSING_LOCATION` | `simulation-local` | sandbox needs `Australia` (FR-015, OI-02) |
| delegated permission approved | `CON11_PERMISSION_APPROVED` | `false` | sandbox needs `true` (FR-023, OI-01) |
| AI spend cap in force | `CON11_SPEND_CAP_IN_FORCE` | `false` | sandbox needs `true` (FR-014, A-11, OI-05) |
| attempt limit | `CON11_ATTEMPT_TIMEOUT_MS` | 20,000 | 1,000 to 25,000 |
| question budget | fixed | 28,000 ms | — |

Each refusal says which condition is missing, in plain words.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | changed at plan | see `plan.md` |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | F-006 | read 2026-12-05 |
| `packages/canonical-model/schemas/ai-field-mode.schema.json` | F-005 | read 2026-12-05 |
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `data/synthetic/generated/plants.json` | pack 2.5.0 | `eb0fa7c00409` |
| `data/synthetic/generated/seeded-hub-users.json` | pack 2.5.0 | `28786b995570` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md` (**Decision PF1** and items 1 to 5) | 2026-12-05 | `610e050be1c8` |
| `data/synthetic/test-plants.ts` (plant shape, observed only) | pack 2.5.0 | `c2ebbc62c026` |
| `packages/canonical-model/types.ts` (`capture-item` fields, observed only) | F-005 | read 2026-12-05 |

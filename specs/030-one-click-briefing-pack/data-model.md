# Data model: One-click Briefing Pack (F-030)

**Ready for review (G3).** Every name here is spelled the same way in `plan.md`, `contracts/briefing-bff.openapi.yaml`, `contracts/briefing-page-ui.md` and `contracts/assistant-briefing-lines-port.md`. No table, column or schema is added to the record store. The pack exists only in the BFF's reply, the browser's memory and a downloaded file (FR-019).

## 1. Values (one list each)

| Name | Values | Source |
|---|---|---|
| `SubjectKind` | `person`, `organisation`, `issue`, `meeting` | FR-001, FR-002; spec Key Entities |
| `TimeFrame` | `last-6-weeks`, `last-3-months`, `last-6-months` (default), `last-12-months`, `last-24-months` | FR-004, Q6 |
| `roleIds` | 0 to 20 role row ids (uuid); **empty means "All roles"** (default). Each must be a `srih_role` row with `side = stakeholder` that the user may open; any other id is answered 400 `field: roleIds` | FR-004, FS §5.4 |
| `SectionId` (in this order) | `relationship-history`, `key-contacts`, `current-issues`, `risks`, `approved-positions`, `open-commitments`, `recent-interactions`, `points-to-note` | FR-005 |
| `LineKind` | `from-records`, `ai` | FR-010 |
| `AiLineState` | `ai-draft`, `ai-edited`, `ai-confirmed` (a removed line leaves the pack) | FR-010, A-06 |
| `AiLineType` | `relationship-summary`, `insight` | FR-006, FR-007 |
| `PointKind` | `overdue-commitment`, `relationship-status`, `position-review-due`, `ai-insight` | FR-007 |
| `PackStatus` | `ai-draft`, `reviewed` (the same words as `briefing-pack.schema.json` `status`) | FR-011, FR-018 |
| `AiLineAction` | `confirm`, `edit`, `remove` | Story 3 sc. 4 |
| `ExportFormat` | `docx`, `pdf` | FR-020 |
| `Sensitivity` | `general`, `sensitive`, `restricted` (shown "General", "Sensitive", "Ministerial – restricted") | F-006 |
| `PackNotice` | `ai-switched-off`, `ai-unavailable`, `ai-not-for-role`, `ai-lines-left-out`, `lines-dropped-access`, `lines-changed`, `position-changed`, `some-invitees-not-covered`, `pack-shortened` | FR-023, FR-024, FR-037, FR-020, Story 2 sc. 6; `pack-shortened`: §3 caps, DEC-F030-17 |
| `MeetingsState` | `listed`, `not-opted-in`, `switched-off` | FR-002, R-12 |

UI labels (words, read by screen readers): `from-records` → "From records"; `ai` with `ai-draft` or `ai-edited` → "AI draft"; `ai-confirmed` → "AI, confirmed". `PackStatus` → "AI draft" or "Reviewed".

## 2. The pack (reply of generate, review and AI-line action; `BriefingPack` in the contract)

| Field | Type | Rule |
|---|---|---|
| `packId` | uuid | made at generate; equals the seal's |
| `subject` | `{kind: SubjectKind, id, title}` | `title` read as the user; for a meeting, the event subject (≤ 255) |
| `timeFrame`, `roleIds` | as §1 | |
| `status` | `PackStatus` | |
| `reviewedBy`, `reviewedOn` | display name ≤ 200; date | only when `reviewed`; set by the service (FR-018) |
| `sensitivity` | `Sensitivity` | highest of the records drawn on (FR-035); fails closed to `restricted` when any level is unknown (P7) |
| `sections` | exactly 8 `Section`, in `SectionId` order | FR-005 |
| `notices` | 0 to 9 `PackNotice`, each once | |
| `counts` | `{fromRecords, aiToConfirm}` | Evidence review (FR-013) |
| `canMarkReviewed`, `canExport`, `offersAiActions` | booleans | worked out by the service (FR-011, FR-033); the page never decides them |
| `seal` | string ≤ 61,000 | §6 (the limit is worked out from the caps in §3, DEC-F030-17) |

`Section` = `{id: SectionId, lines: Line[] (0 to the section's cap in §3, at most 50), noneRecorded: boolean, notShown: integer (0 to 5,000)}`.
- `noneRecorded` is true exactly when `lines` is empty **and** `notShown` is 0 (the page shows "None recorded").
- `notShown` is how many lines the §3 caps left out of this section. The page says so in words ("N more lines are not shown. Open the source records."). It is 0 unless the pack notice `pack-shortened` is present.

`Line`:

| Field | Type | Rule |
|---|---|---|
| `lineId` | 16 hex characters | §4 |
| `kind` | `LineKind` | |
| `state` | `AiLineState` | only for `ai` |
| `aiType` | `AiLineType` | only for `ai` |
| `pointKind` | `PointKind` | only in `points-to-note` |
| `text` | plain text ≤ 2,000 | shown as text only, never markup (F-028 FR-005 rule) |
| `table` | only in `open-commitments`: `{title, owner, dueDate, overdue}` | FR-006 "as a table" |
| `marker` | `"unverified"` | only on a key contact who is not verified (FR-008) |
| `citations` | 1 to 10 `Citation`, numbered from 1 within the pack | FR-009; the cap is in §3. A line that counts more records than it can cite (for example `HISTORY-COUNT`) cites the newest 10; its wording still carries the true count |

`Citation` = `{number, table, recordId, title ≤ 300, link?: string, noPageYet: boolean}`. `link` is present only for kinds whose page exists (§9); otherwise `noPageYet: true` (FR-036). A citation of the same record twice under one line is listed once.

## 3. What each section reads (FR-006 table; direct links only; all reads as the user)

`P` = subject person; `O` = subject organisation; `I` = subject issue; `M` = matched invitees of a meeting. "Open" means not `done` or `cancelled` for commitments, and not `closed` for risks and issues (status compared case-insensitively to the word `closed`, A-11). Every row passes F-006's `readOne` or `listRecords` (hidden rows never arrive), then the **eligibility rules** below.

| Section | Person | Organisation | Issue | Meeting |
|---|---|---|---|---|
| `relationship-history` | AI summary of `recent-interactions`' rows, or FR-037 lines | none | as Person, over the issue's interactions (none until F-022) | one per invitee |
| `key-contacts` | P; `srih_relationshipassignments` where `stakeholder = P` and not ended | `contact` where `organisation = O`, `personType = external`; assignments where `stakeholder = O` | `contact` with a `srih_link` to I | each of M; their assignments |
| `current-issues` | `srih_issue` with a link from P, open | none | I itself | union over M |
| `risks` | `srih_risk` with a link from P, open; rating and escalated | none | none | union over M |
| `approved-positions` | `srih_position` with a link from P whose `currentApprovedVersion` is set; that version's `body` word for word | none | `srih_position` with `issue = I` | union over M |
| `open-commitments` | `srih_commitment` with a link from P, open | none | none | union over M |
| `recent-interactions` | `srih_interaction` with a link from P, `status = confirmed`, `occurredAt` in the time frame, newest first; with role filter, only those with a chosen role on any of their links | none | none (no link until F-022) | union over M |
| `points-to-note` | §5 | §5 (status only) | none | §5 per invitee |

**Eligibility rules (FR-008, FR-010), applied to every row before any line is built:**
- interactions: `confirmed` only;
- persons and organisations: `verified` must be true to be drawn on by any line other than the key-contact line itself, which is then marked `unverified`;
- position versions: only the position's `currentApprovedVersion`;
- records not `active` (`state`) are left out.

**Key-contact roles** come from that person's own links' `role` (D2). With a role filter, a key contact is kept only when one of their links carries a chosen role. **Links read**: `srih_link` where `person` is the subject (or an invitee), at most 500 per person, paged (IA-13). A record reached twice is listed once.

### Caps (one table; the plan, the contract, the threat model and the tests all point here)

**Source**: `research.md` R-15 for the read caps; DEC-F030-17 and the arithmetic in R-15 for the pack caps.

*Read caps (what the service reads to build one pack; paged with the store's cursor, IA-13):*

| Cap | Value | Where it is used |
|---|---|---|
| Links read per person (subject or invitee) | ≤ 500 | this section |
| Interactions read, in the 24-month look-back | ≤ 400 | `recent-interactions`, `relationship-history`, counts |
| Records read per artefact kind (issue, risk, position, commitment, contact, assignment) | ≤ 200 each | the section rows above |
| Matched invitees of a meeting | ≤ 50 | §12 |
| Meetings listed | ≤ 50 | `listBriefingMeetings` |
| Role filter | ≤ 20 `roleIds` | `GenerateRequest` |
| Candidate source ids sent to CON-11 | ≤ 400 | §10 |
| AI lines received from CON-11 | ≤ 8 | §10 |

**Which ids are candidates, and in what order they are cut when more than 400 are eligible**: only interactions, commitments, risks, issues and position versions that the section builders would show. The cut is by section in this order: `recent-interactions` (newest first), `open-commitments` (overdue first, then earliest due), `risks`, `current-issues`, `approved-positions`, then the rest, each by title then id, until 400. The same records always give the same list.

*Pack caps (what the pack and its seal hold; they keep the seal inside its limit, §6):*

| Cap | Value | If exceeded |
|---|---|---|
| Lines in the whole pack | ≤ 160 | cut, see "At the cap" below |
| Lines per section | `relationship-history` 6; `key-contacts` 20; `current-issues` 15; `risks` 15; `approved-positions` 15; `open-commitments` 20; `recent-interactions` 45; `points-to-note` 24 (sum 160) | cut |
| Citations (sources) per line | ≤ 10 | a line that counts more cites the newest 10 (§2) |
| Records in `drawnOn` | ≤ 350 distinct ids | cut |
| AI lines in the pack | ≤ 8 (so `confirmedTexts` ≤ 8) | CON-11's reply limit |
| Line text | ≤ 2,000 characters (a position body, quoted whole, ≤ 20,000) | §4 "shortened" |
| Edited AI text | ≤ 2,000 characters | 400 `text` |
| Seal | ≤ 61,000 characters | never reached: §6 shows the worst case is 60,807 |
| Request bodies | generate 4,000; action and review 70,000; export 100,000 characters | 413 `too_large` |
| File | ≤ 20 MB | 413 `too_large` |

**Order in which a section is cut** (so the same records always give the same pack): `recent-interactions` newest first; `open-commitments` overdue first, then earliest due date; `points-to-note` in the order relationship status, overdue commitments, positions due for review, then AI insights (AI insights are at most 5, so the records-based points are at most 19); every other section by title, then id.

**At the cap (what generate does)**: the service builds each section, keeps the first lines up to the section's cap, and stops adding lines once the pack holds 160 lines or `drawnOn` holds 350 records. It sets each section's `notShown` to the number of lines left out, adds the pack notice `pack-shortened`, and the page says it in words (`MSG-PACK-SHORTENED`). It then signs. **A generate reply never carries a seal over 61,000 characters. The caps above are checked while the pack is built, and the length of the signed seal is checked again after signing** (the margin at the worst case is only 193 characters, and JSON escapes in an event id or a reviewer name can make the header longer than the 4,000 estimate of §6). If the signed seal is over 61,000, generate cuts further (it drops the last lines in the cut order above, one section at a time, counts them in `notShown`, and signs again); if the seal is still over 61,000 with no line left to cut, generate refuses with 503 `unavailable` and returns no seal. The same check runs when review signs a new seal. (The cap values are interim: DEC-F030-19, `review/G02-plan-conflicts.md` item C.) An AI line that would take the pack past a cap is dropped with `ai-lines-left-out`. A line cut because of its text length keeps the existing wording "(shortened; open the source for the full text)" (§4). Nothing is cut without being said (spec edge case "A very long pack").

**Export right and counted records**: `drawnOn` holds the records a line cites. A count line (for example `HISTORY-COUNT`) may count more records than it cites. At export the service rebuilds every line from the records (R-08), so it holds the full counted set at that moment and asks `decideAction(…, "export", …)` for every counted record as well as every `drawnOn` id. The check does not depend on the seal for those (see DEC-F030-17).

## 4. "From records" lines (fixed wording; one builder used at generate, review and export)

`lineId` = first 16 hex characters of SHA-256 over `sectionId | template id | sorted source ids`. Templates (`services/bff/src/briefings/sections/line-templates.ts`):

| Template id | Wording | Sources |
|---|---|---|
| `KC-PERSON` | "{fullName}, {positionTitle}. Roles: {roles}." | the person; the links giving roles |
| `KC-OWNER` | "{internal name} is {primary owner / secondary owner / steward} for {stakeholder}." | the assignment |
| `ISSUE` | "{title} ({issueType}). State of play: {stateOfPlay}." | the issue; the link |
| `RISK` | "{title}. Rating {rating} of 25{, escalated to ELT / Board}." | the risk; the link |
| `POSITION` | "{position title}, version {versionNumber}, approved {approvedOn}: “{body}”" (body word for word) | the position; the version |
| `COMMITMENT` | table row `{title, owner, dueDate, overdue}` and text "{title}, owned by {owner}, due {dueDate}." | the commitment; the link |
| `INTERACTION` | "{date} · {type} · {subject}. People: {name (role)}, …" | the interaction; its links |
| `HISTORY-FIRST` | "First contact in this period: {date}, {type}: {subject}." | the interaction |
| `HISTORY-LATEST` | "Latest contact: {date}, {type}: {subject}." | the interaction |
| `HISTORY-COUNT` | "{n} {type} interaction(s) in this period." | the interactions counted |
| `POINT-OVERDUE` | "Overdue: {title}, due {dueDate}." | the commitment (`dueState(...) = "overdue"`, `packages/commitment-rules/due-state.ts:30`, today in Canberra) |
| `POINT-STATUS` | "Relationship status is {Cooling / At risk} (assessed {assessedOn})." | the assessment (`latestAssessmentOf`, F-025) |
| `POINT-REVIEW` | "Position due for review: {title}, review date {nextReviewDate}." | the position |

Values are inserted as plain text; text fields are cut at 400 characters with "…" **only in `text`**, never in a position body, which is quoted whole (FR-006 "word for word"; edge case "very long pack": nothing is cut without saying so, so a cut line ends with "(shortened; open the source for the full text)").

## 5. Points to note (FR-007)

- `overdue-commitment`: each commitment in `open-commitments` with `dueState = overdue`.
- `relationship-status`: the subject's (or each invitee's) latest assessment when its `statusRating` is `cooling` or `at-risk`, **only when the user holds the column profile** (`holdsAssessmentProfile`, F-025). Otherwise no assessment is read at all (`relationship-status.ts:34-38`), so nothing hints at it. The rating is never sent to the assistant (FR-015).
- `position-review-due`: each position in `approved-positions` with `nextReviewDate` before today.
- `ai-insight`: AI lines of type `insight` (§7).

## 6. The pack seal (ADR-F030-01)

Format: `v1.<base64url(payload)>.<base64url(HMAC-SHA-256(key, "v1." + payload))>`, ≤ 61,000 characters (worked out below). The key is 32 random bytes per BFF process, made at start, never written or logged. Payload (JSON, canonical order, ASCII):

| Field | Rule |
|---|---|
| `v` | `1` |
| `packId` | uuid |
| `oid` | the caller's `oid`; any other caller is refused 403 `seal_not_yours`, logged |
| `subject` | `{kind, id}` (for a meeting, the event id and the matched invitee ids, at most 50). A meeting event id must be printable ASCII, at most 512 characters, else 400 field `subject.id` |
| `timeFrame`, `roleIds` | as generated |
| `issuedAt`, `expiresAt` | expiry 8 hours after generate; never extended |
| `status` | `ai-draft` or `reviewed` |
| `reviewedBy`, `reviewedOn` | when reviewed |
| `aiAvailable` | whether the user was offered AI lines (role, switch, mode) at generate |
| `drawnOn` | the records the pack draws on (subject, sources, links, assignments, assessments behind a line), **each id once**, grouped by table: `{"<table>": ["<uuid>", …]}`. The group order is fixed (the table order of §9), so a record has one **index**: its position when the groups are read in that order. At most 350 ids (§3). Used for the export right check (FR-033) and as the one list the lines point into |
| `lines` | each `{lineId, kind, state?, digest, sources: [index…]}`. `sources` are indexes into `drawnOn` (at most 10 per line). `digest` = the **first 32 hex characters** of the SHA-256 of the line's `text` as produced, edited or confirmed. At most 160 lines |

**Why the digest is 32 hex characters (DEC-F030-17).** The whole payload is covered by the HMAC, so nobody can change a digest without the key. The digest only has to stop a browser passing off different wording for a line the service made. 128 bits (32 hex) is far beyond any guessing or collision attack, and it saves 32 characters a line over the full 64.

**Size of the seal, worked out (DEC-F030-17; the numbers behind `Seal.maxLength`).**

| Part | Per item (characters) | Items (the caps of §3) | Characters |
|---|---|---|---|
| One line, fixed part: `{"lineId":"` (11) + `lineId` (16) + `","kind":"` (10) + kind (at most 12, `from-records`) + `","state":"` (11) + state (at most 12, `ai-confirmed`) + `","digest":"` (12) + digest (32) + `","sources":[` (13) + `]}` (2) + comma (1) | 132 | 160 lines | 21,120 |
| One source index in a line: at most 3 digits (index ≤ 349) + comma | 4 | 10 per line × 160 lines | 6,400 |
| One record in `drawnOn`: a 36-character uuid + 2 quotes + comma | 39 | 350 records | 13,650 |
| `drawnOn` table names and brackets: about 11 tables × 36 | 36 | 11 | 400 |
| Header: `packId` and `oid` (46 each); meeting subject (event id 512 + 50 invitee ids × 39 = 1,950, plus keys); `timeFrame` and `roleIds` (20 × 39 = 780); times, status, reviewer name (≤ 200), keys and punctuation | | worst case 3,923, taken as 4,000 | 4,000 |
| **Payload, worst case** | | | **45,570** |

The payload is then base64url-encoded, which grows it by 4/3: 45,570 × 4 / 3 = **60,760** characters. Add `v1.` (3), the dot (1) and the 43-character signature: **60,807**. `Seal.maxLength` is **61,000**, above the worst case, so the cap checks of §3 are what keep every seal inside it. Because the margin is 193 characters and JSON escapes (a quote or a non-ASCII character in an event id or a reviewer name) can lengthen the header past the 4,000 estimate, **the signed seal's length is also checked** (§3 "At the cap"): cut further or refuse, never return a seal over 61,000. Raising the limit and the body limits slightly is the accepted alternative if the owner prefers; the check stays either way.

For comparison, the earlier design (a 64-character digest and a 36-character uuid per source inline, in lines and again in `drawnOn`) cost about 64 + 16 + 2 × 36 + 70 of keys = about 222 characters for a line with two sources, and about 296 once base64url had grown it. A limit of 65,536 held only about 220 such lines before `drawnOn`, not the 2,000 the plan allowed.

**The seal in a request body.** An AI-line action sends the seal (≤ 61,000) and an edit of ≤ 2,000 characters, which can escape to 4,000 in JSON, plus about 120 of keys: ≤ 65,120, under the 70,000 limit. Export sends the seal and at most 8 confirmed texts (each ≤ 4,000 escaped, plus `lineId` and keys, about 4,090): ≤ 61,000 + 32,720 + 100 = **93,820**, under a limit of **100,000** (DEC-F030-17 sets the export limit from this figure; it replaces the 600,000 of CR-F030-07, which assumed 200 AI lines). Generate sends no seal: its limit is 4,000.

No wording, title or value of a record is in the seal (the reviewer's own display name, once reviewed, is the one name it holds). A seal that fails the signature, the version, the expiry or the `oid` check is answered 409 `seal_not_valid` ("This briefing has ended. Brief me again."), never 500. A request over its body limit is answered 413 `too_large` before the seal is read. The seal is never logged, cached or kept (`cache-control: no-store`).

**A `lineId` that is not in the seal** (for an AI-line action): 400 `bad_request`, `field` = `lineId`. Reason: the seal is signed, so a valid seal that lacks the line is a caller error (a removed line, a "From records" line, or a made-up id), not a state conflict the person can fix by waiting. 409 is kept for `seal_not_valid` and `not_ready`, which carry a different message for the person. The reply is the same for every case, so nothing is hinted. Because the seal is stateless, a repeat with the same Idempotency-Key and the same seal still finds the line and gives the same reply.

## 7. AI lines

From CON-11 `proposeBriefingLines` (§10), each received line is kept only if all of these hold, in this order:

1. its text is 1 to 1,000 plain characters;
2. every citation is a hub record among the candidate ids, and none is a document or anything else. Otherwise the line is dropped as `withheld_unapproved_source`, with no alert;
3. every source passes F-019's `checkSources` as the user. On `denied` the whole line is dropped, an AI query entry `denied` is written with `permissionTest=failed`, and the AI permission test failure alert follows. On `unapproved` the line is dropped as `withheld_unapproved_source`;
4. every source `isNoMoreRestricted(source, target)` (R-07). Otherwise the line is dropped before any log entry, with **no** entry of any kind holding that source's id, and notice `ai-lines-left-out`;
5. the source references fit in 4,000 characters (A-17). Otherwise it is dropped (`ai-lines-left-out`);
6. the pack caps of §3 still allow it (160 lines, 350 records in `drawnOn`, the section's cap). Otherwise it is dropped with `ai-lines-left-out`, before any log entry;
7. the AI Suggestion log entry (§8) is written. If it cannot be written, the line is not shown.

A line with no source is never shown. AI lines go in `relationship-history` (type `relationship-summary`) or in `points-to-note` (type `insight`, `pointKind: ai-insight`). When no `relationship-summary` line survives, `relationship-history` holds the FR-037 lines and the reason notice.

Who is offered AI lines (`aiAvailable`): `ai.enabled` is true, **and** the mode of `briefing-pack.body` is `suggest`, **and** the user's role holds a `create` grant on the business class (F-006 `roleStep`). Executive and Approver are therefore never offered AI lines, and nothing is sent to the assistant for them (Q10). The notice is then `ai-not-for-role`, `ai-switched-off` or, on failure, `ai-unavailable`.

## 8. AI Suggestion log entry for a briefing line (existing `srih_aisuggestion`; written by F-020's log writer, create only; G02-A)

| Column | Value |
|---|---|
| `targetRecord` | `person:<id>`, `organisation:<id>` or `issue:<id>` (the subject; for a meeting, the matched invitee that the line's first citation is linked to, by citation number, ties by lower id; N1 is checked against that invitee, and against every other invitee whose records the line cites) |
| `field` | `briefing-pack.body` |
| `suggestedValue` | **empty** (no AI text, FR-012) |
| `sources` | the line's source references `table:id`, joined by `;`, ≤ 4,000 |
| `action` | `null` (proposed), `accepted` (confirm), `edited` (edit), `rejected` (remove) |
| `user`, `time` | the signed-in user, the service's clock |
| `scope`, `sensitivity` | copied from the target by the store (RS-28a, extended by CR-F030-04) |

One row per proposal and one row per later action. No row is ever updated (`setAiSuggestionOutcomes` is not used). Row id: uuid v5 of `packId | lineId | action | sequence` under F-020's namespace, so a repeated request writes no second row.

## 9. Source links (FR-036)

| Table | Page | Link |
|---|---|---|
| person, organisation | F-014 | F-019 `linkOf` (unchanged) |
| interaction | F-016 | `linkOf` |
| commitment | F-021 | `linkOf` |
| risk | F-023 | `linkOf` |
| issue, position, position version | F-022 (not merged) | none: `noPageYet` |
| assessment, relationship assignment, link | none | none: `noPageYet` |

F-019's `linkOf` is reused (one definition of record links, P3). A kind gets its link when its page's feature merges, with no change here beyond the table in `linkOf`.

## 10. CON-11 briefing request and reply (port 1.4.0; `contracts/assistant-briefing-lines-port.md`)

`BriefingLinesRequest`:
- `requestIdentifier` (uuid);
- `instructionsVersion` (semver; added by the connector from `instructions/briefing-lines.md`);
- `subjectKind` (`person` | `organisation` | `issue` | `meeting`);
- `subjectId` (uuid; for a meeting the uuid v5 of the event id);
- `inviteeIds` (1 to 50 uuid; only for `meeting`). **One call per pack**, also for a meeting (DEC-F030-18);
- `timeFrame`;
- `roleIds` (0 to 20);
- `candidateSources` (1 to 400 of `{table, id}`).

All fields are class `general`.

`BriefingLinesReply`:
- `kind: "lines"`, with `lines` (0 to 8 of `{lineType: AiLineType, text ≤ 1,000, citations: 1 to 10 of {table, id}}`) and `droppedActivityCount`; or
- `kind: "no_lines"`.

## 11. AI query entries and access log (existing; F-006, F-008)

- **One AI query entry per assistant call** (`writeAiQueryEntry`, F-019), `recordTable: "briefing"`, `step: "briefing"`. Its outcome is `proposed` (lines received), `ai_unavailable`, `timeout`, `throttled` or `bad_data`. The entry holds source ids only, after rule 4 of §7 (so no failing-log-rule id).
- **One further entry per line dropped for `denied`** (outcome `denied`, `permissionTest=failed`, which raises the AI permission test failure alert), and per line dropped as `withheld_unapproved_source`. Each holds only the failing line's source ids **that pass `isNoMoreRestricted` against the target** (N1): an id that fails N1 is left out of every entry, so no log holds it; if that leaves no id, the entry holds the count only. (The N1 guarantee comes from rule 2 of §7: candidates are filtered for N1 first, so a citation outside them is dropped before any entry is written, and an N1-failing id is removed from every entry as stated here.) A `denied` id is one the user may not open, and it is logged as F-019 logs it, because the access log is read only by the compliance reviewer (F-006 FR-006).
- **Access log (FR-034)**: generate, mark reviewed and export each write one read entry per request, through `loggedAsOneRead` (`access-logging-steps.ts:98`). It names every restricted record, every record in a ring-fenced scope and, for column-profile holders, every assessment whose status rating was returned (`fieldNames: ["statusRating"]`, as F-025's `asOpinionRead`). Export writes `action: "export"` with `alwaysLogged: true` (FR-021), which gives `record.export` at the security monitoring mock. A refused review or export gives `access.denied`.

## 12. Meetings (Story 2; behind F-018's switch, R-12)

`GET /api/v1/briefings/meetings` → `{state: MeetingsState, meetings: Meeting[0..50]}`. `Meeting` = `{eventId ≤ 512, subject ≤ 255, startsAt}`. Only when the switch is on **and** the user's `srih_calendaroptin.decision = on` is the calendar read, through `createCalendarGateway(...).forUser(...)`. The read covers the next 14 days (P-01), not cancelled, not private, not started (A-10), and only the fields subject, start and attendee addresses. A meeting pack's subject is `{kind: meeting, id: eventId}`. **At generate** the BFF reads that one event again, as the caller, through the same gateway and **only** while the switch is on and the caller's opt-in is on (otherwise 404 `not_found`, nothing read); it takes the attendee addresses and matches them as below. An event that no longer exists, is cancelled, private or already started gives 404 `not_found`. The pack then makes one assistant call for all matched invitees (DEC-F030-18). At most 50 invitees are matched; any beyond that, and any not matched, are left out with notice `some-invitees-not-covered`. Invitees match a `contact` when its work email equals the attendee address (case-insensitive) and exactly one verified person the user may open has it (FR-003). The rest are left out with notice `some-invitees-not-covered`, saying nothing more.

## 13. Synthetic data (pack 2.30.0 → the next free minor at rebase; R-14)

- **`briefing-plan.json`** (static content, WVR-002) lists the subjects and cases of FR-030. Each subject has:
  - a `subjectKey` (`BRF-PERSON-01`, `BRF-ORG-01`, `BRF-ISSUE-01`, `BRF-GENERAL-01`, `BRF-ALLFAIL-01`, `BRF-EXPORT-OWN-01`, `BRF-MEETING-01` to `-04`);
  - its records, with dates as day offsets from T;
  - its non-default filter case.
- **A "very long pack" subject, `BRF-LONG-01`** (added by DEC-F030-17 for T-SEAL-03; not a FR-030 minimum): one person, linked to one organisation, with at least 400 confirmed interactions in the 24 months, 200 open commitments, 200 open risks, 500 links, and 8 assistant lines of 10 citations each. Its answer-key entry gives the cut pack (the lines kept, `notShown` per section, the notice `pack-shortened`) as the fixed order of §3 produces it. It is a fault-free fixture, counted by `isFaultFixture` as an ordinary subject.
- **Where the long subject's rows live (pr feedback 6, ruling 1, DEC-F030-COORD-SWEEP).** BRF-LONG-01's volume rows (400 interactions, 200 commitments, 200 risks and the 800 links of person `p8`: 400 + 200 + 200) are **not** in the shared pack or its seeds. The generator (`data/synthetic/briefing-items.ts`, `briefingVolumeItemsOf`) makes them from the same layout as the answer key, and `tests/support/briefing-volume.ts` adds them to the records mock for the FR-030 volume runs only (`briefing-volume.test.ts`, the shortened-pack recording of `briefing-web-replies.test.ts`). Every other briefing record (the subjects' normal records and the four `BRF-CAL-nn` meetings) stays in the shared pack, so every earlier sweep still covers them. The answer key keeps the BRF-LONG-01 entries.
- **Volume shaping (DEC-F031-PACK-01).** The volume rows are shaped so that, when a volume run loads them next to an earlier feature's rows, no earlier row loses its place: the 200 volume commitments are `in-progress` and due from 600 days after T onward (after every earlier due date); the 200 volume risks are rated 1 × 1 (the lowest rating, so registers list earlier risks first), titled "Zone volume risk nnn" (sorts after every earlier title when undated) and are `retail-facing`; the 800 links use the Owner role, which no earlier board view filters on. F-030's small cases follow the same rule: issue titles start "Zone", `c2`, `c3` and `c6` are due after the latest earlier due date (2027-01-25). The same choices are recorded in `implementation-notes.md`.
- **Answer key `answer-key/briefing-answer-key.json`**. Per subject, test user (`fiona-network-engager`, `satoshi-executive`, `asha-retail-engager`, `thuy-hub-admin`, `yumi-se-lead`) and filter case (`default`, `non-default`), it gives:
  - every section's expected lines (`template id`, source ids, `kind`) and the `noneRecorded` sections;
  - `relationshipHistory: "ai" | "from-records"`, with the expected first, latest and counts per cause (`executive`, `ai-off`, `mode-off`, `assistant-down`, `log-rule`);
  - the expected `notices`;
  - `export: "allowed" | "refused"`;
  - `aiLogIdsAbsent` (source ids that no log entry may hold, N1);
  - the expected access-log record ids.

  It is never loaded by the hub or a mock (`tests/security/briefing-answer-key-isolation.test.ts`).
- **Assistant seed `sys-009.briefingLines[]`**: `{subjectKey, subjectKind, subjectId, userAlias, timeFrame, roleIds, lines[{lineType, text, citations}]}`, built from the key (FR-028). Mock rule **AST-14** answers the entry matching `(subjectId, the token's user, timeFrame, sorted roleIds)`, and only with citations among the request's candidates; otherwise `no_lines`.
- **Calendar seed `sys-021`**: the meeting 3 days after T, in the calendar of an opted-in seeded user (Fiona), with invitees who are register people and ≥ 22 months of confirmed history behind the main stakeholder; an event of a user who has not opted in; an event with no match; an event with one unverified match and one shared work email.
- **Opt-in**: reused from F-018's seed, with no new row (**Observed** `seeded-hub-users.json` `calendarOptIn`: Fiona Macrae `true`, Asha Anand `false`; 10 users opted in).
- **Test users' rights (Observed)**:
  - Fiona: `engager` and `relationship_owner`, Network Sensitive, so she may export in scope;
  - Asha: `engager` only, Retail-facing General, so every export is refused under G02-B's interim;
  - Yumi: `se_lead`, both scopes Sensitive;
  - Satoshi: `executive`, both scopes Restricted;
  - Thuy: hub administrator.

## 14. Ring-fencing and probe values

New surfaces in `tests/security/ring-fencing-surfaces.ts` (CR-F030-08): `briefing-page`, `briefing-export`, `briefing-meetings`. New probe doors (`mocks/ring-fence-probe/door-registry.ts`): `briefing-generate`, `briefing-export`, `briefing-issues`. A Retail-side probe attempt to brief on a Network record answers with no line from it (the subject itself is `404 not_found` when not visible, AM-04), and is logged.

## Sources used

See `plan.md` "Sources used" (one table for the feature's plan artefacts).

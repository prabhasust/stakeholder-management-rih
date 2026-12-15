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
| `PackNotice` | `ai-switched-off`, `ai-unavailable`, `ai-not-for-role`, `ai-lines-left-out`, `lines-dropped-access`, `lines-changed`, `position-changed`, `some-invitees-not-covered` | FR-023, FR-024, FR-037, FR-020, Story 2 sc. 6 |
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
| `notices` | 0 to 8 `PackNotice`, each once | |
| `counts` | `{fromRecords, aiToConfirm}` | Evidence review (FR-013) |
| `canMarkReviewed`, `canExport`, `offersAiActions` | booleans | worked out by the service (FR-011, FR-033); the page never decides them |
| `seal` | string ≤ 65,536 | §6 |

`Section` = `{id: SectionId, lines: Line[] (0 to 2,000), noneRecorded: boolean}`. `noneRecorded` is true exactly when `lines` is empty (the page shows "None recorded").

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
| `citations` | 1 to 200 `Citation`, numbered from 1 within the pack | FR-009 |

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

Format: `v1.<base64url(payload)>.<base64url(HMAC-SHA-256(key, "v1." + payload))>`, ≤ 65,536 characters. The key is 32 random bytes per BFF process, made at start, never written or logged. Payload (JSON, canonical order):

| Field | Rule |
|---|---|
| `v` | `1` |
| `packId` | uuid |
| `oid` | the caller's `oid`; any other caller is refused 403 `seal_not_yours`, logged |
| `subject` | `{kind, id}` (for a meeting, the event id and the matched invitee ids) |
| `timeFrame`, `roleIds` | as generated |
| `issuedAt`, `expiresAt` | expiry 8 hours after generate; never extended |
| `status` | `ai-draft` or `reviewed` |
| `reviewedBy`, `reviewedOn` | when reviewed |
| `aiAvailable` | whether the user was offered AI lines (role, switch, mode) at generate |
| `lines` | each `{lineId, kind, state?, digest, sources: [recordId…]}`; `digest` = SHA-256 (hex) of the line's `text` as produced, edited or confirmed |
| `drawnOn` | the ids of every record the pack draws on (subject, sources, links, assignments, assessments behind a line), for the export right check (FR-033) |

No wording, name, title or value is in the seal. A seal that fails the signature, the version, the expiry or the `oid` check is answered 409 `seal_not_valid` ("This briefing has ended. Brief me again."), never 500. The seal is never logged, cached or kept (`cache-control: no-store`).

## 7. AI lines

From CON-11 `proposeBriefingLines` (§10), each received line is kept only if all of these hold, in this order:

1. its text is 1 to 1,000 plain characters;
2. every citation is a hub record among the candidate ids, and none is a document or anything else. Otherwise the line is dropped as `withheld_unapproved_source`, with no alert;
3. every source passes F-019's `checkSources` as the user. On `denied` the whole line is dropped, an AI query entry `denied` is written with `permissionTest=failed`, and the AI permission test failure alert follows. On `unapproved` the line is dropped as `withheld_unapproved_source`;
4. every source `isNoMoreRestricted(source, target)` (R-07). Otherwise the line is dropped before any log entry, with **no** entry of any kind holding that source's id, and notice `ai-lines-left-out`;
5. the source references fit in 4,000 characters (A-17). Otherwise it is dropped (`ai-lines-left-out`);
6. the AI Suggestion log entry (§8) is written. If it cannot be written, the line is not shown.

A line with no source is never shown. AI lines go in `relationship-history` (type `relationship-summary`) or in `points-to-note` (type `insight`, `pointKind: ai-insight`). When no `relationship-summary` line survives, `relationship-history` holds the FR-037 lines and the reason notice.

Who is offered AI lines (`aiAvailable`): `ai.enabled` is true, **and** the mode of `briefing-pack.body` is `suggest`, **and** the user's role holds a `create` grant on the business class (F-006 `roleStep`). Executive and Approver are therefore never offered AI lines, and nothing is sent to the assistant for them (Q10). The notice is then `ai-not-for-role`, `ai-switched-off` or, on failure, `ai-unavailable`.

## 8. AI Suggestion log entry for a briefing line (existing `srih_aisuggestion`; written by F-020's log writer, create only; G02-A)

| Column | Value |
|---|---|
| `targetRecord` | `person:<id>`, `organisation:<id>` or `issue:<id>` (the subject; for a meeting, the invitee the line is about) |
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
- `subjectKind` (`person` | `organisation` | `issue` | `meeting-invitee`);
- `subjectId` (uuid);
- `timeFrame`;
- `roleIds` (0 to 20);
- `candidateSources` (1 to 400 of `{table, id}`).

All fields are class `general`.

`BriefingLinesReply`:
- `kind: "lines"`, with `lines` (0 to 8 of `{lineType: AiLineType, text ≤ 1,000, citations: 1 to 20 of {table, id}}`) and `droppedActivityCount`; or
- `kind: "no_lines"`.

## 11. AI query entries and access log (existing; F-006, F-008)

- **One AI query entry per assistant call** (`writeAiQueryEntry`, F-019), `recordTable: "briefing"`, `step: "briefing"`. Its outcome is `proposed` (lines received), `ai_unavailable`, `timeout`, `throttled` or `bad_data`. The entry holds source ids only, after rule 4 of §7 (so no failing-log-rule id).
- **One further entry per line dropped for `denied`** (outcome `denied`, `permissionTest=failed`, which raises the AI permission test failure alert), and per line dropped as `withheld_unapproved_source`. Each holds only the failing line's source ids. A `denied` id is one the user may not open, and it is logged as F-019 logs it, because the access log is read only by the compliance reviewer (F-006 FR-006).
- **Access log (FR-034)**: generate, mark reviewed and export each write one read entry per request, through `loggedAsOneRead` (`access-logging-steps.ts:98`). It names every restricted record, every record in a ring-fenced scope and, for column-profile holders, every assessment whose status rating was returned (`fieldNames: ["statusRating"]`, as F-025's `asOpinionRead`). Export writes `action: "export"` with `alwaysLogged: true` (FR-021), which gives `record.export` at the security monitoring mock. A refused review or export gives `access.denied`.

## 12. Meetings (Story 2; behind F-018's switch, R-12)

`GET /api/v1/briefings/meetings` → `{state: MeetingsState, meetings: Meeting[0..50]}`. `Meeting` = `{eventId ≤ 512, subject ≤ 255, startsAt}`. Only when the switch is on **and** the user's `srih_calendaroptin.decision = on` is the calendar read, through `createCalendarGateway(...).forUser(...)`. The read covers the next 14 days (P-01), not cancelled, not private, not started (A-10), and only the fields subject, start and attendee addresses. A meeting pack's subject is `{kind: meeting, id: eventId}`. Invitees match a `contact` when its work email equals the attendee address (case-insensitive) and exactly one verified person the user may open has it (FR-003). The rest are left out with notice `some-invitees-not-covered`, saying nothing more.

## 13. Synthetic data (pack 2.30.0 → the next free minor at rebase; R-14)

- **`briefing-plan.json`** (static content, WVR-002) lists the subjects and cases of FR-030. Each subject has:
  - a `subjectKey` (`BRF-PERSON-01`, `BRF-ORG-01`, `BRF-ISSUE-01`, `BRF-GENERAL-01`, `BRF-ALLFAIL-01`, `BRF-EXPORT-OWN-01`, `BRF-MEETING-01` to `-04`);
  - its records, with dates as day offsets from T;
  - its non-default filter case.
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

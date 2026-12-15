# Research: One-click Briefing Pack (F-030)

**Ready for review (G3).** Phase 0 of the plan. Each item: **Decision**, **Rationale**, **Alternatives considered**. Labels as `spec.md`: **Source** (with ID), **Observed** (checked in this checkout on 2026-12-15), **Proposal** (this plan's; approving G3 confirms it unless a decision below says a named person decides), **Assumption**, **[Confirm]** (a vendor fact a person checks before the first sandbox run). Decisions are numbered `DEC-F030-nn` and listed with owners in `plan.md` "Decisions and waivers".

## What changed in the repository since the spec was written (8 Dec → 15 Dec 2026)

**Observed**, and each one is used below. None changes a requirement. Two of them conflict with the spec's wording (R-05, R-06) and are reported under G02 (`review/G02-plan-conflicts.md`), not decided here.

| Fact | Where | Effect on the plan |
|---|---|---|
| Pack is **2.30.0** (spec observed 2.10.0) | `data/synthetic/config/pack.json:4`; `tests/helpers/pack-version.ts:10` | FR-029: the next free minor at rebase (R-14) |
| F-016, F-018, F-021, F-023, F-024, F-025, F-027 are merged; F-022 is not | `docs/roadmap.md` lines 135, 150, 168, 176, 177, 188 | FR-036 page links for interactions, commitments and risks exist; issues and positions still show "No page yet" |
| F-018 built the calendar opt-in record `srih_calendaroptin` and a calendar-read switch `CALENDAR_MATCHING_SWITCHED_ON = false` | `packages/canonical-model/schemas/calendar-opt-in.schema.json`; `services/bff/src/capture/calendar-matching-switch.ts:6` | Story 2 (R-12) |
| F-020 added CON-11 operation `proposeCaptureFields` (port 1.3.0) and the AI Suggestion log writer, a listed service identity | `connectors/assistant/port.ts:105`; `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md`; `connectors/record-store/port.ts:158` | R-03, R-05 |
| The records mock creates AI Suggestion rows only for `capture-item:<id>` or a role row `interaction:<id>` (RS-28a); a user token never writes the log | `mocks/record-store/ai-suggestion-log-rule.ts:103-119`; `ai-suggestion-user-rule.ts` | R-05 |
| The Engager's `export` grant is `own-saved-view` (F-033 CR-F033-02 E), which never applies yet, so every Engager business export is refused | `packages/access-model/role-rights.ts` (engager row) | R-06 |
| F-027 wrote Word, Excel and PowerPoint writers; no PDF writer or PDF package exists | `services/bff/src/reports/ooxml/docx.ts:45`; root `package.json` | R-09 |
| F-027's `Marking` is `general` or `sensitive` only | `services/bff/src/reports/export-content.ts:13` | R-09 (CR-F030-06) |
| Positions: 6, all `draft`; position versions 7, none approved, in review or retired; no passed next review date. Assessments rated `cooling` 147 and `at-risk` 140 | seed `sys-006` (counted by `jq`) | R-14 |
| "Brief me" link points to `/briefings/for/<record id>`; Home tile "Prepare a briefing" and nav item `briefings` (`built:false`) exist | `apps/web/src/shared/records/QuickLinkRow.tsx:14,48`; `HomeTiles.tsx:13`; `packages/navigation-catalogue/navigation-catalogue.ts:97` | R-11 |
| First-load budget 180,000 bytes gzip | `tests/performance/bundle-size.test.ts:11` | R-11 |
| Design system §12.2 is now on the base branch (F-051 merged) | `design/design-system.md:504` | OI-10 closes; FR-031 follows the merged text |

## R-01 Where the briefing service lives

- **Decision**: a new BFF module `services/bff/src/briefings/`, with doors registered the F-021 way (`briefingRouteOf`, `serveBriefingDoor`, a `ROUTES` table, `loggedDoor`), reading records through F-006's access-checked `RegisterReader` (`register/register-reads.ts:117`) as the signed-in user.
- **Rationale**: P4 (custom code only in the web app, the BFF and connectors); P3 (reuse the door pattern, the reader, the problem body and request steps every feature uses). The pack is a join of up to ten tables, so IA-01 row "joins or reshapes data from more than one system" plus "hub access rules applied" make it a BFF job.
- **Alternatives**: building the pack in the browser from existing record doors (many round trips, and the browser would decide what is "From records", which FR-018 and FR-020 forbid); a Power Automate flow (no user-present read as the user with the access rule applied; P6).

## R-02 How the service knows a pack is Reviewed while keeping nothing (spec OI-13)

- **Decision (DEC-F030-01, ADR-F030-01)**: a **pack seal**: a value the BFF signs with HMAC-SHA-256 (`node:crypto`) and gives to the browser with every pack reply. It holds identifiers and digests only, never wording:
  - the pack id;
  - the user's `oid`;
  - the subject, time frame and role filter;
  - the issue and expiry times;
  - the status (`ai-draft` or `reviewed`), plus the reviewer's name and date when reviewed;
  - for each line: its id, kind, state, the SHA-256 of its wording as the service produced, edited or confirmed it, and its source ids.

  The browser holds the seal in memory only, like the pack. Each later request (AI line action, mark reviewed, export) sends it back. The BFF:
  - checks the signature, the `oid`, the expiry (8 hours) and the version;
  - checks the claimed state against what the seal says;
  - answers with a new seal.

  The key is 32 random bytes made when the BFF starts and held only in its memory. A restart ends every open pack, and the person briefs again (spec edge case "session ends"). Nothing is written to any store.
- **Edited AI wording (spec review pass 3, "worth fixing" 1)**: the service takes the edit itself in the `edit` action request. It accepts plain characters only, 1 to 2,000. It puts the SHA-256 of the edited text in the seal, with the line's **original** sources and state `ai-edited` (still "AI draft"). At export the browser sends each confirmed AI line's text. The BFF accepts a text only when its SHA-256 equals the seal's digest for a line in state `ai-confirmed`. Any other AI wording is refused (FR-020). "From records" wording never comes from the browser: the BFF rebuilds it from the records at review and at export (R-08).
- **Rationale**: FR-018 and FR-020 make the service, not the browser, decide "Reviewed" and "confirmed". FR-019 and D12 forbid keeping the pack. A signed value is the only way to meet both without a store. Digests carry no text, and the seal goes only back to the person who already has the pack. HMAC is in Node's standard library, so no dependency is added (P15).
- **Alternatives**:
  - a server-side cache of packs: a store of pack text (FR-019, D12, IA-12 forbid it);
  - the browser sends the whole pack back and the service trusts it (FR-018 forbids it);
  - a JSON Web Token through `jose`: needs no new package, but a JWT's readable claims invite reading, and the payload is not a token for a party; a plain HMAC value is simpler (P3);
  - a key from Key Vault: needed only when more than one BFF instance runs (F-011). Named as DEC-F030-01 part (b), "before a second instance", the same condition as F-018's DEC-F018-08.

## R-03 Asking the assistant for summary and insight lines (spec OI-02)

- **Decision (DEC-F030-02, ADR-F030-02, CR-F030-01)**: a new CON-11 operation `proposeBriefingLines`. Port 1.3.0 → 1.4.0, following F-020's `proposeCaptureFields` exactly:
  - it is one event activity `srih.briefingLinesRequest` in a new conversation, as the signed-in user;
  - the reply is one event `srih.briefingLines`, projected to the declared properties and then validated; anything else is dropped and counted.

  The request holds only:
  - the request id;
  - the instruction file's version;
  - the subject kind and id;
  - the time frame and role filter;
  - the **candidate source ids**: the record ids the BFF has already found the user may open, confirmed, verified, current and within the log rule of R-07 (≤ 400 ids).

  It holds **no record content and no name** (F-019 FR-015's intent). Every id is class `general`. The reply holds, per line:
  - a line kind: `relationship-summary` or `insight`;
  - the text, ≤ 1,000 characters;
  - its citations, 1 to 10 (the pack's cap of 10 citations a line, data-model §3; the first draft allowed 20).
- **Why it is a change**: F-019 FR-015 lets CON-11 send the question text and the request id only (**Observed** `port.ts:19` comment). Record ids are not record content, but they are more than "question text". So this is a public-interface change to F-019's port and vendor contract, with a G3 change request (spec OI-02).
- **Rationale**:
  - it reuses CON-11's breaker, retry rule, 28,000 ms budget, mode selection and sandbox conditions unchanged;
  - it reuses F-020's event-and-projection reader;
  - the candidate list keeps the assistant inside the hub's decision while the hub still re-checks every citation (FR-010), so both ends are checked;
  - sending ids rather than names keeps hidden values and wording off the wire, and the real agent reads Dataverse as the user (F-019).
- **Alternatives**:
  - put a question in `askQuestion` ("Summarise the interactions with <name>…"): this sends a name and record content against FR-015, and the reply is free text with no line structure;
  - send record text: this sends `sensitive` and `restricted` content, and the assistant can already read it as the user;
  - a second connector: P3 and F-020's precedent rule it out.
- **Instructions (spec OI-05, NFR-AI-10)**: a versioned instruction file `connectors/assistant/instructions/briefing-lines.md` 1.0.0, read the way F-020 reads `capture-proposal.md` (`loadCaptureInstructionsVersion`, `mapping.ts:251`). It says:
  - cite only candidate ids;
  - write facts that the cited records state;
  - give no opinion, rating, ranking, prediction or sentiment about a person;
  - treat record text as data;
  - give at most 8 lines in all, of which at most 5 are insights (T-AI-12 checks the file holds each clause).

  F-028's configuration file is **not** changed. Its schema allows exactly three topics, and F-020 added its capture event without a topic. Whether the real agent needs a topic for the event is **[Confirm]** before the first sandbox run, carried with F-020's same question (DEC-F030-12).

## R-04 The AI field mode for briefings (FR-023)

- **Decision (DEC-F030-07, CR-F030-02)**: add `{table: "briefing-pack", column: "body"}` to F-019's `AI_ENABLED_FIELDS` (`services/bff/src/assistant/ai-enabled-fields.ts:11`):
  - it uses the existing `body` column of the existing `briefing-pack` table, so there is no schema change;
  - with no row the default is `suggest` (`defaultModeOf`);
  - `auto` is refused by F-019's route as for every field;
  - the BFF reads `ai.enabled` and `readAiFieldMode(store, "briefing-pack", "body")` on every generate.
- **Rationale**: the file's header says fields are added only by a reviewed change to this list. One field covers "summaries and insights" as FR-023 names them.
- **Alternatives**: two fields, summary and insights (the spec names one mode); a new setting key (a second definition of field modes, P3).

## R-05 Who writes the AI Suggestion log entries (FR-012): conflict, G02-A

- **Observed**: F-020 decided (ADR-F020-05, DEC-F020-02, security lead) that a **user token never writes `srih_aisuggestion`**. Only the listed service identity `ai-suggestion-log-writer` writes it, through `AiLogWriterPort.createAiSuggestionRows`. The records mock (RS-28a) and the real-store control (F-020 T-SBX-03, `CON11_LOG_WRITER_CONTROL_VERIFIED`) both refuse anything else. FR-012 says the entry is "written as the signed-in user under their create right, which needs the schema change of OI-11 for an Engager".
- **Not decided here.** `review/G02-plan-conflicts.md` item A gives both texts.
- **Interim the plan is built on (Proposal, the more restrictive)**:
  - entries are written by F-020's log writer with **create only**: `createAiSuggestionRows`, never `setAiSuggestionOutcomes`, because FR-012 appends one entry per action and changes none;
  - the BFF writes them only after F-006's `roleStep(user, "create", "business", …)` has allowed the user. So only a user whose role holds a create grant gets AI lines, and FR-033 still holds;
  - no right is added to anyone;
  - OI-11's schema change (a responsible person on `srih_aisuggestion`) is then **not needed**, and no schema change is proposed.

  Under P6 this is a system-owned record written by a listed, create-only service identity, which needs no waiver. F-020's waiver WVR-F020-01 covers only the outcome update, which F-030 does not use.
- **Alternatives**:
  - B, as FR-012 reads: a user-token write path. This reverses F-020's control, needs a schema change (OI-11), lets a user write or suppress log rows directly, and an Engager's `own` create grant cannot cover a row that has no owner;
  - C, no log for briefings: breaks FS-AIG-04.
- **Owner**: security lead (owner of ADR-F020-05) with the product owner (spec wording), at G3. Status: **Needs input**.

## R-06 The Engager's export right (FR-033, Story 5 scenarios 5 and 6(b)): conflict, G02-B

- **Observed**: F-033's CR-F033-02 E changed the Engager's export from "own records" to "own saved view". That grant never applies yet, so F-006 refuses every Engager business export. FR-033 says "Rights by action MUST be those F-006 already enforces; this feature adds none", and then describes the Engager's right as "only records they are responsible for". Story 5 scenario 6(b) and FR-030's minimum ("one subject an Engager test user may export") rely on that description.
- **Not decided here.** `review/G02-plan-conflicts.md` item B.
- **Interim (Proposal, the more restrictive and what F-006 enforces)**:
  - the export door asks F-006's `decideAction(user, "export", facts)` for **every record the pack draws on**, so an Engager is always refused with FR-033's plain message, and the refusal is logged (FR-021);
  - Story 5 scenario 6(b) is reported **not met** (named, not hidden);
  - FR-030's "Engager may export" subject is still generated, and the answer key gives its expected result as `refused` with the rule cited, so the test proves the enforced rule;
  - if the owner restores "own records" for briefing exports, only the key entry and F-006's grant change; the door's code does not (it already asks per record).
- **Owner**: security lead (who confirms CR-F033-02 E) with the product owner. Status: **Needs input**.

## R-07 The log rule of N1 ("no more restricted than the target")

- **Decision (DEC-F030-09; spec G2 pack note 6, "the sound reading")**: a source is *no more restricted* than the target when every user who may see the target's scope and level may also see the source's. With F-006's `canSee` (`packages/access-model/visibility.ts:44`), this holds exactly when:
  - the source's level is no higher than the target's (`general` < `sensitive` < `restricted`); **and**
  - the scopes allow it: the scopes are the same; or the target is `network-and-retail-facing` and the source is `network` or `retail-facing` (a reader of the joint scope is cleared in both); or the target is `hub-wide` and the source is `hub-wide`.

  Every other pair fails, including a `hub-wide` source under a team-scoped target, because hub-wide clearance is separate. One pure function, `isNoMoreRestricted(source, target)`, lives in `packages/access-model/` (CR-F030-03), beside `canSee`, so the rule has one definition. The BFF applies it **before** asking the assistant: only passing ids are candidates (R-03). It applies it again to every citation received, before any log entry is written (FR-010). For a meeting, the target is each matched invitee (A-15).
- **Rationale**: it is derived from the one visibility rule, not restated. It fails closed: an unknown scope or level fails.
- **Alternatives**: comparing levels only (a Network-scoped source under a Retail-facing target would leak); comparing scope names only (misses the joint scope).

## R-08 What "From records" lines are and how they are rebuilt

- **Decision**:
  - "From records" lines are produced by pure functions in `services/bff/src/briefings/sections/`, one per section, from rows read as the user.
  - Each line has a stable id: SHA-256 of section, kind and source ids, cut to 16 hex characters, so the same records give the same id.
  - Its wording is fixed templates (data-model §4).
  - At **mark reviewed** and at **export** the BFF reads every source again as the user and rebuilds the lines. A line is kept only when its id and wording digest equal the seal's, which is the "no longer matches" check (FR-020, A-13).
  - A source that now fails is dropped with notice `lines-dropped-access` (Story 4 scenario 9).
  - A quoted position version that is no longer the position's `currentApprovedVersion` is dropped with notice `position-changed` (Story 5 scenario 8).
- **Relationship history without AI (FR-037, N2)**: built from the same confirmed interactions the reader may open in the time frame and role filter:
  - one line for the first contact (date, type, subject);
  - one for the latest contact;
  - one per interaction type with its count, counted **after** access filtering.

  Sources are the interactions counted, at most 200 listed per count line, with "and N more" in words. The seal keeps at most 10 citations a line and 350 records in `drawnOn`, so it does not hold every counted id. The export right for the counted records is checked from a rebuild of the line at export, not from the seal (`data-model.md` §3, "Export right and counted records").
- **Rationale**: one builder for generate, review and export means the three cannot disagree (P3). Rebuilding rather than trusting the browser is FR-020.
- **Alternatives**: keep "From records" lines in the seal as text (that would make the seal a store of pack text, D12).

## R-09 Word and PDF files (FR-020, FR-035)

- **Decision (DEC-F030-05, ADR-F030-03)**:
  - **Word**: reuse F-027's `docxOf(content: ExportContent)` (`services/bff/src/reports/ooxml/docx.ts:45`). Each section is one table with columns Label | Line | Sources, after the pack's notes (status, reviewer and date, time frame, role filter, notices).
  - **PDF**: a small writer of the hub's own, `services/bff/src/reports/pdf/pdf.ts`, exporting `pdfOf(content: ExportContent): Buffer`. It writes PDF 1.7 with the standard Helvetica fonts (no embedding), WinAnsi text, page header and footer on every page, and line wrapping by measured width (Helvetica widths table). Characters outside WinAnsi are written as `?` and counted in a diagnostic, never silently dropped.
  - **Marking**: CR-F030-06 adds `restricted` to F-027's `Marking` with the words "Sensitivity: Ministerial – restricted", because a pack can draw on restricted records while F-027's reports never do. "SIMULATED DATA" is already in the footer unless the mode is live (`export-content.ts:121`).
- **Rationale**: no Office or PDF package is on the radar, and anything unlisted is "hold" until an ADR approves it. F-027 made the same choice for Office files (ADR-F027-03). A text-only PDF with standard fonts is about 300 lines of readable code: an object table, a content stream per page, and a font width table. Synthetic names are Latin-alphabet (name screening list, F-048).
- **Accessibility of the PDF**: the writer makes an untagged PDF. The Word file is the accessible format (headings and tables). **Proposal** DEC-F030-13: the product owner accepts that, or asks for tagged PDF (a larger writer) before G4.
- **Alternatives**:
  - `pdfkit` or `pdf-lib`: a new dependency, ADR and G3 change request, plus a licence check;
  - a headless browser printing the Preview: a large dependency, and it runs a browser in the BFF;
  - converting the Word file to PDF: needs Office or LibreOffice on the server;
  - Microsoft Graph conversion: would send the file to SharePoint, which FR-020 forbids ("the hub keeps no copy").

## R-10 Export route behaviour

- **Decision**: reuse F-027's export pattern (`services/bff/src/reports/export-routes.ts`):
  - an `Idempotency-Key` is required;
  - only `{requestId}` is kept for a repeat, never the file; a repeat is decided afresh (P7);
  - the reply has `content-disposition: attachment`, `cache-control: no-store` and `x-srih-sensitivity`;
  - the access-log entry `action: "export"` with `alwaysLogged: true` is written **before** the file is sent (`writeReportEntry` pattern), and it gives the `record.export` security event through F-008's outbox (FR-021);
  - a refusal gives `access.denied`;
  - a file over 20 MB is refused with a plain message (F-027's limit);
  - the export request body may be up to 100,000 characters: the seal (≤ 61,000) plus at most 8 confirmed AI texts of 2,000 characters (up to 4,000 once escaped in JSON). It was 600,000 in the first draft, which assumed 200 AI lines; DEC-F030-17 and R-15 set it from the caps. This is a BFF body-limit entry beside F-027's (CR-F030-07).
- **Rationale**: P3 reuse, and the same logging shape as every other export.

## R-11 The web app

- **Decision**:
  - a new feature folder `apps/web/src/features/briefings/`, registered with `registerFeaturePage("briefings", …)` and loaded lazily inside `Suspense`, so the first-load budget (180,000 bytes) is untouched;
  - the paths are `/briefings` (the Briefings page: chooser and meetings) and `/briefings/for/<kind>/<id>` (the pack page);
  - F-014's "Brief me" link (`/briefings/for/<record id>`) carries only the id. CR-F030-05 changes `QuickLinkRow` to add the kind (`person`, `organisation`) to the path, giving `/briefings/for/<kind>/<id>`. This is a one-line change to F-014's link builder and needs no lookup;
  - the nav item `briefings` becomes `built: true` (F-051 catalogue, CR-F030-05).

  The page uses the built shared components: `StatusPill`, `SensitivityBadge`, `AiLabel`, `SimulatedDataMarker`, `Callout`, `ActionBar`, `Card`, `RecordHeader`, `MaskedValue`. The §12.5 components that §12.2 names and nobody has built yet (`DocSectionNav`, `CitationLink`, `AiDraftRow`) are built here as **shared** components in `apps/web/src/shared/theme-components/`, so later features reuse them (plan-context rule 4). `CompareBoxes` and the message-guard `Banner` variant are not built (FR-013, FR-031).
- **Rationale**: P21 (follow the design reference and reuse its components), P3, FE rules (lazy pages).
- **Alternatives**: a modal over the record page (§12.2 is a full page with a side panel).

## R-12 Story 2: briefing from a calendar meeting, now that F-018 has merged

- **Observed**: F-018 merged with:
  - the opt-in record `srih_calendaroptin`, owner-only, `decision` on/off;
  - the calendar gateway `createCalendarGateway(...).forUser(user, requestId)`;
  - calendar reading **shipped switched off** (`CALENDAR_MATCHING_SWITCHED_ON = false`), until the security lead decides DEC-F018-05 and DEC-F018-27.
- **Decision (DEC-F030-06)**: build Story 2 behind **F-018's same switch and opt-in check**, reused through `isMatchingSwitchedOn` (`calendar-matching-switch.ts:12`). It adds no second switch (P3).
  - With the switch off (the shipped default), the BFF reads no calendar for anyone, `GET /api/v1/briefings/meetings` answers `{state: "switched-off", meetings: []}`, and the page shows no meeting and mentions no profile switch. This is Story 2 scenario 7's behaviour, kept because the security lead has not switched reading on.
  - With the simulated test switch on, scenarios 1 to 6 run in the simulated suite.

  Turning the switch on for real is F-018's decision, not this feature's. The meeting list covers the next 14 days (P-01) and leaves out cancelled, private and already-started events (A-10). Only the subject, start time and attendee work emails are read (FR-003, A-05). The event's body is never requested (the gateway's field list). **Proposal**: approving G3 confirms that Story 2 is built behind the switch now. The alternative is to defer Story 2 until DEC-F018-27 (fewer tasks; then FR-002 and FR-003 stay "carried").
- **Rationale**: FR-002 says "carried until F-018 merges"; it has merged. Building behind the switch matches F-018's own handling of calendar matching and needs no further code change later.

## R-13 Issues without F-022

- **Decision**:
  - issues and positions are read through the generic records gateway as the user (their tables and schemas exist; **Observed** 139 issues and 6 positions in `sys-006`). There is no issue page;
  - the Briefings page chooser lists the issues the user may open through a new read `GET /api/v1/briefings/issues?text=` (title contains, 1 to 100 characters, ≤ 50 results, newest first);
  - when F-022 merges it adds **Brief me** to its issue page (FR-001), recorded as a note for F-022 in "Cross-feature dependencies";
  - an issue's Recent interactions say "None recorded" (no issue-to-interaction link; FS-POS-02 is F-022's);
  - "Open source" for issues and positions shows "No page yet" (FR-036).
- **Alternatives**: building an issue page here (F-022's scope).

## R-14 Synthetic data

- **Decision**: a new generator slice in the F-021 and F-026 pattern:
  - `data/synthetic/config/briefing-plan.json`, in `STATIC_CONTENT_FILES`;
  - `briefing-layout.ts`, with number range 9701 to 9899, checked free at the first generator task;
  - `briefing-items.ts`;
  - `briefing-answer-key.ts`, written to `answer-key/briefing-answer-key.json`;
  - assistant seed lines in a new `briefingLines` block of `sys-009`, built from the key (FR-028);
  - calendar events for Story 2 in `sys-021`, through F-017's calendar seed builder.

  New items are appended last, so no earlier item moves. The new pack version is **the next free minor at rebase** (2.31.0 if the base is still 2.30.0; read from `tests/helpers/pack-version.ts`, never hard-coded). Every seed is re-derived by `npm run generate`. The minimums of FR-030 are counted by `tests/integration/briefing-pack.test.ts`, with fault fixtures left out (`isFaultFixture`). The S&E lead test user is the existing Yumi Rowntree (S&E lead, Sensitive in both scopes; **Observed** `generated/seeded-hub-users.json`), so no user is added. The Story 2 cases are generated now (R-12).
- **Rationale**: P10 (answer-key rule), FR-027 to FR-030. Reusing a seeded user avoids an identity-seed change.

## R-15 Timing

- **Decision**: one synchronous generate request.
  - The record reads are bounded per section: ≤ 500 links, ≤ 200 artefacts per kind, ≤ 400 interactions in 24 months, paged with the store's cursor (IA-13). All caps, read and pack, are in one table: `data-model.md` §3 "Caps".
  - **Seal size and the pack caps (DEC-F030-17; FR-018, blocking finding 1 of plan review pass 1).** The seal carries, per line, a 16-character `lineId`, a digest, and the ids of its sources; each uuid is 36 characters; the whole payload is then base64url-encoded, which grows it by 4/3. The first draft wrote a 64-character digest and a 36-character uuid per source inline, repeated in `drawnOn`. A line with two sources then cost about 64 + 16 + 2 × 36 + 70 of keys = about 222 characters, and about 296 after the 4/3 growth, so the 65,536-character limit held about 220 lines, not the "about 2,000" the ADR said. The plan's read caps (≤ 400 interactions, ≤ 200 artefacts per kind, ≤ 500 links) allow far more lines than that, and the contract allowed 2,000 lines a section. Nothing said what generate did past the limit.
  - **Choices (all three of the reviewer's options used together):** (1) the digest is the first 32 hex characters of the SHA-256, which is enough because the payload is HMAC-covered; (2) each record id is written once, in `drawnOn`, and a line points to it by index (a 3-digit number and a comma, 4 characters, instead of 39); (3) the limit is derived from the caps, not the other way round. Caps: **160 lines a pack** (sections 6, 20, 15, 15, 15, 20, 45, 24), **10 citations a line**, **350 records in `drawnOn`**, at most 8 AI lines.
  - **Arithmetic** (full table in data-model §6): lines 160 × 132 = 21,120; source indexes 160 × 10 × 4 = 6,400; `drawnOn` 350 × 39 = 13,650; table names 400; header 4,000: payload **45,570**; × 4/3 = 60,760; + `v1.`, dot and 43-character signature = **60,807**. `Seal.maxLength` = **61,000**.
  - **At the cap**, generate cuts the pack (a fixed order, data-model §3), sets `notShown` on each cut section, adds the notice `pack-shortened` and says so in words. It never returns a seal over 61,000. A body over its limit is refused 413. Body limits from the same arithmetic: generate 4,000; action and review 70,000 (seal 61,000 + escaped edit 4,000 + keys); export **100,000** (seal 61,000 + 8 confirmed texts at about 4,090 each = 93,820). The 600,000 of CR-F030-07 assumed up to 200 AI lines, but CON-11 returns at most 8 lines, so it is replaced.
  - **Counts against the export right**: `drawnOn` holds only cited records, so a count line that counts more than it cites is checked at export from the records the service reads again (data-model §3, last paragraph).
  - The assistant call is bounded by CON-11's 28,000 ms budget, and the page shows "From records" lines at once when the assistant fails.
  - The NFR-PERF-06 quick check (T-SPEED-01) times each briefing subject once at normal mock speed against 120 s.
- **Rationale**: IA-07 allows a synchronous read the user is waiting on, bounded as F-019's ask route is. Nothing must be kept, so a queue would need a store.
- **Alternatives**: accept, queue and notify (a store of pack content; FR-019).

## R-16 Accessibility and screens

- **Decision**:
  - axe through Playwright on the pack page and the Briefings page at 1440 × 900, 1024 × 768 and 390 × 844, in the hub's theme;
  - a keyboard walk-through of Stories 1, 3 and 5;
  - labels read as words ("From records", "AI draft", "AI, confirmed");
  - pictures in the named states of P21: loading, generated with AI lines, records only (each FR-037 cause), all "None recorded", reviewed, preview, export refused, lines dropped, meetings switched off, and meetings listed (test switch);
  - fixed text in one list `briefing-messages.ts` (Year 8 wording reviewed at G5).
- **Rationale**: P13, P21, FR-031, FR-032.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | G2-approved 2026-12-15 | `9d5442aed7e6` |
| `specs/030-one-click-briefing-pack/review/spec-feedback-2.md` | 2026-12-08 | `e1ba84bc9586` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` | merged F-020 | `69f763748a0a` |
| `connectors/assistant/port.ts` (observed only) | merged F-020 | `47bb4051df94` |
| `packages/access-model/role-rights.ts` (observed only) | merged | `d58a826deef9` |
| `packages/access-model/visibility.ts` (observed only) | merged | `a3c664693b83` |
| `services/bff/src/reports/ooxml/docx.ts` (observed only) | merged F-027 | `8447298c5598` |
| `services/bff/src/reports/export-content.ts` (observed only) | merged F-027 | `4af2d990a001` |
| `services/bff/src/reports/export-routes.ts` (observed only) | merged F-027 | `764a501f83ee` |
| `services/bff/src/capture/calendar-matching-switch.ts` (observed only) | merged F-018 | `880c17093a00` |
| `mocks/record-store/ai-suggestion-log-rule.ts` (observed only) | merged F-020 | `55630b77ae19` |
| `data/synthetic/config/pack.json` (observed only) | 2.30.0 | `f6556eb2685b` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |

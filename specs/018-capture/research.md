# Research: Capture (F-018)

**Ready for review (G3).** Phase 0 of `/speckit-plan`. Every unknown in the Technical Context is resolved here as a
decision (Decision / Rationale / Alternatives). Labels: **Observed** (checked in this checkout on 2026-12-08),
**[Confirm]** (a Microsoft interface fact a person checks in the sandbox before the first sandbox run; Microsoft's
documentation is not cited as a source, as F-017 Decision Q8), **Proposal**, **Assumption**. No web source was used.

## R-01 Where the capture rules live

- **Decision**: in the backend-for-frontend, `services/bff/src/capture/` (domain) and `api/capture-*doors.ts` (HTTP),
  over F-006's access decision and CON-08 as the user (ADR-F018-01). Owner-only is one rule in F-006 plus a copy in the
  records mock (RS-21), like F-016's drafts (CR-F016-02 A, RS-20; **Observed** `mocks/record-store/draft-rule.ts`).
- **Rationale**: NFR-MNT-02 keeps custom code to the web app, the backend-for-frontend and connectors; every surface
  then gets the rule, not only capture's doors (P7).
- **Alternatives**: a capture service of its own (a new deployable for one feature: rejected, P3); doors-only checks
  (other surfaces such as search could leak: rejected).

## R-02 New tables or columns for the per-user records

- **Decision**: four new tables (`srih_calendaroptin`, `srih_calendarreadpoint`, `srih_capturerate`,
  `srih_waitingattachment`), three new capture-item columns (`interaction`, `sharedIdentity`, `noteText`), one
  interaction column (`sharedIdentity`) and one relationship (`srih_interaction_document`) (CR-F018-01).
- **Rationale**: the spec names four per-user records with their own life (decisions that are never edited; a discarded read
  point; a counted date that outlives a dismissed item; retry state). Folding them into the capture item would add
  columns FR-019 forbids. **Observed**: no table exists for any of them; `srih_readcursor` is a `security` table for
  F-008's feeds and cannot hold user records.
- **Alternatives**: one "capture user state" table holding opt-in, read point and rates (mixes a decision history
  with mutable state; harder for the pair to read); keeping the opt-in in a setting (settings are not per-user records
  and are not owner-only).

## R-03 How matching reads the calendar with no stored token (Q2)

- **Decision**: `CalendarPort.listEvents` over the window from the later of the current opt-in and the read point up to
  now, in windows of at most 31 days, on a request from the user's signed-in app (`runCalendarMatching`), every
  10 minutes and at sign-in (ADR-F018-02; DEC-F018-02, DEC-F018-03).
- **Rationale**: `listEvents` returns each event's current state (reschedules and cancellations included), needs no
  change point, and fits a span that moves with time. **Observed**: `readChanges` binds a change point to one fixed
  window (`connectors/outlook-calendar/port.ts:149-157`), so a moving "ended since" span would need a new change point
  every time; subscriptions are excluded by FR-009.
- **Alternatives**: `readChanges` with a fixed window per day (more state, same reads); change notifications (forbidden
  in this build, FR-009); the background service reading (forbidden, Q2).

## R-04 The 30 minutes (NFR-PERF-07, FS-CAP-03)

- **Decision**: session tick of 10 minutes (setting `capture.sessionTickMinutes`, 5 to 15). Worst case for a signed-in
  user: the meeting ends just after a tick → offered at the next tick (≤ 10 min) plus one run (budget 60 s in simulated
  mode) → well inside 30 minutes. Browsers slow timers in hidden tabs to about once a minute, which still fits
  (**Assumption**, checked in the sandbox run by a person).
- **Rationale**: the shortest interval that keeps calendar calls low (one list per user per 10 minutes, NFR-PERF-10).
- **Alternatives**: 5 minutes (twice the calls for no requirement); 30 minutes (misses the target).

## R-05 Shared identity for one meeting across attendees (FR-020)

- **Decision**: CON-03 returns Graph `iCalUId` as `sharedIdentity` (CR-F018-03 part A); capture stores
  `SHA-256("calendar-event:" + iCalUId)`. For email, `SHA-256("email:" + stableIdentity)` (CON-02, `internetMessageId`,
  **Observed** `connectors/outlook-mail/port.ts:54`).
- **[Confirm]**: `iCalUId` is the same in every attendee's calendar and differs for each occurrence of a series.
- **Rationale**: the event id differs per mailbox; the hash keeps a domain or address out of the record.
- **Alternatives**: subject plus start time (collides and changes on reschedule); the organiser's event id (not
  readable by attendees).

## R-06 "Exactly one interaction" when two confirm at once (FR-020, Story 4 sc. 5)

- **Decision**: the Already-recorded check and the change set run inside an in-process lock keyed by the shared
  identity (`withIdentityLock`), so in one backend process the second confirm sees the first's interaction
  (ADR-F018-06). A store-level guard for several backend processes is **DEC-F018-08** (architect, before F-011 runs more
  than one backend instance).
- **Rationale**: a store key on the identity alone would refuse the second user's own interaction when they may not open
  the first one (Story 4 sc. 4), and would reveal its existence.
- **Alternatives**: a uniqueness key on (identity, scope, sensitivity) (still wrong when the two choose different levels
  they can both open); a "claim" record (an existence oracle across users).

## R-07 Confirm through F-016's rules without widening F-016's door (FR-016, N1)

- **Decision**: extract F-016's create-and-confirm writes into `confirmedInteractionWrites(input, owner,
  SourceAcceptance, sharedIdentity)`; F-016's door passes `checked-by-f016` as today; capture alone passes
  `own-capture-item` (calendar-event, after checking the reference equals its own new item's) or `note`
  (CR-F018-04 part B; `contracts/capture-ports.md` §3).
- **Rationale**: one definition of the confirm rules and the change set (P3); F-016's public door is unchanged, so a
  calendar reference sent there is still refused (Story 3 sc. 19). **Observed**: `checkSource` returns `not_openable`
  for `calendar-event` (`services/bff/src/interactions/source-view.ts:128-129`).
- **Alternatives**: calling F-016's HTTP door from capture (would need the calendar read F-016 refuses); copying the
  rules into capture (two definitions).

## R-08 Attachments and the document store (FR-021, FR-024, Q5)

- **Decision**: after the confirm change set, try each kept attachment: `MailPort.readAttachment` as the user, then the
  documents gateway `storeDocument` with a `hubDocumentId` made at confirm. A failure leaves a waiting reference
  (references only); retries run on the owner's session tick. An unavailable or throttling service never ends them
  (10 minutes apart, then hourly after the 8th, with one alert); other failures end at the 8th (DEC-F018-06). Eight
  attempts alone would be used up in about 80 minutes of an ordinary outage, against SC-008.
  "Label not applied" is retried by repeating `storeDocument` with the same id, which finds the same file and applies
  the label again; capture never calls the label connector (ADR-F018-04).
- **Observed**: `storeDocument` stores once by the file-name prefix and applies the label on every call
  (`connectors/document-store/document-store-connector.ts:374-393`); it returns `stored_label_not_applied` with the
  failure category. CON-05 needs no change.
- **Alternatives**: a queue holding content (forbidden: P20, Q5, F-007 Q3); a background retry (no user token, Q2).

## R-17 Fitting the item's two 4,000-character columns and the 60-write change set

- **Decision**: no wider column on the item and no higher store limit (plan feedback 1, B2 and B3): up to 25 people and
  20 attachment entries held on the item, filled while the written JSON stays within 4,000; 27 links. **No file is
  dropped** (plan feedback 2, N2): the user chooses from the live attachment list; references that do not fit the
  confirm set are written by follow-up change sets, tracked by one remainder row saved inside the confirm set
  (data-model §2.2, §9.2).
- **Rationale**: full attachment references (up to 512 characters each) cannot fit on the item, but 250 keys of 16
  characters fit 4,000 exactly. **Observed**: CON-02's contract allows at most 250 attachments a message
  (`outlook-mail-graph.openapi.yaml`).
- **Alternatives**: wider columns (a larger schema change); follow-up references with no remainder row (a crash between
  the two writes would lose them); a cap on files with an exception to FR-021 (refused by the coordinator).

## R-18 Where an opt-in row can always be read (G2 R1; plan feedback 1, B1)

- **Decision**: opt-in rows are `hub-wide` and `general`, owner-only, and record the access they were written under
  (data-model §3; DEC-F018-27).
- **Rationale**: with the FR-041 labels, a user who moves scope and back returns to an old "on" row that matches their
  access again, and the "off" written in between is unreadable to them.
- **Alternatives**: FR-041 labels with the access test only (fails that path); no calendar matching, which is the
  interim until the security lead decides (plan feedback 2, N1; data-model §3.1). The switch is a constant, not a
  setting, so that no administrator can turn on what the security lead has not approved.

## R-09 Where "the interaction's documents" are listed

- **Decision**: a new many-to-many relationship `srih_interaction_document` and a read door `listInteractionDocuments`;
  the interaction page gains a "Documents" section (CR-F018-01 part D, CR-F018-04 part C).
- **Observed**: a document is reached today only as the artefact of a link whose person is the record
  (`mocks/record-store/scope-change.ts:132-139`); there is no interaction-to-document relationship.
- **Alternatives**: a lookup column on `srih_document` (a second parent rule beside F-005's); links with a person
  (a document has no person or role here).

## R-10 Note length (FR-025)

- **Decision**: at most 4,000 characters, the length of the interaction's `notes` column (**Observed**
  `interaction.schema.json`); a test checks the pack's 500-word note fits (DEC-F018-04).
- **Rationale**: confirming carries the whole note into `notes` (FR-042); a longer limit would truncate at confirm.
- **Alternatives**: 8,000 characters with a wider `notes` column (a change to F-016's schema for no stated need).

## R-11 Outlook add-in (FR-039)

- **Decision**: an add-in-only XML manifest with `ReadItem`, one "Save to Hub" command on read message and read
  appointment surfaces; a small page in the web build that loads office.js from Microsoft's address and calls the
  backend-for-frontend with the user's hub token (ADR-F018-05). **[Confirm]**: manifest schema version; `ReadItem` is the
  smallest permission that gives the item id; converting the item id to the REST form; that Graph accepts that id for
  `GET /me/messages/{id}` with the immutable-id preference.
- **Rationale**: office.js is part of the Outlook platform (radar: Outlook `adopt`, `baseline`), served by Microsoft
  only; the hub sends it nothing. It is the one script from outside the hub (DEC-F018-13, security lead).
- **Alternatives**: the unified Microsoft 365 app manifest (one file for Teams and Outlook; **[Confirm]** support in
  every Outlook client: not chosen until confirmed); reading mail by category (Q1 option B, rejected at G2).

## R-12 Teams single sign-on (FR-026)

- **Decision**: MSAL nested app authentication from the existing `@azure/msal-browser` 5.30.0 (**Observed**
  `package.json`), no Teams JavaScript library; fall back to F-004's sign-in page when it is not available
  (DEC-F018-14). **[Confirm]** in real Teams desktop and mobile by a person.
- **Rationale**: no new package (P3, P15). F-010 left Teams single sign-on and the package to F-018 (**Observed**
  `specs/010-web-app-shell/plan.md:100`).
- **Alternatives**: the Teams JavaScript client library (radar `trial`, `proposed`: a new dependency, raised only if
  the sandbox shows it is needed).

## R-13 Support alerts from the backend-for-frontend (FR-024, FR-030)

- **Decision**: F-008 `flow.failed` security event with no content; F-008's "Flow failure" rule raises the alert
  (DEC-F018-07). **Observed** the documents gateway does the same for held moves
  (`services/bff/src/documents/documents-gateway.ts:206-235`); F-012's support-alert sink is the background service's
  and takes job runs only (`services/background/src/domain/ports/support-alert-sink.ts`).
- **Alternatives**: calling the background service (a new call path between services for one feature).

## R-14 Automatic replies (FR-005)

- **Decision**: a subject that starts with one of the setting `capture.automaticReplyPrefixes` (default "Automatic
  reply:", "Auto reply:", "Out of office:"; case-insensitive) is marked `automatic_reply` (DEC-F018-10, **Proposal**).
  The answer key's content type 22 items decide the test.
- **Rationale**: `SavedMessage` carries no auto-reply flag (**Observed** `connectors/outlook-mail/port.ts:51-63`);
  adding one is a CON-02 change for a mark the user can still override.
- **Alternatives**: a CON-02 change reading `X-Auto-Response-Suppress` or `Auto-Submitted` headers (more reliable;
  a change request if the pilot shows misses).

## R-15 Pack base and version (FR-034)

- **Decision**: base `2.12.0` (**Observed** `data/synthetic/config/pack.json`), new `2.13.0`; T001 re-reads the base
  and takes the next minor if another feature merged first (DEC-F018-09).

## R-16 Speed checks (NFR-003; WVR-PERF-01)

- **Decision**: quick checks only in this feature: the capture inbox page under the started system, 20 loads, the 95th
  percentile under 3 s; the planted 10-second delay; the 30-minute measure in simulated time by the scenario engine.
  The full speed pass is F-036's (WVR-PERF-01, owner rule of 7 Dec 2026).

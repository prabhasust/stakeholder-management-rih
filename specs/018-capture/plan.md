# Implementation Plan: Capture

**Branch**: `sdd/F-018` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (G2-approved, unchanged at this stage,
SHA-256 `b7c507508356`)

**Input**: Feature specification from `specs/018-capture/spec.md`; G2 approval record
`governance/approvals/018-capture/G2.yaml` (8 Dec 2026, coordinator under DLG-001) with binding condition R1 and two
carried items. Depends on: F-016, F-017 (brief); reuses merged F-003, F-005, F-006, F-007, F-008, F-010, F-013, F-014,
F-043, F-050, F-051 (see "Cross-feature dependencies").

**Labels**: **Source** (baseline or approved artefact, with id), **Decision** (a person's or the coordinator's under
DLG-001, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**,
**Observed** (checked in this checkout on 2026-12-08), **[Confirm]** (a Microsoft interface fact a person checks in the
sandbox before the first sandbox run; no web source used). Every choice is a named decision `DEC-F018-nn` with an owner
and a gate; none undecided is marked satisfied. The spec's `calendar event` source type is spelled `calendar-event` in
code and contracts, as F-016 already spells it (**Observed** `source-reference.ts:9`).

## G2 approval note — amendments recorded here (spec.md is not edited after G2)

1. **Binding condition R1, an amendment to FR-006, FR-007 and FR-041 (DEC-F018-01, Decided by the coordinator at G2;
   designed here):**
   - The **newest** opt-in decision wins. An older "on" record never turns matching back on (data-model §3: rows are
     never edited; a new decision archives the older ones).
   - When a request from a capture user finds **no opt-in record the user can read**, the hub records "off" under the
     user's current access (`recordedBy: no_readable_record`) before answering.
   - **Narrowed by plan feedback 1, B1** (coordinator under DLG-001): each row records the team scopes and levels it was
     written under. An "on" counts only while they are unchanged; otherwise the hub records "off".
   - **Scenario and test TS-14**: the G2 scenario and the three paths of plan review B1. The calendar mock's request log
     shows no calendar read in any of them.

   **Reviewer note (B1, for the approver and the security lead).** The rule as given in the feedback does not by itself
   pass the second path (move to another scope and back): under FR-041's labels the "off" written in the other scope is
   unreadable after the return, and the old "on" matches the access again. The design therefore also labels opt-in rows
   `hub-wide` and `general`, still owner-only (DEC-F018-27). That departs from FR-041 and Story 3 scenario 17 for this
   one table. It is not covered by "needs no new approval", so it is the security lead's decision at this gate.
   **Interim C (plan feedback 2, N1): calendar matching is not switched on** until the security lead records yes. The
   matching code and its tests are built behind a switch (data-model §3.1), so a yes needs no redesign. FR-041 and Story
   3 scenario 17 are **amended for the opt-in table if the security lead says yes**. The coordinator does not decide it.

   **Reviewer note (feedback 2, "hand-saved meetings are unaffected").** The switch is never consulted when a meeting is
   saved by hand (FR-038). But today's connector reads one event only for an opted-in user, and nobody can be opted in
   while matching is not switched on. So hand-saved meetings work only if the security lead also approves DEC-F018-05
   (`readChosenEvent`). If DEC-F018-05 is left open, **no meeting can be saved by hand**.
2. **Carried "worth fixing" item 1 (FS-ACC-07, F-007 FR-035)**: a file already stored with "label not applied" whose
   waiting reference becomes unreadable is a case of the second "none lost" exception and is covered by the same design
   (it is never retried; nobody can be told). UST support is alerted (no content) **at the first "label not applied"
   result**, not only when retries run out (ADR-F018-04 decision 4; DEC-F018-06; TS-33).
3. **Carried item 2, Key Entities wording**: the sentence "The opt-in record, read point, rate record and waiting
   attachment reference below also carry a scope and sensitivity and are read and written by their user only (FR-041)"
   belongs at the end of the "Capture item" bullet. Noted here; `spec.md` is not edited after G2; the next spec edit
   moves it (OI-F018-01).
4. **Open items carried, unchanged**: OI-05 (Q2 option B), OI-06 (IT-06 change request), OI-08 (capture-rate figures
   for S&E leads), CR-F016-06 / OI-11 ("View source" for meetings), OI-09 (one-event read without opt-in: DEC-F018-05,
   security lead, at G3).

## Summary

**Source**: FR-001 to FR-045, NFR-001 to NFR-003, SC-001 to SC-013; Q1 to Q5, N1 to N3, R1.

1. **Save from Outlook** (Q1): an Outlook add-in (built only if DEC-F018-13 is approved) sends one chosen item's
   reference to `saveToCaptureInbox`; the backend reads that one item as the user (CON-02, CON-03) and creates one
   capture item with references and people only.
2. **Calendar matching** (ADR-F018-02; **built but not switched on** until DEC-F018-27 has a recorded yes): opt-in on the profile page (R1; an "on" lapses when access changes); the web app's session
   tick (sign-in, then every 10 minutes) calls `runCalendarMatching`, which lists the user's own ended meetings since a
   read point with that request's token. No background read, no subscription, no stored token (Q2).
3. **Capture inbox and review** (§12.3 without AI, Q4): own items only; people matched at open over people the user may
   open; "Already recorded" by a hashed shared identity (ADR-F018-06).
4. **Confirm** through F-016's write path with a capture-only source acceptance, in one change set with the item, the
   rate record and the waiting attachment references; references that do not fit follow in further change sets, so no
   kept file is dropped (ADR-F018-03; data-model §9.2).
5. **Attachments** stored through CON-05 after confirm, re-read from the mailbox; references only while waiting;
   retried on the session tick (ADR-F018-04).
6. **Pasted notes** in a column-secured `noteText` (FR-042); **capture rate** for the user only (FR-027).
7. **Owner-only records** in F-006 and the records mock (RS-21; ADR-F018-01).
8. **Packages**: the Outlook add-in and the Teams app package, sign-in through the existing MSAL library; built, never
   deployed (ADR-F018-05).
9. **Pack 2.13.0** with every FR-035 case and the capture answer key.

Seven change requests on merged features (`architecture/change-requests.md`), all additive or narrowing.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict (**Observed** `package.json`) |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`, `@azure/msal-browser` `5.30.0`, `@azure/msal-react` `5.8.3` (all existing) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose` `6.2.19`, `ajv` `8.17.1`, `ajv-formats` `3.0.1`, `yaml` `2.8.0`; `node:crypto` for SHA-256 |
| Primary dependencies | **None new.** Reused: CON-02 `MailPort` 1.0.0, CON-03 `CalendarPort` (1.1.0 after CR-F018-03), CON-05 through F-007's documents gateway, CON-08, F-006 access model, F-008 audit and security events, F-013 door conventions and blocks, F-014 write conventions and people search, F-016 write path, confirm rules and timeline place, F-043 scenario engine and probe, F-050/F-051 components, registries and tokens |
| Outlook add-in runtime | office.js loaded by the add-in page from Microsoft's address at run time (not an npm package; DEC-F018-13) |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright (as pinned by F-010/F-013 configs), openapi-typescript `7.13.0`, tsx `4.20.6`, jsdom `31.0.1` |
| Storage | Dataverse (records mock in simulated mode): capture items and four new owner-only tables (data-model). SharePoint (documents mock) for stored attachments. No queue, cache or copy of mail, calendar or attachment content (P20). In-process locks only (no state across restarts) |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility and pictures; scenario engine for IT-07 to IT-10, IT-114, IT-122 |
| Target platform | Developer workstation and CI runner, loopback, no tenant, no internet (simulated). Sandbox by a person (UST simulation tenant). Hosting is F-011 |
| Project type | Backend doors and domain modules, web screens, two client packages (Outlook add-in, Teams app), connector and mock change, access-model change, generator extension |
| Performance goals | capture inbox page ≤ 3 s at the 95th percentile (NFR-PERF-02, quick check only, WVR-PERF-01); item within 30 minutes of a meeting's end for a signed-in user (NFR-PERF-07, simulated time) |
| Constraints | Simulated only; live refused; delegated user token on every Outlook, SharePoint and Dataverse call; no service identity towards Outlook; no secret, key or application permission in any package; no direct call from browser to a Microsoft service except office.js loading; Australia only; WCAG 2.1 AA |
| Scale and scope | 16 backend operations; 2 screens and 1 dialog plus 6 places in other screens; 2 packages; 4 new tables; 36 pack cases; 43 seeded hub users (**Observed** `seeded-hub-users.json` `accountCounts.seeded`) |

No `NEEDS CLARIFICATION` remains: research R-01 to R-16 resolve every unknown; the Microsoft interface facts are
**[Confirm]** items for the sandbox (DEC-F018-19).

**Base pack version (FR-034)**: **Observed** `2.12.0` in `data/synthetic/config/pack.json` at the base (`main` at
`ef4f7804` plus the F-016 merge `9a1d42d8` on this branch). F-018 takes **2.13.0** (DEC-F018-09).

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` (full-suite evidence with `npx vitest run --maxWorkers=3` on a loaded machine) |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (run by a person or CI; `not run` with the reason otherwise) |
| Contract check (first task, TS-01) | `npx vitest run tests/contract/capture-bff-contract.test.ts tests/contract/capture-answer-key-schema.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Access probe | `npm run probe` |
| Scenarios | `npx vitest run tests/integration/capture-scenarios.test.ts` (plays the six files against the started system, CR-F018-06) |
| Browser suites | `npm run test:e2e` |
| Pictures (P21) | `npm run test:e2e:shots-capture` (**new**: `CAPTURE_SHOTS=1 playwright test --config tests/e2e/playwright.config.ts capture-screenshots.spec.ts && CAPTURE_SHOTS=shipped playwright test --config tests/e2e/playwright.config.ts capture-screenshots.spec.ts`) |
| Quick speed check | `npm run test:perf:capture` (**new**: `playwright test --config tests/performance/playwright.capture.config.ts`) |
| Bundle budget | `npx vitest run tests/performance/bundle-size.test.ts` (run explicitly: the first load is near F-010's budget) |
| Packages | `npm run package:outlook-add-in` (**new**: `tsx scripts/outlook-add-in/package-add-in.ts`), `npm run package:teams-app` (**new**: `tsx scripts/teams-app/package-teams-app.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/018-capture/contracts/capture-bff.openapi.yaml -o apps/web/src/features/capture/capture-types.ts` |
| Residency and Graph scopes | `python3 governance/scripts/check_residency.py`; `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check — by principle and gate control

Every principle of `.specify/memory/constitution.md` 1.5.0, mapped to its control in
`governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where the evidence is. "Open" means a named
decision closes it; it is not marked passed.

| Principle | Control(s) | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan); GTE-SPEC-02 at G4 | Every FR, NFR and SC maps to a component and a named test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan); confirmed at G5 | One module per job (`capture-ports.md` §2), spec words for states and marks, one spelling across documents | Project structure; data-model §1 |
| P3 Simplest approved solution | No catalogue control (E06) | Pass (plan) | **Reused**: F-016 write path (extracted, not copied), confirm rules, timeline place; F-013/F-014 conventions; F-006 decisions and logged reads; F-008 events; F-007 gateway; F-017 ports; F-043 engine; F-051 registries. **First definitions** named for later features: `services/bff/src/capture/`, `SharedIdentity`, RS-21 owner-only rule, `srih_interaction_document`, `capture-session-tick.ts`. No new package, service or background job | "Simplicity check"; `change-requests.md` |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Browser and add-in → backend-for-frontend only; backend → CON-02, CON-03, CON-05, CON-08 as the user; office.js is loaded, not called with hub data | "Integration decisions"; architecture §16 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (coordinator run; first task) | `capture-bff.openapi.yaml`, `capture-ports.md`, `capture-screens-ui.md`, `capture-answer-key.schema.json` written before code. The answer-key schema passed `jq empty` (**Observed**). **The OpenAPI file has not been machine-parsed**: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` was refused permission in the feedback run; the coordinator runs it (plan feedback 1). **TS-01 is the first task**: it parses the contract, resolves every cross-file `$ref` and fixes any finding before other work | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan); **Conditions** OI-01, OI-02, DEC-F018-13, DEC-F018-27 | Every read and write as the signed-in user; **no service identity is used towards Outlook, SharePoint or capture records** (only F-006's access log and F-008's events use theirs, unchanged); no secret in either package; no new Graph scope | `threat-model.md`; TS-05, TS-10, TS-25, TS-34 |
| P7 One access rule on every surface | GTE-RF-01 | **Open** OI-10, DEC-F018-27 (simulated evidence is early warning only) | Owner-only rule in F-006 + RS-21; capture surfaces in the ring-fencing pack, probe and canary sweep with an access plant; people matched only over people the user may open; access log on restricted or ring-fenced capture reads, fail closed | `ring-fencing-residency.md`; TS-03, TS-07, TS-25, TS-29 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass for G3 evidence; compliance owner decides | Only chosen items and opted-in calendars; own figures only; no body or content kept; no AI runs (Q4); pack text under WVR-002 | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local); **Condition** SYS-002/SYS-021 residency not recorded (F-017 OI-03, REG-002) | Every component's location recorded; office.js is static code that receives no hub data | "Processing location" |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Pass (plan); GTE-TEST-01 parity job `not_built` | Every test fails first; pack by script; every door and screen through `startSystem()`; read doors probed | `test-strategy.md`; TS-02, TS-03, TS-42 |
| P11 Resilience and clear failure | No catalogue control | Pass (plan) | Change sets all or nothing; plain messages; failed confirm keeps edits; attachments stored once; two named "none lost" exceptions | "Performance and reliability"; TS-33, TS-37 |
| P12 Performance within budget | GTE-PERF-01 | **Condition** (WVR-PERF-01) | Quick checks only; full pass F-036 | `nfr-verification-plan.md`; TS-45 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; keyboard; word and icon on every status | `capture-screens-ui.md` §5; TS-40 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with reasons; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass; **Condition** DEC-F018-13 (office.js), DEC-F018-14 (no Teams library unless the sandbox needs it) | Outlook, Teams, Graph `adopt`; no new package | ADR-F018-05 |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Tick interval, automatic-reply prefixes, hub address, package ids are settings or profile values | data-model; ADR-F018-05 |
| P17 Architecture artefacts current | No catalogue control (E02) | Pass | `docs/architecture/architecture.md` §16: context and container deltas, trust boundaries, flows, eight sequences with failure paths | architecture §16 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass for simulated scope | No new backend; CON-03 and the calendar mock change together (CR-F018-03); CON-08 and the records mock together (CR-F018-01); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | Nothing is sent outside; support alerts stay inside (D20, BRU-12) | "Integration decisions" |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Capture records in Dataverse; attachments in SharePoint; references only while waiting | data-model §6 |
| P21 A screen is built when it is seen | No catalogue control (review-only at E06/G5) | Pass (plan): screens, viewports, themes and states listed | 18 states at 1440×900 and 390×844 (light), three in dark and contrast; comparison with §12.3 before G5 | `capture-screens-ui.md` §4; TS-41 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used),
**GTE-AGT-02** (no human-owned file edited; the agent-context update step is skipped as `AGENTS.md` requires).

**Post-design re-check**: no breach, no waiver needed (no F13). Open and not marked passed: P5 (parse), P7 (OI-10,
DEC-F018-27), conditions on P6, P9, P12, P15; decisions DEC-F018-05, -08, -13, -14, -19, -27 and the change-request
decisions DEC-F018-20 to -25 ("Decisions and waivers").

## Cross-feature dependencies

The brief says "Depends on: F-016, F-017". Both are merged into this branch's base (**Observed** `git log`: F-017
`4627f1e5` on `main`; F-016 `9a1d42d8` on this branch).

| Feature | Consumed | Missing or different, and how it is handled |
|---|---|---|
| **F-016** Interaction history | `confirm-rules.ts` (FR-021 rules and words); the create/confirm change-set writes; `checkSource` for email; `interaction.types` setting; `InteractionFields`, `LinkInput`, `TypeCode` schemas; F-016's form pieces (people grid, topics); `registerTimelineQuickAction` ("Save an email" place); the interaction page; `DEC-F016-CR09` (confirm refused outside simulated mode) | No way to keep a calendar-event source from a capture item; no `note` source type; no documents on the interaction page; body limit per route: **CR-F018-04** A to D. "View source" for meetings stays unavailable (DEC-F016-09, CR-F016-06; OI-11) |
| **F-017** Outlook mail and calendar | `MailPort.readSavedMessage`, `readAttachment` (with `stableIdentity`, attachment kinds, ceiling); `CalendarPort.listEvents`, `readEvent` with the caller's opt-in state; the mail and calendar gateways (`services/bff/src/outlook/`); both mocks, their fault modes and request logs; `calendarOptIn` marks in `seeded-hub-users.json` (read as the seeded opt-in rows) | No shared meeting identity; no one-event read without opt-in: **CR-F018-03** A (architect) and B (security lead, DEC-F018-05). F-017 expected F-018 to add the notification receiving route and subscription records; **not built** (Q2 excludes subscriptions) |
| F-005 Record store | CON-08 (`createRecord`, `listRecords`, `updateRecord`, `archiveRecord`, `applyChangeSet`, `associate`, `listRelated`), records mock, canonical schemas | New columns, tables, relationship and RS-21: **CR-F018-01** |
| F-006 Access model | `decideAction`, `grantHeld`, `canSee`, `hiddenFields`, column profile, `logged-read` (access log, fail closed), `Problem`, surfaces registry | Owner-only rule, capture right: **CR-F018-02** |
| F-007 Document store | documents gateway `storeDocument` (once by `hubDocumentId`; label applied on every call) | None (no change; research R-08) |
| F-008 Audit and security events | audit entries; `record.change` and `flow.failed` events; "Flow failure" alert rule | None |
| F-010 Shell / F-051 Home | navigation item `capture-inbox` (`built: false`), `registerFeaturePage`, `registerHeaderControl`, bottom bar reserved `capture` place, `registerHomeCard`, Teams host values (R-09) | **CR-F018-05** |
| F-013 Record screens | door conventions, cursor, `MaskedValue`, `EmptyState`, `ErrorState`, `formatDate`, `startSystem`, served contracts, door inventory | None |
| F-014 Register | `searchStakeholders`, `once()`, `IfMatch`, `WriteResult`, `HubUserRef`, name on the day, the add-person form | None |
| F-043 Scenario engine | `user.action` steps, intake registry, `DoorRegistry`, `tick` | New user actions and scenario files: **CR-F018-06** |
| F-003 Pack | generator, seeds, answer-key pattern, screening, safety checks | **CR-F018-07** (pack 2.13.0) |

**Not a dependency in `features.yml` but used**: F-007 (OI-03 in the spec; the roadmap is human-owned).

**Handed to later features**: F-020 (AI suggestions on the same review screen; AI Suggestion log), F-031 (capture-rate
dashboard after the D12 assessment, OI-08), F-032 (daily summary FS-NOT-06), F-036 (full speed pass, NFR-UX-08), F-011
(store-level one-interaction guard for several backend instances, DEC-F018-08).

**New shared modules named for later features**: `services/bff/src/capture/` (capture domain), `SharedIdentity`
(`already-recorded.ts`), the RS-21 owner-only rule (`x-owner-column`), `apps/web/src/features/capture/` (inbox,
review, `capture-session-tick.ts`), `data/synthetic/capture-items.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/018-capture/
├── spec.md                         # G2-approved, unchanged
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── capture-bff.openapi.yaml    # 16 doors
│   ├── capture-ports.md            # CalendarPort 1.1.0, capture modules, F-016 write path, packages, session tick
│   ├── capture-screens-ui.md       # places, states, words, pictures
│   └── capture-answer-key.schema.json
├── architecture/
│   ├── ADR-F018-01 … ADR-F018-06
│   └── change-requests.md          # CR-F018-01 … CR-F018-07
├── threat-model.md                 # D04
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── connector-impact.md             # D11 (CON-02, CON-03, CON-05, CON-08)
├── privacy-assessment.md           # D12
├── cost-model.md                   # D13
├── ring-fencing-residency.md       # D14
└── checklists/ requirements.md, spec-changes.md, open-items.md
```

### Source code (repository root)

```text
services/bff/src/
├── server.ts                          # mount capture routes; per-route body limits (CR-F018-04 D)
├── api/capture-doors.ts               # reads: list, count, review, source, opt-in, attachment status, rate, documents
├── api/capture-write-doors.ts         # writes: save, notes, confirm, dismiss, opt-in change, matching run, retries
├── capture/                           # capture-access, capture-records, source-people, people-matching, review-marks,
│                                      # save-to-inbox, notes-to-inbox, already-recorded, confirm-capture,
│                                      # dismiss-capture, calendar-matching, waiting-attachments, capture-rate,
│                                      # capture-logging, fit-to-column, capture-locks, confirm-writes,
│                                      # calendar-matching-switch   (contracts/capture-ports.md §2)
└── interactions/confirmed-write.ts    # extracted from interaction-write-doors.ts (CR-F018-04 B)
packages/canonical-model/schemas/      # capture-item, interaction (+ columns); calendar-opt-in, calendar-read-point,
                                       # capture-rate, waiting-attachment (new)  (CR-F018-01)
packages/access-model/visibility.ts    # owner-only rule; capture right (CR-F018-02)
connectors/record-store/               # TableName and relationship additions (CR-F018-01)
connectors/outlook-calendar/           # sharedIdentity; readChosenEvent if approved (CR-F018-03)
mocks/record-store/capture-owner-rule.ts   # RS-21 (new)
mocks/outlook-calendar/                # iCalUId in seed and replies; readChosenEvent path if approved
mocks/scenario-engine/user-actions.ts  # save-to-hub, capture-session-tick (CR-F018-06)
mocks/ring-fence-probe/door-registry.ts   # capture door ids
apps/web/src/features/capture/
├── CaptureInboxPage.tsx  CaptureItemList.tsx  CaptureReview.tsx  SourceCard.tsx  ReviewForm.tsx  ActionBar.tsx
├── AddNotesDialog.tsx  ProfilePage.tsx  CalendarMatchingCard.tsx  CaptureRateCard.tsx
├── AttachmentStatusSection.tsx  capture-client.ts  capture-messages.ts  capture-registrations.tsx
├── capture-session-tick.ts  capture-types.ts (generated)
apps/web/src/features/sign-in/nested-app-sign-in.ts   # Teams and add-in sign-in (CR-F018-05)
apps/outlook-add-in/  manifest.template.xml  save.html  src/save.ts
apps/teams-app/       manifest.template.json
scripts/outlook-add-in/package-add-in.ts   scripts/teams-app/package-teams-app.ts   scripts/teams-app/make-icons.ts
data/synthetic/ capture-items.ts  capture-answer-key.ts  config/capture-plan.json  answer-key/capture-answer-key.json
tests/scenarios/capture/  it-07-meeting-ends.yaml  it-08-private-events.yaml  it-09-two-attendees.yaml
                          it-10-dismiss.yaml  it-114-signed-out-gap.yaml  it-122-documents-down.yaml
tests/ contract/capture-*.test.ts  unit/capture-*.test.ts  system/capture-*.test.ts  security/capture-*.test.ts
       integration/capture-*.test.ts  e2e/capture-*.spec.ts  e2e/capture-screenshots.spec.ts
       performance/playwright.capture.config.ts
tests/security/ring-fencing-surfaces.ts   # builtBy "F-018" surfaces
```

**Structure decision**: BE-03 layering: `api/` (HTTP, contract checks) → `capture/` (domain, no vendor names) →
F-006 access → CON-08; the source and attachment paths → F-017 gateways and F-007's documents gateway → CON-02, CON-03,
CON-05. The web feature folder registers its page, header control, Home card, timeline place and bottom-bar place
through the shell's registries. Product code never imports `mocks/` (dependency-cruiser rule).

## Requirement-to-design map

Test ids are defined in `test-strategy.md`.

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `saveToCaptureInbox`; `save-to-inbox.ts`; add-in (ADR-F018-05) | TS-04, TS-34 |
| FR-002 | identity from the token only; `ItemReference` pattern; CON-02 `/me`; one `not_found` | TS-05 |
| FR-003 | dedupe over readable items; `SaveResult.outcome`; throttle path | TS-04, TS-06, TS-17 |
| FR-004 | `source-people.ts`, `people-matching.ts` (visible people, name on the day) | TS-07 |
| FR-005 | `review-marks.ts` (DEC-F018-10) | TS-08 |
| FR-006 | `getCalendarMatching`, `setCalendarMatching`; opt-in rows; R1 and the access test (DEC-F018-01, -27); notice text; the switch (**not delivered until DEC-F018-27 yes**, as FR-008, FR-009, FR-012) | TS-11, TS-14, TS-48 |
| FR-007 | `calendar-matching.ts` (decision before each call and create; read point discarded; matched source not read while off) | TS-13, TS-14 |
| FR-008 | selection rules (ADR-F018-02 decision 4); cancellation re-check | TS-15 |
| FR-009 | session tick (DEC-F018-02), `getCaptureSettings`; windows ≤ 31 days; read point; no subscription | TS-12, TS-16, TS-47 |
| FR-010 | CON-03 privacy skip (unchanged) on every route | TS-15, TS-09 |
| FR-011 | `sourcePeopleOfEvent`; no body stored | TS-07, TS-24 |
| FR-012 | dedupe per event; per-user run lock; per-user source lock shared with save | TS-17 |
| FR-013 | `listCaptureItems`, `getCaptureCount`; header control; Home card; timeline place | TS-18 |
| FR-014 | `CaptureReview.tsx` (§12.3 without AI) | TS-19, TS-41 |
| FR-015 | `ReviewForm.tsx`; `scopeChoices`/`sensitivityChoices`; masked opinion fields | TS-20 |
| FR-016 | `confirm-capture.ts`; `confirmedInteractionWrites` (CR-F018-04 B) | TS-21 |
| FR-017 | `dismiss-capture.ts` | TS-22 |
| FR-018 | nothing written before confirm; RS-21 hides items from every other surface | TS-23 |
| FR-019 | data-model §2; `fit-to-column.ts`; CR-F018-01 A | TS-24 |
| FR-020 | `already-recorded.ts` (ADR-F018-06) | TS-30 |
| FR-021 | `confirm-writes.ts`, `waiting-attachments.ts`; documents gateway; `srih_interaction_document` | TS-31, TS-33, TS-49 |
| FR-022 | `ProposedAttachment.notSavedReason` | TS-32 |
| FR-023 | target = interaction's scope and level; restricted chosen by the user | TS-31 |
| FR-024 | waiting references; session retries; alerts (DEC-F018-06, -07) | TS-33 |
| FR-025 | `addNotesToCaptureInbox`; 4,000 limit (DEC-F018-04) | TS-27 |
| FR-026 | Teams package; nested app sign-in; bottom bar; quick log | TS-34, TS-35 |
| FR-027 | `capture-rate.ts`; `getMyCaptureRate` | TS-36 |
| FR-028 | ring-fencing pack, probe, canary sweep, access plant | TS-03 |
| FR-029 | no AI dependency anywhere in capture | TS-38 |
| FR-030 | fault paths per dependency ("Performance and reliability") | TS-37 |
| FR-031 | `capture-messages.ts`; F-013 date format | TS-40 |
| FR-032 | pictures and comparison | TS-41 |
| FR-033 | contracts; mocks with access copies; served by the start command; probe; content as data | TS-01, TS-02, TS-03, TS-37, TS-39, TS-46 |
| FR-034 | pack 2.13.0; seeds re-derived (DEC-F018-09) | TS-42 |
| FR-035 | `capture-items.ts`, `capture-plan.json`; count test | TS-42 |
| FR-036 | `capture-answer-key.ts`; schema | TS-42 |
| FR-037 | safety, determinism, reconciliation, screening | TS-42 |
| FR-038 | meeting save (CR-F018-03 B or interim, DEC-F018-05; independent of the matching switch) | TS-09, TS-48 |
| FR-039 | Outlook add-in package | TS-34 |
| FR-040 | `capture-access.ts` (CR-F018-02 B) | TS-10 |
| FR-041 | `captureAccessOf`; owner-only rule; RS-21 | TS-25, TS-14 |
| FR-042 | `noteText` column-secured; logged reads | TS-26 |
| FR-043 | `capture-logging.ts` | TS-28 |
| FR-044 | shared addresses; add-person action by role | TS-07 |
| FR-045 | logged reads, fail closed | TS-29 |
| NFR-001 | offline suite | TS-43 |
| NFR-002 | processing location; residency script | TS-44 |
| NFR-003 | quick speed checks; simulated 30 minutes | TS-45, TS-12 |
| SC-001 | | TS-04, TS-05, TS-06, TS-09, TS-17 |
| SC-002 | | TS-12, TS-47 |
| SC-003 | | TS-15 |
| SC-004 | | TS-13, TS-14, TS-48 |
| SC-005 | | TS-22, TS-23 |
| SC-006 | | TS-21 |
| SC-007 | | TS-30 |
| SC-008 | | TS-31, TS-33, TS-49 |
| SC-009 | | TS-36 |
| SC-010 | | TS-03, TS-25, TS-29 |
| SC-011 | | TS-42 |
| SC-012 | | TS-41 |
| SC-013 | | TS-38 |

## Architecture views

`docs/architecture/architecture.md` §16 "F-018 capture" (updated in this step): context and container diagrams, trust
boundaries (browser, add-in pane in Outlook, Teams tab, backend, Microsoft 365 services, store), data flows and eight
text sequences, each with its failure path: S1 save an email from Outlook; S2 save a meeting; S3 opt in and out (R1);
S4 a matching run from the session tick; S5 open and "Already recorded"; S6 confirm with attachments; S7 waiting
attachment retry; S8 Teams tab sign-in.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); `integration-catalogue.yaml` 2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read one saved message and its attachment list; re-read for source and waiting attachments | SYS-002 | CON-02 | BFF + connector, as the user | "Sensitive or higher"; "hub access rules applied"; "target throttles" | Yes (F-017) | Person, after OI-F017-03 and OI-01 | F-017 `outlook-mail-graph.openapi.yaml`; `capture-ports.md` | S1, S6, S7 |
| List ended meetings; read one event; read a chosen event | SYS-021 | CON-03 (1.1.0) | BFF + connector, as the user | "hub access rules applied" (own calendar, opt-in, privacy skip); "target throttles" | Yes (F-017), changed by CR-F018-03 | Person | F-017 `outlook-calendar-graph.openapi.yaml` (`$select` + `iCalUId`); `capture-ports.md` §1 | S2, S4 |
| Store attachments as documents | SYS-004 | CON-05 (through F-007's documents gateway) | BFF + connector, as the user | "Sensitive or restricted"; "hub access rules applied" | Yes (F-007) | Person | F-007 connector spec | S6, S7 |
| Capture records, interactions, links, documents, people | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied"; "ring-fenced" | Yes (F-005), changed by CR-F018-01 | Person | `capture-bff.openapi.yaml`; F-005 store contract | S1 to S7 |
| Audit, security events, access log | SYS-006 / F-008 tools | CON-08 (F-006), F-008 ports | as F-006 and F-008 | as F-006 and F-008 | Yes | Person | F-006, F-008 | all |
| Teams tab | SYS-003 | none (platform for the tab) | Teams hosts the web app | catalogue `pattern: platform for the tab` | n/a (tab view tested at 390×844 with the identity mock) | Person (real Teams) | `capture-ports.md` §7 | S8 |
| Sign-in (Teams single sign-on, add-in) | SYS-001 | CON-01 (F-004) | MSAL in the browser → hub token | as F-004 | Yes (identity mock) | Person | F-004 | S1, S8 |
| Scenario play (IT-07 to IT-10, IT-114, IT-122) | scenario engine → mocks and backend | — (simulation only) | `user.action` as the named user | not an integration (SIM §3.2) | F-043 + this CR | — | CR-F018-06 | S4 |

### Direct calls (NFR-INT-06)

None for hub data. The browser, the Teams tab and the add-in call only the backend-for-frontend.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| Load office.js (static script, no hub data sent) | Microsoft's Office add-in script host | none | Yes | Yes (no hub data) | Not a Graph call; DEC-F018-13 (security lead) |
| Read the open item's id inside Outlook (`Office.context.mailbox.item`) | Outlook client (in process) | `ReadItem` add-in permission | Yes | Yes (an id only) | Add-in manifest; not a Graph scope (OI-02) |

**Graph scopes**: no new scope. `Mail.Read` and `Calendars.Read` (delegated) stay `proposed` (OI-01) and unnamed in code
(DEC-F017-17).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Capture screens, session tick | radar frontend React + TypeScript | general to restricted (own items), opinion (profile holders) | browser; loopback; hosted F-011 | Yes |
| Capture doors and domain | radar backend runtime; LIC-007 | as above | loopback; UST Azure Australian region when hosted (F-011) | Yes |
| Capture records (5 tables), interactions, documents rows | SYS-006 Dataverse | general, general-personal, sensitive, restricted, opinion | records mock on loopback; Dataverse Australia geography (radar) | Yes |
| Stored attachments | SYS-004 SharePoint | general, sensitive, restricted | documents mock; SharePoint per catalogue | Yes |
| Mail and calendar reads | SYS-002, SYS-021 | in transit only | mocks on loopback; Outlook per catalogue (residency placeholder, F-017 OI-03, REG-002) | To confirm (compliance owner) |
| Outlook add-in page | served by the hub's web build | an item id, the user's hub token | as the web app | Yes |
| office.js | Microsoft's script host | none from the hub (static script) | Microsoft global script host **[Confirm]** | Not applicable: receives no hub data (DEC-F018-13) |
| Teams client (tab host) | SYS-003 | none sent by this feature | client device | Not applicable (no data sent) |
| Pack, answer key | F-003 | synthetic | repository / CI | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic only | outside Australia | Covered by WVR-002; no hub data |

## Access design

**Source**: FR-040, FR-041, FR-042, FR-045; FS-ACC-01 to FS-ACC-05; DC-01, DC-05, DC-08.

- **Who may use capture**: holds `create` on interactions and at least one team scope (CR-F018-02 B); others are
  refused before any read, mailbox or calendar.
- **Owner-only records**: F-006 rule + RS-21; every read with `user eq me`; another user's row = missing (404, one
  body); service identity refused too.
- **Scope and sensitivity at creation**: `captureAccessOf` (combined scope; lowest clearance across scopes); never
  pre-filled onto the interaction.
- **People**: matched by work email over people the user may open now; hidden matches look unknown; shared addresses
  never matched.
- **Already recorded**: interactions read as the user, so an unopenable one is never found (no reveal).
- **Opinion**: `noteText`, notes and stakeholder views only with the column profile; one access-log entry per read
  that returns note text; fail closed.
- **Access log**: one entry per request returning a restricted or ring-fenced capture record (inbox, review, count,
  matching, rate, attachment status), fail closed.
- **Interaction writes**: F-006 `decideAction` on the proposed facts, as F-016.
- **Surfaces** (all in the ring-fencing pack, the probe and the canary sweep): inbox, review, source, count, header,
  Home card, "Already recorded", attachment status, interaction documents, capture rate, opt-in.

Detail: `ring-fencing-residency.md`.

## Threat model summary

`threat-model.md`: elements, STRIDE threats per element and a LINDDUN table per new data flow, each with a control and a
test with pass and fail criteria. The main ones: another user's capture record read through any surface or by the
service identity (RS-21; TS-25); a calendar read without a request from the user's session or after opt-out (TS-12,
TS-13, TS-14); an existence oracle through "Already recorded" or people matching (TS-07, TS-30); another user's
reference saved (TS-05); note text leaking into a list, log or event (TS-26); a forged add-in or Teams package carrying
a secret (TS-34); injection text acted on (TS-39); content kept while an attachment waits (TS-33). Residuals for the
owners: one-process lock (DEC-F018-08), a meeting moved into a span already read (R-03 in the threat model),
office.js from Microsoft's host (DEC-F018-13).

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02 inbox ≤ 3 s (95%) | One list call (own rows, page 25) and one count; no source read on the list | TS-45 (quick check: 20 loads; WVR-PERF-01) |
| NFR-PERF-07 / FR-009 30 minutes | Tick 10 minutes + one run | TS-12 (simulated time) |
| NFR-PERF-10 calls | One `listEvents` page set per opted-in user per tick (≤ 20 pages); ≤ 20 re-reads; ≤ 10 attachment attempts per request (confirm included), hourly per file in a long outage; at most 4 follow-up change sets for the largest email | counted in TS-12, TS-33, TS-49; headroom F-036 |
| NFR-INT-09 start < 5 min | No new part; seeds grow by the FR-035 cases only | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Mail (CON-02) down, slow, throttled, bad data | Inbox, review on stored values, dismiss; meeting and note confirm | Save: "Your email was not saved yet. Try again in a minute." Source: "The original can't be opened right now. Try again later. You can still review and confirm." Email confirm: "The hub could not check the email. Nothing was saved. Try again." |
| Calendar (CON-03) | Everything but matching and meeting source | Nothing during a tick (silent, retried); support alerted after 3 failed runs in a row; meeting save: plain message |
| Documents (CON-05) | Confirm (attachments wait) | "{file}: Not stored yet. It will be stored while you are signed in." (**Proposal**, plan review pass 3) |
| Records (CON-08) | Shell | Confirm: "The hub could not save this. Nothing was saved. Try again." (edits kept); list: F-013's words |
| Access log | Nothing that needs a logged read | F-013's `log_unavailable` words |
| Assistant (AI) | Everything (no AI in capture) | — |
| Identity (Teams single sign-on) | Nothing with data | "We couldn't sign you in through Teams. Sign in to continue." |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only. Run cost in this build: **zero**, because it runs only on
  workstations and CI with synthetic data, adds no licence, no Azure resource, no premium connector and no AI usage;
  the Teams app and the Outlook add-in use the existing Microsoft 365 licences (LIC-001; SIM v1.5 §4.2); hosting is
  F-011's. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build — feature development; run — none new.
- **Cost owner**: the product owner (`cost-owner` in `licence-consumption-register.yaml`).
- **Support and monitoring**: support alerts with no content through F-008 (`flow.failed`); payload-free diagnostics
  per connector call (F-002); backend logs with request ids and no content.
- **Rollback**: revert the F-018 merge commits; then `npm run generate` rebuilds pack `2.12.0` and its seeds. The new
  columns are optional and the new tables are new, so nothing is migrated; F-016's extracted write path returns to its
  door; CON-03 returns to 1.0.0 (no caller uses 1.1.0 outside F-018). No tenant, Azure or SharePoint resource is changed
  in simulated mode. Packages under `dist/` are build output and not deployed. Sandbox items a person made (an installed
  add-in or Teams app, the app-registration change of OI-02) are removed by that person.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the architect, tech lead, security lead and compliance owner
roles until 2027-03-31. DLG-001 does not cover security controls or data handling; those decisions stay open for the
named owner, with the most restrictive interim applied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q5, N1 to N3, B1 to B10 | Spec decisions | Coordinator under DLG-001 | G2 (8 Dec 2026) | **Decided**, applied |
| DEC-F018-01 | R1: newest decision wins; no readable record → record off (amends FR-006, FR-007, FR-041) | Coordinator (G2 condition) | G2 | **Decided**, designed (data-model §3; TS-14) |
| ADR-F018-01 to -06 | As listed in `architecture/` | Architect (security lead for -01 rule, -05 office.js) | G3 | Proposed |
| DEC-F018-02 | Session tick at sign-in and every 10 minutes (setting 5 to 15) | Product owner | G3 | **Proposal** |
| DEC-F018-03 | Matching limits: windows ≤ 31 days, ≤ 20 pages of 100 per run, re-check ≤ 20 items ended in the last 7 days, one run per user at a time, alert after 3 failed runs in a row (counted on the read point) | Architect | G3 | **Proposal** |
| DEC-F018-04 | Note limit 4,000 characters (the interaction `notes` column) | Product owner | G3 | **Proposal** |
| DEC-F018-05 | CR-F018-03 part B `readChosenEvent` (save and review one chosen meeting without opt-in; OI-09). If not approved at G3: the interim, most restrictive — a not-opted-in user's meeting save is refused and a hand-saved meeting's source is read only while opted in. **While matching is also not switched on, no meeting can be saved by hand** (`meeting_save_not_available`; Story 1 sc. 8 to 10 not delivered) | Security lead (with OI-11, privacy and compliance owner) | G3 | **Open** |
| DEC-F018-06 | Waiting attachments, ≤ 10 per request, only on session requests. Unavailable, slow or throttled never ends the retries: 10 minutes apart, alert at the 8th, then hourly. Other failures: the 8th is final. Alert at the first "label not applied" | Architect; product owner | G3 | **Decided** (plan feedback 1 B6; G2 carried item); the hourly rate is a **Proposal** |
| DEC-F018-07 | Support alerts through F-008 `flow.failed` (no content) | Security lead | G3 | **Proposal** |
| DEC-F018-08 | The one-interaction, one-item-per-source (save and matching) and attachment locks are in one process; store-level guards are needed before F-011 runs more than one backend instance | Architect | Before hosting (F-011 plan) | **Open** |
| DEC-F018-09 | Pack 2.12.0 → 2.13.0; T001 re-reads the base, takes the next minor if another feature merged first | Synthetic-data owner (product owner role) | Before implement | **Proposal** |
| DEC-F018-10 | Automatic reply by subject prefixes (setting `capture.automaticReplyPrefixes`) | Product owner | G3 | **Proposal** |
| DEC-F018-11 | Inbox page size 25 (max 50); count shown up to 999, then "999+" | Product owner | G3 | **Proposal** |
| DEC-F018-12 | Scope and sensitivity rule mapping (data-model §8): combined scope `network-and-retail-facing`; lowest clearance across scopes | Security lead | G3 | **Proposal** (the rule is FR-041) |
| DEC-F018-13 | The add-in page loads office.js from Microsoft's script host (the only outside script; CSP on that page only). **Interim, most restrictive: no add-in is built**; FR-039, Story 1 sc. 11 and the Outlook action of FS-CAP-01 are then not met | Security lead | G3 | **Open** |
| DEC-F018-14 | Sign-in in Teams and the add-in by MSAL nested app authentication, no Teams library; if the sandbox shows the Teams library is needed, a new ADR and CR | Architect; security lead | G3; confirmed in the sandbox | **Proposal** |
| DEC-F018-15 | The item holds ≤ 25 people and ≤ 20 attachment entries, cut to fit 4,000 characters a column; ≤ 27 links at confirm. People left out are added by hand (after saving, up to F-016's 40). **No file is capped or lost**: the user chooses from the live list (≤ 250, CON-02's contract), and references that do not fit the 60-write confirm set follow in further sets (data-model §9.2); until written they show as one line with their number | Product owner | G3 | **Decided**: people and links cap and cut (plan feedback 1 B2, B3); every kept file stored, with follow-up change sets (feedback 2 N2). The numbers and the one line are a **Proposal** |
| DEC-F018-16 | Opening an item (`openCaptureItem`) is a POST because it may close the item as "Already recorded" | Architect | G3 | **Proposal** |
| DEC-F018-17 | Capture rate range ≤ 366 days, default the last 90 days, whole per cent | Product owner | G3 | **Proposal** |
| DEC-F018-18 | The form pre-fills `email` or `meeting` (both active in the pack); for pasted notes the user chooses the type; a missing code leaves it empty. No setting or pack-plan change | Coordinator under DLG-001 | G3 | **Decided** (plan feedback 1 W3) |
| DEC-F018-19 | **[Confirm]** facts (research R-05, R-11, R-12): `iCalUId` per attendee and per occurrence; manifest schema; `ReadItem`; item-id conversion; nested app authentication in Teams and Outlook; browsers keep the 10-minute tick in a hidden tab (the Assumption below) | Architect (a person confirms in the sandbox) | Before the first sandbox run | **Open** |
| DEC-F018-20 to -25 | Approve CR-F018-01, -02, -03 part A, -04, -05, -06 | As `change-requests.md` | G3 | **Open** |
| DEC-F018-26 | Whether the outside people named in captured mail and meetings need a collection notice (privacy assessment) | Privacy and compliance owner | Before G7 | **Open** |
| DEC-F018-27 | Yes or no: opt-in rows are `hub-wide` and `general`, owner-only (data-model §3). Needed for B1's second path; amends FR-041 and Story 3 sc. 17 for that table if yes; residual R-08 | Security lead (not the coordinator) | G3 | **Open**; **interim C: calendar matching is not switched on** (data-model §3.1) |
| OI-F018-01 | Move the Key Entities sentence at the next spec edit (G2 carried item) | Product owner | Next spec edit | **Open** |
| OI-01 to OI-11 | Spec open items, unchanged | As spec | As spec | **Open** |
| WVR-001 | Single approver | — | — | In force to 2027-03-31 |
| WVR-002 | Build-time writer for pack text (`capture-plan.json`) | — | — | Applies |
| WVR-PERF-01 | Speed tests at the end-to-end pass | — | — | Applies (quick checks only here) |

No new waiver is requested.

**Assumptions** (most restrictive where a source is silent):
- ASSUMPTION: browsers slow timers in hidden tabs to no less often than once a minute, so the 10-minute tick holds
  (checked by a person in the sandbox).
- ASSUMPTION: the seeded `calendarOptIn` marks become the seeded opt-in rows, with `decidedAt` = T − 30 days.
- ASSUMPTION: an email item's `occurredAt` is the received time; a meeting's is its start.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| 16 capture doors | FR-001 to FR-045 | Reusing generic record doors: no owner-only reads, no source reads (ADR-F018-01) |
| Per-source and attachment locks, `fit-to-column.ts` | FR-003, FR-012, FR-019, FR-024 | No lock (two items); wider columns (a larger schema change) |
| Remainder row and follow-up change sets | FR-021, FR-030 | A file cap (loses files); a higher store limit (a connector and mock change, and the real store's own limit would remain) |
| Matching switch (one constant and a test option) | DEC-F018-27 interim C | Not building matching until the answer (a yes would then need a second plan); a setting (an administrator could turn it on) |
| Four new tables | FR-006, FR-007, FR-024, FR-027, FR-041 | Columns on the capture item (forbidden by FR-019); settings (not owner-only) |
| RS-21 + F-006 owner rule | FR-041 | Doors-only check (other surfaces leak) |
| `SharedIdentity` + lock | FR-020 | Store key (wrong answer and reveal, ADR-F018-06) |
| `confirmedInteractionWrites` extraction | FR-016 | Copying F-016's rules (two definitions) |
| `srih_interaction_document` + `listInteractionDocuments` | FR-021 | Lookup column on documents (second parent rule) |
| Session tick | FR-009 | Background job (no token, Q2) |
| Outlook add-in, Teams package | FR-039, FR-026 | None smaller |
| `capture-items.ts`, answer key | FR-034 to FR-037 | Hand fixtures (forbidden) |
| Two npm scripts for packages, one for pictures, one for speed | FR-039, FR-026, FR-032, NFR-003 | Run by hand (not repeatable) |

Not added: a background job, a subscription, a notification route, a token store, a queue, a cache, a new service, a
new npm package, an AI call. No layer without a requirement remains.

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `governance/approvals/018-capture/G2.yaml` | 2026-12-08 | `ac84a6d6ffd1` |
| `specs/018-capture/reviews/spec-review.md` | Pass 3 | `fc6d76519c30` |
| `specs/018-capture/review/spec-feedback-1.md` | Feedback 1 | `8f9d7296db4d` |
| `specs/018-capture/review/spec-feedback-2.md` | Feedback 2 | `51342f45d872` |
| `specs/018-capture/clarifications-pending.md` | 2026-12-08 | `187ddae71e9a` |
| `specs/018-capture/reviews/plan-review.md` | Pass 2 | `034cd4cd0a7b` |
| `specs/018-capture/review/plan-feedback-1.md` | Feedback 1 | `eaffec4fa441` |
| `specs/018-capture/review/plan-feedback-2.md` | Feedback 2 | `826f90c40d59` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml` | merged F-017 | `d044a18a9da5` |
| `specs/017-outlook-mail-and-calendar/contracts/mail-seed.schema.json` | merged F-017 | `52cbcd2014c2` |
| `mocks/scenario-engine/local-environment.ts` | F-043 | `4187a4640c30` |
| `services/bff/src/server.ts` | as on this branch | `1f8def6fffa5` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `docs/architecture/architecture.md` | before this change | `a973dedd96a9` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | as on this branch | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Draft waiver | `a67fcde47a33` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `design/design-system.md` (§8, §12.3, §13) | Version 2 | `36081df7bf72` |
| `specs/016-interaction-history/plan.md` | merged F-016 | `5e1481453895` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | 1.0.0 | `8b321ef30e59` |
| `specs/017-outlook-mail-and-calendar/plan.md` | merged F-017 | `ef189b1e3dd4` |
| `specs/017-outlook-mail-and-calendar/data-model.md` | merged F-017 | `999def9f1a29` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | MailPort, CalendarPort 1.0.0 | `c43f33d27c64` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` (components: parameters, headers, `Problem`, scopes) | merged F-006 | `a2979f36d41d` |
| `specs/010-web-app-shell/plan.md` | merged F-010 | `5d9c0a90b723` |
| `packages/canonical-model/schemas/capture-item.schema.json` | F-005 | `1be08e8f42bd` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-016 | `e5b9f09e61a3` |
| `packages/canonical-model/schemas/common.schema.json` | F-005 | `6d40fc0d0083` |
| `connectors/outlook-calendar/port.ts` | CalendarPort 1.0.0 | `9f73c7b74493` |
| `connectors/outlook-mail/port.ts` | MailPort 1.0.0 | `ea0574dd86a6` |
| `connectors/document-store/document-store-connector.ts` | F-007 | `a1239fd3e6a1` |
| `services/bff/src/interactions/source-view.ts` | F-016 | `19a2945980b4` |
| `services/bff/src/interactions/source-reference.ts` | F-016 | `74ade9ba0cc2` |
| `services/bff/src/api/interaction-write-doors.ts` | F-016 | `7354efe50404` |
| `mocks/record-store/draft-rule.ts` | F-016 | `096db9c38304` |
| `data/synthetic/config/pack.json` | 2.12.0 | `9babb7cfb30a` |
| `package.json` | Unversioned | `3fd936bd89cd` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd | `623b16a9509b` |

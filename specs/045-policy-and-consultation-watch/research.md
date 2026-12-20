# Research (Phase 0): F-045 Policy and consultation watch

**Status**: Proposal for G3. Each item: Decision, Rationale, Alternatives considered. No `[NEEDS CLARIFICATION]`
remains in the Technical Context; open points are named decisions in `plan.md` "Decisions and waivers". **Observed**
facts were checked in this checkout on 2026-12-18.

## R-01 Where the watch read runs

- **Decision**: one F-012 background job, `policy-watch-read`, on the existing background service
  (`services/background/src/jobs/policy-watch-read.ts`), with one work item per approved item source per run.
- **Rationale**: F-012 already gives a schedule, a one-run lock (`skipped-overlap`), held-aside items with support
  alerts (NFR-AVL-11) and the service-identity check against the Catalogue (`findIdentityProblems`, **Observed**
  `services/background/src/domain/job.ts:105-124`). One work item per source keeps "advance the position only after
  every item is stored" inside one `handleItem` (FR-001).
- **Alternatives**: one work item per feed item (the position could advance while an item is held aside; would need a
  run-end hook F-012 lacks); a BFF timer (no lock, no alert path, no listed identity check); a new service (BE-01: F-012
  fits).

## R-02 Identity of the watch read (OI-F045-SVC)

- **Decision**: a new fixed persona `MOCK-RECORDS-POLICY-WATCH-PERSONA` with its own branded call context
  `createPolicyWatchCallContext()`, records-mock rule RS-W1 (two tables only) and the Catalogue listing text
  "the policy watch read" in SYS-006 `acts_as`. Until the Catalogue owner adds the text, F-012 refuses to register the
  job (fail closed). CON-15 keeps its own listed service persona (`MOCK-FEEDS-SERVICE-PERSONA`, ADR-F037-02).
- **Rationale**: the same pattern as F-014's directory sync and F-021's reminder read (**Observed**
  `connectors/record-store/port.ts:51-100`, `mocks/record-store/server.ts:345-433`); least permission (NFR-SEC-A11);
  the restriction is in the store rule and the port type, not only in job code.
- **Alternatives**: reuse the directory-sync persona (broader, and its listing says "nothing else"); act as a seeded
  user (P6: no user present); a grant list in the job (not enforced at the store).

## R-03 Suggestions per viewer (ADR-F045-02)

- **Decision**: worked out in the BFF on every `getWatchItem` and `listWatchItems`, as the caller, by data-model §3,
  batched per page (one organisation read, one people read, one links-to-issues read, one issues read, one decisions
  read, one links read per page); never stored. Decisions in `srih_watchdecision` with a unique key per pair.
- **Rationale**: spec feedback 1 ruling 1, FR-006, NFR-SEC-A11; the unique key gives "exactly one decision" (US2-11)
  without a lock; batching keeps the store-call budget fixed per page.
- **Alternatives**: precompute by a job (forbidden); per-row reads (25 × 5 store calls per list page); separate accept
  and reject tables (two tables cannot share a unique key, so an accept and a reject could both win).

## R-04 Receipt read with the viewer's access (ADR-F045-03)

- **Decision**: the BFF decides, as the caller, that the caller may open the consultation (F-006 read sequence); only
  then CON-16 reads the receipt **as CON-16's listed service identity** (`MOCK-PORTAL-SERVICE-PERSONA`; Catalogue
  SYS-023 `acts_as: "service"`), sending only the receipt id. The result is stored only when the caller holds the Q4
  right (DEC-F045-04), as that caller.
- **Rationale**: **Observed** the portal mock accepts `getSubmissionReceipt` only from `MOCK-PORTAL-SERVICE-PERSONA`
  (`mocks/sys-023-consultation-portal/routes.ts:79-80`; PP-01; ADR-F037-02); a real portal holds no hub users. The
  user's access governs whether the read happens and what is shown and stored; nothing is read when no user is present
  (spec feedback 2, ruling 1). This is the reading of FR-010 "with that user's own access" that the built connector
  allows; the security lead confirms it (DEC-F045-03).
- **Alternatives**: change F-037 so the portal accepts hub user tokens (a real portal cannot; reverses ADR-F037-02);
  read by the no-user job (forbidden by FR-010).

## R-05 Read-only viewer and the stored status

- **Decision**: a read-only viewer's open reads the receipt and shows the fresh status with `statusStored: false`; only
  a Q4 viewer's open stores it (DEC-F045-04). Spec review point 1.
- **Rationale**: P6 (writes act as the signed-in user; a read-only role has no write right); most restrictive.
- **Alternatives**: store as a service identity (P6 breach); never store (loses "last known status" for failures).

## R-06 First read position

- **Decision**: the first run starts at `startPosition("policy_items", now − 365 days)`. **ASSUMPTION A-P1**: no source
  gives a look-back; one year covers the B4 consultation's opening at T−8 months (SYN 6.2) and the pack's policy items
  (−60 and −20 days, **Observed** `data/synthetic/public-sources-plan.ts`). Proposal for the product owner
  (DEC-F045-15).
- **Alternatives**: from now (misses B4's publication); from the epoch (unbounded first read).

## R-07 Matching the publishing organisation

- **Decision**: exact match of the feed's `organisationName` to `account.name` after trimming, among organisations the
  viewer may open, plus all units below by `parentOrganisation` (DEC-F045-09). Target in the item's scope when its
  `scope` equals the item's `scope`.
- **Rationale**: F-037 items carry only a name (**Observed** `PolicyItem.organisationName`); the pack uses the same
  organisation names in both seeds (SYN section 3); exact match makes no guess. Equal scope is the most restrictive
  reading of "in the item's scope" (Q3) and keeps Retail-facing records out (US2-4, US2-7).
- **Alternatives**: fuzzy matching (guesses; could suggest the wrong body); `earlierName` match (not asked for);
  scope "covers" rules (would let `hub-wide` records in; a person can link them by hand if the product owner wants).

## R-08 Links

- **Decision**: person links reuse `srih_link` with `artefact: "watchitem:<id>"` (CR-F045-01); issue links use a new
  pair table `srih_watchitemissue`; removal archives (DEC-F045-10).
- **Rationale**: P3 reuse of the person-link table, its role side check (`checkPersonLink`) and its `link-stricter`
  scope rule; issue-to-item has no existing table (F-022's `srih_issueinteraction` is interaction-only, **Observed**);
  BRU-10 and FR-008 keep rows.
- **Alternatives**: one generic link table (a second definition of `srih_link`); delete on unlink (loses audit).

## R-09 Settings

- **Decision**: five F-034 setting definitions owned by F-045 (data-model §6); the source list uses `limits.allowed`
  with a CR so F-034 checks list items against it and logs the refusal (CR-F045-05).
- **Rationale**: P3 (F-034 FR-012: "a later feature adds one and the admin area shows it with no change of its own",
  **Observed** `setting-definition.schema.json`); FR-013 needs the refusal logged.
- **Alternatives**: a policy-watch settings door (second settings mechanism); editing F-037's settings file (a file,
  not an administrator action, and it is CON-15's connector list).

## R-10 The engine run and the watch read (DEC-F037-20)

- **Decision**: ADR-F045-04. The `tick` trigger passes the engine run's connector grants in process to the job trigger
  (CR-F045-06 on F-043, CR-F045-08 on F-012); the job's CON-15 credential comes from `FeedsRunSelector`. CON-16 reads in
  the BFF use one credential in the started system (one call per receipt); only in a showcase run do they also try each
  active engine run's SYS-023 grant, counted in their own budget (DEC-F045-24).
- **Rationale**: **Observed** the engine, job triggers, background service and BFF start in one process
  (`scripts/local-system/system-definition.ts:706`, `scripts/hub-job-triggers.ts`); ADR-F037-05 keeps grants in
  process. Interval runs and hand runs keep using the started run.
- **Alternatives**: a new mock-control door that hands out grants (a credential over HTTP; refused); run the showcase
  only by hand (FR-017 needs the engine).

## R-11 Records-mock request log with the caller

- **Decision**: CR-F045-07 adds an optional `persona` to F-002's `MockRequestLog` entries; the records mock fills it
  (RS-W6). Tests of SC-002 read `manager.status(runId).requestLog` for the run of the watch read.
- **Rationale**: **Observed** the entry has no identity field (`mocks/shared/request-log.ts`) and keeps the latest 100
  entries; a watch read on the pack makes far fewer than 100 calls (`nfr-verification-plan.md`).
- **Alternatives**: a second log in the records mock (two logs); infer from writes only (reads are not attributable).

## R-12 Issue page section

- **Decision**: CR-F045-04 on F-022: `IssuePage.tsx` reads `recordPageSlotsOf("srih_issue")` sections after its
  fixed cards; F-045 registers its section. CR-F045-14 (pr feedback 4): both pages draw a new `linkedSections` slot after
  `summarySections`, because one `summarySections` function per table would replace F-025's relationship sections.
- **Rationale**: **Observed** the issue page has no slot read; the slot registry is the shared extension point (P3).
- **Alternatives**: edit the issue page to import F-045 (coupling one feature into another).

## R-13 Watch-list receipt refresh bound

- **Decision**: the cap is on CON-16 calls: at most 10 per list request, whatever the number of rows or receipts
  (DEC-F045-07); a receipt past the cap shows `not_checked` with its stored status and time. The list never stores a
  status (DEC-F045-22).
- **Rationale**: spec review point 2; bounds CON-16 calls per list open to 10 against CON-15/16's limiter of 10 per
  second (DEC-F037-08) and keeps the list within its budget.
- **Alternatives**: every row (unbounded); none on the list (breaks FR-010 "or the watch list row").

## R-14 Technology

- **Decision**: no new package. TypeScript 5.9.3, Node.js 24.18.0, React 19.3.1, Vite 7.3.8, Vitest 4.0.15,
  Playwright 1.65.1, `ajv` 8.17.1, `yaml` 2.8.0 (**Observed** `package.json`).
- **Rationale**: P15; everything needed exists.

## Sources used

See `plan.md` "Sources used".

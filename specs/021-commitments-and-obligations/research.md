# Research — F-021 Commitments and obligations (Phase 0)

**Ready for review.** Each item gives a decision, why it was chosen, and the alternatives considered. Facts read from
files in this session are marked **Observed**. No `NEEDS CLARIFICATION` is left. The ones that need a person are
named decisions (`DEC-F021-…`) in `plan.md` "Decisions and waivers" and `checklists/open-items.md`.

## R-01 Doors: one F-021 contract over F-006 (ADR-F021-01)

- **Decision**: `contracts/commitment-bff.openapi.yaml` has 15 operations in the backend-for-frontend:
  - 5 read: `listCommitments`, `getCommitmentBoard`, `getMyCommitmentsSummary`, `listRemovedCommitments`, `getCommitment`.
  - 10 write: `createCommitment`, `updateCommitment`, `deleteCommitment` (always refused), `changeCommitmentStatus`, `changeCommitmentOwner`, `changeConsultedAndInformed`, `addCommitmentPersonLink`, `endCommitmentPersonLink`, `removeCommitment`, `restoreCommitment`.

  The doors run on F-006's read and change sequences and follow F-013's record-door conventions RDC-01 to RDC-13,
  as F-023 does (**Observed**: `services/bff/src/api/risk-doors.ts`, `risk-door-registry.ts`).
- **Why**: F-013's generic doors are read-only and know nothing about status rules, owner rules, consulted and
  informed, or board columns. F-023's pattern is merged and proven.
- **Alternatives**: extend F-013's generic doors (they would need commitment rules inside, which breaks BE-03 layering);
  one door per board column (more calls, same data).

## R-02 Status values and the board column rule

- **Decision**: the stored `status` is an enum `open` | `in-progress` | `done` | `cancelled` (CR-F021-01 B). The
  board column is worked out:
  - `done` is in Done;
  - otherwise, open and overdue is in Overdue;
  - otherwise, `in-progress` is in In progress;
  - otherwise, `open` is in Open;
  - `cancelled` is on no column.

  This is the F-050 "board column rule" (**Observed**: `specs/050-design-system-and-modern/implementation-notes.md:71`),
  adopted as F-021's definition in `packages/commitment-rules/board-column.ts`. The Overdue column is never a move
  target (P-04 confirmed). An overdue card moved to In progress stays in Overdue with its new pill.
- **Why**: FR-007 and Q3 (confirmed at G2). The status is free text today (**Observed**: `commitment.schema.json`,
  `maxLength 50`, no enum), and 3 seed rows hold the word "overdue" (**Observed**: COM-001, COM-012, COM-014).
- **Alternatives**: keep free text and check it in the backend. Rejected: the mock and the real store would accept
  other words, and P3 wants one list.

## R-03 One shared rules package (ADR-F021-03)

- **Decision**: a new package, `packages/commitment-rules/`, holds the rules. It is pure TypeScript with no I/O:
  - `canberra-date.ts`: the Canberra date of an instant, `Australia/Sydney`.
  - `due-state.ts`: `isOpen`, `dueState`, `pinnedGroup`, `dueThisWeek`.
  - `board-column.ts`.
  - `reminder-schedule.ts`: reads and checks the setting value.
  - `due-reminders.ts`: the reminder answer.

  The backend-for-frontend, the background service, the web app (for its tests only) and later features (F-026,
  F-027, F-030, F-031) import it.
- **Why**: FR-012 says other features "MUST use this rule". P3 wants one definition. The background service cannot
  import BFF code (**Observed**: separate `services/background`).
- **Alternatives**: put the rules in `services/bff/src/commitments/`. Rejected: the background service could not
  reuse them. A copy per service is a second definition.
- **Note**: `services/bff/src/interactions/canberra-day.ts` turns a Canberra day into the instant it starts
  (**Observed**). F-021 needs the other direction, an instant to its Canberra date, which nothing defines today.
  `canberra-date.ts` is that first definition.

## R-04 Reminders are worked out, never stored

- **Decision**: `dueRemindersOn(day, source)` works out the reminders due on one Canberra day from the current
  commitments and the schedule, as `data-model.md` §4 sets out. Nothing is stored. A new field, `dueDateSetOn`, is
  set at create and on each due-date change. A reminder date before it is never due, so a passed date is not made up
  (FR-014; edge cases "saved with a past due date", "created 3 days before").
- **Why**: FR-014 asks "for any date, which reminders are due". The same state gives the same answer, so F-032 can
  repeat a run (NFR-INT-03). Storing reminders would make a second copy of the commitment's state (P20) that a
  due-date change would leave wrong.
- **Alternatives**:
  - A reminder table written on each change: more writes, risk of drift, and every change needs a change set.
  - Use `modifiedOn` as the "since" date: any edit (a title, say) would push reminders out.
  - Read the history for the latest due-date row: one more read per commitment per day.

## R-05 The reminder read for the background service (ADR-F021-04): decided as option A, narrowed (plan gate feedback 1)

**Update (security lead, plan gate feedback 1):** DEC-F021-01 is decided as **option A, narrowed**. The service read is a
two-step read: it returns `title` only where sensitivity is `general`; for every other commitment it reads only `id`,
owner, due date, status and sensitivity (with the scope, state and removal facts that exclude closed or removed ones).
The owner will edit `integration-catalogue.yaml` before G4. The text below is the original proposal; where it lists
`title` for every commitment, the narrowed rule above governs.


- **Fact (Observed)**:
  - The integration catalogue says CON-08 `acts_as` is "signed-in user … one service use with no user present: the
    directory sync … nothing else" (`integration-catalogue.yaml` v2.7.0).
  - The background service's store call says "CON-08 acts as a signed-in user and refuses a service identity"
    (`services/background/src/adapters/dataverse-store-call.ts:10`).
  - Each job declares its identity, and the catalogue checks it (`domain/job.ts:76-108`).
  - Constitution P6: "Work without a user uses a listed, least-privilege service identity … Each use is listed."
- **Decision (Proposal; DEC-F021-01)**: the catalogue owner lists a second CON-08 service use: a **read-only** reminder
  read covering only:
  - the commitment columns `id`, `title`, `dueDate`, `dueDateSetOn`, `status`, `state`, `removal`,
    `responsiblePerson`, `scope` and `sensitivity`;
  - the `informed` relationship;
  - the `commitment.reminders` setting;
  - the access facts of the users named on those commitments.

  With that listing, CR-F021-01 F (mock rule RS-23) and CR-F021-06 (background job `commitment-reminders-check`)
  are built. The job works out the answer each day and records counts only. It sends nothing; F-032 adds delivery.
- **Until it is decided**: the rule package and its contract are built and tested (TS-15, TS-16, TS-17). The service
  read (TS-18) is not built, and FR-016 is **Open**, not satisfied.
- **Alternatives (for the decision)**:
  - B: F-032 owns the read and its listing, and F-021 ships only the rule package and the answer contract.
  - C: work reminders out only for a signed-in user. That cannot run when no user is present, so it does not meet
    FR-016.
- `catalogue` and `governance/` are human-owned, so the agent proposes wording only (`connector-impact.md`).

## R-06 Consulted and informed (ADR-F021-05)

- **Decision**: use the existing relationships `srih_commitment_consulted` and `srih_commitment_informed`, whose
  target is `contacts`, the person table (**Observed**: `mapping.ts:418-419`, `mocks/record-store/operations.ts:21-24`).
  Requests carry hub user ids, as the owner does.
  1. The backend reads, as the user, the internal person whose `hubUser` is that id (`person.schema.json:25`).
  2. It checks that user's own access with F-014's `accessOfNamedUser` and `mayOpen`.
  3. It associates or disassociates the person.

  An id with no internal person row and an id who may not open the commitment get the same refusal,
  `name_not_allowed`, with one body (FR-006). The pickers reuse F-014's `OwnerPicker` (internal people through
  `listStakeholders`; **Observed** `OwnerPicker.tsx:64`).
- **Why**: P3 (the relationships already exist); A-01 ("associations, not fields").
- **Alternatives**: a new user-to-record table (a second definition); setting rows as for F-023's escalation contacts
  (wrong: those are per level, not per record).
- **Reads**: `listRelated` exists for interactions only (**Observed** `port.ts:230`). CR-F021-01 E extends it to the
  two commitment relationships.

## R-07 A visible history in its own table (ADR-F021-02)

- **Decision**: new table `srih_commitmenthistory`, with one row per change of due date, owner or status. A row to
  Done or Cancelled keeps the closure note. Rows are written in the same change set and are create and read only
  (RS-22). The page shows them (FR-023). Changes to consulted, informed and links are in F-006's change log
  (FR-029), not in this table.
- **Why**: the store's change history is class `security` and is not returned by business doors (F-023 R-05,
  **Observed** in its ADR-F023-03). FR-009 needs the earlier closure note to survive a reopen.
- **Alternatives**: keep only the last close on the commitment (loses earlier closes); read F-006's change log
  (wrong class).

## R-08 Removal and restore (ADR-F021-06)

- **Decision**: reuse F-016's `removal` field and its rights pattern on commitments:
  - soft delete: `delete` with condition `soft-delete`, held by S&E Lead;
  - archive: `delete` with condition `archive`, held by Data Steward;
  - restore: by a current holder of the removal kind's right;
  - hard delete: never (`never_deleted`).

  This needs two changes: CR-F021-01 D extends the store's single restore (RS-12) to commitments, and CR-F021-02 A
  makes the removal conditions decide commitments (today they pass for every table except interactions; **Observed**
  `decide-action.ts:120-121`).
- **Why**: FR-011 ("can be restored by the same role"; F-016 FR-035 is the same rule). F-023 had no restore, and
  FR-011 asks for one.
- **Alternatives**: F-023's single archive with no restore (fails FR-011).

## R-09 Cancel reason (A-04)

- **Decision**: the cancel reason is held in `closureNote`. No new column (DEC-F021-08).
- **Why**: Q3 (confirmed at G2); FS 5.2 has no reason column. The history row's `toValue` (`cancelled`) tells a
  reason from a closure note.
- **Alternatives**: a `cancelReason` column (schema change, nothing gained).

## R-10 List: cap, order, filters and keyword

- **Decision**: following F-023 (B3, B4, **Observed** in its plan):
  - At most 1,000 commitments are read as the user, 10 store pages of 100.
  - Order, groups, totals, keyword and column are worked out over the returned rows only.
  - `q` matches every word in the title, ignoring case. No search call is made.
  - `role` reads links as the user, filtered by role and by visible commitment ids, 100 ids a call.
  - Every id named in a filter that the user may not open gives an empty result.
  - `complete: false` when the cap or a link read cut the result short.
  - Default `sort` is due date; `title` is the other option (**Proposal**, DEC-F021-10).
- **Why**: FR-017, FR-018, FR-027. `searchRecords` does not search commitments by title alone, and its counts could
  include hidden rows.
- **Alternatives**: store aggregates (no port operation); count through the service identity (P6 forbids it for user
  counts).

## R-11 Board

- **Decision**: `getCommitmentBoard` returns 4 columns of at most 25 rows each (F-013's page size, **Observed**
  `records-bff.openapi.yaml:184`) and each column's total. "Show all <n> in the table" opens the list with
  `column=<id>`. The board reads with status `all`, but Cancelled commitments land on no column. Moves call
  `changeCommitmentStatus` with `If-Match`. A move to Done opens the close dialog first. No board part exists
  (**Observed**), so F-021 adds `apps/web/src/shared/records/Board.tsx` (with a keyboard "Move to…" menu), named for
  later features.
- **Why**: FR-019 to FR-021; first F-051 spec FR-004 and its Q5 (moved to F-021).

## R-12 The page's fourth header fact

- **Decision**: the first linked external person the viewer may open, by `linkDate` then link id, "and n more";
  "Hidden" when external links exist but none is visible; "None recorded" when there is none (`data-model.md` §7).
  Whether there are hidden links comes from F-016's `hasHiddenLinks` (ADR-F016-09, **Observed** `port.ts:230`), so
  no hidden row is read. No highlights part exists (**Observed**), so F-021 adds
  `apps/web/src/shared/records/WorkRecordHighlights.tsx`, modelled on `RiskHighlights.tsx`.
- **Why**: FR-024, A-05.

## R-13 Home

- **Decision**: one read door, `getMyCommitmentsSummary`, feeds three parts:
  - the "Due soon" card, registered with `registerHomeCard({row: "due-soon"})`; **Observed** registry
    `home-card-registry.ts:46`;
  - the hero part, "2 commitments due this week";
  - the tile, `check-commitments`, which shows once `my-commitments` has a registered page (**Observed**
    `HomeTiles.tsx:14-20`).

  Home has no hero or summary registry (**Observed**: `families-ui.md:84` "No summary line in this build").
  CR-F021-05 adds one to F-051. The card registers when Home draws (as F-023's `useOpenRisksCard`), so the first-load
  budget holds.
- **Card trust facts**: card items need `trust` facts (**Observed** `home-card-registry.ts:21`). A commitment is a hub
  record with no outside source, so the item's trust facts are the hub's own: source "Hub", as at the reply time.
  **Proposal**, DEC-F021-06.

## R-14 Person and organisation pages (CR-F021-03, CR-F021-09)

- **Decision**:
  - F-014's linked commitments list gains `dueState` from the shared rule (**Observed**: it reads
    `title, status, dueDate`, `register-facts.ts:52`) and an "Open commitments only" filter (as F-023's "Open risks
    only", `LinkedRecordsSection.tsx:39-50`).
  - Both pages show a "Commitments" tab from `registerRecordPageSlots(table, {tabs})`. Today they build their tabs by
    hand (**Observed** `PersonRecordPage.tsx:190-195`).
  - The "Next steps" quick link opens the record page's own "Commitments" tab, which lists the open commitments from
    F-014's linked list. Today it points at `/next-steps/for/<id>`, which is never registered (**Observed**
    `QuickLinkRow.tsx:13-32`). No person or organisation filter is added to `listCommitments`. The organisation page
    gains the quick link row.

## R-15 Timeline commitment kind

- **Decision**: `services/bff/src/commitments/commitment-entry-kind.ts` registers kind `commitment` for `person` and
  `organisation`:
  - open and overdue entries go in group `overdue`;
  - other open entries go in `upcoming`;
  - Done entries go in `history` by `closedOn`;
  - Cancelled and removed commitments are not entries.

  `supportedFilters`: `from`, `to`, `role`, `person`, `owner`, `q` (title). `type` and `topic` give no commitment
  entries. The web registers its display with the icon `commitments`, the word "Commitment" and the overdue word.
  "New commitment" is registered with `registerTimelineQuickAction`, and "Add commitment" with
  `registerFollowUpPlace` on both sides (**Observed** `timeline-place.ts:59,86`, `follow-up-places.ts:21`).
- **Effect on F-016's tests**: they register a test-only `commitment` kind (TB-04). F-021's real registration takes
  the same id, so those tests must unregister it first (the function returned by `registerTimelineEntryKind`). TS-38
  lists this.

## R-16 Synthetic pack (FR-032, FR-033, FR-036)

- **Decision**:
  - The pack goes to version **2.15.0**, the next free minor (**Observed**: `pack.json` 2.14.0; F-041 took 2.14.0).
  - New files: `data/synthetic/config/commitment-plan.json` (WVR-002 marker, test user profiles, the 64 cases and the
    20 item-12 cases), `commitment-layout.ts`, `commitment-items.ts`, `commitment-answer-key.ts`, and
    `answer-key/commitment-answer-key.json`. They follow the F-023 pattern and order: key first, then items, with
    generation-log steps (**Observed** `generate-pack.ts:488-499, 784-785`).
  - Seeded users are picked by role set and clearance with F-023's `userFitting` rule. `COM-OWN-RELOWNER` is owned
    by a user holding SRIH Relationship Owner **with** SRIH Engager, because Relationship Owner alone has no
    commitment edit right (**Observed** `role-rights.ts`, `decide-action.ts:102,111`; DEC-F021-07).
  - **Beat C6**: no beat ids exist (**Observed**). The generator picks the storyline C meeting nearest T−42 days. In
    pack 2.14.0 that is INT-142, at T−23 (**Proposal**). It links the three commitments to it and to its people, in
    their roles.
  - **Beat A6**: `COM-SLIPPED` comes from the storyline A interaction nearest T−90 (INT-127 in 2.14.0, **Proposal**).
  - **Status word**: COM-001, COM-012 and COM-014 are regenerated as `open` or `in-progress` with the same past due
    date. The plan's `commitmentStatus` keeps 3 overdue by date. CR-F021-10 changes `types.ts:109` and the reconcile
    rule (`reconcile-local-pack.ts:147`) to read overdue from the due date.
  - **Seeding**: the seed's `commitment.reminders` value becomes the JSON default. Every new item gets
    `dueDateSetOn`, and `closedBy`/`closedOn` where closed. The 34 existing rows gain those fields, worked out
    (`dueDateSetOn` = their make date; `closedOn` = due date for Done).
  - **Routing**: rule R7 also routes general commitments to SYS-017, SYS-016 and SYS-026 (**Observed**
    `seed-routing.json:8`). Their seed counts grow, but no F-021 behaviour uses them. FR-033's `backends` records
    each.
- **Earlier items unchanged** except that status word and the added fields. The tests that read them are listed in
  TS-38.

## R-17 Reminder schedule setting (ADR-F021-07)

- **Decision**: the existing key `commitment.reminders` holds JSON:
  `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}` (`contracts/reminder-schedule.schema.json`). It is changed through
  F-006's existing setting-change door with a validator (CR-F021-02 C); hub administrator only (FR-013). If it is
  unreadable, no reminder is due, and the background check raises a support alert (`SupportAlertSink`, **Observed**
  `domain/ports/support-alert-sink.ts`). Users see nothing.
- **Alternatives**: keep free text and parse words (fragile); a new key (two keys for one setting).

## R-18 Owner rule shared (CR-F021-08)

- **Decision**: F-023's `mayOwnRisk` (view and edit on the facts with the named person as owner; **Observed**
  `risk-owner.ts:6`) moves to `services/bff/src/access/may-own.ts` as `mayOwnRecord`, with no behaviour change, and
  both features call it.
- **Why**: P3 (one definition of the owner rule of F-014 FR-015, F-023 FR-007 and F-021 FR-005).

## R-19 Navigation (CR-F021-04)

- **Decision**: the item `my-commitments` (**Observed** `navigation-catalogue.ts:79`, `built: false`, title "My
  commitments") becomes built. Its title becomes "Commitments", because the list shows every commitment the user may
  open, not only theirs (FR-017). The path `/my-commitments` is unchanged (**Proposal**, DEC-F021-05).

## R-20 Speed (WVR-PERF-01)

- **Decision**: quick checks only:
  - a few loads of the list, board and page at 3 s, and of a search at 5 s;
  - store-call budgets per door;
  - a planted-delay test.

  The 95% measure over many loads goes to the end-to-end pass. The draft waiver `WVR-PERF-01-speed-tests-end-to-end.md` is in
  `governance/decisions/` but marked **Needs input** (**Observed**). The plan treats it as the owner's standing rule
  (DEC-F021-13, as F-023's DEC-F023-13) and does not mark it as recorded. The recorded waiver (owner, expiry,
  compensating control) is pending with the owner.

## Sources used

As `plan.md` "Sources used".

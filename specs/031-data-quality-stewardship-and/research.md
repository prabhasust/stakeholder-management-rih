# Research — F-031 Data quality, stewardship and weekly digest (Phase 0)

**Ready for review.** Each decision gives what was chosen, why, and what else was weighed. Labels: **Source** (an
approved rule with its ID), **Observed** (checked in this checkout on 15 Dec 2026), **Inferred** (reasoned, not run),
**Assumption**, **Proposal**. No `NEEDS CLARIFICATION` is left: every unknown is either decided below or is a named
decision with an owner and a gate (`plan.md` "Decisions and waivers").

## R-01 Where the steward is held (OI-03)

- **Decision (Proposal, ADR-F031-01)**: the steward is the `steward` field on the record itself, for all four stewarded
  types. Person and organisation already have it (**Observed**: `person.schema.json`, `organisation.schema.json`,
  `steward: uuid, general-personal`). Issue and position gain the same field (CR-F031-02 part A). The relationship
  assignment type `steward` (**Observed** in `relationship-assignment.schema.json`) is **not written** by any F-031 door.
- **Rationale**: one home per fact (P3). A field on the row moves the row's `modifiedOn`, so a steward change is a
  **changed** item in the digest exactly as FR-017 says ("an owner or steward change ... on the record itself"). The
  assignment table's `stakeholder` column names only a person or organisation and its scope rule is
  `child-of:<stakeholder>` (**Observed**), so it cannot hold an issue or a position without a second schema change. The
  earlier and new steward are kept by the store's change history (class `security`; NFR-DAT-01), as for the owner.
- **Alternatives**: (a) assignment rows of type `steward` for person and organisation, a field for issue and position:
  two homes for one fact; a steward change would not move the stakeholder's `modifiedOn` (FR-017 would need the
  assignment's dates). (b) assignment rows for all four: needs `stakeholder` widened to four tables and a new scope rule.
  Both rejected.
- **Hand-off**: the unused `steward` value stays in F-005's enum (removing it is a change to F-005 that nothing needs).

## R-02 The three dates the digest reads (OI-09, A-16)

- **Decision (Proposal, ADR-F031-02, CR-F031-02 part B, CR-F031-06)**:
  - **confirmed-on**: new `interaction.confirmedOn` (date-time, class `general`, read-only to users), set by the backend in
    the **same write** that makes an interaction `confirmed`, on every path that does so (**Observed**, three paths:
    `confirmInteractionDoor` in `services/bff/src/api/interaction-write-doors.ts`; `confirmedInteractionWrites` in
    `services/bff/src/interactions/confirmed-write.ts`, used by F-018 capture confirm and by an interaction created
    already confirmed). Never changed afterwards.
  - **last-changed**: the existing common field `modifiedOn` (**Observed**: `common.schema.json`, `general`, read-only).
  - **last-recertified**: new `lastRecertifiedOn` (date-time) on person (`general-personal`, as every person field),
    organisation and position (`general`). Set only by the recertify door, in the same write as the new review date.
- **A-16 confirmed for the mock (Observed)**: `mocks/record-store/store.ts` `change()` sets `modifiedon` on every write
  to a row, and `insert()` on create; a seeded row keeps a planted `modifiedon`, rebased with the pack (line 232). No
  write to another row moves it. **For the real store**: Dataverse sets `modifiedon` on every update of the row (vendor
  behaviour, **Inferred** from the platform's system columns); a person confirms it in sandbox (OI-F031-05).
- **Rationale**: FB2-B6 forbids reading the change history. These are the smallest additions that give each date at the
  record's own class.
- **Alternatives**: `occurredAt` for "new interaction" (rejected by FB1-B5); `modifiedOn` of the interaction as its
  confirmed-on date (moves on any later edit, so wrong); the change history (forbidden, Q8).
- **Existing rows**: a confirmed interaction with no `confirmedOn` (made before this change) is never "new" in a
  digest. The pack is regenerated with the field on every seeded confirmed interaction, so no test meets that case
  except the one it plants (TS-22).

## R-03 Inputs of the no-user notice job and the directory status sync (OI-04, OI-08) — needs a decision at G3

- **Finding (Observed)**: the group-to-role mapping the hub uses at sign-in is the setting row `identity.hubGroupRoles`
  (`packages/access-model/user-access.ts` reads `settings["identity.hubGroupRoles"]`). The backend reads setting rows
  **as the signed-in user, once per request, never cached** (`services/bff/src/access/access-settings-reader.ts`,
  header). The digest defaults are setting rows (`notification.digest.dayAndTime`, **Observed** in F-034's
  `packages/settings-catalogue/definitions/notifications.ts` and the seed). A user's digest choice belongs in Dataverse
  (FS §5.2 lists "Digest Preference" as a table; P20). The directory status sync needs `identity.hubGroupScopes` to know
  a **mover** (F-009 Terms: "membership changes from one scope's group to another's").
- **So**: every way to know who is due a notice, on which day and channel, and who moved, needs a read of setting rows
  and choice rows in the record store **with no user present**. FR-016 says the job "MUST NOT read or write the record
  store with no user present". The spec's OI-04 says "if no way exists without a new service use, the plan stops and
  raises it"; the **G2 approval record** (15 Dec 2026, Q2) says "OI-04 raised as a G3 change request at plan". This plan
  therefore raises **CR-F031-01** and does not stop.
- **Options (CR-F031-01)**:
  - **Option A — copies kept with a user present.** The backend forwards a copy of the four setting values and of each
    user's choice to the background service whenever a person saves one. Meets FR-016's words. Costs: a second copy of
    the group-to-role mapping, which is the exact duplication P3's 1.4.0 amendment forbids; a new store for the copies
    (not Dataverse, so P20 and a new hosted resource with residency and cost); a fresh environment or a lost copy gives
    no notices until a person saves again (fails closed, but silently wrong for weeks); every write path of the
    mapping (F-006 settings door, F-034 repair) must remember to forward. The mover rule cannot be met at all without
    the scope mapping, so FR-009 "mover" would stay unbuilt.
  - **Option B — one narrow listed service read (recommended).** A third listed service use of CON-08, "the no-user
    settings read", read only: the `srih_setting` rows with keys `identity.hubGroupRoles`, `identity.hubGroupScopes`,
    `notification.digest.dayAndTime` and `notification.digest.defaultChannel` (key and value only), and the
    `srih_digestchoice` rows (user, channel, day only). No business record, no write, refused to user tokens, its own
    mock rule (RS-45) and its own call context, exactly as F-021's reminder read (**Observed**: catalogue SYS-006
    `acts_as`, mock rule RS-23). Meets P6 ("work without a user uses a listed, least-privilege service identity ...
    every business record is still read and written as the signed-in user") and FR-016's first rule ("MUST read no
    business record"). Needs: a change to FR-016's sentence "MUST NOT read or write the record store with no user
    present" (the owner's; data handling is not delegated, FB3-7), the catalogue's CON-08 `acts_as` words (human-owned;
    the owner edits), and the Dataverse security role for the identity (a person, before sandbox).
- **Recommendation**: option B. **Status: Open, decided by the owner in the G3 approval record (DEC-F031-01).** The
  plan, data model and contracts are written for option B and name every part that changes under option A
  (`plan.md` "If CR-F031-01 is refused"). No agent edits FR-016.

## R-04 Who is due a notice, and when (FR-016, FR-020, NFR-001)

- **Decision (Proposal, ADR-F031-04)**: the job `weekly-digest-notices` runs in F-012's background service every
  **5 minutes** (`Schedule.everyMinutes: 5`). Each run:
  1. reads the no-user settings (R-03); a missing or unreadable value → no item, one support alert, run ends (A-10);
  2. lists the members of every group in `identity.hubGroupRoles` through CON-01 as the service (read-only, the
     approved `Directory.Read.All`; OI-08), keeps enabled accounts, and keeps the **business-role holders** with
     F-034's `businessRoleHoldersOf` given the setting's mapping (reused, P3; never the environment profile's copy);
  3. for each holder, works out the **digest time** = the latest `{day} {time}` in Canberra time (Australia/Sydney,
     daylight saving by `Intl`) that is not after now, from their own choice's day or the default day, and the
     default time (`notification.digest.dayAndTime.time`, seeded `07:00`);
  4. makes one work item `weekly-digest-notice:<hubUserId>:<digestWeek>` for each holder whose digest time is in the
     current run's reach and who has no notice for that **digest week** (ISO week of the digest date, Canberra). The
     itemRef is F-012's idempotency key (FR-006), so a re-run, a retry or a second run in the week adds nothing.
- **Rationale**: F-012's scheduler is a fixed interval (**Observed**: `scheduler.ts` `dueTimes`), so a weekly anchor
  would drift by an hour at each daylight-saving change and could not follow per-user days. A 5-minute check meets
  "within 5 minutes" (NFR-PERF-08) with any day and with daylight saving. After an outage, F-012 runs the job once at
  start-up (`onStartup`), and only the latest digest week is computed, so a missed user gets exactly one notice (A-08).
- **Alternatives**: one weekly schedule per weekday (seven jobs, still drifting with daylight saving); a cron library
  (a new dependency, F-012 ADR-004 chose none).

## R-05 The notice request (FR-022; what a test observes until F-032)

- **Decision (Proposal)**: a new background port `NoticeRequestOutbox` (`request(notice)`, idempotent on `requestKey`),
  with an in-memory adapter in simulated mode (F-012 DEC-F012-02 keeps durable stores for later) and a read for tests
  and the scenario engine. A `NoticeRequest` holds `requestKey` (= itemRef), `recipient` (the hub user's directory
  object id), `channel` (`teams` | `email`), `digestWeek`, `text` (the fixed words) and `link` (the digest page
  address, the same for every user). Class `general`, with the recipient id `general-personal` as F-012's
  `NotificationIntent`. Every request passes F-012's `RecipientGuard` (hub users only). F-032 drains the outbox and
  sends by CON-02 and CON-04 (OI-02).
- **Alternatives**: F-012's `NotificationSink.deliver` (it is the synthetic test job's send port; using it would make
  the job "send", which is F-032's); writing a row to Dataverse (a record-store write with no user, forbidden).

## R-06 Steward eligibility and the rights F-031 asks of F-006 (FR-002, FR-006, FR-010)

- **Observed** (`packages/access-model/role-rights.ts`): only `se_lead` and `data_steward` hold `edit` on `business`
  with condition `any` (`businessInScope`). F-014's `mayChangePrimaryOwner(user)` asks exactly that.
- **Decision (Proposal)**:
  - **Assign or change a steward**, and **open the Data quality page**: the user holds `edit` on `business` with
    condition `any` (F-014's rule, reused through `owners.ts`), and for an assignment also F-006 `edit` on the record.
  - **Recertify**, and **may be named steward**: a new grant condition `recertify` on `approve`, held by
    `data_steward` only (CR-F031-03, the same pattern as CR-F014-06's `unverified-stakeholder`). The recertify door
    asks `approve` with `recertify` **and** `edit` on the record, as the confirm door does. No F-031 code names a role.
  - **Eligible steward** (FR-002, A-03): the named user's access is worked out from F-009's membership record
    (`groupsOfNamedUser`) and the access settings, as F-014's `accessOfNamedUser`. Order of reasons: **left** (not an
    enabled account with a hub group, or their internal person is `left`) → **no role** (does not hold the `recertify`
    grant) → **cannot open** (`mayOpen` false). First that applies is the reason.
- **Alternatives**: testing the role id `data_steward` (a second rights definition, P3); a new action `recertify`
  (changes F-006's `Action` list, which every feature's code switches over).

## R-07 Stale flag (FR-007, FR-008, A-04 to A-06)

- **Decision**: reuse F-014's `lastContactOf(links, interactions)` (**Observed**: `register/linked-records.ts` keeps only
  links to interactions with `status = confirmed`, read as the user). For an organisation, F-014's organisation card
  rule over its rolled-up people (same file, `api/register-doors.ts` roll-up). Stale reasons, in this order:
  `no-contact` (external only; no last contact, or last contact before today − `stale.days`; the 60th day is within),
  `moved`, `left` (any person). One flag, every reason in words.
- **Rationale**: one last-contact rule (P3), per viewer, so a hidden interaction never changes what a viewer sees (A-05).
- **Setting reuse**: `stale.days` (F-034 definition, seeded 60, **Observed**).

## R-08 Review dates (FR-004, FR-005)

- **Decision**: `review.months.personAndOrganisation` and `review.months.position` (F-034 definitions, seeded 6 and 3,
  **Observed**). Next review date = Canberra date + N calendar months (the last day of the month when the day does not
  exist, **Proposal**). Set when a person, organisation or position is created with none (CR-F031-04 part C on F-014's
  create doors; positions are created by F-022, which reuses the same function, hand-off) and on recertify. Review
  state: `overdue` when the date is before today, `due-today` when it is today, otherwise `not-due` (FR-005).
- **Alternatives**: a store-side default (a Dataverse business rule; not testable in the mock, and the period is a
  setting read as the user).

## R-09 Settings this feature adds (FR-012, FR-014, FR-021; NFR-MNT-01)

- **Reused, no change** (P3, **Observed**): `review.months.personAndOrganisation`, `review.months.position`,
  `stale.days`, `notification.digest.dayAndTime`.
- **Added through F-034's catalogue (CR-F031-07)**: `notification.digest.defaultChannel` (kind `channel`, allowed
  `teams`, `email`, default `teams`); `dataQuality.completeness.person`, `.organisation`, `.issue`, `.position` (kind
  `list`, text items, each item one of the type's allowed field codes, seeded as FR-014). F-034's `list` kind gains an
  optional `allowed` check for text items so a field code that does not exist is refused on save.
- **Rationale**: the admin screen, the "no release" rule, the change log and the fail-closed read already exist in
  F-034's settings doors. A second settings mechanism would breach P3.

## R-10 Where the digest choice is held (FR-021, OI-04)

- **Decision (Proposal, ADR-F031-05, CR-F031-02 part C)**: a new table `srih_digestchoice` (canonical
  `digest-choice.schema.json`): `user` (owner column), `channel` (`teams` | `email`), `day` (weekday), common columns,
  scope `hub-wide`, sensitivity `general`. One row per user, written and read **as that user** through the profile doors.
  F-018's owner-only mock rule RS-21 (`x-owner-column`, **Observed**: `mocks/record-store/capture-owner-rule.ts`) is
  reused by naming the column, so no other user may read or change it. The no-user settings read (R-03 option B) reads
  `user`, `channel`, `day` only.
- **Alternatives**: a column on the internal person (written only by the directory sync, CR-F014-04; a user may not
  write it); a setting row per user (settings are the administrator's, F-006 `configuration`).
- **Hand-off**: F-032 owns notification preferences in general; it may absorb this table by its own ADR.

## R-11 The internal person's status from the directory (FR-009, FR-029, Q9)

- **Observed**: F-014's sync writes six directory fields only and never `personStatus`; a leaver is skipped
  (`internal-people-sync.ts` `hubUsersOf`, comment "F-031 handles leaving"). F-009's pick-up exposes
  `afterSuccessfulPickup(listener)` with no arguments; the run result has `changes: AccessChange[]`.
- **Decision (Proposal, ADR-F031-06, CR-F031-04 part A, CR-F031-05)**: F-009's listener also receives the run's
  previous record, new record and changes (additive). The sync derives one **status event** per account and writes
  `personStatus` only on an event:
  - **left**: the account was a hub user in the previous record and, in the new one, is disabled or in no hub group;
  - **moved**: in this run the account lost every group of one scope and holds a group of another scope (scopes from
    `identity.hubGroupScopes`, R-03 option B). An acting role, a clearance group or an added second scope is not a move;
  - **active**: the account was not a hub user (absent, disabled or no hub group) in the previous record and is one now
    (a join or a rejoin).
  - Otherwise `personStatus` is left out of the write, so Moved stays until the next event (Q9, assumed - pending
    review). The upsert keeps IPS-03's other rules. RS-18 allows `personStatus` and nothing more.
- **Residual (Assumption)**: a mover whose removal and addition land in two different hourly pick-ups is not marked
  Moved (it is seen as a narrowing, then a widening). The pack plants movers as one pick-up change. OI-F031-06.

## R-12 Work out, never store (FR-023; P20)

- **Decision (ADR-F031-03)**: flags, lists, measures, leaver handover items and the digest are worked out on each
  request, as the signed-in user, from records and settings. Nothing derived is stored; the digest is not stored
  (Key Entities). The only writes are a person's (steward, recertify, choice), the directory sync's status, and the
  review-date rule inside those writes.
- **Store-call budget (Proposal)**: Data quality summary ≤ 40 store calls at Local scale; one list page ≤ 40; record
  flags ≤ 8; digest ≤ 30. Year-3 volumes go to F-036 (A-12, WVR-PERF-01).

## R-13 Digest window and sections (FR-017, FR-018, A-15)

- **Decision**: digest time as R-04 (from the user's choice at the moment they open it); **window** = [digest time − 7
  days, digest time], both ends included; **digest date** = Canberra date of the digest time. Overdue = review date
  before the digest date; Next = review date from the digest date to digest date + 7, both included. Records are read
  as they are now (A-08). Display rule (a) recertified, (b) changed, (c) nothing, per FR-017.
- "Their stakeholders": people and organisations where the user is the current primary or secondary owner (F-014
  assignments, read as the user) or the steward. New interactions linked to them: links to those people, and for an
  organisation to its rolled-up people (F-014's roll-up). S&E lead section: interactions with `confirmedOn` in the
  window that the lead may open and that have a link to a stakeholder in the lead's scope, grouped by each link's role
  (the role row's name as held, a retired role included).

## R-14 Pack 2.32.0 (FR-025 to FR-027)

- **Observed**: pack 2.30.0 (`data/synthetic/config/pack.json`), T-relative dates, generator steps per feature.
- **Decision (Proposal, CR-F031-10)**: a new generator step `data-quality-items.ts` and answer key
  `data-quality-answer-key.ts`, plan file `config/data-quality-plan.json` (names written at build time under WVR-002 and
  screened). Every seed re-derived by script; pack 2.32.0 (or the next free minor at merge). Cases `DQ-*` in
  `data-model.md` §9.

## Sources used

As `plan.md` "Sources used".

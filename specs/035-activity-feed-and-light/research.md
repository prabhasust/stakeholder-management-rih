# Research — F-035 Activity feed and light social features (Phase 0)

**Ready for review.** Each item: Decision, Rationale, Alternatives considered. Facts read in this session are
**Observed** with their file and line; reasoning is **Inferred**; choices no approved source makes are **Proposal** or
**Assumption**. No `NEEDS CLARIFICATION` remains.

## R-01 Where feed changes come from (FR-003; spec A-02, Key Entities "Feed item")

**Observed**:
- The store keeps a per-record audit, but a user receives only `{action, by, at}` for one record at a time, with no
  field names and no values (`connectors/record-store/mapping.ts:443-447`, `record-store-connector.ts:557-568`). Values
  go only to the audit call context, built in contract tests only (`port.ts:127-138`, `record-store-connector.ts:541-555`).
  No user route reads it (`tests/system/register-history-not-shown.test.ts:1-4`).
- Seeded rows get no audit entries, and every seeded row gets `createdon = modifiedon =` the simulation start
  (`mocks/record-store/store.ts:190, 203, 262-265`). The seed holds no `createdon`/`modifiedon` column.
- `listChangesSince` returns ids only, with no who or what (`record-store-connector.ts:506-524`).
- No business table has `createdBy` or `modifiedBy` (`packages/canonical-model/schemas/common.schema.json:5-12`).
- Field-level history exists only for commitments (`commitment-history`: due date, owner, status, with `actedBy`,
  `actedOn`; `packages/canonical-model/types.ts:161-171`) and risks (`risk-escalation`).

**Decision** (ADR-F035-02): a new append-only table **`activity`** (store `srih_activities`) holds one **activity entry**
per change of FR-003 to a person, organisation or issue, and for a commitment's archive. Commitment creation, status, due
date and owner changes are read from F-021's existing `commitment-history` (one definition, P3). "Became overdue" is
worked out at read time from the commitment's due date (F-021 `due-state.ts:26-34`) and is a system entry. Activity
entries are written **as the signed-in user, in the same change set** as the change they describe, by the doors that
make the change (CR-F035-03).

**Rationale**: the only history a user may read has no field names and no seeded entries, so "details updated (naming
the fields)", "owner removed" and "moved to another organisation" cannot be worked out from it or from the records' own
fields. A change set keeps the record change and its entry all or nothing (F-005 `applyChangeSet`, 2 to 60 writes,
`port.ts:184-193`, **Observed**). Written as the user, the entry follows P6 ("every business record is still read and
written as the signed-in user").

**Alternatives considered**:
- Read the store audit with the audit call context (a service identity): refused by P6 (business data read with broader
  access) and unavailable outside simulated mode (**Observed** `record-store-connector.ts:541-555`).
- Work out changes from `createdOn`/`modifiedOn`/`status`/`removal`: loses who, which fields and every earlier change;
  seeded dates are all the simulation start, so nothing could be tested from the pack.
- Write entries with a listed create-only service identity (the P6 pattern for audit events): stronger against a user
  suppressing an entry, but a second write path outside the change set and a new right for an identity. Kept as the
  fallback in ADR-F035-02 for the security lead (DEC-F035-05).
- Reuse the F-006 access log: written only by the service identity and readable only by a compliance reviewer
  (`port.ts:360-366`, `role-rights.ts:102-108`, **Observed**).

**G2 note 3** confirmed follows, mentions and marks in SYS-006. The `activity` table is a fourth new table in the same
system of record; DEC-F035-05 asks the product owner to confirm it on the same reading of FS 6.20.

## R-02 Which doors write activity entries (FR-003; CR-F035-03)

**Observed** write paths (operation ids from the merged contracts; files from `grep applyChangeSet`):

| Change of FR-003 | Door today | File |
|---|---|---|
| person / organisation created | `createPerson`, `createOrganisation` | `services/bff/src/api/register-write-doors.ts` |
| details updated; moved to another organisation | `updatePerson`, `updateOrganisation` | same |
| archived | `archiveStakeholder` | same |
| primary or secondary owner added or removed | `changePrimaryOwner`, `addSecondaryOwner`, `endSecondaryOwner` | `api/register-owner-doors.ts` |
| new confirmed interaction linked | `confirmInteraction` and capture confirmation, both through `confirmedInteractionWrites` | `interactions/confirmed-write.ts:79`, used by `api/interaction-write-doors.ts` and `capture/confirm-capture.ts` |
| commitment archived | `removeCommitment` (kind `archived`) | `api/commitment-write-doors.ts` |
| commitment created, status, due date, owner | already in `commitment-history` (F-021) | F-021, unchanged |
| any issue change | **none**: the generic record doors are read-only (`api/record-doors.ts:298, 341, 366`); issue writes are F-022's | F-022 (not merged) |

**Decision**: one shared module, `services/bff/src/activity/activity-writes.ts`, gives `activityWriteOf(change)` → one
`ChangeSetWrite` (or none). Each door above adds it to the change set it already sends. Issue entries exist only in the
pack until F-022's doors call the same function (OI-F035-07).

**Rationale**: every listed door already sends a change set (**Observed**: the five files appear in `grep
applyChangeSet`), so the change is one extra write, not a new path.

**Alternatives**: hook F-006's `withChangeLogged` (`access-logging-steps.ts:213-245`): it knows the operation, table and
id but not which fields changed, and it runs outside the change set (**Observed**).

## R-03 A new confirmed interaction on an organisation (FR-003)

**Decision** (**Proposal**): `confirmedInteractionWrites` adds one entry for each linked person and one for each
distinct current organisation of those people, each naming the interaction as the related record. **Rationale**: links
hold persons only (F-016 data-model §1.2); F-016's organisation timeline rolls people up to their organisation, so an
organisation follower expects the same. A change set is 2 to 60 writes (`connectors/record-store/port.ts:185`;
`mocks/record-store/change-set.ts:16`, **Observed** by the plan review). An interaction has at most 40 links
(F-016 DEC-F016-08) and at most 10 topics, so its own set is at most 1 + 40 + 10 = 51 writes, and its entries are at
most 40 + 40 = 80. **Split rule** (decided, OI-F035-11):
1. Let B be the writes of the interaction itself (the interaction, its links and its topics) and n the number of
   entries. If B + n ≤ 60 the entries go in the interaction's set, all or nothing, as every other door.
2. Otherwise the n entries go in **as many separate change sets as needed, each of 2 to 60 writes**: fill sets of 60
   in order. If exactly one entry is left over, move one entry from the previous set into it, so the last two sets
   are 59 and 2 (never a set of 1).
3. The interaction's own set (B writes, no entries) is written **last**. Each set is written on its own and retried on
   its own. Entry ids come only from values the change itself fixes: the record, the change kind, the record revision
   the change creates (for a capture confirmation, the capture id it already carries), `related` and `person`
   (data-model §1.1). The time the door was called is not in the id. So a retried set, and a **second door call** after a
   failure that outlasted the retries, meets rows already written with the same ids, reads them back and writes nothing
   twice.
4. The feed shows the item only when every set is written: an `interaction-confirmed` entry names the interaction as
   its `related` record, and FR-008 and FR-009 list an entry only if the user may open that record and it is not a
   draft. The interaction is a draft, or does not exist, until its last set is written, so no entry is listed before
   then. An entry set written before a failure stays hidden. It is not "re-used": the next door call derives the same
   ids, finds those rows and writes none again, so the feed holds one set of entries, never two.

Worked case, 40 links, each linked person with a different organisation, 10 topics: B = 51, n = 40 + 40 = 80; 51 + 80
> 60, so rule 2 applies: sets of 60 and 20 (80 = 60 + 20, no leftover of 1), then the interaction's set of 51. Three
sets, none outside 2 to 60. Another case: n = 61 gives 59 and 2. If a set still fails after its retries the door
gives its existing failure words, the interaction is not saved, and the hidden entries wait for the person's retry.
**Inferred**; tested TS-14. **Reviewer note** (order accepted by the coordinator, pass 2): the earlier word "follow-on" described the split into
several sets, not their order. The sets with entries
are written **before** the interaction's set, not after, because an entry cannot be changed or deleted once written
(RS-25) and a reader may not be able to open every record's rows, so a count of "all sets present" cannot be read back
safely. Written last, the interaction's own set is the one signal every reader already sees. The effect asked for is
the same: nothing is shown until every set is written.

## R-04 Follows, mentions and noted marks: storage and who may read them (FR-012 to FR-020, FR-026)

**Observed**: an owner-only table is declared by `x-owner-column` in its schema (`capture-item.schema.json:8`) and
decided by F-006 step 2 ("another user's owner-only row answered as not found", `decide-action.ts:59-74`) and the mock
(`mocks/record-store/columns.ts:137`).

**Decision** (ADR-F035-03): three new tables, each `child-of` its record for scope and sensitivity:
- `follow` (`srih_follows`): party column `follower`;
- `mention` (`srih_mentions`), one row per colleague reached: parties `author`, `recipient`;
- `noted-mark` (`srih_notedmarks`): parties `notedBy`, `itemAuthor`.

F-006's owner-only rule becomes a **party-only** rule: `x-party-columns` lists the hub-user columns whose holders may
see a row (scope and clearance still apply). `x-owner-column` stays as the one-column case (CR-F035-02 part A; mock
copy RS-26). **Rationale**: one rule (P3), enforced where every other row rule is, so no door can leak a mark to a third
user (Q5) or a mention to a non-party.

**Alternatives**: owner-only follows and marks plus a backend read of others' marks with a service identity (P6
breach); keep follows and marks in backend memory (P20 breach; lost at restart).

## R-05 Idempotency: one follow, one notice, one mark (FR-012, FR-016, FR-019; SIM-MCK-05 duplicate)

**Decision**: deterministic ids (UUID v5 under one F-035 namespace) passed as `callerId` to `createRecord`
(`port.ts:372-373`, **Observed**: "the new record's id, when the caller must be able to send the same create twice"):
- follow id = v5(`follow`, follower, record table, record id) — two tabs and a retry give one row;
- mention row id = v5(`mention`, author, recipient, record table, record id, Canberra calendar day of sending) — one
  notice per colleague per record per Canberra day (DEC-F035-11, decided 10 Dec 2026): a retry, a second tab and a
  second send the same day give one row; the same colleague on the same record on a later Canberra day is a new row.
  `mentionKey` stays v5(`mention`, author, `Idempotency-Key`) and groups the rows one send created. A retry that
  crosses midnight after a restart (kept replies lost) can make a second row; accepted by the coordinator (pass 2),
  one notice more at worst, and named in TS-11;
- mark id = v5(`noted`, user, item kind, item id).

A create that meets an existing id reads the row back (the F-025 R-06 pattern) and, for a follow or mark, sets it
active again. The ids use the one existing `uuidVersion5` (`services/bff/src/assistant/document-log-id.ts:15`,
**Observed**; already reused by F-023 `risks/escalation-ids.ts:3` and F-025 `relationships/assessment-rules.ts:6`). The `Idempotency-Key` kept reply (F-006 `createIdempotentReplies`, 24 h) is decided again before replay
(P7). **Alternatives**: kept replies only — lost at restart and do not cover two tabs.

## R-06 Stop following and taking a mark away (FR-012, FR-019)

**Decision**: `follow.following` and `noted-mark.noted` are booleans the party may change (`updateRecord`); a row is
never deleted (the port has no delete, `port.ts:369-382`, **Observed**). Stop following sets `following: false` and
`stoppedOn`; follow again sets `true` and a new `since`. **Alternatives**: archive and restore — `restoreRecord` exists
only for interaction and commitment (`port.ts:290`, **Observed**).

## R-07 The 30-day window (FR-001; G2 note 2)

**Decision**: the window is Canberra calendar days. `windowStart` = 00:00 Australia/Canberra on the date 30 days before
the request's Canberra date; an item is listed when `occurredOn ≥ windowStart`. So a change at any time on the 30th day
before is listed, and one on the 31st day before is not. Tests state T: the pack's T is `2026-12-01`
(`data/synthetic/config/pack.json:6`, **Observed**); the records mock rebases every date column by whole Canberra days
between T and the run's day (`mocks/record-store/store.ts:111-125`, **Observed**), so an entry 30 days before T is 30
days before the request. The backend's `now` is injected in tests (the clock of `TimelineKindCall.now` pattern) so a run
across midnight cannot flake. Time-zone name `Australia/Canberra`, as the answer keys use it
(`data/synthetic/relationship-answer-key.ts:51-52`, **Observed**).

## R-08 Order and paging (FR-001; Story 1 sc. 4; edge "same time")

**Decision**: sort key `(occurredOn desc, savedOn desc, itemKind, id)`; `savedOn` is the store's `createdOn` of the
entry (the save order of two entries with the same `occurredOn`). Keyset paging: each source is read in that order with
`orderBy` + `after` (`port.ts:210-250`, works on any table, **Observed**) and stops at `windowStart`; the door merges the
sources, de-duplicates by `(itemKind, id)`, cuts at the page size (F-013 `PageSize`, 1 to 100, default 20) and signs the
last key into F-013's cursor (`record-cursor.ts`). Same pattern as F-016 `timeline-merge.ts` (reused as a model, not
imported: its key is the timeline's group-first key). **Alternatives**: offset paging — repeats or skips when a change
arrives between pages.

## R-09 The user's record set (FR-002, FR-005)

**Decision**:
- Followed: `follow` rows with `follower` = caller and `following` = true, read as the user.
- Owned: persons and organisations of which the caller is a current primary or secondary owner (F-014
  `currentAssignments`, `register/owners.ts:41`); issues and commitments whose `responsiblePerson` = caller. A steward is
  not an owner (F-014 FR-012).
- Every record id is then read as the user (`whereIn`, 100 per call) and only records returned stay. Hidden ones give
  nothing (FR-008, FR-013). Soft-deleted ones are left out (FR-009; `removal`).
- Cap (**Proposal**, DEC-F035-06): at most 500 followed and 500 owned records are considered; beyond, the page says
  `complete: false` and the screen says so. The Local pack's largest set is far below (**Inferred**; TS-19).

## R-10 Is a colleague allowed to open the record? (FR-016, FR-018, FR-020)

**Observed**: `accessOfNamedUser(groupsOf, settings, hubUserId)` then `mayOpen(user, facts)`
(`services/bff/src/register/owners.ts:30-38`); `groupsOfNamedUser` returns undefined — no access — for a disabled
account or one not seen (`directory-access/confirm-membership.ts:73-76`). F-021 uses the same pair for consulted and
informed people (`commitments/consulted-informed.ts:26-45`).

**Decision**: reuse them for each mentioned colleague at send, for each recipient at read (FR-018), and for each noter
in "Noted by" (FR-020). A leaver (disabled) is therefore "cannot be sent" without a special case. No new helper.

## R-11 The colleague picker (FR-015)

**Observed**: hub users are internal `person` rows with `hubUser` (`internal-people-sync.ts:1-11`); `OwnerPicker` pages
the register list with `personType=internal` (`apps/web/src/features/register/OwnerPicker.tsx:38-53`).

**Decision**: a read door `listColleagues?q=` returns active hub users other than the caller whose name contains `q`
(2 to 100 characters, case-folded), at most 20 (**Proposal**). Active = `groupsOfNamedUser` is defined (R-10). It reads
internal people as the user (hub-wide internal scope, F-014 FR-023). External people are never returned (FS-SOC-06,
NFR-INT-13). **Alternative**: reuse `OwnerPicker` as is — it would list the caller and leavers.

## R-12 What an entry may name (FR-003, FR-004, FR-010)

**Decision**: an entry stores **field names**, never values, except the general values a change kind names: the new
status code, the new due date, an owner's or responsible person's hub-user id, the organisation moved to, the linked
stakeholder or interaction id. At write, `activityWriteOf` keeps only field names whose `x-data-class` in the canonical
schema is not `opinion` (one definition: the schemas; **Observed** classes in `interaction.schema.json:11-24`,
`issue.schema.json:11-16`, `person.schema.json:11-25`); a change whose names are all `opinion` gives no entry. At read,
the door filters the names again (defence in depth). `sensitive` names are shown as words ("State of play updated");
their text is never read. Words are in `activity-screens-ui.md` UI-04.

## R-13 Who made the change; names as they were (FR-004; edge "author has left")

**Decision**: the entry stores `actor` (hub-user id, or null for a system entry) and `actorName` (the name at the time,
general-personal). The store's create sets nothing equivalent (no `createdBy`, R-01), so the backend sets both from the
validated token, never from the body (BE-08). **Alternative**: look names up at read (`hubUserNamesOf` falls back to
"Hub user" for a leaver, `register-facts.ts:138`, **Observed**) — breaks the edge case.

## R-14 System entries (FR-028)

**Decision**: a system entry is an entry with `actor` null. In this build: "became overdue" (worked out) and pack
entries for a directory-made change (`DS-FEED-1`, `DS-FEED-2` style). The look reuses the timeline's system-entry look
(`apps/web/src/shared/timeline/TimelineEntry.tsx:45, 60, 77`, **Observed**: distinct icon, `data-system-entry`, the word
"System") through the new shared `FeedCard` (CR-F035-06). Marks on a system entry have `itemAuthor` null, so only their
noter sees them (FR-020).

## R-15 Mentions: what is stored when a colleague cannot receive it (FR-016, FR-023)

**Decision**: a `mention` row is created only for a colleague who may open the record. "Not sent" outcomes are not
stored as business rows (data minimisation, DC-08 spirit); each is written to the F-006 access log as a refusal with
the record and the recipient id (`refuseLogged`, `access-logging-steps.ts`), so the compliance reviewer reads every
outcome (FR-023). The author's reply names the not-sent colleagues; the author's later view shows only colleagues it
reached (Story 4 sc. 5).

## R-16 Where the screens go (FR-001, FR-006, FR-012, FR-014)

**Observed**:
- Navigation group `my-work` exists; no feed item (`packages/navigation-catalogue/navigation-catalogue.ts:68, 76-92`).
- A quick link "Feed" with `itemKey: "feed"` and path `/feed/for/<recordId>` is reserved for F-035
  (`apps/web/src/shared/records/QuickLinkRow.tsx:15, 34-41`).
- The person and organisation pages hard-code their tabs and header actions and never read `slots.tabs`
  (`PersonRecordPage.tsx:157-169, 198-207`; `OrganisationRecordPage.tsx:117-129`); the commitment page has no tabs
  (`CommitmentRecordPage.tsx:91-127`). `ActionBar` draws only the actions given to it (`ActionBar.tsx:24-28`).
- No real issue page (`navigation-catalogue.ts:84`, `built: false`).

**Decision**:
- `registerFeaturePage("feed", …)` for `/feed` (the feed), `/feed/following` (the "Following" list) and
  `/feed/for/<kind>/<id>` (a record's activity, which the reserved quick link opens). Navigation item `feed` "Activity
  feed" under My work (CR-F035-05).
- A new shared registry `apps/web/src/shared/records/record-header-actions.ts` (`registerRecordHeaderAction`) and the
  pages drawing `slots.tabs` (CR-F035-04): the person, organisation and commitment pages get the "Activity" tab and the
  "Follow" and "Mention a colleague" actions with no F-035 code in their files. F-022's issue page reads the same.

## R-17 The privacy notice (FR-024)

**Observed**: the notice text is the environment-profile setting `shell.privacyNotice`
(`services/bff/src/config/environment-profile.ts:41`; local text `tests/fixtures/environment-profiles/simulated-local.json:123-126`).
**Decision**: CR-F035-05 part C adds one paragraph to the notice of every environment profile; no code change.

## R-18 Pack (FR-029 to FR-032)

**Observed**: pack 2.17.0 (`pack.json:4`); tests derive the next version from `BASE_PACK_VERSION`
(`tests/helpers/pack-version.ts:6, 15`); the per-feature pattern is plan JSON → layout → items → answer key, wired in
`generate-pack.ts` (items appended last, key written first, plan file in `STATIC_CONTENT_FILES`, writing-audit ids); a new
table needs `KIND_CODES`, `ENTITY_SETS`, `ID_COLUMNS` (`hub-records.ts:70-127`, last GUID `0019`) and routing rule R10
(`config/seed-routing.json:9`). Hub rows do not move the Local reconciliation (only kind `interaction` counts,
`reconcile-local-pack.ts:116-130`).

**Decision**: `activity-plan.json`, `activity-layout.ts`, `activity-items.ts`, `activity-answer-key.ts`, pack **2.18.0**
(next free minor at this feature's rebase, DEC-F035-08). Reused: draft interactions (`PACK-INT-7011` etc.), capture
items (`PACK-CAI-8001…`), the soft-deleted commitment `PACK-COM-8035`, restricted rows, Retail-facing interactions with
canaries (`PACK-INT-7009` `CANARY-INT-RET-7F3A`, in the summary), overdue commitments, the leaver `CHG-SIM-007`
(account disabled) and the mover `CHG-SIM-004` (Network to Retail-facing) of `config/directory-changes.json`.
**Gap**: no canary sits in an interaction **subject** (**Observed**); FR-029 item 8 asks for one, so the plan adds one
new Retail-facing interaction whose subject carries a new canary `CANARY-FEED-RET-7F3A` (Assumption: a new canary is
allowed; SYN 9.6 lists canaries per pack).

## R-19 Speed (NFR-001; WVR-PERF-01)

**Decision**: quick checks only inside F-035 (a few loads of the feed page, the "Activity" tab and the "Following" list
for the FR-029 item 9 user; a planted-delay case; store-call budgets). The 95% measure is in the end-to-end pass
(WVR-PERF-01, approved 9 Dec 2026). G2 note 5 named that user as the measured case.

## R-20 No new package

**Decision**: no new dependency. A relative time is `formatRelative` and `formatDateTime`
(`apps/web/src/shared/format/date-time.ts:115, 144`, **Observed**); the toggle uses a `button` with `aria-pressed`; the
picker is a combobox built from `SearchField` and `ListRow` (shared, **Observed**). UUID v5 uses the existing
`uuidVersion5` (R-05).

## Sources used

As `plan.md` "Sources used".

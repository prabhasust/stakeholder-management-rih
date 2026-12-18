# Research — F-016 Interaction history (Phase 0)

**Ready for review.** Every unknown in the plan's Technical Context is resolved below. Facts about the existing code
are **Observed** (read in this session, path and line given); design choices are **Proposal**; anything no approved
source decides is **Assumption**. Three read-only explorers mapped the code (G09); each material claim used here was
re-read in the file before use (marked *verified*).

## R-01 Where the timeline is assembled — backend, one door per record

- **Decision**: the backend-for-frontend assembles the timeline (`POST /api/v1/timeline/query`) from **entry kinds**
  registered in `services/bff/src/timeline/entry-kinds.ts`. F-016 registers the `interaction` kind. The web building
  block (`apps/web/src/shared/timeline/`) shows whatever entries the door returns (ADR-F016-02).
- **Rationale**: the access rule, draft rule and "people the user may open" must be applied before anything reaches
  the browser (FR-010, FR-011; IA-01 row "hub access rules applied to the result"). One door keeps paging, the
  fault messages and the access log in one place, so a later kind (F-021 commitments) adds a provider, not plumbing
  (FR-003).
- **Alternatives**: one door per kind with the web merging them — paging across kinds then cannot be exact
  (FR-004), and each kind would repeat the access steps; F-013's generic `listRecords` on `interaction` — it cannot
  filter by person or organisation (`services/bff/src/records/record-door-fields.ts:50-54`, **Observed**).

## R-02 Paging across groups and kinds without repeats or gaps

- **Decision**: keyset paging. Every entry has a sort key `(groupRank, dateKey, subject, id)`: `groupRank` 0 =
  overdue (date ascending), 1 = upcoming (date ascending), 2 = history (date descending); ties by subject (case
  folded, ascending) then record id (ascending) — the spec's tie **Proposal**. The cursor is F-013's opaque signed
  cursor (`services/bff/src/api/record-cursor.ts:1-9`, **Observed**) carrying the last key. Each kind returns up to
  `pageSize + 1` entries after the key; the door merges, de-duplicates by `(kind, id)` and cuts at `pageSize`.
- **Rationale**: offset paging repeats or skips when a record changes between pages; keyset does not (FR-004,
  Story 1 sc. 5). F-013's cursor already carries no query text.
- **Alternatives**: the store's `$skiptoken` per kind — cannot be merged across kinds or across the person chunks
  of an organisation (R-04).

## R-03 Store queries the timeline needs (CON-08 gaps)

`ListQuery` today has `where` (equals, all), `hasRole`, `fields`, `includeArchived`, `pageSize` (1–100), `cursor`,
one `orderBy` field plus id, and one `whereIn` of 1–100 values (`connectors/record-store/port.ts:156-177`,
**Observed**, *verified*). It has no range, no "linked to any of these people", no keyword over two fields, no
topic filter and no keyset start. **Decision** (CR-F016-01 part C): add `linkedPersonIn` (1–100 person ids:
interactions with a link to any of them), `occurredBetween` (`from`, `to`), `textContains` (≤ 100 characters,
case-insensitive, over `subject` and `summary`), `relatedTo` (`topics`, one topic id), `after` (keyset start over
`occurredAt`, `subject`, `id`) with `orderBy` over two fields, `draftOwner` (R-06) and `removal` (R-08). In Dataverse
these are standard Web API filter forms (`any()` over the link relationship, `contains`, `ge`/`lt`) — **Inferred**,
confirmed by a person in sandbox under OI-F016-02.

## R-04 An organisation's timeline (FR-008, Q5)

- **Decision**: the people of the organisation and of every unit below it, **as F-014's roll-up gives them to the
  user** (`rollUpOf`, `services/bff/src/api/register-doors.ts:451-453`; `ROLL_UP_PEOPLE_LIMIT = 300`,
  `services/bff/src/register/linked-records.ts:66`, **Observed**), are split into chunks of 100 and queried with
  `linkedPersonIn`; the chunk results are merged by the R-02 key and de-duplicated, so an interaction linked to two
  people of the organisation appears once (Story 2 sc. 2). A unit below a hidden organisation is reached because the
  roll-up is worked out over the hierarchy as F-014 FR-020 shows it (`visible-organisation.ts`, **Observed**).
- Above 300 visible people the roll-up is incomplete; the timeline then says so in words (`rollUpComplete: false`),
  as F-014's organisation page does. Complete roll-up is F-036 (**Assumption**, the same cap F-014's G3 accepted).
- Outside simulated mode F-014 refuses the hierarchy queries until OI-F014-01 is confirmed; the organisation
  timeline then answers 503 with the standard body, the same one fallback (**Observed** in F-014 plan, plan feedback 2
  item 3).

## R-05 People and roles on an entry, and the organisation name on the day

- **Decision**: for a page of entries, links are read `whereIn artefact` (≤ 100) as the user, then people `whereIn
  id` as the user; a link or person the user may not open is simply absent (F-006 second check per row), so no count,
  "+1" or gap is possible (FR-010). One person with two links shows once with two role chips (Story 1 sc. 3). The
  organisation shown is `nearestVisible` (F-014) with its name on the interaction's date: `earlierName` when the date
  is before `nameChangedOn`, else `name` (F-014 data-model §1.2, latest rename only, **Observed**).
- **Alternatives**: store the people list on the interaction — a second copy of the links, and the access rule could
  not be applied per person.

## R-06 Drafts visible only to their owner, on every surface (FR-020, Story 4)

- **Observed** (*verified*): `decideAction` has no interaction-draft rule; "own draft" is only the approver's
  position-version rule (`packages/access-model/decide-action.ts:65-67`). F-014's Roles seen and last contact keep
  only links whose interaction is `confirmed` (`services/bff/src/register/linked-records.ts:70-76`), so every draft is
  already left out there. The records mock does not know drafts.
- **Decision** (ADR-F016-04, CR-F016-02 part A): the rule goes **into F-006**, not beside it: an interaction whose
  `status` is `draft` is decided for every action only when `responsiblePerson` equals the user, for every role;
  otherwise it is answered exactly as a missing record. A link whose artefact is an interaction the user may not open
  is dropped with it ("a link follows its interaction"). F-006's list step always sends `draftOwner: <user>` on
  interaction reads, so the store returns confirmed rows plus the user's own drafts only and pages stay full. The
  records mock's copy is RS-20 (CR-F016-01 part E). In the real store, drafts are additionally kept out by the same
  filter; whether Dataverse row security can also enforce it is OI-F016-01.
- **Alternatives**: a check in F-016's doors only — F-013's generic doors, F-014's pages and the access probe would
  still see drafts (P7 one access rule).

## R-07 Interaction types as settings (FR-026)

- **Observed** (*verified*): `interactionType` is a fixed enum of six values
  (`packages/canonical-model/schemas/interaction.schema.json:12`); about 30 files and tests use those strings; the
  records mock reads "internal only" from a setting `interaction.internalOnlyTypes` that no seeded row holds
  (`mocks/record-store/record-rules.ts:20, 221-235`; `mocks/record-store/SPEC.md:49`). A setting value holds up to
  4,000 characters (`setting.schema.json`).
- **Decision** (ADR-F016-03): the reference list of types is one setting, `interaction.types`: a JSON list of
  `{code, name, internalOnly, active}`. The interaction keeps a **code** (the six defaults keep their codes
  `meeting`, `email`, `call`, `briefing`, `workshop`, `informal`, so no existing record or test changes). The schema
  enum is replaced by a pattern and a check against the setting (CR-F016-01 part A). The hub administrator changes it
  through F-006's existing setting-change door (CR-F016-02 part E registers its validator). RS-05 reads
  "internal only" from it; `interaction.internalOnlyTypes` is retired. At most 40 types (4,000 characters).
- **Alternatives**: category rows like F-014's organisation type (ADR-F014-05) — the interaction would hold a row
  id, every existing record, seed and test with a type string changes, and "internal only" needs a new column;
  keep the enum — a new type needs a code release (fails FR-026).

## R-08 Archive, soft delete and restore (FR-035, G2 condition 2)

- **Observed** (*verified*): F-006's `delete` action means archive (`packages/access-model/vocabulary.ts:11`); S&E
  Lead and Data Steward both hold `delete` in scope; CON-08 has `archiveRecord` and no restore; the mock refuses a
  restore (`RS-12`, `mocks/record-store/record-rules.ts:81-84`). Every table has `state` `active | archived`
  (`statecode`); default lists leave archived rows out.
- **Decision** (ADR-F016-05): both actions set `state: archived` (so every existing surface already leaves the
  interaction out) **and** a new interaction field `removal` = `archived` | `soft-deleted`. The kind of removal is
  the record of the acting role: FS 2.2 gives soft delete to SRIH S&E Lead only and archive to SRIH Data Steward
  only, so the field says which role's right took it; who and when are in the change history (`modifiedBy`,
  F-006 change log). **Restore** is decided as the same grant as the removal of that kind: `delete` with grant
  condition `soft-delete` (held by `se_lead`) or `archive` (held by `data_steward`), in scope, read from F-006's one
  rights matrix (CR-F016-02 part B). **A person who changes role** loses the right with the role: they can no longer
  restore what they removed, and any current holder of that role whose scope covers the interaction can. CON-08 gets
  `restoreRecord` for the `interaction` table only; RS-12 keeps refusing every other restore (CR-F016-01 part B).
- **Restore list** (FR-035 Proposal; G2 condition 1): `listRemovedInteractions` shows the interactions of one
  removal kind in the user's scope to holders of that kind's right only; it is a new surface in the ring-fencing
  test pack, the access probe and the canary sweep.
- **Alternatives**: one `removedByRole` text field — a second record of a fact the action already fixes; record the
  person and let only that person restore — contradicts "only the role" and strands records when people move.

## R-09 Relationship Owner "Owned stakeholders" (FR-014, Q6)

- **Observed** (*verified*): `relationship_owner` may edit only an owned organisation or person
  (`packages/access-model/role-rights.ts`); nothing covers interactions.
- **Decision** (CR-F016-02 part C): a grant `edit` on `interaction` with condition `owned-stakeholder-link`: the user
  is the `responsiblePerson` (primary owner, F-014 A-INV-2) of a person linked to the interaction, or of that
  person's organisation record. Plus the existing `own` condition (they own the interaction). The facts (linked
  people's and their organisations' `responsiblePerson`) are read as the user before the decision. **Assumption**:
  the organisation counted is the person's own organisation record, not its ancestors (narrowest reading that still
  meets Q6). Q6 itself stays for the product owner (OI-F016-04, G2 note).

## R-10 Topics on an interaction (A-03)

- **Observed** (*verified*): the store already has the many-to-many relationship `srih_interaction_topic`, written
  by `associate(…, "topics", …)` (`connectors/record-store/port.ts:199, 267`; `mapping.ts:408`). There is no read of
  an interaction's topics, no `disassociate`, and F-006 has no access-checked associate (explorer 1, *verified* for
  the port).
- **Decision**: **no schema change for topics** (A-03 is resolved without one). CR-F016-01 part D adds
  `listRelated(…, "topics")` and `disassociate`; CR-F016-02 part D decides both as `edit` on the interaction. The
  data class of a topic is `general` (`data-classification-privacy-standard.md` v2.4.0 line 23 lists "topic" under
  general, **Observed**). The topic list is administered through F-014's reference-value doors with a new list id
  `topic` (CR-F016-03 part B).

## R-11 One save, all or nothing (FR-017)

- **Observed**: `applyChangeSet` takes 2 to 10 writes (`port.ts:108-111, 130-139`).
- **Decision** (CR-F016-01 part F): raise the limit to 60 writes and add `associate` and `disassociate` write kinds,
  so an interaction, its links (≤ 40, **Proposal**) and its topics (≤ 10, **Proposal**) are saved as one change set on
  the interaction's version. Retries: the BFF's `Idempotency-Key` with F-014's `once()`
  (`services/bff/src/api/register-write-doors.ts:94-111`, **Observed**); conflicts: `If-Match` (F-014's `IfMatch`).
  Links are never deleted: a person removed from an interaction has their link archived in the same set (BRU-10).

## R-12 "View source" (FR-023) and choosing a source (FR-024)

- **Observed** (*verified*): CON-02 reads one message by id from the user's own mailbox and has "deliberately no list,
  search, send, change or delete" (`connectors/outlook-mail/port.ts:1-5`); CON-03 `readEvent` needs `optInState:
  opted_in` (`connectors/outlook-calendar/outlook-calendar-connector.ts:295`); CON-05 has `readDocumentDetails`
  returning `webUrl` and no search; the BFF has mail, calendar and documents gateways with no routes and none is
  constructed (`services/bff/src/outlook/*-gateway.ts`, `services/bff/src/documents/documents-gateway.ts:1-10`).
  The interaction keeps `sourceType` (≤ 50) and `sourceLink` (≤ 2,000); the seed holds `sourceType: synthetic` only.
- **Decision** (ADR-F016-06): `getInteractionSource` reads the interaction as the user, then the source through the
  matching gateway as the user, and returns a **header only** (`SourceView`: kind, title, date, sender or organiser
  name, document type, and the system's own open link where it gives one). No body, attachment or file content is
  returned or kept (FR-023 "no copy"; data minimisation). `sourceType` values: `email`, `calendar-event`,
  `document`; `sourceLink` holds the message id, the event id, or `driveId/itemId`.
- **Choosing a source on the form** (FR-024 Proposal): a document is chosen from the documents in the folders the
  user may open (documents gateway `listFolders` then `listDocuments`, as the user; the gateway has no list by parent
  record, `services/bff/src/documents/documents-gateway.ts:79-86`, **Observed**; newest 100, or paste its link); an email or calendar event is
  chosen by pasting its Outlook link or id. Every chosen source is read once as the user before it is accepted
  (FR-024 "only a source the user can open at that moment"). No list of the user's mail is added (CON-02 keeps no
  list).
- **Calendar opt-in**: "View source" and choosing an event are the user's own explicit action on one event, not
  capture. CR-F016-06 proposes a `readEventOpenedByUser` on CON-03 that needs no capture opt-in and still refuses
  another user's and privacy-marked events. It is the privacy and compliance owner's call (DEC-F016-09); until it is
  approved, an event source answers "The original can't be opened right now" (most restrictive).
- **Not yours versus gone**: mail and calendar answer `not_found` for both. The door therefore answers
  `source_not_yours` to every user who is not the interaction's owner (whether or not the item exists, so nothing is
  revealed), and `source_gone` to the owner. A document is the same (PR gate, 8 Dec 2026): the document store gives one
  reply for removed and hidden, so the owner is told "The original is no longer available." and anyone else "You can't
  open the original. It may have been removed, or you may not have access. Ask {owner}." (**Assumption**).

## R-13 The person and organisation pages (FR-005)

- **Observed** (*verified*): F-014's `PersonRecordPage` and `OrganisationRecordPage` do not use F-013's
  `RecordPage`, so F-013's `timeline` slot never shows on them (`apps/web/src/features/register/PersonRecordPage.tsx:1-4`).
- **Decision** (CR-F016-03 part A): the two F-014 pages read `recordPageSlotsOf("person" | "organisation").timeline`
  and show it as the Summary's timeline column, stacking below 768 CSS pixels in F-013's order (key details,
  timeline, assistant). F-016 registers the slot. No new slot mechanism.

## R-14 The synthetic pack (FR-030 to FR-034)

- **Observed** (explorer 3, spot-checked): pack 2.7.0; `local-generation-plan.json` plans 150 interactions and 500
  links, but `sys-006.json` holds only 22 link rows (`PACK-LNK`); every pack interaction is written `confirmed` with
  no source column (`data/synthetic/hub-records.ts:500-510`); the interaction-to-source pairing exists only as
  `interaction.sourceItemId` in the pack; there is no topic row; one draft (`DRAFT-A`); 3 overdue commitments.
- **Decision**: pack **2.8.0** (additive minor). New `data/synthetic/interaction-items.ts` builds the 500 planned links
  from the pack's interaction items and cast (FR-030), the `interaction.types` setting, topic rows, sources
  (`sourceType`/`sourceLink` from `sourceItemId`), drafts, upcoming items and the FR-031 cases from
  `config/interaction-plan.json`; `interaction-answer-key.ts` writes `answer-key/interaction-answer-key.json`
  before the items. F-014's register answer key is regenerated by its own generator over the new links (FR-030).
  New invented text is written under WVR-002, logged in `writing-audit.json`, screened as decision 5 sets.
- **Observed** (G3 item 5, counts measured by TS-29 on the seeds): the 150 planned interactions reconcile with seed 2.7.0 to
  0%, because the 150 `INT-nnn` rows of seed 2.7.0 (and of seed 2.8.0) are those 150, while the whole seed 2.7.0 holds 160
  non-fault interaction rows (the 150 plus 10 hub-only `PACK-INT` rows of F-005 and F-014, which the plan does not count),
  not the 171 first reported, which no count on that seed reproduces, and seed 2.8.0 holds 197 after the 37 FR-031 case
  interactions this feature adds.

## R-15 Performance (NFR-001)

- **Decision**: per timeline page ≤ 8 store calls for a person (interactions, links, people, organisations, plus
  the access-log append) and ≤ 14 for an organisation (roll-up ≤ 3 + 3 chunk queries + 4); measured by a new
  `npm run test:perf:interactions` in simulated mode with the Local pack (NFR-001 **Proposal**). Load at 200 users and
  year-3 volumes are F-036.

## R-16 The approved F-013 Story 5 text (A-05; G2 condition 4)

- **Observed**: the approved F-013 spec (SHA-256 `169a5981ac32`) is in no git ref of this checkout: the only two
  revisions in history hash `9eeda122bbe1` and `46d06b2158a4` (`git log --all`, `git show … | shasum`, this
  session). What survives of it: Story 5 had seven scenarios (F-013 spec line 134); FR-029's entry frame had "who" but
  no people list or role chips (`specs/013-record-screens-framework/reviews/spec-review.md:39`); Story 5 sc. 1 used T
  undefined (`:42`); the framework answer key held "timeline groups" (F-013 G2 pack line 24); the record page keeps a
  timeline slot stacking key details, timeline, assistant (F-013 FR-016).
- **Comparison** (plan "A-05 comparison"): every surviving element is in F-016 (entry frame with people and role
  chips: FR-002; T: SYN-TIM-01 in the Terms; timeline groups in the answer key: FR-032; slot and stacking: FR-005).
  The verbatim comparison of the seven scenarios cannot be made by the agent; it is open item OI-F016-03 for the
  product owner, who holds the approved text.

## Sources used

As `plan.md` "Sources used".

# Research: Role lens (F-015)

**Stage**: plan (Phase 0). **Date**: 2026-12-08. **Spec**: `spec.md` (G2-approved, SHA-256 `f6ce17843085`).

Each item gives the decision, why, and what else was weighed. **Observed** means read in this session. **Inferred**
means reasoned from what was read. Every `NEEDS CLARIFICATION` of the Technical Context is resolved here; none is left.

---

## R-01 — Which code the plan builds on

- **Decision**: plan against the sdd base branch `chore/sdd-factory-setup` at `b97e7df`, which holds the merged F-016
  (`9a1d42d`, "Merge F-016: Interaction history") and F-051 (`16097cf`). Every base file cited in this plan was read
  read-only from that commit (`git show`).
- **Observed**: `sdd/F-015` is 173 commits behind that base (`git log HEAD..chore/sdd-factory-setup`). F-016's code
  (`services/bff/src/interactions/`, `apps/web/src/features/interactions/`) and `design/design-system.md` are not in this
  branch's working tree.
- **Why not merge here**: the agent authority matrix (`governance/agentic/agent-authority-matrix.md:35`) lists "Merge"
  under what an agent may never do. Bringing the base into the branch was therefore the coordinator's step:
  **DEC-F015-01, done** (plan feedback 1): the coordinator merged `b97e7df` into `sdd/F-015` as `9c46ed07`. The "Observed"
  line above describes the branch as it was at the first plan round.
- **One exception made in this stage**: `docs/architecture/architecture.md` in this branch was replaced by the base
  version (SHA-256 `a973dedd96a9`) and section 16 was added, so the system view describes F-016 and F-051, on which
  this feature builds (`prompts/plan-context.md` "Keep the system view current"). When the base is merged, the file
  differs from the base only by section 16.
- **Alternatives**: plan against this branch's tree (rejected: F-016's confirm route, form, timeline and their
  contracts, which the spec depends on, are absent); stop until the base is merged (rejected: the G2 approval records
  that F-016 merged and meets OI-F015-01's condition; nothing the plan decides depends on the merge itself).

## R-02 — Which constitution applies

- **Decision**: constitution **1.5.0** (P1 to P21), approved at G1 on 8 Dec 2026 on the base
  (`governance/approvals/project/G1.yaml` on `b97e7df`, artifact SHA-256 `78ee5719561f`). This branch still holds 1.4.0
  (`check_gate.py` passed against it, **Observed**). The plan meets both; 1.5.0 adds P21 only, which names F-015.
- **P21 in this plan**: every screen this feature adds or changes is listed with its viewports, themes and states in
  `contracts/role-lens-ui.md` §6, and counts as built only after pictures of the started system are compared with
  `design/design-system.md` version 2 (§12.1) and each difference is fixed or recorded.

## R-03 — What "has role X" means and where it is worked out

- **Decision**: a record of the six types matches role X when **any link the user may open** on it holds X (FR-001).
  The match is worked out by the backend-for-frontend at request time, over links it reads **as the signed-in user**
  through CON-08. Nothing is stored.
- **Reuse (P3)**: F-016's timeline role filter already uses exactly this predicate: an entry is kept when one of its
  shown people holds the role on a visible link (`services/bff/src/interactions/interaction-entry-kind.ts:110-114`,
  **Observed**). The lens on the timeline adds its chosen roles to that same post-filter. The other lists use one new
  shared module, `services/bff/src/role-lens/lens-match.ts`, with the same rule.
- **Other timeline entry kinds** (review B2): the lens is not a timeline filter, so `kindsFor` would still add every
  other registered kind. **Lens support is part of the entry-kind contract** (F-016 TB-01): a kind declares
  `supportsLens: true` and then applies I-LENS-1 to its entries; with a lens set, `kindsFor` leaves out every kind that
  does not declare it. Only the interaction kind declares it here (CR-F015-01 A).
- **Two groups**: a record must hold the internal (client-side) role, if chosen, **and** the external
  (stakeholder-side) role, if chosen. The two roles may sit on different links of the record.
- **Why the backend**: links the user may not open never leave the store (the store applies row security as the user;
  the mock applies its copy, RS-09, RS-20). The browser never receives a link it could count.
- **Alternatives**: an OData `any()` filter sent to the store (the mock supports `any()` over links, RS-20 text,
  **Observed**). Rejected for now: it would move the predicate into each list door's store query and the real
  Dataverse form of `any()` on a polymorphic lookup is not proved (OI-F016-01 is still open for the same pattern).

## R-04 — Which surfaces get the lens (FR-004 "the plan MUST list every surface by name")

Inventory of the base at `b97e7df` (**Observed** by reading registrations, pages and building blocks):

| Id | Surface | Route | Records shown | Today's own role filter | Lens added by |
|---|---|---|---|---|---|
| LS-01 | Person record page, "Summary" tab: linked commitments, issues, risks, documents (`LinkedRecordsSection`) and the count tiles | `/stakeholders/people/{id}` | commitment, issue, risk, document | none | `listLinkedRecords` (new) |
| LS-02 | Person record page, "Interactions" tab: F-016 `Timeline` | same | interaction | yes ("Role", `TimelineFilters`) | `getTimeline` + `lens` |
| LS-03 | Organisation record page, "Summary" tab: linked lists and count tiles over its people and units' people | `/stakeholders/organisations/{id}` | commitment, issue, risk, document | none | `listLinkedRecords` (new) |
| LS-04 | Organisation record page, "Interactions" tab: `Timeline` | same | interaction | yes | `getTimeline` + `lens` |
| LS-05 | Removed interactions list (F-016 FR-035), each kind | `/interactions/removed?removal=archived`, `…=soft-deleted` | interaction | none | `listRemovedInteractions` + lens parameters |
| LS-06 | F-013 proving list, issue (simulated mode only) | `/framework/records/issue` | issue | none | `listRecords` and `searchRecords` + lens |
| LS-07 | F-013 proving list, commitment (simulated mode only) | `/framework/records/commitment` | commitment | none | `listRecords` and `searchRecords` + lens |
| LS-08 | F-016 proving timeline page (simulated mode only) | `/framework/timeline` | interaction (and the test entry kind) | yes | `getTimeline` + `lens` |

**Excluded by name** (the FR-005 check holds this list; each is not a list of the six record types):

| Surface | Why excluded |
|---|---|
| Home (`HomePage`, Home cards) | Spec FR-004 and OI-F015-02. On the base no Home card of the six types is registered: only the tests register cards (`registerHomeCard(` appears in tests only, **Observed**) |
| Interactions page (`InteractionsHomePage`) | Holds links to the two restore lists, no records (`InteractionsHomePage.tsx` header comment, **Observed**) |
| Stakeholder list and its detail panel (`StakeholderListPage`, `StakeholderPanel`) | Lists people and organisations, not the six types. Its linked counts are counts, not a list, and the page shows no lens |
| Interaction record page people table (`InteractionRecordPage`) | The people of one interaction, not a list of records |
| Form pick lists: `PeopleGrid` people search, `OwnerPicker`, `TopicChooser`, `SourceChooser` | Form pick lists (P-07) |
| Ask sources list (`apps/web/src/features/ask/components/SourcesList.tsx`) | P-07, accepted at spec gate review 2 |

## R-05 — How the lens reaches the person and organisation "Summary" lists

- **Decision**: a new read door `listLinkedRecords` (`GET /api/v1/register/{kind}/{id}/linked-records`) returns F-014's
  `LinkedLists` shape for one person or organisation **filtered by the lens**. The page keeps showing the `linked` part
  of `getPersonRecord` / `getOrganisationRecord` when the lens is "All contexts", and calls the new door only when a role
  is chosen. The header, details, owners and Roles seen keep coming from the unfiltered record read (FR-004, P-02).
- **Rule order** (FR-004 "before any cut"): candidate records = F-014's linked records **before** its 100-per-type cut
  (`linked-records.ts` `linkedListsOf`), filtered by the lens, then cut at 100 per type, `more` set when cut. The
  organisation's 300-people roll-up (`rollUpPeople`) is unchanged and `rollUpComplete` is returned as today.
- **Reads**: the candidates' links are read by `artefact`, **30 ids a call** (`register-reads.ts`
  `SHARED_VALUE_BATCH_SIZE`; only a read by record id takes 100).
- **Alternatives**: two query parameters on `getPersonRecord` (rejected: one reply would mix filtered lists with an
  unfiltered Roles seen, and every lens change would reload the header); filtering in the browser (rejected: the 100
  cut happens in the backend, so the browser would filter a cut list, breaking SC-001).

## R-06 — How the lens works on paged lists (removed list, proving lists and their search)

- **Matching set**: `lens-match.ts` reads, as the user, the links holding each chosen role
  (`listAll("link", {where: {role}}, 50)`: `maxPages` **50** must be passed, because the default stops at 1,000 rows;
  at most 5,000 links per role), takes their artefact ids and intersects the sets of the two groups.
- **No id chunks**: the list is **not** re-read by id. The door reads its own query as today, all of it up to 5,000 rows,
  keeps the rows in the matching set, then cuts the page. So one order covers the whole list and paging comes after the
  lens (FR-004).

| Door | Rows read before the lens | Order | What the cursor holds | Cursor is bound to |
|---|---|---|---|---|
| `listRemovedInteractions` | as today: `listAll` of the removed rows, `maxPages` 50 | as today: `removedOn` newest first, then id | as today: `removedOn` and id of the last row shown | as today, plus `internalRole`, `externalRole` |
| `listRecords` with a lens | the store's own pages of 100, following the store cursor, at most 50 | the store's order for the asked `sort` and `order`, kept as read | with a lens: the id of the last row shown (without a lens: the store cursor, unchanged) | as today, plus `internalRole`, `externalRole` |
| `searchRecords` with a lens | the store's search matches, pages of 100, at most 50 | the store's search order, kept as read | the id of the last row shown | as today, plus `lens` |

- **A row that left the list** between two pages: if the cursor's id is no longer in the filtered rows, the door answers
  400 naming `cursor`, as for any stale cursor, and the list starts again at page 1.
- **Why search too**: the shared `RecordList` calls `searchRecords` in place of `listRecords` when a keyword is typed
  (`RecordList.tsx:122-123`, **Observed**), so a lens on `listRecords` alone would be dropped by a search on LS-06 and
  LS-07.
- **Incomplete**: when a chosen role holds more than 5,000 visible links, or the list itself has more than 5,000 rows,
  the reply says so (`complete: false` on the removed list; `lensComplete: false` on `listRecords` and `searchRecords`).
- **Store calls**: ≤ 50 link pages per chosen role plus ≤ 50 list pages. Measured in the end-to-end pass (WVR-PERF-01).
- **Alternatives**: re-reading the list by id in chunks (rejected: each chunk is sorted on its own, so the backend
  would have to copy the store's sort order); a new CON-08 list option `linkedRoleIn` (rejected now: a store contract
  change for lists that are small or simulated only; OI-F015-08).

## R-07 — Where the chosen role is kept (FR-007)

- **Decision**: in the browser, as a **session mark** in `apps/web/src/shared/shell/browser-marks.ts` (key
  `srih.roleLens`, JSON `{"internalRole": uuid|null, "externalRole": uuid|null}`). That module already keeps
  session-only marks in `sessionStorage` and clears them all at sign-out (`SESSION_MARK_KEYS`, `clearSessionMarks`,
  **Observed**); MSAL's sign-out also calls `sessionStorage.clear()` (`msal-client.ts:138`, **Observed**). A shared
  React context, `apps/web/src/shared/role-lens/role-lens-session.tsx`, reads the mark once and gives the choice to every
  surface.
- **Effects**: the choice stays while the user moves between pages and on a reload in the same tab; it is never sent
  to the backend except as the two lens parameters of a list read, never stored on a record, never shared with another
  user (per-tab, per-browser storage).
- **A chosen role that is retired stays chosen**, marked "Retired", until the user clears it (spec Edge Cases), even
  when no link the user may open holds it: the web app sends the chosen ids to `getRoleLensChoices`, which then includes
  them (R-08). Only an id that is no role at all (400 `not_on_list`, for example after the data was rebuilt) is removed
  from the mark.
- **Alternatives**: React state only (rejected: lost on reload, which users would read as "the filter cleared itself");
  the address (rejected: shared by copying a link, which FR-007 forbids); a server-side preference (rejected: a stored
  per-user setting, which FR-007 forbids).

## R-08 — Which roles the lens offers (FR-003)

- **Decision**: a new read door `getRoleLensChoices` (`GET /api/v1/role-lens/choices`) returns, per side, the active
  roles in their configured order (F-014 FR-026 `role` reference list with `side`, CR-F016-07), then each retired role
  of that side that **a link the user may open** still holds, marked `retired: true`. The second part asks the store,
  as the user, for one link per retired role (`pageSize: 1`); the seed holds one retired role, so this is one call.
- **The chosen roles**: the door takes optional `internalRole` and `externalRole`, the user's current choice, and always
  includes each of them in its side's list (retired ones marked), held by a link or not. This tells the user nothing
  about any link: the id is their own, and role names are reference data every business role may read.
- **Why a new door and not `listReferenceValues("role")`**: that door lists reference rows, not "held by a visible
  link"; adding a link check to it would change F-014's door for every caller.
- **Rename and retire** (Edge Cases): the choice is by role id, so a renamed role keeps the choice; a retired role still
  chosen stays chosen and is shown with "Retired".

## R-09 — OI-F015-04: how the confirm learns of a hidden link with no role

- **Observed**: F-016 already asks the store one yes-or-no question as the signed-in user, `srih_HasHiddenLinks`
  (ADR-F016-09, accepted with conditions under DEC-F016-CR09; `mocks/record-store/hidden-links.ts`). On "yes" the confirm
  is refused with F-016's sentence "This interaction includes people you cannot see. Ask the record owner to make this
  change." (`interaction-write-doors.ts:43`, `:406`). So case (b) of FR-012 is **already refused** on the base; what is
  missing is the sentence: FR-012 requires the missing-role sentence for it.
- **Decision (ADR-F015-03, CR-F015-03 part B; proposal for the architect and security lead at G3)**: the same bound
  function answers a **second yes or no**, `HasHiddenLinksWithoutRole`: does this interaction have a link in use that the
  caller may not read **and** that has no role? The confirm then checks, in this order:
  1. missing role: a visible link with no role, a shown pending suggestion (FR-012 a), or `HasHiddenLinksWithoutRole`
     (FR-012 b) → F-016's sentence "Each person needs a role before you can confirm. Add the missing roles.";
  2. any other hidden link (`HasHiddenLinks`) → F-016's hidden-people sentence, unchanged;
  3. F-016's internal and external person rules, unchanged.
- **Same conditions as ADR-F016-09**: yes or no only; each call logged; the security lead reviews the Dataverse rule;
  a person tests it in sandbox; until then the connector does not ask outside simulated mode and the confirm is refused
  there as unavailable. No service identity.
- **What it reveals**: the owner learns that a link they cannot read lacks a role, which is what FR-012's sentence must
  say anyway; no name, count or id.
- **Alternatives**: a service identity (refused at F-016's PR gate); dropping case (b) (offered by the spec's reviewer
  note; not taken because G2 kept it); answering the hidden-people sentence (does not meet FR-012's "one same sentence").

## R-10 — OI-F015-07: keeping a suggestion entry from naming a hidden person, for every reader

- **Observed**: `srih_aisuggestion` holds `targetRecord`, `field`, `suggestedValue` (text), `sources`, `action`, `user`,
  `time`, and takes its access from the target record alone (`x-scope-rule: child-of:<target record>`;
  `table-rules.ts:45`). Nothing in the row says which person it names, so the store cannot hide it from a reader who may
  open the interaction but not the person. Reports, exports and AI sources read the store, not the backend.
- **Decision (ADR-F015-04, CR-F015-03 part A; proposal for the architect, security lead and compliance owner at G3)**:
  - a role suggestion is a row with `field: "roles"`, a new lookup column **`suggestedPerson`** (uuid, general,
    required when `field` is `roles`), and `suggestedValue` = the suggested role id;
  - new store rule **RS-21**: a row with `suggestedPerson` set takes **the stricter sensitivity and the shared scope, or
    both scopes, of its target record and that person**, as a link does (RS-03); it is hidden with its target when the
    target is another user's draft (as RS-20 hides links). It refuses a create with `field` `roles` and no person, a
    later change of `suggestedPerson` or `targetRecord`, and a change to an outcome already recorded;
  - **RS-21 holds after a scope change** (review B1): the existing action `srih_ChangeScopeAndSensitivity` treats a
    suggestion as a child of its target only (`scope-change.ts` `childrenOf`, `applyMove`, **Observed**). It is changed
    to re-set by RS-21 every suggestion whose **target or `suggestedPerson`** is the record that moves, in the same
    transaction, pending or decided. The real action is part of DEC-F015-03;
  - the backend also checks, as the user, that the person opens before it shows a suggestion (defence in depth, and the
    only check in simulated mode that the mock does not copy wrongly).
- **Why a store rule**: only the store binds every reader, including report and AI sources that F-027 and F-028 build
  later (constitution P7). A backend-only filter would bind only the backend's own doors.
- **Effect on F-020**: F-020 writes `suggestedPerson` when it creates a role suggestion (OI-F015-06 carried to F-020).
- **Records mock**: RS-21 copied into `record-rules.ts` as an early warning (NFR-INT-11); the real rule is reviewed by
  the security lead before it is built (same pattern as ADR-F016-09), recorded as **DEC-F015-03**.
- **Alternatives**: backend-only check (rejected: does not bind reports and AI sources); encode the person in
  `suggestedValue` text (rejected: the store cannot use text for access); a separate suggestion table per field
  (rejected: a second log, against FS 5.2's one `srih_aisuggestion`).

## R-11 — When a suggestion is shown, and reading the AI settings (FR-014, FR-015)

- **Decision**: a pending role suggestion is **shown** to the reader only when all hold: the target is a Draft the
  reader owns (F-016's draft rule); the reader may open the suggested person (read as the user); the draft has no active
  link for that person (FR-014, Story 5 sc. 10); the "people" and "roles" field modes are not `off`; the all-AI switch is
  on. Field modes are read from F-019's `srih_aifieldmode` rows for table `capture-item`, columns `people` and `roles`
  (`ai-enabled-fields.ts`; `ai-controls-routes.ts` `fieldModeRow`, default `suggest` when no row is set, **Observed**);
  the switch through `readAiSwitch` (`ai-switch.ts`, **Observed**).
- **At most `cap` are shown** (review B4; derivation in R-12 "Size"): of those that pass, the first `cap` by suggestion
  id. The rest stay pending, are not shown, and come up after the next save.
- **Fail closed**: when the settings cannot be read, `listRoleSuggestions` answers 503 (nothing shown, retry); a save or
  confirm that would need to know whether a suggestion is shown answers 503 and changes nothing (FR-016 "no change is
  lost").
- **Retired or wrong-side suggested role**: shown as a row with no role pre-filled and no "AI suggested" mark
  (`role: null` in the reply). The allowed-role rule is F-016 FR-015's (`role_side_mismatch`, `retired_value` checks in
  `interaction-references.ts`), reused, not repeated.
- **Reuse**: F-019's field-mode row reader is a module function today; CR-F015-05 exports it unchanged (additive).

## R-12 — How a save acts on suggestions (FR-011, FR-014)

- **Decision (ADR-F015-05, CR-F015-01 part C)**: `updateInteraction` (draft only) accepts two additive inputs:
  `LinkInput.suggestion` (the id of the shown suggestion a row came from) and `InteractionChange.rejectedSuggestions`
  (ids of shown suggestions whose rows the user removed). The door, inside F-016's `once()`:
  1. reads the shown pending suggestions of the stored draft (R-11);
  2. refuses 400 `people` with F-016's form sentence "Every person needs a role. Choose a role or remove: (names)."
     when a shown suggestion is neither on a row (`suggestion`) nor rejected — the names are of people the user may open,
     by construction (reason `suggestion_not_decided`);
  3. refuses 400 `people` with one body, naming nothing (reason `suggestion_not_shown`), when a sent suggestion id is
     not a shown pending suggestion of this draft; **is on a row for a different person; is on two rows; or is both kept
     and rejected**; or `suggestion` or `rejectedSuggestions` is sent to `createInteraction` or on a confirmed
     interaction. These checks run on the rows **as sent**, before F-016 folds rows with the same person and role into
     one (`peopleOf`), which would otherwise lose a suggestion id;
  4. works out each row's **role source** itself: `ai-confirmed` when the row's role equals the suggested role,
     `user` otherwise; the body never carries a role source (FR-014 "AI confirmed MUST NOT be recorded without a shown
     pending suggestion");
  5. writes, in **one change set** with F-016's link writes: each new link with its role source, and on each shown
     suggestion `action` (`accepted`, `edited`, `rejected`), `user` (the signed-in hub user) and `time`. **The backend
     sets `time`** from its own clock: `srih_time` is a writable column that no store rule sets. All or none (FR-014
     "saved together or not at all").
- **Retry after a lost store reply**: if the change set applied and its reply was lost, the same send finds those
  suggestions decided. When this key was already sent (`wasSent`, read before the checks), a refusal from steps 2 and 3
  answers **`outcome_unknown`**, as F-016 does for a moved version (`interaction-write-doors.ts` `sentBefore`), never
  400. If the earlier send wrote nothing, the suggestions are still pending and the retry saves normally.
- **Two rows, one pair (P-11)**: rows with the same person and role become one link (F-016 pairs by person and role,
  `linkWrites`); its role source is `ai-confirmed` when any of those rows accepted its suggestion unchanged; each
  suggestion still gets its own outcome.
- **Unchanged pairs keep their source**: F-016 writes nothing for a kept pair (`linkWrites`, **Observed**), so an
  `ai-confirmed` link stays so (Story 5 sc. 8).
- **Size: how many suggestions are shown** (review B4; plan feedback 1). The change set limit is 60 writes
  (`MOST_WRITES`) and now counts suggestion updates. FR-011 is unchanged (every shown suggestion is decided in one save;
  no partial save), so the number **shown** is capped such that this save always fits:

  | Part of one save that decides every shown suggestion | Most writes |
  |---|---|
  | the interaction row | 1 |
  | topics: up to 10 taken off and 10 put on (`MOST_TOPICS`) | 20 |
  | each link the draft already holds, kept (date moved) or removed | 1 each: `K` |
  | extra for a held link with no role, which must be given a role or removed (archive, then create) | 1 each: `K0` |
  | each shown suggestion: its link and its outcome | 2 each |

  So `cap = max(0, floor((60 - 1 - 20 - K - K0) / 2)) = max(0, floor((39 - K - K0) / 2))`, where `K` and `K0` are
  counted over the stored draft's links as the owner reads them. With no link or one link the cap is **19**. It also
  keeps the form inside F-016's 40 people rows (`K + cap ≤ 40`). One function in `role-suggestions.ts` applies it, so
  the list, the save and the confirm see the same set.
  - More pending than the cap: after the save, the next load shows the next ones and a confirm waits for them (they are
    then shown). The reply's `more` tells the form (W-21).
  - A draft with 38 or more links has a cap of 0: its suggestions are never shown and block nothing.
  - Hand-added people or role changes in the same save can still pass 60. F-016's sentence "That is too many changes to
    the people at once. Save some of them first, then make the rest." then has a way out: save the suggestion decisions
    alone first, which always fits.
  - The spec's terms say a suggestion is shown "only while" its conditions hold; the cap is one more condition, so
    `spec.md` is not changed.

## R-13 — The automated check that every list carries the lens (FR-005)

- **Decision (ADR-F015-06)**: `tests/system/role-lens-coverage.test.ts`, run by `npm test`, has two parts:
  1. **Contract part**: **every served read door carries `x-srih-role-lens`**. The test needs no knowledge of what a
     reply holds: a read door is every operation in the served contracts (`scripts/local-system/served-contracts.ts`)
     that is a `get`, or a `post` not declared `x-srih-door-kind: write`. The value is `required` (and the door accepts
     the two query parameters or `lens` in the body), `served-by:<operationId>` (an "All contexts" read, such as
     F-014's `getPersonRecord`, whose filtered form is the named door), `not-a-list` with a reason, or
     `no-six-type-records`. A missing marker fails and names the operation. Every existing door's value is listed in
     CR-F015-02 part C.
  2. **Screen part**: the started web app, in simulated mode, renders each registered route of the inventory
     (`scripts/list-routes.ts`) with a recording client; any page that calls a `required` operation must show the
     element `data-testid="role-lens"`. A miss fails and names the route.
  The exclusions of R-04 are a named constant in the test (`LENS_EXCLUDED_SURFACES`), with the reason per entry.
- **Proof the check works** (SC-005): a fixture contract with a six-type list door **that has no marker** makes it fail,
  naming the door; so does a fixture page that calls a `required` door and shows no lens; a fixture with the lens **and**
  its own role filter passes.
- **What it cannot catch**: a door wrongly marked `no-six-type-records`. The marker is one reviewed line in the contract.
- **Later lists** (F-021 to F-024, F-026) are caught by part 1 as soon as their contract is served.

## R-14 — OI-F015-05: does the pack have room for the new cases

- **Observed**: SYN-CHK-08 is run by `npm run reconcile` (`data/synthetic/reconcile-local-pack.ts`), which counts the
  **pack's interaction items** (`generated/pack.json`, target 150, relative 5%) and the role split over those items'
  links (`local-required-values.json`, `S-ROLE-*`, tolerance "5-percentage-points-floor-one"). Feature seed steps add
  seed rows that the reconcile does not count: F-014's register plan (4 interactions) and F-016's interaction plan (37
  planned interactions, `config/interaction-plan.json`), both merged with the reconcile passing.
- **Decision**: F-015 adds its cases by a seed step of the same kind (`data/synthetic/role-lens-items.ts`), **reusing**
  existing items wherever FR-018 allows, and adds **exactly 7 interactions, six Draft and one Confirmed** (data-model
  §5). The pack's
  150 items are unchanged, so the Local counts still reconcile; and even if a reviewer counts F-015's 7 new rows against
  150, the result (157) stays within FR-020's limit. OI-F015-05 is closed by this count; no stop is needed.
- **All six types are in the seed** (**Observed**, pack 2.12.0 `sys-006.json`: 213 interactions, 34 commitments, 132
  issues, 18 risks, 1 document, 6 positions), so no record is added for FR-018 item 1 and **DEC-F015-04 is closed**.
- **Role split of FR-018 item 1**: computed over the stakeholder-role links on **all records this step creates**, of any
  type: exactly 20 such links, Policy setter 7, Customer / developer 6, Owner 3, Regulator 4 (35/30/15/20, so Owner is
  15%, inside 14.25% to 15.75%). The records created are the 7 interactions and, only if no record without a link can be
  reused for item 9, one document with no link (it adds no link). If a later change makes the step create a record that
  has links, those links come **out of** the 20, never on top: the interactions carry fewer. A unit test counts the
  links on every record the step creates.
- **Links added to existing items** (data-model §5 gives the rule): taken only from items that no earlier answer key or
  plan asserts anything about. **Observed**: 27 confirmed meetings, 9 external people, and at least one commitment,
  issue, risk, document and position are named by none of F-016's, F-014's and F-051's keys and plans. The access answer
  key and F-048's `answer-key.json` name every item; they give who may open an item and facts of `pack.json`, neither of
  which an added link changes.

## R-15 — The lens and a list's own role filter (FR-022)

- **Decision**: both apply (AND). F-016's `TimelineFilters` "Clear all filters" clears the timeline's own filters only
  (its `onClearAll` handler owns only `TimelineFilterValues`, **Observed**); the lens state lives in
  `role-lens-session.tsx`, which that handler does not touch. The lens is cleared only by "All contexts", by "Any" in a
  group, by the empty state's "Show all contexts" (the same action) and by signing out.
- **F-023**: its register's own role filter will combine the same way when F-023 builds its list (FR-005 check).

## R-16 — Do the person page's count tiles follow the lens

- **Decision (PROPOSAL, P-12, product owner at G3)**: yes. The tiles "Commitments", "Issues", "Risks" count the
  linked-activity lists of the same page (`PersonRecordPage.tsx:126-128`, `OrganisationRecordPage.tsx:76`, **Observed**),
  and FR-006 says totals and counts on a filtered list are those of the filtered results. When a role is chosen each
  tile shows the filtered number and the words "with the chosen role". Roles seen, the header, details and owners stay
  unfiltered (FR-004, P-02).
- **Alternative**: tiles stay unfiltered (they could be read as "header facts"). Rejected as the default because the
  same page would show "Commitments 5" beside a list of 2 with no explanation.

## R-17 — Performance and the store-call budget

- **Decision**: no long speed run in this feature (owner standing rule, 7 Dec 2026; `WVR-PERF-01`, on the base). The
  plan sets a store-call budget per door (`nfr-verification-plan.md`), checked by a system test that counts calls on the
  records mock. The 3-second target (NFR-001) is measured in the one end-to-end pass before F-036.
- **Bundle**: the lens is one small component on pages that are already lazy (register, interactions); it is not added
  to the first load (`register-home-cards-lazily` note; the web first load is near its budget). The bundle-size check is
  run explicitly at implement.

## R-18 — Pictures for P21

- **Decision**: pictures at **1440 × 900** and **390 × 844** (design system §11), light theme for every state, dark and
  contrast for the person page with a role chosen; states listed in `contracts/role-lens-ui.md` §6. Captured with the
  existing Playwright set-up (`tests/e2e/`), a new spec `role-lens-screenshots.spec.ts`, script
  `test:e2e:shots-role-lens`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `.specify/memory/constitution.md` on `b97e7df` | 1.5.0 | `78ee5719561f` |
| `specs/016-interaction-history/spec.md` on `b97e7df` | merged | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` on `b97e7df` | merged | `5e1481453895` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` on `b97e7df` | merged | `8b321ef30e59` |
| `specs/016-interaction-history/architecture/ADR-F016-09-hidden-links-asked-of-the-store.md` on `b97e7df` | accepted with conditions | `516ac85d50a0` |
| `services/bff/src/api/interaction-write-doors.ts` on `b97e7df` | F-016 as merged | `7354efe50404` |
| `services/bff/src/interactions/confirm-rules.ts` on `b97e7df` | F-016 as merged | `30d2ed85b5e1` |
| `services/bff/src/interactions/interaction-entry-kind.ts` on `b97e7df` | F-016 as merged | `f113060e87c5` |
| `mocks/record-store/hidden-links.ts` on `b97e7df` | CR-F016-09 as merged | `ac2d20e1f5c9` |
| `services/bff/src/register/linked-records.ts` on `b97e7df` | F-014 | `a95408f0f867` |
| `services/bff/src/assistant/ai-enabled-fields.ts` | F-019 | `1039f9c766fc` |
| `services/bff/src/assistant/ai-controls-routes.ts` on `b97e7df` | F-019 | `2ab3ab8bf230` |
| `apps/web/src/shared/shell/browser-marks.ts` on `b97e7df` | F-050/F-051 | `5454738a1155` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | F-005 | `794b91763cd9` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 | `dba4ef3861ef` |
| `packages/canonical-model/table-rules.ts` | F-005 | `687b687344ae` |
| `data/synthetic/reconcile-local-pack.ts` on `b97e7df` | F-048 | `7425602d6e6e` |
| `data/synthetic/config/interaction-plan.json` on `b97e7df` | pack 2.12.0 | `d3cc62b9439d` |
| `design/design-system.md` on `b97e7df` | version 2 | `36081df7bf72` |
| `docs/architecture/architecture.md` on `b97e7df` | base | `a973dedd96a9` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `services/bff/src/timeline/entry-kinds.ts` | at `9c46ed07` | `3ff081dad527` |
| `services/bff/src/timeline/timeline-merge.ts` | at `9c46ed07` | `53f7c0091e75` |
| `services/bff/src/api/record-doors.ts` | at `9c46ed07` | `0b0df4a4d62e` |
| `services/bff/src/api/interaction-removed-door.ts` | at `9c46ed07` | `3de52b6570b8` |
| `services/bff/src/access/record-facts.ts` | at `9c46ed07` | `0e842095ced9` |
| `services/bff/src/api/scope-change-route.ts` | at `9c46ed07` | `3d62ef543739` |
| `mocks/record-store/scope-change.ts` | at `9c46ed07` | `d2655eff3c31` |
| `mocks/record-store/record-rules.ts` | at `9c46ed07` | `03e55f788f7e` |
| `mocks/record-store/draft-rule.ts` | at `9c46ed07` | `096db9c38304` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | at `9c46ed07` | `9a50350e572b` |
| `apps/web/src/shared/records/RecordList.tsx` | at `9c46ed07` | `eff9e1ebe0e3` |
| `scripts/local-system/served-contracts.ts` | at `9c46ed07` | `93485e072376` |

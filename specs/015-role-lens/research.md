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
  under what an agent may never do. Bringing the base into the branch is therefore a person's or the coordinator's step:
  **DEC-F015-01** (owner: coordinator; before `/speckit.tasks`, at the latest G4).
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
| LS-06 | F-013 proving list, issue (simulated mode only) | `/framework/records/issue` | issue | none | `listRecords` + lens parameters |
| LS-07 | F-013 proving list, commitment (simulated mode only) | `/framework/records/commitment` | commitment | none | `listRecords` + lens parameters |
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
- **Alternatives**: two query parameters on `getPersonRecord` (rejected: one reply would mix filtered lists with an
  unfiltered Roles seen, and every lens change would reload the header); filtering in the browser (rejected: the 100
  cut happens in the backend, so the browser would filter a cut list, breaking SC-001).

## R-06 — How the lens works on paged lists (removed list, proving lists)

- **Decision**: for `listRemovedInteractions` and `listRecords` (six-type tables only) the door first works out the
  **matching set** with `lens-match.ts`: it reads, as the user, the links holding each chosen role (`listRecords("link",
  {where: {role}})`, pages of 100, at most 5,000 links per role, the same read ceiling F-016 uses for the removed list),
  keeps those whose artefact is of the list's table, and intersects the sets of the two groups. The list's own query then
  runs over that set (`listIn(table, "id", …)` in chunks of 100), sorted and paged by the list's own rules. Paging is
  applied after the lens (FR-004). When a role holds more than 5,000 visible links the reply says the list is incomplete
  (`complete: false` on the removed list; `RoleLensIncomplete` note on `listRecords`).
- **Store calls**: role links ≤ 50 pages per chosen role (≤ 100 for a pair) plus ≤ 1 page per 100 matching ids.
  Measured in the end-to-end pass (WVR-PERF-01).
- **Alternatives**: a new CON-08 list option `linkedRoleIn` (rejected now: a store contract change for two lists that
  exist in simulated mode or are small; revisit with F-021 to F-024 if their lists need it, recorded as OI-F015-08).

## R-07 — Where the chosen role is kept (FR-007)

- **Decision**: in the browser, as a **session mark** in `apps/web/src/shared/shell/browser-marks.ts` (key
  `srih.roleLens`, JSON `{"internalRole": uuid|null, "externalRole": uuid|null}`). That module already keeps
  session-only marks in `sessionStorage` and clears them all at sign-out (`SESSION_MARK_KEYS`, `clearSessionMarks`,
  **Observed**); MSAL's sign-out also calls `sessionStorage.clear()` (`msal-client.ts:138`, **Observed**). A shared
  React context, `apps/web/src/shared/role-lens/role-lens-session.tsx`, reads the mark once and gives the choice to every
  surface.
- **Effects**: the choice stays while the user moves between pages and on a reload in the same tab; it is never sent
  to the backend except as the two lens parameters of a list read, never stored on a record, never shared with another
  user (per-tab, per-browser storage). A role id that the next `getRoleLensChoices` no longer offers is dropped from
  the mark (it would otherwise filter on a role the user cannot see named).
- **Alternatives**: React state only (rejected: lost on reload, which users would read as "the filter cleared itself");
  the address (rejected: shared by copying a link, which FR-007 forbids); a server-side preference (rejected: a stored
  per-user setting, which FR-007 forbids).

## R-08 — Which roles the lens offers (FR-003)

- **Decision**: a new read door `getRoleLensChoices` (`GET /api/v1/role-lens/choices`) returns, per side, the active
  roles in their configured order (F-014 FR-026 `role` reference list with `side`, CR-F016-07), then each retired role
  of that side that **a link the user may open** still holds, marked `retired: true`. The second part asks the store,
  as the user, for one link per retired role (`pageSize: 1`); the seed holds one retired role, so this is one call.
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
    target is another user's draft (as RS-20 hides links);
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
  3. refuses 400 `people` with one body, naming nothing, when a sent suggestion id is not a shown pending suggestion of
     this draft (reason `suggestion_not_shown`), or `suggestion` is sent to `createInteraction` or on a confirmed
     interaction;
  4. works out each row's **role source** itself: `ai-confirmed` when the row's role equals the suggested role,
     `user` otherwise; the body never carries a role source (FR-014 "AI confirmed MUST NOT be recorded without a shown
     pending suggestion");
  5. writes, in **one change set** with F-016's link writes: each new link with its role source, and on each shown
     suggestion `action` (`accepted`, `edited`, `rejected`), `user` (the signed-in hub user) and `time` (the store's
     now). All or none (FR-014 "saved together or not at all").
- **Two rows, one pair (P-11)**: rows with the same person and role become one link (F-016 pairs by person and role,
  `linkWrites`); its role source is `ai-confirmed` when any of those rows accepted its suggestion unchanged; each
  suggestion still gets its own outcome.
- **Unchanged pairs keep their source**: F-016 writes nothing for a kept pair (`linkWrites`, **Observed**), so an
  `ai-confirmed` link stays so (Story 5 sc. 8).
- **Size**: the change set limit of 60 writes (`MOST_WRITES`) now counts suggestion updates too. One interaction write,
  up to 40 link writes and up to 40 suggestion writes can exceed 60; a save over 60 is refused with F-016's sentence
  "That is too many changes to the people at once. Save some of them first, then make the rest.", unchanged, and
  nothing is written. The Local pack's largest captured draft needs 9 writes (data-model §5).

## R-13 — The automated check that every list carries the lens (FR-005)

- **Decision (ADR-F015-06)**: `tests/system/role-lens-coverage.test.ts`, run by `npm test`, has two parts:
  1. **Contract part**: every read operation in the served contracts (`scripts/local-system/served-contracts.ts`) whose
     reply holds records of the six types must carry `x-srih-role-lens`: `required` (and accept the two query
     parameters or `lens` in the body), `served-by:<operationId>` (an "All contexts" read, such as F-014's
     `getPersonRecord`, whose filtered form is the named door), or `not-a-list` with a reason. A missing marker fails
     and names the operation.
  2. **Screen part**: the started web app, in simulated mode, renders each registered route of the inventory
     (`scripts/list-routes.ts`) with a recording client; any page that calls a `required` operation must show the
     element `data-testid="role-lens"`. A miss fails and names the route.
  The exclusions of R-04 are a named constant in the test (`LENS_EXCLUDED_SURFACES`), with the reason per entry.
- **Proof the check works** (SC-005): a fixture contract and page with a six-type list and no lens make it fail; a
  fixture with the lens **and** its own role filter makes it pass.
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
- **Role split of FR-018 item 1**: computed over the stakeholder-role links on the records this step creates (its 7
  interactions), relative 5%: the step writes exactly 20 such links, Policy setter 7, Customer / developer 6, Owner 3,
  Regulator 4 (35/30/15/20), and a unit test checks it.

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

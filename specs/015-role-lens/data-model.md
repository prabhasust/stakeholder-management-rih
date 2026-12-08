# Data model: Role lens (F-015)

**Stage**: plan (Phase 1). Names follow the canonical model (`packages/canonical-model/schemas/`) and the glossary.
Identifiers are spelled once, as in §7, in this file, `plan.md` and `contracts/`.

## 1. Reused entities, unchanged

| Entity (table) | Fields this feature reads or writes | Source |
|---|---|---|
| Link (`srih_link`, canonical `link`) | `person`, `artefact` (`<table>:<id>`), `linkType`, `role`, `roleSource` (`user`, `ai-confirmed`), `linkDate`, `state`; scope and sensitivity set by the store (RS-03) | F-005 `link.schema.json`; FS 5.2 |
| Role (`srih_role`, reference list `role`) | `name`, `side` (`stakeholder`, `client`), `active`, `order` | F-005; F-014 FR-026; CR-F016-07 (`side` on `ReferenceValue`) |
| Interaction (`srih_interaction`) | `status` (`draft`, `confirmed`), `responsiblePerson`, `interactionType`, `state`, `removal` | F-016 data-model |
| Person (`srih_person`) | `personType` (`internal`, `external`), scope, sensitivity | F-014 |
| AI field mode (`srih_aifieldmode`) | `table` = `capture-item`, `column` in (`people`, `roles`), `mode` (`off`, `suggest`; `auto` refused) | F-019 |
| AI switch (setting) | on or off | F-019 `ai-switch.ts` |

No field is added to Link, Role, Interaction or Person. Every link still has exactly one role on create (RS-04,
unchanged); the hub never creates a link without a role (FR-011).

## 2. AI Suggestion, used for a role suggestion (changed by CR-F015-03 part A)

Table `srih_aisuggestion`, canonical `ai-suggestion`. One row proposes **one person in one role on one interaction**.

| Field | Type | Data class | Rule |
|---|---|---|---|
| `targetRecord` | text ≤ 300 | general | `interaction:<id>` of a Draft interaction when created |
| `field` | text ≤ 100 | general | `roles` for a role suggestion (this feature reads only these rows) |
| `suggestedPerson` | uuid, lookup to `srih_person` | general | **New (CR-F015-03 A)**. Required when `field` is `roles`. Drives RS-21 |
| `suggestedValue` | text ≤ 4,000 | by target field (`roles`: general) | The suggested role id (uuid as text) |
| `sources` | text ≤ 4,000 | general | Written by F-020; not read here |
| `action` | `accepted`, `edited`, `rejected` or null | general | Null while **pending** |
| `user` | uuid | general-personal | The hub user who acted; null while pending |
| `time` | date-time | general | When they acted; **set by the backend** in the save (no store rule sets it); null while pending |

**Access (RS-21, new)**: a row with `suggestedPerson` set takes the stricter sensitivity of its target and that person,
and their shared scope or both scopes, as a link does (RS-03). It is hidden with its target when the target is another
user's draft (as RS-20 hides a link). A reader who may open the interaction but not the person does not see the row.

**RS-21 on writes**: refused (400 `SRIH:RS-21:<column>`) are a create with `field` `roles` and no `suggestedPerson`, a
change of `suggestedPerson` or `targetRecord` after the create, and any change of `action`, `user` or `time` once
`action` is set.

**RS-21 on a scope or sensitivity change** (F-006's `srih_ChangeScopeAndSensitivity`): every suggestion whose target
**or** `suggestedPerson` is the record that moves is re-set by RS-21 from both ends as they now are, in the same
transaction, whether it is pending or decided. The reply's `ChildrenReset` and the log entry count each such row once.

### States

```text
pending (action null) --save: row kept with the suggested role--------> accepted   (link created, roleSource ai-confirmed)
pending              --save: row kept with another role-------------> edited     (link created, roleSource user)
pending              --save: row removed (rejectedSuggestions)-------> rejected   (no link)
pending              --not shown (I-SUG-2) and never acted on--------> pending    (forever; no outcome is ever recorded)
accepted | edited | rejected : final; never changed again (RS-21 refuses it)
```

**Shown** (derived, never stored; FR-014 and FR-015). A pending role suggestion is shown to reader U only when all hold:

| # | Condition | Checked by |
|---|---|---|
| S1 | the target is a Draft and U is its `responsiblePerson` | F-016's draft rule (CR-F016-02 A; RS-20) |
| S2 | U may open `suggestedPerson` | read as U through CON-08 (and RS-21 in the store) |
| S3 | the draft has no active link for `suggestedPerson` | links read as U |
| S4 | the field modes `capture-item.people` and `capture-item.roles` are not `off`, and the AI switch is on | F-019 settings, read as U |
| S5 | it is among the first `cap` by suggestion id of those passing S1 to S4, where `cap = max(0, floor((39 - K - K0) / 2))`, `K` the draft's links U reads and `K0` those with no role (research R-12 "Size") | `role-suggestions.ts` |

When the suggested role is not one F-016 FR-015 allows for that person (wrong side or retired), the suggestion is still
shown as a row, with `role: null` (no pre-filled role, no "AI suggested" mark; Story 5 sc. 9).

### Invariants

- **I-SUG-1**: no link is created from a suggestion except by a save in which U kept the row (FR-014, BRU-02).
- **I-SUG-2**: a suggestion that is not shown blocks no save and no confirm, and gets no outcome.
- **I-SUG-3**: `roleSource = ai-confirmed` only when the row's role equals the shown suggestion's role for the same
  interaction and person; the backend derives it, the body never sends it.
- **I-SUG-4**: the link writes and the outcome writes of one save are one change set: all or none.
- **I-SUG-5**: no surface gives `suggestedPerson` or the suggested role to a reader who may not open the person
  (constitution P7; RS-21 in the store; S2 in the backend).

## 3. Role lens choice (browser only)

| Field | Type | Meaning |
|---|---|---|
| `internalRole` | uuid or null | the chosen client-side role ("Internal role" group); null is "Any" |
| `externalRole` | uuid or null | the chosen stakeholder-side role ("External role" group); null is "Any" |

Kept as the session mark `srih.roleLens` (JSON) in `sessionStorage` through `browser-marks.ts`; cleared at sign-out by
`clearSessionMarks` and by MSAL's `sessionStorage.clear()`. Both null is **"All contexts"**. Never stored on a record,
never sent to the backend except as the lens parameters of a list read (§4) and of `getRoleLensChoices`, never visible
to another user. A chosen role that is retired stays in the mark until the user clears it (spec Edge Cases); only an id
that is no role at all is removed.

## 4. The lens rule

- **I-LENS-1 (match)**: record R of the six types matches the choice when (`internalRole` is null or some link on R that
  U may open holds `internalRole`) **and** (`externalRole` is null or some link on R that U may open holds
  `externalRole`). The two may be different links. A link with no role, a pending suggestion and a link U may not open
  never make R match (FR-001).
- **I-LENS-2 (filter, not a wall)**: with both null the list equals the list without the lens (FR-009). The lens is an
  extra condition on a list door; it never adds a record, never changes a decision of F-006 and is not applied to a
  record read by id.
- **I-LENS-3 (before any cut)**: the lens is applied before the 100-per-type cut of a linked list, before a list is
  split into pages, and before any count or total is worked out (FR-004, FR-006).
- **I-LENS-4 (side)**: `internalRole` must be a role whose `side` is `client` and `externalRole` one whose side is
  `stakeholder`, active or retired; else the door answers 400 naming the parameter (`role_side_mismatch`); an id that is
  no role is 400 `not_on_list`.
- **Wire form**: on GET doors two query parameters `internalRole` and `externalRole`; on the POST reads `getTimeline`
  and `searchRecords` the body property `lens: {internalRole, externalRole}` (schema `RoleLensChoice`).
- **Timeline kinds**: with a lens set, only entry kinds that declare `supportsLens: true` add entries.

### Lens choices offered (FR-003)

Per side: active roles in `order`; then each retired role of that side that at least one link U may open holds,
`retired: true`. The user's currently chosen role of that side is always included, held by a link or not. The reply never
says how many links hold a role.

## 5. Synthetic pack: the F-015 seed step (pack 2.13.0)

Made by `data/synthetic/role-lens-items.ts` from `data/synthetic/config/role-lens-plan.json`, after
`data/synthetic/role-lens-answer-key.ts` has written `data/synthetic/answer-key/role-lens-answer-key.json` (generation
log order: answer key, then items; SYN-KEY-01). Seeded into SYS-006 only (`data/synthetic/seeds/sys-006.json`).
Persons come only from the cast; no new person. Seeded users are F-016's test-user profiles
(`config/interaction-plan.json` `testUserProfiles`).

### New interactions (exactly 7: six Draft, one Confirmed; R-14)

| Key | Owner (profile) | Type | People and roles (links) | Pending role suggestions | FR-018 item |
|---|---|---|---|---|---|
| RL-DRAFT-SUGGEST-READY | network-cleared | meeting | internal (client role), 1 external (stakeholder role) | 1 shown (Regulator, external person not yet linked) | 6 |
| RL-DRAFT-HIDDEN-ROLELESS | network-cleared | meeting | internal (client role), 1 external (stakeholder role), **1 link with no role to a Retail-facing person** (seed only) | none | 6 |
| RL-CAPTURE-TWO-ROLES | network-cleared | email | internal (client role) | person A: Policy setter and Regulator (two rows); person B: Customer / developer | 7 ("two roles in one email") |
| RL-CAPTURE-ACTIONS | network-cleared-2 | email | internal (client role) | 4 people: one to accept, one to change, one to remove, one to leave | 7 |
| RL-CAPTURE-NOT-ALLOWED | network-cleared-2 | email | internal (client role), 1 external | retired role for person C (test picks another: `edited`); client role for external person D (wrong side; test removes: `rejected`) | 7 |
| RL-CAPTURE-LINKED-HIDDEN | network-cleared | email | internal, external person E (Owner) | person E: Regulator (already linked: not shown); Retail-facing person F (owner may not open: not shown) | 7 |
| RL-CAPTURE-OUTCOME-HIDDEN | network-cleared | email, Network, general; **confirmed** after its seed outcome | internal, **Network person G at sensitivity sensitive** (Owner, `ai-confirmed`) | person G: Owner, `action: accepted`, `user` network-cleared | 7 (G2 condition: the owner is cleared for G; reader **network-general** may open the interaction, not G) |

G is a Network person the owner may open, so the recorded acceptance is one the hub can produce (S2); the reader,
cleared to general only, may open the interaction and neither G, G's link nor the suggestion row (the row is sensitive
by RS-21).

**Split (FR-018 item 1)**: the stakeholder-role links on **all records this step creates** number exactly 20, split
Policy setter 7, Customer / developer 6, Owner 3, Regulator 4 (35%, 30%, 15%, 20%), balanced by the generator with extra
external links on the 7 interactions. A record added with links (none is planned: research R-14) takes its links out of
these 20, never on top, so Owner stays 15% (allowed 14.25% to 15.75%). The one record that may be added, a document with
no link for item 9, adds none.

### Links added to existing items (no new record)

**How the items are chosen, so that earlier answer keys stay true** (FR-018 last paragraph):

1. A record or person is **eligible** only when neither its item id nor its record id appears in the answer key or the
   plan of F-016 (`interaction-*`), F-014 (`register-*`) or F-051 (`design-system-*`), and, for a person, their
   organisation and its parents are not a subject of those keys (their roll-up pages would change).
2. Every added link joins an eligible record to an eligible external person, with both ends open to `network-cleared`
   unless the case says otherwise. The generator takes the eligible items in item-id order, so two builds agree.
3. `pack.json` items are not edited (the links are seed rows of this step), so SYN-CHK-08 and F-048's `answer-key.json`
   are unchanged; an added link changes no record's scope or level, so the access answer key holds.
4. The step fails, naming the case, if too few items are eligible. A test asserts rule 1 for every added link, and the
   earlier answer-key suites run unchanged.

**Observed** at plan time (pack 2.12.0, rule 1 without the organisation condition): 27 eligible confirmed meetings, 9
eligible external people (5 of them Network), and eligible commitments (11), issues (120), risks (8), documents (1) and
positions (6). The organisation condition is checked by the generator.

| Key | What | FR-018 item |
|---|---|---|
| RL-ROLES-ON-TYPES | one link in each stakeholder role on one existing eligible record of each six types (all six are in the seed) | 1 |
| RL-TWO-ROLES-MEETING ×6 | six eligible confirmed meetings: an eligible person holds two stakeholder roles (the second link, or both, added) | 2 |
| RL-THREE-ROLES | one more eligible confirmed meeting where one eligible person holds three roles | 2 |
| RL-MULTI-ROLE-PEOPLE | at least 4 people hold two or more roles across their history (met by the cases above; checked) | 2 |
| RL-CLIENT-ROLES | internal people linked in two client roles: the existing placeholder "Distributor" and one more placeholder client role named in `role-lens-plan.json` under WVR-002, labelled "(placeholder)" | 3 |
| RL-RETIRED-ROLE | a link in the seed's retired stakeholder role on a confirmed record network-cleared may open | 4 |
| RL-SCOPE-SPREAD | Regulator links on records in both scopes and at each sensitivity; a Retail-facing record with a canary phrase and a Regulator link; RL-HIDDEN-ONLY-LINK: a Network record network-cleared may open whose only Regulator link is to a Retail-facing person | 5 |
| RL-ROLES-SEEN-DIFF | person B holds Owner on a confirmed meeting where person C holds Regulator | 8 |
| RL-NO-LINK | a record of the six types with no person link: an existing one is reused; else one document is added with no link, titled under WVR-002 (the seed's one document has a link, **Observed**) | 9 |
| RL-MIXED-TYPE | one person's linked commitments: some with a Regulator link, some without | 10 |

Reused from F-016's seed step (with a new answer-key entry, no new item; FR-018 last paragraph): the draft with a
visible link with no role; a draft with every role set and the person conditions met; a draft with every role set and
no external person, of a type that is not "internal only"; another user's draft holding a role.

**Limits outside the pack**: `data/synthetic/role-lens-volume.ts` makes, at test time and in memory, 101 records of one
type with the chosen role for one person and 301 people for one organisation (FR-004 cut tests). Not written to any seed.

### Largest change set in the pack

RL-CAPTURE-TWO-ROLES saved with all rows kept: 1 interaction write + 3 link writes (A twice, B) + 3 suggestion writes =
7; RL-CAPTURE-ACTIONS: 1 + 3 + 4 = 8; with F-016's kept links, at most 9. Well under 60. The cap of S5 is tested with
rows made at test time (TS-10), not from the seed.

## 6. Confirm: order of checks (F-016 FR-021 extended; FR-012)

| Step | Check | Refusal (400, field `people`) |
|---|---|---|
| C1 | a visible active link has no role, **or** a shown pending suggestion exists, **or** `HasHiddenLinksWithoutRole` | "Each person needs a role before you can confirm. Add the missing roles." (`confirm_rule_role_missing`) |
| C2 | `HasHiddenLinks` (any other link U may not read) | "This interaction includes people you cannot see. Ask the record owner to make this change." (F-016, unchanged) |
| C3 | no internal person | F-016's `confirm_rule_no_internal` sentence, unchanged |
| C4 | no external person and the type is not internal only | F-016's `confirm_rule_no_external` sentence, unchanged |

A refusal changes nothing and names or counts no hidden person. A store that cannot answer C1 or C2 gives 503 and the
interaction stays Draft.

## 7. One spelling for every identifier

| Concept | Spelling |
|---|---|
| Lens query parameters | `internalRole`, `externalRole` |
| Lens body property and schema | `lens`, `RoleLensChoice` |
| Session mark key | `srih.roleLens` |
| New read doors | `getRoleLensChoices`, `listLinkedRecords`, `listRoleSuggestions` |
| Changed doors | `getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords`, `updateInteraction`, `confirmInteraction` |
| Reply flags | `more` (`listRoleSuggestions`; `LinkedLists`), `lensComplete` (`listRecords`, `searchRecords`), `complete` (removed list) |
| Entry-kind lens support | `supportsLens` |
| Save inputs | `LinkInput.suggestion`, `InteractionChange.rejectedSuggestions` |
| Suggestion outcome values | `accepted`, `edited`, `rejected` (field `action`) |
| Role source values | `user`, `ai-confirmed` (field `roleSource`) |
| Store answer fields | `HasHiddenLinks`, `HasHiddenLinksWithoutRole` |
| New store column and rule | `suggestedPerson` (read `_srih_suggestedperson_value`, write `srih_suggestedperson@odata.bind`), RS-21 |
| Refusal reasons | `confirm_rule_role_missing` (reused), `suggestion_not_decided`, `suggestion_not_shown`, `role_side_mismatch` (reused), `not_on_list` (reused) |
| Contract marker | `x-srih-role-lens`: `required`, `served-by:<operationId>`, `not-a-list` (with `x-srih-role-lens-reason`) or `no-six-type-records`; on every served read door |
| Surfaces | LS-01 to LS-08 (`research.md` R-04) |
| Answer key file | `data/synthetic/answer-key/role-lens-answer-key.json` (schema `contracts/role-lens-answer-key.schema.json`) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | F-005 | `794b91763cd9` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 | `dba4ef3861ef` |
| `packages/canonical-model/table-rules.ts` | F-005 | `687b687344ae` |
| `services/bff/src/interactions/confirm-rules.ts` on `b97e7df` | F-016 | `30d2ed85b5e1` |
| `services/bff/src/api/interaction-write-doors.ts` on `b97e7df` | F-016 | `7354efe50404` |
| `data/synthetic/config/interaction-plan.json` on `b97e7df` | pack 2.12.0 | `d3cc62b9439d` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |

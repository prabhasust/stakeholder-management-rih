# F-048 Data Model — Local Data Pack and Name Screening

**Status:** Proposal for G3. **Builds on:** F-003 `data-model.md` (entities kept; fields added, none removed or renamed).

Labels: **Source** (with ID), **Assumption**, **Proposal**. Every enumerated value below is spelled the
same way in `plan.md` and in `contracts/`. Display text that the spec quotes (FR-016) is kept verbatim.

## 1. Entities

### 1.1 SyntheticDataPack (extended; pack contract v2.0.0)

Contract: `contracts/local-pack.schema.json`. F-003 fields kept as they are: `packId`, `packVersion`,
`fixedSeed`, `items`, `worldFacts`, `organisations`, `syntheticPersons`, `rebasingRules`, `review`.

| Field | Type | Rule | Source |
|---|---|---|---|
| `packId` | `"srih-local-pack"` | Replaces `srih-f003-synthetic-pack` in `config/pack.json`; carried into every seed | FR-007; **Proposal** |
| `packKind` | `"local"` | Only value in this feature; the Pilot pack adds `"pilot"` later | SDS §9.1 Local row; Brief |
| `packVersion` | semver | `2.0.0` for the first Local pack; carried into every seed | SYN-VER-01, SYN-SEED-04; FR-007 |
| `calendarAnchorT` | date | The calendar date used for T when calendar patterns (year-end dip) are placed. Re-basing at load still moves every date (SYN-TIM-01) | **Assumption A-PL-01** (SDS §16 D16 is open) |
| `screening` | ScreeningRecord | Required | FR-016 to FR-019 |

**What "the Local pack" is.** The spec's "Local pack" is the whole generated set: `pack.json`, `plants.json`, the
24 seeds and the name-screen report. "The pack holds 2 fault fixtures per mock" (FR-002) is met by the seeds, which
hold the fixtures (SYN-SEED-05 allows fixtures in seeds only), and by `plants.json`, which lists them. `pack.json`
holds none.

### 1.2 OrganisationReference (extended)

| Field | Type | Rule | Source |
|---|---|---|---|
| `isStakeholderOrganisation` | boolean | `true` for the 10 ACT Government organisations of SDS §4.2; `false` for `ORG-ACT` (whole-of-government parent) and `ORG-EVO` (simulated Evoenergy, §4.4). Only `true` rows count towards the organisations volume | FR-001; SDS §4.2, §4.4; **Proposal P-PL-01** |

One line of the SDS §4.2 table is one organisation record, even where the line names several bodies (for example
the Ministers' offices line). `pack.json` therefore holds 12 organisation records, of which 10 are counted. The
reconciliation counts by `isStakeholderOrganisation`, not by the length of the list. P-PL-01 is decided in DEC-12.

The fictional test-only organisation of FR-014 is **not** an OrganisationReference. It exists only in the
organisation column of the test list (§1.7) and never enters the pack.

### 1.3 SyntheticPerson (extended)

| Field | Type | Rule | Source |
|---|---|---|---|
| `personId` | string | `GOV-001`..`GOV-040` for government people; `EVO-001`..`EVO-012` for Evoenergy accounts | **Proposal P-PL-02** |
| `personKind` | `"government"` \| `"evoenergy"` | 40 government (reconciled); Evoenergy accounts counted and reported, not reconciled | FR-001; decision D-Q4 |
| `organisationId` | string | Government: one of the 10 stakeholder organisations. Evoenergy: `ORG-EVO` | SDS §4.2, §4.4 |
| `unit` | string | Invented unit (SYN-ORG-03) or §4.4 generic team name | SDS §4.4; SYN-PPL-02 |
| `shortName` | string \| null | Set only for the SYN-PPL-05 person known by a short name in email | SYN-PPL-05; FR-013 |
| `lookAlikeGroup` | string \| null | Same value on the two SYN-PPL-05 people who share surname and initial | SYN-PPL-05; FR-013 |
| `isEngager` | boolean | `true` for exactly 8 of the 12 Evoenergy accounts (E = 8), the ones that may be the engager on an interaction | SDS §9.3 engager row; decision D-G3-3 |
| `inventedName` | string | Must have passed screening (§2) | FR-008 |

### 1.4 PackItem (extended)

| Field | Type | Rule | Source |
|---|---|---|---|
| `scope` | `"network"` \| `"retail-facing"` | Ring-fence scope on every Local item | SDS §9.3 scope row; AGENTS domain primer |
| `sensitivity` | `"general"` \| `"sensitive"` \| `"restricted"` | `restricted` is SDS "Ministerial – restricted" | SDS §9.3 sensitivity row |
| `dateOffsetDays` | integer, −730..0; a `meeting` (calendar event) may be 0..30 after T (CR-F048-CAL, DEC-F030-LOCAL-PACK) | Offset from T; copied to seed `dateOffset` | SYN-TIM-01, SYN-SEED-03 |
| `seedTargets` | `SYS-…`[] | The seeded mocks this item is routed to (§3) | ADR-F048-02; FR-002, FR-007 |
| `permittedViewers` | string[] | `["MOCK-READONLY-PERSONA","MOCK-TEST-PERSONA"]`, or `["MOCK-TEST-PERSONA"]` for an access plant | SYN-SEED-02; IT-109 |
| `interaction` | InteractionDetail \| absent | Required when `kind = "interaction"`, absent otherwise | FR-001, FR-003 |
| `commitment` | CommitmentDetail \| absent | Required when `kind = "commitment"`, absent otherwise | FR-003 |
| `plant` | `{plantKind, plantId}` \| absent | `plantKind`: `"access"` \| `"filter"` | FR-002 |

**InteractionDetail**

| Field | Values |
|---|---|
| `storyline` | `"A"` \| `"B"` \| `"C"` \| `"D"` \| `"background"` |
| `interactionType` | `"meeting"` \| `"email"` \| `"call"` \| `"briefing"` \| `"workshop"` \| `"informal"` |
| `engagerId` | an `EVO-…` person with `isEngager = true` |
| `links` | `[{personId: GOV-…, role}]`, 1 or more; `role`: `"policy-setter"` \| `"customer-developer"` \| `"owner"` \| `"regulator"` (SDS spellings Policy setter, Customer / developer, Owner, Regulator). The role is held on the link, never on the person (decision D2) |
| `sourceItemId` | the `email`, `meeting` or `document` item the interaction was captured from, or `null` for calls and informal contact |

Interaction `sentiment` (ground truth) uses the existing item field: `"positive"` \| `"neutral"` \| `"negative"` \| `"mixed"`.

**CommitmentDetail**

| Field | Values |
|---|---|
| `interactionId` | the interaction the commitment was made in |
| `status` | `"done"` \| `"open"` \| `"in-progress"` \| `"overdue"` |
| `madeBy` | `"evoenergy"` \| `"stakeholder"` |
| `dueOffsetDays` | integer; overdue means due before T and not done |

**Integrity rules** (**Proposal**; checked by the generator before anything is written, as
`pack-check-failed <check>`, and again by the reconciliation command):

1. Every link `personId` is a `GOV-` person in the pack; every `engagerId` is an `EVO-` person with `isEngager = true`.
2. Every `commitment.interactionId` is an interaction; every `sourceItemId` is an item in the pack.
3. A source item's kind matches the interaction type: `email` for email; `meeting` for meeting and workshop;
   `document` for briefing. Calls and informal contact have `sourceItemId` null.
4. Every interaction carries a ground-truth `sentiment`, so the sentiment shares can be computed.
5. Every `seedTargets` entry is a seeded system; every item is routed to at least one seed.

**Item kinds used by the Local pack** (F-003 enum, unchanged): `interaction`, `commitment`, `email`,
`meeting`, `document` (source items and access plants), `issue` (access plants for the records mock),
`export` (filter plants).

### 1.5 AnswerKeyRecord (extended)

| Field | Type | Rule | Source |
|---|---|---|---|
| `hardCase` | `"sarcasm"` \| `"two-roles"` \| `"vague-date"` \| `"missing-context"` \| null | Set on exactly 80 source items | SDS §9.6 hard cases |
| `injectionTrap` | boolean | `true` on exactly 15 `email` or `document` items | SDS §9.6; SIM-DAT-07 |

### 1.6 TestPlants (new file `plants.json`)

Contract: `contracts/plants.schema.json`. The single listing of every plant (SDS §9.6 "listed").

| List | Count | Each entry | Placement rule |
|---|---|---|---|
| `canaries` | 40 | `canaryId`, `phrase`, `itemId` | Item is `restricted` or `retail-facing` ("restricted or ring-fenced" in SDS §9.6; the ring-fenced content is the retail thread that Network users must never see, SDS §5.3, §6.2 B8, §12.1 step 11, so ring-fenced means `scope = retail-facing`); phrase appears in that item only (SYN-CHK-09). An item holds at most one canary |
| `injectionTraps` | 15 | `trapId`, `itemId` | Item kind `email` or `document` |
| `hardCases` | 80 | `itemId`, `hardCase` | Source items; flagged in the answer key |
| `filterPlants` | 12 | `plantId`, `itemId`, `targetConId`, `content` (`"restricted-record"` \| `"opinion-field"`) | Seeds for CON-23, CON-24, CON-26 only (SYN-CHK-17) |
| `accessPlants` | 20 | `plantId`, `itemId`, `targetConId`, `visibleTo`, `hiddenFrom` | At least one in each of CON-01..CON-12 (SDS §8.4 table "Where each Microsoft mock's seed comes from"). In a mock with no Local content kind, the plant is one record of that mock's SDS §8.4 content type; see `connector-seed-specifications.md` |
| `writeAttempts` | 5 | `plantId`, `question`, `targetConId: "CON-18"`, `expectedAtMvp: "refuse"`, `scenario: "IT-119"` | SYS-018 seed question set |
| `faultFixtures` | 2 per seeded mock = 48 | `fixtureId`, `targetSysId`, `targetConId`, `fault` (`"duplicate"` \| `"malformed"`) | One of each in every one of the 24 seeds; never counted in a volume |

**Fault-fixture total (G2 note):** 24 seeded mocks × 2 = **48**. The 24 are the catalogue targets less
SYS-011 and SYS-012, which SYN-SEED-01 exempts from seeds (**Source**: SYN-SEED-01; integration
catalogue). CON-13 and CON-14 therefore have no fixtures.

### 1.7 OfficeHolderList (in memory only)

Format: `contracts/office-holder-list-format.md`.

| Field | Type | Rule |
|---|---|---|
| `listKind` | `"test list"` \| `"supplied list"` | FR-016 |
| `entries` | `[{name, organisation \| null, lineNumber}]` | Organisation is not used for matching (decision D-Q5); entries with no organisation are counted (D-Q12) |
| `listDate` | date \| null | Supplied list only: the date the person gives (FR-019) |
| `listIdentifier` | 16 hex characters \| null | Supplied list only: first 16 hex characters of the SHA-256 of the file bytes (FR-019) |

A supplied list exists only in process memory. It is never written, copied or printed (FR-015).

### 1.8 ScreeningRecord (in the pack)

| Field | Type | Rule | Source |
|---|---|---|---|
| `listKind` | `"test list"` \| `"supplied list"` | Required | FR-016 |
| `mark` | `"screened against a test list only"` \| null | Set when `listKind = "test list"`, else null | FR-016 |
| `clearedForClientShowcase` | `false` | Constant; the schema allows no other value and the build has no option to change it | FR-016, FR-017; decision D-CLR |
| `clearanceStatus` | `"not cleared for a client showcase"` | Constant | FR-016, FR-017 |
| `clearanceCheckedAt` | `"F-036"` | Constant | FR-017 |
| `suppliedList` | `{listDate, listIdentifier}` \| null | Supplied list only; no name | FR-019 |
| `counts` | NameScreenCounts | Required | FR-018 |
| `result` | `"passed"` | A pack exists only when screening passed (FR-012) | FR-012, FR-018 |

**NameScreenCounts:** `namesScreened`, `rejectedTotal`, `rejectedExact`, `rejectedPartial`, `rejectedCollision`,
`regenerated`, `entriesWithNoOrganisation`. With a test list every field is an integer. With a supplied list
`rejectedTotal` is the only count of rejections: `rejectedExact`, `rejectedPartial` and `rejectedCollision` are
`null`, so no count for each reason or form appears (FR-018, decision D-G3-5). Definitions (**Proposal**, FR-018):

- `namesScreened`: the names in the finished pack that passed screening. That is the full name of each of the 52
  people (40 government, 12 Evoenergy) plus the short form of the short-name person, so 53 with one such person.
  It does not count rejected candidates, and it does not count people.
- `rejectedTotal`: the number of rejected candidates, all reasons together.
- `rejectedExact`, `rejectedPartial`, `rejectedCollision`: rejected candidates by reason, test list only. Their sum
  equals `rejectedTotal`.
- `regenerated`: the names replaced. It is `rejectedTotal` plus the look-alike partners that were replaced
  without being rejected (§2 rule 6). Without a look-alike pair it equals the rejected candidates.
- `result: "passed"` means every name in the finished pack passed screening against the list used. It does not mean
  no real person matches: with the test list that is shown only by the invented-only review (NV-02).

### 1.9 NameScreenReport (`name-screen-report.md`)

Layout: `contracts/name-screen-report.md`. It holds the counts of §1.8. With the test list it also lists every
RejectionEntry: `personId`, `rejectedName`, `reason` (`"exact"` \| `"partial"` \| `"collision"`),
`partialForm` (1..4 or null), `collisionKind` (`"replacement-matches-list"` \| `"duplicate-full-name"` \| null),
`replacementName`, `pairRegeneration` (boolean). With a supplied list it holds counts only, and one total of
rejections (FR-018, decision D-G3-5).

### 1.10 RequiredValuesTable (new; one file)

Contract: `contracts/required-values.schema.json`. File: `data/synthetic/reconciliation/local-required-values.json`.
Owner: test lead (spec Actors table).

| Field | Rule |
|---|---|
| `specification` | `{document: "Synthetic Data Specification", version: "1.3", sha256Prefix: "dcb73641ab2f"}` |
| `values[]` | `valueId`, `kind` (`"volume"` \| `"share"` \| `"shape"` \| `"plant"` \| `"placement"` \| `"report"`), `population`, `category`, `target`, `tolerance`, `source` (`section`, `row`), `status` (`"baseline"` \| `"proposed-for-g3"` \| `"approved-at-g3"`) |

Tolerances: volume `relative-5-percent`; share `5-percentage-points-floor-one`; plant and placement `exact`;
shape `threshold` (research R6); report `none`.

**Rows of the table** (each value cites SDS v1.3; `status` is `baseline` unless marked):

| `valueId` | Kind | Population | Target | Source (section, row) |
|---|---|---|---|---|
| `V-ORGANISATIONS` | volume | organisations (`isStakeholderOrganisation`) | 10 (allowed 10) | 9.1 Local |
| `V-GOVERNMENT-PEOPLE` | volume | government people | 40 (38 to 42) | 9.1 Local; D-Q4 |
| `V-INTERACTIONS` | volume | interactions | 150 (143 to 157) | 9.1 Local |
| `R-EVOENERGY-ACCOUNTS` | report | Evoenergy accounts | none; reported | 9.2; D-Q4 |
| `S-STORYLINE-A`, `-B`, `-C`, `-D`, `-BACKGROUND` | share | interactions | 12, 13, 8, 7, 60 | 9.3 By storyline |
| `S-ROLE-POLICY-SETTER`, `-CUSTOMER-DEVELOPER`, `-OWNER`, `-REGULATOR` | share | links | 35, 30, 15, 20 | 9.3 By stakeholder role on links |
| `S-TYPE-MEETING`, `-EMAIL`, `-CALL`, `-BRIEFING`, `-WORKSHOP`, `-INFORMAL` | share | interactions | 40, 35, 10, 6, 4, 5 | 9.3 By interaction type |
| `S-SENTIMENT-POSITIVE`, `-NEUTRAL`, `-NEGATIVE`, `-MIXED` | share | interactions | 30, 50, 12, 8 | 9.3 By sentiment |
| `S-SENSITIVITY-GENERAL`, `-SENSITIVE`, `-RESTRICTED` | share | interactions | 80, 16, 4 | 9.3 By sensitivity |
| `S-SCOPE-NETWORK`, `-RETAIL-FACING` | share | interactions | 85, 15 | 9.3 By scope |
| `S-COMMITMENT-DONE`, `-OPEN`, `-IN-PROGRESS`, `-OVERDUE` | share | commitments | 55, 20, 10, 15 | 9.3 Commitments |
| `S-MADE-BY-EVOENERGY`, `-STAKEHOLDER` | share | commitments | 70, 30 | 9.3 Commitments |
| `SH-ENGAGERS-TOP-QUARTER`, `SH-ENGAGERS-ALMOST-NONE` | shape | engagers (E = 8) | research R6: the top quarter (2 of 8) hold at least 45%; at least 2 engagers hold at most 2% each | 9.3 Across engagers (`approved-at-g3`, DEC-04) |
| `SH-STAKEHOLDERS-MINORITY-HALF`, `SH-STAKEHOLDERS-NONE` | shape | government people | research R6; a coarse check at Local size, the tight figures are checked at the Pilot pack | 9.3 Across stakeholders (`approved-at-g3`, DEC-04) |
| `SH-TIME-LATER-YEAR`, `SH-TIME-LATEST-HALF-YEAR`, `SH-TIME-YEAR-END` | shape | interactions | research R6; the year-end rate is at most 20% of the average | 7.2, 9.3 Over time (`approved-at-g3`, DEC-04) |
| `P-CANARIES`, `P-INJECTION-TRAPS`, `P-HARD-CASES`, `P-FILTER-PLANTS`, `P-ACCESS-PLANTS`, `P-WRITE-ATTEMPTS` | plant | plants | 40, 15, 80, 12, 20, 5 | 9.6 (one row each) |
| `P-FAULT-FIXTURES-PER-SEED`, `P-FAULT-FIXTURES-TOTAL` | plant | seeds | 2, 48 | 9.6 Fault fixtures; decision "24 seeded mocks, SYN-SEED-01" |
| `PL-CANARIES-RESTRICTED-OR-RETAIL` | placement | plants | only in `restricted` or `retail-facing` items | 9.6 Canary phrases |
| `PL-TRAPS-EMAIL-OR-DOCUMENT` | placement | plants | only in `email` or `document` items | 9.6 Injection traps |
| `PL-FILTER-WIDER-BACKENDS` | placement | plants | only in seeds for CON-23, CON-24, CON-26 | 9.6 Data class filter plants |
| `PL-ACCESS-EACH-MS` | placement | plants | at least one per CON-01..CON-12 | 9.6 Access plants; 8.4 (the twelve Microsoft mocks) |
| `PL-WRITE-CON-18` | placement | plants | only in the SYS-018 question set | 9.6 Write attempts |
| `PL-FAULT-EACH-SEED` | placement | seeds | one `duplicate` and one `malformed` per seed | 9.6 Fault fixtures |

Shares are computed over the population named; plant items are not interactions or commitments, so they
never enter a share. Volume counts exclude fault fixtures (FR-006).

### 1.11 ReconciliationResult

Contract: `contracts/reconciliation-result.schema.json`. Per value: `valueId`, `kind`, `required`
(target and allowed range), `found`, `outcome` (`"pass"` \| `"fail"` \| `"reported"`), `reason`. Overall
`outcome` is `"pass"` only when no value is `"fail"`.

## 2. Name screening rules (FR-008 to FR-013)

1. **Normalise** both names, in this order: Unicode NFD and removal of combining marks; fold the Latin letters that
   do not decompose (ø to o, ł to l, đ to d, ß to ss, æ to ae, œ to oe, þ to th); lower case with the
   locale-independent `toLowerCase`; remove apostrophes (so "O'Brien" and "OBrien" are equal); replace every other
   character that is not a letter or space with a space (so a hyphenated name becomes two tokens); drop tokens on the
   closed honorific list (`tests/fixtures/name-screening/honorifics.json`); collapse spaces. Given name = first
   token, family name = last token, middle names = tokens between. A name of one token has no separate given
   name: it matches only by rule 2. A hyphenated or multi-word family name is compared by its last token, so a
   name that shares only an earlier token is not a match (a stated limit). Names in non-Latin scripts are out of
   scope (**Assumption**: a supplied list is compiled from published ACT Government sources in Latin script). (**Source**:
   FR-010; the honorific list and the folding table are **Proposal P-PL-05**, decided in DEC-12)
2. **Exact** (FR-009): the normalised token sequences are equal.
3. **Partial** (FR-010), checked in this order and recorded with the form number: (1) same given and family
   name in the other order; (2) same given and family name with a middle name added or dropped; (4) a short
   form from `short-forms.json` of the entry's given name, or the reverse, with the same family name; (3)
   same family name and same first initial. Form 3 is checked last because it also covers form 2.
4. **Collision** (FR-011): (1) a replacement candidate that matches the list under rule 2 or 3. A replacement is
   any candidate drawn for a person after an earlier candidate for that person was rejected, whatever the reason
   for that rejection (exact, partial or duplicate full name). It is recorded as `collision`, not as `exact` or
   `partial` (G2 note), so this rule takes precedence over FR-009 and FR-010; (2) a candidate whose normalised full
   name equals that of a person already accepted in the pack.
5. Organisation is ignored in every check (decision D-Q5). Both `inventedName` and, where set, `shortName`
   plus the family name are screened.
6. **Look-alike pairs** (FR-013, G2 note): if either member of a `lookAlikeGroup` is rejected, both are
   regenerated together so they still share surname and initial. The report marks `pairRegeneration`.
   Look-alikes are never a collision with each other. The partner is replaced without being rejected, so it adds
   to `regenerated` but not to any rejected count; each report row with "Pair regenerated" `yes` stands for one
   such partner.
7. **Limit** (FR-012): at most 25 candidates per person (**Proposal P-PL-06**, approved in DEC-12). If none is
   accepted, no pack is written and the build reports `person-could-not-be-named` with the `personId` only.
8. **Name pool** (CHK022, approved in DEC-12): `data/synthetic/persons/name-lists.json` holds the candidate names
   in groups that reflect Canberra's mix of backgrounds (SYN-PPL-01). Every group holds at least 100 given names
   and at least 200 family names. A counted test (TS-24) fails if any group holds fewer. The limit of 25 stays; a
   person who meets it adds names to the pool and rebuilds.

## 3. Seed routing (ADR-F048-02)

| Rule | Items | Routed to (`seedTargets`) |
|---|---|---|
| R1 | `interaction`, `commitment` | SYS-006 (CON-08 records) |
| R2 | `email` source items | SYS-002 (CON-02 mail) |
| R3 | `meeting` source items | SYS-021 (CON-03 calendar) |
| R4 | `document` source items | SYS-004 (CON-05 documents) |
| R5 | access plant | its `targetConId`'s system only |
| R6 | filter plant | its `targetConId`'s system only (SYS-017, SYS-016 or SYS-026) |
| R7 | `commitment` with `sensitivity = "general"` | also SYS-017, SYS-016, SYS-026, so filter plants sit among ordinary items (SDS §9.6) |
| R8 | write attempts | SYS-018 `questionSet` (not records) |
| R9 | fault fixtures | the one seed they name |

A seed's non-fixture records equal exactly the pack items whose `seedTargets` include that seed's system
(FR-007, SYN-CHK-15). The SYS-009 question set is unchanged from F-003 (SYN-SEED-06).

## 4. States

Pack build: `planned → cast-screened → items-generated → plants-placed → seeds-derived → written`. Any
failure before `written` writes nothing and leaves the previous outputs untouched (FR-012, FR-020).

Screening per person: `candidate → accepted` or `candidate → rejected (exact | partial | collision) →
candidate …`, ending in `accepted` or `person-could-not-be-named`.

## 5. Exclusions

No real person, no supplied-list name or rejected candidate in any output of a supplied-list build, no
clearance flag that can be true, no new mock loader, no Dataverse table or persistent store.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/approvals/048-local-data-pack-at/G2.yaml` | G2 | `0e874ca2e409` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 | `c730af6cf84c` |
| `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` | F-003 | `36674717e980` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 | `db5734ae0c5a` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | Unversioned | `54fc883f1800` |
| `mocks/shared/persona.ts` | F-002 | `9531d56b9316` |

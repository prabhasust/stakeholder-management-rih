# Phase 0 Research — F-048 Local Data Pack and Name Screening

No `NEEDS CLARIFICATION` remains in the Technical Context. Each decision below is labelled **Source**,
**Assumption** or **Proposal**. A Proposal needs approval at G3 (see `plan.md` §Decisions for G3).

## R1. Extend the F-003 generator; add no parallel generator

- **Decision:** Extend `data/synthetic/generate-pack.ts` and its helpers. New logic goes in new, named modules under `data/synthetic/` (listed in `plan.md` §Project structure). The F-003 entry point, `npm run generate` and `npm run validate` stay.
- **Rationale:** plan-context rule 4 (extend shared modules); FR-007 (reuse the seed build, no second loader); ADR-001 of F-003 (deterministic generator).
- **Alternatives:** a separate `local-pack/` generator. Rejected: two generators would drift, and later features would not know which to extend.

## R2. A successor pack contract, version 2.0.0, in this feature's folder

- **Decision:** Publish `contracts/local-pack.schema.json`. It keeps every F-003 field with the same name and meaning and only adds fields. The F-003 file stays as the contract for packs 1.x. Packs from this feature are `2.0.0` (ADR-F048-01, CR-F048-01).
- **Rationale:** the F-003 schema sets `additionalProperties: false` on the pack, item, person and organisation. FR-001 to FR-019 need new fields (organisation, person kind, links, screening record). AGENTS.md requires an ADR and a G3 change request for a schema change. plan-context says not to edit another feature's files.
- **Alternatives:** (a) put the new fields inside the open `voiceProfile` or `mockSeedForm` objects. Rejected: it hides data the reconciliation depends on, and a field a requirement depends on must be in the contract (self-check). (b) Edit the F-003 schema in place. Rejected: it edits another feature's files.
- **Observed:** no code validates against either JSON schema today (`grep` for `schema.json` in `data/`, `tests/`, `scripts/` and `mocks/` finds nothing). F-048 adds a hand-written structural check (R9).

## R3. Route each item only to the mocks that should hold it

- **Decision:** Each pack item carries `seedTargets`. The seed build filters items by that list (rules R1 to R9 in `data-model.md` §3). Each seed's non-fixture records equal exactly the items routed to it (ADR-F048-02).
- **Rationale:** F-003 copies every item into all 24 seeds (`derive-seeds.ts`, **Observed**). That puts restricted items into the SaaS, warehouse and reporting seeds, which SYN-CHK-17 and SYN-EXT-03 forbid and FR-002 cites. It also makes "at least one access plant in each Microsoft mock" and "2 fault fixtures for each mock" impossible to tell apart from "in every mock".
- **Alternatives:** keep every item in every seed and strip restricted and opinion content from wider-backend copies. Rejected: a seed form would then differ from the pack form (SYN-CHK-16), and plant placement still could not be checked.
- **Consequence:** Microsoft mocks with no Local content kind (CON-01, 04, 06, 07, 09 to 12) hold only their access plants and fault fixtures, plus the F-003 question set for CON-11. Their full §8.4 content types arrive with the features that build or use each mock (Brief: the Pilot pack grows with later features).

## R4. The reconciliation is independent of the generator

- **Decision:** The generator reads its exact counts from a **generation plan** (`data/synthetic/config/local-generation-plan.json`). The reconciliation reads its targets only from the **table of required values** (`data/synthetic/reconciliation/local-required-values.json`). Neither reads the other (ADR-F048-03).
- **Rationale:** FR-005 and Story 2. If the generator derived its counts from the table, the check would compare the table with itself and could not catch a generator fault, the gap F-003 left (PR feedback 3).
- **Alternatives:** one shared file. Rejected for the reason above.

## R5. Exact counts at Local size (generation plan)

**Source** for every target: SDS v1.3 §9.1 Local row, §9.3, §9.6. The counts are **Proposal P-PL-03**: the
nearest whole numbers that sum to the population and keep each share within 0.5 percentage points (**Inferred**: the arithmetic).

| Row | Population | Counts |
|---|---|---|
| Storyline | 150 interactions | A 18, B 20, C 12, D 10, background 90 |
| Interaction type | 150 interactions | meeting 60, email 53, call 15, briefing 9, workshop 6, informal 7 |
| Sentiment | 150 interactions | positive 45, neutral 75, negative 18, mixed 12 |
| Sensitivity | 150 interactions | general 120, sensitive 24, restricted 6 |
| Scope | 150 interactions | network 128, retail-facing 22 |
| Role on links | 500 links | policy-setter 175, customer-developer 150, owner 75, regulator 100 |
| Commitment status | 20 commitments | done 11, open 4, in-progress 2, overdue 3 |
| Commitment made by | 20 commitments | evoenergy 14, stakeholder 6 |

- **Source items 128** (**Proposal**): one per email interaction (53 `email`), one per meeting or workshop (66 `meeting`) and one per briefing (9 `document`). Calls and informal contact have none. The 15 injection traps and the 80 hard cases are placed among these items. The 40 canaries go in `restricted` or `retail-facing` interactions and their source items. The generator fails with `pack-check-failed canary-placement` if fewer than 40 such items exist.
- **Plant overlap and canary capacity** (**Proposal**, **Inferred**: arithmetic). The 6 `restricted` and 22 `retail-facing` interactions are different interactions, 28 in all, and each is drawn from the 128 that have a source item, so each has one. The 40 canaries then have 56 carrier items (28 interactions and 28 source items), one canary at most in each. Traps and hard cases sit on source items only. An item may carry one canary, one trap and one hard case together; no kind needs a separate item. The 32 plant items carry no canary, trap or hard case. The generator still fails with `pack-check-failed canary-placement` if the plan is changed so that fewer than 40 carriers exist.
- **Plant items 32:** 20 access plants (`document`, except `email` for CON-02, `meeting` for CON-03 and `issue` for CON-08) and 12 filter plants (`export`). They are not interactions or commitments, so they change no volume or share.
- **Access-plant form** (**Proposal**): a plant for CON-02, CON-03, CON-05 and CON-08 is an item of that mock's own kind (email, meeting, document, issue). A plant for any other Microsoft mock is one record of that mock's SDS §8.4 content type, carried in the open `mockSeedForm` (see `connector-seed-specifications.md`).
- **Access-plant spread** (**Proposal**, FR-002): one in each of CON-01 to CON-12, plus 3 more in CON-08 (IT-109 names the records mock), 2 more in CON-02, 2 more in CON-05 and 1 more in CON-03, making 20. **Filter-plant spread** (**Proposal**): 4 each in CON-23, CON-24 and CON-26; 6 restricted records and 6 opinion fields.
- **Hard-case spread** (**Proposal**): 20 each of `sarcasm`, `two-roles`, `vague-date` and `missing-context` (SDS §9.6 lists the four).
- **Links 500 and commitments 20** are not set by §9.1 for the Local pack. They are the pilot ratios scaled to 150 interactions (§9.2: 5,000 links and 200 commitments per 1,500 interactions). They are generation inputs, **not reconciled as volumes**; only their shares are checked (FR-003).
- **Engagers 8** (decision D-G3-3, CHK013 and CHK014 option B): 8 of the 12 Evoenergy accounts have `isEngager = true`; the other 4 never engage. The 8 are chosen from the characters below that talk to government.
- **Evoenergy accounts 12** (**Proposal P-PL-04**, approved in DEC-04): the §5.3 characters a Local storyline needs. These are the Strategy and Engagement lead, Regulatory manager, Gas transition lead, Connections manager, Network planning engineer, Major projects lead, New starter, two executives, two retail-facing engagers and one other. They are counted and reported, not reconciled (D-Q4). SDS §16 D14 (45 against 39) stays open.
- **Government people 40** across the 10 organisations: City and Environment Directorate 6; Chief Minister, Treasury and Economic Development Directorate 6; Ministers' offices 4; Infrastructure Canberra 4; Transport Canberra 4; Suburban Land Agency 4; City Renewal Authority 3; Access Canberra and the utilities technical regulator 3; education, health and housing agencies 3; Independent Competition and Regulatory Commission 3 (**Proposal**). Six people (15%) hold acting roles (SYN-PPL-04).
- **Organisations 10:** one record per line of the SDS §4.2 candidate table, each `[Verify]` at generation (SYN-ORG-02). `ORG-ACT` and `ORG-EVO` are reference records and are not counted (**Proposal P-PL-01**).

## R6. Shape-row thresholds (G2 note: proposed here, approved at G3)

FR-003 sets the shapes in words. **Proposal P-PL-08** turned each into a pass rule, and the product owner approved
the values below on 2026-12-01 (plan DEC-04, `review/plan-feedback-1.md`: CHK013 and CHK014 option B, CHK015 option C).
`E` is the number of engagers and is fixed at **8 of the 12 Evoenergy accounts** (`isEngager`, data-model §1.3).

| Row | Rule | Pass when |
|---|---|---|
| Engagers | `top-quarter-share-at-least` | The ⌈E/4⌉ = 2 engagers with most interactions hold at least 45% of interactions (SDS §9.3 gives 45% to four engagers; the rule scales it to a quarter) |
| Engagers | `count-at-or-below-share-at-least` | At least 2 engagers each hold at most 2% of interactions ("some hold almost none") |
| Stakeholders | `minority-holds-half` | The smallest set of government people that accounts for at least 50% of links is at most 25% of the government people |
| Stakeholders | `count-with-none-at-least` | At least 4 government people (10% of 40) have no link |
| Over time | `later-year-above-earlier-year` | Interactions in T−365..T are more than in T−730..T−366 |
| Over time | `latest-half-year-busiest` | T−182..T holds more interactions than each earlier 182-day window |
| Over time | `year-end-rate-at-most` | In each 22 December to 15 January window, the interaction rate per day is at most 20% of the pack's average daily rate, as SDS §7.2 says ("activity falls by 80%") |

**Stakeholder rules, recorded as a coarse check (CHK015 option C).** The two stakeholder rules stay as above. SDS §9.3
has 148 of 300 people with no link and 20 of 300 holding half the links; those ratios depend on population size, so
at Local size the rules only show the shape. The tight figures are checked at the Pilot pack, which adds its own table
beside this one. The reconciliation result labels these two rows "coarse at Local size".

The "peaks before pricing and budget dates" part of the over-time row is not checked at Local size, because FR-003 leaves it out.

In R6, "contact" and "link" mean the same thing: one link of one person to one interaction. The stakeholder rows
count links.

## R7. Year-end windows need a calendar date for T

- **Assumption A-PL-01:** the generator places calendar patterns against `calendarAnchorT` in the pack configuration (`2026-12-01`, the fixed seed date). Re-basing at load still moves every date (SYN-TIM-01). SDS §16 D16 (how real-date facts stay true after re-basing) is open in the baseline, and this feature does not decide it. The shape check runs on the pack, where T is `calendarAnchorT`. A seed loaded on another day keeps the same offsets from T, so its year-end dip falls on a different calendar date; the check is not run on re-based seeds.

## R8. Name screening is deterministic and hits every case on purpose

- **Decision:** Candidates come from a seeded random stream over `data/synthetic/persons/name-lists.json`. For a few named people, the first candidates are fixed by `tests/fixtures/name-screening/screening-probes.json` (ADR-F048-04). The probes and the test list are written together so that a test-list build rejects at least one candidate of each kind:
  - an exact match;
  - each of the four partial-match forms;
  - a replacement that matches the list again (a collision, G2 note);
  - a duplicate full name;
  - a look-alike pair regenerated together.
  At least one of these rejections is for a government person and at least one for an Evoenergy account (FR-014, SC-004).
- **Rationale:** FR-014 requires at least one rejection per reason in every test-list build. Relying on chance would make that requirement flaky. Writing the test list after looking at the generator's random output would be circular and brittle.
- **Alternatives:** (a) chance hits over a large test list. Rejected: not guaranteed. (b) Inject rejections in test code only. Rejected: the committed pack must itself carry the evidence (FR-018).
- **Probes are used in every build,** whatever the list, so there is one code path. With a supplied list a probe name is just another invented candidate: a probe that matched only the test list is accepted, and the person carries a committed invented name, which is not a leak. A probe the supplied list does reject is counted only, in the one total of rejections (FR-018, decision D-G3-5). Whether a supplied-list build must hide which candidates were rejected is open item OI-01, decided at F-036; nothing is built for it (FR-004).

## R9. No new dependency

- **Decision:** No package is added. A seeded random generator (about 15 lines, 32-bit, seeded from the SHA-256 of the fixed seed and person ID) is written in `data/synthetic/seeded-random.ts`. A small CSV reader handles the two-column list format. The JSON schemas are checked by a hand-written structural check that refuses undeclared properties (`data/synthetic/check-structure.ts`).
- **Rationale:** P3, P15 and the AGENTS rule that a new dependency needs an ADR. The technology radar lists no JSON Schema validator and no CSV or random library (**Observed**: `technology-radar.yaml`).
- **Alternatives:** Ajv for JSON Schema. It is better at full schema coverage but needs an ADR and radar entry. Recorded as a later option, not proposed.

## R10. Supplied-list guards

- **Pipeline:** refuse when `CI`, `GITHUB_ACTIONS` or `TF_BUILD` is set. GitHub Actions sets `CI` and `GITHUB_ACTIONS`; Azure Pipelines sets `TF_BUILD` (**Assumption A-PL-02**: these are the pipelines in use; `pipeline/proposed/ci.yml` targets GitHub Actions). This is an **accident guard, not a security boundary**: a person can unset the variables. The "own machine only" rule of D-Q7 is a review-only control and is stated as such.
- **Inside a checkout:** resolve every symbolic link first (`fs.realpath`), then take the real path of the nearest existing ancestor, and refuse if any ancestor of that real path holds a `.git` file or folder. A link that points from outside a checkout to a list inside it is therefore refused, and a link from inside to a list outside is judged by where the file really is. Worktrees have a `.git` file, so this also covers `.sdd/worktrees/*` and the main checkout above them. TS-20 includes a symbolic link from outside into a checkout.
- **Never stored:** the list is read once into memory and never written. The build creates no temporary file, so there is nothing to remove (FR-015, D-Q10). A test proves no new file appears in the system temporary folder.
- **Testing the supplied-list path in the pipeline (decided, DEC-13):** the product owner chose option A of CHK001 on 2026-12-01 and the spec now says so (FR-014, FR-015, decision D-G3-1). The committed pack and every automated build of the committed pack use the test list. The pipeline rule applies to real lists; an invented stand-in list made at test run time is allowed in automated tests. Tests use a stand-in list of invented names made at test run time. They call the generator function with an injected environment that has no pipeline variables. A real list is never used by any test. The command-line refusal is tested separately with `CI=true`.

## R11. List identifier

- **Decision:** the first 16 hexadecimal characters of the SHA-256 of the supplied file's bytes (FR-019).
- **Rationale:** it tells two lists apart without holding a name. Reversing it is not practical for a list of many names; the residual risk for a very short list is in `threat-model.md` (TM-F048-08).

## R11a. Age of a supplied list (decision D-G3-2, CHK029 option B)

- **Decision:** the data designer sets the age with `--max-list-age-days <n>`. When the list date is more than `n` days
  before the day the build runs, the build prints one warning on standard error, `supplied-list-old <list-date>
  age-days <n>`, and goes on. It never names an entry. The warning is not written to the pack or the report, so the
  outputs stay identical for the same inputs (FR-004).
- **Proposal P-PL-09:** if the argument is absent the age is 365 days, so an old list is never accepted in silence.
  The data designer changes it by passing the argument. The default is a plan proposal for the approver (DEC-14).
- **Rationale:** SYN-SAF-02 says "current or recent"; SDS §16 item D8 gives the designer the check. A warning keeps
  the decision with the person who compiles the list (A-02).

## R12. File layout against SDS §13.1

- **Decision (Proposal):** keep F-003's `data/synthetic/` layout. The SDS §13.1 layout is for a separate `srih-simulation/data/` repository, which F-003 did not follow.
  - The §9.6 listings `canaries.yaml`, `filter-plants.yaml` and `faults.yaml` become sections of one `plants.json`, covered by one schema.
  - `name-screen-report.md` keeps its §13.1 name. It is written next to `pack.json`, not under `cast/`.
- **Rationale:** no YAML parser is approved (R9); one listing gives one place to count from.

## R13. Versions, commands and the five checks

**Observed** from `package.json` and `.nvmrc`: Node.js 24.18.0, npm 11.16.0, TypeScript 5.9.3, tsx 4.20.6,
Vitest 4.0.15, ESLint 9.39.1, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1. The commands
are in `plan.md` §Technical Context.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/approvals/048-local-data-pack-at/G2.yaml` | G2 | `0e874ca2e409` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` | F-003 | `36674717e980` |
| `data/synthetic/derive-seeds.ts` | F-003 | `3bf3122ee717` |
| `data/synthetic/generate-pack.ts` | F-003 | `45e011b2b4d5` |
| `package.json` | F-003 | `ba49df9f2c24` |

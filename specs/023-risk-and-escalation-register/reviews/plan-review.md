# Independent review: plan gate

Blocking findings: 6

Pass: 1. Followed E02 (architecture plan) and E03 (security threat), plus the plan items of `prompts/author-self-check.md`. Read-only: no contract parser, build or test was run.

## Spec changes since G2 (re-approved with G3)
- SCH-01 only (FR-026 item 4 and its closing sentence, A-01, assumption row A-01): 36 existing risks becomes 18 (36 seed rows), and the seed total 77 becomes 59. I counted 18 distinct `srih_riskid` values in `sys-006.json`. The 25 + 16 = 41 new risks and 3 escalated are unchanged. `check_gate.py --gate G2` reports STALE for this reason, as expected.

## Blocking
- **B1. `contracts/risk-bff.openapi.yaml` `addRiskPersonLink`, `endRiskPersonLink`, `endRiskRelation`; `plan.md` "Access design"; CR-F023-02. The link rights do not work.**
  - Adding a link is "decided by F-006 edit on the risk and create on the link". A link has no `responsiblePerson` (`link.schema.json` includes only `common`). An Engager's `create` grant is condition `own` (`role-rights.ts:34`), so an Engager who owns the risk is refused. That breaks FR-015.
  - Ending a link or relation is "archive". Archive is decided as F-006 `delete` (`access-changes.ts` `archiveRecord`), which only S&E Lead and Data Steward hold. Neither end door says what decides it.
  - Fix: state the rule for all four link and relation doors. For example, F-006 `edit` on the risk alone, then the store write inside the logged change step, as F-014's change sets do. Alternatively add a grant by CR. Add TS-18 and TS-19 cases for an Engager owner adding and ending.
- **B2. Same doors; `threat-model.md`. Nothing ties `linkId` or `relationId` to the risk in the path.**
  - A user with edit on risk A could send the id of a link on risk B, or on an interaction, and have it archived. No threat, rule or test covers this.
  - Fix: require `link.artefact = {id}` (and `relation.risk = {id}`), read as the user, else the one 404. Add the threat and a refusal test.
- **B3. `research.md` R-11; `plan.md` "Performance and reliability"; `listRisks?q=`. Title search cannot be built on `searchRecords`.**
  - `searchRecords` has no choice of searched columns; `fields` is only what a hit returns. For risks it searches title, description and actions (`mocks/record-store/search.ts:18`). FR-020 and the contract say title only.
  - F-006's search also reads each hit one by one, returns at most 100 a page, and drops the cursor when a hit is hidden (`access-reads.ts:80-113`). So totals, matrix counts with `q`, and the budget of 24 store calls fail.
  - Fix: match `q` against the titles of the up-to-1,000 risks already read in `risk-lists.ts`.
- **B4. `research.md` R-11 role filter; `nfr-verification-plan.md` budget. The role filter silently drops risks.**
  - It lists every link with the role, across interactions, documents and all other records, for at most 10 pages. SIM 6.4 has 5,000 links in the pilot set and 90,000 in the load set.
  - Past 1,000 links, matching risks vanish. `complete` is defined only by the risk count, so the screen would not say so. This breaks FR-017 and FS-RSK-04, and the Local pack will not show it.
  - Fix: read links by `role` and `whereIn artefact` over the visible risk ids (100 per call), and recount the budget. Or, at least, set `complete: false` when the link read is cut off.
- **B5. `research.md` R-05, ADR-F023-03, `threat-model.md` F2, `privacy-assessment.md` P-02. The clearing note is not "masked exactly as description".**
  - Masking is per named field in `access.hiddenFields` (`record-facts.ts` `hiddenFieldsOf`). If a client hides `risk.description`, `riskEscalation.note` stays visible. The claimed privacy control does not exist.
  - The pack hides only opinion fields and `issue.description`, so TS-22's "masked fields null and named" has no risk case and would pass empty.
  - Fix: decide the rule (the BFF masks the note whenever `risk.description` is hidden, and says how the real store's column security matches). Add a test configuration that hides it.
- **B6. `risk-bff.openapi.yaml` `RiskSettingsView.matrix`; `risk-settings.schema.json` `RiskMatrix`. A missing matrix cannot be returned.**
  - `matrix` is required, with at least one band and 25 cells. Yet `matrixVersion: null` means no row exists, which is the normal start of a client environment (plan "Simplicity check").
  - `getRiskSettings`, which the register and form call, must then break the contract or invent a band. P16 and P-01 forbid inventing one.
  - Fix: make `matrix` nullable, or allow zero bands in the view, and add the no-row case to TS-06.

## Worth fixing
- **CR-F023-01 and CR-F023-02 miss mock and contract changes.**
  - `record-rules.ts` `PARENT_COLUMN` needs the three new tables. Without it their rows are saved with no scope and nobody can see them.
  - `role-rights-copy.ts` `KIND_CLASS_OF_ENTITY_SET` needs them too, or the mock skips the role step on them (FR-025). "The same row" for the grant has no place there, as the mock judges only `view`.
  - RS-21 belongs in `table-privileges.ts`.
  - Parts C and D do not list the F-005 Web API contract, from which the mock reads columns.
  - F-006 `data-model.md` section 3 needs the new grant.
- **TS-05 and CR-F023-01 part B:** `srih_rating` is already `readOnly`, so the mock refuses it as RS-08 before any RS-20. Expect RS-08, or order the rules.
- **Clear contradiction:** `data-model.md` §1.1 keeps `escalatedTo` after a clear. `architecture.md` §15.4 S4 clears `escalatedTo`, `By` and `On`. Pick one. Also say that the `level` filter matches only `escalated = true`.
- **`escalateRisk` order of checks:** a second save that arrives just after the first reads the same level, so it may get `changed: false` rather than 412 (Story 3 sc. 8). State which check runs first, and what `notified`, `notNotifiedCount` and `noContactsSet` hold when nothing changed.
- **`data-model.md` §3 and the contract disagree:**
  - `RiskPage` omits `total` and `pageSize`; `RiskMatrixView` omits `total`.
  - `LinkedPerson` puts `side` at the top and omits `version`; `RelatedRecord` omits `version`.
  - The settings and contacts views omit their versions.
- **Risk categories (R-10):** there is no `risk-category` list. F-014's `rowsOfList` puts every category outside the two organisation parents into its `category` list (`reference-values.ts`), so risk categories and their parent would appear there. Name the change and add it to a CR.
- **TS-03:** `npm run probe` has seven fixed doors and a retail identity. It does not run six risk doors for each seeded user. Describe a system sweep like `register-ring-fence.test.ts`, and say what the probe itself gains.
- **CR-F023-02 part C and TS-04:** put F-023's surfaces in their own `RISK_SURFACES` list. F-006's pack names `RING_FENCING_SURFACES` exactly, which is why F-014 and F-050 keep separate lists.
- **`risk-screens-ui.md`:**
  - The form does not say how scope (without that word) and sensitivity are chosen, though `createRisk` requires both.
  - No door is named for the person, role, issue or interaction pickers.
  - Issues and interactions share one section and count, while FR-008 names two lists, each with its number.
  - UI-03 cites TS-30 for contrast; it is TS-27.
- **`threat-model.md` (ADVISORY):** history and event rows are written as the user, so a user with store create rights could add a false row outside the doors. Add the threat, and have F-032 check an event against the risk's flag (OI-F023-05).
- **G3 pack §4** records the G2 check as PASSED. It is STALE on the files as they now stand.
- **Speed tests:** Story 2 sc. 7 and SC-007 still require the 95% measure in this feature. The plan moves it (DEC-F023-13) under WVR-PERF-01, which is not in `governance/decisions/`, while "Complexity Tracking" says no waiver is requested. Record the waiver at G3 and correct that line.

## Proposals the approver confirms by approving
| ID | Default |
|---|---|
| Q1 to Q5, FR-011, FR-020 | Already accepted at spec feedback 1 |
| DEC-F023-03 | A user holding only Relationship Owner cannot own a risk |
| DEC-F023-04 | Soft delete and archive are one action; no restore |
| DEC-F023-06 | Message wording M-01 to M-19 |
| DEC-F023-09, -10 | Required fields; the 16 named risks |
| DEC-F023-11, -12 | No reopen; order by escalated, rating, title; 1,000 cap |
| DEC-F023-13 | Quick speed checks only in this feature |

Still a person's to give at G3: DEC-F023-01, -02, -05, -07, -08 and the D14 confirmation (OI-F023-03). OI-F023-06 (E09): the plan provides for logging and screening pack text (R-14, TS-33), but no text exists yet to check.

## Checked and found sound
- Every FR, NFR and SC has a row in the requirement-to-design map.
- All 20 principles are in the Constitution Check, and open ones are not marked passed.
- The cross-file `$ref` targets into F-006, F-013 and F-014 exist (checked by text search, not a parser).
- The escalation change set fits `applyChangeSet` (2 to 10 writes, all or none, client-made ids), and the mock restores on any refusal.
- The escalation-event fields hold no description or actions, and only contacts who pass `mayOpen` are named.
- The ADRs for the schema changes give real alternatives. There is no new package, service, direct call or service identity.
- Cost is stated as zero with reasons, with an owner; rollback is stated.
- `architecture.md` §15 has context, containers, boundaries and five sequences with failure paths.

# G3 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Needs input.** Third G3 submission, after plan feedback 2 (`review/plan-feedback-2.md`, not approved). The blocking finding B5 and both "worth fixing" items are applied. Two things are needed from people before approval:

1. **Run the Spectral lint** (section 7). It did not run in this session. The OpenAPI parse passed.
2. **Answer, or decide on, the two G2 conditions** OI-02 and OI-04 (section 5).

The spec is unchanged since G2, so G2 stays valid.

## 1. What you are approving

All paths are under `specs/037-public-feeds-and-consultation/` unless they start with `docs/`.

| File | SHA-256 |
|---|---|
| `spec.md` (unchanged, G2) | `a241ec10b8927d2121f1ee6fa0746a5fa78a9915048e698b2d26edcc24956bca` |
| `plan.md` | `148f16e53279ab3ed302046df45312cfe1d975c4675ca48fdaa75c42c8c9cdd6` |
| `research.md` | `ebadb4ac1a1034ef6c94137c62567d6976daa39ea024e7512ce96136b31d685f` |
| `data-model.md` | `341d7dc240bc2e4707594f60496d2b03eaaa27cbfaa8df3093b813469244dc7a` |
| `quickstart.md` | `0d44e1209bce74f2129ac5c1b777243be3ffe6ab8ebcdc4dad1ee201186ddbef` |
| `contracts/public-feeds-mock.openapi.yaml` | `41cc59dde53b030afdbd2e66b88491659c178da46341e70f4faf8dee64a7aa94` |
| `contracts/consultation-portal-mock.openapi.yaml` | `ea948372899a18c9505158b3cd54b321d0648fb6e6c3b28ffcaa6a73f525e020` |
| `contracts/public-sources-ports.md` (unchanged) | `8d5d3c049d37852379fd1f5e6d32033480a977731f78d4835606adbeea25bd48` |
| `contracts/public-sources-seed.schema.json` | `0ee870477a6a268f00d43024bf21665630e4d296b4b6ba0a6138579cf2e0dae6` |
| `contracts/public-sources-settings.schema.json` (unchanged) | `879a246c7eebd2c08c95ca7b4aca99108df2476564421f9b43633d9fa9ebaade` |
| `architecture/ADR-F037-01-public-source-mocks-have-their-own-listeners.md` | `5860404645ff19fb7764eb174b5bd1b5932b9b74fb98e5cd8b78a6f878b03fd2` |
| `architecture/ADR-F037-02-one-service-persona-per-public-source-connector.md` | `aecc93e56f9783bf58a817d93e3a8780f519533d81bbcf640854d6529a7753f3` |
| `architecture/ADR-F037-03-caller-held-read-position-with-boundary-identifiers.md` | `2c06462254ba35bccb0b6c6aa3aa6ea1f5e8fe0441851a76582040eaced81a48` |
| `architecture/ADR-F037-04-four-pack-item-kinds.md` | `fa9aae330bf1ea4d55f936ca662990b6313398392528ce5f85ed4e15953c9834` |
| `architecture/ADR-F037-05-engine-run-credential-for-the-connector.md` | `cc0ad2b96d197a849efab8a831a7e31b003cfbc8a7966f0fac9ac61fa49c92f5` |
| `connector-specifications/CON-15.md` (D11) | `253d1ec743116cdccc7bc6fc4820c12d6c7774b0347d2f3285cf60bcda27801a` |
| `connector-specifications/CON-16.md` (D11) | `0eb8dc2f60a816714e55fa138a6be9021c6f3ac0c407c32a4d7905de419dc176` |
| `mock-specifications/feeds-mock.md` (D15) | `6539a4c141f3ec23aec7f8556debd16b802917abf394cc8b4feafc1ea63ddefc` |
| `mock-specifications/portal-mock.md` (D15) | `28d0004cec480c7c044b74d8f4a8648b0c86312867d4d267de52523deef928b1` |
| `threat-model.md` (D04) | `fea1c4240de98c3ca3b8bbe5048e3b2f05d6f2a5372ddb20d2d4a4c02d67961e` |
| `privacy-assessment.md` (D12) | `134df52f2c610cc5af2744e6e0761e82d6ce9a7f086da464e28a26deb1c3395c` |
| `ring-fencing-residency.md` (D14) | `6c5d89b496ba7ac631a6c79ea54b5f041a1fcce05957dac7a9b7aa78c2eed65d` |
| `nfr-verification-plan.md` (D05) | `e66678af4768af58198e80e004c9e154607ce6a2ea2115f6c8689e75bbaf4ffc` |
| `test-strategy.md` (D07) | `fdceb8432ba0d54013150880b102babaf1b407874ba5dc9ec4a1894250ca7ea6` |
| `cost-model.md` (D13) | `a7f8868cd23ea3ec9a86c1caa444d8c299fdef1329f5e575b6da647c920c6c69` |
| `checklists/spec-changes.md` | `d5331164a3c2debb466813abbb2327d57ac4f1d4561b83815f5de152f0aaef90` |
| `review/replanning-items.md` | `d3fb583659b732ebb1740d165c61dc4d4aea1e5e72a3e8bb581b72119af460a9` |
| `review/impact.md` | `06bce772d6fa2f75d2faf1d0a61f6c4b404b561e6c07af710593294d2788f684` |
| `docs/architecture/architecture.md` (§15; before this feature `771d4b5c764b`) | `cd4257721c8ef65268b0aec035503302ff77721dd610766986c206beb0cf38a8` |

Hashes from `check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

1. CON-15 reads directory changes, policy items and open consultations; CON-16 reads a submission's receipt and status. Both are read only, act as their own service identity, send only `public` values and read only approved sources.
2. Each mock has its own loopback listener (3448 and 3449), request log, status view and fault behaviour, and accepts only credentials issued on its run. The shared mock-control router is not changed.
3. The scenario engine gives the connector's identity a credential on the engine's own run, and its steps are accepted only for two named cast people. Runs share no state.
4. The pack goes from 2.10.0 to 2.11.0 with four new item kinds, identified `PACK-ITEM-7nnnnn`, and their answer-key entries, from templates with no AI.
5. No new package, BFF route, screen, Graph scope, store, region or charge. Six additive change requests (CR-F037-01 to 06).

## 3. How plan feedback 2 was handled

| Point | Done |
|---|---|
| B5 identifiers | `PACK-ITEM-71nnnn` directory change, `72nnnn` policy item, `73nnnn` consultation, `74nnnn` submission, `79nnnn` made by the feeds mock. F-043's contracts are not widened. Rewritten: both mock contracts, seed schema, data-model §2, both "Scenario engine intake" sections, ADR-F037-04, DEC-F037-12, CR-F037-03 |
| B5 range check | The simulation cast builds `001` to `031` only; a search for `PACK-ITEM-7` across code, data, tests and specs found nothing before this change; data-model §2 has the detail. T-SEED-09 guards it |
| B5 test | T-ENG-05: a step naming a new item validates, plays and is logged |
| B5 existing tests | `samples.test.ts` and `scenario-engine-repeat.test.ts` need no edit and should pass. **Inferred** from the merged code, **not run** (this round runs no test suites). Reasons in `test-strategy.md`; recorded in `review/impact.md` |
| G2 conditions | Whole sentence quoted in `plan.md`, `ring-fencing-residency.md` and `CON-16.md`; put to you in section 5 |
| Lint and parse | Parse run and passed; lint not run (section 7) |

**Reviewer note on B5.** "Leave F-043 unchanged" is read as: no F-043 contract, schema or engine rule changes for B5. CR-F037-03, which you asked to have rewritten, still edits item references in three F-043 sample files and in `government-side.test.ts` (with its one local-profile lodge case). Without that, the samples keep naming placeholder items that the new mocks refuse, and FR-021 and US4-16 fail. CR-F037-02 (probe) and CR-F037-06 (credential grant) also change F-043 code, as before. If you meant that no F-043-owned file may change at all, reject and say so.

## 4. Review results

Plan review pass 2 (`reviews/plan-review.md`): 1 blocking (B5), 2 worth fixing. This revision has not been re-reviewed. Ring-fencing findings RF-F037-01 and RF-F037-02 are open (`ring-fencing-residency.md` §4).

## 5. Questions for you, then decisions and open items

### The two G2 conditions on this gate

`G2.yaml`: "Conditions carried to G3 (plan): OI-02 (SYS-023 purpose text and F-045 description change requests, product owner and catalogue owner) and OI-04 (receipt identifier class, catalogue owner and compliance owner) answered before the plan relies on them; until then the most restrictive reading applies."

Neither is answered. The plan relies on neither answer.

| Question | Who answers | Restrictive default in force until answered |
|---|---|---|
| **OI-02**: will the SYS-023 `purpose` text (and the SIM §3.2 CON-16 row) and the F-045 description be changed to say CON-15 reads consultations? | Product owner; catalogue owner | CON-16 reads only a submission's receipt, status and the consultation it answers. The portal mock has no consultations interface. No human-owned text is edited or treated as already changed |
| **OI-04**: what class is the submission receipt identifier? | Catalogue owner; compliance owner | Handled as not published: sent only in the one read back to the portal that issued it (Decision Q3), never logged or put in an error, nothing else sent. It goes to the loopback mock only, and CON-16 is not set to live |

To approve G3 with either still open, record that you accept the default and give the date by which it is answered. **PROPOSAL**: OI-02 before F-045's plan; OI-04 before G4.

### Decisions and other open items

| # | Item | Owner | By |
|---|---|---|---|
| 1 | Accepted as proposed in plan feedback 1, recorded by this approval: DEC-F037-04 to 08, 16 and 17 | Product owner | This gate |
| 2 | Confirmed by approving G3: ADR-F037-01 to 05; DEC-F037-01 to 03, 09, 10, 12 to 15, 18, 19. DEC-F037-12 now includes the identifier range | Architect; security lead; tech lead; test lead | This gate |
| 3 | Change requests CR-F037-01 to 06; ports 1.0.0 and settings schema 1.0.0 | Architect | This gate |
| 4 | **DEC-F037-11**: version-only review records GEN-017 and GEN-009-R7 after re-derivation | Product owner | Before G5 |
| 5 | **DEC-F037-20**: how F-045's job reads an engine run for the showcase | F-045 planner; architect | F-045's G3 |
| 6 | **RF-F037-01**: may a public source outside Australia be read? Refused until decided | Compliance owner | Before live |
| 7 | Carried from G2: OI-01, OI-03, OI-05 | As spec | As spec |

**Conditions, not passes**: P5 (lint not run), P6 (live identity), P7 (simulated early warning), P9 (real source location), P12 (headroom at F-036).

## 6. Changes since G2

Spec: none. `docs/architecture/architecture.md`: §15 (not changed in this round). No human-owned file was edited.

## 7. Checks

| Check | Result |
|---|---|
| OpenAPI parse | **PASS** (Observed, 2026-12-08, after the identifier change) |
| Spectral lint | **NOT RUN** |

**Observed** (2026-12-08):

- Parse and compile, by a temporary Vitest file run alone and then removed, 4 of 4 passed: both OpenAPI files parse, references resolve and schemas load; the repository's data-class, error-body, security and idempotency rules hold; both JSON schemas compile; the seed schema accepts a good record of each kind and the feeds duplicate and malformed fixtures, and refuses an added field, a cast identifier and a kind and range mismatch; the `PACK-ITEM-` patterns in F-043's contracts accept the new identifiers and refuse the old `SRC-` form.
- `check_gate.py --gate G2`: PASSED. `check_residency.py`: PASSED (0 region problems, 12 unrecorded locations, none added by F-037). `check_graph_scopes.py`: PASSED.

**Not run**:

- Spectral lint: `npx` needs an approval this session cannot give, and Spectral is not installed in the repository. Run from the repository root, then record the result here: `npx --yes @stoplight/spectral-cli@6.17.1 lint "specs/037-public-feeds-and-consultation/contracts/*.openapi.yaml" --ruleset .spectral.yaml`
- `check_registers.py`.
- Build, lint, type check and the test suites, including the two F-043 tests: planning round, no product code changed.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Run the lint. If it passes, answer OI-02 and OI-04 or accept their defaults with a date, then approve G3.

Waiting for human decision on G3.

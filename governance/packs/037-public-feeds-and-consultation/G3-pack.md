# G3 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Ready for review.** Second G3 submission, after plan feedback 1 (`review/plan-feedback-1.md`, not approved). The four blocking points and every "worth fixing" point are applied. The spec is unchanged since G2, so G2 stays valid. **One check is still not run: Spectral lint** (section 7). Run it before approving.

## 1. What you are approving

All paths are under `specs/037-public-feeds-and-consultation/` unless they start with `docs/`.

| File | SHA-256 |
|---|---|
| `spec.md` (unchanged, G2) | `a241ec10b8927d2121f1ee6fa0746a5fa78a9915048e698b2d26edcc24956bca` |
| `plan.md` | `94c3bb9f6812fe5ca8db42020f1711c9584e47876efa4d75b00d35fb1c78fd80` |
| `research.md` | `bedd88522b220fc4240513e16e475a403cf800ca55115162434567d03fb0eb03` |
| `data-model.md` | `2172952b9055e5835cd4ad49727152a58a99fd133bfc4b02fec09e0858fd5aaf` |
| `quickstart.md` | `3f773f78b79d67a5980bb95e197d1f7bf0514e810b48c5d6a8e15dee0ec082c9` |
| `contracts/public-feeds-mock.openapi.yaml` | `4f9dc146425e26a933f8ca8e7650a1b753057fe9f70b67eebcde312a796bb616` |
| `contracts/consultation-portal-mock.openapi.yaml` | `eaf30b13f22ccfda258f3d8302881bfb6febafea53577f53a4eb52bbf89e3805` |
| `contracts/public-sources-ports.md` | `8d5d3c049d37852379fd1f5e6d32033480a977731f78d4835606adbeea25bd48` |
| `contracts/public-sources-seed.schema.json` | `aa80410a1e7b64293c695ac49639cf9c8296a6234ecb7d74a79797bc173820c9` |
| `contracts/public-sources-settings.schema.json` | `879a246c7eebd2c08c95ca7b4aca99108df2476564421f9b43633d9fa9ebaade` |
| `architecture/ADR-F037-01-public-source-mocks-have-their-own-listeners.md` (replaces the router ADR) | `5860404645ff19fb7764eb174b5bd1b5932b9b74fb98e5cd8b78a6f878b03fd2` |
| `architecture/ADR-F037-02-one-service-persona-per-public-source-connector.md` | `aecc93e56f9783bf58a817d93e3a8780f519533d81bbcf640854d6529a7753f3` |
| `architecture/ADR-F037-03-caller-held-read-position-with-boundary-identifiers.md` | `2c06462254ba35bccb0b6c6aa3aa6ea1f5e8fe0441851a76582040eaced81a48` |
| `architecture/ADR-F037-04-four-pack-item-kinds.md` (new) | `47fafcbefb66ddf76cf3abd83a8fcd32425e8008cfa909dd72cfa88e1c06e2c6` |
| `architecture/ADR-F037-05-engine-run-credential-for-the-connector.md` (new) | `cc0ad2b96d197a849efab8a831a7e31b003cfbc8a7966f0fac9ac61fa49c92f5` |
| `connector-specifications/CON-15.md` (D11) | `253d1ec743116cdccc7bc6fc4820c12d6c7774b0347d2f3285cf60bcda27801a` |
| `connector-specifications/CON-16.md` (D11) | `b3db747d4f9352ab1db3041d1484155554fe15d8d0880d284b504f5125b5c38f` |
| `mock-specifications/feeds-mock.md` (D15) | `ffd8fab2887bf05584414caf1d766bdfa2ae0ed643641f3b058df9f211511710` |
| `mock-specifications/portal-mock.md` (D15) | `624f3f300e3c22e3c2220aae3bc4c37bcb2accd366ce54a22dfa5180f8741821` |
| `threat-model.md` (D04) | `fea1c4240de98c3ca3b8bbe5048e3b2f05d6f2a5372ddb20d2d4a4c02d67961e` |
| `privacy-assessment.md` (D12, unchanged) | `134df52f2c610cc5af2744e6e0761e82d6ce9a7f086da464e28a26deb1c3395c` |
| `ring-fencing-residency.md` (D14) | `c8ed9f68ddce22deeee728461d13be54e354b08a9bfc743693c7bc0471e6e87d` |
| `nfr-verification-plan.md` (D05) | `e66678af4768af58198e80e004c9e154607ce6a2ea2115f6c8689e75bbaf4ffc` |
| `test-strategy.md` (D07) | `db147bc35be7a1a992f0ce877d5052d4dbb73ee48844c176235f54bc5cc68620` |
| `cost-model.md` (D13, unchanged) | `a7f8868cd23ea3ec9a86c1caa444d8c299fdef1329f5e575b6da647c920c6c69` |
| `checklists/spec-changes.md` | `d5331164a3c2debb466813abbb2327d57ac4f1d4561b83815f5de152f0aaef90` |
| `review/replanning-items.md` | `7c4c6462a26d801c3354c3dc0f9eb25ceb4f4341c040745123e0af175fe4377c` |
| `review/impact.md` | `b883458b587bce8a50e9884b34840ebc5ab30192dd4fa24255818e2f5ebdb0cb` |
| `docs/architecture/architecture.md` (§15; before this feature `771d4b5c764b`) | `cd4257721c8ef65268b0aec035503302ff77721dd610766986c206beb0cf38a8` |

Hashes from `check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

1. CON-15 reads directory changes, policy items and open consultations; CON-16 reads a submission's receipt and status. Both are read only, act as their own service identity, send only `public` values and read only approved sources.
2. Each mock has its own loopback listener (3448 and 3449), request log, status view and fault behaviour, and accepts only credentials issued on its run. The shared mock-control router is not changed.
3. The scenario engine gives the connector's identity a credential on the engine's own run, and its steps are accepted only for two named cast people. Runs share no state.
4. The pack goes from 2.10.0 to 2.11.0 with four new item kinds and their answer-key entries, from templates with no AI.
5. No new package, BFF route, screen, Graph scope, store, region or charge. Six additive change requests (CR-F037-01 to 06).

## 3. How plan feedback 1 was handled

| Point | Done |
|---|---|
| B1 token check | Own listener per mock with `findRunByCredential`; 403 for another persona of the run kept and tested (T-ACC-01) |
| B2 engine runs | Engine grant on its own run (ADR-F037-05, CR-F037-06); T-ENG-01 to 03 |
| B3 cast people | Explicit mappings in both mock specifications; test identities refused; person and item mismatch refused; research R-11 corrected; `government-side.test.ts` in CR-F037-03 |
| B4 request evidence | Per-mock log with every parameter, header and body field name, no cap; T-DCF-01 fails on an undeclared field |
| Worth fixing | All applied: faults in the mocks, named duplicate item, malformed payload placement, UUID v4 request id, retry waits and 45,000 ms budget, `no_progress`, parsed address, exact `Australia`, closed seed forms, receipt id redacted, G2 note quoted, duration and retry count, ADR for CR-F037-05, the small errors |

Found while applying it and fixed: the lodging needs an `Idempotency-Key` (API-08); the two new mock contracts must be listed in `served-contracts.ts` or its guard test fails (CR-F037-04); P6 now also cites GTE-SEC-03 and GTE-INT-05.

## 4. Review results

Plan review 1: `reviews/plan-review.md`. This revision has not been re-reviewed. Ring-fencing findings RF-F037-01 and RF-F037-02 are open (`ring-fencing-residency.md` §4).

## 5. Decisions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | Accepted as proposed in plan feedback 1, recorded by this approval: DEC-F037-04 to 08, 16 and 17. DEC-F037-07 now keys a receipt on `Idempotency-Key`; DEC-F037-08 has the corrected waits and the budget | Product owner | This gate |
| 2 | Confirmed by approving G3: ADR-F037-01 to 05; DEC-F037-01 to 03, 09, 10, 12 to 15, 18, 19 | Architect; security lead; tech lead; test lead | This gate |
| 3 | Change requests CR-F037-01 to 06; ports 1.0.0 and settings schema 1.0.0 | Architect | This gate |
| 4 | **DEC-F037-11**: version-only review records GEN-017 and GEN-009-R7 after re-derivation | Product owner | Before G5 |
| 5 | **OI-04**: the receipt identifier's class. The G2 note says it is "answered before the plan relies on them; until then the most restrictive reading applies", and sets no gate. **PROPOSAL**: answer before G4 | Compliance owner; catalogue owner | Proposed: before G4 |
| 6 | **OI-02**: human-owned texts still name CON-16 for consultations; the plan follows Decision Q1. **PROPOSAL**: before F-045's plan | Catalogue owner; product owner | Proposed |
| 7 | **DEC-F037-20**: how F-045's job reads an engine run for the showcase | F-045 planner; architect | F-045's G3 |
| 8 | **RF-F037-01**: may a public source outside Australia be read? Refused until decided | Compliance owner | Before live |
| 9 | Carried from G2: OI-01, OI-03, OI-05 | As spec | As spec |

**Conditions, not passes**: P5 (lint not run), P6 (live identity), P7 (simulated early warning), P9 (real source location), P12 (headroom at F-036).

## 6. Changes since G2

Spec: none. `docs/architecture/architecture.md`: §15. No human-owned file was edited.

## 7. Checks

**Observed** (2026-12-08):

- Contract parse and compile, by a temporary Vitest file that was then removed: both OpenAPI files parse, references resolve, schemas load; both JSON schemas compile; the seed schema accepts a good record of each kind and the duplicate and malformed fixtures, and refuses an added field. The same script checked the repository's data-class, error-body, security and idempotency rules: 4 of 4 passed. One later edit changed one data-class value (`DirectoryChangeKind` to `public`, to match the data model).
- Gate-control ids compared with `gate-catalogue.yaml` 2.7.0: every cited id exists.
- Every test id cited in the plan set is defined in the test strategy.
- `check_gate.py --gate G2`: PASSED. `check_residency.py`: PASSED (0 region problems, 12 unrecorded locations, none added by F-037). `check_graph_scopes.py`: PASSED.

**Not run**:

- Spectral lint: `npx` needs an approval this session cannot give. Run: `npx --yes @stoplight/spectral-cli@6.17.1 lint "specs/037-public-feeds-and-consultation/contracts/*.openapi.yaml" --ruleset .spectral.yaml`
- `check_registers.py`: the Python module `jsonschema` is not installed.
- Build, lint, type check and the test suite: no product code changed.

## 8. Recommendation (the agent's, not a decision)

Run the lint, then approve G3 if it passes.

Waiting for human decision on G3.

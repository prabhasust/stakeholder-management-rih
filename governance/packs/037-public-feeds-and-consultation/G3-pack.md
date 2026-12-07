# G3 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Ready for review.** First G3 submission. The spec is unchanged since G2 (`checklists/spec-changes.md`), so G2 stays valid. **The OpenAPI contracts were not parsed or linted in this session, so P5 is not marked passed.** The parse is the first task of the tasks stage (T-CTR-00); see section 7.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` (unchanged, G2) | `a241ec10b8927d2121f1ee6fa0746a5fa78a9915048e698b2d26edcc24956bca` |
| `specs/037-public-feeds-and-consultation/plan.md` | `55be6007f1b86a57049f12ff1c567129443c78d24eaa9d83f2ab3c27216776f4` |
| `specs/037-public-feeds-and-consultation/research.md` | `cf54f9b27546ce74f6395222df3cfee951414e56c6f2fb8c487985c34f60dda7` |
| `specs/037-public-feeds-and-consultation/data-model.md` | `ec679a6e4f067c09d768595c3e6e715f66a9015fbcf6c1fc81cc23625049a22d` |
| `specs/037-public-feeds-and-consultation/quickstart.md` | `acff8533874f36551dddbd928f74c0cf1dcb4f9b957d6d5eb096ba83d6a6cb37` |
| `specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml` | `0ddf6bacefe6d47e288a4469a88fc4528cee49f0e8875301cd88f60e1f64cca7` |
| `specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml` | `5dab47bf3ceef4ea72110f6d41e6a1c4ec27bc924efa621cedc760f5f6d75fe2` |
| `specs/037-public-feeds-and-consultation/contracts/public-sources-ports.md` | `1d3ebce80133d8e6ececac1cc5bdba48a8f79b9cfcc0e55077b98f1422034969` |
| `specs/037-public-feeds-and-consultation/contracts/public-sources-seed.schema.json` | `d46c83fb1727ede4124c9ad6b7028df09f3ab4d8220d07976f31097e7b897a07` |
| `specs/037-public-feeds-and-consultation/contracts/public-sources-settings.schema.json` | `5f2be9f251d6ab7c6ecac75db27dd41c342c73e40cd9cc27e894583aca4739ea` |
| `specs/037-public-feeds-and-consultation/architecture/ADR-F037-01-public-source-mocks-on-the-mock-control-router.md` | `121a4a28dd2ab9ab2da2bb30329d5db14d191100036494ba487b011390aa6335` |
| `specs/037-public-feeds-and-consultation/architecture/ADR-F037-02-one-service-persona-per-public-source-connector.md` | `f342c9e8cc94ac263b3b67066d386ae5ac506047a1358da68c534c0aa8d68d7a` |
| `specs/037-public-feeds-and-consultation/architecture/ADR-F037-03-caller-held-read-position-with-boundary-identifiers.md` | `db8b457b39b7e0efae6b4b889f4bdd6afceba61e935539d7e7324836afec2dac` |
| `specs/037-public-feeds-and-consultation/connector-specifications/CON-15.md` (D11) | `794bd33832706ecbead78975a98c8c9c3de2b5577b9c419ed090cedf98f8bb8f` |
| `specs/037-public-feeds-and-consultation/connector-specifications/CON-16.md` (D11) | `5a87cbd3416957316a643f4c9eeb5d486b9f59242f710729b170432b2652ca60` |
| `specs/037-public-feeds-and-consultation/mock-specifications/feeds-mock.md` (D15) | `1b9d43083da47c8756ab39ba3a316ece2dd397b0fca6fa1cc0cef7efb50e4f7f` |
| `specs/037-public-feeds-and-consultation/mock-specifications/portal-mock.md` (D15) | `70fe3df190ba513aceb423e3862bb99e95c01ec27cfbfe1d543a757f69e14e22` |
| `specs/037-public-feeds-and-consultation/threat-model.md` (D04) | `af8a597f7bf2bd7afa1f45f73699ce87cabdde2fd18a181e2aec15689d95da24` |
| `specs/037-public-feeds-and-consultation/privacy-assessment.md` (D12) | `134df52f2c610cc5af2744e6e0761e82d6ce9a7f086da464e28a26deb1c3395c` |
| `specs/037-public-feeds-and-consultation/ring-fencing-residency.md` (D14) | `af692361f107a197433b3f21ecbcdc8efb5f13e6c115aa4609bf29a4fe62fad4` |
| `specs/037-public-feeds-and-consultation/nfr-verification-plan.md` (D05) | `4f4237fa8ae8aee47df72fa9b4f13bc82150a1c5a5466ae931cfe3b1c164f838` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` (D07) | `0bd1fdabb603288d4a6178d5f977ce29b764f15fa5ca21a84de614ddb8165c47` |
| `specs/037-public-feeds-and-consultation/cost-model.md` (D13) | `a7f8868cd23ea3ec9a86c1caa444d8c299fdef1329f5e575b6da647c920c6c69` |
| `specs/037-public-feeds-and-consultation/checklists/spec-changes.md` | `d94973ceed3a385c4a9204fb5a235b0495d3c069f1d983dc15d3a407099e8fba` |
| `specs/037-public-feeds-and-consultation/review/replanning-items.md` | `f8af976583e03455fec4f02b7d0f25dd9f782efc3363a8615a53cd0fd1cd161c` |
| `docs/architecture/architecture.md` (§15 added; before `771d4b5c764b`) | `1dc0b405ba82417b178a4fefb3fbc765a8d34475de327d83ef225d3bc27e2576` |

Hashes from `check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

1. CON-15 reads directory changes, policy items and open consultations. CON-16 reads a submission's receipt and status. Both live in one new module, `connectors/public-sources/`. They are read only and act as their own service identity. They send only `public` values and read only sources on an approved list.
2. Both mocks mount on the existing mock-control router: `/directory` and `/policy` for the feeds mock, `/gov` for the portal mock. The SIM paths are used unchanged, with no new port (ADR-F037-01). Each mock lets only its connector's new fixed persona read (ADR-F037-02). The portal refuses any lodging by the hub and logs the refusal.
3. The caller holds the read position: a time plus the item ids at that time. Nothing is lost or repeated, and a failed read leaves the position unchanged (ADR-F037-03).
4. The pack goes from 2.10.0 to 2.11.0 with four new item kinds and their answer-key entries, all from templates with no AI. All 26 seed files are re-derived.
5. No new package, BFF route, screen, Graph scope, store, region or charge. Run cost is 0. There are five additive change requests on F-002, F-003, F-013 and F-043 files (CR-F037-01 to 05).

## 3. Trace coverage

- FR-001 to FR-027, NFR-001 to NFR-004 and SC-001 to SC-008 each map to a design element and a named test ("Requirement-to-design map" in the plan; `test-strategy.md`). Every test id cited in the plan set is defined in the test strategy. **Observed** by a grep.
- `check_traceability.py` was not run: `tasks.md` does not exist yet. GTE-SPEC-02 is checked at G4.

## 4. Review results

No independent review has been run on this plan; a builder does not arrange its own review. Ring-fencing findings RF-F037-01 and RF-F037-02 are open (`ring-fencing-residency.md` §4).

## 5. Decisions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | Proposals confirmed by approving G3: ADR-F037-01 to 03, DEC-F037-01 to 10, 12 to 15, 17 (P-01, P-02, P-05, P-06 and P-07 values included) | Architect; tech lead; test lead; product owner | This gate |
| 2 | Change requests CR-F037-01 to 05 (all additive). New ports 1.0.0 and the settings schema 1.0.0 | Architect | This gate |
| 3 | **DEC-F037-11**: a person writes version-only review records GEN-017 and GEN-009-R7 after re-derivation. Without them the identity seed is refused at start | Product owner | Before G5 |
| 4 | **DEC-F037-16 / OI-04**: the receipt identifier's class. Until it is decided, the identifier is never logged | Compliance owner; catalogue owner | Before G4 (G2 note) |
| 5 | **OI-02**: SYS-023 `purpose`, SIM §3.2 and the F-045 description still name CON-16 for consultations. The plan follows Decision Q1 | Catalogue owner; product owner | Before F-045's plan |
| 6 | **RF-F037-01**: may a public source outside Australia be read when only `public` values are sent? Refused until decided | Compliance owner | Before live |
| 7 | Contract parse (T-CTR-00, first task) and Spectral lint | Tech lead | Tasks stage (parse); G5 (lint) |
| 8 | Carried from G2: OI-01, OI-03, OI-05 | As spec | As spec |

**Conditions, not passes**: P6 (live identity), P7 (simulated early warning), P9 (real source location), P12 (headroom at F-036). **Not run**: P5 (item 7).

## 6. Changes since G2

- Spec: none.
- `docs/architecture/architecture.md`: §15 added (context, containers, boundaries B1 to B4, sequences S1 to S7 each with its failure path, locations, rollback).
- No human-owned file was edited.

## 7. Agent self-check

- I ran the "Plan and checklist" list of `prompts/author-self-check.md` and fixed what it found: one undefined test id in the data model and one path-parameter spelling in the test strategy.
- **Checks run (Observed)**:
  - `check_gate.py --gate G2`: PASSED.
  - `check_residency.py`: PASSED (0 region problems, 12 unrecorded locations, none added by F-037).
  - `check_graph_scopes.py`: PASSED.
  - `jq` parse of the two JSON schemas: OK.
- **Not run**:
  - The YAML parse of the two OpenAPI files. Running Node needed an approval this non-interactive session cannot give, so it moves to T-CTR-00.
  - Spectral lint: not installed.
  - `check_registers.py`: failed to start because the Python module `jsonschema` is missing.
  - Build, lint, type check and tests: no code changed.
- Agent context file update step skipped (AGENTS.md / CLAUDE.md are human-owned).
- INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G3. Items 3 and 4 of section 5 are due before G5 and G4 and do not block the tasks stage. Rules for the tasks stage: T-CTR-00 comes first, there is one change request per task, and the most restrictive option applies to anything else, recorded as an assumption.

Waiting for human decision on G3.

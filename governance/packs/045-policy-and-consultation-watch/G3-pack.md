# G3 pack — 045-policy-and-consultation-watch — prepared by agent for human review

**Needs input.** First G3 submission. The spec itself says the plan gate does not pass until three things are done by
people:

1. **OI-F045-SVC**: the Catalogue owner and security lead list the policy watch read as a third no-user use of SYS-006
   (draft text in `architecture/change-requests.md`). Until then the job refuses to register (fail closed).
2. **P-03**: the compliance owner answers §6 of `privacy-assessment.md` (REG-004, data classes, the P-01 rejection effect).
3. **DEC-F045-03**: the security lead confirms how "with that user's own access" is met for the receipt read. CON-16
   accepts only its own service identity (see section 5).

Also open: **OI-02** (due "before this feature's plan"; the plan relies on F-037's decision as built, not on the texts),
and the contract parse and lint (section 7).

## 1. What you are approving

All paths are under `specs/045-policy-and-consultation-watch/` unless they start with `docs/`.

| File | SHA-256 |
|---|---|
| `spec.md` (unchanged, G2) | `1daa23bb656d29e67f4e5e2fdf9c9e1f35409f3124908a1842522c79b608937d` |
| `plan.md` | `da1fb3495648f487d403f0fd031326dd85691878b6ee8396a4ab27c90e8e6832` |
| `research.md` | `e44357a12f190cc223d0ac22a4f94d751177b8187692afb4f491e70815c81020` |
| `data-model.md` | `21e9578f86cc54e1b47e328718ef7e972e79431758cb5eab68b48b60cb40140a` |
| `quickstart.md` | `38275540689548b10238a1d47ef2973ceb7579ba4c0692c312a7d855931f01c9` |
| `contracts/policy-watch-bff.openapi.yaml` | `ab2adc0d75ff824b3253563d2f8b3b2b4c44ea82087188878558ecf0a9dec38a` |
| `contracts/policy-watch-ports.md` | `c2bb906dd7453b359c977578428b0626099afacf216b83ab10aafff6bf0a3932` |
| `contracts/record-store-f045-delta.md` | `5bf54a97d64cc5b6b2d407087be011f22c5ec3d9ad7fc249590944ef6acfd7d7` |
| `contracts/policy-watch-answer-key.schema.json` | `9ad3f86f28e70fb488051c61a1de8de23b2766134e1f24cc955fb12c190c025d` |
| `contracts/policy-watch-ui.md` | `d62066f1fa676e63c36fad17e1f062c91b6af0c813c935e68115d2822837254d` |
| `architecture/ADR-F045-01-watch-read-as-a-listed-least-permission-job.md` | `13ac9ff9e3c8dbc281925415c87a988dabbf8e607b2dbd2ce0bd9cfc9918c1d9` |
| `architecture/ADR-F045-02-suggestions-worked-out-per-viewer.md` | `4323e17fb04caad2a59e576d7a5e880069d76004bcf39ed9b031ee103968a107` |
| `architecture/ADR-F045-03-receipt-read-decided-as-the-viewer.md` | `13c2c7a07e0ef4e207520dcf05383e86eafdb65121267ebdf4920bf2f86b72e3` |
| `architecture/ADR-F045-04-engine-run-grants-reach-the-watch-read-in-process.md` | `5a9d520b1816682a8be890b65fa4dc49ead2bee494b56a5e92d03ea1f38b9ca9` |
| `architecture/ADR-F045-05-five-tables-and-reuse-of-the-person-link.md` | `a3f5033c9385a876a75259ca16c2093fe51e002eb16b027b4d4eed680a407317` |
| `architecture/change-requests.md` | `ed0ebceea36e980df09575500b70eebdabd4f01c776123df078f677cfa4625e2` |
| `threat-model.md` (D04) | `8d63f16ccb47053636237967e96c185cab0a7db463cad5a10a5997a50957a299` |
| `privacy-assessment.md` (D12) | `42dee864874b00de16e44ce85c335512888913a2a1392a8884dd7a9448cf0c60` |
| `ring-fencing-residency.md` (D14) | `7cce375550ad252721955f30f40142a31029fc60335cd8388fda10dfac3d20dc` |
| `nfr-verification-plan.md` (D05) | `7b74144e94ed8cdd548a12baafc293260119af399f194d6a0ac42a1b93a5a97b` |
| `test-strategy.md` (D07) | `1f2ee27c69acad4b73d48162e80c44f353422dd4a06f17d375b6133a0dc65f3a` |
| `cost-model.md` (D13) | `fc3c64c400721f2c410539d9656afc7e29cce9aa64b950f0608198d161118677` |
| `checklists/spec-changes.md` | `37beea211ca2dd4acd79251c2e474e325aa848e37c8868ad7299ad636ed5b90a` |
| `docs/architecture/architecture.md` (§32 added; before `37f203143d53`) | `6a88768445db6ff792615584b42e2d7f451107be2c08fe2b735a7492dec48234` |

Hashes from `sha256sum` (**Observed**, 2026-12-18). `check_gate.py --hash` was run on `plan.md`, the BFF contract and
`architecture.md` and gave the same values (**Observed**). D11 connector specifications: none new. CON-15 and CON-16 are used
unchanged from F-037 (`connectors/public-sources/SPEC.md`), and CON-08 changes are in `contracts/record-store-f045-delta.md`.

## 2. Summary in five lines

1. A no-user F-012 job reads policy items and open consultations through CON-15. It stores them as watch items under
   a new persona that may touch only two tables. It never calls CON-16 and never reads people, issues, links or receipts.
2. Seven BFF doors and five screens (W1 to W5). Suggestions are worked out for each viewer on every read and never
   stored; one decision per pair is enforced by a unique key in the store.
3. Receipts are read through CON-16 only after the viewer's sight of the consultation is decided. A fresh status is
   stored only for an S&E Lead or Data Steward, and at most 10 receipts are read per list request.
4. Five new record-store tables. Person links reuse `srih_link`, and removing a link archives it. Five F-034 settings,
   including the approved source list, which allows only the two mocks.
5. Every FR-022 case is added to the pack from templates (no AI), with answer-key entries written first. Twelve
   additive change requests go to merged features. No package, Graph scope, region or charge is added.

## 3. Trace coverage

FR-001 to FR-022, NFR-001 to NFR-003 and SC-001 to SC-008 each map to a design element and at least one named test
(`plan.md` "Requirement-to-design map", `test-strategy.md`). Missing: none. SC-008 is a usability walk-through (a
Proposal), not an automated test.

## 4. Review results

No independent review has run on this plan yet. A builder does not arrange its own review, so the coordinator arranges
E02/E03, E04, E06, E12, E13 and E14. E09 (AI) is not triggered, because there is no AI behaviour.

## 5. Assumptions and open questions

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **OI-F045-SVC**: list "the policy watch read" with its exact set in Catalogue SYS-006 `acts_as` | Catalogue owner; security lead | Before G3 passes |
| 2 | **P-03**: answers to `privacy-assessment.md` §6 (REG-004 / DC-09, DEC-F045-18 data classes, P-01) | Compliance owner | Before G3 passes |
| 3 | **DEC-F045-03**: the receipt read decides sight as the user, then calls CON-16 as its Catalogue-listed service identity, sending only the receipt id. **Observed**: the portal mock refuses every persona except `MOCK-PORTAL-SERVICE-PERSONA` (PP-01). Accept this reading of FR-010, or ask for a change request to F-037 and the Catalogue | Security lead | G3 |
| 4 | **OI-02**: SYS-023 `purpose`, the SIM §3.2 CON-16 row and the F-045 brief still say CON-16 reads consultations | Catalogue owner; product owner | Was due before this plan |
| 5 | OI-04: receipt status class in SYS-023 `data_classes` | Catalogue owner; compliance owner | G3 (compliance point) |
| 6 | Product decisions DEC-F045-04 (store a status only for a Q4 viewer), -05 (P-01 rejection hides the pair for everyone), -06 (settings; interval 1 to 7 days), -07 (at most 10 receipt reads per list), -08 (receipt id shown to Q4 users only), -09 (exact organisation-name match; same scope), -13 (at most 50 + 50 suggestions), -15 (first read 365 days back), -19 (navigation item) | Product owner | G3 |
| 7 | Architecture decisions DEC-F045-02, -10, -11 (answers DEC-F037-20), -14, -17; ADR-F045-01 to 05; CR-F045-01 to 12 | Architect; security lead | G3 |
| 8 | DEC-F045-12 (pack version at rebase), DEC-F045-20 (RS numbers) | Tech lead | Before implement |
| 9 | P-02 glossary terms; OI-F045-SRC (real sources); OI-01 (tracker) | Glossary owner; client; product owner | As listed |

**Assumption** A-P1: the first read looks back 365 days (research R-06).

## 6. Changes since last approval

This is the first G3 submission. The spec is unchanged since G2 (`checklists/spec-changes.md`).
`docs/architecture/architecture.md` gains §32. No human-owned file was edited.

## 7. Agent self-check

**Rules followed**: A1, A4, A6; the plan list in `prompts/author-self-check.md`; `prompts/plan-context.md`
(cross-feature section, shared modules named, system view updated).

**Skipped step**: none. No agent context file was asked for.

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | PASSED (**Observed**) |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none of them SYS-006, SYS-013 or SYS-023 (**Observed**) |
| `check_graph_scopes.py` | PASSED, 0 problems (**Observed**) |
| `check_registers.py` | **NOT RUN**: the script failed to start (`ModuleNotFoundError: No module named 'jsonschema'`) |
| OpenAPI parse and schema compile | **NOT RUN**: running a parser needed an approval this session does not have; a temporary check script was written and deleted without running. T-CTR-01 runs it first at implement (DEC-F045-16) |
| Spectral lint | **NOT RUN** (not installed). Command: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml --ruleset .spectral.yaml` |
| Build, lint, type check, tests | Not run: planning stage, no product code changed |

**Stop events**: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Close OI-F045-SVC, get the compliance owner's §6 answers (P-03) and the security lead's answer on
DEC-F045-03, and run the contract parse and lint. Then approve G3, recording a date for OI-02 if it is still open.

Waiting for human decision on G3.

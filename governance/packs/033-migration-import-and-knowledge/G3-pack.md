**Ready for review**

# G3 gate pack — F-033 Migration, import and knowledge capture (plan)

| Field | Value |
|---|---|
| Gate | G3 (plan approved) |
| Feature | `033-migration-import-and-knowledge` (F-033), branch `sdd/F-033`, base commit `5ac6f018` |
| Prepared by | planning agent, role B04, 2026-12-10 |
| Previous gate | G2 approved 2026-12-10 by the product owner, no conditions (`governance/approvals/033-migration-import-and-knowledge/G2.yaml`) |
| Approvers | tech lead and architect (plan), security lead (OI-01, CR-F033-02 E, threat model), compliance owner (privacy, residency, Q5, DEC-F033-17), product owner (decisions DEC-F033-01, 02, 07 to 10, 12, 13, 15) |

## 1. What you are approving

SHA-256 computed with `sha256sum` (the same digest as `check_gate.py --hash`; that script matched for `plan.md`).

| File | SHA-256 |
|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` (unchanged since G2) | `92cc668ae574293bddc5745ac6275160100dbc4d692583b35242c00e7758d09f` |
| `specs/033-migration-import-and-knowledge/plan.md` | `03a5fb34c638e539c6af48d86b11d73f0b9180c2b5b6db231059e3e7c9be472b` |
| `specs/033-migration-import-and-knowledge/research.md` | `a8d931244503fe170607d0dca286e3ed8bd25c592490787086379e89687ece29` |
| `specs/033-migration-import-and-knowledge/data-model.md` | `df356800d888a46fa281527dd2004083ea91b8f85b371c96ce6c3805c26119a8` |
| `specs/033-migration-import-and-knowledge/quickstart.md` | `1530a1ad6041f47c36d132f08a9b50f13c22f29e5965eb98a1c06d7f7d7eafd9` |
| `specs/033-migration-import-and-knowledge/threat-model.md` | `347d95bc62026cd919b72df99a917bafa13a0cfda3ac860776c520ef6536f05d` |
| `specs/033-migration-import-and-knowledge/nfr-verification-plan.md` | `c8470c372f19358d5b9fa142099f94e629be1756b595f5f477b94e458b808591` |
| `specs/033-migration-import-and-knowledge/test-strategy.md` | `fa6500aa031b8d81c792aaea42b4a7501c118d3800739aef3705bdc48d689fef` |
| `specs/033-migration-import-and-knowledge/privacy-assessment.md` | `75cba0e577478202418062961132800be9745191a93b2bed473399b64a712813` |
| `specs/033-migration-import-and-knowledge/cost-model.md` | `df2933b08de0074100a8dad4fc75802021a32f904e9ecb9e4bc54963392a62f3` |
| `specs/033-migration-import-and-knowledge/ring-fencing-residency.md` | `adbc3e6f6d6f7c078258bfb5b66890e6905a445fb946567d74d5c25c2b081c15` |
| `contracts/migration-bff.openapi.yaml` | `98c69343d3c113abdd7ee17fcc6dcab937c745ab34a2bd97b9a05003d193803b` |
| `contracts/onenote-graph.openapi.yaml` | `4260dd64393003a3577c99762c82eac703b4a1681f42a1e9738a16f8d7807c0b` |
| `contracts/excel-graph.openapi.yaml` | `033bbaf0ccaccac88e5e17d08e9b903d869e4de72c68d9c79450de7ccd2192bc` |
| `contracts/notes-workbooks-ports.md` | `927e56389552487cb5c95a20826b49be085de1531430ab9e2d2892d2c3c9efcc` |
| `contracts/notes-seed.schema.json` | `8b37f1e665c7c05686e8ee0692bca969c53696cfa21750b664949aa7ef462268` |
| `contracts/workbooks-seed.schema.json` | `c86b6d8ee087a9bc4a2b7aeda8e5db309be7b928dc1fce8cbdf9bc93b5deebf6` |
| `contracts/migration-answer-key.schema.json` | `60d049007464dda6cd01a26b49639a208cdf34aa33c6cf0b525d27e37814b3c2` |
| `contracts/migration-screens-ui.md` | `483290dc2c9ce5c061d9f1c3a16a0e012535d85b8dcdc5a00256127c7b06ee38` |
| `architecture/ADR-F033-01-migration-in-steward-driven-steps.md` | `6eeaf8fd53ab8ea1a7fe7d7d2362f6f222e526c18c79e4451cefd2336138cbb4` |
| `architecture/ADR-F033-02-spreadsheet-first-load-order.md` | `d8678ec7ca21a625bd5e3cb654e2ff4f915e29924c0aa1bb22550fc81cb3cb50` |
| `architecture/ADR-F033-03-one-own-workbook-per-list.md` | `acaebdc3027df49f1ed27483266209bfcf4960f972715d66607dc70cdbc0953d` |
| `architecture/ADR-F033-04-file-formats-without-new-packages.md` | `d24dba51624c0ba86340f0bceb4581583b6e1433f127a4fa9df33eb7f45cba92` |
| `architecture/ADR-F033-05-onenote-pages-by-reference-until-confirmed.md` | `daa7b34cac044c9b485fbf37133d9af03917f573530e40185b5a440c6a146b0e` |
| `architecture/ADR-F033-06-session-proposals-through-the-f020-seam.md` | `e44530ed93a5ec5e7bc10ed0fa69f5deb28aa12c8c6fd23937e2203124b77a52` |
| `architecture/ADR-F033-07-dedicated-notes-and-workbooks-mocks.md` | `bf2a249bf51f75712be1a5602672a1cb2e5b49920b99a6ec14ed0064dcf60ce9` |
| `architecture/change-requests.md` | `63b5b1f79d118fe65740714424df6fb3561dbe0f2f7eeb4c5f4da10a0b56747d` |
| `connector-specifications/CON-06.md` | `b1703de7944099b2eb6cd5e81bbce7d8adaa9db9da4d0179efeeb12107b9ecb8` |
| `connector-specifications/CON-07.md` | `ab635ef389031f05765ddc6bbb5b8f42d4c7782fc7c9a4fc2230543791c28ee4` |
| `mock-specifications/notes-mock.md` | `a2e902b73bc4290ec0194a9bb58b24a538fd8554f947dffede85298f7b7092d4` |
| `mock-specifications/workbooks-mock.md` | `136c0f42d600e087bb07657e088d22d60dc3c80ff056c431214de4b3bdce01bb` |
| `checklists/requirements.md` | `d9a9b9f4dca406d9137b0f07d7575092874d7f0655f83d4e93857d7a0fa4f505` |
| `checklists/open-items.md` | `9b7e5d4f197d952479d1ce57e28d60ef66030f368a1480ce6de09408b94bab02` |
| `checklists/spec-changes.md` | `d281cc2cd2667c9a7c502dec58c9d7b39c735d65c6ff32600047f44e09df1422` |
| `docs/architecture/architecture.md` (§21 added) | `57ee9241c8fadd177dc8d7c656e2385c5a0fd2147106d6422ef951ef85de63c3` |

(Paths without a folder are under `specs/033-migration-import-and-knowledge/`.)

## 2. Summary (two minutes)

- **Migration**: the steward stages the ARIA CSV files and the S&E spreadsheet (read from the steward's own drive through
  new connector CON-07). The steward then runs check, act, load (spreadsheet first), reconcile and sign-off as steps
  they start themselves. There is no background job.
- **OneNote import** through new connector CON-06. It covers the user's own notebooks only and imports pages by
  reference; a page's content is stored only when someone confirms it.
- **Knowledge sessions**: records, a transcript document, and proposals that a participant decides. AI proposals are
  **held until F-020 merges** (DEC-F033-01). Issue and state-of-play proposals are held until F-022 (DEC-F033-02).
- **Export to Excel and refresh**: one workbook per list in the user's own drive, holding only `general` and
  `general-personal` columns (Q5 interim A). Every export is logged, with an alert above 500 rows.
- Two new mocks (ports 3449 and 3450), pack 2.18.0, and a migration answer key.
- 24 BFF operations, 10 screens, 4 new Dataverse tables, 7 change requests to merged features, 7 ADRs.
- No new package, Azure resource or licence.

## 3. Trace coverage

| Set | Count | Mapped to design and test |
|---|---|---|
| Functional requirements FR-001 to FR-055 | 55 | 55 (FR-022, FR-023, FR-055 and the AI part of FR-025 map to TS-40, held) |
| Non-functional NFR-001 to NFR-005 | 5 | 5 |
| Success criteria SC-001 to SC-013 | 13 | 13 (SC-013's AI part held) |
| Acceptance scenarios | 96 (the G2 pack counted 95; see `checklists/spec-changes.md`) | through the TS rows' scenario references |

Map: `plan.md` §Requirement-to-design map. Tests TS-01 to TS-41 are in `test-strategy.md`, each with pass and fail
criteria. Tests that check seeded data take their expected results from the answer key (P10).

## 4. Checks run

| Check | Result |
|---|---|
| G2 gate check (`check_gate.py`, at the start of the stage) | **Observed** pass |
| Baseline and standards hashes against the inputs used | **Observed** — the hashes in `plan.md` Sources used, computed in this session |
| Contract parse (YAML, JSON Schema, `$ref`) | **not run**: python3, tsx and jq parsing were refused by the permission settings. TS-01 is the first task (P5 open) |
| build, test, lint, typecheck, scan, residency, graph-scopes | not run (plan stage, no code) |

## 5. Decisions and open items

All are listed with owner, interim and gate in `checklists/open-items.md`. For decisions not delegated under DLG-001
(security, data handling, residency, cost), the plan applies the most restrictive interim:

- **OI-01** (security lead): the permission register has no `Notes.Read` or own-drive `Files.ReadWrite` entry. The
  plan proposes both entries as delegated, puts no scope string in code, and runs in simulated mode only.
- **CR-F033-02 E** (security lead, product owner): the engager's export right is narrowed to the engager's own saved
  views. Until F-027 merges, engagers have no export.
- **Q5 / OI-05** (product owner, compliance owner): interim A applies, so only `general` and `general-personal`
  columns are exported.
- **OI-03** (compliance owner): residency of SYS-005 and SYS-022 is still a placeholder, so only simulated mode is used.
- **DEC-F033-17** (compliance owner): staging rows are kept with the batch after sign-off.
- **OI-06** (product owner): a session whose participant has left cannot close.
- **Held**: DEC-F033-01 (F-020) and DEC-F033-02 (F-022).
- **Assumed defaults**: Q1 to Q4, Q6 and Q7 from the spec stand; Q5 is the interim above.

## 6. Changes to spec.md

None. `checklists/spec-changes.md` notes three items for the next spec edit: a repeated class name in the SYS-022 row,
FR-013's out-of-date premise, and the scenario count.

## 7. Constitution check

`plan.md` §Constitution Check checks P1 to P21, each with its control and evidence.
- **Open:** P5. The contracts were not machine-parsed in this session.
- **Conditions:** P6 (OI-01, OI-F017-03), P9 (OI-03) and P12 (volumes at F-036).
- **Held part:** P8 (DEC-F033-01).
- No waiver is needed. WVR-001 and WVR-002 are in force.

## 8. Recommendation

Approve G3 with the open items above recorded as conditions, or reject with the items to change. Before approving,
run `/speckit.checklist`. TS-01, the contract parse, must pass before any other task.

## Sources used

As `specs/033-migration-import-and-knowledge/plan.md` "Sources used" (path, version, SHA-256 first 12 characters).

Waiting for human decision on G3.

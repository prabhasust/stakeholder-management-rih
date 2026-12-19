# G3 pack — 042-data-warehouse-database-and — prepared by agent for human review

**Needs input** (one check for a person to run). Resubmission after plan feedback 3 (2026-12-08). Both blocking findings and the "worth fixing" items are applied. One check could not be run in this session: the contract lint (item 1).

1. **Contract lint (Spectral) was not run.** `npx` is not approved in this session; the command stopped for approval. Please run `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/042-data-warehouse-database-and/contracts/*.openapi.yaml --ruleset .spectral.yaml` and record the result here. Rule for the result, from your feedback: a vendor contract's `srih-errors-use-problem-details` errors are exceptions pending your ruleset decision; any `srih-operation-declares-security` error must be fixed. **Result: not run (Observed: the call was not approved).**
2. **The spec changed** (`checklists/spec-changes.md` row 13: FR-009 and new US3-8; the OI-01 row). Re-approve it at G2 with this plan.

## 1. What changed since the last submission (plan feedback 3)

| Feedback | Now |
|---|---|
| **N1** OI-01 | Recorded as **DEC-F042-OI01** (`governance/decisions/DECISIONS.md`, 2026-12-08, as DEC-F041-OI02): SYS-016, SYS-025 and SYS-026 keep `data_classes: []` and a placeholder location. The due gate is "before any sandbox run"; sandbox and live stay refused and the connectors stay `blocked`. T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 are unchanged. `checklists/open-items.md` (OI-01, OI-04), DEC-F042-10 in `plan.md`, `spec.md`, `clarifications-pending.md` and `ring-fencing-residency.md` cite it. The "test catalogue with an empty list" note is removed |
| **N2** narrower export right | A push is refused (`not_allowed` / `EXPORT-PARTIAL`), logged once, with no call, when the export right removes any record inside the report's audience; the report keeps its last full load. New `ExportRead.notExportableInAudienceCount`, beside `notExportableCount` (which is counted before the audience filter). Updated: FR-009 and US3-8, `data-model.md` sections 1, 2, 5, `contracts/wider-backend-ports.md` section 5, ADR-F042-02, threat T-05, DEC-F042-26, `docs/architecture/architecture.md` section 32 (S3). New test T-RP-09 (an engager cleared to Network General with one own record: push refused, nothing sent, one log entry) |
| Worth fixing | T-WH-11 now injects `not_found` on one `readRecord` between the feed and the read. T-EXP-02 and the new T-RP-09 create their record at run time, so T-KEY-02 exempts both. RF-F042-04 adds a record that later gains an opinion value. WVR-PERF-01 is recorded (2026-12-09), so "record pending" is removed. Lint wording follows your exception rule |

**One effect to confirm (DEC-F042-25)**: a requester who cannot read the opinion fields of a table sends no row of that table, so an executive's load holds **no interaction** (the design reports 154 of 201 seeded interaction rows hold a sentiment).

## 2. What you are approving

| File (under `specs/042-data-warehouse-database-and/` unless a full path) | SHA-256 |
|---|---|
| `spec.md` | `676f9f6fcbe985b31c96912aee89a80f8e11aee536b5deabf07efa3cb7f3e17f` |
| `plan.md` | `b7f7ad35a9898814b1b590b44a3fcfd7bedbe1cd09a0d500ca6a7383a3588bd7` |
| `research.md` | `a44209eb9f5c0d14dcf7193c9e165325af6dc06756a36171ff3a78fd6f7c04f9` |
| `data-model.md` | `da91db64ce6116d49a17800c94294dd73ba762fdecfd11b89ad0d69e0c53479b` |
| `quickstart.md` | `e74de02b7b34678041a92029903f479adb01644154300762656616a00a7de83b` |
| `contracts/data-warehouse.openapi.yaml` (unchanged) | `2679d237e82f79993eb6392c5b5c87460859753f9a19ba633d88e138f0570923` |
| `contracts/reference-database.openapi.yaml` (unchanged) | `6336cf94d41c40b1b4285ec96001f494e7feba89690eaf2a2287e76c498700f1` |
| `contracts/reporting-tool.openapi.yaml` (unchanged) | `a8e5db36219a04115fbf3450916abafae8f332f914f509640852e0fd4c4ed1f4` |
| `contracts/reference-data-bff.openapi.yaml` (unchanged) | `c9122034962997fa9f5a84f01ecc49c56484efbc9c47c6a85077af40e8161a23` |
| `contracts/wider-backend-ports.md` | `4a99864a1a370abf3eb834961c1f765c264affc82a7b54d399f3e4420fdfeeb9` |
| `contracts/wider-backend-seeds.schema.json` (unchanged) | `f96a3ea7c0040afa38b30929cb34d2ac1ac698891cc2e7d3ec522399f35e7bff` |
| `contracts/report-audiences.schema.json` (unchanged) | `d094d707f4d74daad446486afa26a11db8606609276a1773cf1c4adbe4ed663d` |
| `architecture/ADR-F042-01-…` | `8ef3f4339c5d2836389624616f9c401a2ff18464ff623185297dc3e818265ed0` |
| `architecture/ADR-F042-02-…` | `417ff432154911e10e5aca62c95313b828b0c5fda9ac2d1e47ce413ed6465212` |
| `architecture/ADR-F042-03-…` | `7e6fdd1108017ec8276683633a0673559d54fc1b5a035b371828bb44e0848d3c` |
| `architecture/ADR-F042-04-…` | `43f95bd6fb54f4651e7787cd96cbbb8429a496672d2d473dc9b45baa861b67f4` |
| `connector-specifications/CON-24.md` (D11) | `1cd6f42aedab50aa54ee8a05bc071460c37b4f3f6c2a32a84c4b1b00e279196d` |
| `connector-specifications/CON-25.md` (D11) | `8f6ee215fd6ca098a48bd1c73a743c2f0c77ab97dd11eeee63c98370d8c1e73f` |
| `connector-specifications/CON-26.md` (D11) | `6fac5872781d64bf7fa54346ffd49c2e63b3aef5fc2d02ff9c24f16346e4e600` |
| `mock-specifications/warehouse-mock.md` (D15) | `a9c4ebf56a26a5540f166b81b6039f0b6d42bc7bf79fca5b9ae965f033627156` |
| `mock-specifications/database-mock.md` (D15) | `b741f69f945caf347fa37c585f3b341ba12c8261a1290f828ad632143d385e84` |
| `mock-specifications/reporting-mock.md` (D15) | `b5d9c9077b9b80f97878806ca2f760e0470442a22f8c63450a7b507d6f676f55` |
| `threat-model.md` (D04) | `2eb2dfb1ec8b35627bf44fd4ca0facc704e16fd030ab49d50b602b1a5a4aeae3` |
| `privacy-assessment.md` (D12, unchanged) | `05b140e5e1d96fcc6722f97963e1bb0942b7ea1c21e431e3f5f4de33cfcbf883` |
| `ring-fencing-residency.md` (D14) | `e5691208dcdb7bad8f0ac4a665aca2ccbb38d14aaf64d538faa0d5f653b3613a` |
| `nfr-verification-plan.md` (D05, unchanged) | `e45da75f206a6597dded92cbc13fd4fe6a6f62660afe10ff2f939cf2c7c83320` |
| `test-strategy.md` (D07) | `d69d19d52fc894415c8869731f55d4165eaaaf65e0551890a82b3ce3bce104f6` |
| `cost-model.md` (D13, unchanged) | `753ad22415774382aecf7198472791c6f1c82c5090a745d7779aaf33d66686ed` |
| `checklists/spec-changes.md` | `5bb635413c76ea00b988b7b714fc20678bfa6568be9b609acb2d27d3fac41ddd` |
| `checklists/open-items.md` | `4985c912a4eca6225cc81606aade6efc7a92f8c1e1d16394cecfe7bc7d1963be` |
| `checklists/requirements.md` (unchanged; 16 of 16) | `74055c75ebd4dadfbfe37f77bd1e10bd487cf38815d42e0e04350ec587c5e6cc` |
| `clarifications-pending.md` | `4574569e0443c6e37a00b20cfe94c299e465a787fe2e40358af29c362db466ed` |
| `review/impact.md` | `74bc9891e46d770b0cb72aa4df7a14b8ff3e558f83e066f6c3e98d26ab4b5e6d` |
| `review/replanning-items.md` (unchanged) | `f687c11708cd901eb4be930b8c6fbe444352684c0b53a5709ce13d33d2a6368a` |
| `docs/architecture/architecture.md` (section 32) | `cde7c7d5b1d18ac0012f4ceee94de2b73d0ae9117944389807fb7cad55ce139f` |

Hashes: `shasum -a 256` (**Observed**).

## 3. Decisions, with owners

| Item | Owner | By |
|---|---|---|
| **DEC-F042-OI01** (OI-01): decided 2026-12-08; classes and an Australian location recorded by a person | Architect; compliance owner | **Before any sandbox run** |
| Spec re-approval (rows 1 to 13) | Product owner | G2, with this plan |
| CR-F042-01 (generator, routing, rule shape) | Tech lead | G3 |
| CR-F042-02 (backend routes, ports, setting schema) | Architect | G3 |
| CR-F042-03 (export reads in F-006's access path; the snapshot read now takes the audience) | Architect; security lead | G3 |
| DEC-F042-26 (**new**, decided in feedback 3): a push is refused when the export right removes a record inside the audience | Architect; security lead | Decided |
| DEC-F042-23 (`madeBy` not mapped), DEC-F042-25 (opinion tables) | Product owner; compliance owner | G3 |
| DEC-F042-24 (seven years for the reconciliation line) | Architect | F-011 |
| Pack version at merge time, and its two seed review records | Product owner | At merge |
| OI-04: manifest decision 3 stays unmet for CON-24, CON-25, CON-26 until the catalogue is recorded | Product owner | Before G7 and F-047's G2 |
| OI-02, OI-03 | As `checklists/open-items.md` | As listed |

WVR-PERF-01 is recorded (2026-12-09); no action.

Residual risks: rows already loaded are not recalled when a record is later archived, restricted, ring-fenced or gains an opinion value (RF-F042-04); a row can carry the id of a record that was not sent (RF-F042-05); mock results are early warning only.

## 4. Trace and review

- Each FR, SC and touched NFR maps to a design element and a named test (**Inferred** from the files). FR-009 now also maps to T-RP-09. `check_traceability.py` is not run: no `tasks.md` yet.
- `reviews/plan-review.md` reviewed pass 2. **No independent review has seen this revision.**

## 5. Checks

| Check | Result |
|---|---|
| Contract parse (previous submission): four OpenAPI files, both JSON schemas | Passed then (**Observed**). The four OpenAPI files and `report-audiences.schema.json` are unchanged in this round; not re-run |
| Spectral lint | **Not run** (**Observed**: `npx` was not approved). Exception rule: vendor `srih-errors-use-problem-details` errors are recorded as exceptions pending the owner's ruleset decision; `srih-operation-declares-security` errors must be fixed |
| `check_gate.py --baseline`, `check_residency.py`, `check_graph_scopes.py` | Not re-run this round (no baseline, region or scope change); passed in the previous submission |
| Build, code lint, type check, test suite | Not run: planning only (WVR-E2E-01); no code changed |

## 6. Recommendation (the agent's, not a decision)

Run the lint (item 1), then re-approve the spec and this plan together. DEC-F042-OI01 means no catalogue change is needed for this gate.

Waiting for human decision on G3.

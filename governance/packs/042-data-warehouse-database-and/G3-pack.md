# G3 pack — 042-data-warehouse-database-and — prepared by agent for human review

**Blocked.** Resubmission after plan feedback 1 and 2 (2026-12-08). Every point of the feedback is applied. The gate cannot pass until a person does item 1.

1. **OI-01 is not recorded.** The catalogue still approves no data class and records no location for SYS-016, SYS-025 and SYS-026. Your plan-gate decision: the gate will not pass until it is recorded. Recommendation: in `governance/semantics/integration-catalogue.yaml`, set `data_classes: ["general"]` and `residency: "Australia (NFR-ARC-02)"` for the three. The file is human-owned, so I did not edit it. The connectors stay fail-closed until then.
2. **The spec changed for Q4 and FR-026** and the related scenarios (`checklists/spec-changes.md` rows 6 to 12). The product owner re-approves it at G2, with this plan.
3. **Contract lint (Spectral) was not run**: the command was refused in this session. Contract parsing was run and passed. The lint command is in `quickstart.md` step 9a.

## 1. What changed since the last submission

| Feedback | Now |
|---|---|
| Loads and pushes are exports | F-006's access path: export right per record, export and restricted reads logged before sending, nothing sent if the log fails, bulk alert above 500 rows (CR-F042-03) |
| Ring-fenced rows | Retail-facing rows are neither loaded nor pushed |
| Opinion | A record holding an opinion value is left out whole; no plant-specific logic |
| Push | Always a full snapshot. A person who may not see the audience is refused with no call; one who may, with no rows, empties the dataset |
| Second read, routing ids, types, checksum, duplicate mode | One read per changed record; new rules R12 to R14 (R10 and R11 stay); canonical types; run-stable content checksum; a repeated row is kept once, with a separate setting to force a reconciliation failure |
| The "worth fixing" list | A token audience per target, stated rate limits, per-call limits and breaker-open signal, nothing-to-send and over-5,000 paths, the reconciliation log line, 403s, no health request, residency strings |

**One effect to confirm (DEC-F042-25)**: a requester who cannot read the opinion fields of a table sends no row of that table, because the hub cannot tell whether a hidden value exists. So an executive's load holds **no interaction**. This keeps the rule fail-closed without a service identity.

## 2. What you are approving

| File (under `specs/042-data-warehouse-database-and/` unless a full path) | SHA-256 |
|---|---|
| `spec.md` | `e4a7ecafb1792e4b3895bdb11f4f852fa2121f7f231513978fb548134aaca33a` |
| `plan.md` | `f8b3befde0123017c2068ac5f570d1c9ffd99aef04c9eb84e89c9f2dc52b5944` |
| `research.md` | `d298c9a478592116cbe54539516f1daf48555853cb35210f423712cc9f00fe16` |
| `data-model.md` | `45e9e339d9480691e7828d64c82dde021214d2d7b76f85ae3c4ba4bf4775cbb0` |
| `quickstart.md` | `a6c80bbc60c931658838fa45cb34668368ee773ce1ee727be3352d71b571d2f6` |
| `contracts/data-warehouse.openapi.yaml` | `2679d237e82f79993eb6392c5b5c87460859753f9a19ba633d88e138f0570923` |
| `contracts/reference-database.openapi.yaml` | `6336cf94d41c40b1b4285ec96001f494e7feba89690eaf2a2287e76c498700f1` |
| `contracts/reporting-tool.openapi.yaml` | `a8e5db36219a04115fbf3450916abafae8f332f914f509640852e0fd4c4ed1f4` |
| `contracts/reference-data-bff.openapi.yaml` | `c9122034962997fa9f5a84f01ecc49c56484efbc9c47c6a85077af40e8161a23` |
| `contracts/wider-backend-ports.md` | `656a7dc119f58fcfe076a62c4368d63d3694b81345fa805467170b8bf1e70976` |
| `contracts/wider-backend-seeds.schema.json` | `f96a3ea7c0040afa38b30929cb34d2ac1ac698891cc2e7d3ec522399f35e7bff` |
| `contracts/report-audiences.schema.json` | `d094d707f4d74daad446486afa26a11db8606609276a1773cf1c4adbe4ed663d` |
| `architecture/ADR-F042-01-…` | `8ef3f4339c5d2836389624616f9c401a2ff18464ff623185297dc3e818265ed0` |
| `architecture/ADR-F042-02-…` | `4bfefedfa568465fc099069a2438c87a0867a357b77fee186f227e027a193d9a` |
| `architecture/ADR-F042-03-…` | `7e6fdd1108017ec8276683633a0673559d54fc1b5a035b371828bb44e0848d3c` |
| `architecture/ADR-F042-04-…` | `43f95bd6fb54f4651e7787cd96cbbb8429a496672d2d473dc9b45baa861b67f4` |
| `connector-specifications/CON-24.md` (D11) | `1cd6f42aedab50aa54ee8a05bc071460c37b4f3f6c2a32a84c4b1b00e279196d` |
| `connector-specifications/CON-25.md` (D11) | `8f6ee215fd6ca098a48bd1c73a743c2f0c77ab97dd11eeee63c98370d8c1e73f` |
| `connector-specifications/CON-26.md` (D11) | `6fac5872781d64bf7fa54346ffd49c2e63b3aef5fc2d02ff9c24f16346e4e600` |
| `mock-specifications/warehouse-mock.md` (D15) | `a9c4ebf56a26a5540f166b81b6039f0b6d42bc7bf79fca5b9ae965f033627156` |
| `mock-specifications/database-mock.md` (D15) | `b741f69f945caf347fa37c585f3b341ba12c8261a1290f828ad632143d385e84` |
| `mock-specifications/reporting-mock.md` (D15) | `b5d9c9077b9b80f97878806ca2f760e0470442a22f8c63450a7b507d6f676f55` |
| `threat-model.md` (D04) | `073f727e76111c179e67250c24757d97a87e6bac9e08d2661708249ecd0e6d4f` |
| `privacy-assessment.md` (D12) | `05b140e5e1d96fcc6722f97963e1bb0942b7ea1c21e431e3f5f4de33cfcbf883` |
| `ring-fencing-residency.md` (D14) | `0755ebcc03d0ab025f604882788974562e354216753c6240b55edbedc3353515` |
| `nfr-verification-plan.md` (D05) | `e45da75f206a6597dded92cbc13fd4fe6a6f62660afe10ff2f939cf2c7c83320` |
| `test-strategy.md` (D07) | `0e4d3af5ed3affcce07bb31d040092e608c72d49be68c51ce3518cf2580392b4` |
| `cost-model.md` (D13, unchanged) | `753ad22415774382aecf7198472791c6f1c82c5090a745d7779aaf33d66686ed` |
| `checklists/spec-changes.md` | `470cd3c6d07d173d2a181550b63ab0caeab6bce1483711edb047503a2a0f7774` |
| `checklists/open-items.md` | `6f321924555da64c678e5aa2ffab0ea2b53f80cba634ebcce73d5e2af4503d88` |
| `checklists/requirements.md` (unchanged; 16 of 16) | `74055c75ebd4dadfbfe37f77bd1e10bd487cf38815d42e0e04350ec587c5e6cc` |
| `clarifications-pending.md` (unchanged) | `a631814f48dfc932229f54117e03e659d47edfacf620f0e1f1cd448c7735aac4` |
| `review/impact.md` | `dd6f1e89724bec0a536e1bb50283a501fbefd8f69d678fb26d4be5affbe77c11` |
| `review/replanning-items.md` (unchanged) | `f687c11708cd901eb4be930b8c6fbe444352684c0b53a5709ce13d33d2a6368a` |
| `docs/architecture/architecture.md` (§15) | `85e808392f2856b12deda157a0e34fe3ac278faaf35f8369efbb14403e9e6866` |

Hashes: `shasum -a 256` (**Observed**).

## 3. Decisions, with owners

| Item | Owner | By |
|---|---|---|
| OI-01: record the data class and location | Architect; compliance owner | **Before G3** |
| Spec re-approval (rows 1 to 12) | Product owner | G2, with this plan |
| CR-F042-01 (generator, routing, rule shape) | Tech lead | G3 |
| CR-F042-02 (backend routes, ports, setting schema) | Architect | G3 |
| CR-F042-03 (**new**: export reads in F-006's access path) | Architect; security lead | G3 |
| DEC-F042-23 (`madeBy` not mapped), DEC-F042-25 (opinion tables) | Product owner; compliance owner | G3 |
| DEC-F042-24 (seven years for the reconciliation line) | Architect | F-011 |
| Pack version at merge time, and its two seed review records | Product owner | At merge |
| WVR-PERF-01 (decided 2026-12-07): record pending | Product owner | Open |
| OI-02, OI-03, OI-04 | As `checklists/open-items.md` | As listed |

Residual risks: rows already loaded are not recalled when a record is later archived or restricted (RF-F042-04); a row can carry the id of a record that was not sent (RF-F042-05); mock results are early warning only.

## 4. Trace and review

- Each FR, SC and touched NFR maps to a design element and a named test (**Inferred** from the files). `check_traceability.py` is not run: no `tasks.md` yet.
- `reviews/plan-review.md` reviewed the first submission. **No independent review has seen this revision.**

## 5. Checks

| Check | Result |
|---|---|
| Contract parse: four OpenAPI files, references, field classes, 401/403/429 per operation, sample rows, both JSON schemas | Passed (**Observed**, with a temporary test, then removed) |
| `check_gate.py --baseline` | Passed (**Observed**) |
| `check_residency.py` | Passed: 0 region problems, 12 unrecorded locations of other systems (**Observed**) |
| `check_graph_scopes.py` | Passed (**Observed**) |
| Spectral lint | Not run (refused) |
| Build, code lint, type check, test suite | Not run: no code changed |

## 6. Recommendation (the agent's, not a decision)

Do not approve yet. Record OI-01, run the lint, then re-approve the spec and this plan together. When OI-01 is recorded, `plan.md`, `checklists/open-items.md` and this pack need their status lines and the catalogue hash updated.

Waiting for human decision on G3.

# G3 pack — 042-data-warehouse-database-and — prepared by agent for human review

**Ready for review.** This is the first G3 submission.

- **The spec changed since G2, as the G2 approval note directed** (section 6). `check_gate.py --gate G2` now reports G2 as STALE for `spec.md`, which is expected. Approving G3 re-approves the spec.
- **OI-01 is still open.** The G2 note said "due before G3", but the catalogue is unchanged, so all three connectors are designed to send nothing until it is done.
- **Contract lint (Spectral) and contract parsing were not run.** Spectral is not installed, and this session could not get approval to run the inline parse. P5 is not marked passed. Parsing is the first task, T-CTR-00 (section 7).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/042-data-warehouse-database-and/spec.md` (G2 + G2-note edits; `checklists/spec-changes.md`) | `8a3ab2d1857c3203c9bf281446ad35d9464a0a7d1a61c089e12620bb08005438` |
| `specs/042-data-warehouse-database-and/plan.md` | `3afc272552d1e19047b9dfa063d159d47997a23849b1258139a26f66e19ebfb4` |
| `specs/042-data-warehouse-database-and/research.md` | `6f670979d106669d2660d7b866b03f6ef88bb8edb8279ff6ee6fd670c26e20aa` |
| `specs/042-data-warehouse-database-and/data-model.md` | `5fdac86de4c7d93d78a350a32cd0d2d5e15f5cf101fb039408e4b56815f9cc62` |
| `specs/042-data-warehouse-database-and/quickstart.md` | `699f1015762e1f23f2f54308294fc90fb13585591f9bad07c0b51b4a3c793f72` |
| `specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml` | `1c4604eb482dd159edf97a3eccf6323805c8c5a14ad1e670990d186dae12b8e4` |
| `specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml` | `4a04d13c4898fc186741ac553d5517f000b48b42d2cd216deca50b2cefcda9ac` |
| `specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml` | `cbf47c3dee0f23aceeaabf52bb2c824e6c974122fdb986dcc997309b9c609695` |
| `specs/042-data-warehouse-database-and/contracts/reference-data-bff.openapi.yaml` | `b9ab450834856f559131f4545a33c7df1bb857b156a7db4a2d07dec242b32e3f` |
| `specs/042-data-warehouse-database-and/contracts/wider-backend-ports.md` | `ccbceed1250b9b2a114f221f9ae40bccd1cbb03151016e317e9cb1b6ad23ae11` |
| `specs/042-data-warehouse-database-and/contracts/wider-backend-seeds.schema.json` | `cff675ed6f16ea36ee171ff8c5172cd27d3a27a8b220938ac663d7718acb5e9e` |
| `specs/042-data-warehouse-database-and/contracts/report-audiences.schema.json` | `d094d707f4d74daad446486afa26a11db8606609276a1773cf1c4adbe4ed663d` |
| `specs/042-data-warehouse-database-and/architecture/ADR-F042-01-three-dedicated-mocks-replace-generic-seeded-parts.md` | `8ef3f4339c5d2836389624616f9c401a2ff18464ff623185297dc3e818265ed0` |
| `specs/042-data-warehouse-database-and/architecture/ADR-F042-02-loads-and-pushes-read-as-the-requester-from-the-record-store.md` | `2c820c3a347b92f5ac2354344cf17a451c878a8e0bc9bac303fe061156ba71f1` |
| `specs/042-data-warehouse-database-and/architecture/ADR-F042-03-backend-reference-data-routes.md` | `67c827275d33202c73bd5aea01e0b9ba2af42e13eac618a337b9091af3ebf155` |
| `specs/042-data-warehouse-database-and/architecture/ADR-F042-04-reference-rows-and-routing-in-the-pack.md` | `e7179f9993e58e59bd9104e50f1e6c18dacdab8f491f4cc83f6f12565f063539` |
| `specs/042-data-warehouse-database-and/connector-specifications/CON-24.md` (D11) | `c90da830d69240c111752b8890e081751e61601bd57b74f61ee61ccd70fa4d2a` |
| `specs/042-data-warehouse-database-and/connector-specifications/CON-25.md` (D11) | `8b17019a6f3d84c0cfea8d6c383a218d69bd5c89aa03112d62c9ec482c376e72` |
| `specs/042-data-warehouse-database-and/connector-specifications/CON-26.md` (D11) | `e33354d1fa9eb48d19f7e2512bf0a57dda313a2a0b847c89a2cde4d3505e6eeb` |
| `specs/042-data-warehouse-database-and/mock-specifications/warehouse-mock.md` (D15) | `aea829f7dff89222e28133053119393c2e34bcd6c044896fa951bc6eeddeb44e` |
| `specs/042-data-warehouse-database-and/mock-specifications/database-mock.md` (D15) | `fca01a2ee8e3eeebfe2d9c120ed411312adcb3b46cda239b1314a7e34bd76cac` |
| `specs/042-data-warehouse-database-and/mock-specifications/reporting-mock.md` (D15) | `d0ca600a2732a0cae4434548ce089fa3f62a3a21d2e22f0fa49f4460816f96cd` |
| `specs/042-data-warehouse-database-and/threat-model.md` (D04) | `4fedb38a96a25809a88cd14965647a4ce5cf142d0cb2247356dc4fb0eca824ce` |
| `specs/042-data-warehouse-database-and/privacy-assessment.md` (D12, short) | `387cbe48493c3a50d49e2156dcddfe36ad52c99a939985b487c1cbdebff05852` |
| `specs/042-data-warehouse-database-and/ring-fencing-residency.md` (D14) | `b7443ef4a9f7ee186d1194158c16999ed1e7dd7a8e17a0b61c984e10bec733db` |
| `specs/042-data-warehouse-database-and/nfr-verification-plan.md` (D05) | `89544bc0cfe350a289051bdbbdd915ce9e47f32fa183e4f4db4ebf85692ca96e` |
| `specs/042-data-warehouse-database-and/test-strategy.md` (D07) | `509deaecb1fd95810b4ac2ae5eb2f4bca9504607b9c7c9e88d3a633fc51a96c0` |
| `specs/042-data-warehouse-database-and/cost-model.md` (D13) | `753ad22415774382aecf7198472791c6f1c82c5090a745d7779aaf33d66686ed` |
| `specs/042-data-warehouse-database-and/checklists/spec-changes.md` | `a09d84db3019f4a2b74f0798fbb0217c5e5a245fdd5acaaf4a22d2096751fb6d` |
| `specs/042-data-warehouse-database-and/checklists/open-items.md` | `b6559a30c53d18db698969952912da9ecc027e3ecfe2a79f4b53650f02927739` |
| `specs/042-data-warehouse-database-and/checklists/requirements.md` (unchanged; 16 of 16 ticked) | `74055c75ebd4dadfbfe37f77bd1e10bd487cf38815d42e0e04350ec587c5e6cc` |
| `specs/042-data-warehouse-database-and/clarifications-pending.md` (unchanged) | `a631814f48dfc932229f54117e03e659d47edfacf620f0e1f1cd448c7735aac4` |
| `specs/042-data-warehouse-database-and/review/replanning-items.md` | `f687c11708cd901eb4be930b8c6fbe444352684c0b53a5709ce13d33d2a6368a` |
| `docs/architecture/architecture.md` (new §15) | `340e9a75085ef099a11164fffb8ab2fb01dc43f53d3640c5a2b6329389dc1aac` |

Hashes come from `shasum -a 256` (**Observed**). That is the same SHA-256 that `check_gate.py --hash` records.

## 2. Summary in five lines

1. Three connectors:
   - CON-24 does a load plus a status read, with no read-back.
   - CON-25 does paged reads and two named queries, with no write and no free text.
   - CON-26 pushes a dataset (replacing its rows) and reads report status. It has no access rule.

   Each acts as the signed-in person, with no service identity. Each **fails closed** with `not_allowed`/`OI-01` while the catalogue approves no data class.
2. Loads and pushes are built by backend gateways. Each reads changed records through CON-08 as the requester, then applies F-006's `canSee`, plus the report audience for a push. They are reconciled by count and `loadChecksum`, and nothing is kept in the hub (ADR-F042-02).
3. Two new backend routes, `/api/v1/reference-data/*`, filter every row with `canSee`. When the database is slow, down or blocked, they answer `not_available` within 1.5 seconds (ADR-F042-03, P-05).
4. Three mocks on loopback ports 3448, 3449 and 3450 copy SIM 5.10 to 5.12 from the same contract files, and replace the generic seeded parts (ADR-F042-01).
5. The pack gains 300 reference rows and SYN 8.3 routing, with `mustExclude` tags and per-test answer-key expectations (ADR-F042-04, CR-F042-01). It moves up one minor from the base at implement (2.10.0 → 2.11.0 observed). No new package, store, Graph scope, region or charge.

## 3. Trace coverage

- FR-001 to FR-030, FR-007a, FR-007b, SC-001 to SC-014 and every NFR the spec touches each map to a design element and a named test (plan "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests"; `nfr-verification-plan.md`). **Inferred** from reading the files.
- IDs missing: none found.
- `check_traceability.py` was not run, because `tasks.md` does not exist yet. GTE-SPEC-02 is checked at G4.

## 4. Review results

- No E-review has been run on the plan yet. A builder does not arrange its own review. The recommended next step is `/speckit.checklist`, then the independent plan review.
- The spec review was at pass 3 with 0 blocking findings (G2). Ring-fencing findings RF-F042-01 to RF-F042-03 are open in `ring-fencing-residency.md` §4.

## 5. Decisions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **Spec re-approval**: US1-3, US3-2, SC-003, the A-07 clearance line, and US4-17/FR-028 wording (`checklists/spec-changes.md`) | Product owner | This gate |
| 2 | **OI-01**: no approved class and no recorded location for SYS-016, SYS-025, SYS-026. The G2 note said "due before G3", and it is **still open**. The connectors stay blocked; the working behaviour is proven with the test-only record (A-04) | Architect; compliance owner | Before F-047's G2 (OI-04 records the shortfall) |
| 3 | **DEC-F042-01**: when the pack task stops, a person writes two version-only review records (directory GEN and GEN-009-R), as for F-014, F-019 and F-028. The task is placed early | Product owner (reviewer) | At implement |
| 4 | **CR-F042-01** (F-003 routing and pack kinds) | Tech lead | This gate |
| 5 | **CR-F042-02** (backend routes, three ports and gateways, setting schema 1.0.0) | Architect | This gate |
| 6 | Proposals confirmed by approving G3: ADR-F042-01 to 04, DEC-F042-02 to 23, P-05, P-06 | Architect; tech lead; security lead; compliance owner | This gate |
| 7 | **DEC-F042-22**: the speed quick check is done here; load runs move to the end-to-end pass. WVR-PERF-01 is drafted but **not recorded** in `governance/decisions/` | Product owner | Record the waiver, or keep load runs in this feature |
| 8 | **OI-03**: identity with no user present (SIM §3.2 against SIM-CON-06 and NFR-SEC-A11) | Architect | Before any scheduled load |
| 9 | OI-02 (CON-26 vendor test system); OI-04 (manifest decision 3 not met until OI-01) | Product owner | As spec |
| 10 | **Contract lint and parse not run** (P5 not passed). Parse at T-CTR-00, the first task; lint by G5 | Tech lead | Tasks stage; G5 |
| 11 | Replanning items: the storyline letters in the phrase banks disagree with the baseline; nine glossary terms; F-047 reads `readiness()`; the repeated pack-bump review stop | Product owner | Replanning |

**Conditions, not passes**: P6 (OI-03), P7 (simulated early warning) and P12 (Proposal values). **Not run**: P5.

## 6. Changes since last approval (G2, 2026-12-05)

- **G2 note item 2**: the Clarifications line now names the executive's clearance as Sensitive in Network and Sensitive in Retail-facing. No hub-wide clearance exists.
- **G2 note item 1**:
  - US1-3 adds two runs where the connector's own filter is tested: as the seeded executive cleared to restricted in both scopes (`executive` `…1c38d549135e`), and with the 4 plants given to CON-24 directly.
  - SC-003 states that only those runs count.
  - US3-2 adds the plants given directly to CON-26, for consistency.
- **Factual correction**: in US4-17 and FR-028, "when the plan starts" becomes "when the implement stage starts". The observed base is now 2.10.0, not 2.5.0. The rule (one minor above the base) is unchanged.
- No requirement is widened, and no human-owned file was edited.

## 7. Agent self-check

- I ran the "Plan and checklist" list of `prompts/author-self-check.md` and fixed what it found:
  - Every principle is mapped to its gate control.
  - The system view (§15) has five sequences with failure paths.
  - The plan, data model and contracts use one spelling for `loadId`, `sourceRecordId`, `refusedRows`, `reconciliation_failed`, `not_available`, `incomplete`, `cursor_unknown`, `blocked_no_approved_data_class`, `mustExclude`, `RPT-EXEC-001` and `DS-EXEC-001`.
  - `madeBy` was removed from both export contracts when DEC-F042-23 decided not to map it.
  - The contract field `queryName` was renamed so that it cannot clash with the refused free-text properties.
  - Every operation states its auth, limits, 401, 429 and problem bodies, with no undeclared properties.
  - Every threat has a control and a test with pass and fail criteria.
  - Cost is zero, with its reason; the owner and rollback are stated.
  - Versions and commands are exact.
  - Each undecided item has an owner and a gate.
  - Sources cite a path, version and hash.
- **Checks run (Observed)**:
  - `check_gate.py --gate G2` at stage start: PASSED.
  - `check_gate.py --baseline`: PASSED.
  - `check_residency.py`: PASSED (0 region problems, 12 unrecorded locations, including SYS-016, SYS-025 and SYS-026).
  - `check_graph_scopes.py`: PASSED.
  - `check_gate.py --gate G2` after the spec edits: **FAILED, STALE** for `spec.md`. This is expected under the G2 note, and approving G3 re-approves the spec.
- **Not run**:
  - Parsing the YAML and JSON contract files: running Python inline needed an approval this session could not get. The parse is T-CTR-00.
  - Spectral lint.
  - Build, lint, type check and tests: no code changed.
  - `.specify/scripts/bash/setup-plan.sh`: refused by the permission settings. Its only step (copying the plan template) was not needed, because the plan was written in full from the template's structure.
- **Stop events**: none other than this gate.
- **Agent context file**: not updated (AGENTS.md and CLAUDE.md are human-owned).
- **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Approve G3, re-approving the spec as listed in section 6. Item 2 (OI-01) does not block the build, because everything is proven with the test-only record and the connectors stay blocked. It does block F-047 showing these connectors working. Rules proposed for the tasks stage:
- T-CTR-00 first.
- The pack bump (with its stop for the two review records) early.
- One change request per task.
- The most restrictive option for anything else, recorded as an assumption.

Waiting for human decision on G3.

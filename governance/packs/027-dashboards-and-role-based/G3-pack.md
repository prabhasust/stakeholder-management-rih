Ready for review

# G3 pack — F-027 Dashboards and role-based reporting — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001; delegated to the coordinator agent under DLG-001). The
security lead and the compliance owner decide the items marked for them. Approving G3 also re-approves the changed
`spec.md` (section 6).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/027-dashboards-and-role-based/spec.md` (changed by SCH-01 to SCH-05; G2 re-approval) | `59ceeedb20113ecde6474ddfd452d51502c51fee40aa9d181b92f587c81afd61` |
| `…/plan.md` | `d8504a96f8a34404f613f2848991889f95606c8f435d7c5ced6dd94355ec96a2` |
| `…/research.md` | `4bd2a799c7586c5c015baf7911a5c7afe3a5fe8ab5871ac9a704eff16cf71fd2` |
| `…/data-model.md` | `1c96fae324a53ae5ecd1a5c55436e0e0f7d6acdc987a3f9d5c06d87f136e3adf` |
| `…/quickstart.md` | `b30a27090166ba01627c587c26fa0f3525952744dc201e1a414d9dd44956d40b` |
| `…/contracts/reports-bff.openapi.yaml` | `2387408a8fd9e79ee16ed6f01212f9f9286d736e3191403122386b1e0f18b157` |
| `…/contracts/reports-powerbi.openapi.yaml` | `0fdafb478286c3d248ed03b274823ea75159831cac8a79fa3b1e4e8aef6ebfef` |
| `…/contracts/reports-port.md` | `f38fcf47250aeba42cc2685b6cd723ce17a00cb9653b6d51b4fcb7e1a4dbe58c` |
| `…/contracts/reports-seed.schema.json` | `5b5e584a869d13a4803badb7a98d3545942222e94ec3783fa5455d79db7d3267` |
| `…/contracts/reports-answer-key.schema.json` | `d3a6ac84fe4a29b0324d5b167fc3946009f5cb7645437a49bef60e244673324c` |
| `…/contracts/dashboards-ui.md` | `4eabd6eb9516ee4e1d98da411294970533e650705b51a9f816909178c5201d88` |
| `…/architecture/ADR-F027-01-hub-draws-views-no-direct-call.md` | `532ec8c776e30da2ac513b2f5aaf87fbf9e564d16449c913768067babbccc145` |
| `…/architecture/ADR-F027-02-one-fixed-query-per-table.md` | `aa88ac6c82df48dfd44cf80ae4f2a170b52d5c9826b0c7fede66d14a69f4d274` |
| `…/architecture/ADR-F027-03-office-files-by-hub-writer.md` | `6eab0dc59d25117a6b8036cc980d129398926f767d9860727ad481826e83af19` |
| `…/architecture/ADR-F027-04-personal-views-owner-only-table.md` | `edd42e56f620ed1e119bbb179eeb07c79d2e1c2c2fa49a00db415e1e666c683f` |
| `…/architecture/ADR-F027-05-names-and-me-from-hub-reads.md` | `f10f3b64b3ff46e8bc68d07b408052e50ab9812e13e242931fdb17ca34bde704` |
| `…/architecture/change-requests.md` (CR-F027-01 to CR-F027-08) | `5aa846bfd672c1fd5868afb6d20c764d1a548a865b1c2214fc8935f0508a3634` |
| `…/connector-specification.md` (D11) | `b6f3b2b1387d7817b1fbd17cdc0827b6176d4c8bd2304961fcba935e4307d736` |
| `…/mock-specification.md` (D15) | `145163d393f74495651c1d46a2cdf3dca09adddea8bbf34628b4d21548eeecb6` |
| `…/threat-model.md` (D04) | `466da312e5aa392d368f8beda5e292a3ce9aabd472e8e3e9698d5c38329a841e` |
| `…/privacy-assessment.md` (D12) | `8a08545c54295dbfc1b77251b8b8ad2508030d6cdb1f581af3e0b53a4c21b9f3` |
| `…/ring-fencing-residency.md` (D14) | `c8f4bc5765971beb86b71e04d06571d9922c3c8b2d7234db2e319f7d0f1ef982` |
| `…/nfr-verification-plan.md` (D05) | `751b9889923452456e9e730c092b23abd86c243e5be02bd30327994a4244230a` |
| `…/test-strategy.md` (D07) | `f324353386cb4a0a1ff8c1b8086e3dbc5b9a78488e2921e4b5973cf99ada1e97` |
| `…/cost-model.md` (D13) | `ce66dd218f68685c757867633b35d0d4db22f1a417c53c447cec3ccb38073743` |
| `…/checklists/spec-changes.md` | `ac0e6acd8a8e42d58ab629cbfbd9b0a4595756c9ba53b3ba8064417c94160c90` |
| `…/checklists/open-items.md` | `9f1803616006fe534d98c60fa0b4c3e01bce671de56b63f03eeeab7d2e728c75` |
| `…/checklists/requirements.md` (unchanged from specify) | `a8828e89381f43f51b0de1e5bfe1bd9a4001c276cc4bb740f794f443fc952c27` |
| `docs/architecture/architecture.md` (proposed change: new §19; before `9ab72681e73c`) | `5a3f9ba525eb8b06f1a80fc82896646ca25ce71398ac6d1d650d830c1e655864` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary in five lines

1. **Reports connector CON-10 and its mock** (mock built first, port 3449): three reads of Power BI made as the viewer,
   one fixed query per table, retries and breaker per IA-09/IA-10; simulated only, sandbox refused until region and
   permission are recorded, live refused.
2. **No embedded report, no direct call** (ADR-F027-01): the hub draws every view from the viewer's rows in every mode,
   because an embedded report would need the hub's access rules on a direct call (NFR-INT-06, IA-01). Spec changed (SCH-01).
3. **Reports carry `general` columns only**: organisation names and "Me" come from the hub's own reads as the viewer
   (ADR-F027-05; SCH-03); every row is checked again with F-006's rule; restricted rows never received; one log entry per
   request.
4. **Exports and board pack** written by the hub's own small Office-file writer (no new package, ADR-F027-03), marked,
   logged, sent only to the user; **personal views** owner-only in a new Dataverse table (ADR-F027-04).
5. **Seed and answer key** by script (pack 2.15.0 → 2.16.0); eight additive change requests on merged features.

## 3. Trace coverage

- **Covered**: FR-001 to FR-049, NFR-001 to NFR-005 and SC-001 to SC-014 each map to a component and at least one test
  in `plan.md` "Requirement-to-design map" and `test-strategy.md` "Success criteria to tests" (**Observed** by reading;
  test ids cross-checked between the two files by a temporary test, no id in the plan missing from the strategy).
- `check_traceability.py --feature 027`: **FAILED** only because `tasks.md` does not exist yet (expected at plan stage,
  **Observed**).
- **Carried**: the 95% speed measure and real-service timing to the WVR-PERF-01 end-to-end pass; real row-level
  security, IT-18 and IT-32 to the sandbox suite (a person); the "Needs attention" list to F-025.

## 4. Review results and checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --gate G2` (before planning) | PASSED (**Observed**) |
| `check_gate.py --feature 027 --gate G2` (now) | **FAILED: STALE**, `spec.md` changed after approval (**Observed**). Expected: SCH-01 to SCH-05; approving G3 re-approves it |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations, none added by F-027 (SYS-008's is already counted) (**Observed**) |
| `check_graph_scopes.py` | PASSED: 0 problems (**Observed**) |
| Contract parse (temporary Vitest test, deleted afterwards) | **PASSED 7/7** (**Observed**): both OpenAPI files and both JSON schemas parse; every `$ref` resolves, including cross-file refs; every scalar carries `x-data-class`; both schemas compile with Ajv 2020 strict (`allowUnionTypes`, `x-data-class` as an annotation keyword) |
| Spectral lint | **not run** (not installed; DEC-F027-11, a person by G5) |
| build, test, lint, type check, security scan | not run (no product code changed at plan stage) |
| E-reviews (E02, E03, E09, E12) | **not run**: the agent does not arrange its own review (A1 rule 11). E09 on the `FILTER-014` provision is OI-F027-05 |

No Critical or High finding is open from any review, because none has run yet.

## 5. Assumptions and open questions

**For you to decide at G3** (recommended: as proposed): DEC-F027-01 to -06, -08, -09, -12 to -18, -20 to -23 (`plan.md`
"Decisions and waivers"), the five ADRs and CR-F027-01 to CR-F027-08.

| Id | For whom | By |
|---|---|---|
| DEC-F027-07 / OI-01 | Record the Power BI delegated permissions; approve before sandbox | Security lead; before G3 (record) |
| OI-02 | SYS-008 region | Architect; before sandbox |
| DEC-F027-10 | Vendor facts **[Confirm]** | Architect; before first sandbox run |
| DEC-F027-11 | Spectral lint; vendor error bodies | Tech lead; G5 |
| OI-F027-01 | SYS-008 `pattern` wording in the catalogue (human-owned) | Catalogue owner |
| OI-F027-02, -03 (DEC-F027-19), -04 | Export label; D14 including ring-fenced rows' class; REG-004 | Compliance owner; before G7 |
| OI-F027-05 | E09 check of the agent-written marker | Coordinator; before G3 approval |
| OI-F027-06 | Roadmap line: risk and interaction lists adopt the list parts | Product owner; next replanning |
| OI-F027-07 | Concept 04 (§12.6) not in this checkout | Coordinator; before tasks are approved |
| OI-03, OI-04, OI-06 to OI-09 | As spec | As spec |

Options for each: `checklists/open-items.md`. OI-05 is decided (DEC-F027-04).

## 6. Changes since last approval

`spec.md` SCH-01 to SCH-05 (`checklists/spec-changes.md`): no embedded report in any mode (FR-048, Story 1 scenario 16,
Q5, governance flag); theme-file wording (FR-024, Story 1 scenario 13); responsible person and viewers as seed-only fields
and no organisation name in report rows (FR-042, Story 6 scenario 5, Key Entities, data table); CON-12 not used, OI-05
decided, OI-06 catalogue part closed, direct-call coverage rows not applicable; status line. No requirement added or
removed.

## 7. Agent self-check

- All 21 constitution principles (1.6.0) mapped to gate controls in `plan.md`. **Open, conditional or waived**, not
  marked passed: P5 (lint), P6 (DEC-F027-07), P7 (sandbox evidence, OI-F027-03), P8 (OI-F027-04), P9 (OI-02), P12
  (WVR-PERF-01).
- G2 carry-ins 1 to 5 applied (`plan.md` table); the ten fixed viewer ids **Observed** and T001 re-verifies them.
- `docs/architecture/architecture.md` §19 has seven text sequences, each with failure paths; nothing above §19 changed.
- Plan, data model and contracts use the same identifiers; consistency findings from the three helper drafts were
  fixed (attempt limit capped at 4,000 ms; 401/403/404 → 503; file-size outcome; seed layout; test ids).
- Delegation: three forks of this session drafted the D04/D05/D07/D12/D13/D14 documents, the connector and mock
  specifications, schemas, UI contract, quickstart, ADRs, CRs and architecture §19; I read their outputs, applied their
  reported inconsistencies and re-ran the contract check.
- No human-owned file edited. The agent-context update step was skipped, as `AGENTS.md` requires. The setup script was
  not runnable here (permission); the plan was written directly, with the same result.
- A temporary test file (`tests/unit/zz-f027-contract-check.test.ts`) was used for the contract check and deleted; the
  driver's snapshot commit may hold it briefly.
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

1. Run `/speckit.checklist`, then the independent plan review (E02, E03, E12) and E09 on `FILTER-014`.
2. Decide the proposed DECs, ADRs and CRs (recommended: as proposed), and record DEC-F027-07 in the permission register.
3. Approve G3, which also re-approves the changed `spec.md`.

## Sources used

As `plan.md` "Sources used", with the hashes above and: `.specify/memory/constitution.md` 1.6.0 `b181f3125d7d`;
`governance/semantics/integration-catalogue.yaml` 2.7.0 `14193be7f1d5`; `governance/gates/gate-catalogue.yaml` 2.7.0
`06b04dc70974`; `governance/standards/technology-radar.yaml` 2.7.0 `9f509be5d13a`;
`governance/standards/integration-architecture-standard.md` 2.7.0 `7b5197993ef7`; `design/design-system.md`
`6f085aed772e`; `governance/approvals/027-dashboards-and-role-based/G2.yaml` `38522555808d`;
`review/spec-feedback-1.md` `fc7112ce5ff4`; `review/spec-feedback-2.md` `856de13aa223`; `prompts/plan-context.md`
`11be95e967fb`; `prompts/author-self-check.md` `1bc0523273b1`.

Waiting for human decision on G3.

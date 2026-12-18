Needs input

# G3 pack — F-039 Dynamics 365, Power Apps and Power Pages connectors — prepared by agent for human review

**Order of approval**: G2 is valid and unchanged (`check_gate.py --feature 039 --gate G2`: GATE CHECK PASSED, **Observed** 2026-12-18). `spec.md` was not changed at this stage. This pack asks for G3 only.

Addressed to the architect (ADR-F039-01 to 04; CR-F039-01 to 06), the security lead (threat model; ADR-F039-03 caller rule; DEC-F039-13), the compliance owner (D12 PA-01 to PA-04; D14 findings F-1 to F-5), the product owner (DEC-F039-06) and the cost owner (LIC-013, LIC-002). Under waiver WVR-001 one person holds these roles.

## 1. What you are approving

Hashes from `sha256sum`, spot-checked with `check_gate.py --hash` against plan, spec, architecture, BFF contract and threat model; all identical (**Observed**, after the last edit to each file).

| File | SHA-256 |
|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` (unchanged; G2-approved) | `8e0acd978bf1536473f73dd836e139ac08c608f4ade06dcfcf1b87fe9739dd8f` |
| `specs/039-dynamics-365-power-apps/plan.md` | `d2976e33a23c81a8992db84a2ad1458c2022447662690e0fbe0c56044cab1dda` |
| `specs/039-dynamics-365-power-apps/research.md` | `96c71802d570d9be2540f6295381f17cdd65887ad88cee3815c3c59241983aac` |
| `specs/039-dynamics-365-power-apps/data-model.md` | `b917a637e934ab9b71830ea3c5e04139ce7386c275ab03d45f5f1bb28f6b5a1e` |
| `specs/039-dynamics-365-power-apps/quickstart.md` | `6b5ca3b3debaf93724560cbbfc9e06d4329775fcb860e16029072cd8e9a12448` |
| `specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml` | `6cc3c6faf9cf047f4d8257c368fa3f3d3fd7d5eca7b95cfee539de3e83ba47a5` |
| `specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml` | `a5624a1c5314bc16f0068493385784754000f8d3efdce5db639bf483174eebcc` |
| `specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml` | `b50e6dfad913d74ec5f84753d670a4ea97431113206794fb0129de888fe238e1` |
| `specs/039-dynamics-365-power-apps/contracts/connector-ports.md` | `9a89a2547b7ea6de4bdba3c56592651c0f8854e128b47134f631e479b5deca56` |
| `specs/039-dynamics-365-power-apps/contracts/f039-seed.schema.json` | `bb6b466214e93566b43c1ddd6a9dae30662a3513fac6564e92293c32e246e2e1` |
| `specs/039-dynamics-365-power-apps/architecture/ADR-F039-01-dataverse-web-api-read-only.md` | `6c54180a355fe0672e43545d2f7cb5fcf7dacde28bb0b2b75f7d27234d04cb21` |
| `specs/039-dynamics-365-power-apps/architecture/ADR-F039-02-portal-reader-service-identity.md` | `4243fdc742d97f1959d3eb81216377dc9c3a079a09d649fc7d52a6aa1589baf2` |
| `specs/039-dynamics-365-power-apps/architecture/ADR-F039-03-power-app-caller-and-app-actions.md` | `2ab2f3d28ea6649da975bd988cba6383aefb285a996d2c4cc630aa9f2e99479e` |
| `specs/039-dynamics-365-power-apps/architecture/ADR-F039-04-catalogue-read-at-run-time-fail-closed.md` | `be8ea57e25af72d562abac838bebe9ff849dda417828d648da253e0d6ec91f5e` |
| `specs/039-dynamics-365-power-apps/connector-specifications/CON-19.md` (D11) | `55b018d2d2061d29088782556f36cb574171e3b3bc48b27b7550159de757e7bb` |
| `specs/039-dynamics-365-power-apps/connector-specifications/CON-20.md` (D11) | `642f8da3a7ef30e23e9422bf4bf1b2e6ae60e304dee0296da7b33a4c3fbaeed3` |
| `specs/039-dynamics-365-power-apps/connector-specifications/CON-21.md` (D11) | `437a7605bd5c648a43b254b40610473ab5a5447f64b75f714d193e7f1f443c57` |
| `specs/039-dynamics-365-power-apps/mock-specifications/dynamics-365-mock.md` (D15) | `ed7246b7d0affa15458c6865ab8ce63b20314e39cfb497e90e7411c3062310ad` |
| `specs/039-dynamics-365-power-apps/mock-specifications/portal-site-mock.md` (D15) | `e79cb614ccec8b15373ad780b68833e2c6058415d731329a64a3b78a32775c46` |
| `specs/039-dynamics-365-power-apps/mock-specifications/app-client-mock.md` (D15) | `4b2078d9fa7e2eb787c4f9462363e5cd58d4faa4c64833072c4eac5a6b437389` |
| `specs/039-dynamics-365-power-apps/threat-model.md` (D04) | `6613e83f9d3ba4fc822b451884cd997c7242cc2f252b8026bea2ac319a7461c9` |
| `specs/039-dynamics-365-power-apps/privacy-assessment.md` (D12) | `62bdb25a3d9113631cb245762d0cb0ddeaf8ebb0e173bdc9726c1d276705f123` |
| `specs/039-dynamics-365-power-apps/ring-fencing-residency.md` (D14) | `da49ecc07867e46abcc36549280733faab7bd03d703fbb2eacb225772306fbec` |
| `specs/039-dynamics-365-power-apps/nfr-verification-plan.md` (D05) | `d746730543ba0d3ee912d4e2f5f19e0d4b20a78924181645e67e51aea17e931c` |
| `specs/039-dynamics-365-power-apps/test-strategy.md` (D07) | `d50af4a2eb42d5ddb39a09a9951953d42969edb6948e8956c490b42771b51dac` |
| `specs/039-dynamics-365-power-apps/cost-model.md` (D13) | `8d7f719e48bf79dcdde919175e70b94ec6e322f6f2018ad0f2a6d3837007f33e` |
| `specs/039-dynamics-365-power-apps/checklists/open-items.md` | `2f693bf6d1ca921398155b0564d4a0826a899d82b38adddb20e6afbc949954c8` |
| `specs/039-dynamics-365-power-apps/checklists/spec-changes.md` | `1130c5cdbe90ee25d73bcd93ae0b8a6cfba5009aff4736dedb77737dcd49c9df` |
| `docs/architecture/architecture.md` (seven §3 rows; new §32) | `2cff26ebd607b398a46b41949811dec271c6aa5ad33f80a5974e9ecc48c9adfb` |

## 2. Summary in five lines

1. Three connectors are planned: CON-19 (Dynamics 365 accounts and contacts, read as the user), CON-20 (a Power App calls four offered hub reads) and CON-21 (Power Pages submissions, read by a service identity, handed on exactly once). Each has a mock: ports 3455, 3457 and 3456.
2. **Fail-closed under DEC-F039-F042-FAIL-CLOSED.** The catalogue still holds OI-01's placeholders. Until it changes, CON-19 and CON-21 are disabled in every mode, and CON-20 replies `items: []` with `heldBack: no_class_approved`. A test-only catalogue view, accepted only in simulated mode with NODE_ENV=test, proves the machinery behind that.
3. **Finding to review (security):** the BFF today never reads the token's `azp`, so a Power App could reach every web route. ADR-F039-03 adds a caller-application rule: a Power App reaches only `/api/v1/app-actions/{actionId}`, and its replies are filtered by PAR-01 to PAR-06.
4. No new package, Graph scope, region or record-store table. There are six change requests to other features' interfaces (CR-F039-01 to 06), for example the identity mock contract 1.1.0 → 1.2.0 and exporting `isRingFenced`.
5. Run cost is zero in simulated mode. Sandbox licences (LIC-013, LIC-002) are priced by the cost owner. Rollback is a revert of code, mocks and seeds, at zero cost.

## 3. Trace coverage

- FR-001 to FR-035: 35 of 35 are mapped in `plan.md` "Requirement-to-design map", each to a component and a named test (**Observed**: 35 distinct FR ids in the spec, 35 in the plan).
- SC-001 to SC-008: mapped in `test-strategy.md` "Success criteria to tests".
- Referenced NFRs: mapped in `nfr-verification-plan.md`.
- Constitution 1.6.0 (`b181f3125d7d`): P1 to P21, each mapped to its gate-catalogue control and evidence in `plan.md` "Constitution Check". No waiver is needed beyond those already in force (WVR-001, WVR-002).
- Every integration touchpoint is named with SYS, CON, mock, sandbox and contract in `plan.md` "Integration decisions". The one direct call is checked against NFR-INT-06 there.
- `speckit-govgates-trace` was not run in this step.

## 4. Review and check results

| Check | Result | Evidence |
|---|---|---|
| `check_gate.py --feature 039 --gate G2` | GATE CHECK PASSED | **Observed** |
| `check_gate.py --baseline` | GATE CHECK PASSED | **Observed** |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations | **Observed**. It does not flag SYS-015 or SYS-019: their placeholder `<must be Australia>` counts as "recorded". The runtime check `recordedLocationIsAustralia` (ADR-F039-04) refuses that value; see D14 F-1 |
| `check_graph_scopes.py` | PASSED: 0 problems; F-039 adds no Graph scope | **Observed** |
| Contract parse (YAML and OpenAPI) and seed-schema compile | not run (the command needed an approval not given in this session); planned as T-CTR-00, the first implement task | — |
| Contract lint (Spectral) | not run (not installed); open item "P5 lint" | — |
| Independent reviews E06, E09, E12 | not run; for the reviewer | — |
| Build, test, lint, type check | not applicable at plan (no code changed) | — |

## 5. Open items, with owners

None of these is marked satisfied. Each one is in `checklists/open-items.md` with options and a recommendation.

| ID | What | Owner | Due |
|---|---|---|---|
| OI-01 | Data classes for SYS-015, -024 and -019, and the processing location of SYS-015 and -019, in the catalogue | Architect, compliance owner; catalogue owner | Before any sandbox use |
| DEC-F039-06 | Which reads are offered to a Power App (recommended: the four F-014 reads) | Product owner | G3 (this gate) |
| DEC-F039-13 | Refuse `unknown` callers on web routes too (recommended: a separate F-004 change) | Security lead | G3 (this gate) |
| DEC-F039-14 | Per-user rate limit for `power-app` callers | Tech lead | Before sandbox |
| DEC-F039-07 | Where handed-on identifiers live outside simulated mode | Architect | Before any hosted run |
| DEC-F039-12 | Vendor facts marked [Confirm] | Architect | Before the first sandbox run |
| DEC-F039-08 | Pack version: next free minor after 2.31.0 at merge; seed review records | Product owner | At merge |
| OI-F017-03 (reused) | On-behalf-of exchange for CON-19 | F-004 owner, security lead | Before the first CON-19 sandbox run |
| PA-01 to PA-04 | Privacy questions (D12), including whether a submitter's name is acceptable as `general-personal` | Compliance owner | Before OI-01 is recorded for SYS-019 |
| D19 | Connector inventory entry for CON-21's service identity | Catalogue owner | Before sandbox |
| REG | Applicability of REG-001, -002, -003, -009 | Compliance owner | Before G7 |
| LIC-013, LIC-002 | Sandbox resources priced | Cost owner | Before they are created |
| CR-F039-01 to 06 | Changes to F-004, F-014 and the shared code (F-004's G3 shows stale once applied; a person re-approves at F-039's code gate) | Architect, security lead | G3 (this gate) |
| DEC-F039-17 (P5 lint) | Contract lint not run (Spectral not installed); GTE-ARCH-03 not marked passed | Tech lead | G5 |

Note on sources: the spec cites constitution `973481983343` and catalogue `1b2e5801a998`. The current files are constitution 1.6.0 `b181f3125d7d` and catalogue 2.7.0 `14193be7f1d5`. The plan was checked against the current files, and the catalogue entries for SYS-015, -019 and -024 are unchanged (**Observed**).

## 6. Recommendation

Run `/speckit.checklist`, then decide DEC-F039-06, DEC-F039-13 and CR-F039-01 to 06, and approve or reject G3. OI-01 stays open; the plan is safe while it is open because every path fails closed. The agent does not approve this gate.

Waiting for human decision on G3.

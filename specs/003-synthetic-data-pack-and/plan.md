# Implementation Plan: Synthetic Data Pack and Seed Files

**Branch**: `003-synthetic-data-pack-and` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-synthetic-data-pack-and/spec.md`

## Summary

**Source:** F-003 FR-001 to FR-024. Generate one deterministic synthetic-data pack and derive seed files for every data-holding mock in the integration catalogue, reusing F-002's existing seed loader. The pack includes synthetic cast, organisations, world facts, timelines, answer key, wider-backend fixtures and working-friction cases.

**Technical approach:** Add a repeatable repository generator under `data/synthetic/` and validation tests under `tests/`, with JSON schemas for generated pack and seed files. Implement no second mock loader.

## Technical Context

**Language/Version:** Node.js 24.18.0 (`.nvmrc`), npm 11.16.0, TypeScript 5.9.3 strict mode, tsx 4.20.6, Vitest 4.0.15.

**Other pinned packages:** `@types/node` 24.10.1, `@typescript-eslint/eslint-plugin` 8.48.0, `@typescript-eslint/parser` 8.48.0, dependency-cruiser 18.9.0, ESLint 9.39.1 and Prettier 3.7.4. These are the repository package pins in `package.json` and `package-lock.json`.

**Primary Dependencies:** F-001 root tooling and F-002 `mocks/shared/seed-loader.ts`.

**Storage:** Repository files under `data/synthetic/`; no database or persistent application store. F-002 mock run state remains in memory.

**Testing:** Determinism, safety, JSON-schema, seed reconciliation, mock contract and fault tests.

**Target Platform:** Developer workstation and GitHub-hosted or approved Australian simulation runner.

**Project Type:** Build-time data-generation library and generated repository assets.

**Performance Goals:** No product runtime target is touched. Exact generation volumes remain in the approved Synthetic Data Specification. Pack and seed retention and maximum repository size are explicitly out of scope until a future requirement defines them.

**Constraints:** Synthetic data only; no real people, personal email domains, phone values, street addresses, production extracts or prohibited identifiers. No live or sandbox call. ADR-003 approves one outside build-time coding agent for invented synthetic writing only; no AI model or service is used in the hub or mock runtime.

**Data-writing process:** Synthetic content is written once at build time by the build's approved coding agent, committed as static files, and reviewed and approved by a named person before use. Prompts use only public facts recorded in the world-facts file and contain no client information. The approved coding agent is an outside AI service and is not hosted in Australia; prompts carry real organisation names. This is explicitly outside the hub residency boundary. The process uses no model inside the hub and does not change the existing mock runtime.

**Scale/Scope:** One pack, organisation reference, world-facts file, answer key and seed outputs for data-holding mocks.

## Constitution Check

| Principle | G3 control mapping | Evidence location | Status |
|---|---|---|---|
| P1 Traceability | GTE-SPEC-01; GTE-SPEC-02 | `spec.md` FR/SYN coverage; plan traceability table; `test-strategy.md` | PASS for G3 plan evidence; GTE-SPEC-02 is enforced at G4 |
| P2 Readable by pair | GTE-READ-01 | Planned small generator functions and validation modules; `quickstart.md` | PASS at plan stage; implementation confirmation remains G5 |
| P3 Simplest approved solution | No dedicated catalogue control | One generator, one F-002 loader reuse, no new runtime service | UNRESOLVED: no gate-catalogue control exists for simplicity |
| P4 Deliberate boundaries | GTE-ARCH-01; GTE-ARCH-02; GTE-INT-05 | Plan integration table and architecture boundaries | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/synthetic-pack.schema.json`; `contracts/mock-seed.schema.json` | PASS subject to contract lint |
| P6 Identity/security | GTE-SEC-01; GTE-SEC-02; GTE-SEC-04 | No sign-in or secret; outside-AI and repository controls in ADR-003 and `threat-model.md` | PASS subject to G5 secret and Graph checks; no Graph scope is added |
| P7 One access rule | GTE-RF-01 | `SeedAccessMetadata` and `privacy-assessment.md` | UNRESOLVED: G5 ring-fencing test pack is not built |
| P8 Privacy/accountable AI | GTE-PRV-01; GTE-RF-01; GTE-INT-06 | `privacy-assessment.md`; ADR-003; `threat-model.md`; named-review controls | PASS for G3 evidence; real-service AI evidence remains G6 |
| P9 Data in Australia | GTE-RES-01 | `ring-fencing-residency.md`; ADR-003 outside-AI disclosure | UNRESOLVED: external build-time AI is outside the hub boundary; G3 decision owner must accept recorded residual risk |
| P10 Test first/synthetic data | GTE-DATA-01; GTE-SPEC-02; GTE-ARCH-03; GTE-TEST-01 | `test-strategy.md`; synthetic safety and reconciliation tests | PASS at plan stage; implementation/test controls remain G4-G5 |
| P11 Resilience/clear failure | No dedicated catalogue control | Generation refusal, mismatch failure and fallback in reliability table | UNRESOLVED: no gate-catalogue availability control exists |
| P12 Performance budget | GTE-PERF-01 | Plan has no product runtime target; `nfr-verification-plan.md` | PASS with no runtime target; G6 performance evidence is unresolved |
| P13 Accessibility | GTE-A11Y-01 | No UI is added | NOT APPLICABLE |
| P14 Cost design input | GTE-COST-01 | `cost-model.md` | PASS with no selected paid service |
| P15 Approved technology | GTE-ARCH-04 | Plan pinned Node/TypeScript/package versions; `technology-radar.yaml` | PASS subject to G3 technology and ADR review |
| P16 Client-neutral core | GTE-ARCH-02 | Catalogue-backed generic mock design and named showcase gate | PASS |
| P17 Architecture artefacts current | No dedicated catalogue control | Plan, ADR-003 and threat/model/contract updates | UNRESOLVED: no dedicated gate-catalogue documentation control exists |
| P18 Connector and mock | GTE-INT-01; GTE-INT-02; GTE-INT-03; GTE-INT-06 | Catalogue reconciliation and integration table; mock-only scope | PASS subject to later live/certification controls |
| P19 Nothing leaves alone | GTE-INT-04 | No communication or runtime sending; IT-127 scenario remains | UNRESOLVED: simulated IT-127 evidence is not built |
| P20 Authoritative records | GTE-ARCH-02 | No Dataverse or SharePoint copy; repository data remains static test/reviewer assets | PASS |

**Post-design re-check:** PASS with the runtime pins above and the D12/D14/E09 evidence below. No AI service is used by the hub or mock runtime.

## Plan safety assessments

### D12 - Privacy and automated-decision assessment

Synthetic people and opinion fields are in scope, but no real person is scored or profiled. `privacy-assessment.md` is the feature assessment. Controls: invented people only, no prohibited identifiers, scope/sensitivity on every item, answer-key separation, payload-free telemetry, and named-person approval before generated opinion or writing is used or stored. Residual regulatory applicability remains a compliance-owner decision.

### D14 - Residency and data-flow assessment

`ring-fencing-residency.md` is the feature assessment. Repository generation and static files remain on a developer workstation or approved Australian/CI runner. The outside coding agent is not hosted in Australia and receives prompts only containing public world facts and real organisation names; it receives no client information or hub record. No prompt or generated answer key is sent into an Australian hub store unless the repository process separately approves it. Residual risk is accepted only at G3 by the named decision owner.

### E09 - AI feature-safety assessment

The data-writing coding agent is outside an in-product AI flow and is used once at build time. The outside AI service is not hosted in Australia. Prompts contain public world facts and real organisation names, but no client information or real person data. Generated content is static and requires named-person review and approval before use or storage. It may not be used for an output that is sent or acted on. OWASP-style prompt-injection, source-trace, permission and answer-key isolation cases are in the test strategy. The E09 residual decision is recorded as a plan evidence item, not an approval.

### CHECKLIST resolutions

| Checklist | Resolution |
|---|---|
| CHK011 option 1 | Acting roles are a percentage of all generated cast members; the 5% value is a percentage-point tolerance. |
| CHK023 option 2 | Volume distributions use stable IDs and values in the approved Synthetic Data Specification v1.3 rather than duplicating baseline values. |
| CHK031 option 1 | Missing or conflicting world facts are excluded and the exclusion is recorded. |
| CHK033 option 1 | Sanitisation collisions or partial office-holder names are rejected and screening evidence is retained. |
| CHK041 option 3 | The Evoenergy reviewer remains unnamed. Showcase use stays blocked until a person is named and their sign-off is recorded in governance approvals before F-036. |
| CHK042 option 2 | The product owner is the combined approver for all three proposed synthetic-data glossary terms before G3. |

## Cross-feature dependencies

**F-001 — Repository Skeleton and Delivery Pipeline**

F-003 consumes `data/synthetic/`, `tests/` and root quality commands. F-003 needs no entity or API contract from F-001.

**F-002 — Connector Framework and Mock Framework**

F-003 consumes F-002's existing seed loader and `MockSeed`/`MockPersona` behavior. F-003 emits files only. It does not redefine `MockRun`, `MockPersona`, fault modes or mock-control operations.

**Missing dependency provision:** F-002 must expose a documented, validated seed-file contract. F-003 provides the shared schemas below but does not fork the loader.

## Project Structure

### Documentation (this feature)

```text
specs/003-synthetic-data-pack-and/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── synthetic-pack.schema.json
│   └── mock-seed.schema.json
├── architecture/
│   ├── architecture.md
│   ├── ADR-001-deterministic-pack-generation.md
│   ├── ADR-002-reuse-f002-seed-loader.md
│   └── ADR-003-approved-build-time-writing-process.md
├── threat-model.md
├── nfr-verification-plan.md
├── test-strategy.md
├── cost-model.md
├── privacy-assessment.md
├── ring-fencing-residency.md
└── connector-seed-specifications.md
```

### Source Code (repository root)

```text
data/synthetic/
├── config/
├── world-facts/
├── organisations/
├── persons/
├── timeline/
├── answer-key/
└── seeds/

tests/
├── unit/
├── contract/
└── integration/

mocks/shared/
```

**Structure Decision:** Extend F-001 and consume F-002. F-003 owns synthetic source configuration, the generator, generated seeds and validation evidence.

## Integration decisions

**Source:** IA-01. F-003 has no live external touchpoint and no browser-to-service call. It derives seed files for existing catalogue-backed mock services.

| Touchpoint | Target (SYS ID) | Pattern | Why (IA-01) | Contract |
|---|---|---|---|---|
| Pack generation → data-holding mock | SYS-001, SYS-002, SYS-003, SYS-004, SYS-005, SYS-006, SYS-007, SYS-008, SYS-009, SYS-010, SYS-013, SYS-014, SYS-015, SYS-016, SYS-017, SYS-018, SYS-019, SYS-020, SYS-021, SYS-022, SYS-023, SYS-024, SYS-025, SYS-026 | Test fixture → F-002 mock | No runtime integration call; F-002 loads the file | `contracts/mock-seed.schema.json` |
| Security / privileged-access mocks | SYS-011 / SYS-012 | Scripted events only | SYN-SEED-01 exempts these from seed files | No seed contract |

No direct-call allowlist entry or Graph scope is added. No target is switched to live or sandbox mode.

## Architecture boundaries

- The generator reads source facts and fixed configuration only.
- It emits pack assets and seed files through the data contracts.
- F-002 mock code is the only seed loader.
- The answer key remains test/reviewer-only and is never copied into the hub.
- Mock seeds never enter a product package or client environment.

## Generation and seed behavior

- Generation accepts one pack configuration and fixed seed.
- Rebuild with the same inputs emits byte-for-byte identical content and a pack version.
- Validation rejects real-fact source omissions, name-screening failures, prohibited identifiers and missing access metadata.
- Phone fields remain incomplete until ACMA fictional-use ranges are recorded with source and check date.
- Showcase use remains blocked until the Evoenergy reviewer confirms organisation names and storylines.
- Seed/packs mismatch fails reconciliation before accepted output is written.

**Exact generation commands:** Generate with `npx tsx data/synthetic/generate-pack.ts --fixed-seed 2026-12-01 --config data/synthetic/config/pack.json --output data/synthetic/generated`. Validate with `npx tsx data/synthetic/validate-pack.ts --pack data/synthetic/generated --catalogue governance/semantics/integration-catalogue.yaml`. Rebuild by running the same two commands again and compare canonical file hashes. Run `npm test`, `npm run lint`, `npm run type-check`, `npm run build` and the repository security scan as the implementation gate requires.

**Catalogue reconciliation:** SYS-011 and SYS-012 are excluded from seed files by SYN-SEED-01. The reconciliation test derives its target seed count and target SYS IDs from `governance/semantics/integration-catalogue.yaml`, excluding only catalogue entries without a data-holding or seeded mock role and using SYN-SEED-01 for any explicit role exceptions. The repository must not assert a duplicated fixed target count.

## Reliability and degradation

| Dependency down or invalid | Behavior | Result |
|---|---|---|
| F-002 seed loader unavailable | F-003 still validates and emits contract-conforming files | Mock startup is not ready |
| World-fact source/check date missing | Fact is excluded or marked hypothetical | Pack review identifies incomplete fact |
| ACMA fictional range absent | Phone field omitted and marked incomplete | No guessed phone value |
| Seed/pack mismatch | Generation fails reconciliation | Mismatch and item count are reported |
| Data-writing AI unavailable | No AI output is assumed | Manual approved process remains fallback |

## Data model

F-003 defines `SyntheticDataPack`, `WorldFact`, `SyntheticPerson`, `MockSeed`, `AnswerKeyRecord`, `QuestionAnswer`, `PackItem`, `SeedAccessMetadata`, `RebasingRule` and `PackReviewRecord`. No Dataverse table or persistent store is added.

Contract fields also include `realInterfaceForm`, `mockSeedForm`, `sentiment`, `voiceProfile`, `writingAuditTrail`, `seededBackends`, `expectedConnectorResults`, `tier1SourceFactsAccepted`, `tier1NameChangesAccepted` and the named-review fields.

See `data-model.md`.

## Requirements traceability

| Plan section | Requirement IDs |
|---|---|
| Generator and repeatability | FR-001 to FR-004, FR-024, NFR-001 |
| Safety and markings | FR-005 to FR-006, FR-010, NFR-002, NFR-003 |
| Seed derivation | FR-007 to FR-009, SC-002 |
| Wider backends and mess cases | FR-011 to FR-021 |
| Answer key and writing process | FR-022 to FR-023 |
| Showcase and seed governance | FR-017, FR-024, SC-003 to SC-005 |

## Security and boundary test decisions

- A mock credential created for run A is rejected after run B starts or run A is reset. Credential state must not cross mock runs.
- Answer-key answers, source references and extracted values are blocked from logs and built packages. The test loads only the synthetic pack and mock seeds into runtime package boundaries.

## Complexity Tracking

No constitution exception is planned. G3 must decide approved runtime packages, exact commands and whether data writing uses an approved AI service.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/002-connector-framework-and-mock/spec.md` | F-002 draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 plan | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/data-model.md` | F-002 data model | `9a238cc8e872` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/003-synthetic-data-pack-and/review/plan-feedback-2.md` | Feedback 2, 2026-12-01 | `Not separately calculated` |

# Implementation Plan: Document Store Connector

**Branch**: `sdd/F-007` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md) (approved at G2 at `9c2cb59cfb5a`; changed at this stage only to apply the G2 approval note and plan feedback 1, now `faeba7bbea25`; changes in `checklists/spec-changes.md`; re-approved at G3)

**Input**: Feature specification from `specs/007-document-store-connector/spec.md`. Depends on: F-005 (and F-008, see DEC-F007-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's, for a person to confirm; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-03), **[Confirm]** (a vendor fact a person checks before the first sandbox run). Every choice is a named decision `DEC-F007-nn` with an owner and a gate (see "Decisions and waivers"); none undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-037, NFR-001 to NFR-004; CON-05; FS-ACC-07. The hub keeps documents in SharePoint Online (SYS-004) in one folder per scope and sensitivity, reached only through the document store connector CON-05 as the signed-in user. F-007 adds:

1. the **connector** `connectors/document-store/` on the F-002 framework: list folders and documents, read details, download, store, move (within a library, and across scopes by remove check → copy → label → remove (as the user) → promote, ADR-004), audience preview, and folder set-up (service); exactly once or reported not done; no queue or copy; no caller delete; no label operation of its own (labels through CON-12, D1, D2);
2. the **documents mock** `mocks/document-store/`, which copies the Microsoft Graph v1.0 drive API from the same contract file and applies a copy of the folder rules DS-01 to DS-10 per seeded user (ADR-001);
3. a thin **BFF documents gateway** `services/bff/src/documents/` that reads the parent record through CON-08 on the server (G2 note 3), wires CON-12 into CON-05, and carries the user's token and request id (no HTTP route; F-024 adds routes);
4. the **documents seed and answer-key entries**, by extending F-003's generator; pack `2.3.0` (F-008's) → `2.4.0` (D4; T002 re-reads the base) and all 24 seeds re-derived; `sys-004` and `sys-010` laid out one drive per scope with the same ids;
5. two **settings**: the folder layout (new, versioned) and F-008's label mapping (reused);
6. one **additive change to F-005's shared model**: the Document record gains `driveId` (ADR-002, change request CR-F007-01).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1; runtime `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1 (F-005 ADR-003). `node:https` for HTTP; no Graph SDK. **F-007 adds no package.**

**Storage**: none in the hub. Documents live in SYS-004 (not provisioned by F-007). Mock run state in memory only (F-002 ADR-002). No queue, outbox or file copy (D12, P20).

**Testing**: Vitest unit, contract, integration and security suites under `tests/`; contract tests validate every mock reply and the seed against the contract files; fault suite for the five modes plus a fail-step setting for moves; fake timers for the 15-minute move tests; the ring-fence probe for the document doors. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person against the UST simulation tenant.

**Project Type**: shared library (connector), BFF module, test-only mock service, build-time data generator extension.

**Performance Goals**: a move and its label call answered within 15 minutes (FS-ACC-07; connector budget 840,000 ms); all mocks ready within 5 minutes (SIM-MCK-14).

**Constraints**: synthetic data only; delegated user identity for every user operation, including the removal of the old item in a cross-scope move; service identity for folder set-up only (C1, tasks feedback 1/2 item 1); no live mode; TLS 1.2 or higher; files ≤ 4 MiB (DEC-F007-07); no caller delete.

**Scale/Scope**: six folders (2 placeholder scopes × 3 levels); seed minimums of data-model §6; 24 seeds re-derived.

**Commands** (all existing, **Observed** in `package.json`; F-007 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Start all mocks | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.1.1, mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | Small modules, one per concern; one mapping file; rule IDs DS-01 to DS-10 and step names in code and tests | Project Structure; data-model §5, §8 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution | No catalogue control | Every addition traces to a requirement; no new package; no subscriptions; no upload sessions | "Simplicity check" | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | BFF + connector for SYS-004; no direct call; Graph names stay in `connectors/document-store/` | "Integration decisions"; architecture view | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Graph slice, port, seed schema and layout schema written before code | `contracts/` | **NOT RUN (contract lint)**: Spectral is not installed in this checkout, so the OpenAPI file and the two JSON schemas have not been linted; P5 is **not** marked passed. Contracts are written; lint is a named gap for a person to close **by G5** (**Decision**, product owner, tasks feedback 1/2 item 3, 2026-12-03: the deadline moves from G4 to G5; owner: tech lead; handed over in T088). Vendor-convention exceptions are stated in the contract header |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | User's token on every user operation, including the removal of the old item in a cross-scope move; the service for folder set-up only (SIM v1.5 §3.2 "(folder set-up only)", SIM-CON-06, NFR-SEC-A11, SYS-004 `acts_as`); a user who may not remove from the old folder is refused before any copy (DS-10); no secret in code; Graph scopes proposed for the register, not used outside simulated mode until approved | `contracts/document-store-port.md`; ADR-003; `threat-model.md`; T-ID-03, T-ID-04, T-MOV-13 | **Condition**: DEC-F007-03 and DEC-F007-04 are the security lead's (OI-01, OI-02). Simulated mode needs neither. The earlier service removal (analysis C1) is withdrawn: **Decision**, product owner, tasks feedback 1/2 item 1, 2026-12-03, by the order of authority (the baseline wins); no waiver and no baseline change request |
| P7 One access rule on every surface | GTE-RF-01 | DS-01 on list, details, download, direct link, preview and delta; the four document doors join the ring-fence probe | `ring-fencing-residency.md`; T-RFP-01 | **Condition**: simulated early warning only (CF-21); catalogue control `not_built`; real evidence is sandbox |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No person scored or profiled; groups only in the preview; no AI runs; build-time writing under WVR-002 | `privacy-assessment.md` | PASS for G3 evidence; compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; SYS-004 Australia; mock on loopback | "Processing location" | PASS |
| P10 Test first, synthetic data | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; seed is generator-built synthetic data; same contract tests in both modes | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job is `not_built` |
| P11 Resilience and clear failure | No catalogue control | Exactly once or reported not done; never reachable in two places; held state shown as "moving", repeated with back-off inside 840,000 ms, then `IncompleteMove`; breaker; no item lost silently | "Performance and reliability"; ADR-004 | PASS |
| P12 Performance within budget | GTE-PERF-01 | 15-minute move budget tested with fake timers; headroom measure moved to F-036 (Q7, confirmed at G2) | `nfr-verification-plan.md` | **Condition**: headroom is F-036's |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-007 adds no screen (F-024 does) |
| P14 Cost is a design input | GTE-COST-01 | Cost model; no new licence; label calls metered and capped by F-008 | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | SharePoint Online is `adopt`; Graph via `node:https`; no new package | ADR-001 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Scopes, levels, folders, groups and labels are settings (folder layout, label mapping) | data-model §3 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains the F-007 section with seven sequences, each with failure paths | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-05 and its mock, mock built first; mock never imported by product code; live refused; certification left for a person | `connector-specification.md`; `mock-specification.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | CON-05 writes only to the client's own SharePoint on a user's or a hub feature's request | Integration decisions | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | SharePoint is the document store; the hub keeps a pointer only; no copy | data-model §2 | PASS |

**Post-design re-check**: no breach found; no waiver needed (no F13). Three rows are conditions, not passes: P6 (permissions for the security lead), P7 (simulated early warning) and P12 (headroom at F-036). One row is **not run**: P5 (contract lint, Spectral not installed; deadline G5 by decision, tasks feedback 1/2 item 3).

## Order with F-008 (plan feedback 1, items 5 and 6)

F-008 merges first; it is at its pr gate now. F-007's implement stage starts after F-008 merges (DEC-F007-01). There is no fallback: no local copy or declaration of CON-12's port. (A test may still pass a test double that implements F-008's imported `AuditLabelsPort` type, where a test needs CON-12 to fail on demand, as T-LBL-02, T-LBL-03 and T-RID-01 do; that is not a stand-in for F-008.) T002 re-reads the base branch for the pack version (DEC-F007-02), F-008's `AuditLabelsPort` and `SecurityEventType`, and F-005's contract version.

**CR-F007-01 and the F-005 contract file**: F-008 edits F-005's record-store contract (`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`) in place and bumps it to 1.1.0. F-007 edits the same file in place after F-008 merges and bumps it to **1.2.0** (adds `srih_driveid`). Tasks cite "CR-F007-01, F-005 contract 1.1.0 → 1.2.0".

## Cross-feature dependencies

**F-005 Record store connector and data model** (spec `92a4e3930a25`, plan `412609e38497`, data model `867e12f0f8bb`). Consumed: the canonical Document table (`packages/canonical-model/`), the records gateway and CON-08 (to read a parent's scope and sensitivity, G2 note 3), `connectors/record-store/` patterns (write-once, vendor errors, contract validation), `mocks/record-store/` patterns, the TLS certificate script, `data/synthetic/seeded-users.ts`. **Needed and missing**: a drive id on the Document record. **Extended here, not forked**: `driveId` added to the canonical Document schema, type and field list, and `srih_driveid` to F-005's contract and mapping (ADR-002, CR-F007-01). F-005's RS-13 refuses changing a Document record's scope or sensitivity, so after a cross-scope move the storing feature changes them only under F-006 (OI-06).

**F-002 Connector framework and mock framework** (plan `03b84aa6cf4f`). Consumed: `connectors/shared/` (result and errors, retry, `withTimeout`, circuit breaker, request context, data-class filter, mode selection, target limits, rate limiter) and `mocks/shared/` (run manager, mock tokens, fault modes, request log, status view, seed loader, contract loader). Nothing missing.

**F-003 Synthetic data pack** (plan `6b43422e2c4f`). Consumed: the generator, `deriveMockSeed` with per-target selection (F-005 ADR-004), the answer key, safety checks, `contracts/mock-seed.schema.json`. **Extended here**: document items with parents, drives and folders; the CON-05 canaries; answer-key entries; pack version `2.3.0`.

**F-008 Audit, labels and security monitoring** (merges first, **Decision** plan feedback 1; **Observed** on `sdd/F-008` at `952834f3e680`, re-read at T002 after the merge). Consumed: `AuditLabelsPort.applyLabels` and `readLabels` (`packages/security-domain/src/ports/audit-labels-port.ts`), the label mapping setting `sensitivityLabelMapping`, the labels mock (`mocks/sys-010-audit-labels`), the answer-key `seededBackends`/`expectedConnectorResults` shape, the audit read that meets FS-ACC-08 (D5), and the SYS-010 mock's per-run audit store (`AuditLabelsState`, `mocks/sys-010-audit-labels/state.ts`, **Observed** after the merge at `64b5000`), which the documents mock writes to (DEC-F007-18). **Missing in F-008** (asked in `review/replanning-items.md`): a `version` on the label mapping; `applyDocumentLabels`, which F-008's `SPEC.md` names but its branch does not hold. **Dependency not in `features.yml`**: DEC-F007-01 (decided: F-008 first). Also consumed: `SecurityEventType` `flow.failed`, for the one event the gateway sends when a move is raised as `IncompleteMove` (DEC-F007-17).

**F-043 Scenario engine** (merged). Consumed: the ring-fence probe's door registry (`mocks/ring-fence-probe/door-registry.ts`), extended with four document doors (FR-019).

**Not dependencies, but they share files** (the tech lead sequences merges): F-004 (identity mock, `scripts/create-local-certificate.ts`), F-048 (generator at Local size), F-012 (holds items aside for jobs; Q3), F-006 (scope change cascade, move authority with no person, retry and alert of an `IncompleteMove`), F-018 and F-024 (use the store operation; save the Document record; IT-122 end to end), F-036 (headroom, real latency).

**New shared modules named for later features**: `connectors/document-store/` (the only way to reach SYS-004), `mocks/document-store/` (the documents mock and its rule list), `services/bff/src/documents/` (the documents gateway F-018 and F-024 call), `services/bff/src/config/document-folder-layout.json` (the folder layout setting).

## Project Structure

### Documentation (this feature)

```text
specs/007-document-store-connector/
├── plan.md                      # this file
├── research.md                  # Phase 0
├── data-model.md                # Phase 1
├── quickstart.md                # Phase 1
├── contracts/
│   ├── document-store-graph.openapi.yaml   # Graph drive slice; connector and mock both read it
│   ├── document-store-port.md              # in-process port the BFF calls
│   ├── documents-seed.schema.json          # profile of F-003 mock-seed schema
│   └── document-folder-layout.schema.json  # the folder layout setting
├── architecture/
│   ├── ADR-001-documents-mock-copies-graph-drive-api.md
│   ├── ADR-002-document-pointer-gains-drive-id.md
│   ├── ADR-003-service-role-for-folder-setup-and-cross-scope-removal.md
│   └── ADR-004-cross-scope-move-through-staging-subfolder.md
├── connector-specification.md   # D11 for CON-05
├── mock-specification.md        # D15 for the documents mock
├── threat-model.md              # D04
├── privacy-assessment.md        # D12
├── ring-fencing-residency.md    # D14
├── nfr-verification-plan.md     # D05
├── test-strategy.md             # D07
├── cost-model.md                # D13
├── checklists/spec-changes.md   # spec changes after G2
└── review/replanning-items.md   # backlog asks for the product owner
```

### Source Code (repository root)

```text
connectors/
  ├── shared/                         # F-002; used as is
  └── document-store/                 # NEW, CON-05 (production code)
      ├── SPEC.md                     # pointer to connector-specification.md
      ├── port.ts                     # contracts/document-store-port.md
      ├── settings.ts                 # mode, address, limits, approved classes, location
      ├── folder-layout.ts            # reads and validates the layout setting
      ├── mapping.ts                  # the only place Graph names meet hub names (data-model §9)
      ├── graph-client.ts             # node:https, TLS >= 1.2, client-request-id, contract validation, 302 follow
      ├── vendor-errors.ts            # Graph reply -> shared category
      ├── access-checks.ts            # folder check first, parent = folder, one parent, both folders for a move
      ├── store-once.ts               # exactly-once upload by hubDocumentId (R-04)
      ├── move-within-library.ts
      ├── move-across-scopes.ts       # remove check (DS-10) -> copy -> apply_label -> remove_old_item (as the user) -> promote (ADR-004)
      ├── folder-set-up.ts            # service (the only service use); drift report
      ├── document-store-connector.ts
      └── index.ts                    # factory: the only place the mode is read
mocks/
  └── document-store/                 # NEW, test-only, never deployed
      ├── SPEC.md
      ├── server.ts                   # HTTPS loopback 127.0.0.1:3444, /v1.0 routes from the contract
      ├── store.ts                    # per-run sites, drives, folders, files, permissions, monitors, delta
      ├── access-rules.ts             # DS-01, DS-02, DS-06, DS-09, DS-10 (readOnlyPersonas run setting)
      ├── audit-events.ts             # calls F-008's recorder for read, download, store and move steps (DEC-F007-18)
      ├── copy-monitor.ts
      ├── faults.ts                   # Graph-shaped replies for the five fault modes, move delay, fail step
      └── description.ts              # version, copied version, rules, what it leaves out
services/bff/src/documents/           # NEW: documents-gateway.ts (parent via records gateway; wires CON-12)
services/bff/src/config/document-folder-layout.json   # NEW setting (version 1.0.0)
packages/canonical-model/             # F-005; Document gains optional driveId (ADR-002)
connectors/record-store/mapping.ts    # F-005; srih_driveid mapped (ADR-002)
specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml  # F-005's file (read by its code); F-008 edits it in place to 1.1.0 first; F-007 then edits the same file in place and adds srih_driveid as 1.2.0 (CR-F007-01)
data/synthetic/                       # F-003; extended: document items, canaries, answer key, sys-010 layout
mocks/ring-fence-probe/door-registry.ts   # F-043; four document doors
mocks/sys-010-audit-labels/audit-recorder.ts  # F-008's mock, additive: appendAuditEvent on AuditLabelsState and a per-run lookup; also called by its label assign route (DEC-F007-18)
scripts/start-local.ts                # also starts the documents mock on the same run manager
tests/{unit,contract,integration,security}/   # F-007 suites (test-strategy.md)
```

**Structure decision**: extend F-001 to F-005 and F-043. Connector and mock in separate folders (FR-025, SIM-CON-10); product code never imports `mocks/` (dependency-cruiser rule). `connectors/document-store/` imports `connectors/shared/` (allowed on the base branch, F-005 DEC-F005-09, **Observed** in `.dependency-cruiser.cjs`). F-005's contract file is read by F-005's code from F-005's spec folder (**Observed**, `connectors/record-store/contract.ts`), so adding `srih_driveid` means changing another feature's file. This plan does not change it; CR-F007-01 asks the architect to approve that one additive change (contract version 1.1.0) for the implement stage, or to have the file moved first to `contracts/` as API-01 says for a closed feature.

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | port identity rule; gateway; mock token kinds; removal as the user | T-ID-01, T-ID-03, T-ID-04 |
| FR-002 | port operations; no caller delete; no label op | T-OPS-01, T-MCK-07 |
| FR-003 | `access-checks.ts` (DS-03, DS-04); gateway reads parent via CON-08 | T-STO-01 to T-STO-04, T-PARENT-01 |
| FR-004 | folder set-up grants folders only; DS-02 | T-ACC-03, T-MCK-07 |
| FR-005 | DS-01 on every route; same 404 hidden/missing | T-ACC-01, T-ACC-02, T-ACC-04, T-CAN-01 |
| FR-006 | `move-within-library.ts`, `move-across-scopes.ts` (ADR-004); move budget; Q8 both-folder check; DS-10 remove check before any copy | T-MOV-01 to T-MOV-13, T-ID-04 |
| FR-007 | CON-12 `readLabels`; `labelCheck` | T-LBL-01, T-LBL-03 |
| FR-008 | `folder-set-up.ts`; ADR-003 (service for set-up only) | T-ID-02, T-ID-04, T-SET-01 to T-SET-05 |
| FR-009 | `health()`, `capabilities()`; shared errors | T-OPS-01, T-SHR-01 |
| FR-010 | `store-once.ts`; retry, timeout, breaker (R-04, R-10) | T-STO-05, T-FLT-01 to T-FLT-05 |
| FR-011 | `connector-specification.md` | Review E12 |
| FR-012 | one contract file read by both | T-CTR-01 |
| FR-013 | `mapping.ts` | T-MAP-01 |
| FR-014 | fault, filter and request-id tests; parity by a person | T-FLT-*, T-DCF-01, T-RID-01, T-PAR-01 |
| FR-015 | `index.ts` factory; `selectConnectorMode` | T-MODE-01, T-MODE-02 |
| FR-016 | `settings.ts` location and classes; F-002 filter | T-LOC-01, T-DCF-01 |
| FR-017 | request context through gateway, connector, mock log, CON-12 | T-RID-01 |
| FR-018 | content as bytes (DS-08) | T-INJ-01 |
| FR-019 | ring-fence probe door registry | T-RFP-01 |
| FR-020 | documents mock; `getDelta`; no subscriptions and no change notifications sent (DEC-F007-09) | T-MCK-08, T-FLT-01 |
| FR-021 | `description.ts`; `mock-specification.md` | T-MCK-03 |
| FR-022 | rule list DS-01 to DS-10 | T-MCK-03, T-ACC-* |
| FR-023 | mock token check; start command | T-MCK-04, T-STR-01 |
| FR-024 | run state, reset, request log, status view (F-002) | T-MCK-05, T-MCK-06 |
| FR-025 | separate folders; layering rule; inventory | T-SEC-01 |
| FR-026 | generator extension | T-SEED-01, T-SEED-03 |
| FR-027 | seed fields, parents, offsets, pack version `2.4.0`, re-derivation | T-SEED-01 to T-SEED-04, T-SEED-06 |
| FR-028 | plants, fixtures, canaries, traps | T-ACC-04, T-CAN-01, T-INJ-01 |
| FR-029 | real-interface and mock-seed forms; footer | T-SEED-05, T-SEED-08 |
| FR-030 | answer-key entries | T-KEY-01, T-KEY-02 |
| FR-031 | count test (data-model §6) | T-SEED-07 |
| FR-032 | simulated markings; evidence labels | T-SEED-01, T-SEED-08 |
| FR-033 | `sys-004` and `sys-010` one drive per scope, same ids | T-SEED-09 |
| FR-034 | documents mock audit events in the SYS-010 per-run store (DEC-F007-18); CON-12 audit read; connector specification §10 | T-MCK-09, T-AUDIT-01, T-RID-01 |
| FR-035 | label call on store and move; outcomes | T-STO-01, T-LBL-02, T-MOV-03, T-MOV-04, T-MOV-07 |
| FR-036 | `previewAudience` | T-AUD-01 |
| FR-037 | folder layout setting; label mapping version | T-SET-04 |
| NFR-001 | TLS ≥ 1.2 in connector and mock | T-TLS-01 |
| NFR-002 | per-user limiter (test-only limit) | T-RATE-01; headroom F-036 |
| NFR-003 | whole suite offline | T-OFF-01 |
| NFR-004 | location setting; residency script | T-LOC-01; `check_residency.py` |
| SC-001 to SC-014 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Container view, trust boundaries, data flows and seven sequences (store, read and download, move within a library, move across scopes, audience preview, folder set-up, mock start), each with its failure path: `docs/architecture/architecture.md`, section "F-007 document store boundary" (updated in this step).

## Integration decisions

**Source**: IA-01 matrix; `integration-catalogue.yaml` SYS-004 (`pattern: "bff + connector"`, `acts_as: "signed-in user; service for folder set-up"`) and SYS-010.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| List, read, download documents | SYS-004 | CON-05 | BFF + connector | "hub access rules applied"; "Sensitive or higher, or ring-fenced" | Built in F-007 (`mocks/document-store`) | Evo-Sim (person) | `document-store-graph.openapi.yaml` | 2 |
| Store, move | SYS-004 | CON-05 | BFF + connector | as above; "target throttles" | Built in F-007 | Evo-Sim | same | 1, 3, 4 |
| Audience preview | SYS-004 | CON-05 | BFF + connector | "hub access rules applied" | Built in F-007 | Evo-Sim | same | 5 |
| Folder set-up | SYS-004 | CON-05 | BFF + connector (service; the only service use) | "application-only permission" | Built in F-007 | After OI-02 approval | same | 6 |
| Cross-scope removal of the old item | SYS-004 | CON-05 | BFF + connector (user; remove check DS-10 before the copy) | "hub access rules applied" | Built in F-007 | Evo-Sim (after OI-01) | same | 4 |
| Apply and read labels | SYS-010 | CON-12 (F-008) | BFF + connector (user) | "Sensitive or higher"; "application or protected API" | F-008 (`mocks/sys-010-audit-labels`), merges before F-007 implement | Evo-Sim | F-008 `audit-labels-mock.openapi.yaml` | 1, 2, 3, 4 |
| Parent scope and sensitivity | SYS-006 | CON-08 (F-005) | BFF + connector | as F-005 | F-005 | Evo-Sim | F-005 | 1 (first line) |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft service in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: proposed for the register, not added by the agent (human-owned): delegated `Files.ReadWrite.All` for CON-05 file operations, including the removal of the old item in a cross-scope move and the remove check's read of the old folder's permissions (exists, approved for CON-12; `used_by` to widen, DEC-F007-03) and application `Sites.Selected` for folder set-up only (exists, `proposed`; DEC-F007-04, ADR-003). Neither is used outside simulated mode until approved.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-05 connector, BFF documents gateway | radar backend runtime; LIC-007 | general, sensitive, restricted in transit | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-004 SharePoint Online (sandbox) | catalogue `residency: Australia (NFR-ARC-02)` | general, sensitive, restricted | Australia | Yes |
| CON-12 (F-008) and SYS-010 | catalogue: "confirm tenant location; must be Australia" | general | as F-008 | F-008 refuses to start until recorded Australia |
| Documents mock | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI | Yes (no hub data) |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

## Access design

**Source**: FR-003 to FR-006, FR-036; FS-ACC-03, FS-ACC-04, FS-ACC-07; the role and scope model is F-006.

- **One rule, every route**: list folders, list documents, details, download, direct link, audience preview and (mock) delta all use DS-01: the user holds the folder's scope and is cleared at or above its level. A hidden item and a missing item get the same 404 on reads; on store, move and preview both get `forbidden` (no folder existence revealed).
- **Access check first** (DS-04): the folder check runs before any bad-data check.
- **Parent equals folder** (DS-03): the parent's values come from CON-08 on the server (G2 note 3); one parent only (Q5).
- **Moves** (Q8): the requester must open both folders and may remove items from the old folder (DS-10, checked before any copy; otherwise `forbidden`, reason `remove_not_permitted`); the move, including the removal of the old item, acts as them; no fallback to the service; a cascade with no person is F-006's (OI-06).
- **No file permission** (DS-02): folders only, one group per scope and level.
- **Staged copies** (DS-07): nothing inside `_srih-move` is returned on any route.
- **Identity**: the user's own token on every user call; real-store evidence comes from the sandbox suite (NFR-INT-11, CF-21).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Service identity reads all and filters | Port refuses service on user operations | T-ID-01, T-ID-03 |
| Browser-supplied parent widens a file's audience | Parent read through CON-08 on the server | T-PARENT-01 |
| Hidden file found by id or URL, or existence revealed | One answer for hidden and missing | T-ACC-02, T-STO-04, T-AUD-01 |
| A removal deletes the wrong file, or one the user may not remove | Removal only as the user, only inside a cross-scope move; remove check (DS-10) before any copy; after the label, the `from` item's own name (read as the user) and the staged copy both carry the same `hubDocumentId` (second guard); the service never deletes | T-MOV-07, T-MOV-11, T-MOV-13, T-ID-03, T-ID-04 |
| Two reachable copies during a move (none only when held) | ADR-004 order; held state unreachable and shown "moving"; automatic repeat inside 840,000 ms | T-MOV-05, T-MOV-07 to T-MOV-09, T-MOV-12 |
| A repeat mistakes a 404 (wrong reference vs removed by an earlier try) | The move's journal entry decides | T-MOV-10 |
| Pre-authenticated download address leaks | Followed once; never returned or logged | T-RID-01, T-ACC-01 |
| Staged copy seen outside the hub (residual) | Inherits only the target folder's permission | T-MOV-03 (hub routes); I-05 for the security lead |
| Hidden instructions acted on | Content as bytes | T-INJ-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| FS-ACC-07: 15 minutes for a move and its label | One call; move budget 840,000 ms; copy monitor polled every 2,000 ms | T-MOV-01 (fake timers, 13 and 16 simulated minutes) |
| NFR-002 (NFR-PERF-10, CF-07) | Per-user limiter; test-only limit | T-RATE-01; headroom F-036 |
| SIM-MCK-14 (5-minute ready) | Documents mock loads one seed, same process as mock-control | T-STR-01 |
| FR-011 time limit | 8,000 ms per attempt (< 10 s slow mode) | T-FLT-02 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| SharePoint throttling | Retries after `Retry-After` within budget | `throttled` with the wait |
| SharePoint slow | Nothing reported stored or moved | `timeout`; a repeat completes once |
| SharePoint down | Breaker opens 30 s; nothing queued or kept | `unavailable` |
| CON-12 down | Store and within-library move complete | `stored_label_not_applied` / `moved_label_not_applied`; cross-scope move not complete (`apply_label`) |
| CON-08 down (parent read) | Nothing sent to SharePoint | the CON-08 category, from the gateway |
| Documents mock not ready | Suite start fails | `npm run start:local` exits unsuccessfully |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost in this build is zero (local and CI, synthetic data). No new licence type: SharePoint is in LIC-001 (`to_confirm`); label calls are metered and capped by F-008. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; no run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per call (F-002); the mock's status view; `IncompleteMove` results for F-006 to hold. Production monitoring is F-011.
- **Rollback**: revert the feature's merge commit. This removes the connector, mock, gateway, setting, probe doors and generator extension, and restores pack `2.2.0` and its 24 seeds in the same revert; the optional `driveId` leaves with it (no record depends on it). No tenant, store or cloud resource is changed in simulated mode. A partial rollback (keeping the pack, removing the connector) is not supported: seeds and code move together. Sandbox folders made by a person stay until a person removes them (synthetic data only).

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 note | Q1, Q3 to Q8 confirmed; cross-scope order copy → label → remove; parent read through CON-08 on the server; duplicate Q8 row removed | Product owner | 2026-12-03 | **Decided**, applied (spec changes listed) |
| D1 to D5, P1, P2 | Spec feedback 1 decisions | Product owner | 2026-12-03 | **Decided**, applied |
| ADR-001 | CON-05 and the mock use the Graph v1.0 drive API from one contract | Architect | G3 | Proposed |
| ADR-002 / CR-F007-01 | Document record gains optional `driveId` (schema and public-interface change to F-005's shared model) | Architect | G3 | Proposed; this plan is the change request |
| ADR-003 | `Sites.Selected` with `write` on the hub site, for folder set-up only; the cross-scope removal is made as the user after the remove check (DS-10) and the delete guard (C1 decided, tasks feedback 1/2 item 1) | Security lead, architect; client approval later | G4 (re-approved with this change); register approval before sandbox use | Proposed (OI-02) |
| ADR-004 | Cross-scope move through `_srih-move`; residual risk I-05 | Architect; security lead accepts I-05 | G3 | Proposed |
| DEC-F007-01 | F-008 merges first (it is at its pr gate); F-007 implement starts after F-008 merges; F-007 imports CON-12's port. No fallback, no local declaration, no stub. Implement stops if F-008 has not merged | Product owner | Before implement | **Decided** (plan feedback 1 item 5) |
| DEC-F007-02 | Pack version: F-008 merges first and sets `2.3.0` (**Observed** on `sdd/F-008`; the base was `2.2.0` at `c90b7c2`), so F-007 takes `2.4.0`. T002 re-reads the base version and raises the minor from what it finds | Product owner (rule D4, merge order) | Before implement | **Decided** (plan feedback 1 item 5) |
| DEC-F007-03 | Delegated `Files.ReadWrite.All` for CON-05 file operations and audience preview; `used_by` widened in the register | Security lead | Before the first sandbox run (simulated mode needs none) | Open (OI-01) |
| DEC-F007-04 | `Sites.Selected` approval (ADR-003) | Security lead; client | Before sandbox use | Open (OI-02) |
| DEC-F007-05 | `IncompleteMove` result shape for F-006 to hold and repeat: `failedStep`, `holdState` (`old_item_reachable` or `held_unreachable`), `journal` (`MoveJournalEntry`). The hub status `moving` is derived by the gateway from a held `IncompleteMove` with `held_unreachable`; no new field on F-005's Document table. Where F-006 stores the held entry is F-006's plan (OI-06): its table `srih_incompletemove` (DEC-F006-21). **Decision** (tasks feedback 1/2 item 9): the held-move field names follow F-006's approved plan. **Observed**: F-006's plan is not in this checkout (`git grep` on `sdd/F-006` finds neither DEC-F006-21 nor `srih_incompletemove`; that branch holds no F-006 commit), so the names cannot be copied here; T002 records them from F-006's approved plan and T009 uses them; until then data-model §1 names are working names. F-006 stores the held `IncompleteMove` and shows "moving"; until F-006 lands, the status appears only in F-007's own tests (T-MOV-05) | Architect | G3 (shape); G4 (names follow DEC-F006-21); F-006's plan (storage) | Proposed (names decided) |
| DEC-F007-17 | Automatic repeat inside the move call: first wait 500 ms (DEC-F007-08), doubling, at most 30,000 ms between tries, ending at 840,000 ms from the request; then `IncompleteMove`, one `flow.failed` event (F-008's `SecurityEventType`, **Observed** at `952834f3e680`, re-read by T002 after F-008 merged) sent by the gateway, and one alert handed to F-006. Ring-fencing first: never two reachable places | Product owner (decided option (a)); architect (numbers) | G3 | Option (a) **Decided** (plan feedback 1); numbers Proposed |
| DEC-F007-06 | Exactly-once by `hubDocumentId` file-name prefix and `conflictBehavior=fail` (R-04) | Architect | G3 | Proposed |
| DEC-F007-07 | File size 1 to 4,194,304 bytes; larger files (upload sessions) left to F-024 | Product owner | G3 | **Decided** (plan feedback 1 item 7) |
| DEC-F007-08 | Time limits and retries: 8,000 ms attempt, 30,000 ms call, 840,000 ms move, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms, copy poll 2,000 ms (R-10) | Architect | G3 | **Decided** (plan feedback 1 item 7) |
| DEC-F007-09 | No change notifications used; mock copies delta only (R-11) | Architect | G3 | **Decided** (plan feedback 1 item 7) |
| DEC-F007-10 | Label mapping is F-008's `sensitivityLabelMapping`; folder layout is a new versioned setting | Architect; compliance owner signs the mapping (OI-03) | G3; mapping before G7 | Proposed |
| DEC-F007-11 | [Confirm] vendor facts (research R-02) checked against Microsoft's documentation; each stays marked until then | Architect (a person confirms) | Before the first sandbox run | Open |
| DEC-F007-12 | Documents mock on its own loopback port 3444 with the shared certificate script; no key committed | Tech lead | G3 | **Decided** (plan feedback 1 item 7) |
| DEC-F007-13 | Q7: SYS-004 has no request limit; limiter and unit test here; headroom F-036 | Product owner | 2026-12-03 (G2) | **Decided** |
| DEC-F007-14 | Q4: approved classes `general`, `sensitive`, `restricted`; content takes its folder's level | Compliance owner | 2026-12-03 (G2) | **Decided** |
| DEC-F007-15 | Q3: no queue or copy in the connector; IT-122 end to end in F-018 and F-024 (OI-04) | Product owner | 2026-12-03 (G2) | **Decided** |
| OI-F007-RB | Recycle-bin behaviour of a user's `deleteItem` in a cross-scope move (does the old item go to the site recycle bin; who may restore it): the contract states an expectation only; confirmed in sandbox mode by a person, as part of DEC-F007-11. The hub never empties the recycle bin (ADR-003) | Architect (a person runs the sandbox check) | Before the first sandbox run | Open |
| DEC-F007-18 | Audit for documents in simulated mode: the documents mock records an audit event in the SYS-010 mock's per-run store (F-008's `AuditLabelsState`, same run through the shared run manager) for every read (`FileAccessed`), download (`FileDownloaded`), store (`FileModified`), move step (`copyItem`, `deleteItem`, `moveItem`: `FileModified`) and label change (the SYS-010 mock's assign on a document: `FileModified`), through one recorder `mocks/sys-010-audit-labels/audit-recorder.ts` (an additive change to F-008's mock). Shape: F-008's `AuditLogRecord` and its rows' `permittedViewers`. F-008's shape has no request-id field (`auditData` refuses other properties, **Observed**), so the event `id` is `DOC-{client-request-id}-{nn}` (≤ 64 characters) and CON-12's audit read returns it in `AuditRecord.id`; no change to F-008's contract. Mirrors SharePoint feeding the Microsoft 365 audit log; CON-05 keeps no access log. **Reviewer note**: real operations such as FileMoved, FileDeleted, FileUploaded and SensitivityLabelApplied are not in F-008's operation list, so they map to `FileModified`; widening that list is F-008's (replanning item) | Product owner (mechanism); architect (shape) | G4 | **Decided** (tasks feedback 1/2 item 2) |
| DEC-F007-16 | `documentType` and `title` not written to SharePoint; reads return `documentType: null` (the hub record holds it) | Architect | G3 | **Decided** (plan feedback 1 item 7) |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Change request CR-F007-01 (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change and a public-interface change. **What changes**: (1) F-005's canonical Document gains optional `driveId` (ADR-002), and F-005's contract `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` gains `srih_driveid` on `srih_document` as version **1.2.0** (**Decision**, plan feedback 1 item 6: F-008 edits that file in place first and bumps it to 1.1.0; F-007 edits the same file in place after F-008 merges and bumps it to 1.2.0; tasks cite "CR-F007-01, F-005 contract 1.1.0 → 1.2.0"; made at implement, after F-008 merges); (2) a new public in-process interface, `DocumentStorePort` 1.0.0; (3) a new versioned setting schema (`document-folder-layout.schema.json`). **Why**: D3, FR-002, FR-037. **Breaking?**: no (additive). **Who approves**: the architect at G3.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/document-store/` | FR-001 to FR-017 | None; CF-17 requires a connector |
| `move-across-scopes.ts` with `_srih-move` | FR-006, G2 note 2 | Copy straight into the target (reachable too early; R-03) |
| `store-once.ts` | FR-010 | Plain retry (can store twice) |
| `folder-set-up.ts` with drift report | FR-008, FR-037 | A one-off script (cannot be re-run safely or report drift) |
| `previewAudience` | FR-036 | None smaller; one read |
| `mocks/document-store/` | FR-020 to FR-025 | F-002's generic operation route (cannot copy Graph addresses, SIM-M365-01) |
| `getDelta` in the mock | FR-020 ("report changes") | Subscriptions (more, for no caller) |
| BFF documents gateway | FR-003 (G2 note 3), FR-017 | Calling CON-05 from tests only (would not prove the parent read or the BFF hop) |
| Folder layout setting | FR-037, P16 | Hard-coded scopes (breaks P16) |
| `driveId` on Document | D3 | Encoding both ids in one field (R: ADR-002 option B) |
| Generator extension | FR-026 to FR-033 | Hand-written seed (forbidden, SYN-SEED-01) |

Not added: upload sessions, a Graph SDK, change-notification subscriptions, a label operation in CON-05, a caller delete, a cache. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | G2-approved `9c2cb59cfb5a`, changed to apply the G2 note and plan feedback 1 | `faeba7bbea25` |
| `specs/007-document-store-connector/clarifications-pending.md` | 2026-12-03 | `532ffe7bacfe` |
| `specs/007-document-store-connector/review/spec-feedback-1.md` | Spec feedback 1 | `4eed2a8383b2` |
| `specs/007-document-store-connector/review/spec-feedback-2.md` | Spec feedback 2 | `bb1d291506ba` |
| `specs/007-document-store-connector/review/impact.md` | After spec feedback 2 | `40fd6b563aab` |
| `specs/007-document-store-connector/reviews/spec-review.md` | Review pass 3 (current) | `3ba33c9a5a24` |
| `governance/approvals/007-document-store-connector/G2.yaml` | 2026-12-03 | `0120f0e3a905` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `docs/architecture/architecture.md` | before this change | `fabc6de718f4` |
| `docs/architecture/architecture.md` | after this change (F-007 section) | `097a63122605` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/semantics/system-of-record-matrix.yaml` | Unversioned | `5e4fb5a35f1d` |
| `governance/semantics/canonical-model-and-mapping.md` | 2.4.0 | `bfdf17b74b49` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/005-record-store-connector-and/spec.md` | F-005 | `92a4e3930a25` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` | F-005 | `b383c085d87e` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `sdd/F-008` `connectors/audit-labels/SPEC.md` (observed with `git show`, not merged) | commit `952834f3e680` | git blob `7e7d2c55ed69` |
| `sdd/F-008` `packages/security-domain/src/ports/audit-labels-port.ts` | commit `952834f3e680` | git blob `eae9cfdc45e4` |
| `data/synthetic/config/pack.json` | 2.2.0 | `0ddcd04f8c29` |
| `data/synthetic/seeds/sys-004.json` | Pack 2.2.0 | `26024d7f13d4` |
| `data/synthetic/seeds/sys-010.json` | Pack 2.2.0 | `836a27f8620e` |
| `mocks/ring-fence-probe/door-registry.ts` | F-043 | `d8fbaf46e1ec` |
| `.dependency-cruiser.cjs` | Unversioned | `0896476c1943` |
| `package.json` | Unversioned | `0af57728b126` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

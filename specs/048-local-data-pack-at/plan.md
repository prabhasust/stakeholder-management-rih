# Implementation Plan: Local Data Pack at Full Size and Name Screening

**Branch**: `sdd/F-048` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md), as refined by the checklist step and by plan feedback 1, hash `f53cef76efd6` (the G2-approved spec was `91ec749c8a5c`; the person re-approves the spec at this gate)

**Input**: Feature specification from `specs/048-local-data-pack-at/spec.md`; G2 approval notes in
`governance/approvals/048-local-data-pack-at/G2.yaml`.

## Summary

**Source:** F-048 FR-001 to FR-020, NFR-001, NFR-002. This feature grows the F-003 starter pack (3 people, 18 items)
into the SDS §9.1 Local pack:

- 10 organisations, 40 government people and 150 interactions;
- the §9.3 distributions;
- every §9.6 test plant at its exact count.

It replaces F-003's screening stub, which refuses to run, with name screening. The screening is proved
against a committed test list of invented office-holders. A person may instead supply a real list on their
own machine; the build never stores that list.

A reconciliation command reads every target from one table taken from the specification and fails beyond
the decided tolerances. Every pack records the kind of list it was screened against, and none reports
itself cleared for a client showcase.

**Technical approach (Proposal):** extend the F-003 TypeScript generator under `data/synthetic/`. Keep its
deterministic, canonical-JSON design (F-003 ADR-001) and the F-002 seed loader (F-003 ADR-002). Add no
package, service, loader or runtime.

Three changes to F-003 behaviour need approval at G3:

1. a successor pack contract, version 2.0.0 (ADR-F048-01, CR-F048-01);
2. seeds that hold only the items routed to each mock (ADR-F048-02);
3. the screening probes that make every test-list build exercise every rejection case (ADR-F048-04).

## Technical Context

| Item | Value |
|---|---|
| Language and runtime | Node.js 24.18.0 (`.nvmrc`), npm 11.16.0, TypeScript 5.9.3 strict, tsx 4.20.6 (**Observed**: `package.json`) |
| Test and quality tools | Vitest 4.0.15, ESLint 9.39.1, `@typescript-eslint/*` 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1 |
| New dependencies | None (research R9) |
| Primary dependencies | F-003 generator modules in `data/synthetic/`; F-002 `mocks/shared/seed-loader.ts` and `run-manager.ts`; F-001 root commands |
| Storage | Repository files only. A supplied list lives only in process memory |
| Target platform | A developer's machine, or the build pipeline (test list only). A supplied list may be used only on the data designer's own machine |
| Project type | Build-time data generator, committed generated assets, and a reconciliation command |
| Performance goal | NFR-001: the hub placeholders and the F-002 mock suite, with every seed loaded, start from one command within 300 seconds with no network access to Microsoft (**Source**: SDS §9.1 Local row; SIM-TEN-08; IT-101) |
| Constraints | Synthetic data only (NFR-002). No real person's name in any committed file. A supplied list is never written or printed. No pack can be marked cleared |
| Scale | 52 people (40 government, 12 Evoenergy), 150 interactions, 500 links, 20 commitments, 128 source items, 32 plant items, 24 seeds, 48 fault fixtures (research R5) |

**Commands** (run all five before a task is called done, AGENTS.md):

| Check | Command |
|---|---|
| Build | `npm run build` |
| Test | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security`. Run `gitleaks detect --config .gitleaks.toml` too where a person has installed it; no gitleaks version is pinned in the repository (**Observed**) |
| Residency, Graph scopes | `python3 governance/scripts/check_residency.py`; `python3 governance/scripts/check_graph_scopes.py` |
| Generate (test list) | `npm run generate` |
| Validate seeds | `npm run validate` |
| Reconcile (new) | `npm run reconcile` (see `contracts/generator-cli.md` §2) |
| Smoke start (new flag) | `npx tsx scripts/start-local.ts --smoke` |

## Constitution Check

One row per principle, mapped to its gate control in `governance/gate-catalogue.yaml` (2.7.0, `06b04dc70974`).
"No catalogue control" is stated where the catalogue has none, and the evidence is still named.

| Principle | Control(s) | Evidence | Status at plan |
|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01; GTE-SPEC-02 | §Requirement-to-design map; `test-strategy.md` | PASS for SPEC-01. SPEC-02 (task and test per requirement) is checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | §Project structure: one job per module; `quickstart.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution | No catalogue control | §Simplicity check; research R1, R9 | PASS on evidence; review-only |
| P4 Deliberate boundaries | GTE-ARCH-01; GTE-ARCH-02; GTE-INT-05 | §Integration decisions: no external system is called; seeds are files read by the F-002 loader; no direct call | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/` (7 files) written before any task | PASS, subject to E03 contract review |
| P6 Identity and security | GTE-SEC-01; GTE-SEC-02; GTE-SEC-03; GTE-SEC-04 | No browser code (SEC-01 not applicable). No Graph scope (SEC-02 not applicable). `threat-model.md` covers each trust boundary (SEC-03). No secret or credential is read or stored (SEC-04) | PASS |
| P7 One access rule | GTE-RF-01 | §Access design: no surface is added; every item keeps its scope and sensitivity; access plants feed later tests | NOT APPLICABLE for a surface (spec flag: no surface). The seed metadata rule is PASS |
| P8 Privacy and accountable AI | GTE-PRV-01; GTE-INT-06 | `privacy-assessment.md` (D12): own entry for screening against real names (§9, not in force in this build), F-003 update drafted (§10). No access, AI or report-security evidence is claimed from mocks | DECIDED (DEC-10, 2026-12-01). Not satisfied until G3 is approved; REG-003 and REG-004 applicability stays with the owner before a supplied list is first used |
| P9 Data in Australia | GTE-RES-01 | §Processing location; `ring-fencing-residency.md` (D14) | DECIDED: DEC-01 (WVR-002 covers F-048) and DEC-05 (an Australian machine only, review-only). Not satisfied until G3 is approved and OPEN-02 (waiver text on the base branch) is done |
| P10 Test first, synthetic data | GTE-DATA-01; GTE-TEST-01 | `test-strategy.md`: failing test before each change. Tests use the test list and invented stand-ins only. TEST-01 is not applicable: no connector changes | PASS at plan; test-first evidence at G5 |
| P11 Resilience and clear failure | No catalogue control | §Performance and reliability; every refusal writes nothing and names its reason | PASS on evidence; review-only |
| P12 Performance within budget | GTE-PERF-01 | NFR-001 smoke test (`nfr-verification-plan.md`) | PASS at plan; measured at G5 and G6 |
| P13 Accessibility | GTE-A11Y-01 | No user interface | NOT APPLICABLE |
| P14 Cost is a design input | GTE-COST-01 | `cost-model.md`: run cost zero with the reason | PASS |
| P15 Approved technology | GTE-ARCH-04 | No new package or tool; pins as above | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Organisation and Evoenergy names are data in `data/synthetic/`, never in code. The fictional test organisation is test data | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §F-048, updated in this step; `architecture/` ADRs | PASS on evidence; review-only (E02) |
| P18 Connector and mock for every backend | GTE-INT-01; GTE-INT-02; GTE-INT-03; GTE-INT-06 | No connector added and no mode changed. Seeds are data only and never ship (INT-02). No certification is claimed (INT-03) | PASS |
| P19 Nothing leaves alone | GTE-INT-04 | Nothing is sent anywhere. The supplied list stays on the person's machine | NOT APPLICABLE (no sending path) |
| P20 Authoritative records | GTE-ARCH-02 | No business record and no copy of Dataverse or SharePoint data; synthetic files only | PASS |
| Part B agentic harness | GTE-AGT-01; GTE-AGT-02 | This plan wrote only `specs/048-local-data-pack-at/**`, `docs/architecture/architecture.md` and `governance/packs/048-local-data-pack-at/G3-pack.md`. No task writes a human-owned file | PASS |

**Post-design re-check:** no principle is breached by the design. P8 and P9 now rest on recorded decisions (DEC-01,
DEC-05, DEC-10), and the one thing still to do is a person's: OPEN-02, the waiver text naming F-048 on the base
branch. None is marked satisfied before G3 is approved. No waiver is requested beyond the existing WVR-001 and
WVR-002; DEC-01 decided that WVR-002 already covers F-048.

## Cross-feature dependencies

**F-003 — Synthetic Data Pack and Seed Files** (depends on; `specs/003-synthetic-data-pack-and/`).

| Consumed from F-003 | How F-048 uses it |
|---|---|
| Generator `generate-pack.ts`, `canonical-json.ts`, `simulated-markings.ts`, `pack-review.ts`, `validate-safety.ts`, `validate-pack.ts` | Extended in place; entry point and npm scripts kept |
| Entities `SyntheticDataPack`, `PackItem`, `SyntheticPerson`, `OrganisationReference`, `AnswerKeyRecord`, `WritingAuditRecord`, `PackReviewRecord`, `RebasingRule` | Kept, with fields added only (`data-model.md`) |
| Pack contract `synthetic-pack.schema.json` | Superseded for packs 2.x by `contracts/local-pack.schema.json`, every field kept (ADR-F048-01) |
| Seed contract `mock-seed.schema.json` | **Reused unchanged.** Fault-fixture markers sit in the open `mockSeedForm`; write attempts use the existing `questionSet` |
| Seed build `derive-seeds.ts` and reconciliation `reconcile-seeds.ts` | Extended to route items by `seedTargets` and to exclude listed fault fixtures (ADR-F048-02) |
| `name-screening.ts` (stub that throws) | Replaced by working screening; same module name |
| SYS-009 question set (SYN-SEED-06) | Unchanged |

| Needed but not provided by F-003 | Gap and what this plan does |
|---|---|
| Name lists for SYN-PPL-01. F-003 delivered none: no name list exists in `data/synthetic/` (**Observed**). The spec's coverage row now says so | F-048 adds `data/synthetic/persons/name-lists.json` (FR-008, FR-012 need a candidate source). Accepted in **DEC-08**. Every background group holds at least 100 given names and 200 family names (DEC-12, TS-24) |
| Seed contract version field for pack 2.x | Not needed: `packVersion` pattern `^v?[0-9]+\.[0-9]+\.[0-9]+$` already accepts `2.0.0` |

**F-002 — Connector Framework and Mock Framework** (indirect, through F-003).

| Consumed | How |
|---|---|
| `loadMockSeed`, `MockRunManager.create` | The smoke test loads all 24 seeds through them. No second loader |
| Fixed personas `MOCK-READONLY-PERSONA`, `MOCK-TEST-PERSONA` | Access plants are visible to `MOCK-TEST-PERSONA` and hidden from `MOCK-READONLY-PERSONA`. No persona is added |

| Needed but not provided by F-002 | Gap and what this plan does |
|---|---|
| SYN-SEED-04 "a mock shall refuse a seed built from a different pack version". `loadMockSeed` does not compare `packVersion` (**Observed**); the spec's coverage row now says so | Not fixed in the loader (FR-007: reuse unchanged). F-048's reconciliation and the `--smoke` start refuse a seed whose `packVersion` differs from the pack. **DEC-06**, option A (2026-12-01); the loader change is carried to F-036 |
| `filterMockRecords` expects `scope: string[]` and `sensitivity: "synthetic"`, while F-003 seeds use `scope: string` and `sensitivity: general/sensitive/restricted` (**Observed**). It cannot apply `permittedViewers` | Does not block F-048; the access plants carry the metadata. Recorded for the IT-109 test at F-036 (**DEC-07**, informational) |

**Dependencies on work that is not built, and where each is carried:**

| Dependency | Where it shows in this feature | Carried to |
|---|---|---|
| The Pilot pack (A-04, confirmed at G2) | FR-001: the Local items are drawn from the world, seed and cast the Pilot pack will use. "The pilot set" of Evoenergy accounts is the §5.3 characters in research R5 (P-PL-04), since no Pilot pack exists | The feature that grows the Pilot pack keeps these items |
| `loadMockSeed` refusing a different `packVersion` (DEC-06) | SYN-SEED-04 | F-036 |
| The persona filter reading `permittedViewers` (DEC-07) | The IT-109 access test needs it; the plants only carry the metadata | F-036 |
| Real screening, clearance, OI-01 and A-03 | FR-014 to FR-017 | F-036 |
| IT-119 refusal of write attempts | The five plants only | F-029 |
| IT-101 for every mock; per-backend mock processes | NFR-001 is met for the F-002 framework runs (`nfr-verification-plan.md` NV-01 terms) | F-036, and the features that build a mock, such as F-037 |

**F-004 depends on this feature.** F-004 builds its directory records from the name lists this feature adds
(`data/synthetic/persons/name-lists.json`, DEC-08) and from the generated cast (`GOV-001..040`, `EVO-001..012`).
F-004's seed tasks therefore need F-048 merged first. The features that grow the Pilot pack keep the same lists.

**Shared modules this feature names for later features:** `data/synthetic/name-screening.ts`,
`data/synthetic/office-holder-list.ts`, `data/synthetic/seeded-random.ts`, `data/synthetic/test-plants.ts`,
`data/synthetic/reconcile-local-pack.ts` and the table `data/synthetic/reconciliation/local-required-values.json`.
The Pilot pack feature should extend these, adding a `pilot` table beside the `local` one, not build parallel ones.

## Project Structure

### Documentation (this feature)

```text
specs/048-local-data-pack-at/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── local-pack.schema.json          pack contract v2.0.0
│   ├── plants.schema.json              plants.json
│   ├── required-values.schema.json     the one table of targets
│   ├── reconciliation-result.schema.json
│   ├── office-holder-list-format.md    test list and supplied list
│   ├── name-screen-report.md           SDS §13.1 report layout
│   └── generator-cli.md                commands, arguments, exit and refusal codes
├── architecture/ ADR-F048-01..04, CR-F048-01
├── threat-model.md  test-strategy.md  nfr-verification-plan.md  cost-model.md
├── privacy-assessment.md  ring-fencing-residency.md  connector-seed-specifications.md
```

### Source code (repository root). New files are marked `+`; changed files are marked `~`

```text
data/synthetic/
├── ~ generate-pack.ts            orchestrates the build; writes only after every check passes
├── + seeded-random.ts            deterministic random stream (R9)
├── ~ name-screening.ts           normalise, exact, partial forms 1-4, collision (data-model §2)
├── + office-holder-list.ts       reads the list; pipeline, checkout and output guards (R10)
├── + local-cast.ts               40 government people + 12 Evoenergy accounts, screened, look-alikes
├── + local-interactions.ts       150 interactions, links, commitments and source items from the plan
├── + test-plants.ts              places the §9.6 plants and builds plants.json
├── + screening-record.ts         pack screening record and name-screen-report.md text
├── ~ derive-seeds.ts             routes by seedTargets; adds 2 fault fixtures per seed
├── ~ reconcile-seeds.ts          compares routed items; excludes listed fixtures
├── + reconcile-local-pack.ts     reads the table; checks volumes, shares, shapes, plants (FR-005, FR-006)
├── + check-structure.ts          refuses undeclared properties against the contracts (R9)
├── ~ types.ts                    fields of data-model.md
├── config/  ~ pack.json  + local-generation-plan.json  + seed-routing.json
├── organisations/ ~ organisations.json   (10 §4.2 organisations + ORG-ACT + ORG-EVO)
├── persons/ + cast-plan.json  + name-lists.json   (cast.json retired; people are generated)
├── plants/  + canary-phrases.json  + injection-traps.json  + write-attempts.json
├── content/ + phrase-banks.json  (procedural text for items, SYN-SAF-03, SYN-SAF-04)
├── reconciliation/ + local-required-values.json
├── generated/ ~ pack.json  + plants.json  + name-screen-report.md  ~ canonical-hashes.json
├── seeds/ ~ sys-*.json (24)       answer-key/ ~ answer-key.json  ~ writing-audit.json
scripts/ ~ start-local.ts          adds --smoke (NFR-001)
package.json ~                      adds "reconcile" script only
tests/
├── fixtures/name-screening/ + test-office-holder-list.csv  + short-forms.json  + honorifics.json
│                            + screening-probes.json  + README.md
├── unit/        name-screening, office-holder-list, seeded-random, local-cast, test-plants, screening-record
├── contract/    local-pack, plants, required-values, reconciliation-result, seed routing
├── integration/ local-pack-build, reconciliation, supplied-list, local-smoke-start
└── security/    supplied-list-leak, test-list-is-invented
```

**Structure decision:** extend F-003 in place. Every new module has one job and a plain name. Content files written by the
build-time coding agent (`name-lists.json`, `phrase-banks.json`, `canary-phrases.json`,
`injection-traps.json`, `write-attempts.json`, the test list and the probes) are static, committed, and
recorded in the writing audit, every item as pending review. DEC-01 is decided (WVR-002 covers F-048); they are
written only after OPEN-02, the waiver text naming F-048 on the base branch, is done.

## Name screening

The rules are in `data-model.md` §2. How the build makes every case happen:

1. For each person in `cast-plan.json` order, the candidate stream is: the probes for that person, if any, then
   draws from `seeded-random.ts` over `name-lists.json`, seeded by the fixed seed and person ID (R8).
2. Each candidate is screened against every list entry, whatever its organisation (D-Q5). With the test list, the probes
   force rejections:
   - at least one exact match;
   - each partial form 1 to 4;
   - a replacement that matches the list again (collision);
   - a duplicate full name (collision);
   - a look-alike pair regenerated together.
   Of these, at least one rejection is for a government person and one is for an Evoenergy account (FR-014, SC-004).
3. Every rejected candidate is followed by the next candidate. That pair is recorded as a RejectionEntry
   (`data-model.md` §1.9). The test list's entries are fixed, so two builds give identical rejections (FR-004).
4. The SYN-PPL-05 look-alikes are planned in `cast-plan.json`:
   - two government people in different organisations share a `lookAlikeGroup`;
   - one person has a `shortName`.
   A rejection of either look-alike regenerates both (G2 note). The short form is screened as well as the full name (FR-013).
5. After 25 rejected candidates for one person, the build stops with `person-could-not-be-named <personId>`
   and writes nothing (FR-012). The pool is large enough that a real list should not cause this: every
   background group in `name-lists.json` holds at least 100 given names and 200 family names, a counted test
   (TS-24, DEC-12).
6. A supplied list goes through the same steps, held only in memory. The report and pack get counts only, with
   **one total of rejections and no count for each reason or form**, plus the list date and identifier
   (FR-015, FR-018, FR-019, DEC-17). If the list date is older than the age the data designer sets, the build prints
   a warning with a date and an age, never a name (FR-019, DEC-14).

## Shape thresholds (G2 note)

Set in research R6 and approved in DEC-04 (2026-12-01). They enter the table with `status: "approved-at-g3"`:

- E is 8 of the 12 Evoenergy accounts; the top quarter (2 of 8) hold at least 45% of interactions; at least 2
  engagers hold at most 2% each;
- the year-end rate is at most 20% of the average, as SDS §7.2 says;
- the two stakeholder rules stay as R6 has them. They are a coarse check at Local size; the tight figures are checked
  at the Pilot pack.

If the approver sets other values the reconciliation code does not change (FR-005).

## Requirement-to-design map

| FR / NFR | Design element | Verification (`test-strategy.md`, `nfr-verification-plan.md`) |
|---|---|---|
| FR-001 | `local-cast.ts`, `local-interactions.ts`, `organisations.json` (`isStakeholderOrganisation`), generation plan | TS-01 volumes in range; Evoenergy count reported |
| FR-002 | `test-plants.ts`, `plants.json`, seed routing R5, R6, R8, R9 | TS-02 exact plant counts and placement; access plant in each of CON-01..12 |
| FR-003 | Generation plan counts (R5); shape rules (R6); 8 engagers of 12 accounts | TS-03 each share within 5 points and floor of one; shapes pass (top quarter of 8 engagers hold at least 45%; at least 2 hold at most 2%; year-end rate at most 20% of the average) |
| FR-004 | `seeded-random.ts`, probes, canonical JSON, LF line ends, no locale-dependent call, report without time stamps | TS-04 two builds byte-identical, including the reports, under a different `TZ` and `LANG` |
| FR-005 | `reconciliation/local-required-values.json` + `required-values.schema.json` | TS-05 every row names section, row and version; code reads no other target (static check); TS-22 the table's hash and figures match the SDS text |
| FR-006 | `reconcile-local-pack.ts`, `reconciliation-result.schema.json` | TS-06 pass on the pack; fail naming the value for each mutated row; fixtures left out; TS-21 references resolve |
| FR-007 | `derive-seeds.ts`, `reconcile-seeds.ts` (routing), pack `packVersion` 2.0.0 | TS-07 each seed names the pack version; routed counts match |
| FR-008 | `local-cast.ts` screens every person, both kinds | TS-08 every accepted name passed; no unscreened path |
| FR-009 | `name-screening.ts` exact; organisation ignored | TS-09 exact match rejected across organisations; no-organisation entry counted |
| FR-010 | `name-screening.ts` forms 1 to 4; `short-forms.json`; `honorifics.json` | TS-10 each form rejected; near misses outside the four forms accepted |
| FR-011 | Collision kinds 1 and 2; look-alikes excluded | TS-11 both collision kinds recorded as collision |
| FR-012 | Rescreening of replacements; 25-candidate limit; minimum name pool per background group | TS-12 replacement rescreened; exhausted person gives no pack and names the person ID; TS-24 pool counts |
| FR-013 | `cast-plan.json` look-alikes; pair regeneration | TS-13 look-alikes present after screening; pair regenerated together |
| FR-014 | Test list fixture with marker and fictional organisation; probes; the committed pack and every automated build of it use the test list (DEC-13) | TS-14 the list is invented-only and covers every case; the committed pack's `listKind` is `test list` |
| FR-015 | `office-holder-list.ts` guards (symbolic links resolved first); in-memory only; error hygiene; automated tests use an invented stand-in made at run time (DEC-13) | TS-15 stand-in list leaves nothing in outputs, console, temporary folder or working tree; TS-20 pipeline, in-checkout and symbolic-link refusals |
| FR-016 | `screening-record.ts`; schema constants | TS-16 kind recorded; mark present for the test list; not cleared |
| FR-017 | Schema `const false`; no CLI option | TS-17 no argument or variable can clear; schema refuses `true` |
| FR-018 | `name-screen-report.md` contract; `counts.rejectedTotal` | TS-18 report fields; names only with the test list; counts only, and one total of rejections, with a supplied list |
| FR-019 | `suppliedList.listDate`, `listIdentifier`; `--max-list-age-days` warning | TS-19 two different stand-in lists give different identifiers; no name in the record; TS-23 an old list gives a warning with a date and an age |
| FR-020 | Refusal codes in `generator-cli.md` | TS-20 each refusal: exit 1, code, no content, no pack, no fallback |
| NFR-001 | `start-local.ts --smoke` | NV-01 within 300 s; no non-loopback connection; smoke passes |
| NFR-002 | Safety scan extended to plants, report and fixtures; test-list check | NV-02 synthetic-only scan; test list has no real organisation |

## Architecture views

Context and container view for this feature (text views and sequences, including failure paths, are in
`docs/architecture/architecture.md` §F-048):

```mermaid
flowchart LR
  subgraph Machine["Developer machine or build pipeline"]
    CFG["Generation inputs\nconfig, cast plan, name lists,\nphrase banks, plant content"]
    TL["Test list + probes\ntests/fixtures/name-screening"]
    GEN["Pack generator\ndata/synthetic"]
    SCR["Name screening"]
    OUT["Generated pack\npack.json, plants.json,\nname-screen-report.md"]
    SEEDS["24 mock seeds"]
    TBL["Table of required values"]
    REC["Reconciliation"]
    MOCK["F-002 mock suite\nloopback, isolated runs"]
  end
  subgraph Own["Data designer's own machine only"]
    SL["Supplied list file\noutside any checkout"]
    SOUT["Supplied-list outputs\noutside any checkout"]
  end
  CFG --> GEN
  TL --> SCR
  SL -. in memory only .-> SCR
  GEN <--> SCR
  GEN --> OUT --> REC
  GEN --> SEEDS --> REC
  TBL --> REC
  SEEDS --> MOCK
  GEN -. supplied list .-> SOUT
```

**Trust boundaries:**

1. Repository to generator: committed inputs.
2. Person's machine to generator: a supplied list. This boundary carries real names, which stay in memory.
3. Generator to repository: committed outputs, test list only.
4. Repository to F-002 mock: seeds, loaded on loopback.

## Integration decisions

The feature exchanges no call with any backend; it builds files that the F-002 mock suite loads.

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Pack → seed for each data-holding mock | SYS-001 to SYS-010, SYS-013 to SYS-026 | CON-01 to CON-12, CON-15 to CON-26 | Test fixture file loaded by the F-002 shared mock suite; no runtime call | No runtime call, so no matrix question applies. A future runtime read of the same data would answer "yes" to "Sensitive or higher, or ring-fenced", so it would be BFF + connector. The seed contract is versioned under IA-14 | Yes, the F-002 shared mock framework serves every seed in an isolated run. No per-backend mock process exists yet (**Observed**: `mocks/` holds only `shared/` and `fixtures/`) | None | F-003 `mock-seed.schema.json` (unchanged) | `docs/architecture/architecture.md` §F-048 sequences 1 and 4 |
| Security monitoring, privileged access | SYS-011, SYS-012 | CON-13, CON-14 | Not seeded (SYN-SEED-01) | - | Out of scope | None | - | - |

`connector-seed-specifications.md` gives the per-connector seed content (D11 seed view). No connector is added, certified or switched mode.

### Direct calls (NFR-INT-06)

None. The feature adds no web-app code and no call to any service.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Pack generator and reconciliation (test list) | Repository tooling (F-003) | Synthetic: public, general, general-personal, opinion, sensitive, restricted | Developer machine or the build pipeline runner | Same as F-003: synthetic data only, as accepted at F-003 G3. No hub data |
| Generator with a supplied list | Repository tooling | Supplied list, treated as personal information of real people (D-Q8), in memory only | The data designer's own machine | **DEC-05** (option A, 2026-12-01): an Australian machine only, a review-only control |
| Supplied-list outputs | Files outside any checkout | Synthetic, plus list date and identifier | Same machine | As DEC-05 |
| Generated pack, plants, report, seeds | `data/synthetic/` in the repository | Synthetic | Repository host (F-001) | Same as F-001 and F-003 |
| F-002 mock suite (smoke start) | `mocks/shared` | Synthetic | Loopback on the same machine | As the machine |
| Build-time writer of new static content | Coding agent under WVR-002 (Manifest decision 4) | Public world facts, real organisation names, invented content; no client data, no real person | Outside Australia (WVR-002) | No. Waived by WVR-002, which **DEC-01** (2026-12-01) decided covers F-048; the waiver text is amended on the base branch (OPEN-02). Every item is in the audit trail as pending review, and no client sees the content until the conditions of Manifest decisions 4 and 5 are recorded at F-036 |

## Access design

No user surface is added (spec governance flag). Every Local item carries:

- `scope`: `network` or `retail-facing`;
- `sensitivity`: `general`, `sensitive` or `restricted`;
- `permittedViewers`.

The seed build copies these unchanged into every seed record (SYN-SEED-02).

Access plants are visible to `MOCK-TEST-PERSONA` and hidden from `MOCK-READONLY-PERSONA`. They exist for the IT-109
early-warning test at F-036. Mock results are early warning, never proof (P18, GTE-INT-06). Canaries sit
only in `restricted` or `retail-facing` items, for the ring-fencing tests of later features.

## Threat model summary

Full model: `threat-model.md` (STRIDE per element, LINDDUN for the supplied-list flow). The top threats:

| ID | Threat | Control | Test |
|---|---|---|---|
| TM-F048-01 | A supplied-list name or rejected candidate is written or printed | List held in memory; counts-only report; error hygiene; outputs outside any checkout | TS-15: scan outputs, console, temporary folder and working-tree diff |
| TM-F048-02 | A supplied list is committed or used in the pipeline | Path-in-checkout refusal on the real path (symbolic links resolved first); pipeline variable refusal; `.gitignore` is not relied on | TS-20 refusals, including a link from outside into a checkout |
| TM-F048-08 | The report or identifier lets someone confirm guesses about a short list | One total of rejections, never a count for each reason or form (DEC-17); identifier is a file hash | TS-18, TS-19 |
| TM-F048-03 | A pack claims clearance it does not have | Schema constant `false`; no option | TS-17 |
| TM-F048-04 | A real person's name is committed in the test list | Fictional organisation; marker; invented-only review | TS-14, NV-02 |
| TM-F048-05 | The reconciliation passes on a drifted pack | Independent table; mutation tests | TS-06, SC-002 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-001: start within 300 s, smoke passes, no network to Microsoft | 24 small JSON seeds loaded in-process; loopback only | NV-01 times `start-local.ts --smoke`; a network guard fails the test on any non-loopback connection |
| FR-004: identical rebuilds | No clock, host or random source outside `seeded-random.ts`; LF line ends; no locale-dependent call. Identical for one Node version on any machine | TS-04, with a different `TZ` and `LANG` on the second build |

| Dependency down or input bad | What still works | What the person is told |
|---|---|---|
| Supplied list missing, unreadable, empty or malformed | Nothing is written; earlier outputs stay | Reason code (and line number), never content; no fallback (FR-020) |
| Supplied list given in the pipeline or inside a checkout | Nothing is written | `supplied-list-in-pipeline` / `supplied-list-inside-checkout` |
| No acceptable name for a person | Nothing is written | `person-could-not-be-named <personId>` |
| A seed's pack version differs from the pack | Reconciliation fails; the smoke start refuses to load that seed | The seed name and both versions |
| F-002 mock suite fails to start | Pack and seeds are still valid | Smoke result `failure` with the failing seed or contract |

## Cost, run and support impact

- **Cost model (D13):** build cost is engineering effort on this feature, unpriced because no rate is set in the repository. Run cost is **zero**: no service, licence, Azure resource or AI runtime is added. Generation and reconciliation run in seconds on the existing F-001 pipeline runners (`cost-model.md`). New licence types: none.
- **Proposed class:** build effort, "build" (finance confirms). Run: none.
- **Cost owner:** product owner.
- **Support:** the test lead owns the table of required values; the synthetic-data maintainer owns the generator and test list. No monitoring is needed: nothing runs outside a build.
- **Rollback:** revert the merge commit. That restores the F-003 1.0.0 pack, its seeds and the throwing screening stub. No external state, tenant, data migration or shared host is affected. A supplied-list build leaves nothing in the repository to roll back.

## Decisions and waivers

| ID | Summary | Status |
|---|---|---|
| ADR-F048-01 | Successor pack contract v2.0.0 in this feature; F-003 schema kept for 1.x | Proposed |
| ADR-F048-02 | Seeds hold only the items routed to each mock, plus 2 fault fixtures | Proposed |
| ADR-F048-03 | Reconciliation table independent of the generation plan | Proposed |
| ADR-F048-04 | Screening probes make every test-list build exercise every rejection case | Proposed |
| CR-F048-01 | Change request for the schema change (AGENTS.md rule) | Raised, for G3 |
| WVR-001 | Single approver (product owner also holds security lead and compliance owner) | In force to 2027-03-31 |
| WVR-002 | Build-time AI writer | In force to 2027-03-31; covers F-048 (DEC-01, 2026-12-01); text amendment on the base branch is OPEN-02 |

### Decisions put to G3 (options as the plan first asked them)

The outcomes are in the next table. This table keeps the options so the approver can see what was asked.

| ID | Decision needed | Options and recommendation | Owner | Decided by |
|---|---|---|---|---|
| DEC-01 | Does WVR-002 cover the new static content F-048 writes? Its text names "the synthetic data pack (feature F-003)"; Manifest decision 4 says "the invented synthetic content" for this build. The content is the name lists, phrase banks, canaries, traps, write attempts, test list and probes. NFR-AI-11 and NFR-AI-12 confirmations go with it (spec flag) | A: yes, it is the same pack, extended (recommended). B: amend WVR-002 first. C: a person writes the content by hand | Product owner (holds the security lead and compliance owner roles under WVR-001) | G3 |
| DEC-02 | Accept the successor pack contract (ADR-F048-01, CR-F048-01) | Accept (recommended) or reject | Architect | G3 |
| DEC-03 | Accept seed routing (ADR-F048-02). Microsoft mocks without Local content then hold only their plants and fixtures | Accept (recommended) or keep every item in every seed and drop SYN-CHK-17 from scope | Architect, test lead | G3 |
| DEC-04 | Approve generation counts (P-PL-03, P-PL-04: 500 links, 20 commitments, 12 Evoenergy accounts) and shape thresholds (P-PL-08) | Approve, or set other values in the table | Test lead, product owner | G3 |
| DEC-05 | Where a supplied-list build may run | A: an Australian machine only, review-only control (recommended). B: any machine of the data designer | Compliance owner | G3 |
| DEC-06 | SYN-SEED-04 refusal is missing from the F-002 loader | A: F-048 refuses in reconciliation and smoke start, and the loader change is carried to F-036 (recommended). B: change the loader in F-048 (conflicts with FR-007 "reuse unchanged") | Tech lead | G3 |
| DEC-07 | F-002 persona filter cannot read seed `permittedViewers` | Carry to F-036 for IT-109 (informational) | Tech lead | F-036 G3 |
| DEC-08 | Name lists were not delivered by F-003, although the spec's coverage row says so | F-048 adds them (recommended); the spec row is corrected at the checklist stage through `checklists/spec-changes.md` | Product owner | G3 |
| DEC-09 | A supplied-list build must also write its outputs outside any checkout (`output-inside-checkout`). This rule is not written in the spec; it is derived from FR-014 and A-03 | Accept (recommended) or drop | Product owner | G3 |
| DEC-10 | D12: does F-003's assessment need updating, and does screening against real names need its own entry (spec flag, REG-003, REG-004) | `privacy-assessment.md` drafts both; the decision is the owner's | Compliance owner | G3 |
| DEC-11 | Glossary terms of proposal P-01 | Term owners approve or reject; the glossary is human-owned | Glossary term owners | G3 |
| DEC-12 | Proposals that had no decision row: P-PL-01 (the 10 counted organisations are the lines of SDS §4.2; `ORG-ACT` and `ORG-EVO` are not counted); P-PL-02 (person IDs `GOV-001..040`, `EVO-001..012`); P-PL-05 (honorific list and the letter-folding table, data-model §2 rule 1); P-PL-06 (at most 25 candidates per person); P-PL-07 (list limits of 5 MiB, 20,000 entries, 512 characters, refused as `supplied-list-unreadable`) | Approve all (recommended), or set other values | Test lead, product owner | G3 |
| OI-01 | Inference of rejected candidates by comparing builds (D-Q9) | Not built and not satisfied | Product owner | F-036 G2 |
| DEC-13 | CHK001: does a stand-in list made by an automated test count as a "supplied list"? | A: amend FR-014 and FR-015 so the pipeline rule applies to real lists (recommended). B: keep FR-014 and drop the automated supplied-list tests. C: marker line for stand-in lists | Product owner | G3 |
| DEC-14 | A-02 and CHK008: who decides "current or recent"; CHK029: what happens to an old list | A-02 as written, with a warning for an old list (recommended). Or a second confirmer at F-036. Or refuse an old list | Product owner, data designer | G3 |
| DEC-15 | CHK013 and CHK014: the engager rule and the number of engagers E | A: E = 7, four most active hold 45%. B: E = 8 of 12, top quarter hold at least 45%, at least 2 hold at most 2% (recommended). C: keep "about half" with E open | Test lead, product owner | G3 |
| DEC-16 | CHK015: shape thresholds looser than the SDS | A: tighten all to the SDS ratios. B: keep and record Local as coarse. C: tighten the year-end rule only (recommended) | Test lead, product owner | G3 |
| DEC-17 | What a supplied-list report may show about rejections (review of TM-F048-08 and LT-F048-02) | Per-form counts, or one total | Security lead (the product owner under WVR-001) | G3 |

**Decisions recorded** (decisions by the product owner on 2026-12-01, `review/plan-feedback-1.md`; the product owner also
holds the tech lead, test lead, architect, security lead and compliance owner roles under WVR-001). A decision here is
recorded; the gate itself is approved by a person at G3.

| ID | Outcome | Owner | Date | Where it is applied |
|---|---|---|---|---|
| DEC-01 | **Yes.** WVR-002 covers the invented static content F-048 writes, because F-048 builds the Local size of the same pack F-003 started. The waiver text is amended on the base branch to name F-048 (a person makes that change; this checkout still holds the F-003-only text). Same controls: every item in the audit trail as pending review, and no client sees the content until the conditions of Manifest decisions 4 and 5 are recorded at F-036 | Product owner | 2026-12-01 | Spec governance flags (AI row), D-G3-6; Processing location; `ring-fencing-residency.md` RF-F048-02 |
| DEC-02 | Accepted: successor pack contract 2.0.0 (ADR-F048-01, CR-F048-01) | Architect | 2026-12-01 | ADR-F048-01 |
| DEC-03 | Accepted: seed routing (ADR-F048-02) | Architect, test lead | 2026-12-01 | ADR-F048-02 |
| DEC-04 | **Approved with these values:** 500 links, 20 commitments, 12 Evoenergy accounts, the plant spreads of research R5; E = 8 of the 12 accounts; the top quarter of engagers hold at least 45% of interactions; at least 2 engagers hold at most 2%; the two stakeholder rules stay as R6 has them, as a coarse check at Local size with the tight figures at the Pilot pack; the year-end rate is at most 20% of the average (SDS §7.2). Shape rows move from `proposed-for-g3` to `approved-at-g3` | Test lead, product owner | 2026-12-01 | research R5, R6; data-model §1.3, §1.10; spec FR-003; TS-03 |
| DEC-05 | **Option A:** a supplied-list build runs on an Australian machine only; a review-only control | Compliance owner | 2026-12-01 | Processing location; threat model TM-F048-09; `ring-fencing-residency.md` |
| DEC-06 | **Option A:** F-048 refuses a different pack version in reconciliation and the smoke start; the loader change is carried to F-036 | Tech lead | 2026-12-01 | Cross-feature dependencies; TS-07 |
| DEC-07 | Carried to F-036 (IT-109); informational | Tech lead | 2026-12-01 | Cross-feature dependencies |
| DEC-08 | Accepted: F-048 adds the name lists (`name-lists.json`) | Product owner | 2026-12-01 | Cross-feature dependencies; data-model §2 rule 8 |
| DEC-09 | Accepted: `output-inside-checkout` refusal for a supplied-list build | Product owner | 2026-12-01 | `generator-cli.md` §1 |
| DEC-10 | Decided: screening against real names gets its own entry in the privacy assessment (`privacy-assessment.md` §9). **Not in force in this build**, because no real list is used (Manifest decision 5); it applies when a supplied list is first used. The F-003 assessment is updated as drafted (§10). REG-003 and REG-004 applicability stays with the owner before a supplied list is first used | Compliance owner | 2026-12-01 | `privacy-assessment.md` §8 to §10 |
| DEC-11 | Accepted: the glossary terms of P-01 (Local data pack, office-holder list, test list, name screening, engager, Evoenergy account, reconciliation). The glossary is human-owned, so the change is an open item for a person to make before G5 | Product owner (term owners) | 2026-12-01 | Open item OPEN-01 below; `checklists/open-items.md` |
| DEC-12 | Accepted: P-PL-01, -02, -05, -06 and -07, with the CHK022 rule that **every background group in `name-lists.json` holds at least 100 given names and 200 family names**, as a counted test (TS-24). The limit stays at 25 candidates | Test lead, product owner | 2026-12-01 | data-model §2 rules 7 and 8; test-strategy TS-24 |
| DEC-13 | **Option A.** FR-014 now says the committed pack and every automated build of the committed pack screen against the test list. FR-015 now says the pipeline rule applies to real lists and an invented stand-in list made at test run time is allowed in automated tests. TS-15, TS-18 to TS-20 and TS-23 stay | Product owner | 2026-12-01 | Spec D-G3-1, FR-014, FR-015; research R10; test-strategy |
| DEC-14 | **A-02 confirmed as written; CHK029 option B.** The build prints a warning when the list date is older than an age the data designer sets; it prints a date and an age, never a name. Default age, see DEC-18 | Product owner | 2026-12-01 | Spec D-G3-2, FR-019, A-02; research R11a; `generator-cli.md`; TS-23 |
| DEC-15 | **Option B** (CHK013 and CHK014): E is 8 of the 12 Evoenergy accounts | Test lead, product owner | 2026-12-01 | Spec FR-003, D-G3-3; see DEC-04 |
| DEC-16 | **Option C** (CHK015): the year-end rate is at most 20% of the average; the stakeholder rules stay | Test lead, product owner | 2026-12-01 | Spec FR-003, D-G3-4; see DEC-04 |
| DEC-17 | **One total of rejections** in a supplied-list report and record, never a count for each reason or form | Security lead (product owner) | 2026-12-01 | Spec FR-018, D-G3-5; `local-pack.schema.json`; `name-screen-report.md`; TM-F048-08; TS-18 |
| DEC-18 | **Decided at G3:** the default age for the list-age warning is 365 days when the data designer gives none (was Proposal P-PL-09). Recorded as decided at T078 | Data designer, product owner | G3 | research R11a; `generator-cli.md` §1; TS-23 |

**Still open for the approver** (not covered by feedback 1; none is marked satisfied):

| ID | Item | Proposal and owner | Decided by |
|---|---|---|---|
| A-PL-01 | Year-end windows use `calendarAnchorT` (2026-12-01); SDS §16 D16 is still open | Accept as an assumption. Product owner | G3 |
| A-PL-02 | The pipelines are GitHub Actions or Azure Pipelines (`CI`, `GITHUB_ACTIONS`, `TF_BUILD`) | Accept. Tech lead | G3 |
| OPEN-01 | Add the DEC-11 terms to `governance/harness/glossary.yaml` (human-owned; an agent does not write it) | A person makes the change | Before G5 |
| OPEN-02 | Amend `governance/decisions/WVR-002-build-time-ai-writer.md` on the base branch to name F-048 (DEC-01); no content is written until it is there | A person makes the change | Before the first static-content task |
| OI-01 | Inference of rejected candidates by comparing builds | Open until F-036 (D-Q9); the one-total report (DEC-17) reduces it but does not close it. Product owner | F-036 G2 |

**G2 approval notes, and where each is met:**

| Note | Where it is met |
|---|---|
| Cite SDS §8.4 for the twelve Microsoft mocks | `data-model.md` §1.6; the table row `PL-ACCESS-EACH-MS` uses source section `8.4` |
| Propose shape-row pass thresholds for G3 | research R6, DEC-04 |
| State the fault-fixture total | 48 (`data-model.md` §1.6) |
| A replacement that matches the list counts as a collision | `data-model.md` §2 rule 4 |
| A rejected look-alike is regenerated as a pair | `data-model.md` §2 rule 6; §Name screening step 4 |
| Q14 option A confirmed | Assumption A-04 is applied: the Local items are drawn from the same world, seed and cast as the future Pilot pack (`local-cast.ts` seeds by person ID) |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `local-pack.schema.json` v2 | FR-001 to FR-019 fields | Hide fields in open objects. Rejected (R2) |
| `seedTargets` routing | FR-002 (SYN-CHK-17, per-mock plants), FR-007 | Every item in every seed. Rejected (R3) |
| `seeded-random.ts` | FR-004 | `Math.random`: not seedable |
| `office-holder-list.ts` with CSV reader | FR-014, FR-015, FR-019, FR-020 | JSON lists. Rejected: a person compiles a real list in a spreadsheet; one format serves both lists |
| Screening probes | FR-014, SC-004 | Chance hits. Rejected (R8) |
| Separate generation plan and table | FR-005, FR-006, Story 2 | One file. Rejected (R4) |
| `check-structure.ts` | Contracts refuse undeclared properties (self-check) | Ajv: a new dependency |
| `--smoke` flag on `start-local.ts` | NFR-001 "from one command" | A test-only harness: it would not prove the one command |
| `plants.json` beside the pack | FR-002 "listed" | Lists inside `pack.json`. Rejected: test-only listings stay apart from data, like the answer key |
| `output-inside-checkout` refusal | FR-014, A-03 (DEC-09) | None. Without it, a supplied-list pack could overwrite the committed test-list pack |

Nothing without a requirement remains.

## Complexity Tracking

No constitution exception is planned. The three F-003 behaviour changes (contract, routing, screening) are
handled by ADRs and CR-F048-01 for G3, not by a waiver.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 (G2-approved was `91ec749c8a5c`) | `f53cef76efd6` |
| `specs/048-local-data-pack-at/review/plan-feedback-1.md` | Plan feedback 1 | `e65be5154cf5` |
| `specs/048-local-data-pack-at/reviews/plan-review.md` | Pass 1 | `72496b6e6c33` |
| `specs/048-local-data-pack-at/clarifications-pending.md` | G2 | `f2867ac07679` |
| `specs/048-local-data-pack-at/review/impact.md` | Spec feedback 1 | `253d24344691` |
| `governance/approvals/048-local-data-pack-at/G2.yaml` | G2 | `0e874ca2e409` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `docs/architecture/architecture.md` | Before this step | `967b5bfe5500` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | Unversioned | `54fc883f1800` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 2026-12-01 | `8becd454d0de` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 | `ac05ea7b8117` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 | `c730af6cf84c` |
| `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` | F-003 | `36674717e980` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 | `db5734ae0c5a` |
| `data/synthetic/generate-pack.ts` | F-003 | `45e011b2b4d5` |
| `data/synthetic/derive-seeds.ts` | F-003 | `3bf3122ee717` |
| `data/synthetic/reconcile-seeds.ts` | F-003 | `5f630a795baf` |
| `data/synthetic/name-screening.ts` | F-003 | `eac4220550a8` |
| `mocks/shared/seed-loader.ts` | F-002 | `f1f72c52fdb0` |
| `mocks/shared/persona.ts` | F-002 | `9531d56b9316` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `package.json` | F-003 | `ba49df9f2c24` |

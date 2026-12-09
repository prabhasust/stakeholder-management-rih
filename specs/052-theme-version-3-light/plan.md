# Implementation Plan: Theme version 3, light slate theme on every screen

**Branch**: `sdd/F-052` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (G2 approved 8 Dec 2026, `fef2170da7a6`)

**Input**: `spec.md`; `design/design-system.md` §0 (owner, 8 Dec 2026); F-050 ADR-F050-01 to ADR-F050-05;
`governance/baseline/design-reference.md`; `prompts/plan-context.md`. Depends on: **F-051**.

**Setup note**: `.specify/scripts/bash/setup-plan.sh` was not run (running scripts needs approval in this session). Its only
effect, copying the plan template, is replaced by writing this file. The agent-context update step is skipped: `AGENTS.md` and
`CLAUDE.md` are human-owned. The before-plan hook (`speckit.govgates.check`, G2) ran: **GATE CHECK PASSED** (Observed).

## Summary

**Source**: FR-001 to FR-027, NFR-001, NFR-002, SC-001 to SC-011.

After F-052 every screen shows the owner's theme version 3 inside the **same** layout: five slate text roles (18 / 13 / 12 /
11 / 20 px, weights 400 and 500), no serif, a pale `#F1F6FB` sidebar with the `#E3ECF7` current item and a warm bar, navy
primary buttons with white labels, the `#F2F6FC` canvas. The approach:

1. **Tokens** (ADR-F052-01, CR-F052-01): change base and semantic values (`data-model.md` §1); re-point the primary button to
   brand primary and titles to a new heading role; add five colour roles (heading, bar, progress track, two band inks) and the
   16 px phone input size; one `resolveColour` gives the bar the profile's accent by default. Contrast-set colours stay.
2. **Type and line boxes**: shared CSS maps every text to the FR-003 table; each size is paired with a pixel line box taken from
   the base commit, so no row moves (FR-004, FR-011).
3. **Profiles** stop setting text size (ADR-F052-02).
4. **Proof**: contrast report with a 7:1 contrast-set floor and a `notChecked` list; a standing version 2 value check; V3 look
   checks on every route; a one-off layout comparison against `0f299759`; screenshots of every screen in 3 sets × 2 widths
   beside the version 3 target (`design/target.html`, drawn in this stage, FR-016).

33 planned tasks in two phases, with the coordinator's review of the first themed screens between them (FR-024). No new
dependency, door, service or licence. No speed test (FR-023).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, Vite `7.3.8` with built-in CSS; no UI, icon, chart or font package (ADR-F050-04, F-051) |
| Backend | unchanged; no door added (spec "Integration touchpoints") |
| Primary dependencies | **None new.** Reused: `packages/design-tokens` (base, semantic, component tiers, contrast report), `apply-tokens.ts`, `scripts/check-token-use.ts`, `scripts/list-routes.ts`, F-051 shell, theme components and screenshot harness, `tests/e2e/design-screens.ts`, `design-theme-checks.spec.ts` |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1`, `@axe-core/playwright` `4.14.1`, Testing Library React `16.3.3`, jsdom `31.0.1`, tsx `4.20.6`, ajv `8.17.1` |
| Storage | none |
| Testing | `test-strategy.md` (TS-01 to TS-19) |
| Target platform | developer workstation and CI, loopback only, simulated mode |
| Project type | web front end: tokens, CSS, shell, tests |
| Performance goals | budgets unchanged; **no speed run** (FR-023, WVR-PERF-01); bundle size check runs in `npm test` |
| Constraints | layout unchanged (0 px, FR-011); tokens only (FR-014); WCAG 2.1 AA; synthetic cast only; no font file |
| Scale and scope | about 70 type declarations in shared and feature CSS; 6 semantic and 6 component tokens added; about 70 screen-list entries once complete (FR-013, "Screens") |

No `NEEDS CLARIFICATION` remains: research R-01 to R-17 settle every unknown.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` (`npm test -- --maxWorkers=3` for full-suite evidence on a loaded machine) |
| Lint (includes the token-use check, fail mode) | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts`; `gitleaks detect --source . --config .gitleaks.toml --no-banner` (run by a person) |
| Contracts | `npm test -- tests/contract/theme-v3-contracts.test.ts` |
| Contrast report | `npm run tokens:contrast` and `npm run tokens:contrast -- --profile tests/fixtures/environment-profiles/second-brand.json` |
| Pack | `npm run generate`, `npm run validate` (unchanged pack) |
| Start everything | `npm run start:local` |
| Browser suites | `npm run test:e2e`; `npm run test:e2e:second-brand` |
| Layout capture (evidence) | `F052_LAYOUT=before|after npx playwright test --config tests/e2e/playwright.config.ts f052-layout-capture.spec.ts`; `npx tsx scripts/compare-layout.ts specs/052-theme-version-3-light/evidence/layout` |
| Screenshots (evidence) | `THEME_V3_SHOTS=phase1|after npx playwright test --config tests/e2e/playwright.config.ts theme-v3-screenshots.spec.ts` |
| Route list | `npx tsx scripts/list-routes.ts` |

## Constitution Check (by principle)

Constitution **1.5.0**, controls from `governance/gates/gate-catalogue.yaml` 2.7.0. "Open" means a named decision closes it;
it is not marked passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a plan section and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Value changes in named files; one resolver function; small scripts named for their job (`compare-layout.ts`, `check-evidence-names.ts`); "How to read this change" in every PR | "Project structure" |
| P3 Simplest; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: the token package and tiers, apply step, contrast report, token-use check, route list, F-051 shell and components, screenshot harness, V3 checks built on F-051's check spec. **First definitions**: the five colour roles, `font.size.input.touch`, `resolveColour`, `--line-box-*`, `--size-current-bar`. **Others' artifacts change only by CR**: CR-F052-01 (F-010 contract files), CR-F052-02 (F-010, F-050, F-051 UI contracts) | "Simplicity check"; "Cross-feature dependencies" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | No new call; the web app still calls only the backend | "Integration decisions" |
| P5 Contracts before implementation | GTE-ARCH-03 | Pass (plan) | CR-F052-01 states the exact schema patch; `contracts/theme-v3-ui.md` the UI contract; TS-01 (compile and cases) is the first contract task | `architecture/CR-F052-01-…`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass | No identity, secret or permission change; profile values stay hex-only (T-08) | `threat-model.md` T-52-01, T-52-02 |
| P7 One access rule on every surface | GTE-RF-01 | Not applicable, with reason | No surface shows anything new (FR-012); access suites run unchanged (TS-14). D14 not required: no governance flag is Yes for a new surface | spec governance flags |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-INT-06 | Not applicable, with reason | No data about a person, no AI behaviour (flags No). D12 not required. Screenshots show the invented cast only | `threat-model.md` LINDDUN |
| P9 Data stays in Australia | GTE-RES-01 | Pass | No new region, service, font or image fetch | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | A failing test before each build task; every check runs on the system started by `npm run start:local`; synthetic cast only | `test-strategy.md`; task list |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Not applicable, with reason | No new failure path; each screen keeps its error states (FR-012) | — |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-052 may measure | No speed run by the owner's decision (FR-023, WVR-PERF-01); bundle size check runs | `nfr-verification-plan.md`; TS-16 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | AA on every route; contrast floors; forced colours | TS-04, TS-11 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero, with reasons; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package, tool, font or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Brand and heading colours are profile settings; the second-brand run proves it; the owner's reference is never copied | TS-12; T-52-10 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §16 (new): context, containers, flows, two text sequences with failure paths | architecture §16 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Not applicable, with reason | No connector or mock touched | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Not applicable, with reason | Nothing is sent | spec governance flags |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | No record kept; evidence is synthetic test material | `data-model.md` §6 |
| P21 A screen is built when it is seen | none in catalogue (review at plan and E06/G5) | Pass (plan) | Every screen, viewport, theme and state is listed ("Screens"); phase-1 pictures compared by the coordinator (FR-024); every screen's 6 pictures beside the target (FR-020); differences fixed or recorded | "Screens"; TS-15; `contracts/theme-v3-ui.md` §7 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used),
**GTE-AGT-02** (no human-owned file edited; agent-context update skipped).

**Post-design re-check**: no breach, no waiver needed. Open and not passed: OI-F052-01 (baseline change note, G7), OI-F052-03
(screens added at the rebase, G5), OI-F052-04 (error text on `surface.alt`, G3) (`checklists/open-items.md`). OI-F052-02 (Q6) is
closed: the default was accepted in plan feedback 1.

## Cross-feature dependencies

Depends on **F-051** (merged `16097cfb`). Also consumes merged F-050, F-010, F-013, F-014, F-016 (`9a1d42d8`) and F-028. Their
plans, contracts and code were read in this session where named below.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| F-051 Theme across every screen | shell (sidebar, rail, bottom bar, More panel), `Page`, `Card`, `SectionTitle`, `KpiStrip`, `StatusBar`, `DetailPanel` and the other theme components; `design-screens.ts`; `design-theme-checks.spec.ts`; screenshot harness; second-brand profile; `families-ui.md` | `families-ui.md` §2, §4.1, §7 describe version 2: **CR-F052-02**. The version 2 target is replaced as the acceptance picture by `design/target.html` here (FR-016) |
| F-050 Design system | token tiers (ADR-F050-01), contrast report, token-use check, primitives, style guide (ADR-F050-05), trust facts (ADR-F050-02, unchanged) | token values, roles and the report: **CR-F052-01**; `design-system-ui.md` UI-70 wording: **CR-F052-02** |
| F-010 Web app shell | contract files `design-tokens.schema.json`, `environment-profile.schema.json`, `contrast-report.schema.json`, `shell-ui.md`; profile loader | schemas: **CR-F052-01**; `shell-ui.md` current item and bottom bar: **CR-F052-02** |
| F-013 Record framework | `RecordHeader`, `RecordList`, record page title row | none: restyled through tokens and shared CSS |
| F-014 Register | register screens, forms, dialogs | none: restyled through tokens; `register.css` reads re-mapped size tokens only |
| F-016 Interactions | interaction screens and the timeline (`shared/timeline/`) | none: restyled through tokens and shared CSS |
| F-028 Ask pane | the pane and an answer | none |
| F-006 Access | unchanged | none |

**Needed from others and not provided**: nothing. **New shared modules for later features**: `resolveColour` in
`packages/design-tokens/tokens.ts`; `--line-box-*`, `--margin-*`, `--size-status-count` and `--size-current-bar` in
`apps/web/src/shared/theme/layout.css`;
`scripts/compare-layout.ts` (reusable layout comparison); `scripts/check-evidence-names.ts` (cast check for screenshots);
`specs/052-theme-version-3-light/design/target.html` (the acceptance picture for later features, FR-016).

## Project Structure

### Documentation (this feature)

```text
specs/052-theme-version-3-light/
├── plan.md, research.md, data-model.md, quickstart.md
├── design/target.html (version 3 target, FR-016)
├── contracts/theme-v3-ui.md
├── architecture/  ADR-F052-01, ADR-F052-02, CR-F052-01, CR-F052-02
├── threat-model.md (D04), nfr-verification-plan.md (D05), test-strategy.md (D07), connector-impact.md (D11), cost-model.md (D13)
├── checklists/  requirements.md, open-items.md, spec-changes.md
└── evidence/ (implement): layout/, phase1/, after/
```

D12 (privacy) and D14 (ring-fencing and residency) are not produced: every governance flag that triggers them is No (spec
"Governance flags"); the reason is in the Constitution Check rows P7 and P8.

### Source code (changed or added)

```text
packages/design-tokens/      base.ts, semantic-names.ts, tokens.ts (resolveColour), component-tokens.ts, token-pairs.ts, contrast.ts,
                             version-2-values.test.ts (new), tests beside them
specs/010-web-app-shell/contracts/  design-tokens.schema.json, environment-profile.schema.json, contrast-report.schema.json (CR-F052-01)
specs/010…/shell-ui.md, specs/050…/design-system-ui.md, specs/051…/families-ui.md (CR-F052-02, text only)
apps/web/src/shared/theme/   apply-tokens.ts, base.css (strong/b/th, h1 to h4, margins), layout.css (line boxes, margins, current bar)
apps/web/src/shared/shell/   shell.css (current item, bar, focus-ring override removed, bottom bar, More panel); bottom bar Home item aria-current
apps/web/src/shared/theme-components/, records/, components/, timeline/   CSS type mapping (FR-003)
apps/web/src/features/*/*.css   only where a v2 size token is read for a role FR-003 maps differently
scripts/                     check-token-use.ts (weights, families), compare-layout.ts (new), check-evidence-names.ts (new)
tests/contract/theme-v3-contracts.test.ts (new); tests/unit/* (design-screen-list.test.ts; theme-v3-sizes.test.ts, new);
  tests/e2e/design-screens.ts, design-screen-states.ts, design-theme-checks.spec.ts, design-brand-switch.spec.ts,
  theme-v3-sizes-and-tints.spec.ts (new), f052-layout-capture.spec.ts (new, gated), theme-v3-screenshots.spec.ts (new, gated);
  fixtures/environment-profiles/second-brand.json
design/design-system.md      sections 1, 3, 4, 5, 6, 8, 9, 10, 12, 13 to version 3 (FR-016)
docs/architecture/architecture.md §16; docs/runbook-f052.md
```

**Structure decision**: the existing monorepo layout. No new top-level folder.

## Phase plan and task estimate

Each pair is test first: the test task fails before its build task. `tasks.md` is written at G4 from this list.

| # | Phase | Planned task | Test | FRs |
|---|---|---|---|---|
| 1 | 1 | Screen list: failing completeness test naming every FR-013 state of "Screens" | TS-10 | FR-013 |
| 2 | 1 | Screen list: the missing entries in `design-screens.ts` and `design-screen-states.ts`; `list-routes.ts`. Tests only: no product code | TS-10 | FR-013 |
| 3 | 1 | Layout capture spec (gated), with each element's text, and `before.json` on the unchanged product code over the **complete** list: before any style change | TS-06 | FR-004, FR-011, FR-012, FR-021 |
| 4 | 1 | Text-relative sizes: failing tests (units, margins, the status column, heading roles) | TS-18 | FR-003, FR-004, FR-011 |
| 5 | 1 | **Pin sizes that follow the text** (R-16): `--margin-*`, `--size-status-count`; every `h2` to `h4` gets a role and its line box | TS-18 | as above |
| 6 | 1 | Secondary text off the tints: failing tests, a selected card among them | TS-19 | FR-008 |
| 7 | 1 | **Re-colour every place of research R-17** (selected card lines, header rows, "Simulated data" pill, selected timeline entry) | TS-19 | FR-003, FR-008 |
| 8 | 1 | Contracts: failing compile and case tests | TS-01 | FR-007, FR-018, FR-027 |
| 9 | 1 | Contracts: apply CR-F052-01 A, B, C | TS-01 | as above |
| 10 | 1 | Tokens: failing tests for values, version 2 check, resolver, profile refusal | TS-02, TS-03, TS-05 | FR-001 to FR-003, FR-007, FR-010, FR-015, FR-027 |
| 11 | 1 | Tokens: base and semantic values, new roles, re-points, `resolveColour`, apply step, `SAFE_VALUE` | TS-02, TS-03, TS-05 | as above |
| 12 | 1 | Contrast report: failing tests (pairs, error text, 7:1, `notChecked`, second brand, plant) | TS-04 | FR-008, FR-009, FR-015, FR-018 |
| 13 | 1 | Contrast report: pairs (the secondary-on-tint pairs are removed **here, after task 7**), thresholds, `notChecked`; second-brand profile completed (data model §4) | TS-04 | as above |
| 14 | 1 | Shell: failing tests (sidebar, rail, current item, bar, **sidebar focus-ring colour**, product mark, More panel, bottom bar Home current) | TS-07 | FR-005, FR-007, FR-012, FR-015 |
| 15 | 1 | Shell: CSS, `--size-current-bar`, **remove the sidebar focus-ring override** (`shell.css` lines 48 to 51) and the sign-in mark's letter colour, bottom bar `aria-current`; CR-F052-02 patch | TS-07 | as above, FR-011 |
| 16 | 1 | Text roles: failing tests on Home, list and panel, person page, a form (1440 and 390), the collapsed menu | TS-09 | FR-001 to FR-004, FR-026 |
| 17 | 1 | Text roles: shared CSS sizes, weights (the seven `bold` literals of R-04 included), line boxes; `strong`, `b`, `th`; **the five label-size users move to `component.type.meta.size`**; the three untokened sizes (phone `h1`, phone record name, 8 px menu button); phone record initials; phone inputs, the command palette's included | TS-09 | as above |
| 18 | 1 | Phase-1 screenshots (shell, Home, list with panel, person page; 1440 × 900 and 390 × 844, light), all checks; then **stop for the coordinator's comparison with the target** (`evidence/phase1/review.md`, dated) | TS-15 (phase 1) | FR-024 |
| 19 | 2 | V3 look checks: failing tests with plants (V3-A at 1440 and 390; V3-F; V3-G); F-051's checks kept | TS-08 | FR-002, FR-005, FR-006, FR-008, FR-021, FR-022, FR-026 |
| 20 | 2 | V3 look checks built; fix shell pages and sign-in states they find | TS-08 | as above, FR-013 |
| 21 | 2 | Fix register lists, organisation screens, forms and dialogs they find | TS-08 | FR-013, FR-014 |
| 22 | 2 | Fix interactions, Ask pane, style guide and proving pages they find | TS-08 | FR-013, FR-014 |
| 23 | 2 | Token-use check: failing tests for weight and family literals | TS-13 | FR-014 |
| 24 | 2 | Token-use check extended; any literal left is removed | TS-13 | FR-014 |
| 25 | 2 | Accessibility on every route | TS-11 | FR-019, NFR-001 |
| 26 | 2 | Brand switch, with the placeholder rule of TS-12 | TS-12 | FR-015 |
| 27 | 2 | Merged suites: mechanical look-assertion updates (CR-F052-01 D), listed; no new skip | TS-14 | FR-017, FR-023 |
| 28 | 2 | `design/design-system.md` to version 3 | TS-17 | FR-016 |
| 29 | 2 | Layout `after.json` and comparison; fix any line box, size, text or order difference | TS-06 | FR-004, FR-011, FR-012, FR-021 |
| 30 | 2 | Screenshots of every screen (6 each), side-by-side page, cast check | TS-15 | FR-020, FR-025 |
| 31 | 2 | Full suites, bundle size, no-font check, the five checks | TS-14, TS-16 | FR-023, NFR-002 |
| 32 | 2 | Architecture as built (§16) and `docs/runbook-f052.md` | — | P17 |
| 33 | 2 | Implementation notes and the G5 evidence list (states FR-023 and WVR-PERF-01) | — | A6, FR-023 |

**Phase 1 = tasks 1 to 18**, ending with the coordinator's review (FR-024; Q4: no wait for the owner). **Phase 2 = tasks 19 to
33**; it starts after that review. A phase-2 change to a phase-1 value is noted in `implementation-notes.md`.

## Screens (FR-013; P21)

Every screen is captured in **light, dark and contrast at 1440 × 900 and 390 × 844** (FR-020); the layout comparison also uses
**1024 × 768** (rail). The More panel exists only under 768 px, so it has the phone pictures only. The phase-1 rows (P1) are
also captured in light first for the coordinator (FR-024). The route list for TS-08, TS-10 and TS-11 is `design-screens.ts`,
which must hold every state below.

"Add" marks a state the list does not have on the base; tasks 1 and 2 add it, before `before.json`. A state the running app
cannot be asked for is forced with `page.route` in `design-screen-states.ts`, as F-051 does (held reply: loading; empty page:
empty; aborted reply: error; 403 on save: refused). A loading entry is marked so no spec waits for it to finish; the foot state
scrolls after the "Simulated data" check. Entries keep F-051's row numbers; the completeness test names the new states. A new
entry also runs in every other spec that reads the list; a failure there on the base is recorded in `implementation-notes.md`
and fixed with that screen, never skipped.

| # | Screen | States on the base | Add | Target panel |
|---|---|---|---|---|
| 1 | Sign-in | first visit, not signed in, cancelled, sign-in down, identity unavailable, not allowed, session timed out, slow notice, throttled, time limit, bad data, access refused | — | §0 values |
| 2 | Home (P1) | loaded | — | 1, 2 |
| 3 | Cannot find; cannot open | shown | — | §0 values |
| 4 | Not ready yet × 11 (accountability, administration, briefings, capture inbox, dashboards, data quality, issues, my commitments, positions, priority map, risks) | shown | — | §0 values |
| 5 | Hub unavailable; privacy notice | shown | — | §0 values |
| 6 | More panel; user menu; command palette; phone bottom bar (P1, in every 390 picture) | open | — | 2, 4 |
| 7 | Stakeholder list (P1) | table view, card view | detail panel open (table); card selected with the panel open (cards); loading; empty; no match; error | 3, 4, 4b |
| 8 | Organisation list | table view, card view | — | 3, 4 |
| 9 | Person page (P1) | summary, details, roles seen | — | 5, 6 |
| 10 | Organisation page | loaded | — | 5, 6 |
| 11 | New person form; new organisation form | empty | error (each) | 4 (inputs) |
| 12 | Archive, confirm, move-organisation, duplicate-warning, owner-picker dialogs | open | — | §0 values |
| 13 | Interactions home | loaded | engager view | 3 |
| 14 | Log interaction form | empty | error; refused; foot | 4 (inputs) |
| 15 | Interaction page; edit form; remove confirmation | interaction page | edit form; edit form error; remove confirmation | 5 |
| 16 | Removed interactions | loaded | empty list | 3 |
| 17 | Source panel | — | loaded; error | §0 values |
| 18 | Interaction not found | — | shown | §0 values |
| 19 | History on the person page; on the organisation page | — | person: loaded, empty, error, no match; organisation: loaded | 5 |
| 20 | Ask pane | open; with an answer | — | §0 values |
| 21 | Style guide; framework proving pages (list, record, organisation page) | shown | — | 3, 5 |
| 22 | Any screen on the base at the rebase before G5 | as its feature lists | at the rebase | nearest |

## Requirement-to-design map

| FR / NFR / SC | Plan section or component | Verification |
|---|---|---|
| FR-001, FR-002 | Type tokens; `font.family.display` interface stack (R-04) | TS-02, TS-08, TS-09 |
| FR-003 | `contracts/theme-v3-ui.md` §2; heading role (DEC-F052-01) | TS-09 |
| FR-004 | `--line-box-*` (R-05); pinned margins and column (R-16) | TS-06, TS-18 |
| FR-005 | Shell (`theme-v3-ui.md` §3); `color.sidebar.current.bar`; `--size-current-bar` | TS-07, TS-08 |
| FR-006 | Primary button re-point (`data-model.md` §2) | TS-08 |
| FR-007 | `data-model.md` §1; version 2 value check (R-14) | TS-02, TS-03 |
| FR-008 | FR-008 rule in §2 of the UI contract; places on a tint (R-17); pair list; V3-F | TS-04, TS-08, TS-19 |
| FR-009 | Adjusted values in §1; "Decisions" (FR-009 list kept here) | TS-04 |
| FR-010 | Dark values; contrast unchanged; derived bar (R-03) | TS-02, TS-04, TS-05 |
| FR-011, FR-012 | "Screens"; layout comparison (R-06) | TS-06, TS-14 |
| FR-013 | "Screens"; `design-screens.ts` | TS-10 |
| FR-014 | Tokens only; token-use check (R-09) | TS-13 |
| FR-015 | Brand roles; `resolveColour`; second-brand profile | TS-05, TS-12 |
| FR-016 | `design/target.html`; `design-system.md` (R-13) | G3 pack; TS-17 |
| FR-017 | CR-F052-01 D | TS-14 |
| FR-018 | Pair list, 7:1, `notChecked` (R-07) | TS-04 |
| FR-019 | Accessibility | TS-11 |
| FR-020 | Screenshots and side-by-side (R-11) | TS-15 |
| FR-021 | V3 checks (R-10); layout comparison (R-06) | TS-06, TS-08 |
| FR-022 | V3-E | TS-08 |
| FR-023 | No speed run; no skip (R-12) | TS-14, TS-16 |
| FR-024 | Task 18 and the phase-1 review | TS-15 |
| FR-025 | Cast check | TS-15 |
| FR-026 | `font.size.input.touch`; V3-G | TS-08, TS-09 |
| FR-027 | ADR-F052-02, CR-F052-01 B | TS-01, TS-05 |
| NFR-001 | Accessibility and colour-never-alone | TS-07, TS-11 |
| NFR-002 | Synthetic, offline | all suites |
| SC-001 | V3-A, V3-D, no-font check | TS-08, TS-16 |
| SC-002 | Layout comparison | TS-06 |
| SC-003 | Contrast report; version 2 check | TS-03, TS-04 |
| SC-004 | Screenshots; coordinator review | TS-15 |
| SC-005 | Owner opens the app at G5 | G5 record |
| SC-006 | Merged suites | TS-14 |
| SC-007 | Accessibility | TS-11 |
| SC-008 | Token-use check | TS-13 |
| SC-009 | Brand switch | TS-12 |
| SC-010 | No speed run, no skip | TS-14 |
| SC-011 | Phone inputs on every route (V3-G); profile refusal | TS-01, TS-08 |

## Architecture views

`docs/architecture/architecture.md` §16 (new for G3): context and containers (deltas), data flows and two text sequences with
failure paths. Summary:

```text
Build: token package (values, roles, resolveColour) --> token document 2.2.0, contrast report 1.2.0 (fails the build on any pair)
Browser start: profile (loader validates; font.size.body refused) --> apply-tokens (resolveColour) --> CSS custom properties
Every screen: shell + shared components read the properties; no screen value of its own
```

No component, trust boundary or data flow is added. The theme flow (F-050 §13, F-051 §14) changes in its values and in one
resolver.

## Integration decisions

None. No integration touchpoint, connector, mock or sandbox step (`connector-impact.md`).

### Direct calls (NFR-INT-06)

None.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Web app (tokens applied, CSS) | React and Vite (radar); F-011 hosting | general (configuration) | F-011 region | Yes (as F-011) |
| Token package, contrast report, layout and screenshot evidence | developer workstation and CI | general; synthetic | n/a | not hub data |

## Access design

Unchanged. No role gains or loses a right; every door decides as before (F-006). No screen shows anything new (FR-012). Masked
fields keep "Hidden" with a lock.

## Threat model summary

Eleven STRIDE and three LINDDUN threats, each with a control and a test (`threat-model.md`). The top three: T-52-02 a profile
still setting text size (refused by schema and apply step, TS-01, TS-05); T-52-03 the report and the screen resolving the bar
differently (one resolver, TS-05); T-52-04 the quieter "Simulated data" pill missed (V3-E on every route, TS-08).

## Performance and reliability

No new request, chunk or code path; CSS values and six tokens. No dedicated speed run or load test (FR-023; owner 8 Dec 2026;
WVR-PERF-01). Existing tests in `npm test` and `npm run test:e2e` run unskipped, including the store-call budgets, the
planted-delay tests, the no-font-file check and the bundle size check. Each screen keeps its own failure states.

## Cost, run and support impact

- **Cost model (D13)**: zero build and run spend, three-year total zero, with reasons (`cost-model.md`). Cost owner: product owner.
- **Proposed class**: engineering effort as build (finance confirms).
- **Support**: none new. `design-system.md` version 3 and the target guide later features.
- **Rollback**: revert the F-052 merge. Token contract 2.1.0, profile `tokenOverrides` (with `font.size.body`), contrast report
  1.1.0, the three UI contract texts and version 2 values return. No data migration; no pack change.

## Decisions and waivers

| Id | Summary | Status |
|---|---|---|
| ADR-F052-01 | Version 3 as token values; five new roles; derived bar default; pixel line boxes | Proposed (G3) |
| ADR-F052-02 | A profile no longer sets a text size | Proposed (G3) |
| CR-F052-01 | Token contract 2.2.0, profile `tokenOverrides`, contrast report 1.2.0, and the FR-017 test changes | Proposed (G3) |
| CR-F052-02 | UI contracts: current-item marking and the theme description (F-010, F-050, F-051) | Proposed (G3) |
| DEC-F052-01 | Titles, numbers, headers, labels, tab and secondary button labels read `color.text.heading`; chip, tile and sidebar-current ink keep their own tokens (G2 carried point 3) | Proposed |
| DEC-F052-02 | Bar: own token, derived from a profile's accent (impact item 2) | Proposed |
| DEC-F052-03 | Progress track and band inks are new roles with today's contrast values (G2 carried point 1) | Proposed |
| DEC-F052-04 | Version 2 check (a) covers only values that differ (G2 carried point 2) | Proposed |
| DEC-F052-05 | Line boxes as pixel measures from the base | Proposed |
| DEC-F052-06 | `font.family.display` holds the interface stack | Proposed |
| DEC-F052-07 | Weights 600 and 700 drawn nowhere; `font.weight.strong` kept in the contract | Proposed |
| DEC-F052-08 | Layout `before` captured on this branch, over the complete screen list, before any style change | Proposed |
| DEC-F052-09 | The second-brand profile keeps its own dark sidebar and sets its own focus ring, product mark colour, bar and text values (data model §4). Its sidebar becomes a deeper shade, because on today's no brand primary passes | Decided in plan feedback 1 (test fixture); the shade is the plan's |
| DEC-F052-10 | Sizes that follow the text size are pinned to base pixel values; every `h2` to `h4` has a role (R-16) | Proposed |
| FR-009 list | `#DF9271`→`#B7785D`, `#64B46E`→`#53955B`, `#FAB14D`→`#B07D36`, `#9BA6B6`→`#7F8895`; any value the report later fails is added here | From the spec |
| OI-F052-01 | FS §9.2 departures (12 px, `#596779`, canvas `#F2F6FC`); change note is the baseline owner's | Open, G7 |
| OI-F052-02 | Q6: dark-set primary button `#A9BCEB` with `#101A33` label | Closed: accepted by the coordinator under DLG-001, plan feedback 1, 8 Dec 2026 |
| OI-F052-03 | Screens merged before G5 are added at the rebase | Open, coordinator, G5 |
| OI-F052-04 | Error text on `surface.alt` (about 4.41:1) is listed as not drawn, not as a checked pair. **Reviewer note**: plan feedback 1 asks for the pair; adding it would fail the build, no screen draws it, and FR-007 keeps the risk colour | Open, coordinator, G3 |
| WVR-001 | Single approver (in force to 2027-03-31) | In force |
| WVR-PERF-01 | Speed tests at the end-to-end pass | In force; applied (FR-023) |

ADR-F050-01 to ADR-F050-05 are followed: tiers and component refs (01; one reference in every set, so the bar gets its own
token), trust facts from the backend (02; unchanged), families as framework components with no package (04; no package
added), style guide not in live mode (05; restyled only). ADR-F050-03 (preview card) is unaffected.

## Simplicity check

| Addition | Needed by | Simpler option considered |
|---|---|---|
| `color.text.heading` | FR-007, FR-015 | brand primary for titles: the brand would colour every title |
| `color.sidebar.current.bar` and `resolveColour` | FR-005, FR-010, FR-015 | point at the accent: contrast set fails |
| `color.progress.track`, `color.band.ink`, `color.band.ink.risk` | FR-007 | re-use table header and onPrimary: values differ |
| `font.size.input.touch` | FR-026 | a literal 16 px: against FR-014 |
| `--line-box-*`, `--size-current-bar` | FR-004, FR-011 | unitless factors: drift and still per element |
| `--margin-*`, `--size-status-count` | FR-004, FR-011 | leave the browser's `em` margins: spacing would shrink |
| `compare-layout.ts`, gated capture spec | FR-021 | a standing test: the spec forbids it |
| `check-evidence-names.ts` | FR-025 | manual reading: not repeatable |
| `version-2-values.test.ts` | FR-007 | none: the spec asks for it |

Nothing is added without a requirement.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved 8 Dec 2026 | `fef2170da7a6` |
| `governance/approvals/052-theme-version-3-light/G2.yaml` | 8 Dec 2026 | `75caa9c9c598` |
| `specs/052-theme-version-3-light/reviews/spec-review.md`; `review/impact.md` | pass 2; after plan feedback 1 | `369e3be37a73`; `fef67979ab6c` |
| `specs/052-theme-version-3-light/reviews/plan-review.md`; `review/plan-feedback-1.md` | pass 1; 8 Dec 2026 | `bf7d1648fd72`; `e33a54aea684` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `design/design-system.md` | version 3 section 0 | `55dee2c4789c` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | 7 Dec 2026 | `a67fcde47a33` |
| `specs/050-design-system-and-modern/architecture/ADR-F050-01` to `-05` | F-050 | `0d3518be7f87`, `fbc0fd5de29e`, `f3d18b96fcb2`, `edc262154216`, `89121332ad4b` |
| `specs/051-design-system-families-for/plan.md`; `architecture/CR-F051-01`, `ADR-F051-02`; `design/target.html` | F-051 | `e9fecf067cea`, `be0333c5b111`, `9bfa3dd859bb`, `cc6ae39ba3ba` |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json`; `environment-profile.schema.json` | published | `f9c1c30dfa2a`; `900d8af6fdef` |
| `packages/design-tokens/tokens.ts`, `base.ts`, `token-pairs.ts` | base `0f299759` | `8d58e3603e19`, `7831b6abf10e`, `aec616d78409` |
| `apps/web/src/shared/shell/shell.css`; `apps/web/src/shared/theme/layout.css` | base `0f299759` | `2607d916e996`; `b4d72914e60e` |
| `prompts/plan-context.md`; `prompts/author-self-check.md`; `prompts/apply-feedback.md` | unversioned | `11be95e967fb`; `1bc0523273b1`; `9f8c6b47dc2b` |

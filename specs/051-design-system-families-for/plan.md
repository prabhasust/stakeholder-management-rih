# Implementation Plan: Theme across every screen

**Branch**: `sdd/F-051` | **Date**: 2026-12-07 (revised after plan feedback 1) | **Spec**: [spec.md](./spec.md) (revised after plan feedback 1; G2 to be re-approved by the coordinator)

**Input**: Feature specification `specs/051-design-system-families-for/spec.md`; the design target `design/target.html` (the acceptance picture); `review/plan-feedback-1.md`. The G2 record of 7 Dec 2026 is stale for the changed spec; its conditions 1 to 4 are carried: 1 is superseded by `review/moved-out.md` (a wider move), 2 by the target match of FR-044 and `contracts/families-ui.md` §7, 3 in R-11, and 4 in R-17.

**Setup note**: `.specify/scripts/bash/setup-plan.sh` could not run in this session (no permission to run the script). Its only effect, copying the plan template, was done by hand. The agent-context update step is skipped, because `AGENTS.md` and `CLAUDE.md` are human-owned. A command that needs approval (running ajv or `shasum` outside the read tools) was not run; where a check is `not run` this plan says so.

## Summary

**Source**: F-051 FR-016, FR-021, FR-024 to FR-027, FR-029 to FR-058, NFR-001 to NFR-003, SC-006 to SC-008, SC-010 to SC-020. Built on F-050's approved plan and ADR-F050-01 to ADR-F050-05.

After F-051 merges, every screen has the theme of `design/target.html`. The plan, in two phases:

1. **Phase 1, then stop for the coordinator's screenshot review** (FR-045): the tokens for the theme (brand, accent, canvas, card, badge, strip, dark and contrast; ADR-F051-02, CR-F051-01); the shell: full-height brand sidebar with icons and collapsible groups, white header with the amber line, search box that opens the existing palette, initials avatar menu, quiet SIMULATED DATA tag (CR-F051-02); the `Page`, `Card` and `SectionTitle` components and the outline icons; sign-in; Home with its tiles, empty states, risk grid and the two donut charts, and the one new count read (ADR-F051-03, CR-F051-04; Home cards by ADR-F051-01, CR-F051-03); then the stakeholder list and the person page.
2. **Phase 2**: every other screen (list in "Screens"), the Ask pane and interaction screens if on the base, the style-guide section "Use the theme", dark and contrast sets, the automated checks of FR-057, accessibility, performance and the bundle budget, and the evidence.

38 tasks, within the cap of 40. The work-record, feed, command-bar, Ask-pane-frame and adoption-guide stories moved out (`review/moved-out.md`). No new package, service or licence; **one new read-only door** (the count read), and four change requests on merged features' contracts decided at this G3.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8` (built-in CSS); MSAL as F-004; no router, UI, drag-and-drop, chart, icon or font package (ADR-F010-03, ADR-F013-03, ADR-F050-04). The donut charts are drawn as inline SVG; the outline icons are inline vector paths |
| Backend | `services/bff` (F-004): **one new read-only door** (ADR-F051-03). No other change |
| Primary dependencies | **None new.** Reused: `packages/design-tokens`, `apply-tokens.ts`, contrast report, token-use check (F-050); F-050 primitives (`Avatar`, `Chip`, `StatusPill`, `Tabs`, `TrustStrip`, `Card`, `Tile`, `Skeleton`, `PrimaryButton`, `SecondaryButton`, `Icon`, `TruncatedText`, `initials.ts`); F-013 `RecordHeader`, `RecordList`, `quick-create-registry.ts`, `problem-messages.ts`, `format/date-time.ts`; F-010 shell, `useModalDialog`, `feature-pages.ts`, `browser-marks.ts`, the navigation catalogue and the palette; F-014 register doors; F-003/F-048 generator, screening, answer-key pattern |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1` (`page.clock` for fixed times), `@axe-core/playwright` `4.14.1`, Testing Library React `16.3.3`, jsdom `31.0.1`, tsx `4.20.6`, ESLint `9.39.1`, ajv `8.17.1` (with ajv-formats) |
| Storage | None new. Session mark `srih.navGroups` (data-model §2.5) |
| Testing | Vitest unit, contract and component tests; Playwright e2e, accessibility, performance and screenshots (`test-strategy.md`) |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet |
| Project type | Web front end, one backend read, and a generator extension |
| Performance goals | Changed pages ≤ 3 s for 95% (NFR-PERF-02); LCP 2.5 s, INP 200 ms, CLS 0.1 reported (FE-32); first load ≤ 173,532 bytes gzip (FE-33, F-010 DG-08); 1 count request per Home visit |
| Constraints | Simulated only; live refused; no direct call; no secret in browser code; WCAG 2.1 AA; tokens only (FE-26); phase 1 then stop (FR-045) |
| Scale and scope | 3 theme components, 1 sidebar, 1 header, 1 Home, 2 charts, 22 icons, about 35 screens and states (see "Screens"), 1 backend read, about 12 new pack cases |

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint (includes the token-use check, fail mode) | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run`, with the reason, if gitleaks is not installed) |
| Contracts (first task of phase 1) | `npm test -- tests/contract/families-contracts.test.ts` (this compiles both new schemas with ajv) |
| Contrast report | `npm run tokens:contrast` (and `-- --profile tests/fixtures/environment-profiles/second-brand.json`) |
| Generate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e` |
| Brand switch | `npm run test:e2e:second-brand` (spec list extended with `design-shell-theme.spec.ts`) |
| Live-mode refusal | `npm run test:e2e:mode-live` |
| Performance | `npm run test:perf:themed` (F-051 pages added); `npm test -- tests/performance/bundle-size.test.ts` |
| Route list check | `npx tsx scripts/list-routes.ts` (new; fails if a route is missing from the list in "Screens") |

## Constitution Check (by principle)

Constitution 1.4.0, with controls from `governance/gates/gate-catalogue.yaml` 2.7.0. "Open" means a named decision closes the item. It is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test; moved ids are listed with their new owner | "Requirement-to-design map"; `test-strategy.md`; `review/moved-out.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small files named for their job (`Page.tsx`, `Card.tsx`, `SectionTitle.tsx`, `DonutChart.tsx`, `icon-paths.ts`, `header-controls.ts`, `home-card-registry.ts`, `ProductMark.tsx`); plain React and CSS; glossary terms; "How to read this change" in every PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-010 palette (unchanged), `feature-pages.ts` (decides tiles), F-050 primitives restyled through tokens (not forked), `RecordHeader` and `RecordList` (no prop change). **First definitions**: `Page`, `Card` kind, `SectionTitle`, the two registries, the count read, type-role and theme tokens. **Others' artifacts change only by CR**: CR-F051-01 (F-050), CR-F051-02 (F-010), CR-F051-03 (F-013), CR-F051-04 (F-014) | "Simplicity check"; "Cross-feature dependencies" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; the count read is one more backend door; no direct call | "Integration decisions"; architecture §14 |
| P5 Contracts before implementation | GTE-ARCH-03 | Pass (plan) | `contracts/families-ui.md` (including the count door), `families-answer-key.schema.json`, `families-sample.schema.json` and the CR patches are written before code. Both schemas parse as JSON (reviewer, plan review pass 1); **ajv compile is the first task of phase 1 (TS-01)** and the `kind`-to-`expected` fix is tested there | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | The count read and every Home card read run as the signed-in user through doors; no service identity; no secret in browser code | `threat-model.md` T-51-01, T-51-04 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open (OI-F051-04, due G5)**, plan default "confirmed" | The count door has the list door's rule and probe; Home cards show only what the registering door returns and nothing, with no text, on a refusal; screens keep their own reads. The count door is added to the ring-fencing surfaces | `ring-fencing-residency.md`; TS-08, TS-09, TS-20 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-INT-06 | Pass (plan); REG-004 **Open (OI-F051-05, due G5)**, plan default "not engaged" | D12 drafted; counts by organisation type, no score, rank or photo of a person; no AI | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass | No new region, service or store; no font, icon or image fetched | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | A failing test comes first for every TS; the pack is built by script; new text under WVR-002; everything is reached through `npm run start:local` | `test-strategy.md`; TS-21 |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | A failed Home card or count read shows F-013's general message in its own card only; the page keeps working | "Performance and reliability" |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-051 can measure | 3 s measured; LCP, INP and CLS reported; FE-33 budget kept (CSS and SVG; style guide lazy) | `nfr-verification-plan.md`; TS-18 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA on every screen, keyboard, focus, reduced motion, 200% zoom, 320 px, forced colours | TS-17 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new spend, with reasons; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package, tool, font or service; icons and charts are inline SVG | Technical Context; T-51-14 |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | The mark, accent and brand come from tokens and the profile; the second-brand run proves the switch | TS-05 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §14 (revised): context, containers, boundaries, flows, four text sequences with failure paths | architecture §14 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | The count read uses CON-08's existing reads, which the records mock already answers; no new connector, operation or mock change (CR-F051-04) | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | No send, share or notification | spec governance flags |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | No record is kept by the web app; the sample and answer key are synthetic test material | `data-model.md` §5, §6 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used), **GTE-AGT-02** (no human-owned file edited; agent-context update skipped).

**Owner decisions recorded in the plan (plan feedback 1, section 7)**

| Item | Decision | Status |
|---|---|---|
| Capitals (FS §9.2, §9.5, S1) against sentence case (FR-032) | **Settled by the product owner on 7 Dec 2026**: sentence case. The capitals describe how the baseline mock-ups were drawn; the owner owns the baseline content and confirmed the theme target the same day. ADR-F051-02 keeps it one token to reverse | **Closed** (OI-F051-01). A baseline change note is the baseline owner's, not a blocker |
| D14 (ring-fencing) | Plan default: confirmed, as interim | Listed for the compliance owner at G5 (OI-F051-04) |
| REG-004 | Plan default: not engaged, as interim | Listed for the compliance owner at G5 (OI-F051-05) |

**Post-design re-check**: no breach and no waiver needed. Still open and not marked passed: D14 and REG-004 confirmation (G5), OI-F051-02, -06, -07, -08, -09, -10 (`checklists/open-items.md`). DEC-F051-14 was closed by tasks feedback 1.

## Cross-feature dependencies

Depends on F-050 (merged `a227fd7`). Also consumes merged F-010, F-013, F-014, F-006, F-003 and F-048. Their plans, contracts and code were read in this session. F-028 (Ask pane) and F-016 (interaction screens) merge before F-051 reaches G5 (plan feedback 1); they are not on this checkout.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| F-050 Design system | Token package and tiers (ADR-F050-01), contrast report, token-use check, primitives, trust strip and `TrustFacts` (ADR-F050-02), `Icon`, `Card`, style guide and its section mechanism (ADR-F050-05), proof harness (`design-screens.ts`, screenshot, accessibility and performance specs), pack 2.9.0 and `design-system-plan.json` | `button.primary.case` is fixed to `uppercase`; no accent, canvas, kind or sidebar tokens; no outline icons: **CR-F051-01**, A-10 |
| F-010 Web app shell | Header, user menu, command palette (unchanged), navigation, `useModalDialog`, `feature-pages.ts`, `browser-marks.ts`, sign-in page, shell pages | Sidebar, header, tag, Home and sign-in change: **CR-F051-02** |
| F-013 Record framework | `RecordHeader`, `RecordList`, `quick-create-registry.ts`, problem messages, `date-time.ts` | No Home card registry; no page, card or section-title component: **CR-F051-03** (additive) |
| F-014 Register | The register screens, doors, answer key and the list the counts must match | The counts by organisation type: **CR-F051-04** (additive, one read) |
| F-006 Access | Decision, masking, 404 body, access log, MyAccess | None |
| F-003, F-048 Pack | Generator, cast, screening, answer-key pattern, `writing-audit.json` | No `FAM-*` cases: added here (as F-014 and F-050 did) |

**Needed from features that are not merged** (not provided, and stated here): F-018 registers the capture inbox count and the "To confirm" Home card. F-021 registers "Due soon", "Needs attention" and "Recent changes" cards. F-023 registers "Open risks". F-028 registers Ask and owns the Ask pane. F-016 owns the interaction screens. F-032 adds notifications by CR.

**New shared modules for later features**: `apps/web/src/shared/theme-components/` (`Page`, `Card`, `SectionTitle`, `DonutChart`); `apps/web/src/shared/components/icon-paths.ts`; `apps/web/src/shared/shell/header-controls.ts`; `apps/web/src/shared/records/home-card-registry.ts`; `apps/web/src/features/shell/components/ProductMark.tsx`.

## Project Structure

### Documentation (this feature)

```text
specs/051-design-system-families-for/
├── plan.md, research.md, data-model.md, quickstart.md
├── design/target.html (acceptance picture)
├── contracts/  families-ui.md, families-answer-key.schema.json, families-sample.schema.json
├── architecture/  ADR-F051-01..03, CR-F051-01..04
├── threat-model.md (D04), nfr-verification-plan.md (D05), test-strategy.md (D07), connector-impact.md (D11),
│   privacy-assessment.md (D12), cost-model.md (D13), ring-fencing-residency.md (D14)
├── review/  moved-out.md, impact.md, spec-feedback-1.md, plan-feedback-1.md
└── checklists/  requirements.md, open-items.md, spec-changes.md
```

### Source code (changed or added)

```text
packages/design-tokens/      tokens.ts, component-tokens.ts, token-pairs.ts (CR-F051-01)
apps/web/src/shared/theme/   component-tokens.css, base.css (theme tokens applied, type roles)
apps/web/src/shared/theme-components/  Page, Card, SectionTitle, DonutChart (new)
apps/web/src/shared/components/        Icon.tsx + icon-paths.ts + icon-name.ts (extended), restyled primitives via tokens
apps/web/src/shared/shell/             header-controls.ts (new), browser-marks.ts (srih.navGroups), shell-messages.ts (Home words), shell.css
apps/web/src/shared/records/           home-card-registry.ts (new), ViewToggle.tsx (restyled)
apps/web/src/features/shell/components/  Navigation (sidebar), Header, UserMenu, ProductMark (new), Shell, PageArea, pages/*
apps/web/src/features/sign-in/components/ SignInPage, SignInMessage (card)
apps/web/src/features/register/, framework-proving/, style-guide/   restyled through Page and Card; style-guide/sections/UseTheTheme (new)
services/bff/                register count door (new route and handler: capped page walk)
data/synthetic/              config/families-plan.json (new, WVR-002), families-items.ts, families-answer-key.ts, theme-sample.ts (new), generate-pack.ts
scripts/                     check-token-use.ts (fail mode, wider folders), list-routes.ts (new)
tests/contract|unit|security|e2e|performance  per test-strategy.md
docs/architecture/architecture.md §14
specs/051-design-system-families-for/evidence/  phase1/*.png, after/*.png, side-by-side.md files
```

**Structure decision**: the existing monorepo layout. No new top-level folder.

## Task estimate and the 40-task cap (FR-045)

Each planned task is test first: the test task fails before its build task makes it pass. The tasks file (`tasks.md`) is written at G4 from this list.

| # | Phase | Planned task | Test | FRs |
|---|---|---|---|---|
| 1 | 1 | Contracts: compile both schemas, per-kind bad cases, count-door operation | TS-01 | FR-030, FR-031 |
| 2 | 1 | Pack Story 0 cases, answer key and sample: tests | TS-21 | FR-029 to FR-031 |
| 3 | 1 | Pack Story 0 cases: generator, answer key, sample (WVR-002) | TS-21 | FR-029 to FR-031 |
| 4 | 1 | Tokens: tests (case, type, contrast pairs, token-use fail mode, nav icons) | TS-02, TS-03, TS-04 | FR-024, FR-032, FR-033, FR-053, FR-054 |
| 5 | 1 | Tokens: build token contract 2.1.0, values per set, second-brand profile (CR-F051-01) | TS-02, TS-03, TS-04 | as above |
| 6 | 1 | Icons, product mark, `Page`, `Card`, `SectionTitle`, controls: tests | TS-06 | FR-021, FR-034, FR-049 to FR-052 |
| 7 | 1 | Icons, product mark, `Page`, `Card`, `SectionTitle`: build; restyle the existing `ViewToggle` | TS-06 | as above |
| 8 | 1 | Shell: tests (sidebar, header, search box, avatar menu, tag, groups, widths, second brand) | TS-05 | FR-016, FR-034 to FR-036, FR-038, FR-046 to FR-048 |
| 9 | 1 | Shell: build with the header controls registry (CR-F051-02, ADR-F051-01) | TS-05 | as above |
| 10 | 1 | Sign-in: tests | TS-07 | FR-037 |
| 11 | 1 | Sign-in: build | TS-07 | FR-037 |
| 12 | 1 | Count read: tests (door behaviour, 401, 403, 429, 503, no undeclared property) | TS-09, TS-01 | FR-041 |
| 13 | 1 | Count read: build (BFF door, capped page walk; ADR-F051-03, CR-F051-04) | TS-09 | FR-041 |
| 14 | 1 | Home: tests (greeting, tiles, empty states, registry outcomes, risk grid, charts) | TS-08, TS-09 | FR-039 to FR-042, FR-055 |
| 15 | 1 | Home: build (page, tiles, cards, registry, `DonutChart`; CR-F051-03) | TS-08, TS-09 | as above |
| 16 | 1 | Screen list: every row and state of "Screens", completeness test, route list script | TS-14 | FR-044, FR-056 |
| 17 | 1 | Stakeholder list and person page: tests | TS-12 (part) | FR-056, FR-043 |
| 18 | 1 | Stakeholder list and person page: build | TS-12 (part) | as above |
| 19 | 1 | Phase-1 screenshots, side-by-side with panels 1 to 3, all checks; then **stop** for the coordinator | TS-10, TS-22 | FR-044, FR-045 |
| 20 | 2 | Shell pages (refused, not found, not ready, hub unavailable, privacy, more panel, palette surface): tests | TS-11 | FR-056 |
| 21 | 2 | Shell pages: build | TS-11 | FR-056 |
| 22 | 2 | Organisation list, organisation record page and tree: tests | TS-12 | FR-056 |
| 23 | 2 | Organisation screens: build | TS-12 | FR-056 |
| 24 | 2 | Person and organisation forms and the five dialogs: tests | TS-12 | FR-056 |
| 25 | 2 | Forms and dialogs: build | TS-12 | FR-056 |
| 26 | 2 | Style guide, proving pages and "Use the theme": tests | TS-13 | FR-056, FR-058 |
| 27 | 2 | Style guide, proving pages and "Use the theme": build | TS-13 | FR-056, FR-058 |
| 28 | 2 | Screens that reached the base (Ask pane, interaction screens): test, then restyle (else a note) | TS-14 | FR-056 |
| 29 | 2 | Automated checks of FR-057 over the route list | TS-15 | FR-057 |
| 30 | 2 | Fix what the checks find | TS-15 | FR-057 |
| 31 | 2 | Dark and contrast sets complete; contrast report final | TS-16 | FR-024, FR-054 |
| 32 | 2 | Accessibility on every route | TS-17 | FR-025, NFR-001 |
| 33 | 2 | Performance and bundle budget | TS-18 | FR-025, NFR-002 |
| 34 | 2 | Words, banned patterns, design review | TS-19 | FR-026, FR-027 |
| 35 | 2 | Evidence: screenshots of every screen, side-by-side with the target | TS-19 | FR-044 |
| 36 | 2 | Security tests; merged suites unchanged; mechanical test list | TS-20, TS-22 | FR-043 |
| 37 | 2 | Architecture as-built and runbook | — | P17 |
| 38 | 2 | Implementation notes and the G5 evidence list | — | A6 |
| | | **Total** | | **38** (≤ 40) |

## Amendment A: design foundation first (product owner brief, 7 Dec 2026)

This amendment overrides the phase plan below where they differ.

- **New input:** `design/design-system.md` (repository root). Every value of the theme comes from it.
- **Order:**
  - **Phase 1a:** the pack, tokens, components and shell (T001 to T009), the screen list (T016), the stakeholder list and
    person page (T017, T018), the list toolbar, selection, detail panel and states (T039, T040), then the browser review
    (T019) at 1440 × 900 and 390 × 844. STOP.
  - **Phase 1b, after the owner's acceptance:** sign-in (T010, T011), the count read and Home (T012 to T015).
  - **Phase 2:** T020 to T038.
- **New components:** `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips`, `GhostButton`, `IconButton` and
  `DetailPanel`, in `apps/web/src/shared/theme-components/`. `DetailPanel` reads through the existing person and organisation
  read doors. No new door or dependency.
- **Size:** 40 tasks, which is the cap.

## Amendment B: theme version 2 (product owner, 7 Dec 2026)

- `design/design-system.md` version 2 and `design/target.html` version 2 replace the version 1 values: the colours of §6,
  the serif display stack of §5, the shapes of §7 and the components of §8.
- Token and contract work (T004, T005, CR-F051-01) uses the version 2 values. Every new foreground and background pair goes
  into the contrast report. That includes amber with dark text, mint with deep green, sidebar text on deep green, muted text
  on the canvas, and the pill and chip pairs.
- G3 decisions 1 and 2 about the amber header line and the sidebar group titles no longer apply: there is no accent line,
  and sidebar labels use #E7F0EB on #0E3B2E. Decision 3 (the risk grid uses amber, never slate) stands.
- The donut chart becomes `StatusBar` rows. The count read is unchanged.
- No new dependency, door or font file.

## Phase plan

- **Phase 1 = tasks 1 to 19.** The tokens, shell, theme components, sign-in, Home with the count read, the full screen list, the stakeholder list and the person page (FR-045). The last task writes the screenshots and `evidence/phase1/side-by-side.md`, then the build **stops** for the coordinator's review against the target (items S, H, C, B, K, T, F; `contracts/families-ui.md` §7).
- **Phase 2 = tasks 20 to 38.** It starts only after that review. A phase-2 task never changes a phase-1 token without a note in `implementation-notes.md`.

## Screens (FR-056)

Every screen on the base, with the components it composes. All sit inside the sidebar and header of the shell frame and use `Page` (title, back link, actions) and `Card`. "Composes" lists what the screen uses beyond those. The route list for TS-14 and TS-15 is this table; `scripts/list-routes.ts` fails if a route is missing from it.

| # | Screen | Composes | Phase |
|---|---|---|---|
| 1 | Sign-in, with every `SignInMessage` state | `Card` (centred), `ProductMark`, `PrimaryButton`. No sidebar or header | 1 |
| 2 | Access refused (before the shell shows) | `Card`, `ErrorState` | 2 |
| 3 | Home ("My work") | `Page`, tiles (`Card` with badge), `Card` + `SectionTitle`, empty states, risk grid, `DonutChart`, `Skeleton` | 1 |
| 4 | Not found | `Page`, `Card`, `EmptyState` | 2 |
| 5 | Refused (a page the role may not open) | `Page`, `Card`, `EmptyState` | 2 |
| 6 | Not ready yet (one for each menu item whose feature is not built: `capture-inbox`, `my-commitments`, `priority-map`, `interactions`, `issues`, `positions`, `risks`, `accountability`, `dashboards`, `briefings`, `data-quality`, `admin`) | `Page`, `Card`, `EmptyState`, `PlaceholderLabel` | 2 |
| 7 | Hub unavailable | `Card`, `ErrorState` | 2 |
| 8 | Privacy notice | `Page`, `Card` | 2 |
| 9 | The more panel (phone) | `Card`, navigation list | 2 |
| 10 | The user menu | avatar, menu (header) | 1 (with the shell) |
| 11 | The command palette surface | `<dialog>` with card tokens; behaviour unchanged | 2 |
| 12 | Stakeholder list, card view and table view | `Page`, `Card` + `SectionTitle`, `ViewToggle`, `StakeholderCards`, `RecordList`, `StatusChip`, `PrimaryButton` | 1 |
| 13 | Organisation list, card and table views | as 12 | 2 |
| 14 | Person record page with its sections (summary, details, roles seen, linked records, owners) | `Page`, `RecordHeader`, `Tabs`, `Card` + `SectionTitle`, count cards, `StatusChip`, `TrustStrip`, `PrimaryButton`, `SecondaryButton` | 1 |
| 15 | Organisation record page with its sections (people, tree, owners) | as 14, plus `OrganisationTree` | 2 |
| 16 | New person form | `Page`, `Card`, inputs, buttons | 2 |
| 17 | New organisation form | `Page`, `Card`, inputs, buttons | 2 |
| 18 | Archive dialog | modal `Card`, buttons | 2 |
| 19 | Confirm dialog | modal `Card`, buttons | 2 |
| 20 | Move-organisation dialog | modal `Card`, buttons | 2 |
| 21 | Duplicate-warning dialog | modal `Card`, buttons | 2 |
| 22 | Owner-picker dialog | modal `Card`, list, buttons | 2 |
| 23 | Style guide, with "Use the theme" | `Page`, `Card` + `SectionTitle`, sample data | 2 |
| 24 | Framework proving pages (list, record, page) | `Page`, `Card`, `RecordList`, `RecordHeader` | 2 |
| 25 | F-028's Ask pane (when on the base) | `Card` surfaces around F-050's `AssistantPanel`; behaviour is F-028's | 2 |
| 26 | F-016's interaction screens (when on the base) | `Page`, `Card` with `kind="interaction"`, `RecordList` | 2 |
| 27 | Any other screen on the base at the rebase before G5 | `Page`, `Card` | 2 |
| 28 | F-034's admin area (`/admin`, four sections as tabs) | `Page`, `Card`, `Tabs` | 2 |
| 29 | F-034's access-report page (`/access-report`) | `Page`, `Card`, `form-fields`, `EmptyNote` | 2 |

Screens 25 and 26 are not on this checkout (A-11). The plan lists the components they compose; the rebase adds them to the route list, and TS-14 fails if they are present and unthemed.

## Requirement-to-design map

| FR / NFR / SC | Plan section or component | Verification |
|---|---|---|
| FR-016, FR-038 | Sidebar group disclosure (R-06) | TS-05 |
| FR-021 | `shared/theme-components/`; token-use check | TS-04, TS-06 |
| FR-024 | Contrast pairs (CR-F051-01) | TS-03, TS-16 |
| FR-025 | Proof set | TS-17, TS-18, TS-19, TS-22 |
| FR-026 | Words in `families-ui.md`; words scan | TS-19 |
| FR-027 | Banned-pattern scan; design review | TS-19 |
| FR-029 to FR-031 | `families-plan.json`, `families-items.ts`, `families-answer-key.ts`, `theme-sample.ts`, schemas | TS-01, TS-21 |
| FR-032, FR-033, FR-053 | Case and type tokens (ADR-F051-02, CR-F051-01) | TS-02 |
| FR-034 | `ProductMark` in the sidebar (R-10) | TS-05 |
| FR-035 | `UserMenu` with `Avatar` (R-12) | TS-05 |
| FR-036 | Search box and phone icon button; `header-controls.ts` (R-07, R-11) | TS-05 |
| FR-037 | `SignInPage` card (R-10) | TS-07 |
| FR-039, FR-040 | Greeting as title; tiles from navigation items and registered pages (R-13) | TS-08 |
| FR-041 | `home-card-registry.ts` (ADR-F051-01); count read (ADR-F051-03, CR-F051-04); one outcome rule (R-14) | TS-08, TS-09, TS-20 |
| FR-042 | Help line; placeholder removed; mechanical test list (CR-F051-02) | TS-08, TS-22 |
| FR-043 | No behaviour, data, access or DOM-text change except the listed ones | TS-22 |
| FR-044 | Screenshots beside the target; items S, H, C, B, K, T, F | TS-10, TS-19 |
| FR-045 | Phase plan; task estimate | Task order (G4); SC-015 |
| FR-046 | Sidebar (R-06), icons (R-05) | TS-05, TS-15 |
| FR-047 | Header, search box (R-07) | TS-05, TS-15 |
| FR-048 | SIMULATED DATA tag (R-08) | TS-05, TS-15 |
| FR-049, FR-050, FR-051 | `Page`, `Card`, `SectionTitle` (R-09) | TS-06, TS-15 |
| FR-052 | Controls (`contracts/families-ui.md` §4.5) | TS-06 |
| FR-054 | Dark and contrast values (R-04) | TS-03, TS-16 |
| FR-055 | Home layout (R-13) | TS-08, TS-09 |
| FR-056 | "Screens" table | TS-11 to TS-14 |
| FR-057 | Automated checks | TS-15 |
| FR-058 | "Use the theme" section (`families-ui.md` §8) | TS-13 |
| NFR-001 | Accessibility rules | TS-17 |
| NFR-002 | Performance | TS-18 |
| NFR-003 | Synthetic only; offline | TS-21; CI |
| SC-006 | Tokens and contrast | TS-03, TS-04 |
| SC-007 | Accessibility and merged suites | TS-17, TS-22 |
| SC-008 | Performance | TS-18 |
| SC-010 | Pack and schemas | TS-01, TS-21 |
| SC-011 | Design review and side-by-side | TS-19 |
| SC-013 | Case and fonts | TS-02 |
| SC-014 | Home | TS-08 |
| SC-015 | Phase 1 then stop; 38 tasks | Task order (G4) |
| SC-016 | Automated checks | TS-15 |
| SC-017 | Screenshots and side-by-side | TS-10, TS-19 |
| SC-018 | Donut counts | TS-09 |
| SC-019 | Home card refusal and trust | TS-08 |
| SC-020 | "Use the theme" | TS-13 |

## Architecture views

Context, containers, trust boundaries, flows and four text sequences with failure paths are in `docs/architecture/architecture.md` §14 (revised for G3). Summary:

```text
Hub user (browser) --HTTPS, user token--> Backend-for-frontend --CON-08 as the user--> SYS-006 Dataverse (records mock)
  web app: themed shell (sidebar, header), Page of Cards on every screen, Home (registered cards, donut charts)
  backend: one new read (counts by organisation type)
```

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Count read for the donut charts | SYS-006 | CON-08 | BFF + connector, as the user (new door, existing connector reads) | Record read through the backend (as F-014) | Yes (records mock), unchanged | Person-run, needed for the access evidence | `families-ui.md` §6.2; `register-bff.openapi.yaml` by CR-F051-04 | §14 S2 |
| Home card load (later features) | Each registering feature's own door | That feature's | BFF + connector, as the user | As that feature's | That feature's | That feature's | `families-ui.md` §5.1 | §14 S1 |
| Style-guide sample | none (static chunk) | none | Same-origin static | Not an integration | n/a | n/a | `families-sample.schema.json` | F-050 §13 S3 |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft or other service directly in this feature.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Web app (shell, Home, theme components, style-guide chunk) | React/Vite (radar); F-011 hosting | general (counts), general-personal (as the records shown); synthetic sample | F-011 region | Yes (as F-011) |
| Backend-for-frontend (unchanged doors plus the count read) | `services/bff` (F-004, F-011) | general, general-personal | F-011 region | Yes |
| Records | SYS-006 via CON-08 | as the records | Client environment (REG-002) | Yes |
| Pack generator, sample, answer key | Developer workstation, CI | synthetic | n/a | Not hub data |

## Access design

- **Role and action**: unchanged. Every door decides (F-006). The UI offers only what the server allowed: tiles only for allowed keys and registered pages; header controls only when registered.
- **Scope**: never sent to the browser (ADR-F050-02).
- **Sensitivity**: on screens through the trust strip, as before; Home cards draw the strip from the read's reply.
- **Column security**: masked fields keep showing "Hidden" with a lock on the existing screens (FS-ACC-05).
- **Counts**: the count read counts only records the user may open (same rule as the list); a user who may open none sees 0; the 403 and 0 cases look the same.
- **Home cards and header controls**: registrations hold functions, not data. What they show comes from the registering feature's door as the user (ADR-F051-01); a refused read shows nothing.

## Threat model summary

Sixteen STRIDE and four LINDDUN threats, each with a control and a test (`threat-model.md`). The top four:

- T-51-01: the count read counting records the user may not open. Same rule and probe as the list (TS-09, TS-20).
- T-51-02: a refusal on a Home card hinting that a record exists. Nothing drawn, no text (TS-08).
- T-51-04: a registering feature writing its own trust facts. They come from the read's reply (TS-08).
- T-51-10: the quiet SIMULATED DATA tag becoming invisible. Contrast pair, presence check on every route (TS-03, TS-15).

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: 95% ≤ 3 s | CSS, small components and inline SVG; Home draws before any card or the count loads | TS-18 |
| FE-32: LCP 2.5 s, INP 200 ms, CLS 0.1 | Skeletons reserve card size; no web fonts; sidebar has a fixed width | TS-18 (reported) |
| FE-33: first load ≤ 173,532 bytes gzip | Theme CSS and the icon paths (22 short paths) are small; the style guide stays lazy; the donut is drawn without a chart library | TS-18 |
| One count request per Home visit; one `load()` per card per visit | Component logic | TS-08, TS-09 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Count read | Home, the tiles and every other card | F-013's general message in the two chart cards |
| A registered Home card's door | Home, the other cards, tiles, greeting | Refused: nothing, no text. Unavailable: F-013's general message in that row only |
| Records store | Each screen's existing error state inside its card | As before (`problem-messages.ts`, reused) |

## Cost, run and support impact

- **Cost model (D13)**: zero new spend for build and run; three-year total zero; no new licence type (`cost-model.md`). Cost owner: product owner.
- **Proposed class**: engineering effort as build. Finance confirms.
- **Support**: no new service. The "Use the theme" section serves later features.
- **Rollback**: revert the F-051 merge. That restores token contract 2.0.0, the F-010, F-013 and F-014 contract text, removes the count door and brings back the old look. No data migration. The hand-off in `review/moved-out.md` stays valid.

## Decisions and waivers

| ADR / CR / DEC / WVR | Summary | Status |
|---|---|---|
| ADR-F051-01 | Home cards and header controls as framework registries; one outcome rule; trust from the reply | Proposed (G3) |
| ADR-F051-02 | Sentence case, type roles and theme colours as token values | Proposed (G3) |
| ADR-F051-03 | One count read, by organisation type, for the Home charts | Proposed (G3) |
| CR-F051-01 | F-050 token contract 2.1.0 | Proposed (G3) |
| CR-F051-02 | F-010 shell UI: sidebar, header, tag, Home, sign-in, every page frame | Proposed (G3) |
| CR-F051-03 | F-013 building blocks: Home card registry, page, card and section-title components | Proposed (G3) |
| CR-F051-04 | F-014 register contract: the count read | Proposed (G3) |
| DEC-F051-01 to -13 | Plan decisions (`checklists/open-items.md`) | Proposed |
| DEC-F051-14 | Counting method for the count read: a capped page walk over the list door's read, as the user (cap setting, default 5,000 rows per kind; `count_limit_reached` above it, shown as a message with a link to the list) | **Decided** 7 Dec 2026 (tasks feedback 1) |
| OI-F051-01 | Capitals against sentence case | **Closed** by the owner decision (above) |
| OI-F051-02 to -10 | Open items with owners and gates | Open (`checklists/open-items.md`) |
| WVR-001 | Single approver (in force to 2027-03-31) | In force (governance) |
| WVR-002 | Build-time AI writer for invented generator text | In force; used for `FAM-*` text (FR-029) |

No new waiver is needed. ADR-F050-01 to ADR-F050-05 are followed: tiers (01), trust facts from the backend (02), families as framework components with no package (04), and the style guide not in live mode (05).

## Simplicity check

| Addition | Needed by | Simpler option considered |
|---|---|---|
| Theme tokens (accent, canvas, kinds, sidebar, header, card, badge) | FR-046 to FR-054 | CSS values per component: against FE-26, and many places to reverse |
| `Page`, `Card` kind, `SectionTitle` | FR-049 to FR-051, FR-058 | Each screen draws its own frame: the old look returns screen by screen |
| `icon-paths.ts` (22 outline icons) | FR-046, FR-050 | An icon package: a new dependency; emoji: not outline |
| `DonutChart` (inline SVG) | FR-055 | A chart library: a new dependency |
| `ProductMark` | FR-034 | Keep the image: not built from tokens |
| `header-controls.ts` | FR-036 | Profile switches: show controls with no feature |
| `home-card-registry.ts` | FR-041 | A Home door: a new door is forbidden |
| The count read | FR-041 amended | Page the list in the browser: unbounded (ADR-F051-03) |
| `srih.navGroups` | FR-016 (state survives page changes) | No persistence: groups reopen on every page |
| `families-plan.json` and generator modules | FR-029 to FR-031 | Edit F-050's case file: mixes two features' cases |
| `scripts/list-routes.ts` | FR-056 (no screen silently unthemed) | A manual list: drifts |

Nothing is added without a requirement. The families are not built (moved out).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/051-design-system-families-for/design/target.html` | design target | `e8b004dd6bbc` |
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1 | `5f57798b88f6` |
| `specs/051-design-system-families-for/review/moved-out.md` | this revision | recorded in the G3 pack |
| `governance/approvals/051-design-system-families-for/G2.yaml` | 7 Dec 2026 (stale for the revised spec) | `294b0e93da01` |
| `specs/051-design-system-families-for/reviews/spec-review.md`, `reviews/plan-review.md` | pass 2, pass 1 | recorded in the G3 pack |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/code-readability-standard.md` | as in repo | `b82c4d37fab3` |
| `governance/standards/technology-radar.yaml` | as in repo | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | as in repo | `7b5197993ef7` |
| `governance/standards/finops-cost-standard.md` | as in repo | `bdc75aea7663` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | SYS-006, CON-08 | `1b2e5801a998` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `specs/050-design-system-and-modern/plan.md` | F-050 approved plan | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/architecture/ADR-F050-01..05` | F-050 | `0d3518be7f87`, `fbc0fd5de29e`, `f3d18b96fcb2`, `edc262154216`, `89121332ad4b` |
| `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` | 2.0.0 | `b0c6991bd199` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | F-050 | `da6be9776590` |
| `specs/050-design-system-and-modern/threat-model.md` | F-050 | `9598136b4228` |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` | 6 to 7 Dec 2026 | `d6fd2167a1f7` |
| `specs/010-web-app-shell/contracts/shell-ui.md` | F-010 | `dc56315f67fa` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | F-013 | `080c4e2ff05f` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | F-014 | recorded in the G3 pack |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 | `5b8a75dc4309` |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | as merged | recorded in the G3 pack |
| `apps/web/src/features/shell/components/Header.tsx`, `CommandPalette.tsx`, `pages/HomePage.tsx` | as merged | `10e1456e5074`, `8ee286accb64`, `d7e8b965f664` |
| `apps/web/src/shared/records/quick-create-registry.ts`; `apps/web/src/shared/shell/feature-pages.ts` | as merged | `841375264c1a`, `a442be2672db` |
| `docs/architecture/architecture.md` | §14 revised | see G3 pack |
| `prompts/plan-context.md` | unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |

# Implementation Plan: One-click Briefing Pack

**Branch**: `sdd/F-030` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md) (approved at G2 on 2026-12-15, `9d5442aed7e6`; not changed at this stage, see `checklists/spec-changes.md`)

**Input**: Feature specification `specs/030-one-click-briefing-pack/spec.md`. Depends on: F-028 (`features.yml`). Builds on the merged F-003 to F-010, F-013, F-014, F-016 to F-021, F-023 to F-025, F-027, F-028, F-043, F-048 and F-051 (spec A-01). F-022 is not merged.

**Labels**:
- **Source**: a baseline or approved artefact, with its ID.
- **Decision**: a person's decision, with owner and date.
- **Proposal**: this plan's; approving G3 confirms the ones so marked.
- **Assumption**.
- **Observed**: checked in this checkout on 2026-12-15.
- **[Confirm]**: a vendor fact a person checks before the first sandbox run.

Every choice is a named decision `DEC-F030-nn` with an owner and a gate. Nothing undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-037, NFR-001 to NFR-004; FS §6.14; Decisions SF1-F030 and SF2-F030. F-030 gives a person a seven-section briefing pack, with "Points to note", in one action. It adds:

1. **Six BFF routes** (`contracts/briefing-bff.openapi.yaml` 1.0.0), in a new module `services/bff/src/briefings/`: generate, act on an AI line, mark reviewed, export, the caller's meetings, and the issue chooser.
   - Every record is read as the signed-in user through F-006's reader.
   - The "From records" lines come from fixed templates, built by one builder at generate, review and export.
   - Nothing of a pack is stored (FR-019).
2. **A signed pack seal** (ADR-F030-01; spec OI-13). It holds ids and digests, never wording, so the **service** decides "confirmed" and "Reviewed" and refuses wording it did not produce. Edits are taken by the service itself.
3. **AI lines** through a new CON-11 operation, `proposeBriefingLines`. It sends **record ids only**, chosen from what the user may open and from what passes the N1 log rule (ADR-F030-02; spec OI-02).
   - Every citation is re-checked as the user. One failure drops the whole line, with a `denied` entry and the alert.
   - AI Suggestion rows are written through F-020's log writer, create only (ADR-F030-04, **rests on G02-A**).
   - "From records" history replaces AI lines for every cause in FR-037.
4. **Export** to Word (F-027's writer) and PDF (a small in-house writer; ADR-F030-03).
   - Only a Reviewed pack is exported. Every source is re-read and the export right is checked per record (G02-B interim: Engagers refused).
   - The access-log export entry goes out before the file, which reaches SYS-011 as `record.export`.
5. **The pages**: the Briefings page and the pack page (`apps/web/src/features/briefings/`, lazy), following design system §12.2 less FR-031's dropped parts, plus three new shared components.
6. **Meetings** behind F-018's calendar switch, which ships off. While it is off, no calendar is read (DEC-F030-06).
7. **Generator slice**: briefing subjects and cases, the answer key and the assistant seed lines. The pack version is the next free minor at rebase: **2.31.0 if the base is 2.30.0** (DEC-F030-10), read from `BASE_PACK_VERSION`, never hard-coded.

**What generate does at the cap (DEC-F030-17; FR-018). Interim, an open decision (DEC-F030-19), not settled design.** The approved spec says, in the edge case "A very long pack" (Decision SF1-F030), "no stored-length limit applies; every line is shown and exported, and none is cut without saying so", and FR-006 says "exactly what the table gives". The caps below depart from that. The product owner decides: accept the caps and amend the edge case at the spec gate, or choose another design (`review/G02-plan-conflicts.md` item C). If the caps are accepted, `BRF-LONG-01` expects the cut result. A pack has at most 160 lines, 10 citations a line and 350 records in the seal's `drawnOn` (`data-model.md` §3, one table of caps). Past a cap, generate cuts the pack in a fixed order, sets `notShown` on each cut section, adds the notice `pack-shortened` with the message `MSG-PACK-SHORTENED`, and a line cut for length keeps the wording "(shortened; open the source for the full text)". The caps are checked while the pack is built, and the length of the signed seal is checked again after signing: generate cuts further, or refuses with 503 `unavailable`, so **it never returns a seal over 61,000 characters**; the worst case at every cap is 60,807, a margin of only 193 (`data-model.md` §3 "At the cap" and §6). A request body over its limit (generate 4,000; action and review 70,000; export 100,000) is refused 413. Tests: T-SEAL-03, T-SEAL-05.

Nothing goes live. F-030 is simulated only (spec OI-03).

## G2 carry-ins (first step of this stage)

The G2 approval (`governance/approvals/030-one-click-briefing-pack/G2.yaml`, `7b224f2c1301`) has **no conditions**. The independent spec review, pass 3 (`reviews/spec-review.md`), left three "worth fixing" items:

1. **Edited AI wording has no rule** (FR-020 against A-06). **Addressed in design**: the service takes the edit in `actOnAiLine` and stores its digest in the seal with the original sources. Export accepts only text whose digest matches an `ai-confirmed` line (ADR-F030-01; research R-02; test T-EXP-01's edited-line case). The spec's own wording is unchanged and proposed in `checklists/spec-changes.md`.
2. **Story 6 scenario 1 covers two causes.** T-MODE-01 and T-HIST-01 test "AI switched off" and "mode Off" separately, and the answer key gives both (data-model §13). Wording proposal in `checklists/spec-changes.md`.
3. **FR-037 gets its failing test first.** T-HIST-01 is listed for the tasks stage.

**Changes in the repository since the spec (Observed)**: `research.md` "What changed". Two of them conflict with the spec's wording and are reported, not decided (`review/G02-plan-conflicts.md`): **G02-A**, who writes the AI log; **G02-B**, Engager export.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json`, `.nvmrc`).

**Primary Dependencies**: existing pins only (**Observed** `package.json`):
- web: React 19.3.1, react-dom 19.3.1, Vite 7.3.8, @vitejs/plugin-react 5.2.0, @azure/msal-browser 5.30.0, @azure/msal-react 5.8.3;
- BFF: `node:https`, with no framework;
- runtime: `ajv` 8.17.1, `yaml` 2.8.0, `jose` 6.2.19;
- tooling: tsx 4.20.6, openapi-typescript 7.13.0;
- tests: Vitest 4.0.15, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, jsdom 31.0.1, @playwright/test 1.65.1, @axe-core/playwright 4.14.1.

**F-030 adds no package.** HMAC and SHA-256 come from `node:crypto`. The PDF writer is in-house (ADR-F030-03). `package.json` changes only in its `generate:api-types` script (CR-F030-07), and `package-lock.json` is unchanged.

**Storage**: none new. No table, column or setting row is added. `srih_briefingpack` and `srih_briefingsource` are not written (FR-019). AI Suggestion rows go in the existing `srih_aisuggestion`. The seal key exists only in BFF process memory.

**Testing**:
- Vitest unit, component (jsdom), contract, integration and security suites;
- Playwright browser suite through the started system (`tests/e2e/global-setup.ts` → `startSystem`);
- axe;
- the probe.

Detail: `test-strategy.md`.

**Target Platform**: modern browsers on desktop, tablet and phone, and the hub's Teams tab (the same web app); developer workstation and CI in simulated mode. Sandbox only by a person, after OI-03.

**Project Type**: web app feature (one lazy page area), one BFF module with six routes, additive changes to CON-11 and its mock, the records mock's RS-28a rule, F-027's marking, F-006's access package and the generator.

**Performance Goals**: pack within 120 s per briefing subject in the quick check (NFR-001, NFR-PERF-06 **[Proposed]**); CON-11's 28,000 ms budget unchanged; all mocks ready within 300 s (SIM-MCK-14).

**Constraints**:
- synthetic data only;
- every read as the user;
- no direct call;
- text-only rendering;
- nothing in browser storage;
- simulated mode only;
- every cap is in one table, `data-model.md` §3 "Caps": read caps (≤ 500 links, ≤ 400 interactions, ≤ 200 artefacts per kind), pack caps (≤ 160 lines, ≤ 10 citations a line, ≤ 350 records in `drawnOn`), seal ≤ 61,000 characters;
- body limits of 4,000 (generate), 70,000 (AI-line action, review) and 100,000 (export) characters (CR-F030-07 as changed by DEC-F030-17; 413 over a limit);
- files ≤ 20 MB.

**Scale/Scope**:
- 8 to 12 briefing subjects (data-model §13, including `BRF-LONG-01` for the over-size seal test);
- 5 test users × 2 filter cases × 5 causes for history;
- 6 routes;
- 2 pages;
- every seed file re-derived (24 `sys-NNN.json` plus `sys-001-changes.json`).

**Commands** (all existing, **Observed** in `package.json`):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (Vitest, all suites) | `npm test` |
| Browser tests | `npm run test:e2e` (Playwright, `tests/e2e/playwright.config.ts`) |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Reconcile seeds | `npm run reconcile` |
| Generate web API types | `npm run generate:api-types` (extended by CR-F030-07) |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | `gitleaks` (not installed in this checkout, as F-019 and F-028 recorded; a person runs it by G5) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.6.0 (`b181f3125d7d`) is mapped to its control in `governance/gates/gate-catalogue.yaml` (`06b04dc70974`) and to where the evidence is. Where the catalogue has no control for a principle, the table says so.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests" | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One feature folder per side. One file per section builder. Fixed templates in one file (`line-templates.ts`), messages in one list (`briefing-messages.ts`), rule ids AST-14 and RS-28a in code and tests | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-006 reader, `decideAction`, `roleStep`, `canSee`, request steps, problem body, idempotent replies; F-019 `checkSources`, `writeAiQueryEntry`, `linkOf`, `readAiFieldMode`, AI switch; F-020 log writer, reader pattern; F-021 door pattern and `dueState`; F-025 `latestAssessmentOf`, `holdsAssessmentProfile`, opinion-read log; F-027 `docxOf`, `ExportContent`, marking, export route pattern; F-018 calendar switch, opt-in, gateway; F-014 "Brief me" link; F-051 shared components and nav item; existing test users (no new user). **Defined for the first time**: the seal; `proposeBriefingLines`; AST-14; `isNoMoreRestricted`; `pdfOf`; section ids, line templates, notices; three shared components. **Changed through CRs**: CR-F030-01 to 09. No new package | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → connectors only; no direct call; vendor event names only in `connectors/assistant/` | "Integration decisions"; architecture §33 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `briefing-bff.openapi.yaml`, `assistant-briefing-lines-port.md`, `briefing-page-ui.md` written before code; contract tests first (T-CTR-01, T-CTR-03) | `contracts/` | **NOT RUN (contract parse and lint)**: the parse command needed a permission not granted in this session, and Spectral is not installed. The files were read by eye. **Not** marked passed: DEC-F030-14 |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers B1 to B4, the seal, the AI request and the files. Every business record read as the user; every assistant call as the user. **Service identity uses listed**: (1) F-020's `ai-suggestion-log-writer`, **create only**, briefing rows only (G02-A, ADR-F030-04); (2) F-006's access-log writer and F-008's outbox writer (existing, create only). Each refused to user tokens. No secret in the browser; the seal key in BFF memory only; no new Graph scope | `threat-model.md`; T-SEAL-01, T-AI-06 | GTE-SEC-03: evidence ready for the security lead at G3. **Needs input**: G02-A |
| P7 One access rule on every surface | GTE-RF-01 | Reads as the user; counts after filtering; hidden subject = 404; every citation re-checked; N1 log rule; review and export re-read; three surfaces and three probe doors added; fail closed (unknown level = restricted; unknown scope fails the log rule); a repeat decided afresh, only the request id kept | `ring-fencing-residency.md`; T-FENCE-01 to 05, T-AI-05, T-REV-02 | **Condition**: simulated early warning only (P18); real evidence in sandbox, waiting on OI-03 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Approved hub records only; the user's access; every AI line labelled, sourced and confirmed by a person before review and export; no opinion; nothing saved | `privacy-assessment.md` | **Condition**: the compliance owner decides REG-003, REG-004, REG-006, REG-007 and §7's questions. E09 (OWASP LLM review) is for the reviewer to run before G3 approval. Residual risk R-30-01 |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded ("Processing location"); CON-11 refuses sandbox until SYS-009 is recorded as Australia | "Processing location" | **Condition**: SYS-009 not recorded (F-019 OI-02); simulated mode handles no hub data |
| P10 Test first, synthetic data, served when started, answer key | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first. Data only from the generator. Six routes reached through `startSystem()` (T-START-01); the page through the started web app; doors in the probe. Answer-key tests count their cases and fail on zero | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Assistant failures give "From records" lines and a plain message; never a partial line; other pages unaffected; store failures give 503 with nothing partial | "Performance and reliability"; T-FLT-01 | PASS |
| P12 Performance within budget | GTE-PERF-01 | Quick check per subject ≤ 120 s; NFR-PERF-06 is **[Proposed]**, not binding until confirmed | `nfr-verification-plan.md`; T-SPEED-01 | **Condition**: 90% measurement in the end-to-end pass (owner decision, 7 Dec 2026) |
| P13 Accessibility | GTE-A11Y-01 | WCAG 2.1 AA: axe at three widths; keyboard; labels as words; tokens | T-AXE-01, T-KBD-01, T-SR-01, T-LAYOUT-01 | PASS at plan; independent audit F-036. Untagged PDF: DEC-F030-13 |
| P14 Cost is a design input | GTE-COST-01 | No new licence or package; run cost zero in this build; LIC-004 usage only after sandbox is enabled behind the spend cap | `cost-model.md` | **Condition**: cap carrier F-034 (F-019 A-11); the cost owner's two questions (cost-model §C) |
| P15 Approved technology only | GTE-ARCH-04 | Only items already pinned; no Office or PDF package (ADR-F030-03) | `package.json` (script change only) | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Time frames and templates are product wording; roles are reference rows; the field mode is a setting | `data-model.md` §1, §4 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md`: §1 F-030 paragraph, §3 two rows, new §31 (containers, boundaries, flows, six sequences each with failure paths) | architecture §33 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | No new backend. CON-11 and its mock change together (AST-14); the records mock's RS-28a with the real-store control (T-HAND-03). AI and access evidence only from sandbox | `connector-and-mock-changes.md` | PASS for simulated scope. E12 is for the reviewer to run |
| P19 Nothing leaves on its own | GTE-INT-04 | The only way out is the user's own download of a Reviewed pack; no send or share | T-EXP-06 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | No hub copy of records or packs; log rows in Dataverse | `data-model.md` | PASS |
| P21 A screen is built when it is seen | No catalogue control (review only) | Follows design system §12.2 (merged) less FR-031's drops. Pictures from the started system at 1440 × 900 and 390 × 844 (plus 1024 × 768 for layout) in the named states of research R-16; compared side by side before G5 | T-PIC-01; `contracts/briefing-page-ui.md` | PASS at plan (screens, viewports and states listed); proved at G5 |

**Post-design re-check**: no breach found and no waiver needed (no F13).
- **Conditions, not passes**: P7 (simulated early warning), P8 (compliance decisions; E09 to run), P9 (SYS-009 location), P12 (real timing), P14 (spending cap).
- **Not run**: P5 contract parse and lint (DEC-F030-14).
- **Needs input**: P6 rests on G02-A.

## Cross-feature dependencies

**F-028 Ask in plain English** (the declared dependency).
- **Consumed**: the text-only rendering rule for AI text (F-028 FR-005 → `briefing-page-ui.md` invariant 1); the assistant configuration's hidden-column exclusions (unchanged, DEC-F030-12); the `declined` value (a briefing reply never carries it, because AST-14 sends no decline); the four test users and their seeded access.
- **Needed and missing**: none. F-028's configuration allows exactly three topics; whether the real agent needs a briefing topic is [Confirm] (DEC-F030-12), as F-020's capture event already is.

**F-019 Assistant connector and AI controls.** Consumed:
- CON-11 (`connectors/assistant/`) and its breaker, budget, modes and sandbox conditions;
- `checkSources`, `writeAiQueryEntry`, `linkOf`, `readAiSwitch`, `readAiFieldMode`, `AI_ENABLED_FIELDS`;
- the assistant mock (port 3447, AST-01 to AST-13, fault modes).

**Changed through CRs**: CR-F030-01 (operation, AST-14) and CR-F030-02 (field). **Needed and missing**: the sandbox on-behalf-of token source (F-019 T043), so there is no sandbox evidence (OI-03).

**F-020 AI capture.** Consumed:
- the AI Suggestion log writer (`AiLogWriterPort`, service identity), create only;
- the event-and-projection reader pattern;
- `SRIH_AI_SUGGESTION_NAMESPACE`.

**Changed through CR**: CR-F030-04 (RS-28a targets). **Needs input**: G02-A.

**F-006 Access model.** Consumed: `RegisterReader`, `decideAction`, `roleStep`, `canSee`, `loggedAsOneRead`, problem body, idempotent replies, the ring-fencing surface list. **Changed through CRs**: CR-F030-03 (`isNoMoreRestricted`) and CR-F030-08 (surfaces). **Needs input**: G02-B, because the Engager export grant is `own-saved-view` (F-033 CR-F033-02 E).

**F-027 Dashboards and reporting.** Consumed: `docxOf`, `ExportContent`, `markingOf`, the export route pattern, `writeReportEntry`. **Changed through CR**: CR-F030-06 (`restricted` marking). **New shared module named for later features**: `services/bff/src/reports/pdf/` (`pdfOf`), beside `ooxml/`.

**F-018 Capture.** Consumed: `isMatchingSwitchedOn`, `srih_calendaroptin`, `createCalendarGateway`. **No change.** Switching calendar reading on is F-018's decision (DEC-F018-05, DEC-F018-27; security lead).

**F-025 Relationship status.** Consumed: `latestAssessmentOf`, `holdsAssessmentProfile`, `asOpinionRead`, and the hidden-value rule (roadmap note). **No change.**

**F-021 Commitments.** Consumed: `dueState` from `packages/commitment-rules` (roadmap note: "overdue comes from `packages/commitment-rules`"). **No change.**

**F-014 Stakeholder register.** Consumed: the "Brief me" link and `verified`. **Changed through CR**: CR-F030-05 (kind in the path).

**F-016, F-023 record pages.** Consumed through `linkOf` for **Open source**. No change.

**F-022 Issues and positions** (not merged).
- Needed: the issue page (to carry **Brief me**), issue and position pages (for **Open source**), and the issue-to-interaction link (FS-POS-02). Until then the plan offers the chooser, "No page yet", and "None recorded" for an issue's interactions.
- **Note for F-022's plan**: add **Brief me** to the issue page, linking to `/briefings/for/issue/<id>`.

**F-024 Documents.** The roadmap notes that F-024 "leaves documents as briefing sources here". The approved spec's sections hold no document (FR-006). **Not built.** The product owner ruled on 15 Dec 2026 that documents are not briefing sources in this feature; OI-F030-03 is closed.

**F-051 Design system.** Consumed: tokens, `StatusPill`, `SensitivityBadge`, `AiLabel`, `Callout`, `ActionBar`, `RecordHeader`, the Home tile, the nav item. **New shared components named for later features**: `DocSectionNav`, `CitationLink`, `AiDraftRow` (`apps/web/src/shared/theme-components/`).

**F-043 Scenario engine and probe.** Consumed: fault switching and the probe. **Changed through CR**: CR-F030-08.

**F-003 / F-048 Generator.** Consumed: `generate-pack.ts`, name screening, reconcile, `BASE_PACK_VERSION`. **Changed through CR**: CR-F030-09.

**F-009 Joiners, movers and leavers.** Consumed: the mover set-up for T-REV-02.

**F-034 Administration.** Not a dependency. The AI spend cap must be in force before sandbox use. The briefing field mode shows in F-034's settings once it is in `AI_ENABLED_FIELDS`.

**F-036 Pilot readiness.** Not a dependency. It is the carrier of the 90% timing, the independent WCAG audit and the seven-year retention (DEC-F028-07).

**Later features that consume F-030**: F-022 (Brief me on issues); F-032 notifications (none expected); X14 pre-meeting brief (roadmap, after calendar matching).

## Project Structure

### Documentation (this feature)

```text
specs/030-one-click-briefing-pack/
├── plan.md                         # this file
├── research.md                     # Phase 0 (R-01 to R-16)
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── briefing-bff.openapi.yaml           # six routes, 1.0.0
│   ├── briefing-page-ui.md                 # what the pages show; messages; shared components
│   └── assistant-briefing-lines-port.md    # CON-11 port 1.4.0 delta and AST-14
├── architecture/
│   ├── ADR-F030-01-pack-seal.md
│   ├── ADR-F030-02-briefing-lines-operation.md
│   ├── ADR-F030-03-pdf-writer.md
│   ├── ADR-F030-04-ai-suggestion-log-for-briefings.md
│   └── change-requests.md          # CR-F030-01 to CR-F030-09
├── review/G02-plan-conflicts.md    # G02-A, G02-B (needs input)
├── connector-and-mock-changes.md   # D11 / D15 deltas
├── threat-model.md                 # D04
├── privacy-assessment.md           # D12
├── ring-fencing-residency.md       # D14
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── cost-model.md                   # D13
└── checklists/spec-changes.md      # none made; wording proposals
```

### Source Code (repository root)

```text
services/bff/src/briefings/                         # NEW
  ├── briefing-doors.ts, briefing-door-registry.ts  # ROUTES, briefingRouteOf, serveBriefingDoor (F-021 pattern)
  ├── generate-door.ts, ai-line-door.ts, review-door.ts, export-door.ts, meetings-door.ts, issues-door.ts
  ├── subject-reads.ts                              # data-model §3 reads as the user; eligibility rules
  ├── sections/                                     # one builder per section; line-templates.ts; history-from-records.ts
  ├── ai-lines.ts                                   # candidates, CON-11 call, per-line checks (§7), log rows
  ├── seal.ts                                       # ADR-F030-01 (node:crypto)
  ├── pack-view.ts                                  # reply shaping, counts, can* flags, sensitivity
  └── export/briefing-export-content.ts             # pack -> ExportContent
services/bff/src/reports/pdf/pdf.ts, helvetica-widths.ts   # NEW: pdfOf (ADR-F030-03)
services/bff/src/reports/export-content.ts                  # CR-F030-06
services/bff/src/assistant/ai-enabled-fields.ts             # CR-F030-02
services/bff/src/server.ts                                  # CR-F030-07 (routes, body limits)
packages/access-model/visibility.ts, index.ts               # CR-F030-03
connectors/assistant/port.ts, mapping.ts, assistant-connector.ts, briefing-lines-reader.ts (NEW), instructions/briefing-lines.md (NEW)   # CR-F030-01
mocks/assistant/rules.ts, server.ts, SPEC.md, description.ts                                                                            # CR-F030-01 (AST-14)
mocks/record-store/ai-suggestion-log-rule.ts; connectors/record-store/port.ts                                                           # CR-F030-04
apps/web/src/features/briefings/                    # NEW (lazy)
  ├── briefing-registrations.tsx                    # registerFeaturePage("briefings", …)
  ├── BriefingsPage.tsx, PackPage.tsx, FilterForm.tsx, PackDocument.tsx, SidePanel.tsx, PreviewDialog.tsx
  ├── hooks/useBriefingPack.ts                      # pack + seal in memory; leave warning
  ├── api/briefing-client.ts                        # on createBffClient
  ├── briefing-messages.ts                          # the one message list
  └── briefing-types.ts                             # generated (npm run generate:api-types)
apps/web/src/shared/theme-components/DocSectionNav.tsx, CitationLink.tsx, AiDraftRow.tsx    # NEW shared
apps/web/src/shared/records/QuickLinkRow.tsx; packages/navigation-catalogue/navigation-catalogue.ts   # CR-F030-05
data/synthetic/config/briefing-plan.json, briefing-layout.ts, briefing-items.ts, briefing-answer-key.ts   # NEW
data/synthetic/generate-pack.ts, assistant-question-set.ts, config/pack.json, seeds/*                     # CR-F030-09
tests/security/ring-fencing-surfaces.ts, access-ring-fencing-pack.test.ts; mocks/ring-fence-probe/door-registry.ts   # CR-F030-08
scripts/local-system/served-contracts.ts; package.json generate:api-types                                # CR-F030-07
tests/{unit,contract,integration,security}/briefing* ; tests/e2e/briefing-*.spec.ts                      # F-030 suites
specs/030-one-click-briefing-pack/sandbox-handoff.md                                                    # written at implement
```

**Structure decision**: one new BFF module and one new web feature folder. Merged modules are extended in place through CRs. The PDF writer sits beside F-027's Office writers as a shared module. Product code never imports `mocks/` (existing dependency rule).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | "Brief me" link (CR-F030-05); issue chooser `listBriefingIssues`; pack page | T-UI-06, T-START-01 |
| FR-002 | `meetings-door.ts` behind F-018's switch and opt-in (DEC-F030-06) | T-MEET-01 to T-MEET-03 |
| FR-003 | invitee matching (data-model §12); subject, start and attendees only | T-MEET-04, T-MEET-05 |
| FR-004 | `GenerateRequest` time frame and `roleIds`; narrowing in `sections/` | T-GEN-03 |
| FR-005 | eight `SectionId`s; `noneRecorded` | T-GEN-01 |
| FR-006 | `subject-reads.ts` (data-model §3 table) | T-GEN-02, T-GEN-07 |
| FR-007 | points builder (data-model §5); `dueState`; `latestAssessmentOf` | T-GEN-06 |
| FR-008 | eligibility rules; current approved version only | T-GEN-04, T-GEN-05 |
| FR-009 | `Citation`; Source preview; `linkOf` | T-UI-01, T-GEN-02 |
| FR-010 | `ai-lines.ts` checks 1 to 7 (data-model §7) | T-AI-01 to T-AI-05, T-AI-08 |
| FR-011 | `canMarkReviewed`; `review-door.ts` | T-REV-01, T-UI-07 |
| FR-012 | log rows (data-model §8; ADR-F030-04, G02-A) | T-AI-05, T-AI-06, T-AI-07 |
| FR-013 | Evidence review counts; no message guard | T-UI-01 |
| FR-014 | reads as the user; administrator roles 403 | T-FENCE-01, T-FENCE-04 |
| FR-015 | no hidden values; status only for the profile; candidates are ids | T-FENCE-02, T-FENCE-03, T-GEN-06, T-AI-09 |
| FR-016 | instruction file; seeded lines; trap | T-AI-10, T-AI-11; T-HAND-02, T-HAND-04 |
| FR-017 | CR-F030-08 surfaces and doors | T-FENCE-05 |
| FR-018 | seal; service decides Reviewed; leave warning; seal size held by the caps (DEC-F030-17) | T-REV-01, T-EXP-01, T-SEAL-01, T-SEAL-03, T-SEAL-05, T-UI-04 |
| FR-019 | no store; seal holds no wording | T-REV-03, T-SEAL-02 |
| FR-020 | `export-door.ts`; rebuild; digest check; Word and PDF | T-EXP-01, T-EXP-02, T-EXP-05, T-EXP-06, T-REV-02 |
| FR-021 | export entry before the file; refusals `access.denied` | T-EXP-04, T-EXP-03 |
| FR-022 | no AI text kept | T-REV-03 |
| FR-023 | `briefing-pack.body` field mode; AI switch (CR-F030-02) | T-MODE-01, T-MODE-02 |
| FR-024 | CON-11 failures → "From records" | T-FLT-01 |
| FR-025 | download only | T-EXP-06 |
| FR-026 | one request id through BFF only | T-TRACE-01 |
| FR-027 | `briefing-answer-key.ts`; isolation test | T-PACK-02, T-AKEY-01 |
| FR-028 | `sys-009.briefingLines` | T-PACK-02 |
| FR-029 | pack version; re-derive; screening | T-PACK-03, T-PACK-04 |
| FR-030 | `briefing-plan.json` minimums | T-PACK-01 |
| FR-031 | pages per §12.2 less drops; Preview | T-UI-01, T-UI-05, T-PIC-01 |
| FR-032 | keyboard, screen reader, widths, messages | T-AXE-01, T-KBD-01, T-SR-01, T-LAYOUT-01, T-WORDS-01 |
| FR-033 | `roleStep(create)`; `decideAction(export)` per record (G02-B) | T-EXP-03, T-REV-01, T-UI-07 |
| FR-034 | `loggedAsOneRead` at generate, review and export | T-ACC-01 |
| FR-035 | highest level; `restricted` marking (CR-F030-06) | T-EXP-02 |
| FR-036 | `linkOf` table (data-model §9) | T-UI-01 |
| FR-037 | `history-from-records.ts` | T-HIST-01 |
| NFR-001 | synchronous generate, bounded | T-SPEED-01 |
| NFR-002 | as FR-032 | T-AXE-01 |
| NFR-003 | CON-11 sandbox refusal unchanged | F-019 T-MODE-03 re-run |
| NFR-004 | offline | T-OFF-01 |
| SC-001 to SC-015 | as `test-strategy.md` "Success criteria to tests" | same |

**Not met here, named**:
- Story 5 scenario 6(b) (G02-B interim);
- FS-BRF-07 "every point opens its source" for issues, positions and assessments (F-022, and no assessment page);
- Story 2 in shipped behaviour while F-018's switch is off (DEC-F030-06).

## Architecture views

Context and container views, trust boundaries, data flows, and six sequences, each with its failure path (generate, records-only, AI line action, mark reviewed, export, meetings), are in `docs/architecture/architecture.md`:
- section **"31. F-030 briefing pack"**, added in this step;
- the §1 F-030 paragraph;
- two §3 processing-location rows.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml` 2.7.0 (`14193be7f1d5`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read the subject and linked records | SYS-006 | CON-08 (F-005) through F-006 | BFF + connector | "hub access rules applied"; "joins data from more than one system/table"; "Sensitive or higher, or ring-fenced" | Yes (records mock) | Evo-Sim, by a person | F-005; `briefing-bff.openapi.yaml` | §31 S1 |
| AI summary and insights | SYS-009 | CON-11 (F-019) `proposeBriefingLines` | BFF + connector | "hub access rules applied to the result"; "token audience other than the service"; "target throttles" | Yes (`mocks/assistant`; AST-14 added) | Evo-Sim, by a person, after OI-03 | `assistant-briefing-lines-port.md` (port 1.4.0) | §31 S1 |
| AI Suggestion log rows | SYS-006 | CON-08 log writer (F-020) | BFF + connector | "application-only permission" (the listed service writer) | Yes (records mock, RS-28a extended) | Evo-Sim, T-HAND-03 | F-005, F-020; CR-F030-04 | §31 S1, S3 |
| Access log, export and refusal events | SYS-011 | CON-13 (F-008 outbox) | BFF + connector (unchanged) | "application-only permission" | Yes | Evo-Sim | F-008 | §31 S5 |
| Own upcoming meetings, and the one event re-read at generate for a meeting pack (switch and opt-in on only) | SYS-021 | CON-03 (F-017) via F-018's gateway | BFF + connector | "token audience other than the service"; "hub access rules applied" (matching to register people) | Yes (calendar mock 3446) | Evo-Sim, by a person, after DEC-F018-27 | F-017 | §31 S6 |
| Sign-in | SYS-001 | CON-01 (F-004) | existing | existing | Yes (identity mock) | Evo-Sim | F-004 | existing |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: no new Graph scope or other permission. The calendar read uses F-017's approved delegated scope through F-018's gateway, and only when F-018's switch is on. `check_graph_scopes.py` is unaffected.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Pack page, Briefings page (browser) | radar React SPA; LIC-007 hosting | pack in memory only | the user's device; served from the workstation now, the UST Azure Australian region when F-011 hosts it | Yes |
| BFF briefing module, seal, Word and PDF writers | radar backend runtime; LIC-007 | up to restricted; nothing kept | as `services/bff` | Yes |
| CON-11, assistant mock | F-019 rows | ids out; synthetic in the mock | as F-019; loopback 3447 | Yes |
| SYS-009 Copilot Studio (sandbox, a person) | catalogue placeholder (NFR-AI-01) | ids out; lines back | **Not recorded** (F-019 OI-02) | Unknown: sandbox and live refused until recorded as Australia |
| Records and AI Suggestion log (SYS-006) | F-005 | as records; log general | Australia geography | Yes |
| Calendar (SYS-021, switch on only) | F-017 | general-personal | Microsoft; as F-017 records | As F-017 |
| Access log, outbox, SYS-011 | F-006, F-008 | security | as those features | Yes |
| Downloaded file | none | as the pack | the user's device | Outside the hub's control (R-30-02) |
| Generator, seeds, answer key | repository; F-003 | synthetic | workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data (manifest decision 4) |

## Access design

**Source**: FR-010, FR-014, FR-015, FR-033, FR-034; FS-ACC-01 to FS-ACC-10; F-006; F-019.

- **Who may generate**: any business role (F-006 `view` on business). Administrator roles are refused 403 on every route. The page shows nothing.
- **As the user**: every record read, every assistant call and the calendar read. The only service identities are the log writer (create only), the access-log writer and the outbox writer.
- **AI lines**: offered only when the role holds a `create` grant, AI is on and the mode is `suggest`. Candidates are allowed, eligible ids passing N1. Every citation is re-checked; one failure drops the whole line. N1 runs before any log row is written.
- **Hidden values**: the status rating only for column-profile holders, and never sent to the assistant. No other opinion value is ever read into a line.
- **Counts**: taken after access filtering (FR-037).
- **Review**: `create` grant; every AI line confirmed or removed; ≥ 1 source; sources re-read.
- **Export**: Reviewed per the seal; `decideAction(export)` for every id in `drawnOn` (G02-B interim: Engagers refused); sources re-read; the log entry written before the file.
- **Kept replies**: none of the pack. Idempotency keeps the request id only, and every repeat is decided afresh (P7).
- **Fail closed**: an unknown level counts as `restricted` for marking; an unknown scope or level fails N1; a missing access setting grants nothing (F-006).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Forged or replayed seal marks a pack Reviewed | HMAC, `oid`, expiry; each request decided afresh | T-SEAL-01 |
| Browser supplies wording the service did not produce | rebuild "From records"; digest match for AI | T-EXP-01 |
| AI line reveals a hidden record | candidates; re-check; whole line dropped; alert | T-AI-02 |
| AI log reveals a more restricted source (N1) | `isNoMoreRestricted` before asking and before writing | T-AI-05 |
| Executive or Engager exports by direct call | review needs create; export right per record | T-REV-01, T-EXP-03 |
| Hub keeps or sends a copy of the file | in-memory file, attachment, `no-store`; no store call | T-EXP-06 |
| File loses its marking | every page; highest level | T-EXP-02 |
| Record text rendered as markup | text only | T-UI-02 |
| Calendar read without opt-in or while switched off | switch and opt-in before any call | T-MEET-01, T-MEET-03 |
| Injection in a source changes the pack | data-only instructions; citations re-checked; nothing carried out | T-AI-11; T-HAND-02 |
| Real agent states opinion (residual R-30-01) | "AI draft" label; a person confirms each line; sources shown | T-HAND-04 (sandbox entry criterion) |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-06 **[Proposed]**: 2 minutes for 90% | bounded reads (section caps, paging); one assistant call bounded by 28 s | T-SPEED-01 (each subject once; ≤ 120 s) |
| SIM-MCK-14: 5-minute ready | the mocks load slightly larger seeds | T-PACK-03 |
| First-load budget 180,000 bytes | briefing pages lazy-loaded | F-010 `bundle-size.test.ts` re-run |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Assistant down, slow, throttled, bad data, breaker open | the whole pack from records, including history (FR-037); every other page | `MSG-AI-UNAVAILABLE` |
| AI switched off or mode Off | as above; nothing sent | `MSG-AI-OFF` |
| AI Suggestion log writer down | the pack from records; AI lines not shown; actions refused 503 | `MSG-AI-UNAVAILABLE` (lines); `MSG-HUB-UNAVAILABLE` (action) |
| Records store, access log or identity down | nothing partial | `MSG-HUB-UNAVAILABLE` (503) |
| Calendar down (switch on) | briefing from records | meetings section shows `MSG-HUB-UNAVAILABLE` |
| BFF restarted while a pack is open | — | `MSG-ENDED`; brief again |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (a person's time, not priced). Run cost in this build is **zero**: simulated mode uses no tenant and no licence, and CON-11 cannot leave simulated mode while no AI spend cap is in force (F-019 A-11). Three-year run cost attributable to F-030 in this build: **zero**, for that reason. One CON-11 call per pack begins only when a person enables sandbox (LIC-004, `held: to_confirm`, unit cost `<...>`). Detail and the cost owner's two questions: `cost-model.md`.
- **Proposed class** (finance confirms): build only, with no run line until F-019 OI-05.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics only (`briefing_lines_dropped` with counts by reason; `pdf_characters_replaced` with a count). AI query entries, export events and refusals go through the existing SYS-011 path.
- **Rollback**: revert the feature's merge commit. This removes, together:
  - the routes, the pages and the shared components;
  - the CON-11 operation and AST-14;
  - the RS-28a targets;
  - `isNoMoreRestricted`;
  - the `restricted` marking;
  - the field mode entry;
  - the generator slice.

  It restores the previous pack version and its seeds (then run `npm run generate`). There is no store, table, tenant or cloud resource change, and no data migration. AI Suggestion rows written in a simulated run disappear with the run. A partial rollback (keeping the pack, removing the pages) is not supported, because the seeds, the answer key and the tests move together.

## Decisions and waivers

Owners are roles. Under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles until 2027-03-31. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| ADR-F030-01 / DEC-F030-01 | (a) Pack seal: HMAC, ids and digests only, 8 hours, per-process key (spec OI-13). (b) Key from Key Vault before a second BFF instance | Architect; security lead; (b) tech lead | G3; (b) before F-011 runs two instances | Proposed |
| ADR-F030-02 / DEC-F030-02 | `proposeBriefingLines` sends ids only; F-019 FR-015's rule read for this operation as "no content, ids of records the user may open" (spec OI-02) | Architect; **security lead** | G3 | Proposed |
| DEC-F030-03 (G02-A) | **Conflict with approved FR-012 ("written as the signed-in user"), reported, not accepted.** The coordinator's ruling was to make the design follow FR-012. It cannot: the constitution (P6) outranks the spec, F-020's merged control (ADR-F020-05, RS-28a, T-SBX-03) refuses a user-token write, and FR-012's own way (OI-11's schema change) is an owner decision (`review/G02-plan-conflicts.md`, "Why the design cannot follow FR-012"). The plan is **built on the interim** only so work can proceed: F-020's log writer, create only, after the signed-in user's create check, the row attributed to that user, OI-11's schema change not needed. FR-012 is **not** marked met | **Security lead** with product owner | G3 | **Open** (not accepted) |
| DEC-F030-04 (G02-B) | Engager export: F-006 as enforced (`own-saved-view`, so refused); Story 5 sc. 6(b) not met; the answer key expects `refused`. **Product owner ruling, 15 Dec 2026: accepted as not met in this feature. Known gap**; the spec edit is raised at the next spec change; nothing is built now | **Security lead** with product owner | G3 | **Decided (known gap)** |
| ADR-F030-03 / DEC-F030-05 | Word through F-027's `docxOf`; PDF through an in-house `pdfOf`; `restricted` marking (CR-F030-06) | Architect | G3 | Proposed |
| DEC-F030-06 | Story 2 built now, behind F-018's calendar switch and opt-in; with the shipped switch off, no calendar is read and no meeting listed. Alternative: defer Story 2 until DEC-F018-27 | Product owner; security lead (the switch is F-018's DEC-F018-27) | G3 | Proposed |
| DEC-F030-07 | Field mode `briefing-pack.body` in `AI_ENABLED_FIELDS` (CR-F030-02) | Tech lead | G3 | Proposed |
| ADR-F030-04 / DEC-F030-08 | AI Suggestion row shape for briefings (data-model §8); RS-28a targets (CR-F030-04) | Architect; security lead | G3 | **Open** (rests on DEC-F030-03; the row is `general` only because N1 has been applied to its `sources`, so N1 must not be dropped) |
| DEC-F030-09 | N1 reading of "no more restricted" (research R-07; G2 pack note 6) | **Security lead** | G3 | Proposed |
| DEC-F030-10 | Pack version: the next free minor after the base at rebase (2.31.0 if the base is 2.30.0); read from `BASE_PACK_VERSION`, never hard-coded | Coordinator | Before implement; G5 | Proposed |
| DEC-F030-11 | P-01: 14 days ahead; at most 50 meetings | Product owner | G3 | Proposed (confirms spec P-01) |
| DEC-F030-12 | F-028's assistant configuration unchanged; briefing instructions in `connectors/assistant/instructions/briefing-lines.md` 1.0.0 (spec OI-05, NFR-AI-10). **[Confirm]**: whether the real agent needs a topic for `srih.briefingLinesRequest` (as F-020's capture event) | Architect; a person confirms | G3; [Confirm] before the first sandbox run | Proposed; [Confirm] open |
| DEC-F030-13 | Untagged PDF acceptable for the MVP, with Word as the accessible format (the interim); otherwise reopen ADR-F030-03 option 2. **Product owner ruling, 15 Dec 2026: accepted for now.** Word is the accessible format; the PDF says it is not tagged. A tagged PDF is a follow-up **before G7**, not before G4 | Product owner | Follow-up before G7 | **Decided** (follow-up open) |
| DEC-F030-14 | Contract parse and lint not run at plan (permission; Spectral not installed). GTE-ARCH-03 **not** marked passed. The first implement task parses and validates every new and changed contract file (T-CTR-02); a person runs the lint | Tech lead | First implement task (parse); G5 (lint) | **Open** |
| DEC-F030-15 | Tasks stage: 40 tasks or fewer (coordinator cap, as F-028 DEC-F028-10); no task edits `spec.md` after G3 | Product owner | G4 | Proposed (assumption) |
| DEC-F030-16 | Message wording (`briefing-page-ui.md` §4), Year 8, reviewed at G5 | Product owner | G3; G5 | Proposed |
| DEC-F030-17 | **Seal size and pack caps** (plan review pass 1, blocking item 1; FR-018). (a) Digest = first 32 hex characters of SHA-256 (the payload is HMAC-covered). (b) Each record id once, in `drawnOn`; lines point to it by index. (c) Caps from the arithmetic in research R-15 and data-model §6: ≤ 160 lines, ≤ 10 citations a line, ≤ 350 records, ≤ 8 AI lines; the one table of caps is data-model §3. **(c) depends on the owner's choice at DEC-F030-19**: it departs from the spec edge case "A very long pack" and FR-006, so it is interim, not settled. (d) `Seal.maxLength` 61,000 (worst case 60,807); the signed seal's length is checked after signing: cut further or refuse 503, never over 61,000 (margin 193; JSON escapes can exceed the 4,000 header estimate). (e) At the cap generate cuts in a fixed order, sets `notShown`, adds `pack-shortened`; never returns an oversize seal. (f) Body limits 4,000 / 70,000 / **100,000**: **Reviewer note**: the feedback listed CR-F030-07's 600,000 for export as a limit to align; it was set for 200 AI lines, and CON-11 returns at most 8, so the aligned figure is 100,000 (seal 61,000 + 8 texts × about 4,090 = 93,820). The reviewer can restore 600,000 at no cost to the seal. (g) `lineId` not in the seal: 400 `field lineId` (the seal is signed, so it is a caller error). (h) AI citations per line 1 to 10 in CON-11's reply (was 1 to 20; the operation is new in this feature). (i) A count line cites at most 10 records; the export right is also checked for every record it counted, from the records the service re-reads at export. (j) T-SEAL-04 is the old T-SEAL-03 (restart); T-SEAL-03 is now the over-size test. **Needs the owner's eye**: (i), because `drawnOn` no longer lists every counted record | Architect; security lead for (i) | G3 | Proposed |
| CR-F030-01 to CR-F030-09 | Additive changes to F-003, F-005, F-006, F-013, F-014, F-019, F-020, F-027, F-043, F-048, F-051 artefacts | Architect (G3); each owner accepts at G5 | G3, G5 | Proposed |
| DEC-F030-19 | **Pack caps depart from the spec** (plan review pass 2, blocking). Edge case "A very long pack" (SF1-F030: "no stored-length limit applies; every line is shown and exported, and none is cut without saying so") and FR-006 ("exactly what the table gives") against the caps of 160 lines, per-section caps 6, 20, 15, 15, 15, 20, 45 and 24, 10 citations a line and 350 records. The caps are **interim**. Options: (1) accept the caps and amend the edge case at the spec gate; (2) choose another design (see `review/G02-plan-conflicts.md` item C). If (1), `BRF-LONG-01` expects the cut result; if (2), T-SEAL-03 is rewritten. The seal arithmetic is unchanged | Product owner with architect | Spec gate (next spec change); before G4 for the test expectation | **Open** |
| OI-F030-03 | Documents as briefing sources (roadmap note from F-024). **Product owner ruling, 15 Dec 2026: no.** The spec stays as written; documents are not briefing sources in this feature | Product owner | — | **Closed** |
| Spec OI-01, OI-03, OI-04, OI-06 to OI-09, OI-14, OI-F030-01, OI-F030-02 | As spec | As spec | As spec | **Open** |
| Spec OI-02, OI-05, OI-11, OI-13 | Addressed by ADR-F030-02, DEC-F030-12, ADR-F030-04 (OI-11 not needed if G02-A goes as interim), ADR-F030-01 | As above | G3 | **Addressed** (approval is G3's) |
| Spec OI-10 | Design system §12.2 is on the base (F-051 merged) | — | — | **Closed** (Observed) |
| DEC-F030-18 | **Meeting packs** (E12-1): one assistant call per pack, `subjectKind` `meeting`, `subjectId` the uuid v5 of the event id, `inviteeIds` ≤ 50; the event is re-read once at generate behind the switch and opt-in; the log row's target is the invitee of the line's first citation; the mock seed is matched on the uuid v5. The first draft left this undefined | Architect | G3 | Proposed |
| E-reviews | E09 (AI) and E12 (integration) **run in plan revise 1** (`reviews/E09-ai-feature-safety-review.md`: 0 blocking; `reviews/E12-integration-connector-review.md`: 1 blocking, fixed by DEC-F030-18, rest fixed or noted). E02 and E03 ran at pass 1 (`reviews/plan-review.md`). E04, E07, E14, and the open E12-5 and E12-6, are **not run, for the approver** (the contract lint and GTE-ARCH-03 stay with the first implement task, DEC-F030-14) | Coordinator | Before G3 approval (E04, E07, E14) | E09, E12 done; others **Not run** |
| NFR-AI-11, NFR-AI-12 / MS-29 | AI approvals | Product owner; client | G7 | **Open**, flagged |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Six routes | FR-001, FR-002, FR-011, FR-012, FR-018, FR-020 | Fewer routes would put review or export logic in the browser (FR-018) |
| Pack seal | FR-018, FR-019, FR-020 | Cache (a store, FR-019); trust the browser (FR-018) |
| `proposeBriefingLines` | FR-010, FR-016, FR-023 | `askQuestion` with names (FR-015); record text sent (needless content) |
| `isNoMoreRestricted` | FR-010, FR-012 (N1) | A level-only check (leaks across scopes) |
| In-house PDF writer | FR-020 | A PDF package (dependency, ADR, licence review) |
| Fixed line templates | FR-006, FR-020 (rebuild and compare) | Free text (cannot be compared at export) |
| Three shared components | FR-031 (§12.2), plan-context rule 4 | Page-local markup (later features would copy it) |
| Generator slice | FR-027 to FR-030 | Hand-written fixtures (forbidden) |

Not added: a store, a table, a cache, a queue, a package, a document source, a records-only export option (OI-14), a message guard (FS-R2-21), a saved-pack list (FR-019), an issue page (F-022), a second calendar switch. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Agent context update

The Spec Kit step that updates an agent context file (`CLAUDE.md`, `AGENTS.md`) was **skipped**: those files are human-owned (AGENTS.md "Files that are never yours to write").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | G2-approved 2026-12-15 | `9d5442aed7e6` |
| `specs/030-one-click-briefing-pack/clarifications-pending.md` | pass 2 | `f2b442f526ad` |
| `specs/030-one-click-briefing-pack/review/spec-feedback-1.md` | 2026-12-08 | `ae3b36b89d89` |
| `specs/030-one-click-briefing-pack/review/spec-feedback-2.md` | 2026-12-08 | `e1ba84bc9586` |
| `specs/030-one-click-briefing-pack/reviews/spec-review.md` | pass 3 | `b9c13d27cad5` |
| `governance/approvals/030-one-click-briefing-pack/G2.yaml` | 2026-12-15 | `7b224f2c1301` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `docs/roadmap.md` | base at 2026-12-15 | `0d58c808e89a` |
| `features.yml` | draft backlog | `3b3e0837f49a` |
| `package.json` (observed only) | merged | `38ead6532dab` |
| `design/design-system.md` (§12.2, §12.5) | version 2, merged F-051 | `0097c4b8a628` |
| `specs/028-ask-in-plain-english/plan.md` | merged F-028 | `4837be19cbd0` |
| `specs/028-ask-in-plain-english/data-model.md` | merged F-028 | `f40449aded7c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | 1.2.0 | `00a9ffc391d1` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` | 1.3.0 delta | `69f763748a0a` |
| `specs/020-ai-capture-inbound/plan.md` | merged F-020 | `52dc3b520f06` |
| `assistant/hub-assistant.configuration.yaml` (observed only) | 1.0.0 | `a4be4f5454d3` |
| `connectors/assistant/port.ts` (observed only) | merged | `47bb4051df94` |
| `packages/access-model/role-rights.ts` (observed only) | merged | `d58a826deef9` |
| `packages/access-model/visibility.ts` (observed only) | merged | `a3c664693b83` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` (observed only) | merged | `480c2e12364a` |
| `mocks/record-store/ai-suggestion-log-rule.ts` (observed only) | merged F-020 | `55630b77ae19` |
| `services/bff/src/assistant/ai-enabled-fields.ts` (observed only) | merged | `ceb2e22cdf56` |
| `services/bff/src/reports/export-content.ts` (observed only) | merged F-027 | `4af2d990a001` |
| `services/bff/src/reports/ooxml/docx.ts` (observed only) | merged F-027 | `8447298c5598` |
| `services/bff/src/reports/export-routes.ts` (observed only) | merged F-027 | `764a501f83ee` |
| `services/bff/src/capture/calendar-matching-switch.ts` (observed only) | merged F-018 | `880c17093a00` |
| `apps/web/src/shared/records/QuickLinkRow.tsx` (observed only) | merged | `28c8c1f4161b` |
| `data/synthetic/config/pack.json` (observed only) | 2.30.0 | `f6556eb2685b` |
| `docs/architecture/architecture.md` | before this change: commit `a9ec1a36` | changed in this step (G3 pack §1) |

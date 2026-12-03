# Implementation Plan: Web App Shell

**Branch**: `sdd/F-010` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md) (G2-approved, `f8d8e959c8ae`)

**Input**: Feature specification from `specs/010-web-app-shell/spec.md`

Labels: **Source** (with ID), **Assumption**, **Proposal**. Everything this plan chooses is a **Proposal** until
the architect approves G3. Points a person must decide are in "Decisions for G3" with an owner and a gate;
none is marked decided here.

## Summary

**Source**: F-010 FR-001 to FR-031, SC-001 to SC-008; decisions D1 to D5; P1 to P3 accepted; G2 approval notes
1 to 5. The shell is the frame every screen sits in: a Header (logo, app name, status strip with the
"SIMULATED DATA" marker, user menu), a left navigation of the 15 FS §9.3 items filtered by the user's FS §2.2
roles, a page area (title, role filter place, content) and a footer. It replaces F-004's `SignedInHome`.

Technical approach (research.md): the backend maps the user's hub groups to role names from a new profile
setting and returns them in `GET /api/me` 1.1.0, with its environment mode (ADR-F010-01); an account whose
groups grant no role (the board-reader group) is refused by the backend. The web app needs no new package:
History-API routing over a fixed catalogue, Teams host and theme read from the tab address (ADR-F010-03),
FS §9.2 design tokens in a new shared package with a contrast report (ADR-F010-04), and a fail-safe marker
rule that hides the marker only when both the web app and the backend say `live` (R-06). The pack generator
gains a shell answer key and one membership change so every role has a single-role account (R-04, R-11).

## Technical Context

| Item | Value |
|---|---|
| **Language/Version** | TypeScript 5.9.3, strict mode; Node.js 24.18.0, npm 11.16.0 (`package.json` `engines`) |
| **Primary dependencies** | Existing only, pinned exactly in `package.json`: `react` 19.3.1, `react-dom` 19.3.1, `@azure/msal-browser` 5.30.0, `@azure/msal-react` 5.8.3, `vite` 7.3.8, `@vitejs/plugin-react` 5.2.0, `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19. **No new package** (ADR-F010-03, ADR-F010-04) |
| **Storage** | None persistent. Browser: `localStorage` `srih.privacyNoticeSeen` (`yes`), `sessionStorage` navigation choice and Teams values (data-model.md 3.3). Repository files: seeds, answer keys. No Dataverse, SharePoint or cache (P20) |
| **Testing** | Vitest 4.0.15; React Testing Library 16.3.3 with jsdom 31.0.1; Playwright 1.65.1 with `@axe-core/playwright` 4.14.1. See [test-strategy.md](./test-strategy.md) |
| **Target platform** | Current Edge and Chrome (NFR-UX-02), and a Teams tab (test host by address values); developer workstation and CI runner in simulated mode. Hosting in Azure (Australian region) is F-011 |
| **Project type** | Web app frame + backend change + design-token package + data generator extension |
| **Performance goals** | p95 page load ≤ 3 s (NFR-PERF-02); LCP ≤ 2.5 s, input response ≤ 200 ms (NFR-PERF-11, FE-32); bundle budget DG-08 |
| **Constraints** | No live mode (FR-011); no new direct call; no secret or group id in the browser; no class component except one error boundary (DG-07); every colour from a token (FE-26) |
| **Scale/scope** | 15 navigation items in 5 groups; 9 roles; 5 page kinds; 3 widths + 320 px; 3 themes; 70 seeded accounts (45 Evo-Sim, 25 Gov-Sim) |

Commands (exact; existing unless marked new or changed):

| Purpose | Command |
|---|---|
| Build | `npm run build` |
| Test (unit, component, contract, integration) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security and governance scan | `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py`; secret scanning in CI (F-001) |
| Generate pack, seeds and answer keys | `npm run generate` (the generator now also writes `answer-key/shell-answer-key.json`) |
| Validate pack | `npm run validate` |
| Start mocks and backend | `npm run start:local -- --profile tests/fixtures/environment-profiles/simulated.json` |
| Start the web app | `npm run dev:web` |
| End-to-end and accessibility | `npm run test:e2e` |
| Contrast report (new) | `npm run tokens:contrast` → `tsx packages/design-tokens/write-contrast-report.ts` |
| Performance (new) | `npm run test:perf:shell` → `playwright test --config tests/performance/playwright.shell.config.ts` |
| Generate web API types (changed path) | `npm run generate:api-types` → `openapi-typescript specs/010-web-app-shell/contracts/bff-me.openapi.yaml -o apps/web/src/shared/api/bff-types.ts` |

## Constitution Check

Every principle, its gate control from `governance/gates/gate-catalogue.yaml` (2.7.0, `06b04dc70974`), and where
the evidence is. "Pending" names a decision in "Decisions for G3"; nothing is passed by narrative.

| Principle | Control | Status | Evidence |
|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (design) | "Requirements traceability" (every FR in number order, every SC); task-and-test coverage checked at G4 by `check_traceability.py` |
| P2 Readable by the pair | GTE-READ-01 | Pass (design) | Small single-purpose modules ("Project structure"); pure decision functions (`decideRoute`, `allowedItemKeys`, `isSimulatedDataMarkerShown`, `rolesHeldBy`); glossary-style names from data-model.md; E06 at G5 |
| P3 Simplest solution | None in catalogue | Pass | "Simplicity check": no router, no Teams library, no component or state library, no new endpoint |
| P4 Boundaries | GTE-ARCH-01, GTE-INT-05 | Pass (design) | Web app calls only the backend (and F-004's listed sign-in call); no new direct call ("Integration decisions"); dependency-cruiser rules unchanged and still apply |
| P5 Contracts first | GTE-ARCH-03 | Pass (design) | `contracts/bff-me.openapi.yaml` 1.1.0, `environment-profile.schema.json` 1.1.0, `shell-answer-key.schema.json`, `design-tokens.schema.json`, `contrast-report.schema.json`, `shell-ui.md`; tasks write contract tests before code |
| P6 Identity and security | GTE-SEC-01, GTE-SEC-02, GTE-SEC-03, GTE-SEC-04 | Pass (design) | No new scope or permission (`check_graph_scopes.py`: 0 problems, Observed this session); no secret in the browser (T-09); [threat-model.md](./threat-model.md) covers TB2 (changed), TB7, TB8 (new) (GTE-SEC-03) |
| P7 One access rule | GTE-RF-01 | Pass (no record surface) | The shell shows no business record (spec flag); refused and not-found pages reveal nothing (T-02); the backend, not the browser, refuses an account with no role (ADR-F010-01). No D14 needed (spec flag "adds a surface": No) |
| P8 Privacy and AI | GTE-PRV-01 | Pass (design) | No AI. Privacy notice on first use (NFR-PRV-06); LINDDUN table in threat-model.md §3. No D12 needed (spec flags: no scoring, no opinion, no outside send). REG-003 candidate for the compliance owner |
| P9 Australia | GTE-RES-01 | Pass (design) | "Processing location": no new component, region or service; `check_residency.py` passed (Observed, 0 region problems) |
| P10 Test first, synthetic data | GTE-TEST-01, GTE-DATA-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (design) | test-strategy.md: a failing test per requirement before code; every user comes from the seed; answer key generated (FR-025 to FR-027) |
| P11 Clear failure | None in catalogue | Pass (design) | "Failure behaviour": backend down, page fault, storage blocked, bad settings |
| P12 Performance | GTE-PERF-01 | Pass (design); bundle budget **Pending** DG-08 | [nfr-verification-plan.md](./nfr-verification-plan.md); performance test R-13 |
| P13 Accessibility | GTE-A11Y-01 | Pass (design) | axe on every page kind, width and theme; keyboard walk; contrast report (R-08, R-14). Independent audit: OI-01 (not this feature) |
| P14 Cost | GTE-COST-01 | Pass | [cost-model.md](./cost-model.md): $0 new; cost owner tech lead |
| P15 Approved technology | GTE-ARCH-04 | Pass | No new package; React, Vite, MSAL, Vitest, Playwright, axe were approved by F-004 ADR-004 and are pinned |
| P16 Client-neutral | GTE-ARCH-02 | Pass (design) | App name, logo, footer content, navigation table, group-to-role mapping and token overrides are profile settings (ADR-F010-02); placeholders marked |
| P17 Artefacts current | None in catalogue | Pass | `docs/architecture/architecture.md` F-010 section added in this step; ADRs and CR in `architecture/` |
| P18 Connector and mock | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Not applicable | No connector is used or added; SYS-001 is reached only through F-004's sign-in and backend (spec flag). Identity mock reused |
| P19 Nothing leaves | GTE-INT-04 | Not applicable | Nothing is sent outside the organisation (spec flag) |
| P20 Authoritative records | GTE-ARCH-02 | Pass | No store; the shell keeps no copy of any record |
| Part B Art. 4 (agents use approved tools) | GTE-AGT-01 | Not affected | This plan adds no agent, model or server |
| Part B Art. 2.4 (human-owned files) | GTE-AGT-02 | Pass (design) | No task writes a human-owned file; the dependency-cruiser rule and CI changes are proposals for a person (DG-10, `pipeline/proposed/`) |

**Post-design re-check**: same result. Open items that keep a row from a plain "Pass" are DG-08 (bundle budget)
and the decisions DG-01 to DG-07 that the design rests on; each has an owner and a gate. No waiver is proposed.
DG-07 (one class component) is a reading of standard FE-03, not a constitution breach.

## Cross-feature dependencies

| Feature | What F-010 consumes | What F-010 needs that it does not provide |
|---|---|---|
| **F-004 Sign-in with Entra ID (declared dependency)** | MSAL client (`shared/direct/msal-client.ts`), `useSignIn`, `useSessionTimeout`, sign-out, sign-in messages and pages, `BffClient`, `GET /api/me` and its token checks (`decideAuthOutcome`), the profile loader, the identity mock, the identity seed and its generator, the seed review check, `vite.config.ts` settings allow-list | (1) Role names: `/api/me` 1.0.0 has group ids only → `/api/me` 1.1.0 (ADR-F010-01, CR-F010-01). (2) Profile sections for the shell and the mapping → profile 1.1.0 (ADR-F010-02). (3) A single-role Relationship Owner account → one membership change (R-04). F-010 makes these as **new contract versions in its own folder** and **extensions of F-004's code**; no F-004 spec artefact is edited |
| F-006 Access model (not planned yet; D2 names it the owner of the mapping) | Nothing yet | The group-to-role mapping does not exist. F-010 creates the setting `identity.hubGroupRoles` and the pure `rolesHeldBy` (DG-02); F-006 takes both over and adds permissions behind roles. Raised for the next replanning |
| F-003 / F-048 Synthetic pack | `generate-pack.ts`, `canonical-json.ts`, invented name lists, pack-version rule | Nothing missing; pack 2.2.0 → 2.3.0 |
| F-011 Azure hosting | — | The static host must serve `index.html` for unknown paths (R-05) and set the Content Security Policy (FE-23). Raised for F-011 |
| F-018 Teams | — | The tab's content address must carry `?host=teams&theme={theme}&page={subEntityId}` (R-09); Teams SSO, the package and live theme events are F-018's (OI-02, G2 note 4) |
| F-013, F-015, F-028, F-032, F-034 | — | They fill the shell: page components (`built: true`), the role filter place (F-015), header controls (F-028 search and Ask, F-018 capture count, F-032 notifications), Admin and audit pages (F-034) |
| F-027 Power BI | — | Reuses `packages/design-tokens/` for the Power BI theme |

**New shared modules, named for later features**: `packages/design-tokens/` (FS §9.2 tokens, pairs, contrast);
`apps/web/src/shared/shell/` (`navigation-catalogue.ts`, `route-decision.ts`, `allowed-items.ts`, `routing.ts`,
`environment-mode.ts`, `teams-host.ts`, `shell-messages.ts`, `EmptyState.tsx`, `PageMessage.tsx`);
`services/bff/src/auth/hub-roles.ts` (`rolesHeldBy`, F-006 takes it over); `data/synthetic/shell/` (shell answer
key generator).

## Project Structure

### Documentation (this feature)

```text
specs/010-web-app-shell/
├── plan.md                    # this file
├── research.md                # R-01 to R-16
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── bff-me.openapi.yaml                 # GET /api/me 1.1.0 (+ health), supersedes F-004 1.0.0 in use
│   ├── environment-profile.schema.json     # profile 1.1.0
│   ├── shell-answer-key.schema.json
│   ├── design-tokens.schema.json
│   ├── contrast-report.schema.json
│   └── shell-ui.md                         # UI contract: addresses, regions, keyboard, widths
├── architecture/
│   ├── ADR-F010-01-api-me-roles-and-mode.md
│   ├── ADR-F010-02-profile-schema-1-1-0.md
│   ├── ADR-F010-03-routing-and-teams-without-new-packages.md
│   ├── ADR-F010-04-design-tokens-package.md
│   └── CR-F010-01-api-me-and-profile-1-1-0.md
├── threat-model.md            # D04
├── nfr-verification-plan.md   # D05
├── test-strategy.md           # D07
└── cost-model.md              # D13
```

No connector specification (D11) or mock specification (D15): no connector or mock is added. No D12 or D14:
the spec's governance flags do not call for them (Constitution Check P7, P8).

### Source code (repository root)

```text
apps/web/
├── index.html                               # CHANGED: lang, title set at run time
├── public/assets/srih-placeholder-logo.svg  # NEW neutral placeholder logo (no real brand)
├── vite.config.ts                           # CHANGED: copies mode (unchecked) and shell; checks navigation rows; sets the local preview header CSP frame-ancestors (T-19, DG-15)
└── src/
    ├── main.tsx                             # CHANGED: applies tokens before first render
    ├── app/App.tsx                          # CHANGED: status strip on sign-in pages; signed in → Shell
    ├── features/sign-in/components/SignedInHome.tsx   # REMOVED (replaced by the shell, D2)
    ├── features/shell/
    │   ├── components/   Shell, Header, StatusStrip, UserMenu, Navigation, BottomBar, MorePanel,
    │   │                 PageArea, Footer, PrivacyNotice, CommandPalette, PageErrorBoundary,
    │   │                 HubUnavailable; pages/ HomePage, NotReadyYetPage, RefusedPage, NotFoundPage
    │   └── hooks/        useShellSession, useCurrentPath, useNavigationCollapse, usePrivacyNotice,
    │                     useCommandPaletteShortcut
    └── shared/
        ├── shell/        navigation-catalogue.ts, allowed-items.ts, route-decision.ts, routing.ts,
        │                 environment-mode.ts, teams-host.ts, shell-messages.ts, refused-message.ts,
        │                 browser-marks.ts, shell-user-view.ts, EmptyState.tsx, PageMessage.tsx
        ├── theme/apply-tokens.ts            # NEW: merged tokens → CSS custom properties
        ├── config/web-settings.ts           # CHANGED: environmentMode, shell, buildVersion; no group id
        ├── SimulatedDataMarker.tsx          # CHANGED: shown by the fail-safe rule, used by StatusStrip
        ├── design-tokens.css                # MIGRATED to FS §9.2 names; layout and print rules
        └── api/bff-types.ts                 # REGENERATED from bff-me.openapi.yaml

packages/design-tokens/                      # NEW shared module
├── tokens.ts  token-pairs.ts  contrast.ts  write-contrast-report.ts  index.ts  README.md

services/bff/src/
├── auth/hub-roles.ts                        # NEW pure: rolesHeldBy(hubGroups, hubGroupRoles)
├── auth/auth-decision.ts                    # EXTENDED: step 9 no_hub_role
├── api/me-route.ts                          # EXTENDED: roles, environmentMode
└── config/environment-profile.ts            # EXTENDED: schema 1.1.0 path; hubGroupRoles and navigation checks

data/synthetic/
├── config/directory.json                    # EXTENDED: fsRoleRow per persona; regulatory-manager → relationship-owner
├── config/shell.json                        # NEW: profilePath for the navigation setting
├── directory/directory-labels.ts            # EXTENDED: reads FS §2.2 role cells
├── directory/generate-directory.ts          # EXTENDED: identity outcome uses roles (board reader → not_allowed)
├── directory/directory-checks.ts            # EXTENDED: shell-coverage check
├── shell/generate-shell-answer-key.ts       # NEW
├── answer-key/shell-answer-key.json         # GENERATED
└── seeds/*, answer-key/identity-answer-key.json, directory/generation-log.json   # REGENERATED (pack 2.3.0, GEN-004)

tests/
├── unit/shell/, unit/design-tokens/, unit/synthetic/shell-answer-key.test.ts
├── contract/f010-contracts.test.ts
├── integration/f010-no-hub-role.test.ts
├── e2e/shell-*.spec.ts
├── performance/playwright.shell.config.ts, shell-pages.perf.spec.ts
└── fixtures/environment-profiles/           # simulated.json, sandbox.json → 1.1.0; NEW second-brand.json,
                                             # web-mode-missing.json, web-mode-unrecognised.json, web-mode-sandbox.json

pipeline/proposed/ci-f010-additions.yml, F-010-handoff.md   # NEW: CI steps for a person to install
package.json                                 # CHANGED scripts: tokens:contrast, test:perf:shell, generate:api-types
```

**Structure decision**: extend F-004's web app and backend (FE-01, BE-03). Frame UI in `features/shell/`;
pieces other features reuse in `shared/shell/` (FR-015). Tokens in `packages/` like `canonical-model`.

## Architecture views

The context and container views, trust boundaries and text sequences (with failure paths) are in
`docs/architecture/architecture.md`, section "F-010 web app shell", updated in this step. Container view
(Mermaid):

```mermaid
flowchart LR
  user([Hub user]) -->|browser or Teams tab| web[Web app shell<br/>apps/web]
  web -- "TB1 sign-in (F-004, direct)" --> idp[(Identity service<br/>SYS-001 / identity mock)]
  web -- "TB2 GET /api/me 1.1.0" --> bff[Backend-for-frontend<br/>services/bff]
  bff -- "TB3 public keys (F-004)" --> idp
  prof[[Environment profile 1.1.0]] -- "TB7 build: mode, shell" --> web
  prof -- "start: hubGroupRoles" --> bff
  tok[[packages/design-tokens]] -- build --> web
  teams[Teams tab address] -- "TB8 host, theme, page" --> web
  gen[Pack generator] --> ak[(shell answer key<br/>test only)]
```

## Integration decisions (IA-01)

| # | Touchpoint | Target (`SYS-…`) | Connector | Pattern | Matrix answer (IA-01) | Mock exists? | Sandbox | Contract | Sequence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Web app → `GET /api/me` 1.1.0 | Hub backend | n/a | BFF | Hub rule applied (hub group, hub role) | n/a (identity mock behind the backend) | n/a | `contracts/bff-me.openapi.yaml` | architecture.md "F-010 shell opening" |
| 2 | Web app sign-in | SYS-001 | None (platform) | Direct, F-004's listed call, unchanged | F-004 plan row 1 | Identity mock (F-004) | Person, F-004 | F-004 `identity-mock.openapi.yaml` | F-004 sequences |

### Direct calls (NFR-INT-06)

No new direct call. The only direct call stays F-004's sign-in (SIM-DIR-01), in
`apps/web/src/shared/direct/`. The end-to-end request log test from F-004 (only the web app's origin and the
trusted issuer) is extended to every shell page.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| (none new) | — | — | — | — | — |

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Web app shell (static files, runs in the user's browser) | Radar frontend (React, Vite) | general, general-personal (own name) | Hosted by F-011 in an Australian region; runs on the user's device | Yes (host) |
| Backend `/api/me` | Radar backend (ADR-001 of F-004) | general, general-personal | Developer workstation / CI now; Australian region via F-011 | Yes |
| `packages/design-tokens` | Repository code | public | Build time only | n/a (no data) |
| Shell answer key, seeds | Repository files | general-personal (invented people) | Repository; CI runner (F-001) | Assumption: CI runners hold synthetic data only (F-004) |
| Browser marks | User's browser | none personal | User's device | n/a |

## Access design

- No surface where a record can be seen is added (spec flag). The shell shows the user's own name and roles.
- The navigation hides what a role cannot use; it is never the control (FR-007, FE-14, FS §9.8). The backend
  refuses accounts with no hub role (ADR-F010-01, step 9). Later business endpoints are checked by F-006.
- Route decision (`decideRoute(path, roles, catalogue, navigationSetting)`, pure): `/` → `home`; exact item path
  → `refused` if not allowed, else `not_ready_yet` while `built: false`; item path + `/…` → `refused` if not
  allowed, else `not_found`; anything else → `not_found`. It never calls the backend, so the answer cannot vary
  with whether a record exists (FR-030, T-02).
- Refused message names the role(s) from the item's setting row: one role → "It needs the role X."; several →
  "It needs one of these roles: X, Y or Z." (G2 note 2; data-model.md 4).

## Web app design

- **Opening** (Story 1, FR-012): F-004's route guard stands. After `GET /api/me` 200, `useShellSession` builds a
  `ShellUserView` (`displayName`, `roles` only, T-04) and the allowed items; the shell renders. On page load
  the web app calls `/api/me` (F-004 behaviour). **Call pattern (plan feedback 1, item 2)**: `/api/me` is
  called (a) at sign-in; (b) when the window regains focus, but only if the last answer is 60 seconds old or
  more (`useShellSession` keeps the time of the last answer; at most one call per 60 seconds); (c) once more
  when a later call is refused with 401 or 403, to confirm the sign-in state. It is **not** called on a page
  move: a page move is a route decision in the browser. This keeps users who share one address well under the
  per-address limit (120 requests per minute, `backend.rateLimit`). Each answer refreshes `environmentMode`.
  If a call fails with no answer or 503, the whole shell is replaced by `HubUnavailable` (no name, role or
  navigation; nothing saved or queued); **Try again** repeats the call, and not before `Retry-After` after a
  429. 401/403 follow F-004 (sign-in page or not-allowed message); a session time-out follows F-004 (Story 6
  scenario 6). Reviewer note: FR-012 and the spec edge case "stops answering later: the next page move shows
  Story 6 scenario 1" read as if the check happens at a page move. With this pattern the message shows at the
  next `/api/me` call (at most about a minute after the window regains focus) or when a later call fails; a
  page move alone makes no call. The spec is G2-approved and is not edited here; DG-14 asks the product owner
  to accept the reading.
- **Marker** (FR-010, FR-011, G2 note 1): `isSimulatedDataMarkerShown(settings.environmentMode,
  user?.environmentMode)`; `StatusStrip` renders it inside the Header, alone at the top of F-004's sign-in
  pages, and in the Teams slim bar. Print style keeps it. No control hides it.
- **Navigation** (FR-006, FR-023): catalogue order; `aria-current="page"` and a non-colour mark on the current
  item (FR-021); collapse choice in `sessionStorage`; icons-only 768–1199; bottom bar under 768 with Home and
  More (More opens `MorePanel`).
- **Page change** (FR-020): `history.pushState`, then the tab title becomes "{page} – {appName}" and focus moves
  to the `h1`.
- **Fault containment** (FR-014): `PageErrorBoundary` (the one class component, DG-07) wraps the page area only.
- **Privacy notice** (FR-022): modal `<dialog>` on first sign-in on the browser; **I understand** writes the mark;
  if `localStorage` is unavailable the notice shows at every sign-in (fails toward showing).
- **Command palette** (FR-029): R-16.
- **Teams** (FR-028): R-09; `teams-host.ts` reads and checks the address values once.
- **Tokens** (FR-017 to FR-019): `apply-tokens.ts` merges the package set for the theme with the profile
  overrides and sets each CSS custom property with `style.setProperty` (T-08).
- **Settings in the build** (R-07): `pickWebSettings` adds `environmentMode` (raw), `shell`, `buildVersion`
  (`SRIH_BUILD_VERSION`, default `local`); the build stops with a plain message if the navigation rows do not
  match the catalogue. It never copies `hubGroupIds` or `hubGroupRoles` (T-09).

## Backend design (changes to F-004's order)

Steps 1 to 8 are F-004's ("Backend design" of F-004's plan). New step 9, in `decideAuthOutcome`: the caller's
roles are `rolesHeldBy(hubGroups, profile.identity.hubGroupRoles)`; none → 403 `not_allowed`, log
`request.refused` with reason `no_hub_role`. Step 10 (was 9): `GET /api/me` returns `SignedInUser` 1.1.0 with
`roles` (F-006 role identifiers, in `HubRoleId` order) and `environmentMode` (= profile `mode`).

**One role mapping with F-006 (plan feedback 1, item 5).** Roles are keyed everywhere by the F-006 identifiers
`engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`,
`compliance_reviewer`, `support_admin` (`HubRoleId`, data-model.md 1.1): in `identity.hubGroupRoles`,
`shell.navigation[].roles`, `rolesHeldBy` and `roles` in `/api/me`. The FS §2.2 names are display labels only:
the web app holds one `HUB_ROLE_LABELS` table (identifier → "SRIH Engager" and so on), and a test compares each
label with its FS §2.2 cell. `rolesHeldBy` reads one entry per group (`{ groupId, roles }`). F-006 extends the
same setting: it adds optional sibling properties for group-to-scope and group-to-clearance to each entry (a
minor schema version, so nothing F-010 defines changes), and adds `scopesHeldBy` and `clearanceHeldBy` beside
`rolesHeldBy` over the same entries (DG-02, decided: accept). The loader refuses, with a plain message, a
profile that is not 1.1.0, whose `hubGroupRoles` does not cover each hub group exactly once, or whose
navigation rows do not match the catalogue.

## Seed and answer-key generation (FR-025 to FR-027)

1. `directory.json`: `fsRoleRow` per persona (R-03; retail-side probe → row 1 under DG-03; board reader →
   `null`); `regulatory-manager` holds `relationship-owner` (DG-04).
2. `directory-labels.ts` reads the FS §2.2 "Security role" column by row, as it reads SIM 6.2 today; a test
   compares each label with its baseline cell.
3. The identity answer key outcome becomes `not_allowed` for an account whose hub groups grant no role.
4. `generate-shell-answer-key.ts` builds one entry per seeded user (data-model.md 5.1) from the seed, the persona
   roles and the navigation rows of the profile in `config/shell.json`; it stops if that profile's
   `hubGroupRoles` disagrees with the persona roles (T-07). Output is canonical JSON.
5. `shell-coverage` check (data-model.md 5.2) stops generation if a needed account is missing.
6. Pack 2.3.0; all seeds regenerated; new generation id GEN-004 with review `pending` until a person writes the
   review record (DG-11). Tasks that sign in seeded users come after the record exists (as F-004 CHK044).

## Threat model summary

Full model: [threat-model.md](./threat-model.md). Top threats: T-01 refused item reachable (control: the shell is
not the control; nothing behind items; e2e per role); T-02 existence leak (route decision independent of the
backend; identical-text test); T-05 board reader opens the app (backend step 9); T-08 CSS injection through
token overrides (schema pattern, per-property set); T-10 marker hidden over synthetic data (fail-safe rule,
schema rule); T-13 second user sees first user's data (session state cleared); T-19 framing by another site (CSP
`frame-ancestors` for Teams hosts only, header test); T-20 Help link (text only for a placeholder, `rel="noopener
noreferrer"` for a client address); T-21 `/api/me` load behind a shared address (call pattern, "Opening"). Each
has a pass/fail test. T-08 is enforced by the schema itself (`#RRGGBB` for every colour, strict patterns for the
rest), with a schema test.

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02 / FE-31 (p95 load ≤ 3 s) | Static frame, no data call except `/api/me`; pages are small | `shell-pages.perf.spec.ts`, 20 loads per page |
| NFR-PERF-11 / FE-32 (LCP ≤ 2.5 s, input ≤ 200 ms) | Text heading as LCP element; no heavy work on input | Same run (PerformanceObserver) |
| FE-33 bundle budget | No new package; pages split with `React.lazy` only if the budget needs it | Build-size test; figure by DG-08 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Backend, at opening | Nothing of the shell (no stale identity) | "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." + **Try again** |
| Backend, after sign-in, at the next `/api/me` call (window focus, at most once a minute) or a failed call | Nothing of the shell | Same message |
| Identity service | F-004 behaviour | F-004 sign-in messages, with the status strip and marker |
| A page's content faults | Header, navigation, footer, marker | "Something went wrong on this page. Try again, or go to Home." |
| `localStorage` blocked | Shell; notice shows at every sign-in | Notice |
| Profile `mode` missing or wrong at build | Shell, with the marker shown | Marker (fail safe) |
| Profile navigation rows invalid | Nothing: build or backend start stops | Plain message to the person building or starting |

## Cost, run and support impact

- Cost model (D13) summary: build engineering time only; run $0 new; three-year $0 new; no new licence type.
- Proposed build-or-run class per line (finance confirms): build.
- Support model and monitoring: no new runtime component; the backend logs `no_hub_role` refusals with F-004's
  log; F-008 monitors.
- Rollback approach: see "Rollback".

## Rollback

Revert the feature's merge commit. Effects: `SignedInHome` returns; `/api/me` returns to 1.0.0 and the profile
to 1.0.0; the design-token package and shell answer key are removed; the seeds, identity answer key and
generation log return to pack 2.2.0 / GEN-003, whose review record still matches the restored seed hash, so no
regeneration or new review is needed. No tenant, Azure resource, store or data migration exists to undo. A
person who updated a profile in `environments/` to 1.1.0 reverts it. Cost: one revert.

## Decisions for G3

Owner and gate for each. None is decided by this plan.

| ID | Decision | Recommended | Owner | Status | By |
|---|---|---|---|---|---|
| DG-01 | Accept CR-F010-01: `/api/me` 1.1.0 (`roles`, `environmentMode`, `no_hub_role`) and profile 1.1.0 | Accept (ADR-F010-01, -02) | Architect | Open | G3 |
| DG-02 | F-010 creates the group-to-role setting `identity.hubGroupRoles` and `rolesHeldBy`; F-006 takes them over | Accept; raise for F-006 at replanning | Tech lead, security lead | **Decided: accept** (plan feedback 1, item 5). Roles keyed by F-006 identifiers; F-006 extends the same setting with group-to-scope and group-to-clearance | G3 |
| DG-03 | Retail-side probe users' group → SRIH Engager (Assumption, R-03) | SRIH Engager | Security lead | Open | G3 |
| DG-04 | Storyline `regulatory-manager` moves from the engager group to the relationship-owner group, giving a single-role SRIH Relationship Owner account (R-04) | Accept | Product owner | Open | G3 |
| DG-05 | Reading of FR-006 "no code release": a rebuild of the static files from unchanged code with a changed profile is not a code release (R-07) | Accept; else a settings endpoint (new public API) | Product owner | Open | G3 |
| DG-06 | Teams theme change shows after reload; no Teams library in F-010 (R-09) | Accept; F-018 adds live events | Product owner | Open | G3 |
| DG-07 | One class component, `PageErrorBoundary`, as the accepted reading of FE-03 with FE-13 (R-10) | Accept | Tech lead | Open | G3 |
| DG-08 | FE-33 bundle budget: measured first-load size + 20%, recorded at the first task; or a figure set now | Measured + 20% | Tech lead | Open | G3 |
| DG-09 | Home empty-state wording (data-model.md 4, **Proposal**; S1 content is OI-04) | As proposed | Product owner | Open | G3 |
| DG-10 | Dependency-cruiser rule "product code never imports `data/synthetic/answer-key`" (human-owned file); the scan test covers it until then | Add the rule | Tech lead | Open | Before G5 |
| DG-11 | Review record for the regenerated identity seed (GEN-004), written by the named reviewer, as F-004 FR-033 requires | Review after the seed task | Named reviewer (product owner) | Open | Before the tasks that sign in seeded users |
| DG-12 | Glossary terms used by this feature (hub user, security role, shell, navigation item, environment mode) | Add to `glossary.yaml` | Glossary owners | Open | Before G5 |
| DG-14 | Plan feedback 1, item 2: `/api/me` at sign-in, on window focus at most once a minute and after a 401/403, never on a page move. FR-012 and the spec edge case are read as "at the next call"; the spec text is not changed | Accept the reading; reword the spec at its next change | Product owner | Open | G3 |
| DG-15 | Exact Microsoft Teams host list for `frame-ancestors` (T-19). F-010 uses one constant in `apps/web/vite.config.ts` for the local preview; F-011 sets it for the hosted site | Teams hosts only, as listed by the security lead | Security lead | Open | F-011 plan, and G3 for the constant |
| DG-13 | G2 note 5: put FR-025 to FR-031 in number order in `spec.md`. This plan lists them in number order; the spec text is reordered at `/speckit.checklist` and recorded in `checklists/spec-changes.md` (no wording change) | Reorder at checklist | Product owner | Open | G3 |

Open items carried from the spec (not plan decisions): OI-01 (independent audit, F-036), OI-02 (F-018 brief
names Teams SSO; G2 note 4 asks to raise it at replanning), OI-03 (client brand and content values, G7), OI-04
(S1 Home content), P-01 (Help link in the Header, not built).

**G2 approval notes carried**: (1) sign-in pages show the status strip on its own ("Web app design", Marker);
(2) refused message names all roles of the row (data-model.md 4); (3) the spec keeps only the file names in D2,
D3 and the token migration; this plan names design files as design, which the note does not restrict;
(4) OI-02 raised for replanning ("Cross-feature dependencies", F-018); (5) DG-13.

## Simplicity check (P3)

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `/api/me` fields `roles`, `environmentMode` and step 9 | FR-004, FR-005, FR-010, D1, D2, D3 | Web-side mapping: puts group ids in the browser (rejected, R-01) |
| Profile 1.1.0 `shell` and `hubGroupRoles` | FR-002, FR-006, FR-022, NFR-ARC-10 | Separate settings file: two files to keep in step (rejected) |
| `packages/design-tokens` and contrast script | FR-017 to FR-019, FS §9.2 "one package" | CSS only: no report (rejected) |
| `routing.ts` (History API) | FR-001, FR-007, FR-013 | Router library: new dependency (rejected) |
| `teams-host.ts` | FR-028 | Teams library: F-018's (rejected) |
| `PageErrorBoundary` | FR-014, FE-13 | Package: new dependency (rejected) |
| Shell answer-key generator step | FR-025 | Hand-written key: forbidden by the brief |
| New npm scripts `tokens:contrast`, `test:perf:shell` | FR-019, FR-024 | Run by hand: no CI evidence |
| Not added: router, Teams library, component library, server-state library, new endpoint, store | — | — |

## Requirements traceability

In number order (G2 note 5).

| Requirement | Plan section | Contract or design file | Test (test-strategy.md) |
|---|---|---|---|
| FR-001 | Web app design; Project structure | `shell-ui.md` §2 | `shell-frame.spec.ts` |
| FR-002 | Web app design (settings) | `environment-profile.schema.json` `shell.appName`, `shell.logo` | `Header.test.tsx` |
| FR-003 | Web app design | `shell-ui.md` §2 | `PageArea.test.tsx` |
| FR-004 | Backend design; Web app design (opening) | `bff-me.openapi.yaml` `roles`; data-model.md 3.1 | `UserMenu.test.tsx`, `shell-identity.spec.ts` |
| FR-005 | Access design | data-model.md 2.2 (union) | two-role e2e |
| FR-006 | Access design; R-07 | `environment-profile.schema.json` `shell.navigation`; data-model.md 1.2, 2.2 | `allowed-items.test.ts`, `shell-navigation.spec.ts` |
| FR-007 | Access design | `shell-ui.md` §1 | `shell-refused.spec.ts` |
| FR-008 | Access design (route decision) | data-model.md 1.3, 4 | e2e not-ready-yet |
| FR-009 | Web app design | `shell-ui.md` §2 reserved places | `Header.test.tsx` |
| FR-010 | Web app design (Marker); R-06 | data-model.md 1.4; `bff-me.openapi.yaml` `environmentMode`; profile rule | `environment-mode.test.ts`, `shell-marker.spec.ts` |
| FR-011 | R-06 | data-model.md 1.4 | `StatusStrip.test.tsx` (live) |
| FR-012 | Web app design (opening); Performance and reliability | data-model.md 4 | `shell-faults.spec.ts` |
| FR-013 | Access design | `shell-ui.md` §1 | e2e not-found |
| FR-014 | Web app design (fault containment); DG-07 | data-model.md 1.3 | `PageErrorBoundary.test.tsx` |
| FR-015 | Project structure (`shared/shell`) | `EmptyState.tsx`, `PageMessage.tsx` | component tests |
| FR-016 | data-model.md 4 | `shell-messages.ts` | `shell-messages.test.ts`; G5 review |
| FR-017 | Web app design (tokens); ADR-F010-04 | `design-tokens.schema.json` | `tokens.test.ts`, `apply-tokens.test.ts` |
| FR-018 | ADR-F010-04 | `design-tokens.schema.json` `placeholder` | `tokens.test.ts` |
| FR-019 | R-08 | `contrast-report.schema.json` | `contrast.test.ts` |
| FR-020 | Web app design (page change); R-14 | `shell-ui.md` §2, §3 | `shell-accessibility.spec.ts` |
| FR-021 | Web app design (navigation) | `shell-ui.md` §5 | forced-colours e2e |
| FR-022 | Web app design (privacy notice) | profile `shell` footer values; data-model.md 3.3 | `shell-footer.spec.ts` |
| FR-023 | Web app design (navigation) | `shell-ui.md` §4 | `shell-responsive.spec.ts` |
| FR-024 | Performance and reliability; R-13 | nfr-verification-plan.md | `shell-pages.perf.spec.ts` |
| FR-025 | Seed and answer-key generation | `shell-answer-key.schema.json` | `shell-answer-key.test.ts` |
| FR-026 | Seed and answer-key generation steps 1, 5; DG-03, DG-04 | data-model.md 5.2 | `shell-coverage` check test |
| FR-027 | R-11; DG-10 | `shell-answer-key.schema.json` description | scan test; every shell e2e |
| FR-028 | Web app design (Teams); R-09; DG-06 | `shell-ui.md` §1, §5 | `shell-teams.spec.ts` |
| FR-029 | R-16 | `shell-ui.md` §2, §3 | `CommandPalette.test.tsx` |
| FR-030 | Access design | data-model.md 4 | `refused-message.test.ts`, e2e |
| FR-031 | Web app design (Marker) | `shell-ui.md` §2 `connector-status-place` | `StatusStrip.test.tsx` |
| SC-001 to SC-008 | test-strategy.md §3 | — | as listed there |
| NFRs (spec table) | nfr-verification-plan.md | — | as listed there |

## Complexity Tracking

No constitution exception and no waiver. DG-07 reads standard FE-03 with FE-13; if the tech lead does not accept
that reading, a standards exception (F13) is raised before G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved 2026-12-03 | `f8d8e959c8ae` |
| `specs/010-web-app-shell/clarifications-pending.md` | 2026-12-03 | `15188b3418b6` |
| `governance/approvals/010-web-app-shell/G2.yaml` | 2026-12-03 | `35f384bcb2e1` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1–6 | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | Draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/code-readability-standard.md` | 2.7.0 | `b82c4d37fab3` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `specs/004-sign-in-with-entra/spec.md` | F-004 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
| `specs/004-sign-in-with-entra/data-model.md` | F-004 | `a42a1d787c0a` |
| `specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml` | 1.0.0 | `2a506a7c8a3e` |
| `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` | 1.0.0 | `e6deb7bba32c` |
| `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` | F-004 | `0f33615b8741` |
| `data/synthetic/seeds/sys-001.json` | Pack 2.2.0, GEN-003 | `cc38ec83f861` |
| `data/synthetic/config/directory.json` | 1.0.0 | `32a93a5f4370` |
| `data/synthetic/directory/generate-directory.ts` | F-004 | `63213ad91c8f` |
| `tests/fixtures/environment-profiles/simulated.json` | 1.0.0 | `f18c9bedd485` |
| `apps/web/src/shared/config/web-settings.ts` | F-004 | `e5d4fedddff1` |
| `apps/web/src/shared/design-tokens.css` | F-004 starter | `154e728b6ecd` |
| `apps/web/src/features/sign-in/components/SignedInHome.tsx` | F-004 | `74f449ca5fc2` |
| `docs/architecture/architecture.md` | Before this change | `fabc6de718f4` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |
| `.dependency-cruiser.cjs` | F-001 | `0896476c1943` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

# Research: Web App Shell (F-010)

**Feature**: `specs/010-web-app-shell/spec.md` (G2-approved, `f8d8e959c8ae`) | **Date**: 2026-12-03

Labels: **Source** (with ID), **Assumption**, **Proposal**. Every choice below is a **Proposal** until the
architect approves G3. Each item is: decision, rationale, alternatives considered. Items that a person must
decide are also listed in `plan.md` "Decisions for G3" (DG-xx) with an owner and a gate.

The spec has no `[NEEDS CLARIFICATION]` marker. The unknowns below come from the spec's "Other flags for
plan" (OI-05, D2, D3), the G2 approval notes 1 to 5, and the Technical Context.

---

## R-01 Where the role names come from (D2, FR-004, FR-005)

**Observed**: F-006 (Access model) is not planned or built; `specs/` holds no F-006 folder, and F-010 depends on
F-004 only (`features.yml`). F-004's `GET /api/me` returns `displayName`, `userPrincipalName`, `groupIds`,
`hubGroupIds` and `simulated` (`bff-auth.openapi.yaml` 1.0.0). No group-to-role mapping exists anywhere in the
repository.

- **Decision (Proposal)**: the group-to-role mapping is a new environment-profile setting,
  `identity.hubGroupRoles`: for each hub group id, the F-006 role identifiers it grants (`engager`, `relationship_owner`,
  `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`, `compliance_reviewer`,
  `support_admin`; zero or more). The FS §2.2 names are display labels only (plan feedback 1, item 5). The backend
  reads it and returns the caller's role identifiers in `GET /api/me` as `roles`. F-006 takes ownership of the
  setting when it is planned and extends the same entries with group-to-scope and group-to-clearance (DG-02,
  decided: accept); it does not need a second mapping.
- **Rationale**: D2 says the mapping is a setting that F-006 owns and the shell reads. Since F-006 does not
  exist, the smallest correct step is to create the setting in the one place settings live (the environment
  profile, NFR-ARC-10, P16) and name it so F-006 finds it. Mapping in the backend keeps hub group ids out of
  the browser (`web-settings.ts`: "no hub group ... reaches the browser").
- **Alternatives**: (a) the web app maps group ids to roles from a build-time setting: puts every hub group id
  in the browser bundle; rejected. (b) wait for F-006: blocks Stories 1, 2 and 8; rejected. (c) role names
  from the token's `roles` claim (Entra app roles): needs app-role assignments in the tenant and a mock
  change; F-004 chose group claims (F-004 R-03); rejected for this feature.
- **Consequence**: a public API change (`/api/me` gains `roles` and `environmentMode`) and a profile schema
  change. ADR-F010-01, ADR-F010-02 and CR-F010-01.

## R-02 An account with a hub group but no hub role (D1, Story 2 scenario 5, FR-025)

**Observed**: the identity seed's "SIM Board report reader" group is in the fixture profile's `hubGroupIds`, so
F-004 signs its two accounts in today (identity answer key: `signed_in`).

- **Decision (Proposal)**: the backend refuses an account whose hub groups grant no role, with the existing
  `403 not_allowed` and a new logged reason `no_hub_role`. The check runs after F-004's hub-group check
  (step 8), as step 9. The web app already shows F-004's "not allowed" message for any 403, so the shell is
  never shown and no new web path is needed.
- **Rationale**: FS-ACC-01 ("without a role cannot open the app") is decided by the backend, never the browser
  (FS §9.8, FE-14). It keeps F-004's meaning of "hub group" (a group listed in `hubGroupIds`) unchanged.
- **Alternatives**: (a) remove the board-reader group from `hubGroupIds`: no code, but F-004's directory check
  "every SIM 6.2 persona has a `hub_user_active` account" would then be false for that persona; rejected.
  (b) return 200 with `roles: []` and let the web app refuse: the browser would decide access; rejected.
- **Consequence**: F-004's identity answer key changes for the two board-reader accounts (`signed_in` →
  `not_allowed`), generated, not edited (R-11).

## R-03 Persona to role, and the retail-side probe users (FR-026, FS §2.2)

**Source**: FS §2.2 "Each persona maps to one Dataverse security role and one Entra ID group." SIM 6.2 lists
eleven persona rows; ten are FS §2.1 personas. "Retail-side probe users" is a SIM test cast row (IT-35), not an
FS persona, and no source names its role.

- **Decision (Proposal)**: persona → role, by FS §2.2 row: Engager → SRIH Engager; Relationship owner → SRIH
  Relationship Owner; Strategy and Engagement lead → SRIH S&E Lead; Approver → SRIH Approver; Data steward →
  SRIH Data Steward; Executive → SRIH Executive; Hub administrator → SRIH Hub Administrator; Compliance
  reviewer → SRIH Compliance Reviewer; UST support administrator → SRIH Support Admin (UST); Board report
  reader → no role (D1). **Assumption** (DG-03): Retail-side probe users → SRIH Engager, because they are
  retail-facing users who must sign in to probe the ring fence (SIM 6.2 "Retail-facing, used for leak tests").
  The security lead confirms or changes it.
- The generator reads the role text from the FS §2.2 table by row number, as F-004 reads persona text from
  SIM 6.2 (`directory-labels.ts`); no role name is typed into generator configuration.

## R-04 A seeded account that holds only SRIH Relationship Owner (FR-026)

**Observed**: in `data/synthetic/config/directory.json`, the relationship-owner group is held by 8 of the 20
engager accounts (`alsoHeldByAccountsOf: engager`), so no account holds that role alone. Every other role has
a single-role account. Accounts DIR-USER-001 to 008 hold two roles (Engager and Relationship Owner).

- **Decision (Proposal, DG-04)**: change the storyline account `regulatory-manager` (SYN 5.3 character row 2)
  from the engager group to the relationship-owner group only. The account count stays 45 Evo-Sim; SIM 6.2's
  "Relationship owner (also engagers) 8 of the 20" is unchanged because storyline accounts are not SIM 6.2
  persona accounts.
- **Alternatives**: (a) add a 46th Evo-Sim account: breaks the count of 45 (SYN 5.3; F-004 directory check);
  rejected. (b) remove the engager group from one of the 8: contradicts SIM 6.2 "also engagers"; rejected.
- **Consequence**: the seed changes (memberships only; no new name), so a new generation id and a new review
  record by a person are needed before any test signs in a seeded user (F-004 FR-033, `seed-review-check.ts`).

## R-05 Routing without a library (OI-05, FR-001, Story 1 scenarios 2 and 3)

- **Decision (Proposal)**: no routing library. A small module `apps/web/src/shared/shell/routing.ts` reads
  `window.location.pathname`, matches it against the fixed navigation catalogue (15 paths), and changes pages
  with `history.pushState` plus a `popstate` listener (`useCurrentPath` hook). Unknown paths give the
  not-found page; a path under an item's path (for example `/stakeholders/ABC`) gives the refused page when the
  role does not allow the item, otherwise the not-found page (FR-013, FR-030).
- **Rationale**: 15 flat paths and no route parameters; P3 and FE-33 ("routes are loaded on demand" is met with
  `React.lazy` per page if needed). OI-05 closes with "no library": no new dependency, so no ADR is needed for
  routing; the choice is recorded in ADR-F010-03 for the reviewer anyway because the spec flagged it.
- **Alternatives**: React Router or TanStack Router: not on the radar, new dependency; not needed for flat
  paths; rejected. Hash routing (`#/stakeholders`): avoids host fallback but breaks Teams deep links by path;
  rejected.
- **Consequence for hosting**: the static host must serve `index.html` for unknown paths (Vite's dev server
  already does; F-011 sets it for the hosted app; listed in `plan.md` "Cross-feature dependencies").

## R-06 The environment mode and the fail-safe marker (D3, FR-010, FR-011, A-02, G2 note 1)

- **Decision (Proposal)**: one rule in one pure function,
  `isSimulatedDataMarkerShown(webMode, backendMode)`, in `apps/web/src/shared/shell/environment-mode.ts`:
  the marker is hidden only when the web app's mode is exactly `live` **and** (no backend answer yet **or** the
  backend's `environmentMode` is exactly `live`). Any other value, a missing value, a value of another type,
  or a disagreement shows the marker.
- `webMode` is the profile's `mode`, copied **unchecked** by the build into the web settings as
  `environmentMode` (a missing or unreadable profile field becomes `null`, never a default of `live`).
  `backendMode` is the new `environmentMode` field of `GET /api/me` (R-01).
- The marker is drawn by `StatusStrip`. On F-004's sign-in and sign-in-message pages, which have no Header,
  `StatusStrip` is shown on its own at the top of the page (G2 note 1), so FR-001 and FR-010 agree.
- F-004's `simulated` boolean stays in `/api/me` with its meaning unchanged so F-004's tests still hold; the
  shell no longer reads it (D3: the switch the shell uses becomes fail safe). `web-settings.ts`'s `simulated`
  field is replaced by `environmentMode`.
- **Alternatives**: (a) web setting only: a web build set to live in front of a simulated backend would hide
  the marker; rejected. (b) make `simulated` mean "not live": the name would then lie; rejected.

## R-07 Navigation setting and where the shell's settings live (FR-002, FR-006, FR-022, NFR-ARC-10)

- **Decision (Proposal)**: environment-profile schema 1.1.0 (`contracts/environment-profile.schema.json`) adds
  a `shell` section: app name, logo, help address, support contact, privacy notice text, Acknowledgement of
  Country text (each `{value, status}` where `status` is `placeholder` or `client_value`), the navigation rows
  (`itemKey`, `roles`), and optional token overrides. The build copies the `shell` section (it holds no
  group id, no secret) into the web settings; the backend ignores it.
- **What is fixed in code and what is a setting**: the 15 items, their FS §9.3 titles, groups, order and paths
  are the navigation catalogue (`navigation-catalogue.ts`), because FS §9.3 fixes them. Which roles see each
  item is the setting (FR-006: "the table is a setting"). The profile loader and the build both refuse a
  profile whose navigation rows do not name each catalogue item exactly once, or name a role outside FS §2.2.
- **"No code release"**: a changed setting needs a new build of the static files from the same code (the web
  app reads settings at build time, as F-004 does). **Assumption** (DG-05): a rebuild from unchanged code is
  not a code release. If the product owner reads FR-006 as "no rebuild", the web app must fetch its settings
  at run time from the backend, which is a new endpoint (a further public API change).
- **Alternatives**: settings served by a new `GET /api/shell-settings`: no rebuild, but a new endpoint and a
  second call before the first page; held as the fallback for DG-05.

## R-08 Design tokens: names, placeholder values, themes and the contrast report (FR-017 to FR-019, FR-028)

- **Decision (Proposal)**: a new shared module `packages/design-tokens/` holds the FS §9.2 token set, named
  exactly as FS §9.2 names it, with three value sets: `light` (default), `dark` and `contrast` (Teams themes,
  FR-028). Every value is marked `placeholder: true` with the note "Placeholder, not a brand value (FS §9.1
  caution 1)". The profile may override any token per set (`shell.theme`). At start the web app writes the
  merged values as CSS custom properties (`color.brand.primary` → `--color-brand-primary`).
  `apps/web/src/shared/design-tokens.css` is migrated: every `--colour-*`/`--space-*`/`--font-*` name is
  replaced by the FS §9.2 name, and no component holds a colour (FE-26).
- **Placeholder values**: neutral greys and one blue-grey accent; no green and no value from any
  organisation's site (FS §9.1 cautions; design reference §2). Exact values are written by the implementer and
  accepted only when the contrast report passes; no ratio is claimed in this plan.
- **Contrast report**: `npm run tokens:contrast` computes the WCAG 2.1 contrast ratio for every pair listed in
  `packages/design-tokens/token-pairs.ts` (text pairs need 4.5:1, large text and interface parts 3:1), for each
  value set and for any profile overrides, and writes `test-results/contrast-report.json`
  (`contracts/contrast-report.schema.json`). A unit test fails on any pair below its threshold. If white on
  `color.brand.primary` fails, buttons use `color.brand.dark` (FR-019), chosen by the report, not by hand.
- **Why a package**: FS §9.2 "Tokens are held in one package and applied to the web app, the Power BI theme
  and the Teams tab"; F-027 reuses it for the Power BI theme.
- **Alternatives**: tokens only in CSS: no machine-readable pairs for the report, no reuse by F-027; rejected.
  A component library (Fluent UI React, radar `trial`): not needed for a frame; P3; left for F-013.

## R-09 Teams tab without the Teams library (FR-028, D4, OI-02)

- **Decision (Proposal)**: F-010 does not add the Microsoft Teams JavaScript client library. The shell learns
  that it runs in Teams, and the theme, from the tab's content address: `?host=teams&theme={theme}` and
  `&page={subEntityId}` for a deep link; these are Teams content-address placeholders that the tab manifest
  (F-018) sets. The values are read once at start, checked against fixed lists (`teams`; `default`, `dark`,
  `contrast`; a catalogue item key) and kept in session storage. In Teams mode the Header's logo and app name
  are not shown (no second header); a slim bar keeps the status strip and the user menu.
- **Known limit (DG-06)**: a theme change made in Teams while the tab is open shows after the tab reloads; live
  theme-change events and Teams single sign-on need the Teams library, which F-018 adds with the package.
  Sign-in inside a real Teams client also needs F-018 (MSAL redirect is not allowed in the Teams frame).
- **Test host**: the end-to-end tests open the shell with those address values (light, dark, high contrast and
  a deep link). A run inside a real Teams client is F-018's (OI-02).
- **Alternatives**: add `@microsoft/teams-js` now (radar `trial`, "only if the app is also opened as a Teams
  tab"): needed for SSO and live theme events, both F-018's; P3; rejected for F-010.

## R-10 Error boundary and FE-03 (FR-014, FE-13)

- **Observed**: FE-13 asks for an error boundary on each route; FE-03 says "no class components". React has
  no function-component error boundary; catching a render fault needs a class component (or a package that
  contains one).
- **Decision (Proposal, DG-07)**: one class component, `PageErrorBoundary`, around the page area only, with a
  comment that cites FE-13 and this decision. It is the only class in the web app. The tech lead records this
  as the accepted reading of FE-03 (or raises a standards exception, F13).
- **Alternatives**: `react-error-boundary` package: a new dependency that still contains a class; rejected.

## R-11 Shell answer key and the generator extension (FR-025 to FR-027, Story 8)

- **Decision (Proposal)**: `npm run generate` gains a step `data/synthetic/shell/generate-shell-answer-key.ts`
  after the directory step. Inputs: the users, groups and memberships just generated; the persona → role rows
  (R-03, from FS §2.2 text); the navigation rows from the fixture profile named in
  `data/synthetic/config/shell.json` (`profilePath`). Output:
  `data/synthetic/answer-key/shell-answer-key.json` (`contracts/shell-answer-key.schema.json`), canonical
  JSON (F-003 `canonical-json.ts`), so the same inputs give byte-identical output (SC-008).
- Roles in the answer key are derived from the **persona rows**, not from the profile's `hubGroupRoles`, so the
  answer key is an independent check of the backend's setting. A generator check stops generation if the
  fixture profile's `hubGroupRoles` disagrees with the persona rows for any seeded group.
- F-004's identity answer key outcome is computed from roles as well as account kind, so the two board-reader
  accounts become `not_allowed` (R-02).
- Pack version 2.2.0 → 2.3.0 (F-005 ADR-004 rule: changed items are a minor version); every seed is
  regenerated in the same change (F-004 FR-028 pack-version check).
- **"Not loaded into the hub" (FR-027)**: no product code path names `answer-key/` (a test scans `apps/`,
  `services/`, `connectors/` and the web build output); a dependency-cruiser rule is proposed to the tech lead
  (the file is human-owned).

## R-12 Privacy-notice mark and navigation choice (FR-022, FR-023, Q5)

- **Decision (Proposal)**: privacy-notice mark in `localStorage` under `srih.privacyNoticeSeen` with value
  `yes` (per browser, no personal data, survives sign-out: Q5 default). Navigation collapse choice in
  `sessionStorage` under `srih.navigationCollapsed` (`yes`/`no`), cleared at sign-out with the rest of the
  app's session state (edge case "two users on one browser"). No token is ever in `localStorage` (FE-07).

## R-13 Performance measurement (FR-024, SC-007, FE-31 to FE-33)

- **Decision (Proposal)**: a Playwright test `tests/performance/shell-pages.perf.spec.ts` loads each shell page
  20 times in simulated mode on the production build (`vite build` + `vite preview` over HTTPS) and records:
  load time (`PerformanceNavigationTiming.loadEventEnd`), Largest Contentful Paint (`PerformanceObserver`
  `largest-contentful-paint`), and input response (`event` timing entries for a key press and a click on the
  user menu). Pass: 95th percentile load ≤ 3000 ms, LCP ≤ 2500 ms, input ≤ 200 ms. Results go to
  `test-results/shell-performance.json`.
- **Bundle budget (FE-33, `<set at G3>`)**: DG-08. Proposal: the first-load JavaScript of the production build,
  gzip-compressed, is measured on the base branch at the first task and the budget set at that figure plus
  20%, recorded in `implementation-notes.md` and checked by a test. The tech lead may instead set a fixed
  figure at G3.
- **Known limit**: CI-runner timing is not "a standard client laptop" (NFR-PERF-11); that is confirmed at F-036.

## R-14 Accessibility checks (FR-020, FR-021, SC-004)

- **Decision (Proposal)**: `@axe-core/playwright` (already installed by F-004) with tags `wcag2a`, `wcag2aa`,
  `wcag21a`, `wcag21aa` on every shell page and state, at 1280, 1000 and 375 CSS pixels and at 320 CSS
  pixels (200% zoom equivalent for reflow, WCAG 1.4.10), in light, dark and contrast themes. A keyboard-walk
  test presses Tab through each page and checks order, visible focus (computed outline differs from the
  unfocused state) and no trap. "Year 8" wording is a content review by a named reviewer, recorded at G5, as
  F-004 DG-24 decided; no readability tool.

## R-15 Print (FR-010, Story 3 scenario 5)

- **Decision (Proposal)**: a print style sheet keeps the status strip visible (`@media print`), hides the
  navigation, and repeats nothing else. The end-to-end test switches to print media (`page.emulateMedia`) and
  checks the marker is visible and its text is "SIMULATED DATA"; it also renders `page.pdf()` in Chromium and
  checks the PDF is produced. Reading text out of the PDF would need a new package; not added (P3).

## R-16 Command palette (FR-029)

- **Decision (Proposal)**: a native `<dialog>` opened with `showModal()` on Ctrl+K (the browser's default
  action is prevented while the page has focus), a text box with `role="combobox"` and a list with
  `role="listbox"` of the pages the user's roles allow (same function as the navigation), filtered by page
  name only. Escape closes it and focus returns to the element that had it. Mac users press Ctrl+K as well;
  Cmd+K is not added (the spec says Ctrl+K).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/approvals/010-web-app-shell/G2.yaml` | 2026-12-03 | `35f384bcb2e1` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | Draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `specs/004-sign-in-with-entra/plan.md` | F-004, merged | `bf37ec6834ed` |
| `specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml` | 1.0.0 | `2a506a7c8a3e` |
| `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` | 1.0.0 | `e6deb7bba32c` |
| `data/synthetic/config/directory.json` | 1.0.0 | `32a93a5f4370` |
| `data/synthetic/directory/generate-directory.ts` | F-004 | `63213ad91c8f` |
| `data/synthetic/seeds/sys-001.json` | Pack 2.2.0, GEN-003 | `cc38ec83f861` |
| `tests/fixtures/environment-profiles/simulated.json` | 1.0.0 | `f18c9bedd485` |
| `apps/web/src/shared/config/web-settings.ts` | F-004 | `e5d4fedddff1` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |

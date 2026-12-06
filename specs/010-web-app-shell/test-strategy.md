# Test strategy (D07): Web App Shell (F-010)

Labels: **Proposal** until G3. Test first (P10): every test below is written and run to fail before its code,
and the failing run is recorded as Observed evidence in `implementation-notes.md`. Only synthetic data: every
test that needs a user signs in as a seeded user and compares with the shell answer key (FR-027).

## 1. Levels and tools (all already installed; no new package)

| Level | Tool | Where | Runs in |
|---|---|---|---|
| Unit | Vitest 4.0.15 | `tests/unit/shell/`, `tests/unit/design-tokens/`, `tests/unit/` (backend) | `npm test` |
| Component | Vitest + React Testing Library 16.3.3 + jsdom 31.0.1 | `tests/unit/shell/components/` | `npm test` |
| Contract | Vitest + ajv 8.17.1 (structural validator, refuses undeclared properties) | `tests/contract/f010-contracts.test.ts` | `npm test` |
| Integration | Vitest, backend + identity mock in process (F-004 harness) | `tests/integration/f010-*.test.ts` | `npm test` |
| Generator | Vitest | `tests/unit/synthetic/shell-answer-key.test.ts` | `npm test` |
| End-to-end, accessibility | Playwright 1.65.1 + `@axe-core/playwright` 4.14.1, Chromium; Edge channel where installed (NFR-UX-02) | `tests/e2e/shell-*.spec.ts` | `npm run test:e2e` |
| Performance | Playwright on the production build | `tests/performance/shell-pages.perf.spec.ts` | `npm run test:perf:shell` (new) |
| Contrast | Script + Vitest | `packages/design-tokens/`, `tests/unit/design-tokens/contrast.test.ts` | `npm run tokens:contrast`, `npm test` |

Mocks: the F-004 identity mock (simulated mode). Fault injection: F-002 mock-control `down` on the backend's
path through a test proxy (F-004 harness) for FR-012. Mock evidence is early warning only (P18).

## 2. Requirement → test

Each row names what a caller observes. "e2e" tests sign in as seeded users chosen from the shell answer key.

| Req | Test | Observed outcome (pass) |
|---|---|---|
| FR-001 | e2e `shell-frame.spec.ts` | On every allowed page kind: `banner`, `navigation "Main"`, `main`, `contentinfo` present; sign-in pages have none of them but the status strip |
| FR-002 | component `Header.test.tsx`; e2e | Logo `alt` and app name equal the profile values; a second fixture profile with other values shows those |
| FR-003 | component `PageArea.test.tsx` | `h1` is first in `main`, then `role-filter-place` (empty, `aria-hidden`), then content |
| FR-004 | component `UserMenu.test.tsx`; e2e `shell-identity.spec.ts` | Menu shows display name and exact role names; no UPN, object id or group id anywhere in the DOM (T-04); **Sign out** ends the session through F-004's sign-out |
| FR-005 | e2e with a two-role seeded user | Both role names shown; navigation = union |
| FR-006 | unit `allowed-items.test.ts` (each role and the FR-006 table); e2e `shell-navigation.spec.ts` for one seeded user per role | Items exactly as the row; empty groups absent; order = FS §9.3 |
| FR-007 | e2e `shell-refused.spec.ts` | Refused address → FR-030 text only; no other page content |
| FR-008 | e2e | Allowed unbuilt item → title + "This part of the hub is not ready yet. Go to Home." + link Home |
| FR-009 | component `Header.test.tsx`; e2e | No search, Ask, capture count, notifications or Capture/Ask/Search bottom-bar control; the reserved places exist and are `aria-hidden` |
| FR-010 | unit `environment-mode.test.ts` (every row of the marker table); e2e `shell-marker.spec.ts` | Marker text "SIMULATED DATA" on every page kind and on sign-in pages for simulated, sandbox, missing, unrecognised; visible at 1280, 1000, 375, 320 and in print media; contrast ≥ 4.5:1 (axe colour-contrast rule); no control hides it |
| FR-011 | component `StatusStrip.test.tsx` with settings `environmentMode: "live"` and a fake backend answer `live` | Marker absent; no profile, connector or environment is set to live (a test asserts every fixture profile's `mode` ≠ `live`) |
| FR-012 | e2e `shell-faults.spec.ts` (backend down at open; down after sign-in, then the window regains focus 61 s later); unit `use-shell-session.test.ts` (fake clock, request log) | Message and **Try again**; no display name, role or navigation in the DOM; no request other than `GET /api/me` made (request log). Call pattern (plan feedback 1, item 2, T-21): 20 page moves → 0 calls; three focus events inside 60 s → 1 call; a focus event at 61 s → 1 more; a 401/403 on a later call → 1 confirming call; a 429 → no call until Try again and not before `Retry-After` |
| T-08 | schema test `environment-profile-tokens.test.ts` | Each of the 14 colour tokens accepts `#0A1B2c`; refuses `url(https://x)`, `red`, `#FFF`, `#GGGGGG`, `#12345678`, `rgb(0,0,0)`, `var(--x)`, a leading space, `red;}body{display:none`; non-colour tokens refuse `url(`, `(`, `;`, `{`, `}`, `<`, `>`; undeclared token name refused. Written first and fails against the old `^[^;{}<>]*$` pattern |
| T-19 | e2e `shell-headers.spec.ts` | `GET /` and a deep path on the preview server carry `Content-Security-Policy` with `frame-ancestors` listing only the DG-15 Teams hosts (no `*`); an `iframe` from another origin does not load the shell. F-011 repeats it on the hosted site |
| T-20 | component `Footer.test.tsx` | UST fixture (`placeholder`): Help is text only, no `href`, "Placeholder" label; `client_value` fixture: `<a>` with `href` equal to the value and `rel` containing `noopener` and `noreferrer`; markup value creates no element |
| Role identifiers (plan feedback 1, item 5) | unit `hub-roles.test.ts`; loader tests; contract test | `rolesHeldBy` returns identifiers in `HubRoleId` order; the loader refuses a role string that is an FS name or unknown; `HUB_ROLE_LABELS` has the nine FS §2.2 names (compared with the baseline cells); `/api/me` `roles` holds identifiers only |
| FR-013 | e2e | `/no-such-page` and `/stakeholders/ABC` (allowed role) → not-found text inside the shell |
| FR-014 | component `PageErrorBoundary.test.tsx` | A throwing page → page-fault text, **Try again**, link Home; Header, navigation, footer, marker still rendered and usable |
| FR-015 | component tests for `EmptyState` and `PageMessage` | Exactly one sentence and one action element |
| FR-016 | unit `shell-messages.test.ts` | Every message: second person, no "scope", "persona", code, stack trace, identifier pattern; action labels not "OK"/"Submit"; Year 8 review recorded at G5 (R-14) |
| FR-017 | unit `tokens.test.ts`; unit `apply-tokens.test.ts`; lint check | Package names = FS §9.2 list; CSS custom properties set for all 19; no hex colour in `apps/web/src/**/*.tsx`/`.css` except token files (a test scans); override profile changes the computed value |
| FR-018 | unit `tokens.test.ts` | Every value `placeholder: true`; package note present |
| FR-019 | `contrast.test.ts` | Every pair in every set passes; report written and valid against `contrast-report.schema.json`; button background token as reported |
| FR-020 | e2e `shell-accessibility.spec.ts` | axe 0 violations (wcag2a, wcag2aa, wcag21a, wcag21aa) on every page kind, width and theme; skip link first; tab title; focus on `h1` after page change; keyboard walk with visible focus and no trap; Escape closes menu and returns focus |
| FR-021 | e2e with `forced-colors: active` and greyscale emulation | Current item has `aria-current` and a non-colour mark; marker has text |
| FR-022 | e2e `shell-footer.spec.ts` | Footer items on every page kind from profile values; placeholder labels in the UST fixture; notice on first sign-in only; footer opens it; `localStorage` holds only `srih.privacyNoticeSeen=yes` |
| FR-023 | e2e `shell-responsive.spec.ts` | Navigation form at 1280/1000/375; More opens the allowed navigation; collapse choice kept across page moves and cleared at sign-out |
| FR-024 | performance test | p95 load ≤ 3000 ms, LCP ≤ 2500 ms, input ≤ 200 ms over 20 loads per page |
| FR-025 | generator test | Every seed user has one entry; values match seed + FS §2.2 rows + navigation setting; two runs byte-identical; validates against `shell-answer-key.schema.json` |
| FR-026 | generator check `shell-coverage` + test | Each coverage row (data-model.md 5.2) has an active account; generation stops otherwise |
| FR-027 | e2e uses answer key; scan test | Every shell e2e signs in a seeded user and compares; no product code or build output names the answer key |
| FR-028 | e2e `shell-teams.spec.ts` | `?host=teams`: no logo or app name Header, status strip shown; three themes applied and axe-clean; `page=` deep link opens an allowed item, refused for a not-allowed one |
| FR-029 | component `CommandPalette.test.tsx`; e2e | Ctrl+K opens; options = allowed items for each seeded role; choosing opens; Escape returns focus |
| FR-030 | unit `refused-message.test.ts`; e2e | One-role and several-role texts as data-model.md 4; identical for two record ids |
| FR-031 | component `StatusStrip.test.tsx` | Mode text shown; connector status place present, empty, fixed width (Header layout does not move: bounding boxes equal with the place empty and filled in a test) |
| Backend `no_hub_role` (ADR-F010-01) | unit `auth-decision.test.ts` (order test extended); integration with board-reader account | 403 `not_allowed`, reason logged, body equal to other `not_allowed` |
| `/api/me` 1.1.0 | contract test | 200 body validates (no undeclared property), `roles` holds F-006 role identifiers in `HubRoleId` order |
| Profile 1.1.0 | loader tests | Each loader rule refuses with a plain message; 1.0.0 profile refused |

## 3. Success criteria

| SC | How it is measured |
|---|---|
| SC-001 | e2e loops over every `shell_shown` answer-key entry (one sign-in each) and compares name, roles and items exactly; refused entries checked for the refusal |
| SC-002 | Same run: one single-role account per role, plus the two-role accounts |
| SC-003 | `shell-marker.spec.ts`: page kinds × {simulated, sandbox, missing, unrecognised} × {1280, 1000, 375, 320} + print; live only in the component test |
| SC-004 | `shell-accessibility.spec.ts` result: 0 violations; keyboard walk passes |
| SC-005 | Contrast report `allPass: true` |
| SC-006 | `shell-faults.spec.ts` + FR-016 unit test + F-004 time-out test reused (time-out → F-004 message, no shell) |
| SC-007 | Performance result file |
| SC-008 | Generator test: two runs, byte comparison |

## 4. Changes to existing tests (F-004)

| Test | Change | Why |
|---|---|---|
| Tests reading `SignedInHome`, the UPN or group ids on screen (`tests/e2e/sign-in.spec.ts`, component tests) | Assert the shell (name and role names) instead | D2: `SignedInHome` is replaced |
| Marker tests using `settings.simulated` | Use `environmentMode` and the fail-safe rule | D3 |
| `tests/contract/f004-contracts.test.ts` `/api/me` shape | Validate against 1.1.0 | ADR-F010-01 |
| `tests/unit/environment-profile.test.ts` | Fixture at 1.1.0; 1.0.0 refused | ADR-F010-02 |
| Tests that expect the board-reader accounts to sign in | Expect 403 `not_allowed` (from the regenerated identity answer key) | R-02 |

No test is weakened or removed; each change asserts the new required behaviour.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `package.json` | Base branch | versions as listed in section 1 |

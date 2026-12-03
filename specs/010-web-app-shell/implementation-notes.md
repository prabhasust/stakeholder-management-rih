# F-010 Implementation Notes: Web App Shell

Branch `sdd/F-010`. Nothing was committed, pushed or opened as a pull request (implement-guardrails). Evidence is **Observed**
(run in this session) unless marked **Inferred** or **not run**. Mode of every run: **simulated**.

## Status

**Needs input.** Every task that does not need H2 is built and checked, except T064, T069 and T099 (see "Tasks not
done"). The tasks marked "needs H2" wait for the review record of generation GEN-005 (H2). Two F-004 tests wait for
the G02 decision below. The earlier stop at H2 (kept below as history) is still true for those tasks only.

## Continuation run, 2026-12-03 (stop note, G01)

**Blocked: no task could be completed in this run.** Nothing changed in code or tests; `tasks.md` is unchanged.

- G4 gate check: passed (Observed, `check_gate.py --gate G4`).
- First unticked task is **T042 "After H2"**. H2 is **still not done** (Observed): `generation-log.json` shows GEN-005
  review `pending`, and `governance/approvals/004-sign-in-with-entra/` holds no `directory-review-GEN-005.yaml`.
  T042, T045, T046, T053, T068, T075, T079, T084, T088, T094 and T107 therefore stay blocked.
- T064 and T069 (no H2 needed): running the e2e suite with `SRIH_PROFILE=…` (needed for sandbox, missing and
  unrecognised modes, and for `second-brand.json`) was **refused by the permission policy again**. Not worked
  around. A person runs them (commands in the "Open items" row "Modes").
- Checks re-run this session (Observed): build, type-check, lint pass; `npm test` 3325 passed, 9 skipped, **7 failed**
  (the same 7 as below: H2 ×5, G02 ×2); `npm run test:e2e` 64 passed; `check_graph_scopes.py` 0 problems;
  `check_residency.py` 0 region problems; traceability **fails** on FS-CAP-08, NFR-UX-02, NFR-UX-06 (tests are T075,
  T088, T107, all H2). T099 stays unticked.
- To unblock: the named reviewer writes the GEN-005 review record (H2); a person decides G02; a person runs T064/T069
  with `SRIH_PROFILE`. Then re-run implement from T042.

## How to read this change

Read in this order. One paragraph per commit group. This text is also the pull request note (T105).

1. **Contract and profile 1.1.0 (T002 to T020).** `GET /api/me` 1.1.0 adds `roles` and `environmentMode`;
   `specs/010-web-app-shell/contracts/` holds the contracts. The 1.1.0 fixture profiles in
   `tests/fixtures/environment-profiles/` carry the group-to-role mapping (`identity.hubGroupRoles`) and the `shell`
   settings. `services/bff/src/config/environment-profile.ts` checks a profile against the schema;
   `services/bff/src/auth/hub-roles.ts` turns hub groups into roles; `auth-decision.ts` step 9 refuses an account
   whose groups grant no role (`no_hub_role`, same 403 body as every `not_allowed`).
2. **Shared packages (T021 to T033).** `packages/navigation-catalogue/` holds the 15 items, the nine role ids and
   their FS §2.2 labels, and `allowedItemKeys`. `packages/design-tokens/` holds the token sets (light, dark,
   contrast), the text and background pairs, and the contrast report. The web app applies tokens in
   `apps/web/src/shared/theme/apply-tokens.ts`; `design-tokens.css` uses only `var(--…)`.
3. **Seed and answer key (T034 to T041).** `data/synthetic/config/directory.json` 1.1.0 gives each persona an
   `fsRoleRow`; the generator writes `answer-key/shell-answer-key.json` (test material only). Generation GEN-005 is
   waiting for its review (H2).
4. **The frame (T043 to T062).** `apps/web/src/features/shell/components/Shell.tsx` is the entry point. It holds the
   skip link, `Header` (logo, app name, `StatusStrip`, `UserMenu`), `Navigation`, `PageArea` (the one `h1`, focus
   on page change) around a `PageErrorBoundary`, `BottomBar` and `MorePanel` (below 768 px), `Footer` and
   `CommandPalette`. Pages change through the History API (`routing.ts`); `decideRoute` is pure, with no backend
   call. `apps/web/src/app/App.tsx` connects the sign-in (F-004) to the shell.
5. **Marker and accessibility (T063 to T073).** `StatusStrip` names the mode and shows "SIMULATED DATA" unless the
   web and backend modes are both exactly `live`. It names a mode only if the two agree; otherwise "unknown". F-004's
   sign-in pages show the strip too. `design-tokens.css` adds the focus outline, the forced-colours rules and the
   print rules.
6. **Widths, messages and the call pattern (T074 to T082).** `useNavigationCollapse`, `BottomBar`, `MorePanel`;
   `EmptyState`, `PageMessage`, `PageErrorBoundary` (the one class component) and `HubUnavailable`.
   `useShellSession` holds the `/api/me` call pattern: again on window focus at most once a minute; one confirming
   call after a 401 or 403, then hand-back to F-004's message; no answer, 503 or bad data → the whole frame is
   replaced; after a 429, Try again does nothing until `Retry-After` has passed.
7. **Privacy notice (T083 to T085).** `usePrivacyNotice` and `PrivacyNotice` (a native modal `<dialog>`). Hub
   content is not rendered until "I understand"; Escape closes it with no mark, and the "Read the notice to
   continue." panel reopens it.
8. **Teams, palette and framing (T086 to T092).** `teams-host.ts` reads `host`, `theme` and `page` against fixed
   lists; `Header` becomes a slim bar in Teams; `main.tsx` picks the token set from the theme. `CommandPalette`
   lists the same allowed items. `apps/web/vite.config.ts` sends `Content-Security-Policy: frame-ancestors` with the
   Teams hosts only (constant `TEAMS_FRAME_ANCESTORS`, to be confirmed by the security lead, H6), on the dev and
   preview servers.
9. **Guards and documents (T093 to T103).** `tests/security/shell-source-scan.test.ts`, the observability test in
   `tests/integration/f010-no-hub-role.test.ts`, the pipeline proposal in `pipeline/proposed/`, the architecture
   section, `runbook.md` and `release-notes-draft.md`.

Tests for each task are named in "Task evidence".

## Bundle budget (T001, DG-08)

- **Observed:** the first-load JavaScript of the production build on the base is **144,610 bytes gzip** (one script, `assets/index-*.js`), measured with `tests/helpers/bundle-size.ts` over the output of `tests/helpers/web-build.ts` (Vite's `build` with `NODE_ENV=production`, fixture profile `simulated.json`). The measurement ran before any change to `apps/web` code; the only earlier change under `apps/web` was the regenerated types file `bff-types.ts`, which holds no runtime code.
- **Budget (measured + 20%): 173,532 bytes gzip** (144,610 × 1.2, rounded down).
- **Deviation:** the task says "`npm run build`, then the gzip size". `npm run build` is `tsx scripts/validate-foundation.ts` and writes no web bundle, and `npx vite build` was not permitted in this run, so the figure comes from the Vite `build` call the existing test helper makes. Same configuration file (`apps/web/vite.config.ts`).
- **After the shell (T062), Observed:** `tests/performance/bundle-size.test.ts` passes, so the first load is at or under 173,532 bytes gzip. The exact figure was not printed (the commands that print it needed approval). No `React.lazy` split was needed.

## Performance (T054, T062)

**Observed** (`npm run test:perf:shell`, production build, `vite preview`, simulated, 20 loads per page kind,
`test-results/shell-performance.json`):

| Page kind | p95 load (budget 3000 ms) | Largest LCP (budget 2500 ms) |
|---|---|---|
| home | 31 ms | 52 ms |
| not-ready-yet | 31 ms | 48 ms |
| refused | 29 ms | 48 ms |
| not-found | 25 ms | 36 ms |

Input response (user menu click, Escape): **0**, meaning the browser reported no input event of 16 ms or more
(budget 200 ms). These are local figures; laptop confirmation is F-036 (nfr-verification-plan.md).

The perf config builds to the system temporary folder (`srih-shell-performance-build`), not `apps/web/dist`: a build
under `apps/` made the F-001 foundation scan fail on minified code (Observed, then fixed and Observed passing).

## Stop note (G01), earlier run: history

**Ready for review — stopped at H2 after T041.** Kept as history; this run carried on with the tasks that do not need H2.

- T037 gate: F-008 is merged (GEN-004 approved, pack 2.3.0).
- T041 **Observed**: `npm run generate` then `npm run validate` pass ("Pack validation passed; showcase remains pending"). Pack stays **2.3.0**. A second `npm run generate` made no further change to `generation-log.json` or `shell-answer-key.json` (byte-stable).
- New generation **GEN-005** (regeneration of GEN-004), 179 directory records, review `pending`. The named reviewer must write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml`. That is H2. **Still true.**
- Counts: 70 accounts in the shell answer key (45 Evo-Sim, 25 Gov-Sim); the two board-report readers are `hub_user_active` with outcome `not_allowed`.

### Conflict to decide (G02): F-004's identity answer-key schema

`specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` (line 43) fixes `hub_user_active` to `signed_in`. F-010 FR-025 and D1 make the board reader a `hub_user_active` account whose outcome is `not_allowed`. I did not change the F-004 contract. Two F-004 tests now fail because of it, and I left them failing rather than weaken them: `tests/unit/identity-answer-key.test.ts` ("passes contracts/identity-answer-key.schema.json" and "records the account kind and the expected outcome of each of the 70 accounts", DIR-USER-031). A person decides: relax the F-004 schema (needs a G3 change request) or give the board reader another account kind. **Still open.**

## Checks (T099)

All **Observed** in this session.

| Check | Result |
|---|---|
| `npm run build` | Pass ("foundation: all placeholders build-accepted") |
| `npm run type-check` | Pass |
| `npm run lint` | Pass |
| `npm test` | 396 passed, 2 skipped, **6 files failed (7 tests)**: all from H2 or G02, none from F-010 code. `identity-answer-key.test.ts` ×2 (G02); `records-seed-version.test.ts` ×1, `local-start-simulation.test.ts` ×2 and `local-start-f008.test.ts` ×1 (the seed loader refuses GEN-005 until its review record exists, H2); `records-offline.test.ts` ×1 (runs the F-005 suite inside itself; its only failure is `records-seed-version`) |
| `python3 governance/scripts/check_graph_scopes.py` | Pass, 0 problems (T095) |
| `python3 governance/scripts/check_residency.py` | Pass, 0 region problems; 12 "processing location not recorded" warnings, all in the integration catalogue, which F-010 does not change. No new scope, region or service (T095) |
| `npm run test:e2e` | **64 passed** (F-004 and F-010 specs, fixture seed) |
| `npm run test:perf:shell` | Pass (figures above) |
| `npm run tokens:contrast` | `allPass: true`, 27 rows (T073) |
| `check_traceability.py --feature 010 --stage implement` | **Fails**: requirements without tests FS-CAP-08 and NFR-UX-02 (their test is T088) and NFR-UX-06 (T075, T107). All three tests need H2. Every other requirement has a task and a test |

T099 stays unticked: `npm test` and the traceability check are not green, and what fails cannot be fixed by the
implementer (H2, G02).

## Task evidence

| Tasks | Evidence (Observed) |
|---|---|
| T001 to T033 | Their tests pass under `npm test` (earlier run). |
| T034 | `tests/unit/synthetic/shell-answer-key.test.ts` failed first (no generator), 9 pass now. |
| T035 | `tests/unit/shell-coverage.test.ts` failed first, 5 pass now. |
| T037 | Gate confirmed: GEN-004 approved, pack 2.3.0. |
| T038 to T041 | `directory.json` 1.1.0, `shell.json`, generator changes; GEN-005 pending review. |
| T043, T044, T047 to T052, T055, T057 to T061 | Earlier run; their tests pass (239 shell and sign-in unit tests pass). |
| T054, T062 | `tests/performance/shell-pages.perf.spec.ts`, `playwright.shell.config.ts`; pass (figures above). |
| T056 | `tests/e2e/sign-in.spec.ts` asserts the shell: name and role label "SRIH Engager", no UPN, group id or `@evo-sim.example` in hub content; pass. |
| T063, T066, T067 | `tests/unit/shell/components/StatusStrip.test.tsx` (13); the new "disagree gives unknown" and "sandbox before sign-in" cases failed first; pass. |
| T065 | `tests/unit/sign-in-components.test.tsx` (17) uses `environmentMode` and the fail-safe rule; pass. |
| T064 | `tests/e2e/shell-marker.spec.ts`: 17 pass in simulated mode. Sandbox, missing and unrecognised **not run** (see "Tasks not done"). |
| T068, T071 | `tests/e2e/shell-accessibility.spec.ts` (16) plus F-004's `accessibility.spec.ts` (6): failed first on axe `aria-required-children` (user menu) and on the first Tab stop (focus went to the `h1` under StrictMode); both fixed; 22 pass. Signs in as the fixture Engager until H2. |
| T069, T072 | `tests/e2e/shell-colour-signals.spec.ts` (5) pass with the default profile; the `second-brand.json` run is **not run**. |
| T070 | `tests/unit/shell/components/page-change.test.tsx` (7); pass. |
| T073 | Contrast report `allPass: true`, 27 rows. |
| T074, T076 | `use-navigation-collapse.test.tsx` (5), `BottomBar.test.tsx` (4), `MorePanel.test.tsx` (7); failed first (no module); pass. |
| T077, T080, T082 | `EmptyState.test.tsx` (6), `PageErrorBoundary.test.tsx` (4), `HubUnavailable.test.tsx` (4); failed first; pass. |
| T078, T081 | `use-shell-session.test.tsx` (18, fake clock): 1 call at load, 0 on 20 page moves, focus at most once in 60 s, one confirming call after 401/403, unavailable on 503/no answer, Retry-After; the new cases failed first; pass. |
| T083, T085 | `use-privacy-notice.test.tsx` (7), `PrivacyNotice.test.tsx` (9); failed first; pass. |
| T086, T090 | `teams-host.test.ts` (27), `Header.test.tsx` (5); failed first; pass. |
| T087, T091 | `CommandPalette.test.tsx` (16); failed first; pass. |
| T089, T092 | `tests/e2e/shell-headers.spec.ts` (4): the header checks failed first (no header); pass. |
| T093 | `tests/security/shell-source-scan.test.ts` (7); pass (P10 gap). |
| T095 | See "Checks". |
| T096 | `tests/integration/f010-no-hub-role.test.ts` (6): two refusals give two `request.refused` lines, each with the request id and reason `no_hub_role`, no token and no group id; pass (passed when written). |
| T097 | `pipeline/proposed/ci-f010-additions.yml`, `pipeline/proposed/F-010-handoff.md`. |
| T098 | `docs/architecture/architecture.md`, F-010 section; see "Plan documents updated". |
| T100 to T105 | This file, `runbook.md`, `release-notes-draft.md`. |

## P10 gaps

Tests that could not be seen to fail before their code, each with its reason. No failing-first run is claimed for these.

| Test | Reason |
|---|---|
| T036 `shell-answer-key-isolation.test.ts` | Guard: nothing named the answer key, so it passed when written |
| T055 `bundle-size.test.ts` | Guard: budget is base + 20%, so it passed before any shell code |
| T093 `shell-source-scan.test.ts` | Guard: the code already kept each rule |
| T094 `shell-requests.spec.ts` | Guard; **not written** (needs H2) |
| T096 observability test | Guard on existing logging (F-004 / T014); passed when written |
| T045, T046 | Verification written after the code; **not written** (need H2) |
| T107 `shell-closing-verification.spec.ts` | Verification written after the code; **not written** (needs H2) |
| T054 perf test | The shell existed when it was written; it passed first time |
| T056, T065 | Changes to F-004 tests made after the shell existed; they passed when changed |
| T064, T069 | The marker and forced-colours code existed when the specs were written; they passed first time |
| T070 | The page-change behaviour existed; passed when written |
| T089 framing case | The "another origin cannot frame" case passed once the header existed (the header case failed first) |
| T006, T023, T025, T027, T028, T029 | Earlier run: contracts pre-existed, or not observed failing first |

## Deviations and decisions made while building

- **StatusStrip "unknown".** If the web mode and the backend's mode disagree, the strip says "unknown" (the marker
  stays). Before the backend answers, it shows the web mode. Reason: the strip must not name a mode the two sides
  disagree on (FR-010, FR-031). **Proposal** for the reviewer to confirm.
- **"Read the notice to continue."** The earlier run noted this needed a data-model change. T085's wording gives the
  text, so it is in `apps/web/src/shared/shell/shell-messages.ts` as `privacyNoticePanel`; `data-model.md` is not
  changed.
- **User menu roles as `div`s, not a list.** axe `aria-required-children` refuses a list inside `role="menu"`.
- **Try again after a 429.** A press before `Retry-After` has passed does nothing (no timer, no countdown).
- **`endSession(situation)`.** A confirmed refusal on a later call ends the session with F-004's message for that
  refusal; F-004's `endSession` takes an optional situation (default `session_timeout`, F-004's behaviour).
- **CSP on both local servers.** `frame-ancestors` is sent by `vite dev` and `vite preview`; the hosted value is F-011's.
- **FR-012 "on opening" (open item).** plan.md "Performance and reliability" says the hub-unavailable message shows
  when the backend is down at opening. As built, the first `/api/me` call is F-004's sign-in call, and F-004 shows its
  own message ("The sign-in service is not available right now …"). Changing that would change F-004's approved
  messages and tests (`bff-client.test`, `sign-in-faults.spec`). Not changed; the test (T079) needs H2. **A person
  decides** whether F-004's message is acceptable at opening or a change request is raised.
- **DIR-CHK-03** is relaxed for personas whose `fsRoleRow` is `null` (the board reader), because the board reader cannot sign in (earlier run).
- T012 tests are in a new file rather than the existing one; design-token `valueStatusNote` is taken from the schema constant (earlier run).

## NFR verification (T100, per nfr-verification-plan.md)

| NFR | Evidence | Result |
|---|---|---|
| NFR-UX-01 | `shell-accessibility.spec.ts`, `accessibility.spec.ts` (Playwright) | Pass at 1280 and 1000 px, light theme. 375/320 px, dark and contrast themes, hub-unavailable page: **not run** (T107, H2) |
| NFR-UX-01 (independent audit) | — | Not in F-010 (OI-01) |
| NFR-UX-02 | Playwright, Chrome channel | Chromium/Chrome pass. Edge and a real Teams client **not run** (H9, F-018); `shell-teams.spec.ts` (T088) needs H2 |
| NFR-UX-03 | `test-results/contrast-report.json` | Pass, `allPass: true`, 27 rows |
| NFR-UX-04 | `shell-colour-signals.spec.ts` | Pass (forced colours, greyscale) |
| NFR-UX-05 | `shell-accessibility.spec.ts` keyboard walk, Escape; `CommandPalette.test.tsx` | Pass |
| NFR-UX-06 | `BottomBar`, `MorePanel`, `use-navigation-collapse` unit tests | Unit pass. The e2e at 1280/1000/375/320 (T075, T107) **not run**, needs H2 |
| NFR-UX-07 | `shell-colour-signals.spec.ts` (profile tokens), `apply-tokens.test.ts` | Pass with the default profile; second brand **not run** |
| NFR-UX-09 | Review by a named reviewer | **Pending (H7)** |
| NFR-UX-10 | `shell-messages.test.ts`, `PageMessage`/`EmptyState` tests, `sign-in-faults.spec.ts` | Pass; backend-down e2e (T079) needs H2 |
| NFR-PRV-06 | `use-privacy-notice.test.tsx`, `PrivacyNotice.test.tsx`, `Footer.test.tsx` | Unit pass; the fresh-browser e2e (T084) needs H2 |
| NFR-AVL-12 | `use-shell-session.test.tsx`, `HubUnavailable.test.tsx` | Unit pass; backend-down e2e (T079) needs H2 |
| NFR-PERF-02 | `test-results/shell-performance.json`, `bundle-size.test.ts` | Pass |
| NFR-PERF-11 | `test-results/shell-performance.json` | Pass (local; laptop confirmation F-036) |
| NFR-ARC-10 | `shell-source-scan.test.ts`, profile tests | Pass |
| NFR-INT-02, NFR-INT-05 | `environment-mode.test.ts`, `StatusStrip.test.tsx`, `shell-marker.spec.ts`, `f010-fixture-profiles.test.ts`; `check_graph_scopes.py` | Pass in simulated mode; other web modes in e2e **not run** |
| NFR-INT-11 | — | Not run by an agent (a person; H6, H9) |
| NFR-SEC-D07 | `shell-answer-key-isolation.test.ts`, `synthetic-only.test.ts` | Pass |
| NFR-SEC-D08 | `UserMenu.test.tsx` (markup in a name shows as text), `shell-source-scan.test.ts` | Pass |

## Threat-model checks (T101, per threat-model.md)

| Threat | Test | Result |
|---|---|---|
| T-01 | `route-decision.test.ts`, `RefusedPage.test.tsx`; refused page in `shell-accessibility.spec.ts` | Pass |
| T-02, P-06 | `route-decision.test.ts` (same decision for `/admin/<anything>`), `refused-message.test.ts` | Pass |
| T-03 | `UserMenu.test.tsx` (markup name as text), `shell-source-scan.test.ts` (no `innerHTML`) | Pass |
| T-04 | `shell-user-view.test.ts`, `sign-in.spec.ts` (no UPN or group id on screen) | Pass |
| T-05 | `f010-no-hub-role-decision.test.ts`, `f010-no-hub-role.test.ts` | Pass |
| T-06 | `f010-no-hub-role.test.ts` (same body for both reasons), `bff-auth-contract.test.ts` | Pass |
| T-07 | `environment-profile.test.ts`, `shell-answer-key.test.ts` (generation stops on disagreement) | Pass |
| T-08 | `environment-profile-tokens.test.ts` (schema), `apply-tokens.test.ts` | Pass |
| T-09 | `web-settings.test.ts`, `web-bundle-secrets.test.ts`, `shell-answer-key-isolation.test.ts` | Pass |
| T-10 | `environment-mode.test.ts`, `StatusStrip.test.tsx`, `sign-in-components.test.tsx`, `shell-marker.spec.ts` | Pass (e2e in simulated mode only) |
| T-11 | `teams-host.test.ts` (unknown values and `page=https://x`, `page=../admin` ignored) | Pass |
| T-12 | `shell-teams.spec.ts` (T088) | **Not written, needs H2.** Inferred covered by `teams-host.test.ts` plus `route-decision.test.ts` |
| T-13 | `use-navigation-collapse.test.tsx`, `use-privacy-notice.test.tsx`, `shell-source-scan.test.ts`, `sign-out.spec.ts` | Pass |
| T-14 | `PageErrorBoundary.test.tsx` | Pass |
| T-15 | — | Not applicable (threat model) |
| T-16 | `use-shell-session.test.tsx`, `HubUnavailable.test.tsx` | Unit pass; e2e T079 needs H2 |
| T-17 | `shell-answer-key-isolation.test.ts`; dependency-cruiser rule is H3 | Pass |
| T-18 | F-004 seed review check: `local-start-*` and `records-seed-version` refuse GEN-005 without its review record | Control working (those tests fail until H2) |
| T-19 | `shell-headers.spec.ts` (header list; another origin cannot frame) | Pass locally; hosted header F-011; host list H6 |
| T-20 | `Footer.test.tsx` (Help: `target="_blank"`, `rel="noopener noreferrer"`) | Pass |
| T-21 | `use-shell-session.test.tsx` (call counts) | Pass |
| P-01 | `UserMenu.test.tsx` (roles only when the menu is open) | Pass |
| P-02 | `use-privacy-notice.test.tsx` (stored value exactly `yes`) | Pass |
| P-03 | `use-privacy-notice.test.tsx`, `Footer.test.tsx` | Unit pass; e2e T084 needs H2 |
| P-04 | `synthetic-only.test.ts`, `pack-synthetic-only.test.ts`; seed review H2 | Pass; review pending |
| P-05 | `PrivacyNotice.test.tsx` (placeholder label shown) | Unit pass; e2e T084 needs H2 |

Security scans: `check_graph_scopes.py` 0 problems; `check_residency.py` 0 region problems; `web-bundle-secrets`,
`foundation-scan` and `shell-source-scan` pass.

## Tasks not done, and why

| Task | Why |
|---|---|
| T042, T045, T046, T053, T075, T079, T084, T088, T094, T107 | Need H2 (a seeded account picked by role from the reviewed GEN-005 seed) |
| T068 | Written and passing (22) on the fixture Engager; tagged "needs H2", ticked after T042 swaps in a seeded Engager |
| T064 | Simulated-mode runs pass; the sandbox, missing and unrecognised runs need `SRIH_PROFILE=…`, a command refused in this environment. **Not run** |
| T069 | Default-profile runs pass; the `second-brand.json` run is **not run** for the same reason |
| T099 | Ran in full; `npm test` (H2, G02) and traceability (H2) not green |

## Spec ordering note (DG-13)

No reorder of FR-025 to FR-031 in `spec.md` (G3 note); the checklist stage did not run for this feature.

## Plan documents updated

- `docs/architecture/architecture.md`, F-010 section (T098): heading and status (built, awaiting G5); containers (bottom bar, More panel, command palette); opening sequence (strip "unknown" rule, privacy-notice gate); failure paths (backend down at opening shows F-004's message as built; later 401/403 confirmed once; Retry-After; CSP on dev and preview servers, H6); answer-key generation GEN-005; rollback to F-008's seed per G3 carry-in 2; repository layout line.
- No other plan document changed. `plan.md`, `spec.md` and `data-model.md` are unchanged.

## Rollback

See `runbook.md`. One revert returns to F-008's seed (pack 2.3.0, GEN-004); no regeneration. **G3 carry-in 2
supersedes plan.md "Rollback"**, which still says pack 2.2.0 / GEN-003.

## Open items for people

| # | What | Owner | Blocks |
|---|---|---|---|
| H1 | F-008 merged into the base | Tech lead | **Done** (GEN-004 approved, pack 2.3.0) |
| H2 | Review record for GEN-005 (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml`) | Named reviewer (product owner) | T042 and the tasks listed above; 7 failing tests |
| H3 | dependency-cruiser rule: product code never imports `data/synthetic/answer-key` | Tech lead | G5 |
| H4 | Glossary terms: hub user, security role, shell, navigation item, environment mode | Glossary owners | G5 |
| H5 | Install `pipeline/proposed/ci-f010-additions.yml` (see `F-010-handoff.md`) | Tech lead | G5 |
| H6 | Confirm the Teams host list in `TEAMS_FRAME_ANCESTORS`, in sandbox mode | Security lead | G6 |
| H7 | Year 8 reading-level review of every shell message; record it here | Named reviewer | G5 |
| H8 | Place any 1.1.0 UST profile under `environments/` | Tech lead | Not a build blocker |
| H9 | Sandbox, real Teams client and Edge runs | A person with UST tenant access; F-018 | G6, F-018 |
| G02 | F-004 identity answer-key schema vs board reader outcome | Product owner / tech lead | 2 failing tests |
| FR-012 | Backend down at opening: F-004's message as built vs the plan's hub-unavailable message | Product owner | Decision |
| Modes | Run T064 (sandbox, missing, unrecognised) and T069 (second brand) with `SRIH_PROFILE` | Implementer or tech lead | T064, T069 ticks |

## Verification fix attempt (2026-12-03): no change made

`.sdd-verify/verify.log` shows 7 failing tests in 5 files. These are the same 7 already recorded above. Each one needs a person to act, so I changed no code and no test:

- **H2 (5 tests):** `records-seed-version.test.ts` ×1, `local-start-simulation.test.ts` ×2, `local-start-f008.test.ts` ×1 and `records-offline.test.ts` ×1. The seed loader refuses GEN-005 because `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` does not exist. That folder is human-owned. The named reviewer has to write the record. If I went back to GEN-004, F-010's `fsRoleRow` change would be undone.
- **G02 (2 tests):** `identity-answer-key.test.ts`. The F-004 schema fixes `hub_user_active` to `signed_in`, but under F-010 FR-025 and D1 the board reader (DIR-USER-031) is `not_allowed`. That is a conflict between approved sources, so a person has to decide it. Making the test or the schema accept the new value would weaken an approved contract.

I did not re-run `npm test` because nothing changed. The reviewer can read the failing log at the PR gate.

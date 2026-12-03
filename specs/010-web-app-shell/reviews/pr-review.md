# Independent review: pr gate

Pass: 1

Feature: 010-web-app-shell (F-010). Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md` (2.4.0),
plus the Implement items of `prompts/author-self-check.md`. Scope: `git diff chore/sdd-factory-setup` on `sdd/F-010`,
including the uncommitted working-tree changes (convergence feedback 2). The F-008 files in the diff against `main`
came in through the base-branch merge (69445b9) and were not reviewed here.

Blocking findings: 1

## First item: stale approvals (expected at this gate, listed for the approver)
- **G4 STALE** (Observed, `check_gate.py --gate G4`): `tasks.md` changed after approval. Beyond ticking boxes, the
  scope text of **T064** and **T107** was rewritten (uncommitted). In sandbox, missing and unrecognised web modes, the
  end-to-end marker and axe checks now cover only the sign-in page and the sign-in message. The signed-in page kinds,
  the hub-unavailable page and the themes are now checked in simulated mode only, and the hub-unavailable marker in the
  other three modes is checked by a component test. A person directed this in convergence feedback 2, item 1(b). The
  approver should see that it narrows the end-to-end evidence for **SC-003** ("100% of shell pages and states … in
  sandbox mode and with the mode missing or unrecognised"). In those modes, the marker on signed-in pages now rests on
  `StatusStrip.test.tsx`, `environment-mode.test.ts` and `HubUnavailable.test.tsx`. Re-approve G4 with that narrowing
  accepted, or ask for a different route.
- **F-004 contract changed:** `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` is now 1.1.0
  (G02 decision, T109). F-004's G3 for this file must be re-approved at this gate, as the implementation notes say.
- G0–G3 and the baseline: `check_gate.py --gate G4` reported only the G4 staleness, and `--baseline` passed
  (Observed). I relied on the existing approval records for G0–G3.

## Blocking
- `specs/010-web-app-shell/implementation-notes.md`, "Open items for people" (rows H3, H4, H5 and H7), and
  `governance/packs/010-web-app-shell/G5-pack.md` lines 88–89: the work's own records list four person actions as
  blocking **G5**, and none is done.
  - **H7:** the Year 8 reading-level review of every shell message (NFR-UX-09, FR-016) is "Pending".
  - **H3:** the dependency-cruiser rule that stops product code importing `data/synthetic/answer-key` (threat T-17,
    FR-027, NFR-SEC-D07) does not exist. I searched `.dependency-cruiser.cjs` for "answer-key": no match.
  - **H4:** the glossary terms "hub user", "navigation item" and "environment mode" are not in
    `governance/harness/glossary.yaml` (searched: no match), yet the code uses them (RD-11).
  - **H5:** the CI proposal `pipeline/proposed/ci-f010-additions.yml` is not installed.

  Approving now would pass the code gate with a required reading-level review undone and one listed control for T-17
  enforced only by a test, not by the architecture rule. **Fix:** the named reviewer records the H7 review in
  `implementation-notes.md`; the tech lead adds the H3 rule and installs H5; the glossary owners add the H4 terms. Or
  the approver records, in the G5 approval, an explicit decision to carry each one to a named later gate.

## Worth fixing
- `tests/e2e/shell-colour-signals.spec.ts` "the brand comes from the profile" with
  `tests/fixtures/environment-profiles/second-brand.json`: T069 says the second brand changes "the computed colours,
  font size and spacing … with no code change". `second-brand.json` overrides only `color.brand.primary` (in light,
  dark and contrast). The font-size and spacing assertions therefore compare against the package defaults, and would
  still pass if profile overrides for those tokens were ignored. `tests/unit/design-tokens/apply-tokens.test.ts` has no
  case where a *valid* `font.size.body` override (14–16 px) is applied; it tests only that out-of-range values are
  refused. Spacing cannot change at all, because the profile schema fixes `space.unit` to the constant `8px`.
  **Fix:** add `"font.size.body": "15px"` (or 14px) to `second-brand.json` and a unit case that a valid font-size
  override is applied, and state in `implementation-notes.md` that spacing is fixed by FS §9.2, so T069's "spacing"
  clause cannot apply. (FR-017, NFR-UX-07)
- `apps/web/src/features/shell/components/Navigation.tsx` line 39 (`item.path === currentPath`) with
  `apps/web/src/shared/shell/routing.ts` line 6: `decideRoute` cleans a trailing slash, so `/stakeholders/` shows the
  Stakeholders page. The navigation, however, compares the raw `location.pathname`. On that address no item gets
  `aria-current="page"` or the current-item mark (FR-021, NFR-UX-04). The same applies to `MorePanel`, which reuses
  `NavigationGroups`. **Fix:** compare against the same cleaned path `decideRoute` uses (export `cleanPath`, or pass
  `decision.item.path` down), and add one component test for `/stakeholders/`.
- `specs/010-web-app-shell/implementation-notes.md` line 130, "How to read this change" item 3: it still says
  "Generation GEN-005 is waiting for its review (H2)". H2 is done (line 433), so the pull request note no longer
  matches the diff (E06 check 7, RD-29). **Fix:** say GEN-005 was reviewed and approved on 2026-12-03.
- `test-results/`: `contrast-report-e2e-profile.json` and `.last-run.json` are committed. The first is deleted in the
  working tree, because the e2e run rewrites it. `contrast-report.json` and `shell-performance.json`, which the NFR
  table cites as the evidence for NFR-UX-03, NFR-PERF-02 and NFR-PERF-11, are untracked. The cited evidence is
  therefore either missing from the branch or overwritten by the next run. **Fix:** copy the evidence files the G6 pack
  relies on into `governance/packs/010-web-app-shell/` (or the feature folder) and stop tracking `test-results/`
  (a person changes `.gitignore`).
- Commits: the branch's F-010 work is in three `wip(F-010)` commits (7365a9b, 8abe869, d7a7203), plus uncommitted
  changes. It is not one task per commit with `T### [FR-###]` messages (AGENTS.md "Commits", RD-27), and the change is
  about 14,000 lines against the 400-line RD-27 target. The coordinator, not the implementer, makes the commits
  (convergence feedback 2, item 3). **Fix:** a person decides how the branch is committed or squashed before merge,
  and records the RD-27 size exception in the pull request.
- `apps/web/src/features/shell/hooks/useShellSession.ts` lines 56–57 with F-004's `bff-client` `onRefused:
  client.clearCache`: the "one confirming call after a 401/403" (DG-14) never reaches the backend. The first refusal
  clears the token cache, so the second call fails in the sign-in client. The outcome a person sees is still correct
  (F-004's message, no shell), and the implementer flagged this as R1 (Observed in `shell-faults.spec.ts`: one
  `GET /api/me`). **Fix:** the product owner confirms that this behaviour is acceptable, or raises a change to F-004's
  refusal handling. No code change is needed if it is confirmed.
- `specs/010-web-app-shell/plan.md` "Rollback" still names pack 2.2.0 / GEN-003. The notes say G3 carry-in 2
  supersedes it. **Fix:** correct it at the next plan change (not this branch).

## Decisions taken during the build, for the approver to confirm by approving

| Item | Default taken | Where | Contradicts a source? |
|---|---|---|---|
| Strip says "unknown" when the web and backend modes disagree | Accepted by product owner (T111) | `StatusStrip.tsx` `modeText` | No; fail-safe, marker stays |
| Backend down at opening shows F-004's message, not the hub-unavailable message | Accepted (T108) | `App.tsx`, `shell-faults.spec.ts` | No; decided by the product owner against Story 6 scenario 1 |
| `/stakeholders/ABC` for an Engager is "not found"; the refusal is tested with a Compliance Reviewer | Pending (R1) | `route-decision.ts` line 39, `shell-refused.spec.ts` | No; matches the spec edge case "record identifier … not found" |
| Hub-unavailable marker in non-simulated modes tested by a component test only | Pending (R2) | `HubUnavailable.test.tsx` | Narrows the SC-003 evidence (see first item) |
| `frame-ancestors` on the dev and preview servers | Accepted (T112) | `vite.config.ts` | No; the host list is still H6 |
| e2e backend rate limit raised to 1,000/min in a copy of the profile | Taken by the implementer | `tests/e2e/global-setup.ts` | No; test-only, under `.local/`, and the limit stays tested in F-004 |

## Checked and found sound
- **Produced output counted** (Observed, `jq` over `data/synthetic/answer-key/shell-answer-key.json`):
  - 70 entries: 41 `shell_shown`, 3 `not_allowed` (2 board readers who are `hub_user_active`, 1 `no_hub_group`) and
    26 `not_signed_in` (25 Gov-Sim mailboxes and 1 disabled leaver).
  - Each of the nine roles has at least one single-role active account (engager 18, executive 4, approver 2, data
    steward 2, S&E lead 2, support admin 2, relationship owner 1, hub administrator 1, compliance reviewer 1), and 8
    accounts hold several roles. This meets FR-026.
  - The navigation for each single-role account matches the FR-006 table exactly, including Compliance Reviewer and
    Support Admin = Home only, Hub Administrator = Home + Admin, and Data quality for S&E Lead and Data Steward only.
  - Refused entries carry no roles and no navigation (FR-025).
- **The navigation setting** in `tests/fixtures/environment-profiles/simulated.json` matches the FR-006 table row for
  row. `packages/navigation-catalogue` holds the 15 items in FS §9.3 order, the 9 role ids and the exact FS §2.2
  labels.
- **SC-001 coverage:** `tests/e2e/shell-identity.spec.ts` loops over every `shell_shown` entry (41) and compares the
  name, role labels and navigation keys exactly with the answer key.
- **Marker rule** (`environment-mode.ts`): the marker is hidden only when the web mode is exactly `live` and the
  backend mode is absent or `live`. A missing, misspelt or wrong-case value shows it. `StatusStrip` has no control,
  and the reserved connector place has a fixed width (FR-010, FR-011, FR-031).
- **Backend:** `auth-decision.ts` step 9 refuses an account whose hub groups grant no role, with reason `no_hub_role`
  and the same 403 body as any other refusal (T-05, T-06). `hub-roles.ts` gives the union of roles in fixed order.
  The profile loader checks that every hub group has exactly one `hubGroupRoles` entry and that there are 15
  navigation rows in order, with messages that name the setting and no value. `/api/me` 1.1.0 adds `roles` and
  `environmentMode` only.
- **Browser boundary:** `pickWebSettings` copies no `hubGroupRoles`, group id or credential into the bundle (T-09).
  The logo must be a same-origin `/assets/` path. Help becomes a link only for a client-set http(s) value, with
  `rel="noopener noreferrer"` (T-20). Token overrides go through `isSafeTokenValue` and `style.setProperty`, never CSS
  text (T-08). The Teams `page` value is mapped to a catalogue key, never used as a path (T-11).
- **Routing:** `decideRoute` is pure and makes no backend call. The refused text depends only on the roles needed, so
  it is identical for an address with or without a record id (FR-030, T-02). The page error boundary is keyed by
  path (FR-014).
- **Session:** one call at sign-in, focus calls at most one a minute, no call on a page move. On no answer, a 503 or a
  bad answer, the shell is replaced with no stale name, roles or navigation. `Retry-After` is honoured.
  `fetchSignedInUser` never throws, so the `calling` guard cannot stick (FR-012, T-16, T-21).
- **Privacy notice:** the hub is not rendered until "I understand". The stored mark is exactly `yes` and holds no
  personal data, and blocked storage fails toward showing the notice (FR-022, P-02, P-03).
- **Fail-closed analysis** (convergence feedback 2): `msal-client.ts` sets `protocolMode: OIDC` only for
  `environmentMode === "simulated"`, so sign-in against the mocks fails in the other modes. The new e2e test asserts
  that the marker stays, the sign-in button returns and no hub content, navigation or user menu appears. The
  simulated-mode cases were not weakened: the only renamed one is the 200% zoom case, which still runs on Home in
  simulated mode.
- **`scripts/run-e2e-with-profile.ts`** accepts only an existing fixture profile under
  `tests/fixtures/environment-profiles/`, refuses `..` and adds no dependency.
- **Protected files:** the run changed nothing under `.github/`, `prompts/`, `AGENTS.md`, `CLAUDE.md`,
  `governance/standards|harness|semantics|baseline|decisions`, or the constitution. The differences in
  `.specify/memory/constitution.md` and `docs/review/R-F-008-*` against the base branch exist only because the base
  branch moved after 69445b9. The files the run added under `governance/` are packs and the approval records for this
  feature.
- **No secret, Graph scope, region, live connector or real data:** `check_graph_scopes.py` found 0 problems and
  `check_residency.py` found 0 region problems (Observed). The fixtures use the `*.example` simulation domains, and no
  connector or profile is set to `live`.
- **Readability:** the files are small (the largest component, `Shell.tsx`, is 124 lines; functions are well under
  40 lines). Every file has a header comment with requirement ids, comments explain why, names follow the FS terms,
  and there is no clever code (RD-01 to RD-19). "How to read this change" exists and, apart from the stale line
  above, matches the diff.
- **Checks re-run by this reviewer** (Observed, this session):
  - `npm run build`, `npm run type-check` and `npm run lint` pass.
  - `npm test`: 404 files, 3,348 passed, 2 skipped, 0 failed.
  - `check_traceability.py --feature 010 --stage implement` passes.
  - **Not run by this reviewer:** `npm run test:e2e`, the four `test:e2e:mode-*` and `test:e2e:second-brand` scripts,
    and `test:perf:shell`. Those results come from the implementer only (implementation notes, "Checks").

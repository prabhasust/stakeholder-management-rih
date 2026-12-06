# G5 pack — F-050 design system and modern UI theme — prepared by agent for human review

**Needs input.** T001 to T040 are ticked and every check ran. Simulated mode only; nothing was committed, pushed, merged or deployed. Four checks did not pass and one did not run; they are listed in section 4 and are for you to decide. The pack is in `governance/packs/F-050/` because the run instruction named that path; earlier F-050 packs are in `governance/packs/050-design-system-and-modern/`.

## 1. What you are approving

| File (SHA-256, first 12) | |
|---|---|
| `specs/050-design-system-and-modern/tasks.md` (ticks only) | `88a01c9914c0` |
| `specs/050-design-system-and-modern/implementation-notes.md` (has "How to read this change", the plan documents updated, the T036 lists and findings F-1 to F-7, the T040 NFR evidence) | `9610e8eaee7e` |
| `specs/050-design-system-and-modern/sandbox-handoff.md` | `b601ac2c9b98` |
| `docs/runbook-f050.md`, `docs/release-notes/f-050.md` (draft) | `d97835e9117c`, `c4a94406b29a` |
| `pipeline/proposed/f050-design-system-checks.yml` and `.md` (a code owner installs; nothing under `.github/` was written) | `cd25812570ca` |

The rest of the change is in the working tree and the `wip(F-050)` snapshot commits: `packages/design-tokens/`, `apps/web/src/shared/` and `features/`, `services/bff/src/records/` and `register/`, `data/synthetic/`, `scripts/`, `tests/` and `evidence/`. The new pictures are in `specs/050-design-system-and-modern/evidence/after/` (36) and `evidence/patterns/` (33 and `index.md`).

**Stale approvals (expected, AGENTS.md):** G3, because plan documents were updated as tasks told the implementer (`docs/architecture/architecture.md` §13, and the CR-F050-01 to -03 contract files listed in "Plan documents updated"); G4, because `tasks.md` was ticked. A person re-approves them with this gate.

## 2. Summary in five lines

1. One design system: three token tiers, three value sets (light, dark, contrast), two densities; every screen reads tokens only, and `npm run lint` now fails on any literal colour, length or time (0 findings).
2. A trust strip under every record name, from backend-only words in profile 1.4.0 (`trustStrip.whoCanSee`); a `?view=card` reply and a hover preview card through the same door and access decision as the full record.
3. People grid, count tiles, tabs, organisation chart, profile card and the other patterns; the style guide at `/design-system` shows them in simulated and sandbox mode only (lazy chunk).
4. Evidence: accessibility 118 passed, motion and density 14, brand switch 17, themed performance 3 (worst p95 load 1,032 ms; first load 169,282 bytes gzip against 173,532), 36 after-pictures and 33 pattern pictures.
5. The work-record and social-feed families, the command bar and Ask pane, the quick view and pinned order moved to F-051 (`review/moved-to-F-051.md`).

## 3. Trace coverage

Every task has trace IDs; no task cites an ID missing from the spec. `check_traceability.py --feature 050 --stage tasks` reports **TRACEABILITY FAILED**: 31 requirements without tasks. This is the same list as in the G4 `traceability.md`; 29 of them are named in `review/moved-to-F-051.md`. **BRU-012 and BRU-014 are named nowhere in F-050's tasks or in the moved list**; the spec owner decides where they go.

## 4. Review results — checks (Observed this session, 2026-12-07)

| Check | Result |
|---|---|
| build | ✔ |
| test (`npm test`) | ✘ 6,221 passed, 2 failed (below) |
| lint | ✔ eslint clean, token-use 0 findings (fail mode) |
| type-check | ✔ |
| scan | `foundation-scan` ✔; no `npm run scan` script exists; gitleaks **not run** (not installed) |
| residency, graph-scopes | ✔ ✔ (0 problems; 12 unrecorded-location warnings that were already there) |
| e2e (`npm run test:e2e`) | ✘ 512 passed, 2 failed, 58 skipped (baseline 339 passed, 1 failed, 3 skipped) |
| mode scripts | ✔ sandbox 15, live 1, missing 14, unrecognised 14 passed |
| accessibility, motion, brand switch, themed performance, bundle | ✔ |
| probe | `incomplete`: documents and Outlook doors pass; record doors not tested (no backend in the standalone probe); the ring-fence test files pass |
| Spectral | **not run** (not installed; open for the tech lead, G3 condition 5) |

Failures, none caused by a change in a file F-050 touched, but not shown to fail at a baseline either:
- `tests/system/record-doors.test.ts` `fs_acc_01` gets 429 where 403 is expected (per-address rate limit), also on a solo run; `tests/integration/records-offline.test.ts` reruns it. OPEN.
- `register-confirm.spec.ts` (UI-06) fails after `register-archive.spec.ts` has archived the record it reads; run alone it passes 5 of 5. OPEN, first noted at T029.

**Findings for you (test changes that touch a behaviour assertion; section "T036" of the notes):** F-1 access-log counts 101 to 103 and 149 to 147 (pack grew by two issues); F-2 `generator-access-cases` `=== 101` loosened to `>= 101`; F-3 `tokens.test.ts` exact 19 tokens now "contains the 19"; F-4 `contrast.test.ts` 27 rows now computed; F-5 `register-pack-items` set gains five ids; F-7 **component behaviour:** choosing a spacing in the user menu now closes the menu and returns focus to the button.

## 5. Assumptions and open questions

Open items OI-F050-01 to -08 with owners and gates are in `sandbox-handoff.md`. Assumptions taken by default are in `implementation-notes.md` "Decisions taken by default" and the run additions (loader rule for ring-fence words in phrases; board column rule; chip roles; the profile card's action per build state; no topic chips or quick links on a live page until a feature registers them). The first-load budget was met by loading the person page, the two create forms, the organisation page and the proving record page on demand.

## 6. Changes since last approval

Other-feature files changed (CR-F050-01 to -03): F-010's three contract schemas and its stylesheet (moved to `shell.css`), F-013's records contract and `building-blocks-ui.md`, F-014's register contract and `register-screens-ui.md`, and their screens and tests. `tests/fixtures/environment-profiles/sandbox.json` was raised to schema 1.4.0. The person to update: `infra/profiles/ust-internal.proposed.profile.json` (hosting configuration, not written by the build).

## 7. Agent self-check

Followed: synthetic data only; no live connector, tenant or deploy; no human-owned file, `spec.md`, `plan.md` or task wording edited (`tasks.md` ticks only); no `.github/` file written. Tests were written first and seen to fail (T001, T006, T011 and the T013 to T032 entries). A `package.json` script `test:e2e:shots-patterns` was added to run the pattern pictures. Not done: the four tracked `test-results/` files deleted by e2e runs were not restored (a restore needed approval); gitleaks and Spectral not run. No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve until you have decided: the `fs_acc_01` 429 failure (fix or accept), the two traceability IDs, the loosened assertions F-2 to F-4, and the user-menu change F-7. If those are accepted, approve G5 with the sandbox runs in `sandbox-handoff.md` as conditions of release.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/tasks.md` | G4-approved, ticked | `88a01c9914c0` |
| `specs/050-design-system-and-modern/implementation-notes.md` | this run | `9610e8eaee7e` |
| `specs/050-design-system-and-modern/nfr-verification-plan.md` | G3-approved | not recomputed |

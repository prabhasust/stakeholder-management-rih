# G5 pack — 011-azure-hosting-as-code (F-011) — prepared by agent for human review

**Needs input.** The profile check, the describe step, the fixtures, the proposed UST profile and the documents are done and tested. The Bicep templates are written but **no template was compiled or linted, and the `tests/infra/` suites did not run**, because the Bicep CLI is not installed here. `npm run lint`, `npm run type-check` and gitleaks also did not run. A person must run them before this pack can be approved (section 8).

Addressed to the product owner and tech lead (the same person under WVR-001).

## 1. What you are approving (files and hashes, first 12 characters of SHA-256)

| File | Hash |
|---|---|
| `specs/011-azure-hosting-as-code/tasks.md` (48 of 79 boxes ticked) | `166b462f8a13` |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | `c97ff3e34003` |
| `infra/environment.bicep` | `5e52ca3b59e6` |
| `infra/mock-hub.bicep` | `9549cfcf7907` |
| `scripts/profile-check/rules.ts` | `63d571a1a8f4` |
| `scripts/profile-check/check-profile.ts` | `190b9390b7b9` |
| `scripts/hosting/describe-hosting.ts` | `e7a80f5d137d` |
| `infra/profiles/ust-internal.proposed.profile.json` | `9a65edb2c415` |

The rest of the diff: `scripts/` (check and describe), `contracts/environment-profile/` (the three approved schemas, unchanged), `infra/modules/` (14 modules), `tests/` (fixtures and 28 test files, 10 of them structural), `docs/` (6 ADRs, runbook, release note, architecture section 8), `pipeline/proposed/infra.yml`.

## 2. Summary in five lines

1. `npm run check:profile` refuses a region outside Australia, a secret, a literal where a named reference belongs, a hub in a client profile and the other unsafe cases, naming the field and never the value.
2. `npm run hosting:describe` turns an accepted profile into `template.json` and `parameters.json` outside the repository; the same code serves a UST and a client profile; no environment value is in a template.
3. `infra/` holds the two entry templates and 14 modules for the 18 resource types of the plan; the proposed UST profile has exactly 12 placeholders.
4. Unit evidence: 439 tests pass, 0 fail; the 68 structural tests are skipped without the Bicep CLI.
5. How to read it: `specs/011-azure-hosting-as-code/implementation-notes.md`, "How to read this change".

## 3. Trace coverage

`check_traceability.py --feature 011 --stage tasks` and `--stage implement`: **Observed** passed (no requirement without a task or a test). Several IDs are cited only by skipped `tests/infra/` suites: written, not run. FR-001 to FR-027 and SC-001 to SC-008 are covered by TS-01 to TS-47; FR-024 is a G3 cost review (a counting check was added).

## 4. Review results

No independent review (E06, E12, E14) was run in this session. Please run E06 (readability) and E14 (infrastructure cost) before approving.

## 5. Assumptions and open questions

| # | Item | Owner |
|---|---|---|
| 1 | The approved schemas leave many properties without a `description`, so TS-18's "every property" cannot hold without a contract change (notes, deviation 1). Add descriptions by a change request, or relax TS-18 | Product owner |
| 2 | An Azure budget has no currency property, so "in AUD" is confirmed at S-07, not in the template (deviation 4) | Cost owner |
| 3 | Three more resource types are tag-exempt (an A record, a DNS zone group, a module deployment); S-01 confirms (deviation 3) | Architect, cost owner |
| 4 | `pipeline/proposed/infra.yml` instead of `ci.yml`, because the F-001 test forbids "azure" in `ci.yml` (deviation 2) | Tech lead installs it |
| 5 | ASSUMPTION: the six built-in role ids in the templates are right (from memory); S-01 shows them | Tech lead |
| 6 | ASSUMPTION: the compiled-template shape the structural tests expect; expect to adjust some assertions on the first run | Tech lead |
| 7 | Quickstart section 1 names `ust-internal.filled.profile.json`, which was not a task | Plan edit later |
| 8 | Unit prices (PD-01), the tenant-side access set-up and the replanning items stand as in the plan | Cost owner; product owner |

## 6. Changes since last approval

`tasks.md` changed only by ticking boxes. One plan document changed: `docs/architecture/architecture.md` section 8 (the budget currency sentence and an "as built" paragraph). A person re-approves it here; the gate check still passes G3 and G4 in this checkout.

## 7. Agent self-check

- Rules followed: no human-owned file edited; nothing under `environments/`, `.github/`, `.claude/`, `governance/` (except this pack) written; no `az`, no sign-in, no deploy, no network; no new npm package; synthetic data only (all-zero identifiers, `example.invalid`); no commit, push or pull request, as the implement guardrails say.
- Checks, this session: build **Observed** passed; test **Observed** 439 passed, 68 skipped, 0 failed; residency **Observed** passed; Graph scopes **Observed** passed; traceability **Observed** passed.
- Checks not run: lint, type-check (no `node_modules/.bin` in this worktree); `test:infra` and `bicep lint` (no Bicep CLI); gitleaks (needed approval).
- Stop events: none. Injection suspects: none.
- Test-first: failing runs were observed for T004 to T007, T013 to T018 and T062; not observed for T027 to T030 or the infra suites (notes, "Test-first evidence").
- Change made to existing tests: none. Four lines of mine were changed so that the F-001 secret scan passes.

## 8. Recommendation (the agent's, not a decision)

**Do not approve yet.** Approve the profile check, the describe step, the proposed profile and the documents once a person has run, with the pinned Bicep CLI (`0.37.4`): `npm run test:infra`, `npm run lint`, `npm run type-check` and `gitleaks detect --source . --config .gitleaks.toml --no-banner`, and fixed any template or assertion they show. Then tick T032, T035 to T061, T068, T071 and T075 as they pass.

## Alignment review (what is built, what is next, drift, ideas)

- **Built:** the safety layer that matters most to the intent: an unsafe profile cannot be described, so Australian residency, no secrets in the repository, no simulation in a client profile and no Production in the UST environments are enforced before any deploy. Hosting as code is written but unproven.
- **Next:** a person compiles and lints the templates (the first real test of them); the deployment feature (images, pipeline, drift, certificate-expiry alerting) and the mock package items are the next dependencies; nothing can be deployed before the cost owner supplies unit prices.
- **Drift from intent:** none found against the founding principles. Watch two things: the hosting grants no write role to any group (elevation stays a person's, just-in-time), and the mock hub has no public route. Both are tested only on the compiled templates, which have not run.
- **Idea:** a `check:profile --explain` that prints each rule's reason in plain words for a client's platform team, so a refusal teaches the rule; and a CI step that fails when `infra/` changes the cost-model counts, so the cost model cannot drift from the templates.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/tasks.md` | G4, boxes ticked | `166b462f8a13` |
| `specs/011-azure-hosting-as-code/plan.md` | G3 plan, 2026-12-01 | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `prompts/implement-guardrails.md`, `prompts/author-self-check.md` | Repository | Not hashed |

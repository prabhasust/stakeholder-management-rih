Needs input

# G5 pack — F-004 Sign-in with Entra ID — code (pr feedback #3 applied)

Ready for review

Status: **partial** only for `start:local` on the real seed, which I did not run (see 3). All 141 tasks are ticked. T125 is done: the reviewer's record for `GEN-002` exists, the log shows `approved`, the seed is unchanged, and `npm test` ran the 7 formerly skipped tests on the real seed. All other checks below passed in this session.

## 0. What pr feedback #3 asked, and what was done

- **T125 (Observed).** `npm run generate`: `GEN-002` `approved`, record hash `9fb3fbe528541fc3…`; seed `sys-001.json` still `4811379b210c…`. `npm test`: 187 files, 872 tests passed, 0 failed, **0 skipped**. `npm run test:e2e`: 22 of 22 (on the e2e seed). H6 still not decided.
- **1. Header of `seed-review-check.ts`:** now says a person writes the record and the check refuses the seed without it. No code changed.
- **2. Plan documents:** `data-model.md`, `research.md`, `quickstart.md`, `plan.md` edited to match the build. `tasks.md` is ticks only, so T105, T119 and T120 keep their wording and the notes are their record.
- **3. `nameScreening.status` stays `not_screened`** (Reviewer note, in the notes): the directory builds its own name pairs and does not screen them against the test list, and changing the status changes the seed hash and voids your record. **Your decision:** accept, or ask for a screening run over the directory pairs, then `test_list_only`, a new `GEN-003` and a new record.
- Notes: "pr feedback #3: what was done" holds the How to read this change steps.

Earlier sections below describe the pack as of pr feedback #2; where they say T125 or the 7 skipped tests are open, section 0 supersedes them.

## 1. What you are approving

Branch `sdd/F-004`, uncommitted: the base-branch merge a person left in the folder (conflicts resolved, not aborted) plus this run's work. Task list `specs/004-sign-in-with-entra/tasks.md`: 140 of 141 ticked, and the only change to it is ticks. Notes: `specs/004-sign-in-with-entra/implementation-notes.md` ("How to read this change", then "pr feedback #2: what was done"). What it changes from the plan is in `specs/004-sign-in-with-entra/review/impact.md`.

You hold both the product owner and tech lead sign-offs, and the security lead role under WVR-001, so each decision below is addressed to you.

## 2. What the feedback asked, and what was done

- **The one conflict.** The no-HTTP test now covers `services/background/` only, with the reason in a comment. A new test holds the backend-for-frontend to the identity addresses in the profile. It found one real gap, fixed in `services/bff/src/auth/jose-token-verifier.ts`: a discovery document could name a key address on another host and the backend would have called it.
- **One run manager.** In the full local start every mock, the flows mock included, shares one manager. Test: a fault and a reset sent to mock-control reach the flows mock. The flows mock's own tests pass unchanged.
- **T104 to T124, built through F-048's generator and its seed routing** (no second generator path): names derived from F-048's lists; pack version 2.1.0 (the next minor above 2.0.0), read from the configuration by every test; two fault fixtures inside the seed's records; the access plant the pack defines for CON-01; names from the F-048 lists. 45 Evo-Sim and 25 Gov-Sim accounts, 12 groups, 97 memberships, all invented. `npm run generate` run three times: no change after the second.
- **The control for "reviewed before used".** The real seed is refused, in the shared loader, in the identity mock and in the one-command start, until its log entry names an approved record that matches it. Proved on a temporary copy; no file other than the generator's own test turns it off (a test scans for that).

## 3. Checks (Observed, this session)

| Check | Result |
|---|---|
| build | ✔ |
| test | ✔ 872 tests, 0 failed, 0 skipped (re-run in pr feedback #3, real seed) |
| lint | ✔ |
| type-check | ✔ |
| security scan | ✔ the foundation scan inside `npm test`; no separate scan command exists; gitleaks not run |
| residency | ✔ 0 region problems; 12 locations unrecorded (SYS-001 among them: H6, not decided; the profile-value-only limit stands, DG-10) |
| graph-scopes | ✔ 0 problems |
| e2e (`npm run test:e2e`) | ✔ 22 of 22, on the e2e test seed, **not the real seed** |
| `npm run start:local`, no `--identity-seed` | not run (I cannot run a detached server here); the real-seed test files load the seed through the same review check |
| traceability, implement stage | ✔ no requirement without a task or a test |
| `npm run validate`, `npm run reconcile` | ✔ |

## 4. Needs your decision

1. **H5 (done in pr feedback #3; kept for the record).** The named reviewer reads the seed and its answer key, then writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-002.yaml` in this folder with:
   ```
   generationId: GEN-002
   outcome: approved
   seedSha256: 4811379b210c9e16db8e6c512fcf15a923160267dd93eec6550fd411a9ccdc4f
   reviewer: <name>
   reviewedOn: <date>
   ```
   Then, in this folder: `npm run generate`; confirm `data/synthetic/directory/generation-log.json` shows `approved` for `GEN-002` and `git diff --stat data/synthetic` is unchanged; then `npm test` (the 7 skipped tests run: `all-hub-users-sign-in`, `gov-sim-refused`, `account-kinds`), `npm run test:e2e`, and `npm run start:local`. The log's `GEN-001` was superseded in this run by `GEN-002` (a rule changed); it needs no record.
2. **F-048's pack schema was extended** (additive: kind `directory`, two scopes, an optional `directory` object), as F-012 did for flow runs. F-048 is merged, so its owner should know. The alternative, a separate seed path, is what you told me not to build.
3. **Choices where the plan and the feedback differed**, each reversible: fault fixtures in `records` and no `faults.yaml`; the two personas as viewers (the user dropped from P-02); one more log field, `seedSha256`; Gov-Sim job titles taken from F-048's cast plan, because no baseline table names one (T105's "verbatim baseline cell" holds for the 45 Evo-Sim accounts). Full list: notes, "Decisions I made".
4. **Reading level of the ten messages** (NFR-001, DG-24): listed in the notes under "User-facing messages as built", for the named reviewer.
5. **Plan documents (done in pr feedback #3):** `data-model.md`, `research.md`, `quickstart.md`, `plan.md` edited; `tasks.md` T105, T119, T120 keep their text and the notes are the record. Re-approve them with this gate.
7. **Screening status** `not_screened` (section 0, point 3): accept, or ask for `GEN-003`.
6. **Not seen red:** T140 and T141, and the tests of T105 to T112 were written with or before their code but not run before it (notes, "Tests-first record"). Ask for a red run of any you want.

**My recommendation:** approve. T125 is done and the control is proved on the real, reviewed seed. Decide item 7 either way; it does not block.

Stale approvals expected: G3 for `contracts/identity-seed.schema.json`, `data-model.md`, `research.md`, `quickstart.md`, `plan.md`, and F-048's G3 for its pack schema; G4 for `tasks.md` (ticks only). Re-approved with this gate.

## 5. Alignment (short)

- **Built so far:** sign-in (web app, backend, identity mock), CON-01, the two simulated tenants, and now the seed and its review control.
- **This stage adds:** the 70 invented accounts and the rule that a person must review them before the mock serves them (BI-18: a person decides; FR-033).
- **Drift from intent:** none against the founding principles. Two things to carry: (a) F-005 and F-008 also extend the data generator and will conflict with this run's edits to `types.ts`, `derive-seeds.ts` and `generate-pack.ts`; merge one at a time and regenerate, never hand-merge generated files. (b) F-004 and F-011 each define an environment profile (hand-off note); not touched here.
- **Differentiator idea:** in the integration console, a "who can see this" preview: pick a seeded account kind (hub user, no hub group, leaver, Gov-Sim) and show exactly what the hub shows or refuses. The seed and answer key already hold the expected outcome of each, so a client can see ring-fencing work without a tenant.

## 6. Changed files

- Source: `data/synthetic/directory/` (new: `derive-invented-names`, `directory-labels`, `directory-checks`, `generate-directory`, `generation-log.json`), `data/synthetic/` (changed: `types`, `seed-access`, `derive-seeds`, `generate-pack`, `simulated-markings`), config (`directory.json`, `invented-names.json`, `pack.json` to 2.1.0), `mocks/shared/` (`seed-review-check`, `seed-loader`), `mocks/identity/` (`identity-seed`, `identity-run-state`, `identity-settings`, `identity-mock-server`), `mocks/flows/server.ts`, `scripts/start-local.ts`, `services/bff/src/auth/jose-token-verifier.ts`, `package.json` (`generate:names`), `.gitignore`.
- Regenerated: all 24 seeds, `generated/*`, `answer-key/identity-answer-key.json`, `answer-key/writing-audit.json`.
- Contracts: `specs/004-sign-in-with-entra/contracts/identity-seed.schema.json`, `specs/048-local-data-pack-at/contracts/local-pack.schema.json`.
- Tests: 16 new test files (`derive-invented-names`, `directory-labels`, `generate-directory`, `directory-safety`, `generation-log`, `identity-answer-key`, `identity-seed-rebasing`, `all-seeds-pack-version`, `directory-generator-load`, `carried-requirements`, `identity-seed-version`, `identity-seed-review`, `bff-outbound-calls`, `all-hub-users-sign-in`, `gov-sim-refused`, `account-kinds`) and two helpers (`directory-build`, `real-identity-seed`); changed: those the notes list under "Existing tests changed", plus `nothing-leaves`, `local-start`, `bff-refusals` and the identity harness.
- Docs: `implementation-notes.md`, `review/impact.md`, `docs/runbook-f004.md` (rollback to 2.0.0), `tasks.md` (ticks only).
- Not changed: anything under `.github/`, `governance/` apart from this pack, `AGENTS.md`, `CLAUDE.md`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/review/pr-feedback-3.md` | pr feedback #3 | `2fa08bc340b9` |
| `specs/004-sign-in-with-entra/tasks.md` | G4, boxes ticked | `27973baa2ae9` |
| `specs/004-sign-in-with-entra/implementation-notes.md` | this run | `e72cd2866b6d` |
| `specs/004-sign-in-with-entra/review/impact.md` | this run | `49a7e5075454` |
| `mocks/shared/seed-review-check.ts` | header changed | `7ec7bd99decb` |
| `specs/004-sign-in-with-entra/contracts/identity-seed.schema.json` | G3, edited | `0498ae18e8e1` |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` | F-048 G3, edited | `ab4de64834ac` |
| `data/synthetic/seeds/sys-001.json` | generated, `GEN-002` | `4811379b210c` |
| `data/synthetic/answer-key/identity-answer-key.json` | generated | `1dacb6e06ab3` |
| `data/synthetic/config/invented-names.json` | derived | `b70fdbb3cfcd` |
| `data/synthetic/config/directory.json` | this run | `32a93a5f4370` |
| `prompts/apply-feedback.md` | unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |

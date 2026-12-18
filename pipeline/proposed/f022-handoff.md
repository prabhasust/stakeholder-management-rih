# F-022 hand-off: pipeline additions for a person (T069)

**Feature:** F-022 issues, positions and message library. **Mode of every job below:** simulated (mocks, no tenant).

## What to install

`pipeline/proposed/f022-checks.yml` holds two jobs. Add them to `.github/workflows/ci.yml` (or install the file beside it).
A person does this; the build agent may not write under `.github/` (AGENTS.md). Nothing under `.github/` was written.

| Job | Command | Why |
|---|---|---|
| `f022-contract-and-pack` | `npx vitest run tests/contract/f022-contracts.test.ts tests/unit/f022-pack-determinism.test.ts tests/unit/f022-pack-seed.test.ts` | The three contracts parse and match the canonical model (T001), and the message library pack is the same on two builds (T025). |
| `f022-store-budgets` | `npx vitest run tests/system/f022-store-budgets.test.ts` | Store requests per door stay within `nfr-verification-plan.md` (T-SPEED-02, NFR-001). |

Who installs it: the tech lead. To make a job a required check, the product owner adds its name to the branch rule.

## Read this before you make a job required

- **`f022-store-budgets` is red today.** Six doors are over their proposed budget (`listIssues` with a role filter, `prefillIssueFromInteraction`,
  `getIssue`, `searchPositions`, `createPosition`, `createIssue`); numbers are in `implementation-notes.md`, T065–T068. A person decides whether to raise
  a budget or change a door. Do not make this job required until then.
- **Spectral is not installed** on the build machine, so the OpenAPI lint of the three contracts is not run here; run it in CI.
- **gitleaks** (the secret scan) runs in CI only.
- No new package: the jobs use Vitest, already in `package.json`.
- The end-to-end suites (`tests/e2e/f022-*.spec.ts`) need a started system, which stops at the GEN-034 review record until a person writes it. They are
  not in these jobs; add them once the record exists.

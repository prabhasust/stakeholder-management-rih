# Quickstart: validate the Document Store Connector (F-007)

**Ready for review.** A run guide that proves the feature end to end in simulated mode, after implement. It holds no implementation code. Contracts: `contracts/`; types and rules: `data-model.md`; tests: `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0 (`package.json` engines); `openssl` on the path (local certificate, F-004).
- No tenant, no network needed. Synthetic data only.
- F-008 merged first and this branch brought up to date with it (DEC-F007-01; no stub, no fallback).

## Steps and expected outcomes

| # | Command | Expected outcome |
|---|---|---|
| 1 | `npm ci` | Installs; no new package |
| 2 | `npm run generate` | Pack `2.4.0` (from base `2.3.0` after F-008 merges; D4, DEC-F007-02) and all 24 seeds written; `sys-004.json` holds the minimums of data-model §6 |
| 3 | `npm run validate` | Pack valid against the catalogue |
| 4 | `npm run build`, `npm run lint`, `npm run type-check` | All pass |
| 5 | `npm run start:local` | Every mock, including the documents mock on `https://127.0.0.1:3444`, ready within 5 minutes with no network (T-STR-01) |
| 6 | `npm test -- tests/contract/documents-` | Seed, answer key and contract tests pass (T-SEED-*, T-KEY-01, T-CTR-01) |
| 7 | `npm test -- tests/integration/document-store-` | Store, access, move, label, set-up, fault, mode and request-id tests pass (T-STO-*, T-ACC-*, T-MOV-*, T-LBL-*, T-SET-*, T-FLT-*, T-RID-01) |
| 8 | `npm test -- tests/security/document-store-` | Canary, injection, token, mock-separation and answer-key isolation tests pass |
| 9 | `npm run probe` | The ring-fence probe runs the four document doors for each placeholder scope and reports no leak (T-RFP-01) |
| 10 | `npm test` | The whole suite passes, including every earlier mock's start-up test against its re-derived seed (T-SEED-06) |
| 11 | `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` | Pass; no unapproved scope used outside simulated mode |

## By a person (not the agent)

- Sandbox: set `documentStoreAddress` to Graph for the UST simulation tenant and the mode to `sandbox`, load the same pack (`realInterfaceForm`), run the contract tests (T-PAR-01). Folder set-up stays refused until `Sites.Selected` is approved (OI-02). The cross-scope removal is made as the signed-in user (tasks feedback 1/2 item 1), so it needs the delegated file permission (OI-01, DEC-F007-03), not `Sites.Selected`.
- Check the [Confirm] facts (DEC-F007-11) against Microsoft's documentation before that run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `package.json` (scripts, engines) | Unversioned | `0af57728b126` |
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |

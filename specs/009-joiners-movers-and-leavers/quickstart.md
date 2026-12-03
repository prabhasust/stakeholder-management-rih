# Quickstart — validating F-009 (after implement)

Runs on a developer workstation in simulated mode, with no tenant and no internet. Commands are the repository's
own (`package.json`, Observed).

## Prerequisites

- Node.js 24.18.0, npm 11.16.0; `npm ci`.
- `sdd/F-009` has taken the base branch with F-006 and F-007 merged (plan "Cross-feature dependencies").
- Pack 2.5.0 generated and reviewed: `npm run generate`, then the `GEN-009` review record exists (FR-023).

## Checks

| Step | Command | Expected |
|---|---|---|
| 1 | `npm run build && npm run lint && npm run type-check` | Pass |
| 2 | `npm run validate` | Pack 2.5.0 valid against the catalogue |
| 3 | `npx vitest run tests/unit/confirm-membership.test.ts tests/unit/diff-memberships.test.ts` | Rules pass (data-model §3, §5) |
| 4 | `npx vitest run tests/contract/con-01-member-accounts.test.ts tests/contract/bff-job-control-relay.test.ts tests/integration/con-01-member-accounts-faults.test.ts` | Contract and five fault tests pass (SC-012); relay replies match their contract |
| 5 | `npx vitest run tests/integration/f009-*.test.ts tests/integration/identity-*.test.ts tests/integration/pam-identity-bridge.test.ts` | SC-001 to SC-007, SC-010, SC-011, SC-013; refusal at run start + 60 (CONF-08); health with the pick-up stopped (HLT-01); job control refused for an administrator leaver (JOB-01) |
| 6 | `npm test -- tests/security` | Threat-model tests pass |
| 7 | `npm run start:local`, then `npm run scenario -- tests/scenarios/f009/every-change-kind.yaml --mode step` | Run report: every actual result equals the expected one (SC-009) |
| 8 | `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py` | No new scope; residency rows present |
| 9 | `npx vitest run --config vitest.offline.config.ts` | Passes with no network (NFR-003) |
| 10 | `npm run start:local`, then a scenario with `tick {job: directory-pickup-health}` | The health trigger is registered and runs one check (HLT-05) |

## Sandbox (run by a person, not by an agent)

With the sandbox profile and Evo-Sim, the person runs IT-02, IT-03 and IT-04: add a test account to a hub group,
move one between the Network and Retail-facing team groups, and remove and disable one. They record the time from
each change to the hub's first response that reflects it (≤ 1 hour), and run the CON-01 contract tests (IT-115).
Results go to F-036. IT-24, IT-36 and IT-74 are in both suites, but their sandbox result cannot exist in this build
because SYS-012 has `sandbox: none` (`test-strategy.md`, "Suite modes").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `package.json` | commands (Observed) | repository file |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |

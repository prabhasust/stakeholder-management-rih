# Proposed required GitHub checks

**Feature:** F-001

## Required check names

The product owner must apply these exact check names as required branch-protection checks:

- `build`
- `lint`
- `type-check`
- `test`

## Branch rule owner

The **product owner** applies the repository branch rule. The implementation run must not edit `.github/` or apply repository settings.

## Person verification step

After a person installs `pipeline/proposed/ci.yml` under `.github/workflows/ci.yml` and applies the branch rule:

1. Open a test pull request that has no source, secret or tenant changes.
2. Confirm a push and pull-request update each start an independent run.
3. Confirm `build`, `lint`, `type-check` and `test` are all visible and successful.
4. Confirm a failed/failure, cancelled, timed-out, skipped or unable-to-start check prevents merge.
5. Confirm a fork pull-request run has no secret or tenant credential and performs no deployment or external-system access.

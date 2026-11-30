# Quickstart Validation

## Prerequisites

- Fresh repository checkout
- G3-pinned Node.js/npm versions
- No Microsoft 365 tenant, Azure subscription or secrets

## Validation

1. Run `npm run lint`.
2. Run `npm run type-check`.
3. Run `npm run test`.
4. Run `npm run build`.
5. Run `npm run start:local`.
6. Trigger a push and pull request update and inspect each pipeline job.

**Expected outcome:** Checks pass; local start makes no external calls, exits after reporting readiness or failure, prints every runnable placeholder's status to standard error on failure, and reports overall non-zero status when one placeholder fails.

## Observed evidence

**Observed:** On this implementation run, `npm run test`, `npm run build`, `npm run lint`, and `npm run type-check` completed in the checkout with no tenant or external system. `npm run start:local` reports that no runnable placeholders are present and exits successfully.

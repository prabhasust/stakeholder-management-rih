# F-001 Runbook

## Run

From the repository root, run `npm run build`, `npm run lint`, `npm run type-check`, `npm run test`, and `npm run start:local`.

## Rollback

Revert the F-001 merge commit. The feature has no data or infrastructure impact.

## Monitoring

F-001 introduces no production monitoring or telemetry. Pipeline and local-start failures are identifiable by job name or placeholder name.

## Deployment

No deployment is in scope. Do not install the proposed workflow or branch rule unless a human reviews and approves it.

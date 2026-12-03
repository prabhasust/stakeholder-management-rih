# F-008 run book, monitoring and rollback

**Status: Ready for review.** Simulated mode only. Nothing is deployed; there is no tenant, table or cloud resource to operate yet.

## Settings (Source: `packages/security-domain/src/settings.ts`; placeholder file `infra/profiles/proposed/security-settings.simulation.json`)

| Setting | Meaning | If missing |
|---|---|---|
| `maxElevationMinutes` | Longest elevation | No request accepted (fails closed) |
| `supportRoles` | Roles on the list, each with `roleId`, `scopes`, `levels` | No request accepted; absent scopes or levels open nothing |
| `approverGroupId` | Group whose members may approve | No approval gives access |
| `supportGroupId` | The support group | Nobody is treated as a member |
| `elevationRetentionYears` | Retention of elevation records | **7** |
| `exportAlertThresholdRows` | Rows above which an export raises an alert | 500 |
| `sensitivityLabelMapping`, `retentionLabels` | Label settings (CON-12, not built) | Required by the loader |
| `reconcileIntervalSeconds` | How often the jobs run | See the loader |
| `securityMonitorAddress`, `privilegedAccessAddress`, `auditLabelsAddress` | Backend addresses (simulated: the mock run address) | |
| `modes` | `simulated` or `sandbox`; `live` is refused | `simulated` |

A value that is present but wrong stops start and names the field. A person places the file under `environments/` and sets `SRIH_SECURITY_SETTINGS` to it.

## Monitoring

- **Job logs.** Each run of `reconcile-elevations` and `dispatch-security-events` writes one JSON line to standard error: `job`, `operation`, `outcome` (`ok`, `partial`, `waiting`, `held`), `durationMilliseconds`, `retryCount`, `correlationIdentifier` and `counts` (numbers only). Reconcile counts: approved, refused, lapsed, ended, toolFailures, unmatched, refusedAttempts, feedsFailed. Dispatch counts: delivered, waiting, held. No event, reason, person or key is ever logged.
- **`partial`** on reconcile: the tool could not be read for some item or list; the next run tries again. Repeated `partial` means check the tool (below).
- **Run-team messages.** When a list cannot be read, or a batch is held, the job tells the run team with the category and count only.
- **`held`.** A batch that cannot be fixed by sending again (unauthorised, forbidden, not found, conflict, bad data) is held, not dropped. The outbox keeps it with status `held`. A person fixes the cause (key, permission, format), then releases it by setting the entries back to `pending` (outbox status is one of the four updatable columns); the same batch goes out under the same key, so the monitoring tool stores it once.
- **Connector calls** are recorded without payload by each connector (`diagnostics()`): target, operation, outcome, duration, retry count, request identifier (also sent as `client-request-id`).

## When the privileged access tool is down

- New requests are refused with 503 and recorded as `refused_at_submission` (`tool_unavailable`); no access is given.
- Active elevations still end on time: the hub's check reads only its own record and clock.
- Reconcile runs report `partial`; approvals wait and are read when the tool returns. An approval read after the request lapsed is refused by the hub (this fails closed).
- If an end at the approved end could not be confirmed, no `removal_failed` step is written; check the tool for the requester's group membership by hand.

## When the monitoring tool is down

Events stay in the outbox; dispatch reports `waiting` and retries after the larger of the back-off and the tool's `Retry-After`. Nothing is lost. Elevations are not affected.

## Rollback

1. Revert the merge commit.
2. Run `npm run generate` to restore the F-003 SYS-010 seed.
3. Remove `infra/profiles/proposed/security-settings.simulation.json`.
4. **After any future deployment of the Dataverse tables, keep the four tables** (`srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor`): the audit record must be kept for its retention period even if the feature is withdrawn.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `packages/security-domain/src/settings.ts` | this branch | not computed |
| `services/background/src/jobs/job-log.ts` | this branch | not computed |

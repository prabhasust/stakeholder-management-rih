# Run book: F-006 access model

**Status**: Draft for the code gate. Every step is marked **Run** (seen to work in this session, 2026-12-03) or **Not run**.
Simulated mode only: no tenant, no network beyond this computer, no real data (NFR-001). Labels as `S/implementation-notes.md`.

## Read the access settings

The seven rows of `srih_setting` (`identity.hubGroupRoles`, `identity.hubGroupScopes`, `identity.hubGroupClearances`,
`access.ringFencedScopes`, `access.hiddenFields`, `access.columnProfileRoles`, `access.sensitivityLevels`; the
owning team of each scope and level is the group `identity.hubGroupClearances` names) decide every role, scope,
clearance and hidden field (`packages/access-model/settings.ts`, `ACCESS_SETTING_KEYS`). They are read as the signed-in user on every request, never cached.

| Step | Command or file | Result |
|---|---|---|
| Read the settings as the hub administrator | `GET /api/v1/access/settings` (contract `specs/006-access-model/contracts/access-bff.openapi.yaml`, `getAccessSettings`) | **Run** through `tests/integration/access-settings-routes.test.ts` |
| See what a change would do before saving it | `POST /api/v1/access/settings/impact` (four totals only) | **Run** through `tests/integration/access-impact-route.test.ts` (user totals; answer-key totals wait on T035) |
| Change one setting | `PUT /api/v1/access/settings/{key}` with `If-Match` | **Run** through `access-settings-routes.test.ts`; takes effect on the next request |

## Repair the settings (AM-16)

When the settings are missing, invalid or incomplete, **every business request is refused** and every opinion field is
hidden (fail closed, AM-10). Only members of the repair group (`identity.repairAdministratorGroupId` in the F-004
environment profile, `services/bff/src/config/environment-profile.ts`) may then use the settings routes, and only for
two changes:

1. **Map the repair group to `hub_administrator`** — **Run**: `tests/security/access-fail-closed-and-repair.test.ts` (T-FC-03 map part).
2. **Restore the last valid version of a row** — **Not working yet**: F-005's change history holds no old values, so the
   BFF cannot find the last valid version and refuses every restore (Needs input; `S/implementation-notes.md`,
   "AM-16 restore: source gap"). Until a person decides, use option 1 and then change the rows normally.

Each repair writes an access-log entry with action `repair` and sends the SIM 5.2 event `admin.action` whose `detail`
holds `action=repair_restore` or `action=repair_map_group`. F-008's SYS-011 monitoring mock raises the single-event
alert **`access_repair`** on it (`mocks/sys-011-security-monitoring/rules/access-repair.ts`; **Run**:
`tests/unit/siem-rules/access-repair-rule.test.ts`). An `access_repair` alert in production means someone used the
repair path: check who in the access log (compliance reviewer) and why the settings became unusable.

## What each diagnostic means

Diagnostics are payload-free lines (`services/bff/src/logging/access-diagnostics.ts`): a name, a request id, no value.

| Diagnostic | Meaning | Action |
|---|---|---|
| `log_unavailable` | An access-log entry could not be written; the request was refused (503) | Check the record store; nothing was returned or changed |
| `queue_full` | 50 general-read entries are already held while the log is down; the 51st read was refused | As above; held entries are written once the log is back, with `lateWrite=true` |
| `event_send_failed` | The entry was written but its security event did not reach F-008's outbox | The entry is the record; F-008's sender reconciles from the log |
| `access.mismatch` | The store returned a row the hub's own rule refuses; the row was dropped | A difference between the store's security and the settings: run the platform match (below, sandbox) |

## Regenerate the pack

| Step | Command | Result |
|---|---|---|
| Generate the pack and every seed | `npm run generate` | **Run** in build round 3 at pack 2.3.0. Pack 2.4.0 (T035) waits on the base merge |
| Check the pack | `npm run validate` | **Not run** in this round |
| Check the hub's settings against the platform | `npm run check:access-platform -- --mode simulated` | **Not run**: the script is T078, not yet built |

## Background service job actions

Manual trigger, send-back and discard are decided by F-006 from the caller's token groups and the access settings
(`services/background/src/adapters/access-decision-source.ts`): `hub_administrator` only. A refusal is written to the
access log with `door=background-service`. **Run**: `tests/unit/background-access-decision.test.ts`.

## Roll back

Revert the feature's merge commit. One revert, no partial rollback, because the pieces depend on each other:

- restores F-008's pack 2.3.0 and the 24 seeds as F-008 left them;
- restores the hand-written `data/synthetic/seeded-users.ts` and F-008's `data/synthetic/staff-accounts.ts`;
- removes the `access_repair` alert rule, leaving F-008's six alert rules;
- returns F-012's background service to its `callerKind` checks;
- removes `identity.repairAdministratorGroupId` from F-004's profile schema (a profile that sets it is then refused).

**Not run** (no merge exists yet). No tenant, store or cloud resource is touched, so nothing else needs undoing.

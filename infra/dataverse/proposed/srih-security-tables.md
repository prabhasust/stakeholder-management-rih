# Proposed Dataverse tables for F-008 (for a person to apply)

**Status: Ready for review.** Plan only. Nothing is created or deployed by this file. A person applies it through F-005's record store connector (CON-08) after F-005 is merged (OD-1), with a G3 change request (CR-F008-03). In this build the same rules are kept by in-memory adapters in `tests/support/in-memory-elevation-store.ts`.

All four tables are data class `security`. Only the compliance reviewer role may read them (D-Q10). **Source:** `data-model.md` section 2; `packages/security-domain/src/ports/records.ts`; ADR-001.

## Retention

Rows are kept for `elevationRetentionYears`, a setting; **seven years if unset** (D-Q10, NFR-DAT-02). Shortening it never deletes a row. Disposal belongs to the records retention feature (D-Q5). This feature deletes nothing.

## Tables

### `srih_elevationrequest` — audit record, written once

| Column | Type | Notes |
|---|---|---|
| `requestId` | unique identifier, key | UUID v4 |
| `requesterId` | text, 64 | Directory id from the token |
| `role` | text, 64 | |
| `scopesOpened` | list of text (max 20, each 64) | Copied from the role at submission |
| `levelsOpened` | list of choice: general, sensitive, restricted | Copied at submission |
| `reason` | text, 500 | Stored, never sent in an event |
| `requestedMinutes` | whole number, 1 or more | |
| `submittedAt` | date and time | Hub clock |

### `srih_elevationstep` — audit record, one row per happening

| Column | Type | Notes |
|---|---|---|
| `stepId` | unique identifier, key | UUID v4 |
| `requestId` | lookup to `srih_elevationrequest` | |
| `step` | choice: requested, refused_at_submission, approved, refused, approval_refused_by_hub, lapsed, started, ended, ended_early, removal_failed, tool_accepted | `tool_accepted` is never sent as an event |
| `at` | date and time | Hub clock |
| `actorId` | text, 64 | Requester, approver or `hub-service` |
| `detailCode` | text, 64, optional | Refusal code or removal code |
| `toolRequestId` | text, 64, optional | Only on `tool_accepted` |
| `toolDecidedAt` | date and time, optional | The tool's clock; evidence only |

The outcome of a request is never a column. It is worked out from the steps.

### `srih_securityeventoutbox` — working state

| Column | Type | Updatable |
|---|---|---|
| `eventKey` | text, unique | No |
| `event` | the nine event fields as one value (time, source, type, user, scope, sensitivity, record table and id, result, detail) | No |
| `status` | choice: pending, delivered, held | Yes |
| `attempts` | whole number | Yes |
| `nextAttemptAt` | date and time | Yes |
| `lastErrorCategory` | choice: the nine shared error categories, optional | Yes |

### `srih_readcursor` — working state

| Column | Type | Updatable |
|---|---|---|
| `feed` | choice: requests, approval_attempts; key, one row per feed | No |
| `cursor` | text, 128, optional | Yes |
| `updatedAt` | date and time | Yes |

## Alternate keys (required)

Each table gets an **alternate key** on the column that identifies a row apart from the store's own id. This is required, not optional: the adapters look before they write, and two writers can both look before either writes. The alternate key makes the store refuse the second create as a duplicate, and the adapters read that refusal as "already written" (feedback pr-1, item 6). The records mock enforces the same keys (`x-alternate-key` in the F-005 contract, contract version 1.1.0).

| Table | Alternate key |
|---|---|
| `srih_elevationrequest` | `requestId` |
| `srih_elevationstep` | `stepId` |
| `srih_securityeventoutbox` | `eventKey` |
| `srih_readcursor` | `feed` |

The test is `tests/integration/dataverse-adapters-concurrent.test.ts`: two concurrent writers leave exactly one row. A person re-runs it against the real tables after applying this file (UAT-014).

## Security role (proposed): "SRIH security record service"

Held by the hub's service identity only.

| Table | Create | Read | Update | Delete |
|---|---|---|---|---|
| `srih_elevationrequest` | Yes | Yes | **No** | **No** |
| `srih_elevationstep` | Yes | Yes | **No** | **No** |
| `srih_securityeventoutbox` | Yes | Yes | Only the four delivery columns | **No** |
| `srih_readcursor` | Yes | Yes | Only `cursor` and `updatedAt` | **No** |

No other role, including a hub administrator and a support administrator during an elevation, has update or delete on any of the four. A compliance reviewer role has read on the two audit tables through the access report only.

## Tests to run once applied (T104)

The same assertions as T019 against the adapters: the audit tables accept create and read only; the outbox changes only its four columns; the cursor table only `cursor` and `updatedAt`. T104 runs them against the records mock (`tests/integration/dataverse-adapters.test.ts`, passing, convergence feedback 4); a person runs them against the real tables after applying this file (UAT-014).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/data-model.md` | G3 draft | not computed |
| `packages/security-domain/src/ports/records.ts` | this branch | not computed |

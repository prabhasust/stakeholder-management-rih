# ADR-F034-05: The change log holds old and new configuration values, and sends admin.action (CR-02, CR-05)

**Status:** Proposed (G3). **Owners:** architect; security lead. **Date:** 2026-12-08.

## Context

FR-003 and FR-017 require each admin change to be logged with the user, the time, the list or setting, the value, and the old and new values. The old name of a renamed value must stay readable by the compliance reviewer. One `admin.action` event must be sent per change.

**Observed:**
- F-006's entry holds SHA-256 hashes for access-setting changes and no value (`access-settings-routes.ts:40-42`).
- F-014's reference doors log no value.
- F-006 FR-017 bars "a field value".
- `admin.action` exists in F-008's event list and is sent today only for a repair; allowed creates and edits send no event.

The spec decides (spec feedback 1) that reference and setting values are configuration-class values, not business-record field values, with F-006 FR-012 as the precedent.

## Decision

1. **New log fields** (CR-05): F-006's access-log entry gains optional `oldValue` and `newValue`, text of at most 4,000 characters. For a value change they hold JSON of the changed fields only; for a setting, its stored text.
2. **The writer guards them:**
   - it accepts the fields only when the entry's table is in class `configuration` or `totals` and the setting key is not an access key;
   - otherwise it refuses the entry, and the action does not complete;
   - this keeps F-006 FR-017's bar for every business record and every access setting.
3. **New event mapping and sender** (CR-02): `buildAccessEvents` gives one `admin.action` for an allowed `create` or `edit` on a `configuration` or `totals` table. The logged-change step (`access-logging-steps.ts`), which sends no event today, sends it after the store call succeeds. `detail` uses only keys F-008 accepts; the table travels in `record`. Access-setting changes keep `permission.change`. There is no change to F-008.
5. **One entry per change:** for an add, the backend chooses the new record's id before logging, so one entry names it, holds the values and carries the event. A reorder writes one entry per moved value before its single store call.
4. **Reader:** the compliance reviewer reads the values through F-006's existing `GET /api/v1/access-log/entries`, whose `AccessLogEntry` gains the two fields. The administrator is still refused (F-006 FR-017).

## Consequences

- **FR-003 is met:** the old name stays readable after a rename.
- **The guard is code, not convention.** A later feature cannot log a business value through these fields; T-ALOG-04 proves the refusal.
- **Schema changes on F-006's log table** (two columns) and its contract.

## Alternatives considered

- **Hashes, as access settings use.** The old name is not readable, against FR-003.
- **A separate admin change table.** A second log with its own reader rule and retention (P3).
- **The values in the `detail` text.** Unstructured, and `detail` is sent in security events.

## Sources

Spec FR-003, FR-017 (G2 `b3e4a85065f0`); F-006 spec FR-012, FR-017, FR-034 (`96fd3dc3aafd`); `services/bff/src/access/security-events.ts:75-86` (Observed).

Ready for review

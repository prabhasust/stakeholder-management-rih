# CR-F025-07 — Risk settings doors (F-023): `changeSetting` moves to a shared module

**Status**: Proposed (G3). **Owning feature**: F-023 (merged). A move with no behaviour change. **Needed by**: FR-010,
FR-014; constitution P3; research R-18. Decision: DEC-F025-04.

## Change
`services/bff/src/api/risk-settings-doors.ts` `changeSetting` and `ownSettingRow` (**Observed** lines 39-52, 63-85:
Idempotency-Key, then `If-Match` with `new` when no row exists, then F-006 `create`/`edit` on the configuration row,
then the kept reply, then `withChangeLogged` and `createRecord` or `updateRecord` with the JSON value) move unchanged
to `services/bff/src/api/setting-change.ts`. F-023's three settings doors and F-025's three call it.

## Tests
TS-39: F-023's TS-06 and its settings tests pass unchanged (they are the proof of "no behaviour change"); F-025's
TS-12 runs its three doors through the same module.

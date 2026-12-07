# Exact deltas to merged features' contracts and code (F-034)

**Ready for review (G3).** Each delta belongs to a change request in `architecture/change-requests.md`.

- **Additive:** nothing is removed or renamed, except the two sort-order and enum changes named below, which are stated as such.
- **Test first:** each delta is made at implement, in the task that needs it, after a contract test that fails against the current file (T-ACTR-01).
- **Versions:** the owning file's version goes up where it has one.

## D-06 F-014 reference-value doors (CR-06)

**File:** `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` 1.1.0 → **1.2.0**. **Code:** `services/bff/src/api/register-reference-doors.ts`, `services/bff/src/register/reference-values.ts`, `register-doors.ts`.

1. **`components/parameters/List` and `ReferenceValue.list` enum.**
   - Add `topic` now.
   - Add `interaction-type`, `status-rating` and `sentiment` only when CR-03 is accepted. Until then those three are 400 `field: list`.
2. **`listReferenceValues`:**
   - new optional query `side` (`stakeholder` | `client`), on `role` only; otherwise 400 `field: side`;
   - **sort order changes** for `role`, `status-rating` and `sentiment`: by `order` ascending, then name, then id. Every other list stays by name. This is the one behaviour change: F-014's register filter shows roles in set order.
3. **`ReferenceValue`:** new optional properties, each returned only for the lists that have them:
   - `side`, `description`, `order`, `parent` (uuid or null), `liveFromRelease`, `internalOnly`, `code` (read only);
   - `additionalProperties: false` is kept.
4. **`ReferenceValueCreate`:** new optional `description`, `order`, `parent`, `liveFromRelease`, `internalOnly`.
   - `side` stays as is.
   - A property the list does not have is 400 naming it.
   - For `interaction-type` and `sentiment`, `code` is made by the door from the name (lower case, spaces to `-`, other characters dropped, a number added if taken). It is never sent.
5. **`ReferenceValueChange`:** `active` becomes `boolean`, no longer `const: false`. `true` reinstates (FR-006). New optional `description`, `parent`, `liveFromRelease`, `internalOnly`. `order` is not changed here.
6. **New operation `reorderReferenceValues`:**

   | Item | Value |
   |---|---|
   | Route | `POST /api/v1/register/reference-values/{list}/order` |
   | `x-srih-door-kind` | `write` |
   | Headers | Idempotency-Key, X-Request-Id |
   | Body | `{values: [{id, version}]}`, the whole list in the new order, 1 to 200 items |
   | Lists | `role`, `status-rating` and `sentiment` only; otherwise 400 `field: list` |
   | Behaviour | Writes every changed `order` in one change set (F-014's `applyChangeSet`). One log entry per changed value, with the old and new order |
   | Reply | `200 ReferenceValuePage` |
   | Refusals | a missing or extra id is 400 `field: values`; a stale version is 412 and nothing changes |

7. **New refusal rules** (`data-model.md` §7), in the doors:
   - duplicate name, ignoring case, retired included;
   - parent in the same list, and not its own ancestor;
   - last active value, and last active role of a side;
   - no new `status-rating` value.
8. **Logging:** every add, change and reorder is logged by `withChangeLogged` with `oldValue` and `newValue` (CR-05) and sends `admin.action` (CR-02).
9. **Delete:** no `DELETE` method is declared. The contract's description states that a reference value is never deleted.

## D-03 F-005 record store, interaction types and rating values (CR-03; only if accepted at G3)

**Files:**
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` 1.3.0 → **1.4.0**;
- `packages/canonical-model/types.ts` (`TABLE_NAMES` + 2), `schemas/interaction-type.schema.json` and `rating-value.schema.json` (new);
- `interaction.schema.json`, `assessment.schema.json`;
- `table-rules.ts` (both `reference`);
- `mocks/record-store/` (`record-rules.ts`, `description.ts`, `role-rights-copy.ts`);
- `data/synthetic/hub-records.ts` (`KIND_CODES`, `ENTITY_SETS`, `ID_COLUMNS`).

1. **New entity sets** `srih_interactiontypes` and `srih_ratingvalues`, with the columns of `data-model.md` §2.1 and §2.2.
2. **`srih_interactiontype` on interaction:** the enum becomes `pattern: '^[a-z][a-z0-9-]{1,49}$'`. `x-setting: true` is removed and `x-reference: srih_interactiontype.srih_code` is added. `srih_sentiment` on interaction and assessment changes the same way, with `x-reference: srih_ratingvalue.srih_code (scale sentiment)`. `srih_statusrating` is unchanged.
   - **This is a breaking widening for the canonical type** (a union of literals becomes `string`). Every TypeScript use of the literal union is listed and changed in the same task: `tsc` finds them.
3. **New mock rule RS-21:** a code field set on create, or changed, must name an **active** row of its reference table. Otherwise the reply is 400 with the RS-07 wording ("retired value"), naming the field.
4. **The mock's FS-DM-02 rule** reads `internalOnly` from `srih_interactiontypes` in place of the unseeded key `interaction.internalOnlyTypes` (`record-rules.ts:20`).
5. **Migration script:** `scripts/migrations/cr03-reference-values.ts` (`data-model.md` §2.4).

## D-04 F-005 record store, new tables, counts and rules (CR-04)

1. **New entity sets:** `srih_measureresults` (`data-model.md` §6) and `srih_weeklyactivities` (§5.2).
2. **`countRecords`.** Today's signature is `countRecords(context: ServiceCallContext, table, cell: CountCell)`. It gains an overload `countRecords(context: ServiceCallContext, table, query: CountQuery)`:

   | `CountQuery` part | Meaning |
   |---|---|
   | `where?` | field equals value |
   | `whereIn?` | as `ListQuery.whereIn` |
   | `isSet?` | fields that are not null, at most 3 |
   | `range?` | `{field, from, to}`, half-open, on one date or date-time field |
   | `includeArchived?` | boolean |

   - It still asks the store only for `$count`. No row, column or id comes back.
   - Allowed tables: `capture-item`, `ai-suggestion`, `commitment`, `weekly-activity`, and `interaction` and `assessment` for the CR-03 code counts. Any other table is refused before any call.
3. **New service operation `markWeeklyActivity(context: ServiceCallContext, mark: {weekStart, user, heldBusinessRole?: true, opened?: true})`:**
   - creates the row, or sets the named flags to true;
   - is the service identity's third operation. The port's comment ("exactly two operations") is updated.
4. **New mock rules** (ids after RS-19, the last in use, **Observed**):

   | Rule | What the mock refuses |
   |---|---|
   | RS-20 | any `DELETE` on a reference table, for every caller |
   | RS-22 | a change or delete of `srih_measureresults` |
   | RS-23 | a user token on `srih_weeklyactivities` |

## D-01 F-006 access classes (CR-01)

**Files:** `packages/access-model/vocabulary.ts`, `kind-classes.ts`, `role-rights.ts`; `mocks/record-store/role-rights-copy.ts`; `data/synthetic/access-answer-key.ts` (`KIND_CLASS`, `ROLE_GRANTS`); `specs/006-access-model/contracts/access-bff.openapi.yaml` `KindClass` enum.

1. `KindClass` gains `totals`.
2. `kind-classes.ts`:
   - `srih_interactiontype` and `srih_ratingvalue` → `configuration` (with CR-03);
   - `srih_measureresult` and the virtual kind `hub-totals` → `totals`;
   - `srih_weeklyactivity` is left out on purpose, so every user token is refused.
3. `ROLE_RIGHTS.hub_administrator` gains `view` and `create` on `totals`. No other role gains anything.
4. `GET /api/v1/me/access` `actions` gains the `totals` key (the reply is a record of class → actions). F-010's shell ignores unknown classes (**Observed** `useShellSession.ts` reads `areas`).

## D-02 F-006 security-event mapping (CR-02)

**Files:** `services/bff/src/access/security-events.ts` (`buildAccessEvents`); `specs/006-access-model/contracts/access-answer-key.schema.json` `securityEvent` enum (+ `admin.action`).

An allowed `create` or `edit` whose `recordTable` is in class `configuration` or `totals` sends one `admin.action`. Access settings (`settings-change`) keep `permission.change`. `admin.action` is already in F-008's `EVENT_TYPES` (**Observed**), so there is no F-008 change.

## D-05 F-006 log values (CR-05)

**Files:** `packages/canonical-model/schemas/access-log-entry.schema.json`, `types.ts` (`AccessLogEntryRow`); `services/bff/src/access/access-log.ts`; the F-005 contract's `srih_accesslogentries` columns; the F-006 contract `AccessLogEntry`.

1. New optional fields `oldValue` and `newValue`: string, maxLength 4000, `x-data-class: security`, new columns `srih_oldvalue` and `srih_newvalue`.
2. The writer refuses an entry carrying either field unless `recordTable` is in class `configuration` or `totals` and `settingKey` is not an access key. The refusal is a programming error that fails the request closed: the change does not happen.
3. `listAccessLogEntries` returns them to the compliance reviewer. The export (`POST /api/v1/access-log/exports`) includes them as two more columns.

## D-07 F-010 navigation and the shared client (CR-07)

1. **Navigation catalogue** (`packages/navigation-catalogue/navigation-catalogue.ts`):
   - `admin` becomes `built: true`;
   - new key `access-report` in `NavigationItemKey`, with `{groupKey: "care", itemKey: "access-report", title: "Access report", path: "/access-report", built: true}`.
2. **Item count 15 → 16** in:
   - `apps/web/src/shared/config/web-settings.ts`;
   - `services/bff/src/config/environment-profile.ts`;
   - `specs/010-web-app-shell/contracts/environment-profile.schema.json` (`minItems`/`maxItems`, item-key enum);
   - every profile fixture, which gains the row `{itemKey: "access-report", roles: ["compliance_reviewer"]}`.
3. **Shared client** (`apps/web/src/shared/api/bff-send.ts`, `bff-client.ts`): a path starting `/bff/` is accepted and sends its request id as `x-correlation-id` (F-008's header). `BffRequest.method` is unchanged (GET).
4. **Development proxy** (`apps/web/vite.config.ts`): forwards `/bff` like `/api`.
5. **Page registration:** `registerFeaturePage("admin", {ownsSubPaths: true, …})` and `registerFeaturePage("access-report", …)`.

## D-08 F-008 started system and pack (CR-08; simulated mode only)

1. `scripts/simulated-elevation-services.ts` loads `data/synthetic/inputs/sys-012-requests.json` into the in-memory elevation store at start, as completed requests. Each request's outcome and times come from the input. This happens only in simulated mode: the live and sandbox refusals stand (LS-01).
2. `data/synthetic/elevation-inputs.ts` gives each input a `submittedOffsetMinutes` from T. F-008's answer-key entries stay as they are. F-034's answer key adds the per-period expectations (`accessReportPeriods`).

## D-09 F-009 directory pick-up (CR-09)

`services/bff/src/directory-access/`: after each pick-up, for every user holding a business role, call `markWeeklyActivity(service, {weekStart: <current week>, user, heldBusinessRole: true})`.
- A failure is a diagnostic `weekly_activity_unwritten` (no user id in it).
- It never blocks the pick-up.

## D-10 F-004 `GET /api/me` (CR-10)

`services/bff/src/api/me-route.ts`: after a successful reply to a caller holding a business role, call `markWeeklyActivity(service, {weekStart, user, opened: true, heldBusinessRole: true})`.
- It runs at most once per user per week per backend process (an in-memory set; the store write is the record).
- A failure never changes the reply. It gives the diagnostic `weekly_activity_unwritten`.

## D-11 F-013 / F-043 / F-006 inventories (CR-11)

1. `scripts/local-system/served-contracts.ts` gains `{path: "specs/034-administration/contracts/admin-bff.openapi.yaml", servedBy: "backend", feature: "F-034"}`.
2. `services/bff/src/server.ts` route table gains the six operations of `admin-bff.openapi.yaml`, with `BODY_ROUTES` and `QUERY_ROUTES` as the contract declares.
3. `mocks/ring-fence-probe/door-registry.ts`: the `backend-for-frontend` door adapter gains the six admin operations and the access-report page's door. Each is called as each probe user; every reply must be refused (403) or hold no record.
4. `tests/security/ring-fencing-surfaces.ts`: `builtBy` gains `"F-034"`. New surfaces:
   - `admin-reference-lists`
   - `admin-settings`
   - `admin-usage`
   - `admin-success-measures`
   - `access-report-page`

## D-12 F-003 / F-048 pack (CR-12)

- `data/synthetic/config/pack.json`: the next free minor version at rebase (DEC-F034-01).
- Every seed re-derived (`npm run generate`).
- New module `admin-items.ts`; new builder `admin-answer-key.ts`; `generate-pack.ts` (key before items, generation log, items appended last).
- `reconcile-local-pack.ts` required values: the interaction-type share is unchanged, because no record changes type. New rows for the new tables.
- `seed-routing.json`: new tables route to SYS-006.

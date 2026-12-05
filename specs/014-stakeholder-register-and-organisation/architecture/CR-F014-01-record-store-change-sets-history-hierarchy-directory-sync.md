# CR-F014-01 — Record store (F-005): change sets, history values, hierarchy queries, set filter, organisation verified, directory-sync service use

**Needs input.** Change request on F-005's merged artifacts (CON-08 port, connector, copied store contract, records
mock, canonical schema), raised by F-014 at the plan stage. Decision **DEC-F014-01**; owner: architect (F-005 owner
role, WVR-001); decided at G3. Approving G3 approves it. Every part is **additive**: existing callers and tests keep
working (port parity suite unchanged).

## Why (Observed in this branch)

| Part | F-014 need | F-005 today | Gap |
|---|---|---|---|
| A | One primary owner even when two saves arrive together; create with its primary owner (FR-012, FR-014; R-02) | one row per call (`record-store-connector.ts`) | no all-or-nothing write of several rows |
| B | Change history with who, when, earlier and new owner; earlier name (FR-012, FR-021), audited (FR-025) | mock audit keeps action, user, time only (`mocks/record-store/store.ts:159-224`); F-006's `access-reads.readChangeHistory` passes the store's history to any user who may open the record (`services/bff/src/access/access-reads.ts:140-145`) | no earlier and new values; nothing would stop class `security` values reaching business users if the user path carried them (plan review pass 3) |
| C | Internal people written with no user present, by a least-permission identity (FR-023, Q1 decided A) | `runAsService` for two operations only (access-log append, count) (`port.ts:21-43`) | no directory-sync use |
| D | Unverified organisations (FR-024); an organisation's earlier name and the date it changed shown to business users at the name's own class (FR-021; DEC-F014-13) | `organisation.schema.json` has no `verified`, `source`, earlier name or rename date | fields missing |
| E | Hidden levels collapsed without reading hidden records (FR-020, FR-008; R-07) | no hierarchy query | none |
| F | Read linked artefacts a page at a time (FR-016, FR-003; R-08) | `ListQuery.where` is equality only | no set filter |

## Change

| Part | Artifact | Change |
|---|---|---|
| A | `connectors/record-store/port.ts` | `applyChangeSet(context, writes: ChangeSetWrite[])` (2 to 10 writes; each `create` with client id, `update` with `version`, or `end-assignment`); result: all applied with new versions, or none and one failure category (`conflict` when any `If-Match` fails). Signed-in user only |
| A | connector | Dataverse OData `$batch` with one change set (**Inferred** vendor form, OI-F014-01); a time-out after sending → `outcome_unknown` |
| A | records mock | `POST $batch`: applies every write under one lock or none; each write runs the mock's rules as for a single write (RS-01 to RS-17) |
| B | port | **`AuditCallContext`** (plan feedback 3 (a)): its own private mark, set only by `createAuditCallContext`, the same pattern as `DirectorySyncCallContext`; not convertible from a user's `CallContext`, a `ServiceCallContext` or a `DirectorySyncCallContext` (`isAuditCallContext` is false for a cast). It is **never given to any user route**: `createAuditCallContext` is exported only from the test-support entry point `connectors/record-store/testing/audit-call-context.ts`, never from `connectors/record-store/index.ts`, and the check is **transitive**: no module reachable by imports from any file under `services/bff/src` or `apps/web/src` is that entry point (G3 record, tasks-stage item; TS-44); in F-014 only the CON-08 history-values contract tests make one. It offers `readChangeHistory` only: no other read and no write |
| B | port `readChangeHistory` | with a user's `CallContext`: **unchanged**, `ChangeHistoryEntry[]` (action, user, time; no values), so F-006's `access-reads.readChangeHistory` and its `ChangeHistoryEntry` stay exactly as they are and no F-006 behaviour changes. With an `AuditCallContext` only: `AuditedChangeHistoryEntry[]`, the same entry plus `changes: { field, earlier, new }[]` for audited columns. The table's audited list: `account` (`name`, `parentOrganisation`, `responsiblePerson`, `verified`, `state`), `contact` (`responsiblePerson`, `verified`, `state`, `personType`). `changes` is filled only after the private-mark check, never from the type alone |
| B | connector | fills `changes` only for an `AuditCallContext`. Outside simulated mode an `AuditCallContext` read returns `unavailable` without calling the store, until the feature named under OI-F014-08 designs the audit identity and its Dataverse privilege (no audit credential in F-014); the sandbox contract suite probes the column-audit values directly so a person can confirm them (OI-F014-01) |
| B | mock `store.ts` | keeps earlier and new values for those columns only (class `security`, F-005 decision). F-005's audit rules are not changed. Identity **`records-audit`** (simulated only; the mock form of the audit call context, not a user persona) and rule **RS-19** (plan feedback 3 (b)): a history read returns `changes` only to `records-audit`; to every seeded persona's user call it returns entries with no `changes` (RS-09 still decides whether the persona may read the history at all); `records-audit` may make only the history read, so any other read, list, search or write → 403, nothing changed; any request on a user route presenting `records-audit` → 403 (as the existing service persona and `records-directory-sync`). `records-audit` proves itself with the same **run-bound, simulated-only token** as the existing service persona and `records-directory-sync` (`mocks/record-store/SPEC.md`), so a static mock token cannot present it (G3 record, tasks-stage item). No register door reads the values (plan feedback 2 removed the history door): in F-014 they are read only by the CON-08 history-values contract test, as the audit call context (TS-15, TS-25, TS-28). The compliance reviewer's history read is designed with F-006 by the feature named under OI-F014-08 |
| C | port | `DirectorySyncCallContext` (its own private mark, not convertible from `ServiceCallContext`) and `writeInternalPerson(context, fields)`: an upsert keyed on `hubUser` (Dataverse alternate key `PATCH contacts(srih_hubuser=…)`, **Inferred**, OI-F014-01); no read operation is offered to this context |
| C | records mock | persona `records-directory-sync` (simulated only); rule **RS-18**: this persona may only upsert a `contact` by `hubUser` whose `personType` is `internal`, creating it with the fixed values of `data-model.md` §2 or changing only its directory fields; any read, any other table, any `external` person, any archive or delete, any change to `scope`, `sensitivity`, `personType`, `hubUser` or `responsiblePerson` → 403, nothing changed; any request on a user route presenting this persona → 403 (as the existing service persona) |
| C | `record-store-port.md` | service-use table lists three uses: access-log append, count (F-006), internal people (F-014); and, apart from them, the audit call context of part B (history values; CON-08 contract tests only, never a user route) |
| D | `packages/canonical-model/schemas/organisation.schema.json`, store contract, mock | optional `source` (string ≤ 100) and `verified` (boolean, default true) — same names and classes as `person`; optional `earlierName` (string ≤ 200, class public) and `nameChangedOn` (date, class general) (ADR-F014-06) |
| E | port | `listAbove(context, table, id)` and `listUnder(context, table, id, { pageSize, cursor })` for `account`, as the user; result trimmed to rows the user may read |
| E | connector | Dataverse `Microsoft.Dynamics.CRM.Above` / `Under` filter operators (**Inferred**, OI-F014-01). **Until OI-F014-01 records the trimming as confirmed, the connector's sandbox and live modes return `unavailable` for both operations without calling the store**; the sandbox contract suite probes the operators directly so a person can confirm them. Turning them on is a reviewed code change after that confirmation. Simulated mode (the mock) models the intended behaviour |
| E | mock | computes the whole ancestor or descendant set over its table, then applies its copy of the read rules; hidden rows absent, no count |
| F | port `ListQuery` | `whereIn?: { field: string; values: (string \| number)[] }` (1 to 100 values); connector `Microsoft.Dynamics.CRM.In` (**Inferred**, OI-F014-01); mock supports it |

## Vendor facts to confirm (OI-F014-01)

The `$batch` change-set form and its all-or-nothing behaviour, column-audit earlier and new values, the `Above` and
`Under` operators' security trimming (that an ancestor above a row the user may not read is still returned), and the
`In` operator, are taken from the vendor's public documentation as F-005 did (DEC-F005-15). A person (architect)
confirms them in sandbox mode before G5. **One fallback, the most restrictive (plan feedback 1 item 8):** until that
confirmation, and for good if `Above`/`Under` does not trim this way, the connector refuses the hierarchy queries
outside simulated mode, so every door that calls `listAbove` or `listUnder` answers 503 with the standard body: the
tree door (`getOrganisationTree`), the duplicate door (`checkDuplicates`), and (plan feedback 2 item 3) the
organisation page (`getOrganisationRecord`, its roll-up over visible units), `listOrganisationPeople` and
`listStakeholders` with the `organisation` filter. Every other organisation reference the user may not open is shown
as `null`. Nothing under-reports as if it were the truth. If the operators do not trim this way, R-07 is reopened before G5. The same
fallback is stated in ADR-F014-04, `ring-fencing-residency.md` point 5 and OI-F014-01 (plan "Decisions and waivers").

## Tests (F-014 tasks, test first)

- A: two change sets on one stakeholder version at once → one applied, the other `conflict`, nothing of it written;
  a failing third write → no write applied; mock and connector parity.
- B (the CON-08 history-values contract test, under TS-15, TS-25 and TS-28): a primary change, a rename and a
  confirmation, each read back through `readChangeHistory` as the audit call context (`records-audit` in the mock),
  give entries with who, when, and the column's earlier and new values; other columns carry none.
- B, negative (TS-44; plan feedback 3 (c)): a business user who may open the record calls F-006's
  `access-reads.readChangeHistory` after the same three changes and gets entries with action, user and time and no
  `changes` property; the mock returns no `changes` to any seeded persona (every persona in `seeded-hub-users.json`,
  each on a record it may read); `records-audit` on any other operation → 403; a user route presenting
  `records-audit` → 403; type test: a user `CallContext`, `ServiceCallContext` or `DirectorySyncCallContext` cannot
  be passed as an `AuditCallContext`, and a cast is not accepted (`isAuditCallContext` false, no `changes`);
  transitive import scan: walking imports from every file under `services/bff/src` and `apps/web/src` never reaches
  the test-support entry point `connectors/record-store/testing/audit-call-context.ts`, and
  `connectors/record-store/index.ts` does not export `createAuditCallContext`; outside simulated mode
  an `AuditCallContext` read returns `unavailable` with no store call.
- C: each write RS-18 forbids is 403 with nothing changed; a user token presenting the persona is 403; a
  `ServiceCallContext` cannot call `writeInternalPerson` (type test) and a `DirectorySyncCallContext` cannot append
  an access-log entry.
- D: an organisation with `verified: false`, `earlierName` and `nameChangedOn` round-trips; existing seeds without
  the fields read `verified: true` and no earlier name.
- E: with a hidden middle level, `listAbove` returns the visible top and not the hidden node; no count anywhere. In
  a non-simulated profile before OI-F014-01 is confirmed, both operations return `unavailable` with no store call.
- F: `whereIn` with 100 values returns matching visible rows; 101 values refused `bad_data`.

## Rollback

Revert this CR's commits; no stored data changes (D's fields are optional). F-014's owner writes, history values,
hidden-level tree, Roles seen and the sync then stop working; nothing else.

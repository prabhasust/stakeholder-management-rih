# Data model — F-006 Access model

**Ready for review (G3).** Labels: **Source** (with ID), **Decision** (a person's, with date), **Proposal** (this plan's; a `DEC-F006-nn` in plan.md), **Assumption**, **Observed** (checked in this checkout, 2026-12-03). Every identifier below is spelled the same way in `plan.md`, `research.md` and `contracts/`.

F-006 adds no business-record field. It adds two tables (`srih_accesslogentry`, `srih_incompletemove`), seven setting rows in the existing `srih_setting` table, one bound action on the store, the values below, and test data. Records, their scope and sensitivity and their field classes stay as F-005 defines them (`specs/005-record-store-connector-and/data-model.md`).

## 1. Vocabularies (one spelling everywhere)

| Name | Values | Source |
|---|---|---|
| Role identifier (`RoleId`) | `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`, `compliance_reviewer`, `support_admin` | FR-033; **Decision** G2 (P-06b, 2026-12-03). Fixed in `contracts/role-identifiers.json` |
| Action (`Action`) | `view`, `create`, `edit`, `approve`, `export`, `delete` | FS-ACC-02; FR-003 |
| Record-kind class (`KindClass`) | `business`, `report`, `configuration`, `technical` | FR-004; **Decision** D5 |
| Record scope (`Scope`) | `network`, `retail-facing`, `hub-wide`, `network-and-retail-facing` | **Decision** D1 (as F-005) |
| Team scope (a scope a user can hold) | `network`, `retail-facing` | D1: `hub-wide` and the composite are held only on a record or link |
| Sensitivity level (`Sensitivity`) | `general` < `sensitive` < `restricted` (setting `access.sensitivityLevels`, default) | FS-ACC-04; F-005 |
| Receipt (`Receipt`) | `role`, `action`, `scope`, `sensitivity`, `field` | FR-038; research R-13 |
| Refusal reason (internal only, never logged or returned) | `no_role`, `action_not_allowed`, `own_draft`, `out_of_scope`, `below_clearance`, `not_found`, `hidden_field`, `settings_unusable`, `log_not_writable`, `scope_change_refused`, `self_grant_refused` | Story 1 scenario 16; NFR-002 |
| Log outcome (`LogOutcome`) | `allowed`, `refused`, `failed`, `gap` | FR-017; research R-05 |
| Log action (`LogAction`) | `read`, `export`, `create`, `edit`, `archive`, `approve`, `scope-change`, `settings-change`, `log-read`, `job-action`, `repair` | FR-015, FR-016, FR-030; FR-025; `repair` (AM-16) is **Decision**, plan feedback 1, item 3 |
| Security event type | `record.read`, `record.export`, `access.denied`, `permission.change`, `access.repair` | FR-034; SIM 5.2; `access.repair` is the single event F-008's single-event rule alerts on (AM-16) |
| Door identifier (`DoorId`) | F-043's seven values (**Observed**, `data/synthetic/simulation-cast.ts:13-15`) plus `background-service` (**Proposal**, DEC-F006-09) | FR-035 |

Receipt for each internal reason (research R-13): `no_role` and `settings_unusable` → `role`; `action_not_allowed`, `own_draft`, `scope_change_refused`, `self_grant_refused` → `action`; `out_of_scope`, `below_clearance`, `not_found` → `scope` (one value, so existence is never shown; FS §2.2 "Scope" covers scope and clearance); `hidden_field` → `field`; `log_not_writable` → no receipt (the outcome is `failed`, not a decision). `sensitivity` is the receipt of an allowed read logged **because** of its level (a `restricted` record) and of a refused scope change whose level the lead is not cleared for. `scope` is also the receipt of an allowed read logged because its scope is ring-fenced.

## 2. Record kinds and their class

| Class | Kinds (F-005 tables and F-006/F-012 kinds) |
|---|---|
| `business` | Organisation, Person, Interaction, Link, Issue, Position, Position Version, Commitment, Risk, Document, Relationship Assignment, Assessment, Capture Item, Briefing Pack, Briefing Source, AI Suggestion, Knowledge Session, Migration Batch, Migration Row |
| `configuration` | Stakeholder Group, Role, Topic, Category, Setting (including the seven access rows), AI Field Mode; F-012 job actions (A-09) |
| `report` | Access log entry (`srih_accesslogentry`), the "who saw what" answer, audit and access reports |
| `technical` | Run history, health and alerts (F-012 D-CLS) |

## 3. Role rights (FR-004, FS §2.2, restated as data)

Rights are held in `packages/access-model/role-rights.ts` as a table, one row per role, never as branches in code. A user's rights are the **union** of their roles' rights (Edge Cases, P-01, **Decision** G2), except that `own_draft` (FR-005) refuses whatever roles grant. A blank cell is `none`. "In scope" means the record is visible to the user (§6); every right below applies only to records the user may see.

| Role | `view` | `create` | `edit` | `approve` | `export` | `delete` (= archive, BRU-10) |
|---|---|---|---|---|---|---|
| `engager` | business in scope; configuration | business, own (the new record's `responsiblePerson` is the user) | business, own | | business, own | |
| `relationship_owner` | business in scope; configuration | business in scope | Organisation and Person where `responsiblePerson` is the user ("owned stakeholders", **Proposal**) | | business in scope | |
| `se_lead` | business in scope; configuration | business in scope | business in scope | | business in scope | business in scope (archive) |
| `approver` | business in scope; configuration | | Position and Position Version whose `status` is `in-review` (**Proposal**, DEC-F006-14) | Position Version, not own draft | business in scope | |
| `data_steward` | business in scope; configuration | business in scope | business in scope | | business in scope | business in scope (archive) |
| `executive` | business in scope; configuration | | | | business in scope | |
| `hub_administrator` | configuration; technical | configuration | configuration (includes F-012 job actions, A-09) | | configuration | configuration (retire) |
| `compliance_reviewer` | report; configuration | | | | report | |
| `support_admin` | technical; configuration | | technical | | | |

- **Own** (Q4, **Decision** G2): `responsiblePerson` (F-005 `srih_responsibleperson`) equals the user's hub user id. "Shared" grants nothing (Q4).
- **Own draft** (FR-005): a Position Version's author is `submittedBy` (**Proposal**: F-005's only author field on that table); an approver whose hub user id equals `submittedBy` is refused `approve` with reason `own_draft`.
- **Configuration `view` for every role** (FR-006: reference rows readable by every user who holds a role). Changing the access settings is `edit` on configuration, so only `hub_administrator` (FR-006, FR-012).
- **The seven access setting rows are not shared reference data** (**Decision**, plan gate feedback 1, item 6, CHK010). Configuration `view` for every role covers reference values (Stakeholder Group, Role, Topic, Category, AI Field Mode). The seven access rows are read by the BFF itself to decide each request and are returned to a person only by `GET /api/v1/access/settings`, which is `hub_administrator` only (and the repair group while the settings are unusable). **The browser never receives a mapping row**: every other route, including the allowed-areas answer, returns derived results only. A non-administrator calling the settings route gets 403 (test T-SET-06).
- **Records**: `hub_administrator`, `compliance_reviewer` and `support_admin` hold no right on the `business` class: every business action and every business read is refused (FR-006, D5).

## 4. Areas for the allowed-areas answer (FR-007; **Proposal** DEC-F006-11)

An area is listed when the user holds `view` on its class. The answer also lists, per class, the actions the user holds at least somewhere (so the web app can hide buttons; the service still decides each request).

| Area id | FS §9.4 screen | Class needed |
|---|---|---|
| `home`, `capture-inbox`, `stakeholders`, `person`, `organisation`, `interaction`, `timeline`, `commitments`, `issues`, `positions`, `risks`, `accountability`, `priority-map`, `dashboards`, `briefing-pack`, `ask`, `data-quality`, `migration-review`, `activity-feed` | S1 to S17, S19, S21 | `business` |
| `profile` | S20 | any role |
| `admin` | S18 | `configuration` with `edit` |
| `access-log` | no FS number (the compliance reviewer's log and "who saw what") | `report` |
| `operations` | no FS number (F-012 run history and health) | `technical` |

## 5. Access settings (seven `srih_setting` rows; `contracts/access-settings.schema.json`)

| Key | `value` (JSON) | Rule |
|---|---|---|
| `identity.hubGroupRoles` | `[{ "groupId": uuid, "roles": RoleId[] }]` | Each group appears once. A hub group may map to no role (A-05, board report readers) |
| `identity.hubGroupScopes` | `[{ "groupId": uuid, "scope": "network" \| "retail-facing" }]` | A group may appear once per scope |
| `identity.hubGroupClearances` | `[{ "groupId": uuid, "scope": "network" \| "retail-facing", "level": Sensitivity }]` | **Exactly one** group per `(scope, level)` pair: the owning team (FR-009). A change that leaves a pair with none, or a team with no scope, is refused naming the gap (FR-012, Story 3 scenario 4) |
| `access.ringFencedScopes` | `["retail-facing"]` (placeholder, A-02) | Subset of the team scopes |
| `access.hiddenFields` | `["interaction.notes", "interaction.sentiment", "interaction.stakeholderViews", "assessment.comment", ...]` | Must include **every** field whose `x-data-class` is `opinion` in `packages/canonical-model` (FR-010); may add others |
| `access.columnProfileRoles` | `["engager", "relationship_owner", "se_lead"]` (Q3, placeholder) | Subset of `RoleId` |
| `access.sensitivityLevels` | `["general", "sensitive", "restricted"]` | Ordered, lowest first |

Every row also carries `placeholder: true` in its `description` until client compliance supplies the rules (FS O3, A-02, A-03). Settings are **complete** only when all seven rows exist and validate and the two "must" rules hold (research R-09).

## 6. A user's effective access (`UserAccess`; worked out per request, never stored)

Derived by `accessOf(tokenGroups, settings)` from the token's `groups` claim (D2, FR-032). `general-personal` (P-04, **Decision** G2). Not stored by the hub beyond the request.

| Field | How it is worked out |
|---|---|
| `roles` | Union of `roles` of every `identity.hubGroupRoles` entry whose group is in the token (`rolesHeldBy`, `services/bff/src/auth/hub-roles.ts`) |
| `scopes` | Team scopes of every `identity.hubGroupScopes` entry whose group is in the token |
| `clearance` | Per team scope: the highest `level` of any `identity.hubGroupClearances` entry for that scope whose group is in the token; none if no entry |
| `holdsColumnProfile` | True if any role is in `access.columnProfileRoles` |
| `hiddenFields` | `access.hiddenFields` if `holdsColumnProfile` is false, else empty |
| `hubUserId` | The token's object id, used for "own" and "own draft" |
| `hubWideClearance` | The highest of the user's per-scope clearances; `general` (the lowest level in `access.sensitivityLevels`) when the user holds a role but no team scope, so every role holder can read `general` hub-wide reference rows |

**Visibility rule** (FR-008, FR-009; same as F-005 RS-09 `canUserSee`, which tests clearance for **every** scope, hub-wide included; **Decision**, plan gate feedback 1, item 1). The clearance test comes first and applies to every row of this table:

| Record scope | Visible when |
|---|---|
| `hub-wide` | The user holds at least one role **and** `hubWideClearance` ≥ the record's level. A `sensitive` or `restricted` hub-wide record is refused to a role holder without that clearance |
| `network` or `retail-facing` | The user holds that scope **and** `clearance[scope]` ≥ the record's level |
| `network-and-retail-facing` | The user holds both scopes **and** is cleared to the level in **both** (D1) |

A record with no scope or no level is visible to nobody (fail closed, as F-005).

*Reading of "cleared" for a hub-wide record (**Proposal**, DEC-F006-19).* F-005's mock gives each user one clearance; F-006 has one per team scope, and a hub-wide record belongs to neither. The plan uses the user's highest clearance, so a user cleared to `restricted` in either team can read a `restricted` hub-wide record, and a user cleared to nothing reads only `general`. This is the narrowest reading that keeps `general` reference rows readable by the administrator, reviewer and support roles (who hold no team scope). The product owner confirms or changes it at G3.

## 7. Rules of the access decision (ids used in code and tests)

| Rule | Statement | FR |
|---|---|---|
| AM-01 | No role (no group maps to a role, or no `groups` claim) → refuse every request, `no_role` | FR-002, FR-032 |
| AM-02 | Action not granted by the union of the user's roles for the kind's class (and qualifier: own, owned stakeholder, in review) → refuse, `action_not_allowed` | FR-003, FR-004, FR-006 |
| AM-03 | Approver approving own draft → refuse, `own_draft` | FR-005 |
| AM-04 | Record not visible (§6) or not found → `not_found` reply, the same for all three causes | FR-008, FR-009 |
| AM-05 | Hidden fields come back `null`; a filter or sort on one is refused `400` | FR-010, FR-029 |
| AM-06 | Link scope and sensitivity by the F-005 link rule; any other value refused | FR-014 (D1) |
| AM-07 | Scope or sensitivity change: only `se_lead`, record has no parent and is not a link, holds the current and target scope, cleared to old and new level in them | FR-013 |
| AM-08 | Settings change by `hub_administrator` only; refused if the result is incomplete: an owning-team gap, an opinion field not hidden, **or no group left mapped to `hub_administrator` in `identity.hubGroupRoles`** (CHK025; spec FR-012) | FR-006, FR-012 |
| AM-09 | Settings change refused if it (a) gives the acting administrator's token a role, scope, clearance or the column profile it does not hold now, or (b) **removes a field from `access.hiddenFields`, or removes a scope from `access.ringFencedScopes`, in a way that widens the acting administrator's own access through another role they hold** (CHK031): a second administrator must make it. **One narrow exception, repair mode only (R-09)**: see AM-16. In every other case AM-09 applies in repair too | FR-031; G2 note 1 |
| AM-10 | Settings unusable → refuse every business request; all `opinion` fields hidden; no column profile; only the repair route open | FR-028 |
| AM-11 | Logged read: a reply with a `restricted` record, a record in a ring-fenced scope, or an opinion field → one entry per request | FR-016 (Q1, D5) |
| AM-12 | Receipt from the deciding dimension (§1) | FR-038 |
| AM-13 | **Logging never depends on the caller's rights.** The backend service identity writes every access log entry, refusals included (a user with no role, or no hub group, too), as an append-only create. It has no update and no delete right. The acting user is held in `actingUser` (§8), set by the BFF from the verified token only | FR-015, FR-017; CHK001 |
| AM-14 | A log write that fails: a reply that holds a `sensitive` or `restricted` record, an export, a change or a scope change fails closed (`503 log_unavailable`). A general read (logged only because of a ring-fenced scope or an opinion field, no `sensitive` or `restricted` record) is answered and its entry is held in the bounded queue (at most 50 metadata-only entries) and retried; **a full queue fails closed** (503). Entries are written before the reply except as this rule says | FR-017; DEC-F006-08 |
| AM-15 | A refused read records `recordTable` and `recordIds` only if they match the table-name pattern (`^[a-z][a-z0-9_]{0,63}$`) and the uuid pattern; a value that does not match is recorded as the fixed token `invalid:<length>` (the number of characters sent), and the receipt is `scope`, the same as for an out-of-scope, above-clearance or missing record | FR-017, FR-038; R-13 |
| AM-16 | **Repair mode** (settings unreadable or incomplete, caller's token carries `identity.repairAdministratorGroupId`): only two changes are allowed. (1) **Restore** the last saved valid version of the settings (taken from the `srih_setting` change history, F-005 FR-028; the version must validate against `access-settings.schema.json`). (2) **Map** the repair administrator group to `hub_administrator` in `identity.hubGroupRoles` (a row that holds that mapping and nothing else). Every other change in repair mode is refused (`self_grant_refused` when it grants, `action_not_allowed` otherwise). Every repair writes an `access.repair` log entry and raises a security event (`access.repair`), which F-008's single-event rule alerts on | FR-028, FR-031; plan feedback 1, item 3 |

## 8. Access log entry (`srih_accesslogentry`, table 26; class `security`)

**Source**: FR-015 to FR-018, FR-030, FR-035, FR-038; research R-03. Scope `hub-wide`, sensitivity `general` for row access; every field's data class is `security`. **No field value, token, opinion value or contact detail is ever held** (FR-017, BE-20).

**Who writes it (AM-13, DEC-F006-20; plan feedback 1, item 2).** The BFF's **backend service identity** writes every entry as an append-only create, so a refusal of a user with no role (or no hub group) is logged like any other. `createdon` and `createdby` are set by the store; `createdby` is therefore the service identity, and **the acting user is the separate field `actingUser`**, set by the BFF from the verified token only (never from a body, query or header the caller sends). The service identity holds create on this table and read on nothing; it has no update and no delete.

| Canonical field | Dataverse column | Type | Set by | Notes |
|---|---|---|---|---|
| `id` | `srih_accesslogentryid` | uuid | connector | As every table (F-005) |
| `time` | `createdon` | date-time | **store** | Trusted time (NFR-SEC-L04); a sent value is refused (RS-08) |
| `writer` | `createdby` | uuid (service identity) | **store** | The identity that wrote the row (the BFF's service identity); a sent value is refused |
| `actingUser` | `srih_actinguser` | uuid, or the fixed token `unknown` | BFF | The signed-in user the entry is about: the verified token's object id. For a token that failed verification no entry names a user (`unknown`). Never from the request body or query |
| `requestId` | `srih_requestid` | string ≤ 64 | BFF | The request identifier (IA-15) |
| `action` | `srih_action` | `LogAction` | BFF | |
| `outcome` | `srih_outcome` | `LogOutcome` | BFF | |
| `receipt` | `srih_receipt` | `Receipt` or empty | BFF | Present on every `allowed` or `refused` decision entry (FR-038); readable only by the reviewer (the whole table is). A refusal of a user with no role has receipt `role` (internal reason `no_role`, never written) |
| `recordTable` | `srih_recordtable` | string ≤ 64, pattern `^([a-z][a-z0-9_]{0,63}|invalid:[0-9]{1,5})$` | BFF | The table as the caller sent it **if it matches the table-name pattern**, else `invalid:<length>` (AM-15), for every refused read too (R-13) |
| `recordIds` | `srih_recordids` | string ≤ 4,000 (at most 100 ids per entry, newline-separated; each id a uuid or `invalid:<length>`) | BFF | R-04 |
| `recordCount` | `srih_recordcount` | integer ≥ 0 | BFF | Logged reads and exports (D5). When a request is split into linked entries (below), **every part carries the total count of the request** |
| `partNumber`, `partCount` | `srih_partnumber`, `srih_partcount` | integer ≥ 1 | BFF | **Linked entries** (FR-018, plan feedback 1, item 4): a request over 100 ids is split into `partCount` entries, each holding at most 100 ids, so **every id is held**. All parts share `requestId`, `action`, `outcome`, `receipt` and `actingUser`. A request of up to 100 ids is one entry (`partNumber` 1, `partCount` 1). The ids across all parts add up to `recordCount`. There is no `truncated` flag and no cap that drops an id |
| `fieldNames` | `srih_fieldnames` | string ≤ 2,000 | BFF | Opinion field names returned (never values) |
| `settingKey` | `srih_settingkey` | string ≤ 100 | BFF | For `settings-change` |
| `oldValueHash`, `newValueHash` | `srih_oldvaluehash`, `srih_newvaluehash` | string (SHA-256 hex) | BFF | **Proposal**: settings are `general`, but a hash keeps the entry small; the old and new values themselves are in the `srih_setting` change history (F-005 FR-028), which the reviewer reads alongside |
| `oldScope`, `newScope`, `oldSensitivity`, `newSensitivity`, `childrenReset`, `linksReset`, `documentsHeld` | `srih_oldscope`, ... `srih_linksreset`, `srih_documentsheld` | as named | BFF (written by the bound action inside its transaction) | For `scope-change` (Story 3 scenario 8); `documentsHeld` is the number of held moves created for the record's documents (§13) |
| `queryRecord`, `queryFrom`, `queryTo`, `entriesReturned` | `srih_queryrecord`, `srih_queryfrom`, `srih_queryto`, `srih_entriesreturned` | as named | BFF | For `log-read` (FR-030) |
| `detail` | `srih_detail` | string ≤ 500, grammar `key=value` pairs joined by `;` | BFF | Keys allowed: `adminRole`, `door`, `requestId`, `lateWrite`, `mode`, `count`, `repair` (no other key; contract enforces the pattern) |
| `page` | `srih_page` | integer ≥ 1 | BFF | For `export` of the access report: which page of a paged export this entry records (§ export, contract `exportAccessReport`) |

**Rights on the table** (RS-15, and the real store's security role): **the backend service identity `create`**; `compliance_reviewer` `read`; nobody `update` or `delete`, the service identity included. A signed-in user, whatever role they hold, writes nothing to this table directly (so a user cannot add a misleading entry through the Web API; this narrows threat S-17).

**Example** (refused read of an out-of-scope, above-clearance or missing record, all identical in kind and value except id, time and request id):
`action=read, outcome=refused, receipt=scope, recordTable=srih_interaction, recordIds=<id as sent>, recordCount=0, partNumber=1, partCount=1, detail=door=backend-for-frontend;requestId=<id>`.

**Example** (a request from the `no_hub_group` account, which holds no role): `action=read, outcome=refused, receipt=role, actingUser=<its object id>, recordCount=0`, written by the service identity (test T-LOG-10).

## 9. Security event (SIM 5.2 format, sent through `SecurityEventSender`)

| Event field | From the log entry |
|---|---|
| `time` | `time` |
| `source` | `srih-hub` |
| `type` | `record.read` (logged read), `record.export` (every page of an access report export is one event), `access.denied` (refused, including a user with no role), `permission.change` (settings change or scope change), `access.repair` (every repair, AM-16) |
| `user` | the user's sign-in name from the token (`preferred_username`), never a contact detail of a record |
| `scope`, `sensitivity` | of the record (single record) or empty (several) |
| `record` | `{ table, id }` of the first record or setting key |
| `result` | `allowed` or `refused` |
| `detail` | the entry's `detail` (`adminRole=...`, `door=...;requestId=...`) plus `count=<recordCount>` |

## 10. Records mock additions (copy of the rules; early warning)

| Rule | Statement |
|---|---|
| RS-09 (changed) | Clearance per team scope from the persona's groups and the seeded settings, as §6. The clearance test applies to every scope, **hub-wide included** (the mock's `canUserSee` already does; its copy keeps that and uses `hubWideClearance`) |
| RS-10 (changed) | Hidden fields from `access.hiddenFields` and `access.columnProfileRoles` (seeded settings), not a per-persona flag |
| RS-14 (new) | The bound action `srih_ChangeScopeAndSensitivity` changes a record with no parent, its children and its links in one step, re-setting each link by RS-03, and writes the `scope-change` access log entry in the same step (a failed entry write undoes the whole change), **and creates one held `IncompleteMove` (§13) for each Document the record links to**; refused for any persona not holding `se_lead` with the scopes and clearances of AM-07; RS-13 still refuses a plain `PATCH`. The entry is written by the action itself, under the action's own privilege, not the caller's rights |
| RS-15 (new) | `srih_accesslogentry`: **create by the mock's backend service persona only** (a user persona, whatever its role, gets `403`); read by `compliance_reviewer` only; update and delete refused (`403`) for every persona, the service persona included; `createdon` and `createdby` set by the mock |
| RS-16 (new) | `srih_incompletemove` (§13): created only by the bound action (RS-14) and completed by F-007's port call; read through the Document's reply as `moveStatus`; not listable by any user persona |
| RS-17 (new) | Count-only read for the impact preview (R-12): `$count` per `(scope, sensitivity)` for the backend service persona only; returns integers and no row |

The mock description's "left out" list loses "Real security-role privileges per table and action (the role and action model is F-006)" and gains "Role privileges are copied from `role-rights` as a table; the real store's security roles are the sandbox evidence" (Story 6 scenario 4).

## 11. Seeded hub users and the answer key (test data; generator-built, never hand-written)

**Seeded hub user** (`data/synthetic/generated/seeded-hub-users.json`, `contracts/access-answer-key.schema.json#/$defs/SeededHubUser`): `hubUserId` (= the `sys-001` account id), `personaKey`, `groupIds`, `roles`, `scopes`, `clearance` (per scope), `holdsColumnProfile`, `outsideSim62` (boolean), `simulated: true`. Count: every `hub_user_active` account (43, **Observed**) plus the `no_hub_group` account and the board report readers (group with no role).

**Minimum cases (FR-020; the generator's count test fails if any is missing)**:

| Case | At least |
|---|---|
| Each role held (the relationship owner together with engager) | 1 each of the nine |
| Two roles | 1 (engager + relationship owner) |
| `network` only, `retail-facing` only, both | 1 each |
| Per team scope, cleared to each level | 1 per (scope, level): 6 |
| Column profile yes / no, per team scope | 1 each: 4 |
| View but not export (an engager on a colleague's record) | 1 |
| Hub group that maps to no role (board report reader) | 1 |
| Retail-side probe users (`engager`, `retail-facing`, `general`, A-06) | 3 |
| Records per (scope, level): responsible person a seeded engager, and another user | 1 each: 12 |
| Position version drafted by a seeded approver | 1 |
| **Hub-wide canaries** (plan feedback 1, item 1): a `sensitive` and a `restricted` hub-wide record, each carrying a canary phrase | 1 each: 2; each is refused to a role holder without the clearance (for example the hub administrator, the compliance reviewer and a `general`-cleared engager) and returned to a user cleared to that level |
| Refusal of the `no_hub_group` account (holds no role) | 1 expected log entry: `read`, `refused`, receipt `role`, `actingUser` = its object id (T-LOG-10) |
| A read of more than 100 logged records in one request (linked entries) | 1: 101 ids → two entries (100 and 1), `partCount` 2, both `recordCount` 101 |
| A record with a linked Document, scope changed | 1: the Document shows `moveStatus` `moving` (§13) |

**Answer-key additions** (`answer-key.json` → `accessExpectations`; `contracts/access-answer-key.schema.json`):

- `actionOutcomes[]`: `{ hubUserId, action, kind, kindClass, expected: "allowed" | "refused", receipt? }` for every seeded user × action × kind (FR-021).
- `recordVisibility[]`: `{ hubUserId, recordId, visible, emptyFields[] }`.
- `menuAreas[]`: `{ hubUserId, areas[] }`.
- `scriptedEvents[]` and `expectedLogEntries[]`: the events of Story 4 scenario 6 and the exact entries (FR-021, IT-39).
- `refusalCases[]`: at least one per refusal reason of §1 (NFR-002, SC-015).
- `accountCounts`: `{ sim62: 39, syn53: 45, seeded: 43 }` (D4).
- CON-08 access plants (4 in pack 2.2.0): `visibleTo` and `hiddenFrom` name seeded `hubUserId`s instead of `MOCK-TEST-PERSONA` and `MOCK-READONLY-PERSONA` (FR-022).

**Seeds** (FR-023): pack version **2.3.0**; all 24 seeds re-derived; `sys-001` gains the eight team groups and their memberships; `sys-006` gains the seven `srih_setting` rows and the minimum-case records. The answer key is loaded by no mock and not by the hub (SYN-KEY-04).

## 12. State: a scope or sensitivity change (FR-013, FR-014)

```text
requested --(AM-07 refuses)--> refused (logged, receipt action|sensitivity; nothing changed)
requested --(store action: version out of date)--> conflict (nothing changed; refused entry)
requested --(log entry cannot be written inside the action)--> failed (transaction rolled back; nothing changed; caller told 503)
requested --(store action applies record + children + links + the log entry + one held IncompleteMove per linked Document in one transaction)--> changed (entry: old/new, childrenReset, linksReset, documentsHeld; permission.change sent)
```

## 13. Held move of a Document (`IncompleteMove`; F-007 OI-06; **Proposal**, DEC-F006-21)

**Why.** F-005 gives Document `no-parent`, so a scope change does not carry a record's documents (FR-014: moving them is F-007). Until F-007 moves them, a person must be able to see that a document is mid-move, not silently still in the old scope (CHK035, plan feedback 1, item 13). F-006 stores the held move; F-007 completes it. **Not observed**: F-007's spec is not on this branch, so the field names below are this plan's and F-007 confirms them (decision owner: tech lead, with F-007's plan; gate: F-007 G3).

New table `srih_incompletemove` (table 27, F-005's table list and `table-rules.ts` gain it; ADR-006; class `business` for access, scope and sensitivity of the Document it holds, so it is hidden exactly where the Document is hidden):

| Field | Type | Notes |
|---|---|---|
| `id` | uuid | As every table |
| `documentId` | uuid | The Document the move is for (relationship, not a copy) |
| `fromScope`, `fromSensitivity` | `Scope`, `Sensitivity` | The Document's values when the hold was made |
| `toScope`, `toSensitivity` | `TeamScope`, `Sensitivity` | The record's new values |
| `requestId` | string ≤ 64 | The scope-change request that created it |
| `state` | `held` \| `completed` | `completed` is set by F-007's call `completeMove(documentId)`; F-006 never sets it |

Rules:
1. The bound action (RS-14) creates one `held` row per Document the moved record links to, in the same transaction. A failed row write rolls back the whole change.
2. A read of a Document returns the derived field `moveStatus` = `moving` while a `held` row exists for it, and no `moveStatus` otherwise. It is derived, never typed in by a caller.
3. **While `moving` the Document stays visible only where it was visible before the move and where the record now is: to users who can see both** (the narrower of old and new), so a move never widens visibility. This is the same stricter-of-the-two rule as the link rule (AM-06). *Reviewer note: this narrows access to a moving document; F-007 owns the final placement.*
4. F-006 builds no move of the file and no `completeMove` caller; the test uses a stand-in that completes the row (T-SCH-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `governance/approvals/006-access-model/G2.yaml` | 2026-12-03 | `292454e2105e` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `governance/baseline/functional-spec.md` | v1.5 (§2.2, §4, §9.4) | `40af607252ed` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 (§5.2, §6.2) | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/*.json`, `data/synthetic/seeds/sys-001.json` (observed) | HEAD `c90b7c2` | — |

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
| Log action (`LogAction`) | `read`, `export`, `create`, `edit`, `archive`, `approve`, `scope-change`, `settings-change`, `log-read`, `job-action`, `repair`, `ai-query` | FR-015, FR-016, FR-030; FR-025; `repair` (AM-16) is **Decision**, plan feedback 1, item 3; `ai-query` (one question asked of the assistant) is added by F-019 CR-F019-02 (additive) |
| Security event type | `record.read`, `record.export`, `access.denied`, `permission.change` (the four of SC-016), and `admin.action` for a repair only, with `action=repair_restore` or `action=repair_map_group` in `detail` (**Decision**, convergence feedback 1 rule 2, 2026-12-03) | FR-034, FR-035; SIM 5.2 lists all five, so no type is added. **Decision** (tasks feedback 1 item 2): no `access.repair` event type; the log entry for a repair keeps log action `repair` (AM-16) |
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
| `se_lead` | business in scope; configuration | business in scope | business in scope | Risk only: escalate or clear a risk one does not own (F-023 CR-F023-02) | business in scope | business in scope (archive) |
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
| AM-16 | **Repair mode** (settings unreadable or incomplete, caller's token carries `identity.repairAdministratorGroupId`): only two changes are allowed. (1) **Restore** the last saved valid version of the settings (taken from the `srih_setting` change history, F-005 FR-028; the version must validate against `access-settings.schema.json`). (2) **Map** the repair administrator group to `hub_administrator` in `identity.hubGroupRoles` (a row that holds that mapping and nothing else). Every other change in repair mode is refused (`self_grant_refused` when it grants, `action_not_allowed` otherwise). Every repair writes an `access.repair` log entry (log action `repair`, `detail` `action=repair_restore` or `action=repair_map_group`) and sends the SIM 5.2 security event `admin.action` with the same `action=` value in `detail` (tasks feedback 1 item 2; no new event type; key and values from F-008's grammar, **Decision**, convergence feedback 1 rule 2, 2026-12-03) | FR-028, FR-031; plan feedback 1, item 3 |
| AM-17 | **Assessments (F-025 CR-F025-01, `owned-stakeholder-assessment`).** On `srih_assessment`, `create` is allowed only to a user who holds a `create` right on the business class **and** is a current primary or secondary owner of the assessment's stakeholder (`RecordFacts.stakeholderOwners`, read as the user from the stakeholder's assignments; a `steward` row never counts; a missing fact grants nothing). `edit` and `delete` are refused for every role, the support administrator while elevated included, with `action_not_allowed`. The owner fact replaces the `own` and `owned-stakeholder` conditions for this table only; every other table is unchanged | F-025 FR-001, FR-003, FR-004 |
| AM-18 | **Party-only rows and the four activity tables (F-035 CR-F035-02, T008).** (A) A table whose canonical schema names `x-party-columns` (`srih_follow`: follower; `srih_mention`: author, recipient; `srih_notedmark`: notedBy, itemAuthor) is party-only: step 2 of `decideAction` answers `not_found` when the caller is not in `RecordFacts.parties` (filled by `factsOf` from the row), and a row naming no party is nobody's (fail closed). `x-owner-column` tables behave exactly as before. (B) The four tables (`srih_activity`, `srih_follow`, `srih_mention`, `srih_notedmark`) are class `business`. `create`, and `edit` of a follow or a noted mark, are allowed to a role that may `view` the business class **and** only when `RecordFacts.actor` (the row's first party column; an entry's `actor`) is the caller, so nobody writes in another's name or in no one's; no update right on the record is needed (spec P-02). `edit` of an entry or a mention, and `delete` of all four, are refused for every role, the hub administrator included. This is a table-level rule beside AM-17's, not two new `GrantCondition` values (**Proposal**: it keeps `ROLE_RIGHTS` unchanged for every other table). `view` and `export` are decided by the role table | F-035 FR-008, FR-012, FR-019, FR-020; CR-F035-02 |

## 8. Access log entry (`srih_accesslogentry`, table 26; class `security`)

**Source**: FR-015 to FR-018, FR-030, FR-035, FR-038; research R-03. Scope `hub-wide`, sensitivity `general` for row access; every field's data class is `security`. **No field value, token, opinion value or contact detail is ever held** (FR-017, BE-20).

**Who writes it (AM-13, DEC-F006-20; plan feedback 1, item 2).** The BFF's **backend service identity** writes every entry as an append-only create, so a refusal of a user with no role (or no hub group) is logged like any other. `createdon` and `createdby` are set by the store; `createdby` is therefore the service identity, and **the acting user is the separate field `actingUser`**, set by the BFF from the verified token only (never from a body, query or header the caller sends). The service identity holds create on this table and read on nothing; it has no update and no delete.

| Canonical field | Dataverse column | Type | Set by | Notes |
|---|---|---|---|---|
| `id` | `srih_accesslogentryid` | uuid | BFF (written by the connector) | The entry's `logEntryId`: generated by the BFF (`newId()`) when `AccessLog.write` builds the entry and written by the connector as `srih_accesslogentryid`, so each security event, keyed by it (§9), traces to its exact entry (**Decision**, tasks feedback 4 item 4, 2026-12-03). The one exception is the `scope-change` entry, which the bound action writes inside its transaction and whose id it returns as `LogEntryId` (§9) |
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
| `detail` | `srih_detail` | string ≤ 500, grammar `key=value` pairs joined by `;` | BFF | Keys allowed: `adminRole`, `door`, `requestId`, `lateWrite`, `mode`, `action` (`repair_restore` or `repair_map_group`, AM-16), `refusal` (the receipt of the refused rest of a partial export, fail closed; **Decision**, pr feedback 1 item 9, 2026-12-04), `aiOutcome` (the outcome of one assistant question, F-019 data-model §1; added by F-019 CR-F019-02), and the nine report keys `view`, `format`, `leftOut`, `filterRole`, `filterTopic`, `filterOrganisation`, `filterOwner`, `filterFrom`, `filterTo` (one report request's view, export format, restricted count left out and filters; added by F-027 CR-F027-03, additive, 2026-12-10) and `positionEvent` (one of `submitted`, `approved`, `returned`, `returned_to_draft`, `discarded`, `retired`, `approver_changed`; written by the store alone on the entry of an accepted position action, and refused in a `LogDetail`; added by F-022 CR-F022-01 J, additive) (no other key; contract enforces the pattern). Values match `^[A-Za-z0-9_.:-]{1,64}$`, F-008's value pattern, so a key that §9 carries into the event passes F-008's builder unchanged (**Decision**, convergence feedback 1 rule 2, 2026-12-03; was `count` and `repair`) |
| `page` | `srih_page` | integer ≥ 1 | BFF | For `export` of the access report: which page of a paged export this entry records (§ export, contract `exportAccessReport`) |

**Rights on the table** (RS-15, and the real store's security role): **the backend service identity `create`**; `compliance_reviewer` `read`; nobody `update` or `delete`, the service identity included. A signed-in user, whatever role they hold, writes nothing to this table directly (so a user cannot add a misleading entry through the Web API; this narrows threat S-17).

**Example** (refused read of an out-of-scope, above-clearance or missing record, all identical in kind and value except id, time and request id):
`action=read, outcome=refused, receipt=scope, recordTable=srih_interaction, recordIds=<id as sent>, recordCount=0, partNumber=1, partCount=1, detail=door=backend-for-frontend;requestId=<id>`.

**Example** (a request from the `no_hub_group` account, which holds no role): `action=read, outcome=refused, receipt=role, actingUser=<its object id>, recordCount=0`, written by the service identity (test T-LOG-10).

## 9. Security event (SIM 5.2 format, built and checked by F-008's merged builder)

**Decision** (convergence feedback 1, 2026-12-03; the G10 restart decision for OI-F006-IMPL-01, option 1). F-006 adopts F-008's merged security-event format **unchanged**: `packages/security-domain/src/events/security-event.ts` (`buildSecurityEvent`) and `outbox.ts` (`enqueueSecurityEvent`). F-008's checks are deliberate privacy controls and are not widened. Every event F-006 sends goes through `enqueueSecurityEvent`, so F-008's builder checks it before it reaches the outbox.

| Event field | Value | F-008 check it must pass |
|---|---|---|
| `time` | the entry's `time` (ISO 8601 with offset) | ISO 8601 with offset |
| `source` | `srih-hub` | fixed |
| `type` | `record.read` (logged read), `record.export` (every page of an access report export is one event), `access.denied` (refused, including a user with no role and a refused setting or scope change), `permission.change` (applied settings change or scope change), `admin.action` (every repair, AM-16) | one of the ten SIM 5.2 types |
| `user` | the **directory object id** of the acting user (the verified token's `oid`, the entry's `actingUser`), or `unknown` for a token that failed verification. **Never** `preferred_username` or any sign-in name (rule 3) | `^[A-Za-z0-9-]{1,64}$` (no `@`) |
| `scope` | the ring-fence scope of this event's records (one event per scope, below); `hub-wide` when the BFF does not know the target's scope (below) | `^[A-Za-z0-9:._-]{1,64}$`; never empty |
| `sensitivity` | the **most restrictive** sensitivity among this event's records (fail closed, constitution 1.2.0 P7); `restricted` when the BFF does not know the target's level | `general`, `sensitive` or `restricted`; never empty |
| `record` | a real table and record id only (rule 5): the first record of this event's scope; for a settings change `srih_setting` and the **setting row's id**, never the setting key text; for an event about no record the BFF read, see below | table `^[a-z_]{1,64}$`, id `^[A-Za-z0-9-]{1,64}$` |
| `result` | `allowed`, `denied` or `failed` only. A refusal is `denied`; a log-write failure (outcome `failed`) is `failed` (rule 1) | one of three |
| `detail` | `key=value` pairs joined by `;`, keys only from F-008's list (below) | F-008's key list; value `^[A-Za-z0-9_.:-]{1,64}$`; ≤ 512 characters; `door` and `requestId` together |

**Detail keys F-006 uses** (all on F-008's list `step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId`; rule 2):

| Key | When | Value |
|---|---|---|
| `door`, `requestId` | every event (always together) | the `DoorId` (e.g. `backend-for-frontend`) and the request id; a request id that does not match the value pattern is sent as `invalid` |
| `rows` | every event | the request's total `recordCount` (was `count=`; every linked part carries the total, §8) |
| `adminRole` | an entry that has one | `hub_administrator` or `support_admin` |
| `refusal` | every `access.denied` | the entry's receipt (`role`, `action`, `scope`, `sensitivity`, `field`), or `invalid_target` when the refused table or id did not match its pattern (AM-15). The internal refusal reason of §1 is never sent, so an event never shows whether a refused record exists |
| `action` | a repair (`admin.action`) | `repair_restore` or `repair_map_group`; F-008's SYS-011 alert rule `access_repair` (T115, T116) matches these two values |

`lateWrite` and `mode` stay in the log entry only: they are not on F-008's list and are never sent.

**One event per scope** (rule 4). A request whose records lie in several scopes sends one event per scope (order `network`, `retail-facing`, `network-and-retail-facing`, `hub-wide`), each with the most restrictive sensitivity among that scope's records and `record` the first record of that scope. A request over 100 ids is written as linked entries (§8); each part sends its own events. No event has an empty scope or sensitivity.

**An event about no record the BFF read** (rule 5). A refusal is decided before, or instead of, a read the user may make, so the BFF does not know the refused record's scope or level. Such an event uses `scope` `hub-wide` and `sensitivity` `restricted` (fail closed). Its `record` is:
- the refused table and id as sent, when both match F-008's patterns;
- otherwise (a malformed table or id, written as AM-15's `invalid:<length>`, or no record at all, as on `GET /me/access`) the **access log entry itself**, `{ table: "srih_accesslogentry", id: <logEntryId> }`; a malformed target also puts `refusal=invalid_target` in `detail`. The refused value is never sent.

**Reviewer note** (rule 5): the feedback says such an event "sends no record field". F-008's builder refuses an event without `record` (all nine fields are required, `security-event.ts`), and rule 6 requires every event to pass that builder unchanged. So the event names the access log entry: a real table and id that leads the security team to the full entry and sends nothing of the refused value. The reviewer confirms or changes this.

**A send that F-008's builder refuses is a defect** (rule 6), never only a logged diagnostic. A failing test proves that every event F-006 can build passes `buildSecurityEvent` unchanged and that the outbox receives it (T013, built in T022). The payload-free `event_send_failed` diagnostic remains only for an outbox that cannot be reached, never for a refused event.

**Outbox key** (**Decision**, tasks feedback 2 item 1, 2026-12-03; the scope suffix added for rule 4 of convergence feedback 1). The event enters F-008's outbox through `enqueueSecurityEvent` with the key `access:<logEntryId>:<partNumber>:<scope>`. `logEntryId` is generated by the BFF (`newId()`) for each access-log entry when `AccessLog.write` builds it, and is kept with an entry held in the bounded queue, so a late write keeps its key. **The key never contains a value the caller sends**: the `requestId` (from `x-request-id`) is in `detail` for correlation only. So two requests that send the same `x-request-id` give two events, and a retried send of the same event is a duplicate. **Scope change** (**Decision**, tasks feedback 4 item 2, 2026-12-03): its entry is written by the bound action inside the store step, so the BFF generates no id for it; its `permission.change` event uses the `LogEntryId` the bound action returns, key `access:<LogEntryId>:1:<scope>`. Two scope changes that send the same `x-request-id` give two events (test T068, build T077). This follows F-008's own keys (`bff-refusal:${newId()}`, `audit:${record.id}`; **Observed** `services/bff/src/api/elevation-routes.ts:127`, `packages/security-domain/src/events/audit-forwarding.ts:72`). Threat S-36; tests T013 (unit), T022 (build).

## 10. Records mock additions (copy of the rules; early warning)

| Rule | Statement |
|---|---|
| RS-09 (changed) | Clearance per team scope from the persona's groups and the seeded settings, as §6. The clearance test applies to every scope, **hub-wide included** (the mock's `canUserSee` already does; its copy keeps that and uses `hubWideClearance`) |
| Owning team (changed; FR-009) | The mock exposes each record's owner as `_ownerid_value` (**Observed**: today a fixed placeholder id per (scope, sensitivity), `mocks/record-store/record-rules.ts:238`). For a record in `network` or `retail-facing` the owner becomes the owning-team group that `identity.hubGroupClearances` names for its (scope, level). **Decision** (tasks feedback 1 item 3). Records in `hub-wide` or `network-and-retail-facing` have no owning-team row in the settings (§5 holds team scopes only); they keep the mock's existing owner and are listed as not covered by this check. This feature has no owner rule for them; it is an open item for the next replanning (tasks feedback 2 item 6) |
| RS-10 (changed) | Hidden fields from `access.hiddenFields` and `access.columnProfileRoles` (seeded settings), not a per-persona flag |
| RS-14 (new) | The bound action `srih_ChangeScopeAndSensitivity` changes a record with no parent, its children and its links in one step, re-setting each link by RS-03, and writes the `scope-change` access log entry in the same step (a failed entry write undoes the whole change), **and creates one held `IncompleteMove` (§13) for each Document the record links to**; refused for any persona not holding `se_lead` with the scopes and clearances of AM-07; RS-13 still refuses a plain `PATCH`. The entry is written by the action itself, under the action's own privilege, not the caller's rights |
| RS-15 (new) | `srih_accesslogentry`: **create by the mock's backend service persona only** (a user persona, whatever its role, gets `403`); read by `compliance_reviewer` only; update and delete refused (`403`) for every persona, the service persona included; `createdon` and `createdby` set by the mock |
| RS-16 (new) | `srih_incompletemove` (§13): created only by the bound action (RS-14) and completed by F-007's port call; read through the Document's reply as `moveStatus`; not listable by any user persona |
| RS-17 (new) | Count-only read for the impact preview (R-12): `$count` per `(scope, sensitivity)` for the backend service persona only; returns integers and no row |

The mock description's "left out" list loses "Real security-role privileges per table and action (the role and action model is F-006)" and gains "Role privileges are copied from `role-rights` as a table; the real store's security roles are the sandbox evidence" (Story 6 scenario 4).

## 11. Seeded hub users and the answer key (test data; generator-built, never hand-written)

**Seeded hub user** (`data/synthetic/generated/seeded-hub-users.json`, `contracts/access-answer-key.schema.json#/$defs/SeededHubUser`): `hubUserId` (= the `sys-001` account id), `personaKey`, `groupIds`, `roles`, `scopes`, `clearance` (per scope), `holdsColumnProfile`, `outsideSim62` (boolean), `simulated: true`. Count: **44 entries**, every `hub_user_active` account (43, **Observed** in `sys-001`) plus the 1 `no_hub_group` account. The 2 board report readers (group with no role) are `hub_user_active` accounts, so they are among the 43 and are not counted again (tasks feedback 1 item 5). The `disabled_leaver` and the 25 `gov_sim_mailbox` accounts are not hub users.

**Seeded-user aliases** (`data/synthetic/generated/seeded-user-aliases.json`; **Decision**, tasks feedback 5 item 1): the six F-005 ids `SEED-USER-001` to `SEED-USER-006` stay as stable alias ids, so existing callers keep working. Each row is `{ aliasId, hubUserId }`. The generator resolves each alias from a profile (role, scopes, per-scope clearance, `hubWideClearance`, column profile, matching the old F-005 row except that 006's column profile is false, tasks feedback 6 item 1) to the lowest matching `hubUserId` (a user matches when its role set includes the profile's role and the other four values are equal), and fails naming the alias when no seeded user matches. An alias is not an entry of `seeded-hub-users.json`, is not counted in `accountCounts`, and never appears in the answer key. The mock's `findSeededUser` accepts a `hubUserId` or an alias. Any other id is refused ("Unknown synthetic persona").

**F-008 staff accounts** (`data/synthetic/staff-accounts.ts`, merged; **Decision**, tasks feedback 2 item 3, FR-019 MUST, proposal P-C dropped): the generator reconciles the eight accounts to the seeded hub users. Each keeps its `personId` role label and `persona`; its `directoryId` becomes the `sys-001` `itemId` of a seeded hub user holding that role, and its `scope` that user's team scope (`network` or `retail-facing`), or `none` when the seed gives the user no team-scope group (`none` is the absence of a scope, not a fifth scope value). The reconcile step fails if a staff account holds a user or a scope the identity seed does not (T026, T034).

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
- `accountCounts`: `{ sim62: 39, syn53: 45, seeded: 43 }` (D4). `seeded` counts the 43 `hub_user_active` accounts only (SC-017). The `no_hub_group` account is the 44th entry of `seeded-hub-users.json` and is **not** counted in `seeded` (tasks feedback 2 item 4).
- CON-08 access plants (4 in pack 2.2.0): `visibleTo` and `hiddenFrom` name seeded `hubUserId`s instead of `MOCK-TEST-PERSONA` and `MOCK-READONLY-PERSONA` (FR-022).

**Seeds** (FR-023): pack version **2.4.0** (F-008 already set 2.3.0 on this branch, **Observed**; DEC-F006-05; **Decision**, tasks feedback 2 item 8: F-007 also targets 2.4.0, so whichever merges second takes 2.5.0 and the coordinator reconciles at merge); all 24 seeds re-derived; `sys-001` gains the eight team groups and their memberships, committed with the seeded-user loader at 2.3.0 (T031) and carried unchanged into 2.4.0, where only its `packVersion` changes (**Decision**, tasks feedback 6 item 4); `sys-006` gains the seven `srih_setting` rows and the minimum-case records. The answer key is loaded by no mock and not by the hub (SYN-KEY-04).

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
1. The bound action (RS-14) creates one `held` row per Document that moves with the record, in the same transaction. A failed row write rolls back the whole change. **F-024 CR-F024-02 part A:** the Documents that move with a record are those whose `parentRecord` is the record. A person or further record a Document is only linked to moves nothing. A Document with no `parentRecord` (written before F-024) keeps the earlier selection: the artefact of a link whose person is the record.
2. A read of a Document returns the derived field `moveStatus` = `moving` while a `held` row exists for it, and no `moveStatus` otherwise. It is derived, never typed in by a caller.
3. **While `moving` the Document stays visible only where it was visible before the move and where the record now is: to users who can see both** (the narrower of old and new), so a move never widens visibility. This is the same stricter-of-the-two rule as the link rule (AM-06). *Reviewer note: this narrows access to a moving document; F-007 owns the final placement.*
4. F-006 builds no move of the file and no `completeMove` caller; the test uses a stand-in that completes the row (T-SCH-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `specs/006-access-model/review/tasks-feedback-4.md` | 2026-12-03 (§8 `id`, §9 scope-change key) | `d6bd9bbc9885` |
| `governance/approvals/006-access-model/G2.yaml` | 2026-12-03 | `292454e2105e` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `governance/baseline/functional-spec.md` | v1.5 (§2.2, §4, §9.4) | `40af607252ed` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 (§5.2, §6.2) | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/*.json`, `data/synthetic/seeds/sys-001.json` (observed) | HEAD `c90b7c2` | — |

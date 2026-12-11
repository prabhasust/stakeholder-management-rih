# Research (Phase 0): Administration (F-034)

**Ready for review (G3).** Each item records a decision, why, and the options set aside. **Observed** means read in this checkout on 2026-12-08. Every choice here is carried into `plan.md` "Decisions and waivers" with an owner and a gate. Nothing here changes `spec.md` (approved at G2, `b3e4a85065f0`).

## R-01 Where the reference-list doors come from (FR-001 to FR-008)

- **Decision:** reuse F-014's three reference-value doors (`listReferenceValues`, `addReferenceValue`, `changeReferenceValue` in `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` 1.1.0) and extend them by change request CR-06. Add one operation, `reorderReferenceValues`. There is no second set of admin doors (ADR-F034-01).
- **Why:** constitution P3 (reuse rule). The roadmap line for F-034 says "the admin screens over F-014's two reference-value doors". **Observed** `services/bff/src/api/register-reference-doors.ts`:
  - add, rename and retire already run F-006's decision on the `configuration` class;
  - each takes the idempotency key and `If-Match`, and is logged by `withChangeLogged`.
- **What they lack:**
  - lists: `topic`, `interaction-type`, `status-rating`, `sentiment`;
  - fields: description, order, parent, live-from-release, "internal only";
  - actions: reinstate (`active: true` is refused today, `:66-67`);
  - rules: duplicate name, reserved category name, own ancestor, last active value, no new status rating;
  - a change set big enough for a reorder (10 writes today) and a body limit above 4,000 characters for it;
  - ordering: values come back by name, not in set order (`reference-values.ts:75`);
  - a side filter.
- **Alternatives:** new `/api/v1/admin/reference-lists/...` doors. That is a second definition of the same rule and the same log path, which P3 forbids without a CR anyway.

## R-02 Where interaction types and rating-scale values are held (CR-03, Q6)

- **Observed:**
  - Records hold these values as **stable codes**, not as names:
    - `interaction.interactionType` is the enum `meeting, email, call, briefing, workshop, informal`;
    - `assessment.statusRating` is the enum `strong, steady, cooling, at-risk`;
    - `sentiment` on interaction and on assessment is the enum `positive, neutral, negative`.
    - Sources: `packages/canonical-model/schemas/interaction.schema.json`, `assessment.schema.json`; F-005 contract `record-store-webapi.openapi.yaml:823,833,987,988`, marked `x-setting: true`.
  - The display names live in two `srih_setting` rows as comma-separated text (`statusRating.scale`, `sentiment.scale`; `data/synthetic/hub-records.ts:223-224`). Only a test reads them (`tests/integration/record-validation-reference.test.ts:79-80`).
  - Nothing holds an interaction type's name, active state or "internal only" mark. The mock reads `interaction.internalOnlyTypes`, but no seed row holds it (`mocks/record-store/record-rules.ts:20`).
- **Decision (accepted at plan feedback 1, with ADR-F034-02):**
  - **Two new reference tables, keyed by the code the records already hold:**
    - `srih_interactiontype`: code, name, internal only, active;
    - `srih_ratingvalue`: scale, code, name, order, active.
  - **Records are not rewritten.** A rename changes only the name row, so every record "shows the new name" with no write to a business record.
  - **The canonical `interactionType` and both `sentiment` fields change from a closed enum to a code pattern**, checked against the new table by the store rule RS-21. This lets an administrator add a type or a sentiment value. `statusRating` stays a closed enum because the status scale gains no value (FR-002).
  - **The migration (script `scripts/migrations/f034-existing-environment.ts`, `data-model.md` §2.4):**
    - creates one row per code, taking names from the two setting rows, by position, and the six FS-INT-01 names;
    - adds the 14 new setting rows and rewrites the reminder row;
    - checks by count-only queries, as the service identity, that no record holds a code without a row;
    - then archives the two scale rows.
  - **Migration safety:**
    - it changes no interaction or assessment;
    - it is idempotent;
    - it refuses to run if a setting row's list does not have exactly the expected number of names.
- **Why:**
  - Smallest schema change that meets FR-001, FR-002 and FR-005 and keeps "existing data reading" (Story 1 scenario 10).
  - Counts per code cannot change, because no record is touched.
  - One definition of each scale after migration (P3).
- **Alternatives considered:**
  - **(b) Lookup columns on interaction and assessment, pointing at new rows.** This rewrites every business record (175 interactions, 6 assessments in the pack), touches opinion-class secured columns, and needs a data migration of business records.
  - **(c) Reuse the category table under parent rows**, as F-014 did for organisation types (DEC-F014-05). There is no column for "internal only" or order, and the spec forbids new fields on Category (spec feedback 3 item 3).
  - **(d) Keep the lists as JSON in `srih_setting`.** There is no per-value active state without a JSON format change. Retire and reinstate would rewrite a whole list with no row version per value. One administrator's change can overwrite another's.

## R-03 Settings: one catalogue, one generic door (FR-009 to FR-013)

- **Observed:**
  - F-006's `PUT /api/v1/access/settings/{key}` accepts only the seven access keys (`packages/access-model/settings.ts:18-21`).
  - F-019 has its own door for `ai.enabled` (`PUT /api/v1/ai/switch`).
  - No general settings door exists.
  - `srih_setting` holds key, value (≤ 4,000 characters) and description; there is no column for kind or limits (`setting.schema.json`).
  - 17 rows are in the pack.
- **Decision (ADR-F034-03):**
  - **A new shared module `packages/settings-catalogue/`** holds one definition per non-access setting: key, plain name, description, kind, unit, limits, the FS default, and whether it is changeable here.
  - **The admin area reads definitions from the backend's reply.** A later feature adds a definition file to the package and changes no admin-area code (FR-012).
  - **Two new doors, plus one read door:**
    - `GET /api/v1/admin/settings` (administrator);
    - `PUT /api/v1/admin/settings/{key}` (administrator);
    - `GET /api/v1/settings/{key}`, which any hub role uses to read one non-access setting (Story 3 independent test).
  - **Access keys** are never listed and are refused for every caller (FR-013).
  - **`ai.enabled`** is shown read only (plan feedback 1, B4). F-019's own control stays the only change path.
- **Alternatives:**
  - **Kind and limits as new `srih_setting` columns.** A schema change for metadata that is product code, not client data.
  - **Widen F-006's `PUT` to every key.** It would mix access rules with general settings, and F-006's self-grant and impact checks would run on keys they do not apply to.

## R-04 Setting kinds and limits (FR-010)

- **Decision:**
  - **The kinds** are FR-010's eight: `days`, `months`, `minutes`, `day-and-time`, `channel`, `percentage`, `list`, `fixed-text`.
  - **Plus two**, as Proposals under P-03 (spec: "**Proposal** P-03 for the other kinds"), for two existing rows no listed kind fits:
    - `whole-number` for `records.listPageSize`;
    - `on-off` for `ai.enabled`.
  - **The limits are the table in `data-model.md` §4** (DEC-F034-04). Each upper limit is stated there, as FR-010 requires.
- **Why:** FR-009 asks for every non-access setting the store holds to be changeable. These two rows exist (**Observed**) and no listed kind describes them.

## R-05 Commitment reminder schedule format (FR-009, Story 3)

- **Observed:** `commitment.reminders` is prose ("7 days before, 1 day before, on the day, then weekly while overdue"). No code reads it.
- **Decision (DEC-F034-05):**
  - **Stored as a JSON list of whole days before the due date**, `[7,1,0]`: kind `list` of `days`, 1 to 5 distinct items, each 0 to 90.
  - **"Then weekly while overdue" is fixed behaviour**, stated in the description and not changeable here.
  - **The generator rewrites the pack row.**
- **Why:** F-032, which sends reminders, can read a list. It cannot read prose that FR-010 says must never be parsed.
- **Alternative:** fixed text. F-032 could not use it.

## R-06 What "opened the hub" is, and who is a pilot user in a past week (FR-021, FR-022)

- **Observed:**
  - Nothing records that a user opened the hub. The BFF's sign-in log goes to standard output, with no time (`services/bff/src/logging/auth-log.ts`, `stdout-auth-log.ts`).
  - The `signin` security event is never sent.
  - Role holding is known only from the current token or the current directory pick-up (F-009, in memory).
- **Decision (ADR-F034-04):**
  - **A small new table, `srih_weeklyactivity`:** one row per week start, user (directory object id) and mark kind (`held-business-role`, `opened`). Nothing else: no time of day, no page, no device, no count of opens.
  - **Who writes it**, always as the backend service identity, **create only** (P6 system-owned record); the row id is derived from the three values, so a duplicate create is refused by the store and ignored:
    - A successful `GET /api/me` by a business-role holder creates `held-business-role` and then `opened`. That route runs each time the web app opens. This is CR-10.
    - After F-009's directory pick-up, a listener on its existing hook creates `held-business-role` for every business-role holder. This is CR-09.
  - **Set aside:** one row with two flags set by update. P6 allows the service identity to create, not update, so it would need a waiver (plan feedback 1, B6).
  - **Counting:** N and M are counted by a count-only query. No user token can read the table: it is in no access class, so F-006 refuses it (fail closed, **Observed** `kind-classes.ts`).
- **Why:**
  - It meets FR-021 ("held a business role in the week", including leavers for the weeks they held one) and FR-022 (only the fact of opening and the week).
  - The per-user rows are never returned to a browser.
- **Alternatives:**
  - **Count F-006 access-log entries.** The log is security-class with one reader. It is not written when the app opens, and using it would repurpose an audit record (FR-022).
  - **Count sign-ins in the monitoring tool (SYS-011 through F-008).** It would be a read of security events for a usage purpose, and no `signin` event is sent today.
  - **Count only users seen opening.** M would then be wrong: a pilot user who never opens would not count.
- **Open:** how long the rows are kept. The compliance owner decides before any sandbox run (DEC-F034-07). Nothing is deleted in simulated mode, and the retention is not claimed satisfied.

## R-07 Whole-hub counts without business-record access (FR-019, FR-020, FR-025)

- **Observed:**
  - The hub administrator has no business rights (`packages/access-model/role-rights.ts:85-92`).
  - CON-08 already has a count-only service operation, `countRecords`, which asks the store for `$count` with no row, column or id (`connectors/record-store/record-store-connector.ts:657-673`). It is used by F-006's impact preview (four totals, administrator only): the precedent for showing whole-hub totals to the administrator.
- **Decision:**
  - Extend `countRecords` with a `CountQuery`: equality, `In`, "is set", and a half-open date range on one date field (CR-04).
  - Add a new access class `totals` that only the hub administrator may view, and create for manual results (CR-01, the spec's CR-01).
  - The usage and measures doors decide `view` on kind `hub-totals` (class `totals`) as the signed-in administrator, then count as the service identity.
- **Why:**
  - P6 allows "a count-only query that returns no record content" by the listed service identity.
  - No business record or id leaves the store.
- **Alternatives:**
  - **List rows as the administrator.** Refused: no business rights.
  - **A reporting store.** It would be a copy of business records (P20), for six numbers.

## R-08 Capture, confirmation and AI suggestion counts before F-018 and F-020 (FR-019)

- **Observed:** the tables exist in F-005's canonical model:
  - `capture-item`: `status` `new|confirmed|dismissed`, `createdOn`, `modifiedOn`; no confirmed-at column;
  - `ai-suggestion`: `action` `accepted|edited|rejected|null`, `time`.
  - The pack has none of either.
- **Decision (DEC-F034-06):**
  - captures are capture items created in the week;
  - confirmations are capture items with status confirmed whose last change (`modifiedOn`) is in the week (**Assumption**: F-018 will not change a confirmed item);
  - AI suggestions made are AI suggestions whose `time` is in the week, split by action.
  - When F-018 or F-020 publishes its own definition, that definition replaces these (P3), through a CR on F-034.

## R-09 The "Commitments" measure and the stored `overdue` status (FR-025)

- **Observed:** the pack's 32 commitments carry `srih_status` `open` 13, `done` 12, `in-progress` 4 and `overdue` 3. None is `cancelled`, and the canonical `status` is free text (≤ 50).
- FS §8.4: "A commitment past its due date and not Done **shows** Overdue". So Overdue is a state shown on an Open or In progress commitment, not a separate lifecycle state.
- **Decision (DEC-F034-08):**
  - **Counted set:** commitments that are not archived and whose status is `open`, `in-progress`, `done` or `overdue`.
  - **Left out:** `cancelled` and any other value, from both numerator and denominator. No diagnostic is promised for an unknown value: a count-only query cannot name one (plan feedback 1).
  - **Numerator:** commitments in the counted set with `responsiblePerson` set and `dueDate` set.
- **Alternative:** leaving `overdue` out. That would drop open commitments from the measure, against FS §8.4.

## R-10 Manual measure results (FR-027)

- **Decision (ADR-F034-06):** a new table, `srih_measureresult` (CR-04), with these fields:
  - `measure`
  - `met`
  - `checkedOn`
  - `checkedBy` (text, 1 to 200 characters)
  - `note` (0 to 1,000 characters)
  - `createdOn` (when it was entered); the store gives entered-by as `createdBy`.
- **How rows are kept:**
  - it is create-only, never changed or deleted (store rule RS-22);
  - it is class `totals`: only the hub administrator may create and view;
  - every create is logged with its values (CR-05).
- **"Who checked" is text.** The administrator holds no business rights and so cannot read the people list to pick a person (**Observed** `role-rights.ts`).
- **Alternatives:**
  - **Setting rows.** They can be overwritten, which FR-027 forbids.
  - **The access log only.** The administrator cannot read it.

## R-11 Old and new values in the change log (FR-003, FR-017)

- **Observed:**
  - F-006's entry holds `oldValueHash` and `newValueHash` for access settings, never the values (`access-settings-routes.ts:40-42`).
  - F-014's reference doors log no value at all.
  - F-006 FR-017 bars "a field value".
- **Decision (ADR-F034-05, CR-05):**
  - **New fields:** the access-log entry gains `oldValue` and `newValue` (text, ≤ 4,000).
  - **Restriction:** the writer accepts them only when the entry's table is in class `configuration` or `totals`, and never for an access-setting key. The writer enforces this, so the F-006 FR-017 bar still holds for every business record (spec FR-017: configuration-class values, precedent F-006 FR-012).
  - **Reader:** the compliance reviewer reads them through F-006's existing `GET /api/v1/access-log/entries`, which gains the two optional fields.
- **Alternative:** hashes. The old name of a renamed value would not be readable, against FR-003.

## R-12 The `admin.action` event (FR-017, CR-02)

- **Observed:**
  - `admin.action` is already in F-008's `EVENT_TYPES` (`packages/security-domain/src/events/security-event.ts:21-24`).
  - F-006 already sends it for a settings repair (`services/bff/src/access/security-events.ts:85`).
  - Allowed creates and edits send no event (`:75-77`).
  - So the spec's statement that the sender "sends only four types today" is out of date. It does not change the need.
- **Also observed:** `withChangeLogged` (`access-logging-steps.ts`) sends no event at all, and F-008 accepts only listed `detail` keys.
- **Decision (CR-02):** `buildAccessEvents` gives one `admin.action` for an allowed `create` or `edit` whose table is in class `configuration` or `totals`, and the logged-change step sends it after the store call succeeds.
  - The table travels in the event's `record`, not in `detail`.
  - Access settings keep `permission.change` (action `settings-change`, unchanged).
  - No change to F-008.
  - F-006's answer-key schema enum gains `admin.action`.

## R-13 Conflict status on F-034's writes (FR-018, Story 4 scenario 7)

- **Observed:** F-006's settings `PUT` answers a stale `If-Match` with 409 `conflict`; F-014's register doors (F-013 conventions) answer it with 412.
- **Decision (DEC-F034-17):**
  - F-034's new write doors answer 412 `conflict`, as F-013's record-door conventions and F-014's doors do.
  - The words on screen are F-013's ("Someone changed this first. Nothing was changed." with **Reload**).
  - F-006's 409 is not changed here: it is a merged duplicate for the roadmap, not F-034's to fix.

## R-14 Telling the administrator what to change, with no new problem property (FR-004, FR-010)

- **Observed:** F-014 sends a refusal reason "for tests and logs only". The reply carries the problem type and `field`, never the reason (`services/bff/src/api/register-problems.ts:1-4`).
- **Decision:**
  - **Each rule refuses with a fixed `field`** (`data-model.md` §7).
  - **The admin area turns the field into words with what it already holds:**
    - the definition's kind and limits for a setting;
    - for a value name, the list as loaded (retired values included). Empty and too-long names are stopped in the browser before sending. A `name` refusal after that is a duplicate, and the loaded list tells whether the match is retired ("Reinstate it instead").
- **Alternative:** a `reason` property on F-006's `Problem`. It is a public-interface change on three features for a message the client can already work out.

## R-15 The access-report page and F-008's door (FR-035, FR-036)

- **Observed:**
  - F-008's door is served at `/bff/v1/security/access-report` (`services/bff/src/server.ts:123,496`).
  - It reads `x-correlation-id`, not `X-Request-Id`.
  - The web app's development proxy forwards only `/api` (`apps/web/vite.config.ts:42-49`).
  - `bff-send.ts` is documented for `/api/` paths.
  - **The started system's elevation store is empty**, and its simulated privileged-access tool refuses every call (`scripts/simulated-elevation-services.ts:33-54`).
  - F-008's answer key holds one entry per elevation input (27 `ELEV-IN` entries) but no per-period report.
- **Decision (ADR-F034-07):**
  - **CR-07 (F-010):** the shared client accepts `/bff/` paths and sends the request id as `x-correlation-id` on them, and the development proxy forwards `/bff`.
  - **CR-08 (F-008), simulated mode only:**
    - the start path loads the pack's elevation inputs into the in-memory elevation store as completed requests;
    - the generator gives each input a submitted time as an offset from the run week's Monday (`data-model.md` §5.1a), so periods and weeks follow one rule;
    - F-034's answer key holds the expected report for each period, worked out by the generator with F-008's own `getAccessReport` rules from the same inputs. These are reused, not copied (FR-033).
  - **Requester and approver are shown as the ids F-008 returns** (DEC-F034-13). Looking up names would add data to the page, which FR-035 forbids.

## R-16 Navigation (FR-029, FR-036)

- **Observed:**
  - The Admin item is `{groupKey:"care", itemKey:"admin", path:"/admin", built:false}` (`packages/navigation-catalogue/navigation-catalogue.ts:91`).
  - Item roles come from the profile's `shell.navigation`.
  - "Exactly 15 items" is checked in `web-settings.ts:61-66`, `environment-profile.ts:174-179`, the profile schema (`minItems`/`maxItems` 15) and every fixture.
  - A feature replaces "not ready yet" with `registerFeaturePage` (`apps/web/src/shared/shell/feature-pages.ts:20`).
- **Decision (CR-07):**
  - set Admin to `built: true`;
  - add item `access-report` ("Access report", group `care`, path `/access-report`, role `compliance_reviewer` only);
  - the count becomes 16 in each place listed;
  - register both pages.

## R-17 The pick list's retired values (FR-008) against F-014 FR-017

- **Observed:**
  - F-014's list door returns retired values to every role holder when `includeRetired=true` (contract `register-bff.openapi.yaml:590`).
  - The register's people filter uses this so that a retired role "still shows on records" (F-014 FR-017; `apps/web/src/features/register/StakeholderListPage.tsx:41`).
  - F-034 FR-008: "The full list, retired values included, MUST be returned only to the hub administrator."
- **Decision (product owner, plan feedback 1; G02 option B):** `includeRetired=true` is the hub administrator's only. F-014's filter takes retired roles from the roles seen on the listed records (CR-13). FR-008 stays as approved.
- **Set aside:** keeping F-014's behaviour with FR-008 unmet (option A); an exception for the role list (option C).

## R-18 Test data for the new items (FR-033, FR-034)

- **Decision:**
  - **Where:** one new generator module, `data/synthetic/admin-items.ts`, and one new answer-key builder, `data/synthetic/admin-answer-key.ts`.
  - **Answer key first:** the key is written before the items, with a generation log, as F-014 and F-050 do (SYN-KEY-01; `generate-pack.ts:400-422`).
  - **Ordering:** new items are appended after the existing ones, so no earlier answer-key position moves (`generate-pack.ts:280-282`).
  - **Pack version:** the next free minor at rebase (DEC-F034-01, after DEC-F028-01). **Observed:** 2.10.0 today.
- **Test-data choices (DEC-F034-10):**
  - `briefing` is marked "internal only";
  - `fax` (Fax) is the retired interaction type (DEC-F034-COORD-10, 12 Dec 2026, in place of `informal`, which stays active so earlier features are untouched);
  - `cooling` is the retired status-rating value, carried by two new assessments;
  - the existing retired role "Former Liaison" and stakeholder group "Former Precinct Forum" are reused (**Observed** in `seeds/sys-006.json`).

## R-19 Speed check (FR-030, SC-008)

- **Decision:**
  - **Inside the feature:** quick speed checks only, a few loads of each admin page and the access-report page against the 3-second budget.
  - **Deferred:** the repeated-load 95% run moves to the single end-to-end pass before F-036.
  - **Waiver status:** WVR-PERF-01 is an owner decision of 7 Dec 2026, record pending (**Observed**: no file under `governance/decisions/` names it). So P12 is a **Condition**, not a pass, and SC-008 is not claimed until the pass runs.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.1.0 | `7e559bb036a3` |
| `specs/005-record-store-connector-and/data-model.md` | merged F-005 | `867e12f0f8bb` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.3.0 | `fd3e1cae7ad0` |
| `specs/006-access-model/spec.md` | merged F-006 | `96fd3dc3aafd` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged F-006 | `a3ddef152635` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | 1.1.0 | `4869ac9db63e` |
| `connectors/record-store/port.ts` (observed only) | merged | `4b6aa100b2dc` |
| `connectors/record-store/record-store-connector.ts` (observed only) | merged | `5bdc91002042` |
| `mocks/record-store/record-rules.ts` (observed only) | merged | `4a6a04d57dfb` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| other code files cited inline by path and line | as in this checkout, 2026-12-08 | read only; not hashed |

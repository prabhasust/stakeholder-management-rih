# Change requests — F-006 Access model

**Ready for review.** Four change requests (F14, `governance/templates/F14-change-request.md` v2.1.0). CR-F006-03 was decided at the pr gate (pr feedback 1 item 7; its condition 2 read in pr feedback 2, decision 8). CR-F006-04 moves the restore, the scope change and the impact preview to F-049 and was accepted at the pr gate (pr feedback 2 item 5). CR-F006-01 and CR-F006-02 go with it to F-049, each with the agent's proposal as the starting decision (pr feedback 2, decisions 6 and 7). Labels: **Source** (with id), **Decision**, **Proposal**, **Observed**, **Inferred**.

---

# Change request CR-F006-01 — the AM-16 restore has no source for "the last saved valid version" (T119)

- **Raised by** (person or agent session) and date: implementer agent session (pr gate, pr feedback 1), 2026-12-04. First found in build round 4 ("AM-16 restore: source gap", `implementation-notes.md`).
- **What changes** (IDs, files): FR-031, AM-16, `changeAccessSetting` (`contracts/access-bff.openapi.yaml`), research R-05; depending on the option, F-005's `ChangeHistoryEntry` (`specs/005-record-store-connector-and/contracts/record-store-port.md`) or a new hub table and ADR. Code: `services/bff/src/api/access-settings-routes.ts` (the route passes no last valid versions to `decideSettingsChange`), `tests/security/access-fail-closed-and-repair.test.ts` (T-FC-03 restore case, today an `it.todo` plus a test of the current refusal).
- **Why**: the three approved texts promise a restore that nothing can supply.
  - **Source** FR-031 (`spec.md`): "The one exception to this requirement is a repair under FR-028 while the settings cannot be read, and then only two changes are allowed: restoring the last saved valid version of the settings, or mapping the repair administrator group to the hub administrator role."
  - **Source** `changeAccessSetting` (`contracts/access-bff.openapi.yaml`, description): "only two changes are accepted, restoring the last saved valid version of the … settings … or mapping the repair administrator group".
  - **Source** research R-05: "The durable backstop, which survives a restart: when the compliance reviewer asks for 'who saw what' over a period, the BFF also reads the change history of the `srih_setting` rows for that period (F-005 `readChangeHistory`, metadata only)".
  - **Observed**: F-005's change history entry is `{action, by, at}` (`ChangeHistoryEntry` in `connectors/record-store/mapping.ts`). It holds no old or new value, so the BFF cannot find the last valid version. Today every restore is refused 403 and logged (fail closed, the right answer until this is decided).
- **Options** (no option is built; **Proposal** for the decider):
  - (a) F-005's change history carries the old and new values of a `srih_setting` row. This changes F-005's approved contract and the records mock's history (F-005 owner, architect).
  - (b) The BFF keeps the last valid settings it read in a hub table (append-only, service identity). This is a new store, so it needs an ADR and a G3 change request.
  - (c) The restore takes a version id from the platform's own audit. This is sandbox and live only; simulated mode would keep refusing.
  - The agent's **Proposal**: (b), since it keeps F-005 unchanged and works in all three modes. A person decides.
- **Impact**: scope (FR-031 restore), design (one of the three stores), tasks (T066 restore case, T076), tests (T-FC-03 restore), cost (option b adds one small table), schedule (one task once decided), risk (until decided, a repair can only map the repair group; that is enough to recover, since the administrator can then re-enter the settings).
- **Gates to re-approve**: G3 (plan and contracts) and every gate after it, for F-006; G3 of F-005 if option (a).
- **Decision** (approver, date): **carried to F-049** with option (b) as the starting decision: a hub table, with an ADR (product owner, pr feedback 2 decision 6, 2026-12-04; CR-F006-04). Until F-049 builds it, a restore is refused 403 with a refusal entry (pr feedback 2 item 6; T-FC-03).

---

# Change request CR-F006-02 — RS-14 names two different rules (T121)

- **Raised by** (person or agent session) and date: implementer agent session (pr gate, pr feedback 1), 2026-12-04. First found in build round 4, item 1.
- **What changes** (IDs, files): the records mock's rule id RS-14.
  - **Source** F-008 (merged; `mocks/record-store/description.ts:42`, `mocks/record-store/table-privileges.ts:1`): "RS-14 … On F-008's four security tables a change is refused with 403 unless the privilege allows it".
  - **Source** F-006 (`contracts/record-store-access.openapi.yaml:12, 99-103`): "New rules: RS-14 (bound action)", "Change a no-parent record's scope or sensitivity with its children and links, in one transaction (RS-14)", and the error codes `SRIH:RS-14:srih_scope` and `SRIH:RS-14:srih_sensitivity`.
- **Why**: one rule id must name one rule, so a reviewer reading a refusal code or the mock's `describe()` list knows which rule refused.
- **Options** (**Proposal**): (a) F-006's bound action, held moves and count-only read move to the next free ids after F-008's (for example RS-18 to RS-20 in place of RS-14, RS-16, RS-17), and F-006's overlay contract and error codes change; (b) F-008's table privileges move to a new id. The agent proposes (a): F-008's id is merged and released in its tests, F-006's is not yet built into the mock.
- **Nothing is renamed** before the decision (T121). Until then, the bound action built in this round uses the overlay contract's names as approved.
- **Impact**: contracts (F-006 overlay, or F-008 mock description and SPEC.md), tests (`tests/unit/records-mock-description.test.ts` lists each id once after the decision), no cost or schedule effect beyond one change.
- **Gates to re-approve**: G3 of whichever feature's contract changes, and the gates after it.
- **Decision** (approver, date): **carried to F-049** with option (a) as the starting decision: F-006's rules take the next free ids (product owner as architect under WVR-001, pr feedback 2 decision 7, 2026-12-04; CR-F006-04, with T121). Nothing is renamed in F-006.

---

# Change request CR-F006-03 — F-006's edits to F-005 and F-048 contracts (T122)

The full text, with each change before and after, is in `implementation-notes.md`, section "CR-F006-03". In short: `specs/005-record-store-connector-and/contracts/records-seed.schema.json` (`permittedViewers` and `responsiblePersonId` take the hub user id; `srih_documents` added), `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (`seededUserId` is the hub user id; kind `hub-document`) and `plants.schema.json` (a CON-08 plant names hub user ids), and the connector default contract (`RecordStoreConnector` defaults to `loadAccessContracts()`).

- **Decision** (approver, date): **accepted** by the F-005 and F-048 owner under WVR-001, pr feedback 1 item 7, 2026-12-04, on two conditions: every seed is regenerated through the generator (no hand edits), and every F-005 and F-048 test passes unchanged. Whether both conditions hold is recorded in `implementation-notes.md`, "CR-F006-03".
- **Reading of condition 2** (**Decision**, F-005 and F-048 owner under WVR-001, pr feedback 2 decision 8, 2026-12-04): "every F-005 and F-048 test passes unchanged" means unchanged **since the tasks gate**. The F-005 test edits that T031 (d) planned at the tasks gate meet it.

---

# Change request CR-F006-04 — the restore, the scope change and the impact preview move to F-049

- **Raised by** (person or agent session) and date: implementer agent session at the pr gate, on the product owner's instruction (pr feedback 2 item 5), 2026-12-04.
- **What changes** (IDs, files):
  - Nine tasks leave F-006 for the new feature **F-049 "Access settings restore, scope change and impact"**: T066, T067, T068, T074, T075, T076, T093, T098 and T121. In `tasks.md` each is `[-]` with "(moved to F-049, CR-F006-04)".
  - Requirements carried, wholly or in part: FR-012 (the impact preview), FR-013 and FR-014 (the scope change), FR-026 (the mock's RS-14, RS-16 and RS-17 and its description), FR-031 (the restore), FR-032 (the impact totals). Rule AM-16 (the restore part) and SIM-MCK-17 (the mock's description and version).
  - The scope-change parts of T085 (the `permission.change` of a scope change) and of T088 (the scope change's entry written inside the store's step) go with them. They are listed under "F-049" in `implementation-notes.md`.
  - The decisions carried with the proposal as the starting decision (pr feedback 2): 6 (restore source: a hub table with an ADR), 7 (F-006's mock rules take the next free ids), 9 (derive `moveStatus` in the BFF), 10 (`impactTotals` in the answer key, by a G3 change request), 11 (change F-005's two description tests with T121), 16 (an unseen old level is 404, as the contract says), 17 (an ADR and a G3 change request before any sandbox run of the bound action), 18 (the answer key's EV-008, EV-011 and export events), 19 (add the two store columns to the overlay's `AccessLogEntryRow`), 21 (the records mock re-reads its settings per run reset), 22 (the background adapter's shared code moves to `packages/`).
- **Why**: each of these needed a design decision that the tasks gate did not make (CR-F006-01, CR-F006-02, the `moveStatus` and impact-totals contract gaps). The product owner decided to close F-006 at this gate without them.
- **Until F-049 is built** (pr feedback 2 item 6), every route for the moved work refuses safely, never with a partial change:
  - `POST /api/v1/records/{table}/{id}/scope-change` checks its input limits (400), then answers 403 `not_allowed` to every caller, with one `refused` entry (action `scope-change`, receipt `action`) and one `access.denied`, before any store call. Test: `tests/integration/access-scope-change.test.ts`, "until F-049 the scope change route refuses every caller".
  - `PUT /api/v1/access/settings/{key}` in repair mode refuses a restore 403 with one `refused` entry and one `access.denied`, the row unchanged. The mapping repair (FR-028) stays in F-006. Test: T-FC-03 in `tests/security/access-fail-closed-and-repair.test.ts`.
  - `POST /api/v1/access/settings/impact` stays as built (four totals; administrator only). Only its answer-key comparison (T067, decision 10) moves.
  - The contract's 501 is not used: neither operation lists it, so the refusal is the contract's 403.
- **Impact**: scope (F-006 ships without the scope change and the restore; the hub can still be repaired by mapping the repair group), tasks (nine move), tests (the scope change's success suites are kept as `describe.skip` for F-049 to start from), no cost change, schedule (F-049 is a new roadmap item), risk (a team that must change a record's scope cannot until F-049; nothing is changed part-way).
- **Gates to re-approve**: the roadmap (F-049 added, at the next replanning) and F-049's own gates. F-006's G4 is re-approved at this pr gate for the nine `[-]` boxes.
- **Decision** (approver, date): **accepted** by the product owner at the pr gate, pr feedback 2 item 5, 2026-12-04.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `governance/templates/F14-change-request.md` | 2.1.0 | not hashed (template) |
| `specs/006-access-model/spec.md` | working tree | see G5 pack |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | working tree | see G5 pack |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | working tree | see G5 pack |
| `specs/006-access-model/research.md` | working tree | see G5 pack |
| `specs/006-access-model/review/pr-feedback-1.md` | pr feedback 1 | see G5 pack |
| `specs/006-access-model/review/pr-feedback-2.md` | pr feedback 2 | see G5 pack |

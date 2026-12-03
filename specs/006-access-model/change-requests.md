# Change requests — F-006 Access model

**Needs input.** Three change requests (F14, `governance/templates/F14-change-request.md` v2.1.0). CR-F006-03 was decided at the pr gate (pr feedback 1 item 7); CR-F006-01 and CR-F006-02 wait for a person. Labels: **Source** (with id), **Decision**, **Proposal**, **Observed**, **Inferred**.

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
- **Decision** (approver, date): _awaiting a decision_ (product owner and architect).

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
- **Decision** (approver, date): _awaiting a decision_ (architect).

---

# Change request CR-F006-03 — F-006's edits to F-005 and F-048 contracts (T122)

The full text, with each change before and after, is in `implementation-notes.md`, section "CR-F006-03". In short: `specs/005-record-store-connector-and/contracts/records-seed.schema.json` (`permittedViewers` and `responsiblePersonId` take the hub user id; `srih_documents` added), `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (`seededUserId` is the hub user id; kind `hub-document`) and `plants.schema.json` (a CON-08 plant names hub user ids), and the connector default contract (`RecordStoreConnector` defaults to `loadAccessContracts()`).

- **Decision** (approver, date): **accepted** by the F-005 and F-048 owner under WVR-001, pr feedback 1 item 7, 2026-12-04, on two conditions: every seed is regenerated through the generator (no hand edits), and every F-005 and F-048 test passes unchanged. Whether both conditions hold is recorded in `implementation-notes.md`, "CR-F006-03".

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `governance/templates/F14-change-request.md` | 2.1.0 | not hashed (template) |
| `specs/006-access-model/spec.md` | working tree | see G5 pack |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | working tree | see G5 pack |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | working tree | see G5 pack |
| `specs/006-access-model/research.md` | working tree | see G5 pack |
| `specs/006-access-model/review/pr-feedback-1.md` | pr feedback 1 | see G5 pack |

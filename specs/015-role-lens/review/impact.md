# Impact of gate review changes — F-015

## G3 note W1 (added at the implement stage, T002)

| Affected | What follows | Who acts |
|---|---|---|
| **F-049** | The scope-change action now re-sets role suggestions by RS-21 (CR-F015-03 A), but no route calls the action until F-049. F-015 tests it at connector level only (TS-27). F-049's plan must add the route test that moves an interaction and a person and reads the suggestion rows | Coordinator, at F-049 specify and plan |

## Plan feedback 1

No task list exists yet, so none is invalidated. `spec.md` is unchanged, so G2 stays as it was. Each of the five
blocking findings and every "Worth fixing" point is addressed; there is no reviewer note of disagreement.

| Affected | What changed or follows | Who acts |
|---|---|---|
| `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `checklists/open-items.md` | Updated in this round | Done |
| ADR-F015-04, -05, -06; CR-F015-01 to -04; D04, D05, D07, D11, D14; `architecture.md` §16 | Updated to match | Done |
| G3 pack | Revision 2, new hashes | Done |
| `tasks.md` (not yet written) | One CR per task, TS-01 first, TS-27 with CR-F015-03 A | Tasks stage |
| Contracts of F-004, F-008, F-009, F-012, F-028 (and F-006, F-010, F-019) | Now touched: one marker line per read door (CR-F015-02 C) | Implement stage |
| F-006 scope-change action, mock and real store | Now changed (CR-F015-03 A) | Implement stage; security lead (DEC-F015-03) |
| Features that add a read door or a timeline entry kind (F-021 to F-026 and later) | A door needs an `x-srih-role-lens` marker; a kind needs `supportsLens` or it is left out while a role is chosen | Coordinator, at each specify |
| F-020 | A captured draft may hold more suggestions than are shown at once (cap, research R-12) | Coordinator, at F-020 specify |

## Review 3

No plan or task list exists yet, so none is invalidated.

| Affected | What changed or follows | Who acts |
|---|---|---|
| `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, G2 pack | Updated in this round | Done |
| G2 approval | Still waits until F-016 is merged into the base branch | Coordinator |
| F-015 plan | Decides OI-F015-07 (access to the suggestion log entry), with the D14 assessment. Reads both field modes, "people" and "roles" | Architect and security lead |
| F-020 | Its entries follow the "shown" rule: a suggestion for a person the draft already links is not shown | Coordinator, at F-020 specify |
| F-027 and any later report, export or AI source that reads the log | Bound by FR-014's access rule | Coordinator, at each specify |

## Review 2

No plan or task list exists yet, so none is invalidated.

| Affected | What changed or follows | Who acts |
|---|---|---|
| `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, G2 pack | Updated in this round | Done |
| G2 approval | Waits until F-016 is merged into the base branch | Coordinator |
| F-015 plan | Extends F-016's save (role source, suggestion outcome) and confirm check (FR-012, FR-014). Check the merged link schema, log entry and contracts; raise a change request for what they cannot carry. Guard the log entry so it never gives a person the user may not open | Architect |
| F-020 | Holds suggested people in the AI Suggestion log entry (OI-F015-06) | Coordinator, at F-020 specify |
| F-016 | If its form, save rule or sentences change before merge, re-read FR-011, FR-012 and FR-014 | Coordinator |

## Review 1

No plan, checklist of a later stage or task list exists yet for F-015, so none is invalidated.

| Affected | What changed or follows | Who acts |
|---|---|---|
| `checklists/requirements.md`, `governance/packs/015-role-lens/G2-pack.md` | Updated in this round | Done |
| `features.yml` | F-015 now needs F-016 as well as F-014 (OI-F015-01) | Product owner |
| F-015 plan | Starts only after F-016 merges. Re-read F-016's FR-012, FR-015, FR-019, FR-021 and CR-F016-07 as merged. Decide OI-F015-04 and OI-F015-05 | Coordinator, then architect |
| F-016 implementation notes | The open item "a draft link with no role that the owner can no longer read would not stop a confirm" is closed by F-015 FR-012, once built | Coordinator |
| F-051 `design/design-system.md` §10 | Says role filter pills on Home arrive with F-015; they do not (OI-F015-02) | Human-edited or F-051's owner |
| F-023 | Its committed spec (FR-031) registers an "Open risks" Home card. If it keeps it, OI-F015-02 applies to it. Its risk register also needs the lens beside its own role filter (F-015 FR-005, FR-022) | Coordinator |

## Tasks feedback 1

`spec.md` and `plan.md` are unchanged. Only `tasks.md`, `analysis.md` and the G4 pack changed.

| Affected | What changed or follows | Who acts |
|---|---|---|
| `tasks.md` | P10 answer-key rule; T009 names its counted sets; T010 adds key cases and `tests/helpers/role-lens-key.ts`; T014, T022, T029, T031, T032, T036 name their key cases; minor fixes I2 to I5, G1 to G3 | Done |
| `analysis.md`, G4 pack | Critical count 0; revision 2 | Done |
| T002 | May add an optional `inMemory` marker to `role-lens-answer-key.schema.json` (a feature file) for the in-memory volume cases | Implementer |
| FR-020 reading (157 limit) | Followed as the pack reconcile set (research R-14); the whole-seed reading cannot hold | Product owner, only if they meant the whole seed |
| Plan Constitution Check (1.5.0) | Not re-done; re-approve at G5 | Architect |

## PR feedback 1 (round 3)

| Affected | What changed or follows | Who acts |
|---|---|---|
| `data-model.md` §5 (people, "9 eligible people") | Out of date: 3 Network people are free of earlier keys at pack 2.20.0, so `role-lens-plan.json` uses `NS0` and `NR0` where it used `NG1`, with up to three roles of one person on a draft. Pack 2.13.0 in §5 is 2.20.0 | Architect, at G5 |
| `contracts/role-lens-answer-key.schema.json` | Optional `step`, `removal`, `more`, `rollUpComplete`, `name` added | Re-approve at G5 |
| F-006 and F-009 contract files | Pack-version constant 2.20.0 | Coordinator |
| `tests/support/interaction-pack.ts` (F-016's helper) | `linkRows()` leaves out F-015's links on records that already existed | F-016's owner, informed |
| Governance review records | GEN-026 and GEN-009-R16 (stop note in `governance/stops/`) | Product owner |

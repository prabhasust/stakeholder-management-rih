# Connector impact (D11): Role lens (F-015)

**Backends**: SYS-006 Dataverse through **CON-08** only. No new connector, no new backend, no Graph scope, no service
identity, no direct call from the browser. Mock: the records mock (exists). Sandbox: the UST tenant, run by a person.
Live: not in this build (decision 2).

## Operations used or changed

| CON-08 operation | New / changed / reused | Used by | Runs as | Mock | Five fault tests | Data class filter | Request id |
|---|---|---|---|---|---|---|---|
| `listRecords` (link, role, records), `listIn`, `readRecord` | reused | lens doors, suggestions read | signed-in user | yes | TS-17 | TS-17 | TS-17 |
| `listRecords("ai-suggestion", …)` | reused operation, new use (role suggestions of one draft) | `listRoleSuggestions`, save, confirm | signed-in user | yes (RS-21 new) | TS-17 | TS-17 (`suggestedPerson`, `suggestedValue`) | TS-17 |
| `applyChangeSet` with `ai-suggestion` updates | changed (CR-F015-03 C) | `updateInteraction` | signed-in user | yes | TS-17 | TS-17 | TS-17 |
| `hasHiddenLinks` → `{hidden, hiddenWithoutRole}` | changed (CR-F015-03 B) | `confirmInteraction` | signed-in user | yes | TS-17 | n/a (booleans) | TS-17 |
| `ai-suggestion.suggestedPerson` column map | new column (CR-F015-03 A) | all suggestion reads | signed-in user | yes | TS-17 | TS-17 | — |
| AI field modes and switch reads | reused (CR-F015-05 export) | suggestions read, save, confirm | signed-in user | yes | TS-17 | n/a | TS-17 |
| `changeScopeAndSensitivity` | changed behaviour, same request and reply (CR-F015-03 A) | F-006's scope-change route | signed-in user | yes | TS-17 | n/a (no new field sent) | TS-17 |

Every changed operation gives the same contract-test result in simulated and sandbox mode (FR-017): the contract tests
are written once and run in both modes; the sandbox run is a person's (`sandbox-handoff` note at implement).

## Certification items affected

- **Parity**: RS-21 and the second hidden-links answer exist in the mock; the real rules are reviewed by the security
  lead first (DEC-F015-02, DEC-F015-03), then a person runs the contract tests in sandbox. Until then the connector does
  not call `hasHiddenLinks` outside simulated mode (ADR-F016-09 condition), and confirm there answers 503.
- **Mode guard**: no operation runs in live mode; the existing live refusal is unchanged.

## As built (T045, 11 Dec 2026, simulated mode, **Observed**)

- Every operation in the table above is built and in use; no operation was added. The five fault modes for the store operations
  (TS-17, store part) pass in `tests/system/role-lens-faults.test.ts`, with the data class filter and the one request identifier. The five
  modes for every new and changed door pass in `tests/system/role-lens-door-faults.test.ts`.
- **Evidence the table did not promise**: the access log carries each request's reads and the one `edit` of a save with the acting
  user; no log line names a person (T040).
- **Corrected store-call budgets** (T038): see `nfr-verification-plan.md`; the first figures counted neither the user's settings read nor the
  draft-owner read the reader makes for each link it returns.
- **Parity** is still a person's step: `evidence/sandbox-handoff.md` lists what to run and what stays unproven.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |

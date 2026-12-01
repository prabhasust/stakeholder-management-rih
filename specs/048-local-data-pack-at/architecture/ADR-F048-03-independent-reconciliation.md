# ADR-F048-03 — The reconciliation table is independent of the generation plan

- **Status:** proposed (G3)
- **Requirements driving it:** FR-005, FR-006, SC-002; SYN-CHK-08
- **Context:** F-003 shipped a generator whose tests passed on 18 items when the specification asks for far more (F-003 PR feedback 3). A check that reads the same numbers the generator used cannot catch a generator fault.
- **Options considered:**
  1. The generator reads `config/local-generation-plan.json`; the reconciliation reads only `reconciliation/local-required-values.json`, owned by the test lead.
  2. One file read by both.
- **Decision:** Option 1. A static test proves `reconcile-local-pack.ts` opens no file but the table, the pack folder and the seed folder.
- **Consequences:** a change to the specification changes the table, and the generation plan is then adjusted until reconciliation passes. Two files carry related numbers, but only the table is authoritative.
- **Reversal:** revert the merge.
- **Sources:** spec FR-005 `f53cef76efd6`; F-003 `checklists/spec-changes.md` `d81907d7edf9`.

# ADR-004 — Seeds are selected per target; the pack version rises to 1.1.0 and every seed is re-derived

- **Status:** proposed (the architect accepts at G3). Changes F-003's seed derivation and reconciliation (a schema-and-data change; covered by the G3 change request).
- **Requirements driving it:** FR-036, FR-037, FR-041; SYN-SEED-01, SYN-SEED-04, SYN-SEED-05; SYN §8.4; Story 3 scenarios 5 and 15; SC-011
- **Context:** **Observed**: F-003 gives every target seed every pack item, and its reconcilers require `seed.records.length === pack.items.length`. SYN §8.4 seeds each mock from its own content; the records seed must hold the nine hub-record kinds and reference rows, and the mail or document mocks must not. Adding items changes the pack, so under SYN-SEED-04 every existing seed must carry the new version.
- **Options considered:**
  - **A. Per-target selection** in `deriveMockSeed`: SYS-006 gets hub-record kinds, reference rows and its 2 fault fixtures; every other target gets exactly the F-003 item kinds it has now. Reconcilers compare with the target's selection. Pack version 1.1.0. Pros: one pack for mocks and sandbox (SIM-DAT-10); no other mock changes content. Cons: touches F-003 code.
  - **B. A second, records-only pack.** Cons: two packs break SIM-DAT-10 and the answer key.
  - **C. Leave other seeds on 1.0.0.** Cons: the mocks would refuse them (SYN-SEED-04).
- **Decision:** A. The version rule: adding items is a minor version (**Proposal**).
- **Consequences:** data — synthetic only; the answer key's `seededBackends` becomes accurate per item; F-048 builds on the selection when it brings the pack to Local size (coordination noted in plan.md).
- **Reversal:** revert the merge; pack 1.0.0 and its 24 seeds return with it.
- **Sources:** SYN v1.3 (`dcb73641ab2f`); F-003 plan (`6b43422e2c4f`); F-003 mock-seed schema (`db5734ae0c5a`).

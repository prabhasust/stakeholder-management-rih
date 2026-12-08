# ADR-SDDC-12 — Repository settings live in `sdd-cloud.yaml` at the repository root

- **Status:** Proposed, 8 Dec 2026. Not yet accepted; the product owner signs it (spec Q9).
- **Plan decision:** D12
- **Requirements driving it:** FR-53, FR-55; SC-09; NFR-13
- **Context:** Another repository that uses the same SDD driver should be able to use the module by copying it and writing its own settings (SC-09).
- **Options considered:**
  - **A. One `sdd-cloud.yaml` at the repository root (base branch, driver paths, stage classes, excluded paths, owner-record destinations, nightly command, coordination mode).** Pros: the module folder is identical in every repository and is updated by copying it. Cons: one more file at the root.
  - **B. Settings inside `tools/sdd-cloud/`.** Cons: every copy of the module differs, so updates must be merged by hand.
- **Decision:** A.
- **Consequences:** Slot limits and stage classes change without `terraform apply`; they travel to the dispatcher in its overrides. For the same reason, these decision records live in the module folder, not in the product's `docs/adr/`.
- **Reversal:** Move the file; `config.py` reads one path.
- **Sources:** spec FR-53, SC-09; plan section 3.

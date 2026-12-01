# ADR-F048-02 — Seeds hold only the items routed to each mock

- **Status:** accepted by the architect and test lead (the product owner under WVR-001), DEC-03, 2026-12-01; takes effect when G3 is approved
- **Requirements driving it:** FR-002 (SYN-CHK-17; access plants in each Microsoft mock; 2 fault fixtures for each mock), FR-007 (SYN-CHK-15), SYN-SEED-05, SYN-EXT-03
- **Context:** F-003's `deriveMockSeed` copies every pack item into all 24 seeds (**Observed**). A restricted interaction therefore lands in the SaaS (CON-23), warehouse (CON-24) and reporting (CON-26) seeds, which SYN-EXT-03 forbids except for filter plants. Per-mock plants cannot be told apart either.
- **Options considered:**
  1. Each item carries `seedTargets`, set by rules R1 to R9 (`data-model.md` §3). A seed holds exactly its routed items plus its 2 listed fault fixtures.
  2. Keep every item in every seed, and strip restricted and opinion content from wider-backend copies.
  3. Keep every item in every seed, and leave SYN-CHK-17 to a later feature.
- **Decision:** Option 1. `reconcileSeedWithPack` and `reconcileCatalogueSeeds` compare a seed with the items routed to it, not with all items, and set aside records whose `mockSeedForm.faultFixtureId` is in `plants.json`.
- **Consequences:** seed sizes differ by mock. Microsoft mocks with no Local content kind hold only their access plants and fixtures, plus the existing question set for CON-11. F-003 tests that expect every seed to hold every item are changed to the routed rule, and each change is listed in `implementation-notes.md`. This makes the tests stricter, not weaker. A consumer runs failure scenarios with fault fixtures; it skips them otherwise by reading `faultFixtureId`.
- **Reversal:** revert the merge; F-003's copy-all derivation returns.
- **Sources:** `data/synthetic/derive-seeds.ts` `3bf3122ee717`; SDS v1.3 §8.3, §8.4, §9.6 `dcb73641ab2f`.

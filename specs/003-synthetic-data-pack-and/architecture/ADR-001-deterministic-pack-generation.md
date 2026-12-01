# ADR-001 — Deterministic Pack Generation

- **Status:** proposed
- **Requirements driving it:** FR-003, NFR-001, SYN-PRN-07, SIM-DAT-04
- **Context:** Packs must rebuild identically and produce traceable facts and results.
- **Options considered:**
  1. Fixed configuration and fixed seed with canonical serialization.
  2. Hand-maintained seed files.
  3. Runtime random generation.
- **Decision:** Use a fixed-seed build-time generator with canonical JSON or YAML serialization.
- **Consequences:** Rebuilds are reproducible; implementation needs stable dependencies and checksums. No runtime cloud service or AI is required.
- **Reversal:** Reversion removes the generator and generated artifacts; F-002 loader remains usable for separately approved seeds.
- **Sources:** F-003 spec; Synthetic Data Specification v1.3 `dcb73641ab2f`

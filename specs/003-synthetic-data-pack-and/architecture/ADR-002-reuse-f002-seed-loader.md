# ADR-002 — Reuse the F-002 Seed Loader

- **Status:** proposed
- **Requirements driving it:** FR-007 to FR-008, SYN-SEED-01 to SYN-SEED-05
- **Context:** F-002 already owns isolated mock-run loading and reset behavior.
- **Options considered:**
  1. F-003 emits contract-conforming files for F-002 to load.
  2. F-003 adds a second loader.
- **Decision:** Reuse F-002 only. F-003 owns generation and reconciliation, not loading.
- **Consequences:** Shared conventions stay in F-002; seed contract mismatches fail before mock ready state.
- **Reversal:** Remove F-003 seed exports; no F-002 behavior is copied or modified.
- **Sources:** F-003 brief; F-002 plan `03b84aa6cf4f`; F-002 data model `9a238cc8e872`

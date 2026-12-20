# ADR-F039-04 — The three connectors read their catalogue entry on every call and refuse in every mode while it approves nothing

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-012, FR-013, FR-025, FR-034; SC-001, SC-006; NFR-INT-08, NFR-ARC-02; SIM-MCK-11; IT-48, IT-49; constitution P7, P9; DEC-F039-F042-FAIL-CLOSED (2026-12-18); G2 notes (widen the fallback)
- **Context:**
  - SYS-015 and SYS-019 hold `data_classes: []` and the placeholder `<must be Australia>`.
  - SYS-024 holds `data_classes: []` and "Australia geography".
  - OI-01 is open. The product owner decided to build fail-closed, and to switch to data flow when OI-01 is recorded.
  - Two merged patterns exist: CON-22's constant compared with the catalogue by a test, and CON-23's read of the catalogue at run time.
  - CON-22 and CON-23 both treat simulated mode as Australia. FR-013 and the G2 impact note need refusal in **every** mode while the location is a placeholder.
- **Options considered:**
  1. **Read the catalogue entry on every data-carrying call, through one shared reader (`connectors/shared/catalogue-entry.ts`), with the location taken from the catalogue in every mode. A test-only catalogue view exists only for tests.**
     - Pros: recording OI-01 switches all three connectors with no code change; one reader for CON-21, CON-19, CON-20 and CON-23.
     - Cons: a governance file is read at run time, as CON-23 already does; a hosted build must ship it (as for CON-23).
  2. **Constants, as CON-22.**
     - Cons: OI-01 then needs a code change as well; two places to keep equal.
  3. **Simulated mode treated as Australia, as CON-22 and CON-23.**
     - Cons: contradicts FR-013 and the G2 impact note; the mock would receive calls while OI-01 is open.
- **Decision:** option 1.
  - `readCatalogueEntry(systemId)` and `recordedLocationIsAustralia(residency)` (data-model §2).
  - CON-23's `catalogueDataClasses` and `catalogueResidency` become wrappers over the shared reader with unchanged behaviour (CR-F039-01).
  - The test-only view is accepted only in simulated mode with `NODE_ENV=test`, and is never read from settings or the environment (DEC-F039-03).
  - **Switch-over tests** (named for the coordinator):
    - CON-19: T-IT69.
    - CON-20: T-IT116.
    - CON-21: T-IT117.

    Each takes its expected result from the answer key's `asCatalogued` block, so it asserts the refusal today. After a person records OI-01 and the pack is rebuilt, the same test asserts data flow. T-CAT-02 fails if the answer key's `catalogueVersion` differs from the catalogue's, so a stale key cannot pass.
- **Consequences:**
  - **Security**: fail closed in every mode; a placeholder is never read as Australia.
  - **Data**: nothing leaves and nothing comes back to a user while OI-01 is open.
  - **Run**: one small file read per call, which is acceptable at these volumes.
  - **Risk**: if OI-01 closes with no class for a system, the G2 fallback sends the spec back to G2 for that connector.
- **Reversal:** revert the merge. CON-23 keeps working through its wrappers, or through its old functions after the revert.
- **Sources:** `connectors/saas-product/settings.ts`, `index.ts` (Observed); `connectors/azure-integration/settings.ts` (Observed); `governance/semantics/integration-catalogue.yaml` 2.7.0 (`14193be7f1d5`); `governance/decisions/DECISIONS.md` (`84ff71e04529`); `review/coordinator-g10-decision.md` (`4ba4830bc269`).

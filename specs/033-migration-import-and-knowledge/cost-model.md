# Cost model (D13) — F-033

**Ready for review.** Drafted by the planning agent; owner **the product owner**; the FinOps standard's classes. No
price is invented; amounts are counts of units with their reason.

## 1. Build cost

| Item | Class | Amount | Reason |
|---|---|---|---|
| Engineering (pair) | build — capitalisable candidate (decided by finance, not the agent) | ≤ 40 tasks | tasks-stage estimate; F-017 precedent |
| New packages | build | 0 | ADR-F033-04: CSV reader and blank workbook with Node built-ins |
| New licences | build | 0 | Microsoft 365 (OneNote, Excel, OneDrive) already licensed to staff (catalogue SYS-005, SYS-022) |

## 2. Run cost (per year, three years)

| Item | Class | Year 1 | Year 2 | Year 3 | Reason |
|---|---|---|---|---|---|
| Azure resources added | run | 0 | 0 | 0 | no new service, queue, store or job; routes in the existing BFF |
| Dataverse storage | run | +1 batch table, +1 row table, +1 session table, +1 proposal table | same | same | rows: migration one-off (≤ pilot counts 40 organisations, 55 people, 30 interactions); within existing capacity (F-036 confirms) |
| Graph calls | run | 0 | 0 | 0 | Graph is included in Microsoft 365; delegated calls only on user action |
| AI usage | run | 0 | per F-020 | per F-020 | no AI call in this build (DEC-F033-01); grows with F-020's usage cap |
| Premium connectors | run | 0 | 0 | 0 | none used |

## 3. Usage caps

Export ≤ 10,000 rows per call; per-user connector limiter; no background refresh. AI cap from F-020.

## 4. Licence reuse

OneNote, Excel and OneDrive under existing Microsoft 365 licences; Dataverse capacity under F-005's environment.

## 5. Rollback cost

Turn off the screens by environment setting (`MIGRATION_ENABLED`, `ONENOTE_IMPORT_ENABLED`,
`KNOWLEDGE_SESSIONS_ENABLED`, `EXPORTS_ENABLED` false) and revert the
feature commits; new tables remain empty or are removed by the CR-F033-01 reverse step. Class run; amount 0 Azure;
≤ 1 day of the tech lead (owner).

## 6. Proposed class and owner

Build: capitalisable candidate; run: operating, near zero. Owner: product owner. Finance decides treatment.

## Sources used

As `plan.md` "Sources used".

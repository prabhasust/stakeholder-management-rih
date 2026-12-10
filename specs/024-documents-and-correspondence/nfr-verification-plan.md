# NFR verification plan (D05) — F-024

**Ready for review.**

| NFR (spec) | Baseline IDs | Target | Method in this feature | Test | Carried |
|---|---|---|---|---|---|
| NFR-001 | NFR-PERF-02 | Documents tab and document page ≤ 3 s, 95% | Quick check (WVR-PERF-01; DEC-F024-11): Playwright, simulated mode, Local pack, one seeded user, a few loads of a Documents tab and a document page at the budget, with a planted 3.5 s delay case; **new script** `test:perf:documents` = `playwright test --config tests/performance/playwright.documents.config.ts` (copy of `playwright.commitments.config.ts` with `testMatch: "document-pages.perf.ts"`), writing `test-results/document-performance.json`. SC-009 and Story 2 sc. 10 keep their budget; the 95% measure over many loads is the end-to-end pass | TS-30 | 95% over many loads: end-to-end pass before F-036 (WVR-PERF-01); 200 users and 40,000 documents: F-036 (NFR-PERF-01, NFR-PERF-09, NFR 3.1) |
| NFR-001 (budget) | NFR-PERF-10; IA-11 | store calls per door within platform limits, 50% headroom | counted per door in TS-30. `listRecordDocuments` ≤ 20: settings 1 (three keys in one `whereIn`), access settings 1, the record 1, parent-documents ≤ 5 pages, record links ≤ 2, documents by `whereIn` ≤ 5 (500 / 100), held moves 1, topics expanded with the documents (0 extra), roles 1, headroom 3; with `role` ≤ 25 (person links ≤ 5 batches); an organisation adds `rollUpOf` (≤ 4) and person links over its people (≤ 3). `getDocument` ≤ 14: document 1, held move 1, settings 1, labels from the record (0), parent 1, record links 1, linked records ≤ 6 (one `whereIn` per kind), person links 1, people 1, roles 1, user names 1, headroom 1. `listDocumentHistory` ≤ 5. `openDocumentContent` ≤ 4 store calls + 1 CON-05 download + 1 log write. `uploadDocument` ≤ 9 store calls + 1 CON-05 store (with its one CON-12 label call). Local pack (≈ 80 documents): `listRecordDocuments` ≤ 8 | TS-30 | year-3 volumes: F-036 |
| NFR-002 | NFR-UX-01, 03, 04, 05, 06, 09; FS 9.7 | WCAG 2.1 AA; contrast; keyboard incl. file picker; no colour-only; responsive; Year 8 | axe on UI-01 to UI-07 at three widths; contrast in three themes; keyboard walk; message table reviewed | TS-28, TS-25, TS-26 | independent audit: F-036 |
| NFR-003 | NFR-SEC-D07, NFR-INT-09 to 11 | synthetic only; no tenant, no internet; mocks not proof | pack-only data; loopback-only run; sandbox suites listed for a person | TS-31, TS-33, TS-27, TS-34 | sandbox evidence: a person (OI-F024-03, -04) |
| — | NFR-RF-01 | ring fence on every new surface | `DOCUMENT_SURFACES`, probe, canary sweeps IT-30, IT-31 | TS-03, TS-04 | re-run every release: F-036 |
| — | NFR-DAT-01 | change history ≥ 7 years | history rows in the change set, never deleted (RS-26) | TS-23 | retention F-006, F-008 |
| — | NFR-DAT-03, NFR-DAT-05 | retention label on upload; no deletion | store step applies the mapped label; no delete door | TS-05, TS-22 | disposal and hold: F-008 D-Q5 feature |
| — | NFR-DAT-06 | validation | limits, lists, required fields named | TS-06, TS-12 | — |
| — | NFR-AVL-12, NFR-INT-03, NFR-UX-10 | no loss, plain messages | five fault modes per mock on upload; no queue (Q6) | TS-09, TS-26 | IT-122 queued branch: baseline change request (product owner) |
| — | NFR-SEC-A10, A11 | folder permissions; every call as the user | F-007 folders; user context on every CON-05 and CON-12 call | TS-05, TS-27 | real permissions: sandbox |
| — | NFR-INT-09 / SIM §11.2 | start < 5 min | no start-time work added | TS-02 | — |

## Sources used

As `plan.md` "Sources used".

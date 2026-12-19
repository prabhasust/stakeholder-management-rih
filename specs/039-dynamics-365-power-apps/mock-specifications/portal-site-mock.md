# Mock service specification (D15) — Portal site mock (Power Pages)

**Ready for review.** Proposal for G3, 2026-12-18. `mocks/power-pages/SPEC.md` will point here.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Portal site mock (`mocks/power-pages/`, part `portal-site-mock`, HTTPS `127.0.0.1:3465`) |
| Stands in for | `SYS-019` |
| Serves connector | `CON-21` |
| Wave | 3 |
| Version | 1.0.0 |
| Real interface it copies | Dataverse Web API v9.2, the table behind an existing Power Pages site [Confirm] |

## 2. Operations offered

| Operation | Real address and method | Notes |
|---|---|---|
| `listSubmissions` | `GET /api/data/v9.2/srih_consultationsubmissions` | `$filter=createdon ge …` only; ordered; paged (PRT-03) |
| `readSubmission` | `GET /api/data/v9.2/srih_consultationsubmissions({id})` | — |

Any other method gives 405 and any other entity set gives 404 (PRT-02). Contract: `contracts/power-pages-submissions.openapi.yaml`. Reuses the records mock's OData helpers.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| 30 submissions + 2 fault fixtures | `seeds/sys-019.json` (kind `portal-submission`) | the seed, `createdon` re-based to T |
| Request log | — | empty |

## 4. Access copy

| Rule copied | How |
|---|---|
| Only CON-21's application user may read | PRT-01: app token of client `srih-sim-portal-reader` only. A user token, another client's token, or no token gives 401 |
| The service sees the whole table | `seedViewers` = `SERVICE-CON-21` on every item (`permittedViewers` holds the pack item's two personas) |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 |
| Slow | 10 s delay |
| Throttled | 429, `Retry-After: 1` |
| Bad data | One page holds the malformed fixture (fails the contract) |
| Duplicate | One submission appears on two pages (PRT-04) |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| The site's real table and column names | Mapping | Site owner; T-SBX-02 |
| Table permissions, web roles and the portal's own `/_api` | Not used by CON-21 | — |
| Custom security role behaviour | Least privilege | T-SBX-02 |
| Attachments (notes, files) on submissions | Not read | — |
| Real throttling | Headroom | T-SBX-02 |

## 7. Safety checks

- [x] Synthetic data only · [x] Mock tokens only · [x] Under `mocks/`, never deployed · [x] One start command, offline · [x] "SIMULATED DATA" marker (planned; evidence at G5)

## 8. Tests

T-CTR-02, T-MCK-02, T-MCK-04, T-MCK-05, T-MCK-08; sandbox T-SBX-02 (a person).

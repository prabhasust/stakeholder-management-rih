# SaaS product mock

Stands in for the generic SaaS product of SYS-017 in simulated mode. Test code: never deployed, never imported by product code.

The specification is `specs/041-saas-product-connector/mock-specifications/saas-mock.md` (rules SM-01 to SM-09). The interface it serves is `specs/041-saas-product-connector/contracts/saas-product.openapi.yaml`.

| File | What it does |
|---|---|
| `server.ts` | The HTTPS interface and the test controls |
| `store.ts` | One run's records, offers and received calls, built from `sys-017.json` |
| `access-rules.ts` | What the service identity may read or offer |
| `received-fields.ts` | The record of what arrived |
| `faults.ts` | The five fault modes |
| `webhook-sender.ts` | Signed and faulty webhook deliveries, with its own HMAC code |
| `control-routes.ts` | The same controls over the shared mock control server |
| `description.ts` | Version, rules and what is left out |

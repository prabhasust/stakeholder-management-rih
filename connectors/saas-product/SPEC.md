# CON-23 SaaS product (generic)

The connector specification is `specs/041-saas-product-connector/connector-specifications/CON-23.md`.

| File | What it holds |
|---|---|
| `index.ts` | The factory: the only place the mode is read |
| `port.ts` | The four operations |
| `saas-product-connector.ts` | Sending and reading |
| `outbound-filter.ts` | What may leave the hub. Read this one first |
| `mapping.ts` | The product's field names |
| `saas-client.ts` | One HTTPS request |
| `resilience.ts` | The hub's rate limit, retries and the circuit breaker |
| `vendor-errors.ts` | What a reply status means |
| `settings.ts` | Settings and the catalogue's approved list |

Today the catalogue approves no data class for SYS-017, so every send is refused.

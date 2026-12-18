# Connector specification (D11) — CON-06 OneNote

**Ready for review (G3).** Copied to `connectors/onenote-notes/SPEC.md` as a pointer at implement. Tested against
`mocks/onenote-notes` in simulated mode; sandbox is run by a person against the UST simulation tenant. Labels as in
`research.md`.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | OneNote notes |
| Connector ID | `CON-06` |
| Target system | `SYS-005` OneNote (catalogue 2.7.0: `pattern: bff + connector`, `acts_as: signed-in user`, classes `general`, `sensitive`, `opinion`, residency `<confirm tenant location; must be Australia>`, release MVP, "One-off, not a live integration") |
| Wave | 1 |
| Mock service | `mocks/onenote-notes` (built in F-033 before the connector, CF-17) |
| Acts as | The signed-in user only, their own notebooks only. No application permission, no service identity (FR-035) |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-017, FR-020, FR-021, FR-035 to FR-043; Story 3, Story 8 |
| Live in release | MVP (catalogue); this build refuses live on every path |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01: hub access rules apply to the result — owned notebooks only and the capture item's
  scope; data `sensitive` and `opinion`).
- Port: `NotesPort` 1.0.0 (`contracts/notes-workbooks-ports.md`).
- Called by: `services/bff/src/onenote/notes-gateway.ts` (OneNote import door; capture open and confirm, CR-F033-03).
- Settings: `CON06_MODE`, `CON06_SIMULATED_URL`, `CON06_SANDBOX_URL`, `CON06_PROCESSING_LOCATION`,
  `CON06_REQUEST_LIMIT_PER_SECOND`, `CON06_SIMULATED_CA_PATH`, `CON06_PAGE_CEILING_BYTES`.

## 3. Operations

| Operation | Direction | Graph v1.0 (`onenote-graph.openapi.yaml` operationId) | Sync | Idempotent |
|---|---|---|---|---|
| List own notebooks | read | `listNotebooks` | sync | Yes |
| List sections | read | `listNotebooks` (owned check), `listSections` | sync | Yes |
| List pages | read | `listPages` | sync | Yes |
| Read a page | read | `getPage`, then `getPageContent` | sync | Yes |
| Health | — | TLS connect only | sync | Yes |
| List of operations | — | none | sync | Yes |

Not offered (MS-33): create, change, copy, move or delete of any notebook, section or page; any path naming another
user; change notifications (SIM-M365-03).

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The signed-in user (simulated: run-bound mock token for that seeded user, mapped by the gateway; sandbox: the user's delegated Graph token) | delegated | `Notes.Read` (own notebooks; read only) | **Missing** in `graph-permission-register.yaml` 2.7.0 (**Observed**). Entry proposed in `plan.md` "Permissions to register" (OI-01, security lead). Not named in code while not `approved`; not used outside simulated mode until approved with its consent record |

No credential of the connector's own. Simulated calls send `x-mock-token-kind: delegated`. **Gap carried (OI-F017-03)**:
no on-behalf-of exchange exists yet; a sandbox run needs it first.

## 5. Data

| Hub field | Class | Sent to target? | Reason |
|---|---|---|---|
| `notebookRef`, `sectionRef`, `pageRef`, request id | `general` | Yes (path, header) | to read the chosen item |
| Anything else | — | No body is sent | reads only |
| Returned: notebook and section names | `general` | — | |
| Returned: page title | `sensitive` | — | |
| Returned: page text | `opinion` at most | — | personal notes may hold views about people |

Classes the target may carry: `general`, `sensitive`, `opinion` (filter on any outgoing body; none is sent). The
connector cannot be built unless `CON06_PROCESSING_LOCATION` is `Australia` (FR-040; OI-03).

## 6. Limits and behaviour (**Proposal**, research R-13, R-14)

| Item | Value |
|---|---|
| Rate limit | per-user limiter at half a test-only limit; SYS-005 records none; headroom F-036 (CF-07) |
| Time limit per attempt / budget | 8,000 ms / 30,000 ms |
| Retries | 2; 500 ms doubling with jitter; never sooner than `Retry-After` |
| Circuit breaker | 5 in a row `unavailable` or `timeout` → open 30,000 ms |
| Input limits | refs 1 to 512 characters; cursor ≤ 512 |
| Page ceiling | 4,194,304 bytes (`CON06_PAGE_CEILING_BYTES`, lowered never raised); text ≤ 100,000 characters |
| Paging | `@odata.nextLink` followed at most 10 times per call |

## 7. Errors

| Vendor response | Shared category | What the hub does |
|---|---|---|
| 400; a reply failing the contract; HTML that does not parse | `bad_data` | that page reported not imported; next page |
| Content above the ceiling | `bad_data` (`too_large`) | as above; nothing returned |
| 401 | `unauthorised` | user signs in again |
| 403 | `forbidden` | report |
| 404; a notebook, section or page not owned | `not_found` | one answer for missing and not owned |
| 429 + `Retry-After` | `throttled` | wait, retry within budget |
| limiter full | `throttled` | refused before any request |
| 502, 503, 504, refused, breaker open | `unavailable` | back off; the import step stops, pages already done stay done |
| no reply in 8,000 ms | `timeout` | retry within budget; the caller can repeat the step |
| same page twice (duplicate mode) | — | returned once |

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `https://127.0.0.1:3449/v1.0` (notes mock) | synthetic | Yes |
| sandbox | `https://graph.microsoft.com/v1.0`, UST simulation tenant | synthetic | Run by a person after OI-01, OI-03, OI-F017-03 |
| live | client tenant | real | Refused on every path in this build |

## 9. Tests

`test-strategy.md`: TS-15, TS-26, TS-27, TS-32, TS-35, TS-36 (CON-06 rows), TS-34 (mock).

## 10. What the simulation cannot prove

That a delegated `Notes.Read` token reaches only notebooks the user can reach on real OneNote, and that `userRole`
marks ownership as the mock copies it (early warning only, CF-21, NFR-INT-11); real throttling; the [Confirm] facts
(R-12: `$expand=parentNotebook`, `userRole` values, content HTML shape and size); tenant residency; consent records.

## 11. Operations

Down or throttled: the import step stops with `unavailable`, `timeout` or `throttled`; pages already imported stay
imported; the user repeats the step. One payload-free diagnostic per call (target `CON-06`, operation, outcome,
duration, retries, request id sent as `client-request-id`).

## 12. Certification checklist

- [ ] (all items in D11 section 12; ticked by a person before live, at a client only)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `governance/semantics/integration-catalogue.yaml` (SYS-005) | 2.7.0 | `14193be7f1d5` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |

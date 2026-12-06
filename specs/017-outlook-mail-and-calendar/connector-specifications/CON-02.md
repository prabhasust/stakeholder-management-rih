# Connector specification (D11) — CON-02 Outlook mail

**Ready for review (G3).** Copied to `connectors/outlook-mail/SPEC.md` as a pointer at implement. Tested against `mocks/outlook-mail` in simulated mode; sandbox is run by a person against the UST simulation tenant. Labels as in `research.md`.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Outlook mail |
| Connector ID | `CON-02` |
| Target system | `SYS-002` Outlook mail (catalogue 2.7.0: `pattern: bff + connector`, `acts_as: signed-in user (delegated, own mailbox only)`, classes `general`, `general-personal`, `sensitive`, residency `<confirm tenant location; must be Australia>`) |
| Wave | 1 |
| Mock service | `mocks/outlook-mail` (built in F-017 before the connector, CF-17) |
| Acts as | The signed-in user only, own mailbox only, in their session. No application permission and no service identity (FR-001; Q2, Q4) |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-001 to FR-004, FR-011 to FR-024, NFR-001 to NFR-004 |
| Live in release | MVP (catalogue); this build refuses live on every path |
| Approvals for the target | Graph `adopt`; permission per §4 (OI-01) |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01: data `sensitive`; hub access rules on the result; the target throttles).
- Port: `MailPort` 1.0.0 (`contracts/outlook-ports.md`).
- Called by: `services/bff/src/outlook/mail-gateway.ts` (F-017, no route); later F-018 (save an email) and F-020 (AI capture).
- Settings: `CON02_MODE`, `CON02_SIMULATED_URL`, `CON02_SANDBOX_URL`, `CON02_PROCESSING_LOCATION`, `CON02_REQUEST_LIMIT_PER_SECOND`, `CON02_SIMULATED_CA_PATH`, `CON02_ATTACHMENT_CEILING_BYTES` (data-model §4).

## 3. Operations

| Operation | Direction | Graph v1.0 call (`operationId`) | Sync or async | Idempotent? |
|---|---|---|---|---|
| Read a saved message | read | `getMessage` | sync | Yes (same `stableIdentity` each time) |
| Read an attachment | read | `getMessage` with `$expand=attachments($select=id,name,contentType,size,isInline)`, then `getAttachment` (file attachments within the ceiling only) | sync | Yes |
| Health | — | TLS connect to the address (no token, no mailbox read); `available` only when it succeeds and the breaker is closed | sync | Yes |
| List of operations | — | none | sync | Yes |

**Read an attachment, request sequence** (the connector is stateless, so it learns the kind and size from Outlook first; `contracts/outlook-ports.md`):

1. Common refusals (mode, location, identity, input limits, limiter, breaker), before any request.
2. `getMessage` with the `$expand` above. 404, or the `attachmentRef` is not in the list → `not_found`.
3. Kind `attached_item` (`itemAttachment`) or `link` (`referenceAttachment`) → `forbidden`, `ruleId: "not_read"`. **No `getAttachment` request.**
4. Listed `size` above `CON02_ATTACHMENT_CEILING_BYTES` → `bad_data`, `ruleId: "attachment_too_large"`. **No `getAttachment` request**; nothing returned (DEC-F017-19).
5. `getAttachment`. A reply that is not a `fileAttachment`, fails the contract, or whose decoded content is above the ceiling → `bad_data`; nothing passed on.

Not offered (Q1, Q4): list, search, send, reply, forward, change, move, mark, delete, mail change notifications, any operation naming a mailbox.

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The signed-in user (simulated: run-bound mock token for that seeded user, mapped by the gateway, DEC-F017-16; sandbox: the user's delegated Graph token) | delegated | The register's delegated mail read entry (own mailbox) | `proposed` (OI-01); not named in code while proposed (DEC-F017-17); not used outside simulated mode until the security lead approves it with its consent record |

No credential of the connector's own exists (FR-017). In simulated mode each call sends `x-mock-token-kind: delegated`; a real call never does. **Gap (OI-F017-03)**: no on-behalf-of exchange exists in this repository (F-004), so a sandbox run needs one built first.

## 5. Data

| Hub field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `messageRef`, `attachmentRef`, request id | `general` | Yes (in the path and header) | To read the chosen item |
| Anything else | — | No body is sent | Reads only |
| Returned: sender, recipients | `general-personal` | — | FR-003; work details only |
| Returned: body, attachment content | `sensitive` at most | — | Q3 |

Classes the target may receive: `general`, `general-personal`, `sensitive`. The F-002 filter runs on every outgoing body; any other class is dropped and named in the diagnostic (T-DCF-01). Processing location: the connector cannot be built unless `CON02_PROCESSING_LOCATION` is `Australia` (FR-018; OI-03).

## 6. Limits and behaviour (**Proposal**, research R-09; confirmed by approving G3)

| Item | Value |
|---|---|
| Rate limit | Per-user limiter (F-002) at half the configured limit, one count per request (an attachment read is two), checked before the breaker; a full limiter refuses `throttled` with the wait, and nothing is sent. Test-only limit; headroom F-036 (Q8, OI-07) |
| Time limit per attempt | 8,000 ms (< 10 s slow mode) |
| Budget per call | 30,000 ms |
| Retries and back-off | 2; 500 ms doubling with jitter; never sooner than `Retry-After` (429, 503); ends at once when `Retry-After` uses the whole budget |
| Circuit breaker | 5 calls in a row `unavailable` or `timeout` → open 30,000 ms |
| Input limits | references 1 to 512 characters |
| Attachment ceiling | 4,194,304 bytes (4 MiB), setting `CON02_ATTACHMENT_CEILING_BYTES`, may be lowered, never raised. **Proposal** (DEC-F017-19): no approved source gives a value; 4 MiB is CON-05's document ceiling, so nothing is read that the hub could not store. The architect confirms or changes it before G5 |

## 7. Errors

| Vendor response | Shared category | What the hub does |
|---|---|---|
| 400 `ErrorInvalidRequest`; a reply that fails the contract | `bad_data` | Nothing passed on |
| Attachment above the ceiling (listed size or decoded content) | `bad_data` (`attachment_too_large`) | Nothing returned; no `getAttachment` when the listed size is already above |
| Attachment kind `attached_item` or `link` | `forbidden` (`not_read`) | No `getAttachment` request |
| 401 | `unauthorised` | The user signs in again (F-004) |
| 403 | `forbidden` | Report |
| 404 `ErrorItemNotFound` | `not_found` | One answer for missing and another user's message |
| 429 + `Retry-After` | `throttled` | Wait, retry within budget |
| The per-user limiter is full | `throttled` (with the wait) | Refused before any request; nothing sent |
| 502, 503, 504, refused, breaker open | `unavailable` | Back off; breaker |
| No reply in 8,000 ms | `timeout` | Retry (reads are safe) within budget |
| Same message twice (duplicate mode) | — | Same `stableIdentity`; the caller makes one capture item |

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `https://127.0.0.1:3445/v1.0` (mail mock) | synthetic | Yes |
| sandbox | `https://graph.microsoft.com/v1.0`, UST simulation tenant | synthetic | Run by a person after OI-01, OI-03 and OI-F017-03 |
| live | client tenant | real | Refused on every path in this build |

## 9. Tests

See `test-strategy.md`: T-CTR-01, T-MAP-01, T-OPS-01, T-ID-01, T-ID-02, T-ACC-01, T-ACC-02, T-ATT-01, T-ATT-02, T-DUP-01, T-FLT-01 to T-FLT-05 (mail), T-DCF-01, T-MODE-01, T-MODE-02, T-LOC-01, T-RID-01, T-TLS-01, T-RATE-01, T-LOG-01, T-INJ-01, T-STL-01, T-SEND-01, T-PAR-01 (person).

## 10. What the simulation cannot prove

That a delegated token reaches only the user's own mailbox on real Exchange Online (the mock copies the rule; early warning only, CF-21, NFR-INT-11); real throttling limits (F-036); the [Confirm] facts (immutable ids, `$expand` with `$select`, `contentBytes` size limits on real attachments, error codes); tenant residency; consent records. No read is made with no user present (Q2, OI-08).

## 11. Operations

Down or throttled: callers get `unavailable`, `timeout` or `throttled`; nothing is queued or kept (D12). Diagnostics: one payload-free diagnostic per call (target `CON-02`, operation, outcome `success` or the category, duration, retries, the caller's request id, sent to Outlook as `client-request-id` on every request of the call). The user's save is retried by the user (F-018).

## 12. Certification checklist

- [ ] (all items in D11 section 12; ticked by a person before live, at a client only)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/semantics/integration-catalogue.yaml` (SYS-002) | 2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |

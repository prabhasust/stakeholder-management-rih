# ADR-F041-02: Signed webhook entry point served by the backend-for-frontend

**Status**: Proposed (G3). **Owner**: security lead. **Date**: 2026-12-08.

## Context
SIM §5.9 asks for `POST <hub>/webhooks/saas`; Q3 decided a signature over body and sending time with a 5-minute window; SAAS-08 asks for quick acceptance and asynchronous processing; P10 asks that the start command serve it.

## Decision
The BFF serves `/webhooks/saas` outside `/api`, before the user-token step. Order: rate limit (60/min/address) → content type → size (≤ 4,096 bytes) → `SRIH-Signature` parse → window (300 s) → HMAC-SHA256 over `t.body`, constant-time → contract → `putOnce` → `202`. **Every** refusal (400, 401, 413, 415, 429, and a 503) writes one `request.refused` log line and is sent as an `access.denied` security event (`door=webhook-entry-point`) without the body; identical `429` refusals inside a window are combined into one counted event, never dropped (data-model §5.2). New BFF problem kinds `not_sent` (422), `payload_too_large` (413) and `unsupported_media_type` (415), and neutral `bad_data`/`timeout` titles (CR-F041-03).

## Consequences
One outward door, registered with the F-043 probe. A named product's scheme may replace the header format (connector specification). Alternatives: R-02, R-03 in `research.md`.

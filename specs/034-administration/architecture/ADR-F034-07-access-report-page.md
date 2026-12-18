# ADR-F034-07: The access-report page reads F-008's door through the shared client (CR-07, CR-08)

**Status:** Proposed (G3). **Owners:** architect; security lead. **Date:** 2026-12-08.

## Context

FR-035 and FR-036 add an "Access report" page for the SRIH Compliance Reviewer. It reads only through F-008's existing door, through the backend-for-frontend, and adds no data, door or export.

**Observed:**
- F-008 serves the door at `/bff/v1/security/access-report` (not under `/api`) and reads `x-correlation-id`.
- The web client and development proxy handle `/api` only.
- The started system's elevation store is empty: the simulated privileged-access tool refuses every call. So SC-011 cannot be checked against anything.

## Decision

1. **CR-07 (F-010):** the shared client accepts `/bff/` paths and sends the request id as `x-correlation-id` on them; the development proxy forwards `/bff`. The page calls `GET /bff/v1/security/access-report` and nothing else.
2. **CR-08 (F-008), simulated mode only:** the start path loads the pack's elevation inputs into the in-memory elevation store as completed requests, each with a submitted time counted from the run week's Monday (`data-model.md` §5.1a). F-034's answer key holds the expected entries for each period it lists, worked out by the generator with F-008's own report rules from the same inputs.
3. **What the page shows:** F-008's fields as returned, with requester and approver as ids (DEC-F034-13). There is no export control (A-07).
4. **Refusals:** the page checks the dates and their order before asking, and maps F-008's `bad_request` titles to words. A refused caller leaves an `access.denied` event and **no F-006 log entry**, because F-008's door writes none (Story 9 scenario 4 is met only in part).

## Consequences

- **No new door or data;** the page is a client of F-008's door.
- **A security-relevant start-path change, limited to simulated mode:** live and sandbox refusals (LS-01) are unchanged. F-008's code owner accepts it at G5.
- **Showing names** for requester and approver would need a directory read the compliance reviewer does not have today. That is a later decision for the product owner.

## Alternatives considered

- **A new `/api/v1/admin/access-report` proxy door.** A second door for the same report, against FR-035 ("no door of its own").
- **Play the inputs through F-008's elevation doors in the test.** The simulated privileged-access tool refuses every call, so most requests would end as tool failures, not as the answer key's outcomes.

## Sources

Spec FR-035, FR-036, A-07 (G2 `b3e4a85065f0`); `services/bff/src/server.ts:123,496`, `apps/web/vite.config.ts:42-49`, `scripts/simulated-elevation-services.ts:33-54` (Observed); F-008 contract 1.1.0 (`4869ac9db63e`).

Ready for review

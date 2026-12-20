# ADR-F029-02: The asking assistant is the token's client; two reviewed lists in the environment profile; every other route refuses assistant tokens

**Status:** Proposed (G3). **Owner:** architect; security lead. **Date:** 2026-12-20.

## Context

- FR-010 says the asking assistant's identity comes from the verified token, never from a header or the body. Only approved assistants may ask, and the list is not editable at run time.
- FR-023 says a token issued to an assistant client works on the interface only, and a token with no verifiable client is refused everywhere.
- G2 ruling 1 says the hub's own clients are "a list of the hub's own clients, held in reviewed code or configuration", and leaves the plan to choose where.
- **Observed**:
  - the BFF never reads `azp` or `appid` (`token-verifier.ts:30-40`; `jose-token-verifier.ts:133-146`);
  - the identity mock already puts `azp` (the web client) on every user token (`token-claims.ts:54`);
  - the environment profile (F-010 schema 1.4.0) is loaded at start, and no route writes it.

## Decision

1. The BFF reads `azp`, or `appid` for a version 1 token, into `VerifiedClaims.azp`. A new step on **every** route, IFC-04, classes the token:
   - **hub client**: in `identity.hubClientIds`;
   - **assistant client**: any other GUID;
   - **none**: missing or malformed.
2. Refusals:
   - `none` → 401 everywhere;
   - assistant client outside `/api/v1/assistant-interface/` → 403, logged;
   - hub client on the interface → 403, logged;
   - assistant client not on `assistantInterface.approvedAssistants` → 403, logged.
3. Both lists live in the environment profile, schema **1.5.0** (CR-F029-04). The profile is reviewed configuration: a change is a reviewed commit and a restart. When `hubClientIds` is absent it defaults to `[webClientId]`. When `approvedAssistants` is absent the list is empty.
4. In this build the simulated profile approves only the assistant client mock's identities, `assistant-client-mock-a` and `assistant-client-mock-b`. Microsoft 365 Copilot and local agents are not listed (Decision SF1 Q2). A person adds one later, once NFR-AI-11, NFR-AI-12 and E09 are recorded (MS-29).
5. The identity mock issues user tokens for a named client (`clientId`) and, for one test, with no client (`omitClient`) (CR-F029-05).

## Consequences

- A user token stolen from another assistant cannot reach F-019's ask route, a register write or an elevation route (MS-37, FS-ASK-06). T-AUTH-04 walks the BFF's full route table.
- The audience and scope stay F-004's (`access_as_user`). How the real Microsoft 365 Copilot obtains such a token, whether by on-behalf-of or a plugin's own sign-in, is spec OI-02 and is handed off (T-HAND-02). If the real method gives a different audience, that is a contract change at that time.
- A profile before 1.5.0 approves no assistant: fail closed.
- The client id is `general` and is recorded on the AI query entry (ADR-F029-03).

## Alternatives considered

- **A header naming the assistant**: anyone can set it. Rejected (FR-010).
- **A separate audience for the interface**: needs a second app registration and a second scope in the permission register, and the real method is not yet known (OI-02). It can be revisited at sandbox.
- **The lists in code**: client ids differ per tenant, and code would need a release per client. The profile is already the per-environment reviewed configuration (P16, client-neutral core).
- **The lists in the identity mock's configuration** (the spec's first wording): the BFF would read a mock's file in production. Rejected under G2 ruling 1 and the dependency rule `product-code-never-imports-mocks`.

## Sources

F-029 spec FR-010, FR-023, Decision SF1 Q2 and B3, G2 ruling 1 (`97adbe359aad`); MS-29, MS-37 @ M365 guardrails 2.7.0 (`8e4df2fc3e55`); F-004 `auth-decision.ts` (`622f74a9f142`), `token-verifier.ts` (`2dcaa00943a0`); environment profile schema 1.4.0 (`72c457524c22`).

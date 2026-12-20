# ADR-F029-02: The asking assistant is the token's client; two reviewed lists in the environment profile; every other route refuses assistant tokens

**Status:** Proposed (G3). **Owner:** architect; security lead. **Date:** 2026-12-20.

## Context

- FR-010 says the asking assistant's identity comes from the verified token, never from a header or the body. Only approved assistants may ask, and the list is not editable at run time.
- FR-023 says a token issued to an assistant client works on the interface only, and a token with no verifiable client is refused everywhere.
- G2 ruling 1 says the hub's own clients are "a list of the hub's own clients, held in reviewed code or configuration", and leaves the plan to choose where.
- **Observed** (re-checked at G3 round 1, against the base with F-039 merged):
  - F-039 already reads `azp` into `VerifiedClaims.azp` (`token-verifier.ts:41`; `jose-token-verifier.ts:134-146`; `appid` is not read);
  - F-039's `caller-application.ts` classes a token as `web-app`, `power-app` or `unknown`, and `server.ts:655-662` refuses a mismatch on the `/api` routes when the start gives it a Power App list. The elevation routes' authenticator (`server.ts:572-578`) does not run that step;
  - the identity mock puts `azp` on every user token: the web client, or the Power App client for `clientApp: "power-app"` (`token-claims.ts:56`);
  - the environment profile (F-010 schema, newest version 1.4.0) is loaded at start, and no route writes it;
  - the two health routes are answered before any sign-in step (`server.ts:1211-1212`).

## Decision

1. The BFF reads `azp`, or `appid` for a version 1 token, into `VerifiedClaims.azp` (F-029 adds only the `appid` fallback). A new step, IFC-04, extends F-039's rule rather than adding a second one beside it. It runs on every `/api` route and inside the elevation authenticator, **not** on the two health routes, which carry no token and return no record or assistant data (T-AUTH-08). It classes the token:
   - **hub client**: in `identity.hubClientIds`;
   - **power-app**: F-039's list, decided by F-039's code, so a Power App is never read as an assistant;
   - **approved assistant**: in `assistantInterface.approvedAssistants`;
   - **unlisted**: shaped like a client id, on no list;
   - **none**: missing or malformed. The shape is F-039's `CLIENT_ID` pattern, not a GUID, because the web client's id is any string of 1 to 64 characters in the profile.
2. Refusals:
   - `none` → 401 on every covered route;
   - approved assistant or unlisted outside `/api/v1/assistant-interface/` → 403, logged;
   - hub client or power-app on the interface → 403, logged;
   - unlisted on the interface → 403 at IFC-06, logged.
3. Both lists live in the environment profile, schema **1.5.0** (CR-F029-04). The profile is reviewed configuration: a change is a reviewed commit and a restart.
   - **`hubClientIds` has no default** (G3 ruling 3). It is required in a 1.5.0 profile, so a profile without it does not load and the BFF does not start (fail closed). It is not assumed to be `[webClientId]`: the Teams tab, or any other hub caller, may sign in with another client, and a person lists each one. The loader refuses a list that lacks `webClientId`.
   - `approvedAssistants` absent means empty: every assistant is refused.
   - A profile before 1.5.0 has neither list. The class step does not run for it, no assistant is approved and the interface answers every call with a refusal. F-039's step is unchanged for it.
4. In this build the simulated profile approves only the assistant client mock's identities, `assistant-client-mock-a` and `assistant-client-mock-b`. Microsoft 365 Copilot and local agents are not listed (Decision SF1 Q2). A person adds one later, once NFR-AI-11, NFR-AI-12 and E09 are recorded (MS-29).
5. The identity mock issues user tokens for a named client (`clientId`) and, for one test, with no client (`omitClient`) (CR-F029-05).

## Consequences

- A user token stolen from another assistant cannot reach F-019's ask route, a register write or an elevation route (MS-37, FS-ASK-06). T-AUTH-04 walks the BFF's full route table, the elevation routes included, and names the two health routes as the only exemption.
- **For any real hub caller this is a behaviour change on a 1.5.0 profile**: a token whose client is not on `hubClientIds` is refused. Before the first sandbox run, a person checks which client id each real hub caller presents (the web app, the Teams tab, any backend caller) and lists each one (DEC-F029-11, **[Confirm]**). Until then the plan does not rely on the Teams tab using the web client.
- The audience and scope stay F-004's (`access_as_user`). How the real Microsoft 365 Copilot obtains such a token, whether by on-behalf-of or a plugin's own sign-in, is spec OI-02 and is handed off (T-HAND-02). If the real method gives a different audience, that is a contract change at that time.
- A profile before 1.5.0 approves no assistant: fail closed.
- The client id is `general` and is recorded on the AI query entry (ADR-F029-03).

## Alternatives considered

- **A header naming the assistant**: anyone can set it. Rejected (FR-010).
- **A separate audience for the interface**: needs a second app registration and a second scope in the permission register, and the real method is not yet known (OI-02). It can be revisited at sandbox.
- **The lists in code**: client ids differ per tenant, and code would need a release per client. The profile is already the per-environment reviewed configuration (P16, client-neutral core).
- **The lists in the identity mock's configuration** (the spec's first wording): the BFF would read a mock's file in production. Rejected under G2 ruling 1 and the dependency rule `product-code-never-imports-mocks`.

## Sources

F-029 spec FR-010, FR-023, Decision SF1 Q2 and B3, G2 ruling 1 (`97adbe359aad`); MS-29, MS-37 @ M365 guardrails 2.7.0 (`8e4df2fc3e55`); F-004 `auth-decision.ts`, `token-verifier.ts`; F-039 `caller-application.ts`, `server.ts` (hashes in `plan.md` "Sources used"); environment profile schema 1.4.0.

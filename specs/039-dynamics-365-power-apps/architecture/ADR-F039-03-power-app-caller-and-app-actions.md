# ADR-F039-03 — The Power App is a known caller application with its own closed route group and reply filter

- **Status:** proposed (accepted only by the architect at G3, with the security lead)
- **Requirements driving it:** FR-004, FR-005, FR-006, FR-013, FR-017; IT-116; NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01, NFR-INT-08; MS-34; constitution P6, P7; Q3, Q8
- **Context:**
  - A Power App calls the hub on behalf of its signed-in user. Its reply must leave out every `restricted` and `opinion` value, even where the web app would show it to the same user (Q8).
  - **Observed**: the BFF never reads `azp` and cannot tell a Power App's token from the web app's (`services/bff/src/auth/jose-token-verifier.ts:133-146`). The identity mock always stamps the web client (`mocks/identity/token-claims.ts:54`).
  - Without a change, a Power App could call any web route and receive what Q8 forbids.
- **Options considered:**
  1. **Caller application from `azp`; a separate route group `/api/v1/app-actions/{actionId}` for `power-app` callers only; every other route accepts only `web-app` (`power-app` and `unknown` are refused); a pure reply filter on the app-action path.**
     - Pros: the closed list is the routing table; one filter path; one central refusal.
     - Cons: changes F-004's verified claims and the identity mock (CR-F039-02); adds a BFF check on every route.
  2. **Reuse the web routes and filter when the caller is a Power App.**
     - Cons: the filter must be remembered on every route, and a later route could forget it. The closed list (FR-004) becomes a second list.
  3. **A separate audience (a second API registration) for the Power App.**
     - Pros: Entra separates the tokens.
     - Cons: a second app registration and consent; the BFF still needs a per-route rule; more set-up for no extra protection over option 1.
- **Decision:** option 1.
  - `VerifiedClaims` gains `azp`.
  - `callerApplicationOf(azp)` gives `web-app`, `power-app` or `unknown`, from `CON20_POWER_APP_CLIENT_IDS`. An empty list means no Power App is trusted.
  - **Fail closed.** Every route except the app-action group (web routes `/api/v1/register/*` and the rest, and `/api/v1/dynamics/*`) accepts only a `web-app` token. `power-app` and `unknown` are both refused. The app-action group accepts only `power-app`. A refusal is `403 not_allowed`, log reason `caller_not_allowed_on_route`, sent as `access.denied` (door `backend-for-frontend`, reused).
  - An `azp` that is not the web client and not in `CON20_POWER_APP_CLIENT_IDS` is `unknown` and is allowed nowhere. An empty or mistyped list refuses; it never allows.
  - The offered actions are a code constant: four F-014 reads (DEC-F039-06).
  - Each action runs the web app's own handler as the same user, then `filterAppReply` (PAR-01 to PAR-06), which reads the current settings and catalogue entry on every call.
  - The identity mock adds client `srih-sim-power-app` for user tokens. The F-004 contract goes from 1.1.0 to 1.2.0.
  - **Built as (T058, PROPOSAL):** the check is on only when `BackendOptions.powerAppClientIds` is given, even empty; `startSystem()` always gives it, a backend built directly in a unit test does not. A one-record action by a user whose role lacks view answers 403 `not_allowed` (log reason `role_refused`), where the web app answers 404; a record the user may not see answers 404 in both.
- **Consequences:**
  - **Security**: no wider access than the web app, and less (Q8). A repeat is decided again (P7). No reply is kept.
  - **Data**: today SYS-024 approves no class, so a reply holds no record content (`heldBack: no_class_approved`).
  - **Run**: one more claim read per request.
  - **Open**:
    - Closed at plan feedback 1: `unknown` callers are refused on web routes (DEC-F039-13). The approver confirms it at G3 with the security lead; the F-004 owner sees it in CR-F039-03.
    - A per-user rate limit for Power App callers before sandbox (DEC-F039-14).
    - The `azp` claim name [Confirm] (DEC-F039-12).
  - **Lock-in**: none. A Power App sees only an HTTPS JSON route (a custom connector in Power Platform is set up by a person in sandbox).
- **Reversal:** revert the merge. The routes, the caller check, the claim and the mock client go; web routes behave as before. No store changes.
- **Sources:** `services/bff/src/auth/*` (Observed at `bb75d09e`); `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml`; `packages/access-model/vocabulary.ts`; `m365-power-platform-guardrails.md` MS-34 (`8e4df2fc3e55`); spec Q3, Q8.
